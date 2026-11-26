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
  const [tripId, setTripId] = useState(null);
  const [tripTitle, setTripTitle] = useState("");
  const [autoSaveStatus, setAutoSaveStatus] = useState("");

  const autoSaveTimerRef = useRef(null);
  const activeWorkspaceActiveRef = useRef(false);

  // Check whether current route is the full workspace editor
  const isWorkspaceRoute =
    location.pathname.includes("/workspace") &&
    location.pathname.startsWith("/notes");

  // Keep activeWorkspaceActiveRef in sync and close floating editor if navigating to /notes
  useEffect(() => {
    activeWorkspaceActiveRef.current = isWorkspaceRoute;
    if (location.pathname.startsWith("/notes")) {
      setIsOpen(false);
    }
  }, [isWorkspaceRoute, location.pathname]);

  // Open the floating editor with note data (never opens on /notes unless explicitly forced for background preservation)
  const openFloatingNote = useCallback((data = {}) => {
    if (location.pathname.startsWith("/notes") && !data.force) {
      return;
    }
    setNoteId(data.noteId || null);
    setTitle(data.title || data.noteTitle || "");
    setContent(data.content || data.noteContent || "");
    setLabels(data.labels || data.noteLabels || []);
    setCollaborators(data.collaborators || []);
    setFontStyle(data.fontStyle || "monospace");
    setTripId(data.tripId || null);
    setTripTitle(data.tripTitle || "");
    setIsOpen(true);
    setIsCollapsed(false);
  }, [location.pathname]);

  // Close the floating editor
  const closeFloatingNote = useCallback(() => {
    setIsOpen(false);
    setIsCollapsed(false);
    setNoteId(null);
    setTitle("");
    setContent("");
    setLabels([]);
    setCollaborators([]);
    setTripId(null);
    setTripTitle("");
  }, []);

  // Minimize / collapse the floating window into a slim bottom pill
  const toggleCollapse = useCallback(() => {
    setIsCollapsed((prev) => !prev);
  }, []);

  // Maximize the floating editor back to full workspace page
  const maximizeToWorkspace = useCallback(() => {
    const targetId = noteId;
    setIsOpen(false);
    const draftState = {
      draftTitle: title,
      draftContent: content,
      draftLabels: labels,
      draftCollaborators: collaborators,
      draftFontStyle: fontStyle,
      draftTripId: tripId,
      draftTripTitle: tripTitle,
    };
    if (targetId) {
      navigate(`/notes/${targetId}/workspace`, { state: draftState });
    } else {
      navigate("/notes/new/workspace", { state: draftState });
    }
  }, [noteId, title, content, labels, collaborators, fontStyle, tripId, tripTitle, navigate]);

  // Update fields from floating editor
  const updateNoteFields = useCallback((fields) => {
    if (fields.title !== undefined) setTitle(fields.title);
    if (fields.content !== undefined) setContent(fields.content);
    if (fields.labels !== undefined) setLabels(fields.labels);
    if (fields.collaborators !== undefined) setCollaborators(fields.collaborators);
    if (fields.fontStyle !== undefined) setFontStyle(fields.fontStyle);
    if (fields.tripId !== undefined) setTripId(fields.tripId);
    if (fields.tripTitle !== undefined) setTripTitle(fields.tripTitle);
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
        const docData = {
          title: finalTitle,
          content: finalContent,
          sharedWith: collaborators,
          labels: labels,
          fontStyle: fontStyle,
        };
        if (tripId) {
          docData.tripId = tripId;
          docData.tripTitle = tripTitle;
        }

        if (noteId) {
          await updateDoc(doc(db, "notes", noteId), docData);
        } else {
          const docRef = await addDoc(collection(db, "notes"), {
            ...docData,
            owners: [currentUser.uid],
            pinned: false,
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
  }, [title, content, noteId, labels, collaborators, fontStyle, tripId, tripTitle, isOpen]);

  const value = {
    isOpen: isOpen && !isWorkspaceRoute, // Hide floating window if user is actively in full workspace route
    isCollapsed,
    noteId,
    title,
    content,
    labels,
    collaborators,
    fontStyle,
    tripId,
    tripTitle,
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

