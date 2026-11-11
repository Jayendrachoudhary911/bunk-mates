import { notifyNoteCreated, notifyNoteUpdated, notifyNoteShared } from "../services/notificationService";
import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import RemoveIcon from "@mui/icons-material/Remove";
import { useFloatingNote } from "../contexts/FloatingNoteContext";
import {
  Box,
  Typography,
  IconButton,
  Button,
  TextField,
  Stack,
  CircularProgress,
  Chip,
  ThemeProvider,
  Tooltip,
  Select,
  MenuItem,
  FormControl,
  SwipeableDrawer,
  Grow,
  InputAdornment,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Divider,
  useMediaQuery,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import FormatBoldIcon from "@mui/icons-material/FormatBold";
import FormatItalicIcon from "@mui/icons-material/FormatItalic";
import FormatStrikethroughIcon from "@mui/icons-material/FormatStrikethrough";
import FormatUnderlinedIcon from "@mui/icons-material/FormatUnderlined";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import LabelOutlinedIcon from "@mui/icons-material/LabelOutlined";
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted";
import FormatListNumberedIcon from "@mui/icons-material/FormatListNumbered";
import CheckBoxOutlinedIcon from "@mui/icons-material/CheckBoxOutlined";
import FormatQuoteIcon from "@mui/icons-material/FormatQuote";
import FontDownloadIcon from "@mui/icons-material/FontDownload";
import TextFieldsIcon from "@mui/icons-material/TextFields";
import CodeIcon from "@mui/icons-material/Code";
import TitleIcon from "@mui/icons-material/Title";
import SubtitlesIcon from "@mui/icons-material/Subtitles";
import ClosedCaptionIcon from "@mui/icons-material/ClosedCaption";
import HorizontalRuleIcon from "@mui/icons-material/HorizontalRule";
import LinkIcon from "@mui/icons-material/Link";
import TableChartOutlinedIcon from "@mui/icons-material/TableChartOutlined";
import EditNoteIcon from "@mui/icons-material/EditNote";
import VerticalSplitIcon from "@mui/icons-material/VerticalSplit";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import SyncIcon from "@mui/icons-material/Sync";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import SendIcon from "@mui/icons-material/Send";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { db, auth } from "../firebase";
import {
  doc,
  onSnapshot,
  updateDoc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  serverTimestamp,
  documentId,
} from "firebase/firestore";
import BetaAccessGuard from "../components/BetaAccessGuard";
import { useThemeToggle } from "../contexts/ThemeToggleContext";
import { getTheme } from "../theme";
import NotesDesktopSidebar from "./NotesDesktopSidebar";

// Glassmorphism design utility
const glass = (mode) => ({
  background:
    mode === "dark"
      ? "rgba(30, 30, 30, 0.08)"
      : "rgba(255, 255, 255, 0.07)",
  backdropFilter: "blur(10px)",
  border: "none",
  boxShadow:
    mode === "dark"
      ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
      : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.1)`,
});

// Prompt Suggestions List
const PROMPT_SUGGESTIONS = [
  "Summarize the main points into key takeaways",
  "Fix grammar, improve tone, and refine flow",
  "Generate an outline with clear subheadings",
  "Convert key concepts into action items",
  "Expand on this note with detailed context",
];

const getFontFamily = (style) => {
  switch (style) {
    case "sans":
      return '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
    case "serif":
      return 'Georgia, Cambria, "Times New Roman", Times, serif';
    case "dyslexic":
      return '"OpenDyslexic", "Comic Sans MS", cursive, sans-serif';
    case "monospace":
    default:
      return "monospace, Courier New, Courier, sans-serif";
  }
};

// Markdown custom components for live preview
const createMdComponents = (mode, dynamicFont) => ({
  h1: ({ children }) => (
    <Typography
      variant="h4"
      sx={{
        fontWeight: 800,
        mt: 2.5,
        mb: 1.2,
        color: mode === "dark" ? "#ffffff" : "#0f172a",
        fontFamily: dynamicFont,
      }}
    >
      {children}
    </Typography>
  ),
  h2: ({ children }) => (
    <Typography
      variant="h5"
      sx={{
        fontWeight: 700,
        mt: 2,
        mb: 1,
        color: mode === "dark" ? "#f1f5f9" : "#1e293b",
        fontFamily: dynamicFont,
      }}
    >
      {children}
    </Typography>
  ),
  h3: ({ children }) => (
    <Typography
      variant="h6"
      sx={{
        fontWeight: 700,
        mt: 1.8,
        mb: 0.8,
        color: mode === "dark" ? "#e2e8f0" : "#334155",
        fontFamily: dynamicFont,
      }}
    >
      {children}
    </Typography>
  ),
  p: ({ children }) => (
    <Typography
      variant="body1"
      sx={{
        mb: 1.5,
        lineHeight: 1.7,
        fontSize: "0.98rem",
        color: mode === "dark" ? "#e2e8f0" : "#1e293b",
        fontFamily: dynamicFont,
        wordBreak: "break-word",
      }}
    >
      {children}
    </Typography>
  ),
  blockquote: ({ children }) => (
    <Box
      component="blockquote"
      sx={{
        my: 2,
        mx: 0,
        pl: 2,
        py: 0.5,
        borderLeft: mode === "dark" ? "3px solid rgba(255,255,255,0.3)" : "3px solid rgba(0,0,0,0.25)",
        background: mode === "dark" ? "rgba(255, 255, 255, 0.025)" : "rgba(0, 0, 0, 0.02)",
        borderRadius: "0 8px 8px 0",
        color: mode === "dark" ? "rgba(255, 255, 255, 0.85)" : "rgba(0, 0, 0, 0.75)",
        fontStyle: "italic",
        "& p": { mb: 0 },
      }}
    >
      {children}
    </Box>
  ),
  code: ({ inline, className, children }) => {
    if (inline) {
      return (
        <Box
          component="code"
          sx={{
            px: 0.8,
            py: 0.2,
            borderRadius: 1.5,
            fontSize: "0.85em",
            fontFamily: "monospace, Courier New, Courier",
            background: mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)",
            color: mode === "dark" ? "#93c5fd" : "#1d4ed8",
          }}
        >
          {children}
        </Box>
      );
    }
    return (
      <Box
        component="pre"
        sx={{
          my: 2,
          p: 2,
          borderRadius: 3,
          overflowX: "auto",
          fontFamily: "monospace, Courier New, Courier",
          fontSize: "0.88rem",
          lineHeight: 1.5,
          background: mode === "dark" ? "rgba(0, 0, 0, 0.45)" : "rgba(0, 0, 0, 0.05)",
          boxShadow: mode === "dark" ? "inset 0 1px 2px rgba(255,255,255,0.05)" : "inset 0 1px 2px rgba(0,0,0,0.05)",
          color: mode === "dark" ? "#f1f5f9" : "#0f172a",
          border: "none",
        }}
      >
        <code>{children}</code>
      </Box>
    );
  },
  ul: ({ children }) => (
    <Box component="ul" sx={{ pl: 3, mb: 1.5, "& li": { mb: 0.5 } }}>
      {children}
    </Box>
  ),
  ol: ({ children }) => (
    <Box component="ol" sx={{ pl: 3, mb: 1.5, "& li": { mb: 0.5 } }}>
      {children}
    </Box>
  ),
  li: ({ children, checked }) => {
    if (typeof checked === "boolean") {
      return (
        <Box
          component="li"
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            listStyle: "none",
            ml: -2.5,
            mb: 0.6,
          }}
        >
          <Box
            sx={{
              width: 17,
              height: 17,
              borderRadius: 1.2,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "0.75rem",
              background: checked
                ? mode === "dark" ? "#ffffff" : "#0f172a"
                : mode === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
              color: checked ? (mode === "dark" ? "#000" : "#fff") : "transparent",
            }}
          >
            {checked ? "✓" : ""}
          </Box>
          <Typography
            variant="body1"
            sx={{
              textDecoration: checked ? "line-through" : "none",
              opacity: checked ? 0.6 : 1,
              fontFamily: dynamicFont,
            }}
          >
            {children}
          </Typography>
        </Box>
      );
    }
    return (
      <Typography component="li" variant="body1" sx={{ fontFamily: dynamicFont }}>
        {children}
      </Typography>
    );
  },
  hr: () => (
    <Box
      sx={{
        my: 2.5,
        height: 1,
        background: mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)",
        border: "none",
      }}
    />
  ),
  table: ({ children }) => (
    <Box
      sx={{
        width: "100%",
        overflowX: "auto",
        my: 2,
        borderRadius: 3,
        background: mode === "dark" ? "rgba(255, 255, 255, 0.02)" : "rgba(0, 0, 0, 0.015)",
        p: 1,
      }}
    >
      <Box
        component="table"
        sx={{
          width: "100%",
          borderCollapse: "collapse",
          "& th": {
            p: 1.2,
            fontWeight: 700,
            textAlign: "left",
            borderBottom: mode === "dark" ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.08)",
          },
          "& td": {
            p: 1.2,
            borderBottom: mode === "dark" ? "1px solid rgba(255,255,255,0.04)" : "1px solid rgba(0,0,0,0.04)",
          },
        }}
      >
        {children}
      </Box>
    </Box>
  ),
});

const NoteWorkspace = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { openFloatingNote } = useFloatingNote();
  const draftState = location.state;
  const isEditMode = !!id;

  const [loading, setLoading] = useState(isEditMode && !draftState);
  const [user, setUser] = useState(null);
  const [currentNoteId, setCurrentNoteId] = useState(id || null);

  // User classification state
  const [userType, setUserType] = useState(null);

  // Form states
  const [noteTitle, setNoteTitle] = useState(draftState?.draftTitle || "");
  const [noteContent, setNoteContent] = useState(draftState?.draftContent || "");
  const [noteLabels, setNoteLabels] = useState(draftState?.draftLabels || []);
  const [collaborators, setCollaborators] = useState(draftState?.draftCollaborators || []);
  const [fontStyle, setFontStyle] = useState(draftState?.draftFontStyle || "monospace");

  // Layout states
  const [showToolbar, setShowToolbar] = useState(false);
  const [layoutBar, setLayoutBar] = useState(false);
  const [desktopViewMode, setDesktopViewMode] = useState("write"); // "write" | "split" | "preview"

  // App context states
  const [labels, setLabels] = useState([]);
  const [saving, setSaving] = useState(false);
  const [autoSaveStatus, setAutoSaveStatus] = useState("");

  // Input states for Drawers
  const [newLabelText, setNewLabelText] = useState("");
  const [searchCollaboratorQuery, setSearchCollaboratorQuery] = useState("");

  // Firebase database states
  const [friendsList, setFriendsList] = useState([]);
  const [loadingFriends, setLoadingFriends] = useState(false);

  // AI Assistant States
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [aiApiKey, setAiApiKey] = useState("");
  const [aiModel, setAiModel] = useState("qwen/qwen3.6-27b");
  const [availableModels, setAvailableModels] = useState([]);
  const [aiPrompt, setAiPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  const noteContentRef = useRef(null);
  const autoSaveTimerRef = useRef(null);
  const titleInputRef = useRef("");
  const contentInputRef = useRef("");

  const [collaboratorsDrawerOpen, setCollaboratorsDrawerOpen] = useState(false);
  const [labelsDrawerOpen, setLabelsDrawerOpen] = useState(false);

  // Strict Dev Beta check
  const isDevBeta = useMemo(() => {
    if (!userType) return false;
    const lower = userType.toString().trim().toLowerCase();
    return lower === "dev beta" || lower === "dev_beta" || lower === "dev";
  }, [userType]);

  const { mode, accent } = useThemeToggle();
  const theme = useMemo(() => getTheme(mode, accent), [mode, accent]);
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const isDark = mode === "dark";
  const dynamicFont = useMemo(() => getFontFamily(fontStyle), [fontStyle]);

  // Live refs to preserve workspace draft state across unmount/route transitions
  const isExplicitActionRef = useRef(false);
  const isDesktopRef = useRef(isDesktop);
  const currentNoteIdRef = useRef(currentNoteId);
  const noteTitleRef = useRef(noteTitle);
  const noteContentRefState = useRef(noteContent);
  const noteLabelsRef = useRef(noteLabels);
  const collaboratorsRef = useRef(collaborators);
  const fontStyleRef = useRef(fontStyle);

  useEffect(() => {
    isDesktopRef.current = isDesktop;
  }, [isDesktop]);

  useEffect(() => {
    currentNoteIdRef.current = currentNoteId;
  }, [currentNoteId]);

  useEffect(() => {
    noteTitleRef.current = noteTitle;
    titleInputRef.current = noteTitle;
  }, [noteTitle]);

  useEffect(() => {
    noteContentRefState.current = noteContent;
    contentInputRef.current = noteContent;
  }, [noteContent]);

  useEffect(() => {
    noteLabelsRef.current = noteLabels;
  }, [noteLabels]);

  useEffect(() => {
    collaboratorsRef.current = collaborators;
  }, [collaborators]);

  useEffect(() => {
    fontStyleRef.current = fontStyle;
  }, [fontStyle]);

  // Minimize button handler
  const handleMinimizeToFloating = useCallback(() => {
    isExplicitActionRef.current = true;
    openFloatingNote({
      noteId: currentNoteIdRef.current,
      title: noteTitleRef.current,
      content: noteContentRefState.current,
      labels: noteLabelsRef.current,
      collaborators: collaboratorsRef.current,
      fontStyle: fontStyleRef.current,
    });
    navigate(-1);
  }, [openFloatingNote, navigate]);

  // Auto-trigger floating editor if switching away from workspace on desktop mode
  useEffect(() => {
    return () => {
      if (isDesktopRef.current && !isExplicitActionRef.current) {
        const curTitle = (noteTitleRef.current || "").trim();
        const curContent = (noteContentRefState.current || "").trim();
        if (curTitle || curContent) {
          openFloatingNote({
            noteId: currentNoteIdRef.current,
            title: noteTitleRef.current,
            content: noteContentRefState.current,
            labels: noteLabelsRef.current,
            collaborators: collaboratorsRef.current,
            fontStyle: fontStyleRef.current,
          });
        }
      }
    };
  }, [openFloatingNote]);

  // Document statistics
  const wordCount = useMemo(() => {
    if (!noteContent.trim()) return 0;
    return noteContent.trim().split(/\s+/).filter(Boolean).length;
  }, [noteContent]);

  const charCount = noteContent.length;
  const readingTime = Math.max(1, Math.ceil(wordCount / 200));

  const mdComponents = useMemo(() => createMdComponents(mode, dynamicFont), [mode, dynamicFont]);

  // Lock scroll position when auto-adjusting textarea height
  useEffect(() => {
    if (!isDesktop) {
      const textarea = noteContentRef.current;
      if (textarea) {
        const currentScroll = window.scrollY;
        textarea.style.height = "auto";
        textarea.style.height = `${Math.max(
          textarea.scrollHeight,
          textarea.parentElement.clientHeight - 120
        )}px`;
        window.scrollTo(0, currentScroll);
      }
    }
  }, [noteContent, fontStyle, isDesktop]);

  // Lock scroll position on click / focus inside the editor
  const handleEditorClickOrFocus = () => {
    if (!isDesktop) {
      const currentScroll = window.scrollY;
      requestAnimationFrame(() => {
        window.scrollTo(0, currentScroll);
      });
    }
  };

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // Real-time listener for user document in Firestore to fetch type and Groq configurations
  useEffect(() => {
    if (!user) return;
    const userDocRef = doc(db, "users", user.uid);
    const unsubscribe = onSnapshot(
      userDocRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setUserType(data.type || data.userType || null);

          if (data.groqApiKey) {
            setAiApiKey(data.groqApiKey);
          }
          if (data.groqModels && Array.isArray(data.groqModels) && data.groqModels.length > 0) {
            setAvailableModels(data.groqModels);
            setAiModel(data.groqModels[0]);
          }
        }
      },
      (err) => {
        console.error("Failed fetching user Firestore configurations:", err);
      }
    );
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!isEditMode || !id) {
      setLoading(false);
      return;
    }

    const fetchNote = async () => {
      try {
        setLoading(true);
        const docSnap = await getDoc(doc(db, "notes", id));
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (draftState?.draftTitle !== undefined) {
            setNoteTitle(draftState.draftTitle);
            titleInputRef.current = draftState.draftTitle;
          } else {
            setNoteTitle(data.title || "");
            titleInputRef.current = data.title || "";
          }

          if (draftState?.draftContent !== undefined) {
            setNoteContent(draftState.draftContent);
            contentInputRef.current = draftState.draftContent;
          } else {
            setNoteContent(data.content || "");
            contentInputRef.current = data.content || "";
          }

          if (draftState?.draftLabels !== undefined) {
            setNoteLabels(draftState.draftLabels);
          } else {
            setNoteLabels(data.labels || []);
          }

          if (draftState?.draftCollaborators !== undefined) {
            setCollaborators(draftState.draftCollaborators);
          } else {
            setCollaborators(data.sharedWith || []);
          }

          if (draftState?.draftFontStyle) {
            setFontStyle(draftState.draftFontStyle);
          } else if (data.fontStyle) {
            setFontStyle(data.fontStyle);
          }
        } else {
          console.warn("Target note context missing.");
          navigate("/notes");
        }
      } catch (err) {
        console.error("Error retrieving note context data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchNote();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isEditMode, navigate]);

  const handleTitleChange = (e) => {
    setNoteTitle(e.target.value);
    titleInputRef.current = e.target.value;
  };

  const handleFontChange = (e) => {
    setFontStyle(e.target.value);
  };

  // Fetch all existing labels applied across user notes
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, "notes"), where("owners", "array-contains", user.uid));
    getDocs(q)
      .then((snapshot) => {
        const labelSet = new Set();
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          (data.labels || []).forEach((label) => {
            if (label !== "Shared") labelSet.add(label);
          });
        });
        setLabels(Array.from(labelSet).sort((a, b) => a.localeCompare(b)));
      })
      .catch(console.error);
  }, [user]);

  // Fetch friends list
  const fetchCurrentUsersFriends = async () => {
    if (!user) return;
    setLoadingFriends(true);
    try {
      const currentUserDocRef = doc(db, "users", user.uid);
      const currentUserDocSnap = await getDoc(currentUserDocRef);

      if (currentUserDocSnap.exists()) {
        const currentUserData = currentUserDocSnap.data();
        const friendsUids = currentUserData.friends || [];

        if (friendsUids.length > 0) {
          const resolvedFriends = [];
          const chunkSize = 30;

          for (let i = 0; i < friendsUids.length; i += chunkSize) {
            const chunk = friendsUids.slice(i, i + chunkSize);
            const friendsQuery = query(
              collection(db, "users"),
              where(documentId(), "in", chunk)
            );

            const querySnapshot = await getDocs(friendsQuery);
            querySnapshot.forEach((docSnap) => {
              const data = docSnap.data();
              resolvedFriends.push({
                uid: docSnap.id,
                name: data.name || data.displayName || "Anonymous User",
                username: data.username || "No username Provided",
                photoURL: data.photoURL || data.profilePic || "",
              });
            });
          }
          setFriendsList(resolvedFriends);
        } else {
          setFriendsList([]);
        }
      }
    } catch (err) {
      console.error("Failed to query records from current user's friends list:", err);
    } finally {
      setLoadingFriends(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchCurrentUsersFriends();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Auto-save note
  useEffect(() => {
    if (!user) return;
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);

    autoSaveTimerRef.current = setTimeout(async () => {
      const finalTitle = titleInputRef.current;
      const finalContent = contentInputRef.current;

      if (!finalTitle.trim() && !finalContent.trim()) return;

      try {
        setAutoSaveStatus("saving");
        if (currentNoteId) {
          await updateDoc(doc(db, "notes", currentNoteId), {
            title: finalTitle,
            content: finalContent,
            sharedWith: collaborators,
            labels: noteLabels,
            fontStyle: fontStyle,
          });
        } else {
          const docRef = await addDoc(collection(db, "notes"), {
            title: finalTitle,
            content: finalContent,
            owners: [user.uid],
            sharedWith: collaborators,
            labels: noteLabels,
            pinned: false,
            fontStyle: fontStyle,
            createdAt: serverTimestamp(),
          });
          setCurrentNoteId(docRef.id);
          window.history.replaceState(null, "", `/notes/${docRef.id}/workspace`);
        }
        setAutoSaveStatus("saved");
        setTimeout(() => setAutoSaveStatus(""), 2000);
      } catch (error) {
        console.error("Auto-save operation exception fault:", error);
        setAutoSaveStatus("");
      }
    }, 1200);

    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, [noteTitle, noteContent, currentNoteId, collaborators, noteLabels, user, fontStyle]);

  const handleSaveNote = useCallback(async () => {
    if (!user || (!noteTitle.trim() && !noteContent.trim())) return;
    isExplicitActionRef.current = true;
    setSaving(true);
    try {
      if (currentNoteId) {
        await updateDoc(doc(db, "notes", currentNoteId), {
          title: noteTitle,
          content: noteContent,
          sharedWith: collaborators,
          labels: noteLabels,
          fontStyle: fontStyle,
        });
        notifyNoteUpdated({ id: currentNoteId, title: noteTitle, sharedWith: collaborators }, user).catch(() => {});
      } else {
        const docRef = await addDoc(collection(db, "notes"), {
          title: noteTitle,
          content: noteContent,
          owners: [user.uid],
          sharedWith: collaborators,
          labels: noteLabels,
          pinned: false,
          fontStyle: fontStyle,
          createdAt: serverTimestamp(),
        });
        notifyNoteCreated({ id: docRef.id, title: noteTitle }, user).catch(() => {});
        for (const cUid of collaborators) {
          notifyNoteShared({ id: docRef.id, title: noteTitle }, cUid, user).catch(() => {});
        }
      }
      navigate(-1);
    } catch (error) {
      console.error("Manual transaction storage commit failure:", error);
    } finally {
      setSaving(false);
    }
  }, [currentNoteId, noteTitle, noteContent, collaborators, noteLabels, user, fontStyle, navigate]);

  const handleToggleLabelMemo = useCallback((label) => {
    setNoteLabels((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]
    );
  }, []);

  const handleAddNewLabel = () => {
    const sanitized = newLabelText.trim();
    if (!sanitized) return;
    if (!labels.includes(sanitized)) {
      setLabels((prev) => [...prev, sanitized].sort((a, b) => a.localeCompare(b)));
    }
    if (!noteLabels.includes(sanitized)) {
      setNoteLabels((prev) => [...prev, sanitized]);
    }
    setNewLabelText("");
  };

  const handleToggleCollaborator = (uid) => {
    setCollaborators((prev) =>
      prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
    );
  };

  const filteredFriends = useMemo(() => {
    return friendsList.filter(
      (f) =>
        f.name.toLowerCase().includes(searchCollaboratorQuery.toLowerCase()) ||
        (f.email && f.email.toLowerCase().includes(searchCollaboratorQuery.toLowerCase()))
    );
  }, [friendsList, searchCollaboratorQuery]);

  const applyFormat = useCallback(
    (format) => {
      const textarea = noteContentRef.current;
      if (!textarea) return;

      const start = textarea.selectionStart || 0;
      const end = textarea.selectionEnd || 0;
      const before = noteContent.slice(0, start);
      const selected = noteContent.slice(start, end);
      const after = noteContent.slice(end);

      const formatMap = {
        bold: `**${selected || "bold text"}**`,
        italic: `*${selected || "italic text"}*`,
        strikethrough: `~~${selected || "strikethrough text"}~~`,
        highlight: `==${selected || "highlighted text"}==`,
        code: `\`${selected || "code"}\``,
        codeblock: `\`\`\`\n${selected || "code block"}\n\`\`\``,
        h1: `\n# ${selected || "Heading 1"}\n`,
        h2: `\n## ${selected || "Heading 2"}\n`,
        h3: `\n### ${selected || "Heading 3"}\n`,
        subtitle: `\n## ${selected || "Subtitle"}\n`,
        caption: `\n.[${selected || "Caption standard snippet text"}]\n`,
        listBulleted: `\n- ${selected || "List item"}`,
        listNumbered: `\n1. ${selected || "List item"}`,
        taskList: `\n- [ ] ${selected || "Task item"}`,
        quote: `\n> ${selected || "Quote"}`,
        divider: `\n\n---\n\n`,
        link: `[${selected || "link text"}](https://)`,
        table: `\n| Column 1 | Column 2 |\n| --- | --- |\n| Item 1 | Item 2 |\n`,
      };

      const formatted = formatMap[format] || selected;
      const nextContent = before + formatted + after;
      setNoteContent(nextContent);
      contentInputRef.current = nextContent;

      requestAnimationFrame(() => {
        textarea.focus();
        const pos = before.length + formatted.length;
        textarea.setSelectionRange(pos, pos);
      });
    },
    [noteContent]
  );

  // Keyboard shortcut handler for editor
  const handleKeyDownEditor = (e) => {
    // Tab key inserts 2 spaces
    if (e.key === "Tab") {
      e.preventDefault();
      const textarea = noteContentRef.current;
      if (!textarea) return;
      const start = textarea.selectionStart || 0;
      const end = textarea.selectionEnd || 0;
      const next = noteContent.slice(0, start) + "  " + noteContent.slice(end);
      setNoteContent(next);
      contentInputRef.current = next;
      requestAnimationFrame(() => {
        textarea.setSelectionRange(start + 2, start + 2);
      });
      return;
    }

    // Ctrl+B / Cmd+B for bold
    if ((e.ctrlKey || e.metaKey) && (e.key === "b" || e.key === "B")) {
      e.preventDefault();
      applyFormat("bold");
      return;
    }

    // Ctrl+I / Cmd+I for italic
    if ((e.ctrlKey || e.metaKey) && (e.key === "i" || e.key === "I")) {
      e.preventDefault();
      applyFormat("italic");
      return;
    }

    // Ctrl+S / Cmd+S for save
    if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S")) {
      e.preventDefault();
      handleSaveNote();
      return;
    }
  };

  const handleSelectSuggestion = (suggestionText) => {
    setAiPrompt(suggestionText);
  };

  // Helper function to remove <think>...</think> reasoning blocks
  const stripReasoningProcess = (rawText) => {
    if (!rawText) return "";
    return rawText.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  };

  // Generate / Enhance Note using Groq API
  const handleExecuteAiPrompt = async () => {
    if (!aiPrompt.trim()) return;
    if (!aiApiKey) {
      alert("No valid Groq API key found in your user profile.");
      return;
    }

    setIsGenerating(true);

    try {
      const systemInstruction =
        "You are a concise AI note assistant. Write clear, well-summarized, and fully completed Markdown notes. Do NOT leave responses unfinished or truncated in the middle, and do NOT include internal reasoning, thinking tags, or meta explanations.";

      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${aiApiKey}`,
        },
        body: JSON.stringify({
          model: aiModel || "qwen/qwen3.6-27b",
          messages: [
            { role: "system", content: systemInstruction },
            {
              role: "user",
              content: `Existing Context:\n"""\n${noteContent}\n"""\n\nInstruction: ${aiPrompt}\n\nProvide a concise, summary-focused, and completely finished note output.`,
            },
          ],
          temperature: 0.7,
        }),
      });

      if (!response.ok) {
        throw new Error(`Groq API responded with status ${response.status}`);
      }

      const resultData = await response.json();
      const generatedRaw = resultData?.choices?.[0]?.message?.content || "";
      const cleanedGenerated = stripReasoningProcess(generatedRaw);

      if (cleanedGenerated) {
        const nextContent = noteContent
          ? `${noteContent}\n\n${cleanedGenerated}`
          : cleanedGenerated;
        setNoteContent(nextContent);
        contentInputRef.current = nextContent;
      }

      setAiPrompt("");
      setAiDrawerOpen(false);
    } catch (err) {
      console.error("AI Generation operation exception:", err);
      alert("AI Assistant generation failed: " + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  if (loading) {
    return (
      <ThemeProvider theme={theme}>
        <Box
          sx={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            height: "100vh",
            bgcolor: theme.palette.background.default,
          }}
        >
          <CircularProgress color="inherit" />
        </Box>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <BetaAccessGuard>
        <Box
          sx={{
            p: { xs: 2, md: 3, lg: 4 },
            px: { xs: 2, md: 4, lg: 5 },
            backgroundColor: theme.palette.background.default,
            color: theme.palette.text.primary,
            minHeight: "100vh",
            maxWidth: isDesktop ? 1680 : 700,
            mx: "auto",
            pb: { xs: 10, md: 5 },
            pt: { xs: 15, md: 3 },
            boxSizing: "border-box",
            position: "relative",
          }}
        >
          {/* Top/Bottom Gradients for mobile only */}
          {!isDesktop && (
            <>
              <Box
                sx={{
                  position: "fixed",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 120,
                  zIndex: 1100,
                  pointerEvents: "none",
                  background:
                    mode === "dark"
                      ? `linear-gradient(to bottom, rgba(12,12,12,1) 0%, rgba(12,12,12,0.85) 25%, rgba(12,12,12,0.55) 60%, rgba(12,12,12,0.15) 85%, transparent 100%)`
                      : `linear-gradient(to bottom, rgba(255, 255,255,1) 0%, rgba(255,255,255,0.88) 25%, rgba(255,255,255,0.58) 60%, rgba(255,255,255,0.18) 85%, transparent 100%)`,
                }}
              />
              <Box
                sx={{
                  position: "fixed",
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: 120,
                  zIndex: 100,
                  pointerEvents: "none",
                  background:
                    mode === "dark"
                      ? `linear-gradient(to top, rgba(12,12,12,1) 0%, rgba(12,12,12,0.85) 25%, rgba(12,12,12,0.55) 60%, rgba(12,12,12,0.15) 85%, transparent 100%)`
                      : `linear-gradient(to top, rgba(255,255,255,1) 0%, rgba(255,255,255,0.88) 25%, rgba(255,255,255,0.58) 60%, rgba(255,255,255,0.18) 85%, transparent 100%)`,
                }}
              />
            </>
          )}

          {isDesktop ? (
            /* ══════════════════════════════════════════════════════════════
               DESKTOP 2-COLUMN FULLY FLEDGED NOTES EDITOR
               Left: Notes List Sidebar
               Right: Full Desktop Notes Editor Canvas
               ══════════════════════════════════════════════════════════════ */
            <Box
              sx={{
                display: "flex",
                flexDirection: "row",
                gap: { md: 3.5, lg: 4.5 },
                width: "100%",
                alignItems: "flex-start",
              }}
            >
              {/* Left Column: Notes List Sidebar */}
              <NotesDesktopSidebar
                activeNoteId={currentNoteId || "new"}
                activeMode={isEditMode ? "edit" : "create"}
                preloadedLabels={labels}
                onSelectNote={(n) => navigate(`/notes/${n.id}/workspace`)}
                onCreateNewNote={() => navigate("/notes/new/workspace")}
              />

              {/* Right Column: Fully Fledged Notes Editor */}
              <Box
                sx={{
                  flex: 1,
                  minWidth: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: 2,
                }}
              >
                {/* ── Top Header Controls Bar ── */}
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    p: 1.5,
                    px: 2,
                    borderRadius: 5,
                    background: isDark
                      ? "rgba(255, 255, 255, 0.025)"
                      : "rgba(0, 0, 0, 0.015)",
                    backdropFilter: "blur(16px)",
                    boxShadow: isDark
                      ? "0 8px 30px rgba(0, 0, 0, 0.25)"
                      : "0 8px 30px rgba(0, 0, 0, 0.03)",
                    border: "none",
                  }}
                >
                  {/* Left: Back button & AutoSave indicator */}
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                    <Tooltip title="Back to Notes">
                      <IconButton
                        size="small"
                        onClick={() => navigate(-1)}
                        sx={{
                          p: 1,
                          borderRadius: 3.5,
                          background: isDark
                            ? "rgba(255, 255, 255, 0.06)"
                            : "rgba(0, 0, 0, 0.04)",
                          color: isDark ? "#ffffff" : "#0f172a",
                          "&:hover": {
                            background: isDark
                              ? "rgba(255, 255, 255, 0.12)"
                              : "rgba(0, 0, 0, 0.08)",
                          },
                        }}
                      >
                        <ArrowBackIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    {/* Auto-save status */}
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
                      {saving || autoSaveStatus === "saving" ? (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
                          <SyncIcon
                            sx={{
                              fontSize: 15,
                              color: theme.palette.warning.main,
                              animation: "spin 1.2s linear infinite",
                              "@keyframes spin": {
                                "0%": { transform: "rotate(0deg)" },
                                "100%": { transform: "rotate(360deg)" },
                              },
                            }}
                          />
                          <Typography
                            variant="caption"
                            sx={{
                              fontWeight: 700,
                              fontSize: "0.76rem",
                              color: theme.palette.warning.main,
                            }}
                          >
                            Saving...
                          </Typography>
                        </Box>
                      ) : autoSaveStatus === "saved" ? (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                          <CheckCircleOutlineIcon
                            sx={{ fontSize: 15, color: theme.palette.success.main }}
                          />
                          <Typography
                            variant="caption"
                            sx={{
                              fontWeight: 700,
                              fontSize: "0.76rem",
                              color: theme.palette.success.main,
                            }}
                          >
                            Saved
                          </Typography>
                        </Box>
                      ) : (
                        <Typography
                          variant="caption"
                          sx={{
                            fontWeight: 600,
                            fontSize: "0.76rem",
                            color: isDark ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.4)",
                          }}
                        >
                          All changes saved
                        </Typography>
                      )}
                    </Box>
                  </Box>

                  {/* Right: Stats, Font, Tools, Save Button */}
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
                    {/* Live document stats */}
                    <Box
                      sx={{
                        display: { xs: "none", lg: "flex" },
                        alignItems: "center",
                        gap: 1.2,
                        px: 1.2,
                        py: 0.4,
                        borderRadius: 3.5,
                        background: isDark
                          ? "rgba(255, 255, 255, 0.04)"
                          : "rgba(0, 0, 0, 0.03)",
                      }}
                    >
                      <Typography
                        variant="caption"
                        sx={{
                          fontWeight: 600,
                          fontSize: "0.75rem",
                          color: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.6)",
                        }}
                      >
                        {wordCount} {wordCount === 1 ? "word" : "words"}
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{
                          fontWeight: 600,
                          fontSize: "0.75rem",
                          color: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.6)",
                        }}
                      >
                        {readingTime} min read
                      </Typography>
                    </Box>

                    {/* Font Selector */}
                    <FormControl size="small" variant="standard">
                      <Select
                        value={fontStyle}
                        onChange={handleFontChange}
                        disableUnderline
                        IconComponent={FontDownloadIcon}
                        renderValue={(selected) => (
                          <Typography
                            variant="caption"
                            sx={{ textTransform: "capitalize", fontWeight: 700, px: 0.5 }}
                          >
                            {selected}
                          </Typography>
                        )}
                        sx={{
                          height: 32,
                          px: 1,
                          borderRadius: 3.5,
                          background: isDark
                            ? "rgba(255,255,255,0.06)"
                            : "rgba(0,0,0,0.04)",
                          color: "text.primary",
                          fontSize: "0.78rem",
                          "& .MuiSelect-icon": {
                            fontSize: "1rem",
                            right: 4,
                            color: isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)",
                          },
                          "& .MuiSelect-select": {
                            pr: "22px !important",
                            py: 0.4,
                          },
                        }}
                      >
                        <MenuItem value="monospace" style={{ fontFamily: getFontFamily("monospace") }}>
                          Monospace
                        </MenuItem>
                        <MenuItem value="sans" style={{ fontFamily: getFontFamily("sans") }}>
                          Sans-Serif
                        </MenuItem>
                        <MenuItem value="serif" style={{ fontFamily: getFontFamily("serif") }}>
                          Serif
                        </MenuItem>
                        <MenuItem value="dyslexic" style={{ fontFamily: getFontFamily("dyslexic") }}>
                          OpenDyslexic
                        </MenuItem>
                      </Select>
                    </FormControl>

                    {/* AI Writing Assistant Button (Dev Beta) */}
                    {isDevBeta && (
                      <Tooltip title="AI Note Assistant">
                        <IconButton
                          size="small"
                          onClick={() => setAiDrawerOpen(true)}
                          sx={{
                            borderRadius: 3.5,
                            p: 0.8,
                            background: isDark
                              ? "rgba(255, 255, 255, 0.08)"
                              : "rgba(0, 0, 0, 0.05)",
                            color: theme.palette.primary.main,
                            "&:hover": {
                              background: isDark
                                ? "rgba(255, 255, 255, 0.15)"
                                : "rgba(0, 0, 0, 0.09)",
                            },
                          }}
                        >
                          <AutoAwesomeIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}

                    {/* Collaborators button */}
                    <Tooltip title="Collaborators">
                      <IconButton
                        size="small"
                        onClick={() => {
                          setCollaboratorsDrawerOpen(true);
                          fetchCurrentUsersFriends();
                        }}
                        sx={{
                          borderRadius: 3.5,
                          p: 0.8,
                          background: isDark
                            ? "rgba(255, 255, 255, 0.06)"
                            : "rgba(0, 0, 0, 0.04)",
                          color: isDark ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.7)",
                          "&:hover": {
                            background: isDark
                              ? "rgba(255, 255, 255, 0.12)"
                              : "rgba(0, 0, 0, 0.08)",
                          },
                        }}
                      >
                        <PersonAddIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    {/* Labels button */}
                    <Tooltip title="Manage Labels">
                      <IconButton
                        size="small"
                        onClick={() => setLabelsDrawerOpen(true)}
                        sx={{
                          borderRadius: 3.5,
                          p: 0.8,
                          background: isDark
                            ? "rgba(255, 255, 255, 0.06)"
                            : "rgba(0, 0, 0, 0.04)",
                          color: isDark ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.7)",
                          "&:hover": {
                            background: isDark
                              ? "rgba(255, 255, 255, 0.12)"
                              : "rgba(0, 0, 0, 0.08)",
                          },
                        }}
                      >
                        <LabelOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    {/* Minimize to Floating Window Button */}
                    <Tooltip title="Minimize to Floating Window">
                      <IconButton
                        size="small"
                        onClick={handleMinimizeToFloating}
                        sx={{
                          borderRadius: 3.5,
                          p: 0.8,
                          background: isDark
                            ? "rgba(255, 255, 255, 0.06)"
                            : "rgba(0, 0, 0, 0.04)",
                          color: isDark ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.7)",
                          "&:hover": {
                            background: isDark
                              ? "rgba(255, 255, 255, 0.12)"
                              : "rgba(0, 0, 0, 0.08)",
                          },
                        }}
                      >
                        <RemoveIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    {/* Manual Save Button */}
                    <Button
                      variant="contained"
                      onClick={handleSaveNote}
                      disabled={saving}
                      size="small"
                      sx={{
                        borderRadius: 4.5,
                        px: 2.2,
                        py: 0.7,
                        textTransform: "none",
                        fontWeight: 700,
                        fontSize: "0.82rem",
                        bgcolor: isDark ? "#ffffff" : "#0f172a",
                        color: isDark ? "#000000" : "#ffffff",
                        boxShadow: "0 4px 14px rgba(0, 0, 0, 0.15)",
                        "&:hover": {
                          bgcolor: isDark ? "#e2e8f0" : "#1e293b",
                        },
                      }}
                    >
                      {saving ? "Saving..." : "Save Note"}
                    </Button>
                  </Box>
                </Box>

                {/* ── Main Editor Card ── */}
                <Box
                  sx={{
                    borderRadius: 6,
                    p: { md: 3.5, lg: 4 },
                    background: isDark
                      ? "linear-gradient(135deg, rgba(255, 255, 255, 0.035) 0%, rgba(255, 255, 255, 0.015) 100%)"
                      : "linear-gradient(135deg, rgba(0, 0, 0, 0.02) 0%, rgba(0, 0, 0, 0.008) 100%)",
                    backdropFilter: "blur(24px)",
                    WebkitBackdropFilter: "blur(24px)",
                    boxShadow: isDark
                      ? "0 16px 45px -15px rgba(0, 0, 0, 0.6), inset 0 1px 1px rgba(255, 255, 255, 0.08)"
                      : "0 16px 45px -15px rgba(0, 0, 0, 0.06), inset 0 1px 1px rgba(255, 255, 255, 0.9)",
                    border: "none",
                    display: "flex",
                    flexDirection: "column",
                    gap: 2,
                    minHeight: "75vh",
                  }}
                >
                  {/* Note Title Input */}
                  <TextField
                    placeholder="Untitled Note"
                    value={noteTitle}
                    onChange={handleTitleChange}
                    fullWidth
                    variant="standard"
                    InputProps={{
                      disableUnderline: true,
                      sx: {
                        fontSize: { md: "1.9rem", lg: "2.3rem" },
                        fontWeight: 800,
                        color: isDark ? "#ffffff" : "#0f172a",
                        px: 0,
                        fontFamily: dynamicFont,
                        letterSpacing: -0.5,
                        "& input::placeholder": {
                          opacity: 0.35,
                          fontStyle: "italic",
                        },
                      },
                    }}
                  />

                  {/* Attached Labels Row */}
                  <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center" }}>
                    {noteLabels.map((label) => (
                      <Chip
                        key={`desk-${label}`}
                        label={label}
                        onDelete={() => handleToggleLabelMemo(label)}
                        size="small"
                        sx={{
                          height: 28,
                          borderRadius: 3.5,
                          fontWeight: 700,
                          fontSize: "0.78rem",
                          background: isDark
                            ? "rgba(255, 255, 255, 0.14)"
                            : "rgba(15, 23, 42, 0.1)",
                          color: isDark ? "#ffffff" : "#0f172a",
                          border: "none",
                          "& .MuiChip-deleteIcon": {
                            color: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.5)",
                            fontSize: 16,
                            "&:hover": {
                              color: isDark ? "#ffffff" : "#000000",
                            },
                          },
                        }}
                      />
                    ))}

                    {labels
                      .filter((l) => !noteLabels.includes(l))
                      .slice(0, 4)
                      .map((label) => (
                        <Chip
                          key={`sugg-${label}`}
                          label={label}
                          onClick={() => handleToggleLabelMemo(label)}
                          size="small"
                          sx={{
                            height: 28,
                            borderRadius: 3.5,
                            fontWeight: 600,
                            fontSize: "0.78rem",
                            cursor: "pointer",
                            background: isDark
                              ? "rgba(255, 255, 255, 0.04)"
                              : "rgba(0, 0, 0, 0.03)",
                            color: isDark
                              ? "rgba(255, 255, 255, 0.6)"
                              : "rgba(0, 0, 0, 0.55)",
                            border: "none",
                            "&:hover": {
                              background: isDark
                                ? "rgba(255, 255, 255, 0.09)"
                                : "rgba(0, 0, 0, 0.06)",
                            },
                          }}
                        />
                      ))}

                    <Chip
                      label="+ Tag"
                      onClick={() => setLabelsDrawerOpen(true)}
                      size="small"
                      sx={{
                        height: 28,
                        borderRadius: 3.5,
                        fontWeight: 700,
                        fontSize: "0.78rem",
                        cursor: "pointer",
                        background: isDark
                          ? "rgba(255, 255, 255, 0.08)"
                          : "rgba(0, 0, 0, 0.06)",
                        color: isDark ? "#ffffff" : "#0f172a",
                        border: "none",
                        "&:hover": {
                          background: isDark
                            ? "rgba(255, 255, 255, 0.15)"
                            : "rgba(0, 0, 0, 0.1)",
                        },
                      }}
                    />
                  </Box>

                  {/* ── Permanent Desktop Formatting Ribbon (Strictly All in One Row) ── */}
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      flexWrap: "nowrap",
                      overflowX: "auto",
                      maxWidth: "100%",
                      width: "100%",
                      gap: 1.5,
                      py: 1,
                      px: 1.5,
                      borderRadius: 4.5,
                      background: isDark
                        ? "rgba(255, 255, 255, 0.035)"
                        : "rgba(0, 0, 0, 0.02)",
                      border: "none",
                      scrollbarWidth: "none",
                      "&::-webkit-scrollbar": { display: "none" },
                    }}
                  >
                    {/* Left Formatting Tools Group (No Wrap) */}
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.4, flexWrap: "nowrap", flexShrink: 0 }}>
                      {/* Headings */}
                      <Tooltip title="Heading 1 (#)">
                        <IconButton
                          size="small"
                          onClick={() => applyFormat("h1")}
                          sx={{ p: 0.8, borderRadius: 2.5 }}
                        >
                          <TitleIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Heading 2 (##)">
                        <IconButton
                          size="small"
                          onClick={() => applyFormat("h2")}
                          sx={{ p: 0.8, borderRadius: 2.5 }}
                        >
                          <TitleIcon fontSize="small" sx={{ transform: "scale(0.85)" }} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Heading 3 (###)">
                        <IconButton
                          size="small"
                          onClick={() => applyFormat("h3")}
                          sx={{ p: 0.8, borderRadius: 2.5 }}
                        >
                          <TitleIcon fontSize="small" sx={{ transform: "scale(0.72)" }} />
                        </IconButton>
                      </Tooltip>

                      <Box
                        sx={{
                          width: 1,
                          height: 20,
                          bgcolor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)",
                          mx: 0.5,
                        }}
                      />

                      {/* Text Styles */}
                      <Tooltip title="Bold (Ctrl+B)">
                        <IconButton
                          size="small"
                          onClick={() => applyFormat("bold")}
                          sx={{ p: 0.8, borderRadius: 2.5 }}
                        >
                          <FormatBoldIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Italic (Ctrl+I)">
                        <IconButton
                          size="small"
                          onClick={() => applyFormat("italic")}
                          sx={{ p: 0.8, borderRadius: 2.5 }}
                        >
                          <FormatItalicIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Strikethrough (~~)">
                        <IconButton
                          size="small"
                          onClick={() => applyFormat("strikethrough")}
                          sx={{ p: 0.8, borderRadius: 2.5 }}
                        >
                          <FormatStrikethroughIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Underline / Highlight">
                        <IconButton
                          size="small"
                          onClick={() => applyFormat("highlight")}
                          sx={{ p: 0.8, borderRadius: 2.5 }}
                        >
                          <FormatUnderlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Inline Code">
                        <IconButton
                          size="small"
                          onClick={() => applyFormat("code")}
                          sx={{ p: 0.8, borderRadius: 2.5 }}
                        >
                          <CodeIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Box
                        sx={{
                          width: 1,
                          height: 20,
                          bgcolor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)",
                          mx: 0.5,
                        }}
                      />

                      {/* Lists */}
                      <Tooltip title="Bullet List (- )">
                        <IconButton
                          size="small"
                          onClick={() => applyFormat("listBulleted")}
                          sx={{ p: 0.8, borderRadius: 2.5 }}
                        >
                          <FormatListBulletedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Numbered List (1. )">
                        <IconButton
                          size="small"
                          onClick={() => applyFormat("listNumbered")}
                          sx={{ p: 0.8, borderRadius: 2.5 }}
                        >
                          <FormatListNumberedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Checklist / Task List (- [ ])">
                        <IconButton
                          size="small"
                          onClick={() => applyFormat("taskList")}
                          sx={{ p: 0.8, borderRadius: 2.5 }}
                        >
                          <CheckBoxOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Box
                        sx={{
                          width: 1,
                          height: 20,
                          bgcolor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)",
                          mx: 0.5,
                        }}
                      />

                      {/* Inserts */}
                      <Tooltip title="Quote (> )">
                        <IconButton
                          size="small"
                          onClick={() => applyFormat("quote")}
                          sx={{ p: 0.8, borderRadius: 2.5 }}
                        >
                          <FormatQuoteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Code Block (```)">
                        <IconButton
                          size="small"
                          onClick={() => applyFormat("codeblock")}
                          sx={{ p: 0.8, borderRadius: 2.5 }}
                        >
                          <CodeIcon fontSize="small" sx={{ transform: "scale(1.2)" }} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Divider Line (---)">
                        <IconButton
                          size="small"
                          onClick={() => applyFormat("divider")}
                          sx={{ p: 0.8, borderRadius: 2.5 }}
                        >
                          <HorizontalRuleIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Insert Link [text](url)">
                        <IconButton
                          size="small"
                          onClick={() => applyFormat("link")}
                          sx={{ p: 0.8, borderRadius: 2.5 }}
                        >
                          <LinkIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Insert Table">
                        <IconButton
                          size="small"
                          onClick={() => applyFormat("table")}
                          sx={{ p: 0.8, borderRadius: 2.5 }}
                        >
                          <TableChartOutlinedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Box>

                    {/* Right View Switcher Pills */}
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 0.5,
                        p: 0.4,
                        borderRadius: 3.5,
                        flexShrink: 0,
                        background: isDark
                          ? "rgba(255, 255, 255, 0.05)"
                          : "rgba(0, 0, 0, 0.04)",
                      }}
                    >
                      <Button
                        size="small"
                        startIcon={<EditNoteIcon sx={{ fontSize: 16 }} />}
                        onClick={() => setDesktopViewMode("write")}
                        sx={{
                          py: 0.4,
                          px: 1.2,
                          borderRadius: 3,
                          fontSize: "0.75rem",
                          fontWeight: desktopViewMode === "write" ? 800 : 600,
                          textTransform: "none",
                          background: desktopViewMode === "write"
                            ? isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.09)"
                            : "transparent",
                          color: desktopViewMode === "write"
                            ? isDark ? "#ffffff" : "#0f172a"
                            : isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.6)",
                          "&:hover": {
                            background: isDark
                              ? "rgba(255,255,255,0.1)"
                              : "rgba(0,0,0,0.06)",
                          },
                        }}
                      >
                        Write
                      </Button>

                      <Button
                        size="small"
                        startIcon={<VerticalSplitIcon sx={{ fontSize: 16 }} />}
                        onClick={() => setDesktopViewMode("split")}
                        sx={{
                          py: 0.4,
                          px: 1.2,
                          borderRadius: 3,
                          fontSize: "0.75rem",
                          fontWeight: desktopViewMode === "split" ? 800 : 600,
                          textTransform: "none",
                          background: desktopViewMode === "split"
                            ? isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.09)"
                            : "transparent",
                          color: desktopViewMode === "split"
                            ? isDark ? "#ffffff" : "#0f172a"
                            : isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.6)",
                          "&:hover": {
                            background: isDark
                              ? "rgba(255,255,255,0.1)"
                              : "rgba(0,0,0,0.06)",
                          },
                        }}
                      >
                        Split View
                      </Button>

                      <Button
                        size="small"
                        startIcon={<VisibilityOutlinedIcon sx={{ fontSize: 16 }} />}
                        onClick={() => setDesktopViewMode("preview")}
                        sx={{
                          py: 0.4,
                          px: 1.2,
                          borderRadius: 3,
                          fontSize: "0.75rem",
                          fontWeight: desktopViewMode === "preview" ? 800 : 600,
                          textTransform: "none",
                          background: desktopViewMode === "preview"
                            ? isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.09)"
                            : "transparent",
                          color: desktopViewMode === "preview"
                            ? isDark ? "#ffffff" : "#0f172a"
                            : isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.6)",
                          "&:hover": {
                            background: isDark
                              ? "rgba(255,255,255,0.1)"
                              : "rgba(0,0,0,0.06)",
                          },
                        }}
                      >
                        Preview
                      </Button>
                    </Box>
                  </Box>

                  {/* ── Editor Canvas: Write / Split / Preview ── */}
                  <Box sx={{ flex: 1, display: "flex", flexDirection: "column", minHeight: "55vh" }}>
                    {desktopViewMode === "write" && (
                      <TextField
                        placeholder="Start writing in markdown or plain text..."
                        value={noteContent}
                        onChange={(e) => {
                          setNoteContent(e.target.value);
                          contentInputRef.current = e.target.value;
                        }}
                        onKeyDown={handleKeyDownEditor}
                        fullWidth
                        multiline
                        minRows={18}
                        variant="standard"
                        inputRef={noteContentRef}
                        InputProps={{ disableUnderline: true }}
                        sx={{
                          flex: 1,
                          "& .MuiInputBase-root": {
                            color: isDark ? "#f3f4f6" : "#1f2937",
                            fontFamily: dynamicFont,
                            fontSize: "1.06rem",
                            lineHeight: 1.7,
                            letterSpacing: "0.005em",
                            alignItems: "flex-start",
                          },
                          "& .MuiInputBase-input": {
                            padding: 0,
                            margin: 0,
                            whiteSpace: "pre-wrap",
                          },
                          "& .MuiInputBase-input::placeholder": {
                            color: isDark ? "#4b5563" : "#9ca3af",
                            opacity: 0.8,
                            fontStyle: "normal",
                          },
                        }}
                      />
                    )}

                    {desktopViewMode === "split" && (
                      <Box
                        sx={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: 3.5,
                          flex: 1,
                          alignItems: "stretch",
                        }}
                      >
                        {/* Left: Raw Textarea */}
                        <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
                          <TextField
                            placeholder="Type markdown here..."
                            value={noteContent}
                            onChange={(e) => {
                              setNoteContent(e.target.value);
                              contentInputRef.current = e.target.value;
                            }}
                            onKeyDown={handleKeyDownEditor}
                            fullWidth
                            multiline
                            minRows={18}
                            variant="standard"
                            inputRef={noteContentRef}
                            InputProps={{ disableUnderline: true }}
                            sx={{
                              flex: 1,
                              "& .MuiInputBase-root": {
                                color: isDark ? "#f3f4f6" : "#1f2937",
                                fontFamily: dynamicFont,
                                fontSize: "1.02rem",
                                lineHeight: 1.7,
                                alignItems: "flex-start",
                              },
                              "& .MuiInputBase-input": {
                                padding: 0,
                                margin: 0,
                                whiteSpace: "pre-wrap",
                              },
                            }}
                          />
                        </Box>

                        {/* Right: Live Rendered Preview */}
                        <Box
                          sx={{
                            p: 2.5,
                            borderRadius: 4.5,
                            background: isDark
                              ? "rgba(0, 0, 0, 0.25)"
                              : "rgba(255, 255, 255, 0.45)",
                            backdropFilter: "blur(12px)",
                            overflowY: "auto",
                            maxHeight: "75vh",
                            boxShadow: isDark
                              ? "inset 0 1px 2px rgba(255,255,255,0.04)"
                              : "inset 0 1px 2px rgba(0,0,0,0.03)",
                            border: "none",
                          }}
                        >
                          <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
                            {noteContent || "*Live rendered markdown preview will appear here*"}
                          </ReactMarkdown>
                        </Box>
                      </Box>
                    )}

                    {desktopViewMode === "preview" && (
                      <Box
                        sx={{
                          p: { md: 2, lg: 3 },
                          borderRadius: 4.5,
                          background: isDark
                            ? "rgba(0, 0, 0, 0.2)"
                            : "rgba(255, 255, 255, 0.4)",
                          backdropFilter: "blur(12px)",
                          overflowY: "auto",
                          maxHeight: "75vh",
                          border: "none",
                        }}
                      >
                        <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
                          {noteContent || "*Empty note content*"}
                        </ReactMarkdown>
                      </Box>
                    )}
                  </Box>
                </Box>
              </Box>
            </Box>
          ) : (
            /* ══════════════════════════════════════════════════════════════
               MOBILE SINGLE-COLUMN VIEW & WORKSPACE
               Preserving exact mobile layout and bottom docks
               ══════════════════════════════════════════════════════════════ */
            <>
              {/* Action Header Panel */}
              <Box
                sx={{
                  position: "fixed",
                  top: 52,
                  left: 16,
                  right: 16,
                  zIndex: 1200,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  px: 1,
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <IconButton
                    onClick={() => navigate(-1)}
                    sx={{
                      borderRadius: 8,
                      p: 1.5,
                      backdropFilter: "blur(10px)",
                      boxShadow:
                        theme.palette.mode === "dark"
                          ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                          : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                      color: mode === "dark" ? "#fff" : "#000",
                      background: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                      "&:hover": {
                        background: mode === "dark" ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)",
                      },
                    }}
                  >
                    <ArrowBackIcon />
                  </IconButton>

                  <Box>
                    <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                      {isEditMode ? "Edit Note" : "Create Note"}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        display: "block",
                        mt: 0.3,
                        fontWeight: 600,
                        color:
                          saving || autoSaveStatus === "saving"
                            ? theme.palette.warning.main
                            : autoSaveStatus === "saved"
                            ? theme.palette.success.main
                            : "text.secondary",
                      }}
                    >
                      {saving || autoSaveStatus === "saving"
                        ? "Saving..."
                        : autoSaveStatus === "saved"
                        ? "✓ Saved"
                        : ""}
                    </Typography>
                  </Box>
                </Box>

                <Button
                  variant="contained"
                  onClick={handleSaveNote}
                  disabled={saving}
                  sx={{
                    borderRadius: 8,
                    px: 3,
                    py: 1.2,
                    color: mode === "dark" ? "#fff" : "#000",
                    background: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0, 0, 0, 0.04)",
                    backdropFilter: "blur(10px)",
                    boxShadow:
                      theme.palette.mode === "dark"
                        ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                        : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                    "&:hover": {
                      background: mode === "dark" ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.95)",
                    },
                  }}
                >
                  {saving ? "Saving..." : "Save"}
                </Button>
              </Box>

              <Box
                sx={{
                  position: "relative",
                  flexGrow: 1,
                  display: "flex",
                  flexDirection: "column",
                  minHeight: "60vh",
                }}
              >
                {/* Title Input */}
                <TextField
                  placeholder="Enter title..."
                  value={noteTitle}
                  onChange={handleTitleChange}
                  fullWidth
                  variant="standard"
                  InputProps={{
                    disableUnderline: true,
                    sx: {
                      fontSize: 30,
                      fontWeight: 600,
                      color: mode === "dark" ? "#fff" : "#111",
                      px: 0,
                      transition: "all .25s ease",
                      fontFamily: getFontFamily(fontStyle),
                      "& input::placeholder": { opacity: 0.5 },
                    },
                  }}
                />

                {/* Labels View Wrapper List */}
                <Box
                  sx={{
                    display: "flex",
                    gap: 1,
                    mt: 1,
                    mb: 2,
                    flexWrap: "wrap",
                    alignItems: "center",
                  }}
                >
                  {noteLabels.map((label) => (
                    <Chip
                      key={`attached-${label}`}
                      label={label}
                      onClick={() => handleToggleLabelMemo(label)}
                      size="small"
                      variant="filled"
                      sx={{
                        px: 0.5,
                        height: 30,
                        borderRadius: 6,
                        fontWeight: 600,
                        transition: "all .25s ease",
                        border: 0,
                        color: mode === "dark" ? "#000" : "#fff",
                        backgroundColor: mode === "dark" ? "#ffffff" : "rgba(21, 21, 21, 0.86)",
                        boxShadow:
                          mode === "dark"
                            ? `inset 0 1px 1px rgba(52, 52, 52, 0.96), inset 0 -1px 1px rgba(31, 31, 31, 0.68)`
                            : `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`,
                        "&:hover": {
                          transform: "translateY(-2px)",
                          background: theme.palette.primary.dark,
                        },
                      }}
                    />
                  ))}

                  {labels
                    .filter((label) => !noteLabels.includes(label))
                    .slice(0, 4)
                    .map((label) => (
                      <Chip
                        key={`suggested-${label}`}
                        label={label}
                        onClick={() => handleToggleLabelMemo(label)}
                        size="small"
                        variant="outlined"
                        sx={{
                          px: 0.5,
                          height: 30,
                          borderRadius: 6,
                          fontWeight: 600,
                          transition: "all .25s ease",
                          color: mode === "dark" ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.6)",
                          borderStyle: "dashed",
                          background: "transparent",
                          "&:hover": {
                            transform: "translateY(-2px)",
                            background:
                              mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.04)",
                          },
                        }}
                      />
                    ))}

                  <Chip
                    label="+"
                    onClick={() => setLabelsDrawerOpen(true)}
                    size="small"
                    variant="outlined"
                    sx={{
                      height: 30,
                      borderRadius: 6,
                      fontWeight: 700,
                      color: theme.palette.text.main,
                      background:
                        mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.8)",
                      backdropFilter: "blur(10px)",
                      boxShadow:
                        theme.palette.mode === "dark"
                          ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                          : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                      cursor: "pointer",
                      transition: "all .2s ease",
                      "& .MuiChip-label": { px: 1.5 },
                    }}
                  />
                </Box>

                {/* Note Editor Canvas */}
                <TextField
                  placeholder="Start writing your note..."
                  value={noteContent}
                  onChange={(e) => {
                    setNoteContent(e.target.value);
                    contentInputRef.current = e.target.value;
                  }}
                  onClick={handleEditorClickOrFocus}
                  onFocus={handleEditorClickOrFocus}
                  fullWidth
                  multiline
                  minRows={12}
                  variant="standard"
                  inputRef={noteContentRef}
                  InputProps={{ disableUnderline: true }}
                  sx={{
                    flex: 1,
                    mb: 2,
                    py: 2,
                    "& .MuiInputBase-root": {
                      color: mode === "dark" ? "#f3f4f6" : "#1f2937",
                      fontFamily: getFontFamily(fontStyle),
                      fontSize: "1.05rem",
                      lineHeight: 1.65,
                      letterSpacing: "0.005em",
                      alignItems: "flex-start",
                    },
                    "& .MuiInputBase-input": { padding: 0, margin: 0, whiteSpace: "pre-wrap" },
                    "& .MuiInputBase-input::placeholder": {
                      color: mode === "dark" ? "#4b5563" : "#9ca3af",
                      opacity: 1,
                      fontStyle: "normal",
                      letterSpacing: "0.01em",
                    },
                  }}
                />
              </Box>

              {/* Bottom Toolbar & Action Bar for mobile */}
              <Box
                sx={{
                  position: "fixed",
                  bottom: 24,
                  left: 24,
                  right: 24,
                  maxWidth: 652,
                  mx: "auto",
                  zIndex: 100,
                  display: "flex",
                  flexDirection: "column",
                  gap: 1.5,
                  pointerEvents: "none",
                  "& > *": { pointerEvents: "auto" },
                }}
              >
                {/* Side Element Bar */}
                <Grow in={Boolean(layoutBar)} timeout={{ enter: 450, exit: 250 }} unmountOnExit>
                  <Box
                    sx={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 1.5,
                      position: "absolute",
                      right: 0,
                      bottom: 120,
                      width: 20,
                      borderRadius: 2.5,
                      p: 0.5,
                      height: "auto",
                      alignItems: "center",
                      boxShadow: "none",
                      transformOrigin: "right bottom",
                      transition:
                        "transform 0.3s cubic-bezier(0.25, 1, 0.5, 1), opacity 0.25s linear",
                      "@keyframes buttonPop": {
                        "0%": { transform: "scale(0.4) translateY(20px)", opacity: 0 },
                        "70%": { transform: "scale(1.1) translateY(-3px)" },
                        "100%": { transform: "scale(1) translateY(0)", opacity: 1 },
                      },
                    }}
                  >
                    {[
                      { title: "Heading 1", type: "h1", icon: <TitleIcon fontSize="small" />, delay: "0ms" },
                      {
                        title: "Heading 2",
                        type: "h2",
                        icon: <TitleIcon fontSize="small" style={{ transform: "scale(0.85)" }} />,
                        delay: "40ms",
                      },
                      {
                        title: "Subtitle",
                        type: "subtitle",
                        icon: <SubtitlesIcon fontSize="small" />,
                        delay: "80ms",
                      },
                      {
                        title: "Caption",
                        type: "caption",
                        icon: <ClosedCaptionIcon fontSize="small" />,
                        delay: "120ms",
                      },
                      {
                        title: "Inline Code",
                        type: "code",
                        icon: <CodeIcon fontSize="small" />,
                        delay: "160ms",
                      },
                      {
                        title: "Code Block",
                        type: "codeblock",
                        icon: <CodeIcon fontSize="small" style={{ transform: "scale(1.2)" }} />,
                        delay: "200ms",
                      },
                    ].map((btn) => (
                      <Tooltip key={btn.type} title={btn.title}>
                        <IconButton
                          onClick={() => applyFormat(btn.type)}
                          size="small"
                          sx={{
                            backdropFilter: "blur(20px) saturate(200%)",
                            WebkitBackdropFilter: "blur(20px) saturate(200%)",
                            borderRadius: 6,
                            background:
                              mode === "dark" ? "rgba(171, 171, 171, 0.08)" : "rgba(230, 230, 230, 0.29)",
                            p: 1.3,
                            boxShadow:
                              theme.palette.mode === "dark"
                                ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                                : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                            animation: `buttonPop 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) ${btn.delay} backwards`,
                            transition:
                              "transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.575), background-color 0.2s",
                            "&:hover": {
                              transform: "scale(1.18) translateY(-2px)",
                              background:
                                mode === "dark"
                                  ? "rgba(40, 40, 40, 0.95)"
                                  : "rgba(240, 240, 240, 0.95)",
                            },
                            "&:active": { transform: "scale(0.92) translateY(1px)" },
                          }}
                        >
                          {btn.icon}
                        </IconButton>
                      </Tooltip>
                    ))}
                  </Box>
                </Grow>

                {/* Main Formatting Toolbar */}
                <Grow in={Boolean(showToolbar)} timeout={200} unmountOnExit>
                  <Box display="flex" justifyContent="center" sx={{ transformOrigin: "center bottom" }}>
                    <Stack
                      direction="row"
                      spacing={1.5}
                      sx={{
                        borderRadius: 6,
                        background:
                          mode === "dark" ? "rgba(20, 20, 20, 0.08)" : "rgba(255, 255, 255, 0.29)",
                        p: 1,
                        backdropFilter: "blur(10px) saturate(200%)",
                        WebkitBackdropFilter: "blur(10px) saturate(200%)",
                        alignItems: "center",
                        boxShadow:
                          theme.palette.mode === "dark"
                            ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                            : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                      }}
                    >
                      <Tooltip title="Bold (Ctrl+B)">
                        <IconButton size="small" onClick={() => applyFormat("bold")}>
                          <FormatBoldIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Italic (Ctrl+I)">
                        <IconButton size="small" onClick={() => applyFormat("italic")}>
                          <FormatItalicIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Bullet List">
                        <IconButton size="small" onClick={() => applyFormat("listBulleted")}>
                          <FormatListBulletedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Numbered List">
                        <IconButton size="small" onClick={() => applyFormat("listNumbered")}>
                          <FormatListNumberedIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Quote">
                        <IconButton size="small" onClick={() => applyFormat("quote")}>
                          <FormatQuoteIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Box
                        sx={{
                          height: 24,
                          bgcolor: mode === "dark" ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.15)", width: 1,
                          mx: 0.5,
                        }}
                      />
                      <FormControl size="small" variant="standard">
                        <Select
                          value={fontStyle}
                          onChange={handleFontChange}
                          disableUnderline
                          IconComponent={FontDownloadIcon}
                          renderValue={(selected) => (
                            <Typography
                              variant="caption"
                              sx={{ textTransform: "capitalize", fontWeight: 600, px: 0.5 }}
                            >
                              {selected}
                            </Typography>
                          )}
                          sx={{
                            color: "text.primary",
                            fontSize: "0.75rem",
                            "& .MuiSelect-icon": {
                              fontSize: "1rem",
                              right: 4,
                              color:
                                mode === "dark" ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)",
                            },
                            "& .MuiSelect-select": {
                              pr: "24px !important",
                              pl: 1,
                              py: 0.5,
                              display: "flex",
                              alignItems: "center",
                            },
                          }}
                        >
                          <MenuItem
                            value="monospace"
                            style={{ fontFamily: getFontFamily("monospace") }}
                          >
                            Monospace
                          </MenuItem>
                          <MenuItem value="sans" style={{ fontFamily: getFontFamily("sans") }}>
                            Sans-Serif
                          </MenuItem>
                          <MenuItem value="serif" style={{ fontFamily: getFontFamily("serif") }}>
                            Serif
                          </MenuItem>
                          <MenuItem
                            value="dyslexic"
                            style={{ fontFamily: getFontFamily("dyslexic") }}
                          >
                            OpenDyslexic
                          </MenuItem>
                        </Select>
                      </FormControl>
                    </Stack>
                  </Box>
                </Grow>

                {/* Sticky Footer Shortcuts Bar */}
                <Box
                  sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
                >
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{
                      ...glass(mode),
                      p: 1,
                      borderRadius: 8,
                      backgroundColor: showToolbar
                        ? mode === "dark"
                          ? "rgba(255, 255, 255, 0.81)"
                          : "rgba(0, 0, 0, 0.83)"
                        : "transparent",
                    }}
                  >
                    <Tooltip title="Formatting Controls">
                      <IconButton
                        size="small"
                        onClick={() => {
                          setShowToolbar(!showToolbar);
                          setLayoutBar(!layoutBar);
                        }}
                        sx={{ color: showToolbar ? theme.palette.primary.main : "inherit" }}
                      >
                        <TextFieldsIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Stack>

                  <Stack direction="row" spacing={1} sx={{ ...glass(mode), p: 1, borderRadius: 8 }}>
                    {/* AI Assistant Drawer Trigger (Dev Beta users only) */}
                    {isDevBeta && (
                      <Tooltip title="Write with AI">
                        <IconButton
                          size="small"
                          sx={{ p: 1, color: theme.palette.primary.main }}
                          onClick={() => setAiDrawerOpen(true)}
                        >
                          <AutoAwesomeIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}

                    <IconButton
                      size="small"
                      sx={{ p: 1 }}
                      onClick={() => {
                        setCollaboratorsDrawerOpen(true);
                        fetchCurrentUsersFriends();
                      }}
                    >
                      <PersonAddIcon fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      sx={{ p: 1 }}
                      onClick={() => setLabelsDrawerOpen(true)}
                    >
                      <LabelOutlinedIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                </Box>
              </Box>
            </>
          )}

          {/* ══════════════════════════════════════════════════════════════
             SHARED DRAWERS (AVAILABLE ACROSS MOBILE & DESKTOP)
             ══════════════════════════════════════════════════════════════ */}

          {/* AI WRITING ASSISTANT DRAWER (Dev Beta users only) */}
          {isDevBeta && (
            <SwipeableDrawer
              anchor="bottom"
              open={aiDrawerOpen}
              onClose={() => setAiDrawerOpen(false)}
              onOpen={() => {}}
              disableSwipeToOpen
              PaperProps={{
                sx: {
                  borderRadius: 8,
                  p: 4,
                  pt: 2,
                  minHeight: "45vh",
                  maxHeight: "85vh",
                  background:
                    mode === "dark" ? "rgba(20,20,20,0.85)" : "rgba(255,255,255,0.85)",
                  backdropFilter: "blur(20px)",
                  boxShadow:
                    theme.palette.mode === "dark"
                      ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                      : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                  maxWidth: 680,
                  mx: "auto",
                  m: 2,
                },
              }}
              ModalProps={{
                BackdropProps: {
                  sx: {
                    backdropFilter: "blur(10px)",
                    backgroundColor: "rgba(0,0,0,0.2)",
                  },
                },
              }}
            >
              <Box sx={{ display: "flex", justifyContent: "center", pb: 2 }}>
                <Box
                  sx={{
                    width: 60,
                    height: 5,
                    borderRadius: 999,
                    background: mode === "dark" ? "#f1f1f127" : "#0c0c0c3e",
                    cursor: "grab",
                  }}
                />
              </Box>

              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  mb: 2,
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <AutoAwesomeIcon color="primary" />
                  <Typography variant="h6" fontWeight={700}>
                    AI Note Assistant
                  </Typography>
                </Box>

                {/* Model Selector Dropdown */}
                {availableModels.length > 0 && (
                  <FormControl size="small" variant="outlined">
                    <Select
                      value={aiModel}
                      onChange={(e) => setAiModel(e.target.value)}
                      sx={{
                        borderRadius: 4,
                        fontSize: "0.8rem",
                        fontWeight: 600,
                        height: 32,
                      }}
                    >
                      {availableModels.map((m) => (
                        <MenuItem key={m} value={m}>
                          {m}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}
              </Box>

              {/* Prompt Suggestions */}
              <Typography variant="caption" fontWeight={600} color="text.secondary" mb={1}>
                Prompt Suggestions (Tap to fill prompt)
              </Typography>
              <Box
                sx={{
                  display: "flex",
                  gap: 1,
                  flexWrap: "wrap",
                  mb: 3,
                  maxHeight: 120,
                  overflowY: "auto",
                }}
              >
                {PROMPT_SUGGESTIONS.map((suggestion, idx) => (
                  <Chip
                    key={idx}
                    label={suggestion}
                    onClick={() => handleSelectSuggestion(suggestion)}
                    variant="outlined"
                    size="small"
                    sx={{
                      borderRadius: 4,
                      fontWeight: 500,
                      cursor: "pointer",
                      background:
                        mode === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.03)",
                      "&:hover": {
                        background:
                          mode === "dark" ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)",
                      },
                    }}
                  />
                ))}
              </Box>

              <Divider sx={{ mb: 2 }} />

              {/* Prompt Textfield & Execute Button */}
              <Box sx={{ display: "flex", gap: 1, alignItems: "flex-end" }}>
                <TextField
                  placeholder="Ask AI to expand, edit, or write notes..."
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleExecuteAiPrompt();
                    }
                  }}
                  multiline
                  maxRows={4}
                  fullWidth
                  variant="outlined"
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      borderRadius: 4,
                      backgroundColor:
                        mode === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.02)",
                    },
                  }}
                />

                <IconButton
                  onClick={handleExecuteAiPrompt}
                  disabled={isGenerating || !aiPrompt.trim()}
                  color="primary"
                  sx={{
                    p: 1.5,
                    borderRadius: 4,
                    background: mode === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.05)",
                  }}
                >
                  {isGenerating ? (
                    <CircularProgress size={24} color="inherit" />
                  ) : (
                    <SendIcon />
                  )}
                </IconButton>
              </Box>
            </SwipeableDrawer>
          )}

          {/* COLLABORATORS DRAWER */}
          <SwipeableDrawer
            anchor="bottom"
            open={collaboratorsDrawerOpen}
            onClose={() => {
              setCollaboratorsDrawerOpen(false);
              setSearchCollaboratorQuery("");
            }}
            onOpen={() => {}}
            disableSwipeToOpen
            PaperProps={{
              sx: {
                borderRadius: 8,
                p: 4,
                pt: 2,
                minHeight: "50vh",
                maxHeight: "80vh",
                background:
                  mode === "dark" ? "rgba(20,20,20,0.08)" : "rgba(255,255,255,0.39)",
                backdropFilter: "blur(20px)",
                boxShadow:
                  theme.palette.mode === "dark"
                    ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                    : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                maxWidth: 680,
                mx: "auto",
                m: 2,
              },
            }}
            ModalProps={{
              BackdropProps: {
                sx: {
                  backdropFilter: "blur(10px)",
                  backgroundColor: "rgba(0,0,0,0)",
                },
              },
            }}
          >
            <Box sx={{ display: "flex", justifyContent: "center", py: -1.5, pb: 3 }}>
              <Box
                sx={{
                  width: 60,
                  height: 5,
                  borderRadius: 999,
                  background: mode === "dark" ? "#f1f1f127" : "#0c0c0c3e",
                  backdropFilter: "blur(12px)",
                  cursor: "grab",
                  transition: "all .25s ease",
                  "&:hover": { width: 72 },
                  "&:active": { cursor: "grabbing", transform: "scale(0.95)" },
                }}
              />
            </Box>

            <Typography variant="h6" fontWeight={700} mb={2}>
              Collaborators
            </Typography>

            <TextField
              placeholder="Search friends by name or email..."
              value={searchCollaboratorQuery}
              onChange={(e) => setSearchCollaboratorQuery(e.target.value)}
              fullWidth
              variant="outlined"
              size="small"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" style={{ color: "gray" }} />
                  </InputAdornment>
                ),
              }}
              sx={{
                width: "100%",
                mb: 2,
                "& .MuiOutlinedInput-root": {
                  color: mode === "dark" ? "#fff" : "#111",
                  borderRadius: 3,
                  backgroundColor:
                    mode === "dark" ? "rgba(255, 255, 255, 0.03)" : "rgba(0, 0, 0, 0.02)",
                  boxShadow:
                    mode === "dark"
                      ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                      : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.1)`,
                  border: "none",
                  "& fieldset": { border: "none" },
                  "&:hover": {
                    backgroundColor:
                      mode === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.05)",
                  },
                },
                "& .MuiOutlinedInput-input": {
                  py: 1.2,
                  fontSize: "0.9rem",
                  color: mode === "dark" ? "rgba(255, 255, 255, 0.9)" : "rgba(0, 0, 0, 0.85)",
                  "&::placeholder": {
                    color:
                      mode === "dark" ? "rgba(255, 255, 255, 0.4)" : "rgba(0, 0, 0, 0.4)",
                    opacity: 1,
                  },
                },
              }}
            />

            {loadingFriends ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
                <CircularProgress size={28} color="inherit" />
              </Box>
            ) : (
              <List dense sx={{ width: "100%", maxHeight: "50vh", overflowY: "auto" }}>
                {filteredFriends.length > 0 ? (
                  filteredFriends.map((friend) => {
                    const isAdded = collaborators.includes(friend.uid);
                    return (
                      <ListItem
                        key={friend.uid}
                        disablePadding
                        secondaryAction={
                          <IconButton
                            edge="end"
                            onClick={() => handleToggleCollaborator(friend.uid)}
                            color={isAdded ? "success" : "default"}
                            sx={{
                              borderRadius: "20px",
                              background:
                                mode === "dark"
                                  ? "rgba(255,255,255,0.08)"
                                  : "rgba(255,255,255,0.8)",
                              backdropFilter: "blur(10px)",
                              boxShadow:
                                theme.palette.mode === "dark"
                                  ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                                  : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                              "&:hover": {
                                backgroundColor: isAdded
                                  ? "rgba(46, 125, 50, 0.2)"
                                  : mode === "dark"
                                  ? "rgba(255,255,255,0.1)"
                                  : "rgba(0,0,0,0.08)",
                              },
                            }}
                          >
                            {isAdded ? (
                              <Box
                                sx={{ display: "flex", alignItems: "center", gap: 0.5, px: 0.5 }}
                              >
                                <span style={{ fontSize: "0.75rem", fontWeight: 700 }}>
                                  Added
                                </span>
                              </Box>
                            ) : (
                              <AddIcon fontSize="small" />
                            )}
                          </IconButton>
                        }
                        sx={{ py: 1 }}
                      >
                        <ListItemAvatar>
                          <Avatar
                            src={friend.photoURL || friend.profilePic}
                            alt={friend.name}
                            sx={{
                              width: 40,
                              height: 40,
                              fontWeight: 700,
                              bgcolor: theme.palette.primary.main,
                              color: mode === "dark" ? "#000" : "#fff",
                            }}
                          >
                            {friend.name.charAt(0).toUpperCase()}
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={friend.name}
                          secondary={friend.username}
                          primaryTypographyProps={{ fontWeight: 600, sx: { pl: 1 } }}
                          secondaryTypographyProps={{ sx: { pl: 1 } }}
                        />
                      </ListItem>
                    );
                  })
                ) : (
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ mt: 2, fontStyle: "italic", textAlign: "center" }}
                  >
                    {friendsList.length === 0
                      ? "You haven't added any friends to your account yet."
                      : "No friends match your search criterion."}
                  </Typography>
                )}
              </List>
            )}
          </SwipeableDrawer>

          {/* LABELS DRAWER */}
          <SwipeableDrawer
            anchor="bottom"
            open={labelsDrawerOpen}
            onClose={() => {
              setLabelsDrawerOpen(false);
              setNewLabelText("");
            }}
            onOpen={() => {}}
            disableSwipeToOpen
            PaperProps={{
              sx: {
                borderRadius: 8,
                p: 4,
                pt: 2,
                minHeight: "45vh",
                maxHeight: "80vh",
                background:
                  mode === "dark" ? "rgba(20,20,20,0.08)" : "rgba(255,255,255,0.39)",
                backdropFilter: "blur(20px)",
                boxShadow:
                  theme.palette.mode === "dark"
                    ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                    : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                maxWidth: 680,
                mx: "auto",
                m: 2,
              },
            }}
            ModalProps={{
              BackdropProps: {
                sx: {
                  backdropFilter: "blur(10px)",
                  backgroundColor: "rgba(0,0,0,0)",
                },
              },
            }}
          >
            <Box sx={{ display: "flex", justifyContent: "center", pb: 3 }}>
              <Box
                sx={{
                  width: 60,
                  height: 5,
                  borderRadius: 999,
                  background: mode === "dark" ? "#f1f1f127" : "#0c0c0c3e",
                  backdropFilter: "blur(12px)",
                  cursor: "grab",
                  transition: "all .25s ease",
                  "&:hover": { width: 72 },
                  "&:active": { cursor: "grabbing", transform: "scale(0.95)" },
                }}
              />
            </Box>

            <Typography variant="h6" fontWeight={700} mb={2}>
              Manage Labels
            </Typography>

            <Box sx={{ display: "flex", gap: 1, mb: 3 }}>
              <TextField
                placeholder="Create new label..."
                value={newLabelText}
                onChange={(e) => setNewLabelText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddNewLabel();
                  }
                }}
                fullWidth
                variant="outlined"
                size="small"
                sx={{
                  "& .MuiOutlinedInput-root": {
                    color: mode === "dark" ? "#fff" : "#111",
                    borderRadius: 3,
                    backgroundColor:
                      mode === "dark" ? "rgba(255, 255, 255, 0.03)" : "rgba(0, 0, 0, 0.02)",
                    border: "none",
                    "& fieldset": { border: "none" },
                  },
                }}
              />
              <Button
                variant="contained"
                onClick={handleAddNewLabel}
                disabled={!newLabelText.trim()}
                sx={{
                  borderRadius: 3,
                  px: 3,
                  textTransform: "none",
                  fontWeight: 600,
                  color: mode === "dark" ? "#000" : "#fff",
                  backgroundColor: mode === "dark" ? "#fff" : "#151515",
                }}
              >
                Add
              </Button>
            </Box>

            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", maxHeight: "40vh", overflowY: "auto" }}>
              {labels.length > 0 ? (
                labels.map((lbl) => {
                  const isSelected = noteLabels.includes(lbl);
                  return (
                    <Chip
                      key={lbl}
                      label={lbl}
                      onClick={() => handleToggleLabelMemo(lbl)}
                      sx={{
                        borderRadius: 6,
                        fontWeight: 600,
                        cursor: "pointer",
                        border: "none",
                        color: isSelected
                          ? mode === "dark"
                            ? "#000000"
                            : "#ffffff"
                          : mode === "dark"
                          ? "#ffffff"
                          : "#000000",
                        backgroundColor: isSelected
                          ? mode === "dark"
                            ? "#ffffff"
                            : "rgba(21, 21, 21, 0.86)"
                          : mode === "dark"
                          ? "rgba(255,255,255,0.08)"
                          : "rgba(255,255,255,0.8)",
                        backdropFilter: "blur(10px)",
                      }}
                    />
                  );
                })
              ) : (
                <Typography variant="body2" color="text.secondary" fontStyle="italic">
                  No labels created yet. Add one above!
                </Typography>
              )}
            </Box>
          </SwipeableDrawer>
        </Box>
      </BetaAccessGuard>
    </ThemeProvider>
  );
};

export default NoteWorkspace;
