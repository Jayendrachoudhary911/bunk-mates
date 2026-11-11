// src/contexts/FloatingNoteContext.jsx
import React, { createContext, useContext, useState, useRef, useCallback, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { db, auth } from "../firebase";
import {
  doc,
  updateDoc,
  addDoc,
  collection,
  serverTimestamp,
} from "firebase/firestore";

const FloatingNoteContext = createContext(null);

export const FloatingNoteProvider = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();

  // Floating note state
  const [isOpen, setIsOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [noteId, setNoteId] = useState(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [labels, setLabels] = useState([]);
  const [collaborators, setCollaborators] = useState([]);
  const [fontStyle, setFontStyle] = useState("monospace");
  const [autoSaveStatus, setAutoSaveStatus] = useState("");

  const autoSaveTimerRef = useRef(null);
  const activeWorkspaceActiveRef = useRef(false);

  // Check whether current route is the full workspace editor
  const isWorkspaceRoute =
    location.pathname.includes("/workspace") &&
    location.pathname.startsWith("/notes");

  // Keep activeWorkspaceActiveRef in sync
  useEffect(() => {
    activeWorkspaceActiveRef.current = isWorkspaceRoute;
  }, [isWorkspaceRoute]);

  // Open the floating editor with note data
  const openFloatingNote = useCallback((data = {}) => {
    setNoteId(data.noteId || null);
    setTitle(data.title || data.noteTitle || "");
    setContent(data.content || data.noteContent || "");
    setLabels(data.labels || data.noteLabels || []);
    setCollaborators(data.collaborators || []);
    setFontStyle(data.fontStyle || "monospace");
    setIsOpen(true);
    setIsCollapsed(false);
  }, []);

  // Close the floating editor
  const closeFloatingNote = useCallback(() => {
    setIsOpen(false);
    setIsCollapsed(false);
    setNoteId(null);
    setTitle("");
    setContent("");
    setLabels([]);
    setCollaborators([]);
  }, []);

  // Minimize / collapse the floating window into a slim bottom pill
  const toggleCollapse = useCallback(() => {
    setIsCollapsed((prev) => !prev);
  }, []);

  // Maximize the floating editor back to full workspace page
  const maximizeToWorkspace = useCallback(() => {
    const targetId = noteId;
    setIsOpen(false);
    if (targetId) {
      navigate(`/notes/${targetId}/workspace`, {
        state: {
          draftTitle: title,
          draftContent: content,
          draftLabels: labels,
          draftCollaborators: collaborators,
          draftFontStyle: fontStyle,
        },
      });
    } else {
      navigate("/notes/new/workspace", {
        state: {
          draftTitle: title,
          draftContent: content,
          draftLabels: labels,
          draftCollaborators: collaborators,
          draftFontStyle: fontStyle,
        },
      });
    }
  }, [noteId, title, content, labels, collaborators, fontStyle, navigate]);

  // Update fields from floating editor
  const updateNoteFields = useCallback((fields) => {
    if (fields.title !== undefined) setTitle(fields.title);
    if (fields.content !== undefined) setContent(fields.content);
    if (fields.labels !== undefined) setLabels(fields.labels);
    if (fields.collaborators !== undefined) setCollaborators(fields.collaborators);
    if (fields.fontStyle !== undefined) setFontStyle(fields.fontStyle);
  }, []);

  // Auto-save debouncer for floating editor
  useEffect(() => {
    const currentUser = auth.currentUser;
    if (!currentUser || !isOpen) return;

    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);

    autoSaveTimerRef.current = setTimeout(async () => {
      const finalTitle = title.trim();
      const finalContent = content.trim();

      if (!finalTitle && !finalContent) return;

      try {
        setAutoSaveStatus("saving");
        if (noteId) {
          await updateDoc(doc(db, "notes", noteId), {
            title: finalTitle,
            content: finalContent,
            sharedWith: collaborators,
            labels: labels,
            fontStyle: fontStyle,
          });
        } else {
          const docRef = await addDoc(collection(db, "notes"), {
            title: finalTitle,
            content: finalContent,
            owners: [currentUser.uid],
            sharedWith: collaborators,
            labels: labels,
            pinned: false,
            fontStyle: fontStyle,
            createdAt: serverTimestamp(),
          });
          setNoteId(docRef.id);
        }
        setAutoSaveStatus("saved");
        setTimeout(() => setAutoSaveStatus(""), 2000);
      } catch (err) {
        console.error("Floating Note auto-save error:", err);
        setAutoSaveStatus("");
      }
    }, 1200);

    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, [title, content, noteId, labels, collaborators, fontStyle, isOpen]);

  const value = {
    isOpen: isOpen && !isWorkspaceRoute, // Hide floating window if user is actively in full workspace route
    isCollapsed,
    noteId,
    title,
    content,
    labels,
    collaborators,
    fontStyle,
    autoSaveStatus,
    openFloatingNote,
    closeFloatingNote,
    toggleCollapse,
    maximizeToWorkspace,
    updateNoteFields,
    isWorkspaceRoute,
  };

  return (
    <FloatingNoteContext.Provider value={value}>
      {children}
    </FloatingNoteContext.Provider>
  );
};

export const useFloatingNote = () => {
  const context = useContext(FloatingNoteContext);
  if (!context) {
    throw new Error("useFloatingNote must be used within a FloatingNoteProvider");
  }
  return context;
};

export default FloatingNoteContext;

