import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Box,
  Typography,
  IconButton,
  Button,
  Stack,
  CircularProgress,
  Chip,
  Tooltip,
  SwipeableDrawer,
  Avatar,
  ThemeProvider,
  TextField,
  InputAdornment,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  ListItemButton,
  InputBase,
  FormControl,
  Select,
  MenuItem,
  Divider,
  useMediaQuery,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ShareIcon from "@mui/icons-material/Share";
import PushPinIcon from "@mui/icons-material/PushPin";
import LabelIcon from "@mui/icons-material/Label";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import SearchIcon from "@mui/icons-material/Search";
import AddIcon from "@mui/icons-material/Add";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import SendIcon from "@mui/icons-material/Send";
import MenuOpenIcon from "@mui/icons-material/MenuOpen";
import FlightTakeoffIcon from "@mui/icons-material/FlightTakeoff";
import PrintIcon from "@mui/icons-material/PrintOutlined";
import FileDownloadIcon from "@mui/icons-material/FileDownloadOutlined";
import ContentCopyIcon from "@mui/icons-material/ContentCopyOutlined";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import CloseIcon from "@mui/icons-material/Close";
import ChecklistRtlRoundedIcon from "@mui/icons-material/ChecklistRtlRounded";
import TimelineRoundedIcon from "@mui/icons-material/TimelineRounded";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import UndoIcon from "@mui/icons-material/Undo";
import CheckIcon from "@mui/icons-material/Check";
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted";
import Menu from "@mui/material/Menu";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";

import BunkMarkdownRenderer, { extractOutline } from "./BunkMarkdownRenderer";
import NotesDesktopSidebar from "./NotesDesktopSidebar";
import NoteTableOfContents from "./NoteTableOfContents";
import AiChatInput from "./AiChatInput";
import {
  getResolvedTripTitle,
  filterGroqChatModels,
  DEFAULT_CHAT_MODELS,
  MODEL_LIMITS,
  getModelLimitString,
  extractAndSanitizeImages,
  restoreImages,
  parseAiResponse,
  applyTargetedAiUpdate,
} from "./NoteWorkspace";
import { db, auth } from "../firebase";
import {
  doc,
  onSnapshot,
  updateDoc,
  deleteDoc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  documentId,
  arrayUnion,
  serverTimestamp,
} from "firebase/firestore";
import BetaAccessGuard from "../components/BetaAccessGuard";
import { useThemeToggle } from "../contexts/ThemeToggleContext";
import { getTheme } from "../theme";
import { useBackButtonClose } from "../hooks/useBackButtonClose";
import confetti from "canvas-confetti";
import UniversalShareToChatDialog from "../components/chats_components/UniversalShareToChatDialog";

const PROMPT_SUGGESTIONS = [
  "Summarize the main points into key takeaways",
  "Fix grammar, improve tone, and refine flow",
  "Generate an outline with clear subheadings",
  "Convert key concepts into action items",
  "Expand on this note with detailed context",
];

const getFontFamily = (style) => {
  switch (style) {
    case "serif":
      return 'Georgia, Cambria, "Times New Roman", Times, serif';
    case "dyslexic":
      return '"OpenDyslexic", "Comic Sans MS", cursive, sans-serif';
    case "monospace":
      return "monospace, Courier New, Courier, sans-serif";
    case "sans":
    default:
      return '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  }
};

// Markdown rendering is powered by BunkMarkdownRenderer (supports KaTeX, Prism, alerts, and interactive checklists)


// Bottom control toolbar
const GlassActionToolbar = ({
  mode,
  isPinned,
  isDevBeta,
  onEdit,
  onShare,
  onPin,
  onInfo,
  onDelete,
  onAiAssistant,
  onExport,
  onOutline,
  hasOutline,
}) => {
  const handlePinClick = (event) => {
    onPin();
    if (!isPinned) {
      const rect = event.currentTarget.getBoundingClientRect();
      const x = (rect.left + rect.width / 2) / window.innerWidth;
      const y = (rect.top + rect.height / 2) / window.innerHeight;

      const pinShape1 = confetti.shapeFromText({ text: "📌", scalar: 4.2 });
      const pinShape2 = confetti.shapeFromText({ text: "📍", scalar: 4.2 });

      confetti({
        particleCount: 30,
        spread: 30,
        startVelocity: 25,
        origin: { x, y },
        shapes: [pinShape1, pinShape2],
        colors: ["#52ff74", "#3498db", "#f1c40f", "#e74c3c", "#9b59b6"],
        disableForReducedMotion: true,
      });
    }
  };

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        p: 0.7,
        mx: "auto",
        position: "fixed",
        bottom: 24,
        left: 14,
        right: 24,
        zIndex: 1000,
        "& .MuiIconButton-root": {
          transition: "all 0.2s ease",
          color: mode === "dark" ? "rgba(255, 255, 255, 0.8)" : "rgba(0, 0, 0, 0.7)",
          "&:hover": {
            backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.05)",
            color: mode === "dark" ? "#fff" : "#000",
          },
        },
      }}
    >
      <Box
        sx={{
          position: "fixed",
          left: 0,
          right: 0,
          bottom: 0,
          height: 120,
          pointerEvents: "none",
          background:
            mode === "dark"
              ? "linear-gradient(to top, rgb(0, 0, 0) 0%, rgba(0, 0, 0, 0.5) 50%, rgba(0, 0, 0, 0) 100%)"
              : "linear-gradient(to top, rgba(255, 255, 255, 0.8) 0%, rgba(255, 255, 255, 0) 100%)",
        }}
      />

      {/* Share Section */}
      <Tooltip title="Share / Collaborators">
        <IconButton
          onClick={onShare}
          sx={{
            p: 2,
            borderRadius: 8,
            backdropFilter: "blur(15px) saturate(180%)",
            WebkitBackdropFilter: "blur(15px) saturate(180%)",
            backgroundColor: mode === "dark" ? "#00000007" : "rgba(255, 255, 255, 0.07)",
            boxShadow:
              mode === "dark"
                ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.1)`,
          }}
        >
          <ShareIcon sx={{ fontSize: "1.35rem" }} />
        </IconButton>
      </Tooltip>

      {/* Center Group Section */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1,
          p: 1,
          borderRadius: 8,
          backdropFilter: "blur(15px) saturate(180%)",
          WebkitBackdropFilter: "blur(15px) saturate(180%)",
          backgroundColor: mode === "dark" ? "#1d1d1d07" : "rgba(255, 255, 255, 0.07)",
          border: 0,
          boxShadow:
            mode === "dark"
              ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
              : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.1)`,
        }}
      >
        {/* Render AI button ONLY if user is specifically Dev Beta */}
        {isDevBeta && (
          <Tooltip title="Write with AI">
            <IconButton onClick={onAiAssistant} sx={{ color: "primary.main" }}>
              <AutoAwesomeIcon sx={{ fontSize: "1.35rem" }} />
            </IconButton>
          </Tooltip>
        )}

        <Tooltip title="Edit">
          <IconButton onClick={onEdit}>
            <EditIcon sx={{ fontSize: "1.35rem" }} />
          </IconButton>
        </Tooltip>

        <Tooltip title={isPinned ? "Unpin" : "Pin to Top"}>
          <IconButton
            onClick={handlePinClick}
            sx={{
              transition: "all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)",
              ...(isPinned && {
                color: mode === "dark" ? "#52ff74" : "#00891e",
                backgroundColor:
                  mode === "dark" ? "rgba(82, 255, 116, 0.15) !important" : "rgba(0, 202, 44, 0.22) !important",
                transform: "rotate(30deg) scale(1.1)",
                animation: "pinPop 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards",
                "&:hover": {
                  transform: "rotate(35deg) scale(1.18)",
                  backgroundColor:
                    mode === "dark" ? "rgba(82, 255, 116, 0.25) !important" : "rgba(0, 170, 37, 0.12) !important",
                },
                "&:active": {
                  transform: "rotate(25deg) scale(0.95)",
                },
              }),
              ...(!isPinned && {
                "&:active": {
                  transform: "scale(0.92)",
                },
              }),
              "@keyframes pinPop": {
                "0%": { transform: "rotate(0deg) scale(0.5)", opacity: 0.7 },
                "70%": { transform: "rotate(40deg) scale(1.2)" },
                "100%": { transform: "rotate(30deg) scale(1.1)", opacity: 1 },
              },
            }}
          >
            <PushPinIcon sx={{ fontSize: "1.35rem" }} />
          </IconButton>
        </Tooltip>

        <Tooltip title="Delete Note">
          <IconButton
            onClick={onDelete}
            sx={{
              color: mode === "dark" ? "#ff6b6b" : "#e03131",
              "&:hover": {
                backgroundColor:
                  mode === "dark" ? "rgba(255, 107, 107, 0.15) !important" : "rgba(224, 49, 49, 0.08) !important",
                color: mode === "dark" ? "#ff8787" : "#c92a2a",
              },
            }}
          >
            <DeleteOutlineIcon sx={{ fontSize: "1.35rem" }} />
          </IconButton>
        </Tooltip>
      </Box>

      {/* Right Action Icons: Outline, Export & Info */}
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        {hasOutline && (
          <Tooltip title="Table of Contents">
            <IconButton
              onClick={onOutline}
              sx={{
                p: 2,
                borderRadius: 8,
                backdropFilter: "blur(15px) saturate(180%)",
                WebkitBackdropFilter: "blur(15px) saturate(180%)",
                backgroundColor: mode === "dark" ? "#1d1d1d07" : "rgba(255, 255, 255, 0.07)",
                boxShadow:
                  mode === "dark"
                    ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                    : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.1)`,
              }}
            >
              <MenuOpenIcon sx={{ fontSize: "1.35rem" }} />
            </IconButton>
          </Tooltip>
        )}

        <Tooltip title="Export / Print Note">
          <IconButton
            onClick={onExport}
            sx={{
              p: 2,
              borderRadius: 8,
              backdropFilter: "blur(15px) saturate(180%)",
              WebkitBackdropFilter: "blur(15px) saturate(180%)",
              backgroundColor: mode === "dark" ? "#1d1d1d07" : "rgba(255, 255, 255, 0.07)",
              boxShadow:
                mode === "dark"
                  ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                  : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.1)`,
            }}
          >
            <FileDownloadIcon sx={{ fontSize: "1.35rem" }} />
          </IconButton>
        </Tooltip>

        <Tooltip title="Note Details">
          <IconButton
            onClick={onInfo}
            sx={{
              p: 2,
              borderRadius: 8,
              backdropFilter: "blur(15px) saturate(180%)",
              WebkitBackdropFilter: "blur(15px) saturate(180%)",
              backgroundColor: mode === "dark" ? "#1d1d1d07" : "rgba(255, 255, 255, 0.07)",
              boxShadow:
                mode === "dark"
                  ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                  : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.1)`,
            }}
          >
            <InfoOutlinedIcon sx={{ fontSize: "1.35rem" }} />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  );
};

const NoteDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);

  // Structural drawer & modal trigger states
  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);
  const [collaboratorsDrawerOpen, setCollaboratorsDrawerOpen] = useState(false);
  const [shareToChatOpen, setShareToChatOpen] = useState(false);
  const [labelsDrawerOpen, setLabelsDrawerOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [sharedUsersInfo, setSharedUsersInfo] = useState({});

  // Labels and system list collections mappings
  const [labels, setLabels] = useState([]);
  const [newLabelText, setNewLabelText] = useState("");

  // Friends search list layout state mapping
  const [friendsList, setFriendsList] = useState([]);
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [searchCollaboratorQuery, setSearchCollaboratorQuery] = useState("");

  // Connected Trip states (when note is linked to a trip)
  const [selectedTripObj, setSelectedTripObj] = useState(null);
  const [tripChecklist, setTripChecklist] = useState([]);
  const [tripTimeline, setTripTimeline] = useState([]);
  const [tripBudget, setTripBudget] = useState(null);

  const [userType, setUserType] = useState(null);

  // AI Assistant States
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [aiApiKey, setAiApiKey] = useState("");
  const [aiModel, setAiModel] = useState("llama-3.3-70b-versatile");
  const [availableModels, setAvailableModels] = useState(DEFAULT_CHAT_MODELS);
  const [aiPrompt, setAiPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiChatMessages, setAiChatMessages] = useState([]);
  const [tripSectionExpanded, setTripSectionExpanded] = useState(false);
  const [tocSectionExpanded, setTocSectionExpanded] = useState(false);
  const chatMessagesEndRef = useRef(null);
  const previousContentBeforeAiRef = useRef(null);

  const collaboratorCacheRef = useRef({});
  const { mode, accent } = useThemeToggle();
  const theme = useMemo(() => getTheme(mode, accent), [mode, accent]);
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));

  const wordCount = useMemo(() => {
    if (!note?.content) return 0;
    return note.content.trim().split(/\s+/).filter(Boolean).length;
  }, [note?.content]);
  const readingTime = Math.max(1, Math.ceil(wordCount / 200));

  const formattedDate = useMemo(() => {
    if (!note?.createdAt) return "";
    try {
      const d = note.createdAt?.toDate ? note.createdAt.toDate() : new Date(note.createdAt);
      return d.toLocaleDateString(undefined, { dateStyle: "medium" }) + " • " + d.toLocaleTimeString(undefined, { timeStyle: "short", hour12: true });
    } catch (e) {
      return "";
    }
  }, [note?.createdAt]);

  // Strict Dev Beta check: Matches "Dev Beta", "dev_beta", "dev beta", or "dev"
  const isDevBeta = useMemo(() => {
    if (!userType) return false;
    const lower = userType.toString().trim().toLowerCase();
    return lower === "dev beta" || lower === "dev_beta" || lower === "dev";
  }, [userType]);

  const dynamicFontFamily = useMemo(() => {
    return getFontFamily(note?.fontStyle || "sans");
  }, [note?.fontStyle]);

  // Outline / Table of Contents
  const [outlineDrawerOpen, setOutlineDrawerOpen] = useState(false);
  const outline = useMemo(() => extractOutline(note?.content || ""), [note?.content]);

  const handleScrollToHeading = useCallback((item, index) => {
    const headings = document.querySelectorAll("h1, h2, h3, h4");
    const target =
      Array.from(headings).find(
        (el) => el.textContent.trim().toLowerCase() === item.text.trim().toLowerCase()
      ) ||
      headings[index] ||
      (item.id ? document.getElementById(item.id) : null);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  // Export Menu Anchor & Feedback Snackbar
  const [exportMenuAnchor, setExportMenuAnchor] = useState(null);
  const [snackbar, setSnackbar] = useState({ open: false, message: "", severity: "info" });

  // Interactive task list toggle in View mode directly syncing to Firestore
  const handleToggleTaskDetail = useCallback(async (taskIdx, newChecked, updatedMarkdown) => {
    if (!id || !note) return;
    try {
      setNote((prev) => ({ ...prev, content: updatedMarkdown }));
      await updateDoc(doc(db, "notes", id), {
        content: updatedMarkdown,
      });
    } catch (err) {
      console.error("Failed to update task checklist in NoteDetail:", err);
    }
  }, [id, note]);

  // Direct content updates (e.g. adding table rows and columns) syncing to Firestore
  const handleUpdateContentDetail = useCallback(async (updatedMarkdown) => {
    if (!id || !note) return;
    try {
      setNote((prev) => ({ ...prev, content: updatedMarkdown }));
      await updateDoc(doc(db, "notes", id), {
        content: updatedMarkdown,
      });
      setSnackbar({ open: true, message: "Table updated!", severity: "success" });
    } catch (err) {
      console.error("Failed to update note content in NoteDetail:", err);
    }
  }, [id, note]);

  // Export & Print actions
  const handlePrint = useCallback(() => {
    setExportMenuAnchor(null);
    window.print();
  }, []);

  const handleDownloadMarkdown = useCallback(() => {
    setExportMenuAnchor(null);
    if (!note?.content) return;
    const blob = new Blob([note.content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeTitle = (note.title || "bunkmate-note").replace(/[^\w.-]/g, "_");
    link.href = url;
    link.download = `${safeTitle}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setSnackbar({ open: true, message: "Downloaded Markdown (.md) note!", severity: "success" });
  }, [note?.content, note?.title]);

  const handleCopyMarkdown = useCallback(() => {
    setExportMenuAnchor(null);
    if (!note?.content) return;
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(note.content);
      setSnackbar({ open: true, message: "Copied note content to clipboard!", severity: "success" });
    }
  }, [note?.content]);

  useBackButtonClose(detailsDrawerOpen, () => setDetailsDrawerOpen(false));
  useBackButtonClose(collaboratorsDrawerOpen, () => setCollaboratorsDrawerOpen(false));
  useBackButtonClose(labelsDrawerOpen, () => setLabelsDrawerOpen(false));
  useBackButtonClose(deleteDialogOpen, () => setDeleteDialogOpen(false));
  useBackButtonClose(aiDrawerOpen, () => setAiDrawerOpen(false));

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // Real-time listener for user profile from Firestore 'users' collection
  useEffect(() => {
    if (!user) return;
    
    const userDocRef = doc(db, "users", user.uid);
    const unsubscribe = onSnapshot(
      userDocRef,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          // Access 'type' or 'userType' from user doc
          setUserType(data.type || data.userType || null);

          // Support all standard database key locations in user doc, plus local fallbacks
          const fetchedApiKey = (
            data.groqApiKey ||
            data.apiKey ||
            data.aiApiKey ||
            data.preferences?.ai?.groqApiKey ||
            data.ai?.groqApiKey ||
            data.apiKeys?.groq ||
            localStorage.getItem("groqApiKey") ||
            localStorage.getItem("REACT_APP_GROQ_API_KEY") ||
            process.env.REACT_APP_GROQ_API_KEY ||
            ""
          ).trim();

          if (fetchedApiKey) {
            setAiApiKey(fetchedApiKey);

            // Dynamically fetch available chat models from Groq using verified key
            fetch("https://api.groq.com/openai/v1/models", {
              headers: { Authorization: `Bearer ${fetchedApiKey}` },
            })
              .then((res) => (res.ok ? res.json() : null))
              .then((json) => {
                if (json?.data) {
                  const chatModels = filterGroqChatModels(json.data);
                  if (chatModels.length > 0) {
                    setAvailableModels(chatModels);
                    setAiModel((prev) => (chatModels.includes(prev) ? prev : chatModels[0]));
                    return;
                  }
                }
                const docFiltered = filterGroqChatModels(data.groqModels || []);
                const finalModels = docFiltered.length > 0 ? docFiltered : DEFAULT_CHAT_MODELS;
                setAvailableModels(finalModels);
                setAiModel((prev) => (finalModels.includes(prev) ? prev : finalModels[0]));
              })
              .catch(() => {
                const docFiltered = filterGroqChatModels(data.groqModels || []);
                const finalModels = docFiltered.length > 0 ? docFiltered : DEFAULT_CHAT_MODELS;
                setAvailableModels(finalModels);
                setAiModel((prev) => (finalModels.includes(prev) ? prev : finalModels[0]));
              });
          } else {
            const docFiltered = filterGroqChatModels(data.groqModels || []);
            const finalModels = docFiltered.length > 0 ? docFiltered : DEFAULT_CHAT_MODELS;
            setAvailableModels(finalModels);
            setAiModel((prev) => (finalModels.includes(prev) ? prev : finalModels[0]));
          }
        }
      },
      (err) => {
        console.error("Error listening to user document updates:", err);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const fetchCollaboratorProfiles = useCallback(async (uids) => {
    const idsToFetch = [];
    const fromCache = {};

    for (const uid of uids) {
      if (collaboratorCacheRef.current[uid]) {
        fromCache[uid] = collaboratorCacheRef.current[uid];
      } else {
        idsToFetch.push(uid);
      }
    }

    if (Object.keys(fromCache).length > 0) {
      setSharedUsersInfo((prev) => ({ ...prev, ...fromCache }));
    }

    if (idsToFetch.length === 0) return;

    try {
      const docs = await Promise.all(idsToFetch.map((uid) => getDoc(doc(db, "users", uid))));
      const newData = {};

      docs.forEach((docSnap, idx) => {
        if (docSnap.exists()) {
          const userData = { username: docSnap.data().username, photoURL: docSnap.data().photoURL };
          newData[idsToFetch[idx]] = userData;
          collaboratorCacheRef.current[idsToFetch[idx]] = userData;
        }
      });

      if (Object.keys(newData).length > 0) {
        setSharedUsersInfo((prev) => ({ ...prev, ...newData }));
      }
    } catch (e) {
      console.warn("Error loading collaborator profiles:", e);
    }
  }, []);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    const unsubscribe = onSnapshot(
      doc(db, "notes", id),
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          const loadedNote = {
            id: docSnap.id,
            title: data.title || "",
            content: data.content || "",
            createdAt: data.createdAt,
            owners: data.owners || [],
            pinned: data.pinned ?? false,
            labels: data.labels || [],
            sharedWith: data.sharedWith || [],
            fontStyle: data.fontStyle || "monospace",
            tripId: data.tripId || null,
            tripTitle: data.tripTitle || null,
            tripFolder: data.tripFolder || null,
          };
          setNote(loadedNote);

          const uids = new Set([...loadedNote.owners, ...loadedNote.sharedWith]);
          if (uids.size > 0) {
            fetchCollaboratorProfiles(Array.from(uids));
          }
        } else {
          setNote(null);
        }
        setLoading(false);
      },
      (err) => {
        console.error("Error fetching note snapshot data:", err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [id, fetchCollaboratorProfiles]);

  // Real-time listener for Connected Trip data (trips/{id}, checklist, timeline, budget)
  useEffect(() => {
    if (!note?.tripId) {
      setSelectedTripObj(null);
      setTripChecklist([]);
      setTripTimeline([]);
      setTripBudget(null);
      return;
    }

    const tripDocRef = doc(db, "trips", note.tripId);
    const unsubTrip = onSnapshot(
      tripDocRef,
      (snap) => {
        if (snap.exists()) {
          setSelectedTripObj({ id: snap.id, ...snap.data() });
        } else {
          setSelectedTripObj(null);
        }
      },
      (err) => console.warn("Trip sync warning in NoteDetail:", err)
    );

    const checklistRef = collection(db, `trips/${note.tripId}/checklist`);
    const unsubChecklist = onSnapshot(
      checklistRef,
      (snap) => {
        setTripChecklist(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.warn("Checklist sync warning in NoteDetail:", err)
    );

    const timelineRef = collection(db, `trips/${note.tripId}/timeline`);
    const unsubTimeline = onSnapshot(
      timelineRef,
      (snap) => {
        setTripTimeline(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.warn("Timeline sync warning in NoteDetail:", err)
    );

    const budgetRef = doc(db, "budgets", note.tripId);
    const unsubBudget = onSnapshot(
      budgetRef,
      (snap) => {
        if (snap.exists()) {
          setTripBudget(snap.data());
        } else {
          setTripBudget(null);
        }
      },
      (err) => console.warn("Budget sync warning in NoteDetail:", err)
    );

    return () => {
      unsubTrip();
      unsubChecklist();
      unsubTimeline();
      unsubBudget();
    };
  }, [note?.tripId]);

  // Fetch all existing labels across user workspace collections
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

  // Fetch verified friends list profile details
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
            const friendsQuery = query(collection(db, "users"), where(documentId(), "in", chunk));

            const querySnapshot = await getDocs(friendsQuery);
            querySnapshot.forEach((docSnap) => {
              const data = docSnap.data();
              resolvedFriends.push({
                uid: docSnap.id,
                name: data.name || data.displayName || "Anonymous User",
                username: data.username || "No username Provided",
                photoURL: data.photoURL || data.profilePic || "",
                email: data.email || "",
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

  const handleToggleCollaborator = async (uid) => {
    if (!note) return;
    const updatedSharedWith = note.sharedWith.includes(uid)
      ? note.sharedWith.filter((id) => id !== uid)
      : [...note.sharedWith, uid];

    try {
      await updateDoc(doc(db, "notes", note.id), {
        sharedWith: updatedSharedWith,
        owners: arrayUnion(user.uid, uid),
      });
    } catch (err) {
      console.error("Failed to mutate cloud collaborator records layout context link:", err);
    }
  };

  const handleToggleLabelMemo = async (label) => {
    if (!note) return;
    const updatedLabels = note.labels.includes(label)
      ? note.labels.filter((l) => l !== label)
      : [...note.labels, label];

    try {
      await updateDoc(doc(db, "notes", note.id), {
        labels: updatedLabels,
      });
    } catch (err) {
      console.error("Failed to save changes to cloud label properties:", err);
    }
  };

  const handleAddNewLabel = async () => {
    const sanitized = newLabelText.trim();
    if (!sanitized || !note) return;
    if (!labels.includes(sanitized)) {
      setLabels((prev) => [...prev, sanitized].sort((a, b) => a.localeCompare(b)));
    }
    if (!note.labels.includes(sanitized)) {
      try {
        await updateDoc(doc(db, "notes", note.id), {
          labels: arrayUnion(sanitized),
        });
      } catch (err) {
        console.error("Failed to write inline custom label reference link:", err);
      }
    }
    setNewLabelText("");
  };

  const filteredFriends = useMemo(() => {
    return friendsList.filter(
      (f) =>
        f.name.toLowerCase().includes(searchCollaboratorQuery.toLowerCase()) ||
        (f.email && f.email.toLowerCase().includes(searchCollaboratorQuery.toLowerCase()))
    );
  }, [friendsList, searchCollaboratorQuery]);

  const handlePinNote = useCallback(async (n) => {
    if (!n) return;
    await updateDoc(doc(db, "notes", n.id), { pinned: !n.pinned });
  }, []);

  const handleDeleteNote = useCallback(
    async (noteId) => {
      await deleteDoc(doc(db, "notes", noteId));
      navigate("/notes");
    },
    [navigate]
  );

  const handleSelectSuggestion = (suggestionText) => {
    setAiPrompt(suggestionText);
  };

  // Helper function to remove reasoning blocks (<think>...</think>)
  const stripReasoningProcess = (rawText) => {
    if (!rawText) return "";
    let cleaned = rawText.replace(/<think>[\s\S]*?<\/think>/gi, "");
    cleaned = cleaned.replace(/<think>[\s\S]*/gi, "");
    return cleaned.trim();
  };

  // Insert AI message content into the note in Firestore and state
  const handleInsertAiMessage = async (msgId, contentToInsert) => {
    if (!contentToInsert || !note?.id) return;
    try {
      const prev = note.content || "";
      const updated = prev ? `${prev}\n\n${contentToInsert}` : contentToInsert;
      await updateDoc(doc(db, "notes", note.id), {
        content: updated,
        updatedAt: serverTimestamp(),
      });
      setNote((n) => ({ ...n, content: updated }));
      setAiChatMessages((prevMsgs) =>
        prevMsgs.map((m) => (m.id === msgId ? { ...m, inserted: true } : m))
      );
      setSnackbar({ open: true, message: "Content inserted into note", severity: "success" });
    } catch (err) {
      console.error("Failed to insert AI content into note:", err);
      alert("Failed to insert content: " + err.message);
    }
  };

  // Undo direct AI update
  const handleUndoAiUpdate = async (prevContent, msgId) => {
    if (prevContent === undefined || !note?.id) return;
    try {
      await updateDoc(doc(db, "notes", note.id), {
        content: prevContent,
        updatedAt: serverTimestamp(),
      });
      setNote((n) => ({ ...n, content: prevContent }));
      setAiChatMessages((prevMsgs) =>
        prevMsgs.map((m) => (m.id === msgId ? { ...m, undone: true } : m))
      );
      setSnackbar({ open: true, message: "Reverted note changes", severity: "info" });
    } catch (err) {
      console.error("Failed to revert note content:", err);
    }
  };

  // Execute AI Prompt on Note Detail with chat interaction
  const handleExecuteAiPrompt = async (customPrompt) => {
    const promptToRun = (typeof customPrompt === "string" ? customPrompt : aiPrompt).trim();
    if (!promptToRun || !note) return;
    if (!aiApiKey) {
      alert("No valid Groq API key found in your user profile.");
      return;
    }

    const userMsg = {
      id: Date.now().toString(),
      role: "user",
      content: promptToRun,
      timestamp: new Date(),
    };
    setAiChatMessages((prev) => [...prev, userMsg]);
    setAiPrompt("");
    setIsGenerating(true);

    try {
      // 1. Sanitize base64 images into lightweight placeholders to prevent token blowouts (e.g. 77,000+ tokens)
      const { sanitizedText, imageMap } = extractAndSanitizeImages(note.content || "");
      const MAX_CONTEXT_CHARS = 16000;
      const contextToSend = sanitizedText.length > MAX_CONTEXT_CHARS
        ? sanitizedText.slice(0, MAX_CONTEXT_CHARS) + "\n\n[Content truncated to fit model token limits]"
        : sanitizedText;

      const systemInstruction = `You are BunkMate's intelligent Note Assistant and Editor.
You have the user's note content as reference context.

Analyze the user's request and respond strictly in JSON with one of these three formats:

1. TARGETED EDIT (when user asks to change, edit, fix, update, replace, or add a specific line, phrase, or section):
{
  "type": "edit_target",
  "target": "<exact existing line or text from the note to be replaced>",
  "replacement": "<the new updated line or text to replace the target>",
  "message": "<concise 1-sentence description of what was changed>"
}
RULES FOR edit_target:
- "target" MUST match the exact text or line in the note as closely as possible.
- If user asks to add something to the note, set "target": "end" and "replacement": "<new text>".
- NEVER return the whole note in "replacement". Only provide the replacement for that targeted line or segment.

2. SPECIFIC ANSWER / QUESTION (when user asks a question, requests a summary, ideas, explanation, calculation, or chat):
{
  "type": "answer",
  "message": "<clear, direct answer answering ONLY that particular question. Do NOT rewrite or dump the entire note.>"
}

3. FULL REWRITE (ONLY when user explicitly asks to rewrite or reformat the ENTIRE note, e.g. "rewrite the whole note"):
{
  "type": "rewrite_all",
  "content": "<the complete rewritten note in clean Markdown>",
  "message": "<concise description of the rewrite>"
}

IMPORTANT:
- If placeholders like __BUNKMATE_IMG_0__ are present, preserve them.
- Output ONLY valid JSON. No conversational preamble outside JSON. No <think> tags.`;

      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${aiApiKey}`,
        },
        body: JSON.stringify({
          model: aiModel || "llama-3.3-70b-versatile",
          messages: [
            { role: "system", content: systemInstruction },
            {
              role: "user",
              content: `Note Content:\n"""\n${contextToSend}\n"""\n\nUser Request: ${promptToRun}\n\nRespond with the required JSON object.`,
            },
          ],
          response_format: { type: "json_object" },
          temperature: 0.5,
        }),
      });

      if (!response.ok) {
        let errDetail = `Groq API responded with status ${response.status}`;
        try {
          const errData = await response.json();
          if (errData?.error?.message) {
            errDetail = errData.error.message;
          }
        } catch (_) {}
        throw new Error(errDetail);
      }

      const resultData = await response.json();
      const rawText = resultData?.choices?.[0]?.message?.content || "";
      const cleanedGenerated = stripReasoningProcess(rawText);
      const parsedAi = parseAiResponse(cleanedGenerated);

      // Apply targeted update or extract answer
      const updateResult = applyTargetedAiUpdate(sanitizedText, parsedAi);

      if (updateResult.isDirect && updateResult.success) {
        // Restore base64 images into the updated note content
        const restoredNote = restoreImages(updateResult.updatedContent, imageMap, true);
        const prevContent = note.content || "";
        previousContentBeforeAiRef.current = prevContent;
        await updateDoc(doc(db, "notes", note.id), {
          content: restoredNote,
          updatedAt: serverTimestamp(),
        });
        setNote((n) => ({ ...n, content: restoredNote }));

        const assistantMsg = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: updateResult.message,
          timestamp: new Date(),
          isDirectUpdate: true,
          prevContent: prevContent,
        };
        setAiChatMessages((prev) => [...prev, assistantMsg]);
      } else {
        // Question answer, summary, or suggestion: stays in chat with "+ Insert into note"
        const displayAnswer = restoreImages(updateResult.message || parsedAi.message || cleanedGenerated, imageMap);
        const assistantMsg = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: displayAnswer,
          timestamp: new Date(),
        };
        setAiChatMessages((prev) => [...prev, assistantMsg]);
      }
    } catch (err) {
      console.error("AI Generation Error:", err);
      let errorText = `⚠️ AI Assistant error: ${err.message}`;
      if (
        err.message &&
        (err.message.includes("ITPM") ||
          err.message.includes("Request too large") ||
          err.message.includes("tokens per minute") ||
          err.message.includes("Rate limit"))
      ) {
        errorText += `\n\n💡 Tip: Try switching to "llama-3.3-70b-versatile" (30k TPM) using the model selector above.`;
      }
      const errMsg = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: errorText,
        timestamp: new Date(),
        isError: true,
      };
      setAiChatMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsGenerating(false);
      setTimeout(() => {
        chatMessagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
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

  if (!note) {
    return (
      <ThemeProvider theme={theme}>
        <Box
          sx={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            height: "100vh",
            bgcolor: theme.palette.background.default,
            gap: 2,
          }}
        >
          <Typography color="text.secondary" variant="h6">
            Note not found or deleted.
          </Typography>
          <Button variant="contained" onClick={() => navigate("/notes")}>
            Back to Notes
          </Button>
        </Box>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <BetaAccessGuard>
        <Box
          component={motion.div}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          sx={{
            p: { xs: 2.5, sm: 3, md: 3, lg: 3.5 },
            px: { xs: 2, sm: 3, md: 3, lg: 3.5 },
            backgroundColor: 'transparent',
            color: theme.palette.text.primary,
            minHeight: "100vh",
            maxWidth: isDesktop ? '100%' : 700,
            mx: "auto",
            pt: { xs: 12, md: 3 },
            pb: { xs: 12, md: 6 },
            boxSizing: "border-box",
            position: "relative",
          }}
        >
          {/* Header Gradients Blur for mobile only */}
          {!isDesktop && (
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
                    : `linear-gradient(to bottom, rgba(255,255,255,1) 0%, rgba(255,255,255,0.88) 25%, rgba(255,255,255,0.58) 60%, rgba(255,255,255,0.18) 85%, transparent 100%)`,
              }}
            />
          )}

          {isDesktop ? (
            /* ══════════════════════════════════════════════════════════════
               DESKTOP 2-COLUMN VIEW NOTE LAYOUT
               Left: Notes List Sidebar
               Right: Desktop Note Detail View Canvas
               ══════════════════════════════════════════════════════════════ */
            <Box
              sx={{
                display: "flex",
                flexDirection: "row",
                gap: { md: 3.5, lg: 2.5 },
                width: "100%",
                alignItems: "flex-start",
              }}
            >
              {/* Left Column: Notes List Sidebar */}
              <NotesDesktopSidebar
                activeNoteId={id}
                activeMode="view"
                preloadedLabels={labels}
                onSelectNote={(n) => navigate(`/notes/${n.id}`)}
                onCreateNewNote={() => navigate("/notes/new/workspace")}
              />

              {/* Right Column: Desktop Note View Canvas */}
              <Box
                component={motion.div}
                key={id}
                initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -6, filter: "blur(2px)" }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                sx={{
                  flex: 1,
                  minWidth: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: 2,
                }}
              >
                {/* Desktop Top Action Header */}
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    p: 1.2,
                    position: "sticky",
                    top: 21,
                    zIndex: 1000,
                    borderRadius: 8,
                    backgroundColor: mode === 'dark' ? "#0c0c0c" : "#f8f9fa",
                    backdropFilter: "blur(16px)",
                    border: `1px solid ${
                      mode === 'dark' ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)"
                    }`,
                    boxShadow: "none",
                  }}
                >
                  {/* Left: Back button & Metadata */}
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                    <Tooltip title="Back to Notes">
                      <IconButton
                        size="small"
                        onClick={() => navigate(-1)}
                        sx={{
                          p: 1,
                          borderRadius: 6,
                          background: mode === "dark"
                            ? "rgba(255, 255, 255, 0.06)"
                            : "rgba(0, 0, 0, 0.04)",
                          color: mode === "dark" ? "#ffffff" : "#0f172a",
                          "&:hover": {
                            background: mode === "dark"
                              ? "rgba(255, 255, 255, 0.12)"
                              : "rgba(0, 0, 0, 0.08)",
                          },
                        }}
                      >
                        <ArrowBackIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    {formattedDate && (
                      <Typography
                        variant="caption"
                        sx={{
                          fontWeight: 600,
                          fontSize: "0.78rem",
                          color: mode === "dark" ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.6)",
                        }}
                      >
                        {formattedDate}
                      </Typography>
                    )}

                  </Box>

                  {/* Right: Actions (Edit, Pin, Share, Info, Delete, AI) */}
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
<Button
  variant="contained"
  startIcon={<EditIcon sx={{ fontSize: 18 }} />}
  onClick={() => navigate(`/notes/${note.id}/workspace`)}
  sx={{
    height: 34,
    borderRadius: 8,
    px: 2,
    fontWeight: 700,
    fontSize: "0.85rem",
    textTransform: "none",
    backgroundColor: mode === "dark" ? "#ffffff" : "#000000",
    color: mode === "dark" ? "#313131" : "#ffffff",
    boxShadow:
      mode === "dark"
        ? "inset 0 1px 10px rgba(1, 1, 1, 0.64), 0 1px 4px rgba(0,0,0,0.1)"
        : "inset 0 1px 4px rgba(255, 255, 255, 0.11), 0 1px 4px rgba(0,0,0,0.1)",
    transition: "all 0.2s ease",
    "&:hover": {
      backgroundColor:
        mode === "dark"
          ? "rgba(255, 255, 255, 0.85)"
          : "rgba(0, 0, 0, 0.85)",
      transform: "translateY(-1px)",
    },
    "&:active": {
      transform: "scale(0.98)",
    },
  }}
>
  Edit
</Button>

                    <Tooltip title={note.pinned ? "Unpin Note" : "Pin Note"}>
                      <IconButton
                        size="small"
                        onClick={() => handlePinNote(note)}
                        sx={{
                          borderRadius: 6,
                          p: 0.8,
                          background: note.pinned
                            ? mode === "dark" ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.1)"
                            : mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                          color: mode === "dark" ? "#ffffff" : "#0f172a",
                          "&:hover": {
                            background: mode === "dark" ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.08)",
                          },
                        }}
                      >
                        <PushPinIcon fontSize="small" sx={{ transform: "rotate(45deg)" }} />
                      </IconButton>
                    </Tooltip>

                    <Tooltip title="Share Note">
                      <IconButton
                        size="small"
                        onClick={() => {
                          setCollaboratorsDrawerOpen(true);
                          fetchCurrentUsersFriends();
                        }}
                        sx={{
                          borderRadius: 6,
                          p: 0.8,
                          background: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                          color: mode === "dark" ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.7)",
                          "&:hover": {
                            background: mode === "dark" ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)",
                          },
                        }}
                      >
                        <ShareIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Tooltip title="Note Info">
                      <IconButton
                        size="small"
                        onClick={() => setDetailsDrawerOpen(true)}
                        sx={{
                          borderRadius: 6,
                          p: 0.8,
                          background: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                          color: mode === "dark" ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.7)",
                          "&:hover": {
                            background: mode === "dark" ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)",
                          },
                        }}
                      >
                        <InfoOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    {isDevBeta && (
                      <Tooltip title="AI Note Assistant">
                        <IconButton
                          size="small"
                          onClick={() => setAiDrawerOpen(true)}
                          sx={{
                          borderRadius: 6,
                            p: 0.8,
                            background: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                            color: theme.palette.primary.main,
                            "&:hover": {
                              background: mode === "dark" ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)",
                            },
                          }}
                        >
                          <AutoAwesomeIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}

                    <Tooltip title="Export / Print Note">
                      <IconButton
                        size="small"
                        onClick={(e) => setExportMenuAnchor(e.currentTarget)}
                        sx={{
                          borderRadius: 6,
                          p: 0.8,
                          background: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                          color: mode === "dark" ? "#fff" : "#000",
                          "&:hover": {
                            background: mode === "dark" ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)",
                          },
                        }}
                      >
                        <FileDownloadIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Tooltip title="Delete Note">
                      <IconButton
                        size="small"
                        onClick={() => setDeleteDialogOpen(true)}
                        sx={{
                          borderRadius: 6,
                          p: 0.8,
                          background: mode === "dark" ? "rgba(239, 68, 68, 0.15)" : "rgba(239, 68, 68, 0.15)",
                          color: theme.palette.error.main,
                          "&:hover": {
                            background: "rgba(239, 68, 68, 0.43)",
                          },
                        }}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Box>

                {/* Main Note Card */}
                <Box
                  sx={{
                    borderRadius: 6,
                    p: { md: 3.5, lg: 2.5 },
                    background: 'transparent',
                    boxShadow: 'none',
                    border: "none",
                    minHeight: "75vh",
                    display: "flex",
                    flexDirection: "column",
                    gap: 2,
                    userSelect: "text"
                  }}
                >
                  <Typography
                    variant="h3"
                    fontWeight="800"
                    sx={{
                      color: mode === "dark" ? "#ffffff" : "#0f172a",
                      fontSize: { md: "2rem", lg: "2.4rem" },
                      letterSpacing: -0.5,
                      fontFamily: dynamicFontFamily,
                    }}
                  >
                    {note.title || "Untitled Note"}
                  </Typography>


                    <Box sx={{ display: "flex", gap: 0.8, flexWrap: "wrap", alignItems: "center" }}>

                    <Box
                      sx={{
                        display: { xs: "none", lg: "flex" },
                        alignItems: "center",
                        gap: 1,
                        px: 1.2,
                        py: 0.3,
                        borderRadius: 3,
                        background: mode === "dark"
                          ? "rgba(255, 255, 255, 0.04)"
                          : "rgba(0, 0, 0, 0.03)",
                      }}
                    >
                      <Typography
                        variant="caption"
                        sx={{
                          fontWeight: 600,
                          fontSize: "0.75rem",
                          color: mode === "dark" ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.55)",
                        }}
                      >
                        {readingTime} min read
                      </Typography>
                    </Box>
                    </Box>

                  {/* Collaborator Avatars */}
                  {note.sharedWith && note.sharedWith.length > 0 && (
                    <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center" }}>
                      {note.sharedWith.map((uid) => {
                        const u = sharedUsersInfo[uid];
                        return (
                          <Box
                            key={uid}
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 1,
                              pl: 0.5,
                              pr: 1.5,
                              py: 0.5,
                              background: mode === "dark" ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.04)",
                              backdropFilter: "blur(10px)",
                              borderRadius: 4,
                            }}
                          >
                            <Avatar
                              src={u?.photoURL || ""}
                              alt={u?.username || "User"}
                              sx={{ width: 22, height: 22, fontSize: 11, bgcolor: theme.palette.primary.main, color: "#fff" }}
                            >
                              {u?.username ? u.username[0].toUpperCase() : "U"}
                            </Avatar>
                            <Typography
                              variant="caption"
                              sx={{ color: mode === "dark" ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.7)", fontWeight: 600 }}
                            >
                              {u?.username || uid.slice(0, 6) + "..."}
                            </Typography>
                          </Box>
                        );
                      })}
                    </Box>
                  )}

                  {/* Label Chips */}
                  {note.labels && note.labels.length > 0 && (
                    <Box sx={{ display: "flex", gap: 0.8, flexWrap: "wrap", alignItems: "center" }}>
                      {note.labels.map((label) => (
                        <Chip
                          key={label}
                          icon={<LabelIcon style={{ color: "inherit", fontSize: "0.85rem" }} />}
                          label={label}
                          size="small"
                          sx={{
                            fontSize: "0.76rem",
                            fontWeight: 600,
                            borderRadius: 3,
                            background: mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.05)",
                            color: mode === "dark" ? "rgba(255, 255, 255, 0.75)" : "rgba(0, 0, 0, 0.7)",
                            border: "none",
                          }}
                        />
                      ))}
                    </Box>
                  )}

                  <Box sx={{ mt: 1, lineHeight: 1.7, flex: 1, userSelect: "text" }}>
                    <BunkMarkdownRenderer
                      content={note.content}
                      mode={mode}
                      dynamicFont={dynamicFontFamily}
                      onToggleTask={handleToggleTaskDetail}
                      onUpdateContent={handleUpdateContentDetail}
                    />
                  </Box>
                </Box>
              </Box>

              {/* Right Column: Dedicated Persistent Table of Contents, Sticky Connected Trip Card & AI Assistant */}
              <Box
                sx={{
                  width: aiDrawerOpen ? { md: 290, lg: 330 } : { md: 240, lg: 280 },
                  transition: "width 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
                  flexShrink: 0,
                  display: { xs: "none", md: "flex" },
                  flexDirection: "column",
                  gap: 1.2,
                  position: "sticky",
                  top: 20,
                  alignSelf: "flex-start",
                  height: "calc(100vh - 40px)",
                  maxHeight: "calc(100vh - 40px)",
                  overflow: "hidden",
                  pr: 0.5,
                  scrollbarWidth: "none",
                  "&::-webkit-scrollbar": { display: "none" },
                }}
              >
                {/* ── 1. Connected Trip Section (Collapsible Accordion when AI is open) ── */}
                {note?.tripId ? (
                  aiDrawerOpen && !tripSectionExpanded ? (
                    <Box
                      onClick={() => setTripSectionExpanded(true)}
                      sx={{
                        p: 1.2,
                        px: 1.6,
                        borderRadius: 4.5,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        cursor: "pointer",
                        backgroundColor: mode === "dark" ? "#0c0c0c" : "#f8f9fa",
                        border: `1px solid ${
                          mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"
                        }`,
                        transition: "all 0.16s ease",
                        "&:hover": {
                          backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.04)",
                        },
                      }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
                        <FlightTakeoffIcon sx={{ fontSize: 16, color: mode === "dark" ? "#ffffff" : "#000000" }} />
                        <Typography variant="body2" sx={{ fontWeight: 700, fontSize: "0.78rem" }} noWrap>
                          {(selectedTripObj ? getResolvedTripTitle(selectedTripObj) : null) || (note.tripTitle && note.tripTitle !== "Trip" ? note.tripTitle : "Connected Trip")}
                        </Typography>
                      </Box>
                      <IconButton size="small" sx={{ p: 0.2, color: mode === "dark" ? "#fff" : "#000" }}>
                        <ExpandMoreIcon sx={{ fontSize: 18 }} />
                      </IconButton>
                    </Box>
                  ) : (
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 1, flexShrink: 0 }}>
                      {aiDrawerOpen && tripSectionExpanded && (
                        <Box
                          onClick={() => setTripSectionExpanded(false)}
                          sx={{
                            p: 1,
                            px: 1.6,
                            borderRadius: 3.5,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            cursor: "pointer",
                            backgroundColor: mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                            border: `1px solid ${mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"}`,
                          }}
                        >
                          <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
                            <FlightTakeoffIcon sx={{ fontSize: 15, color: mode === "dark" ? "#ffffff" : "#000000" }} />
                            <Typography variant="caption" sx={{ fontWeight: 700, fontSize: "0.75rem" }}>
                              Collapse Trip
                            </Typography>
                          </Box>
                          <ExpandLessIcon sx={{ fontSize: 17 }} />
                        </Box>
                      )}
                      <Box
                        sx={{
                          p: 1.5,
                          borderRadius: 6,
                          backgroundColor: mode === "dark" ? "#0c0c0c" : "#f8f9fa",
                          backdropFilter: "blur(20px)",
                          border: `1px solid ${
                            mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)"
                          }`,
                          boxShadow: "none",
                        }}
                      >
                        {(() => {
                          const displayTripTitle = (selectedTripObj ? getResolvedTripTitle(selectedTripObj) : null) || (note.tripTitle && note.tripTitle !== "Trip" ? note.tripTitle : "Connected Trip");
                          const tripIconUrl = selectedTripObj?.iconDataUri || selectedTripObj?.iconURL || selectedTripObj?.photoURL || selectedTripObj?.coverImage || "";
                          const tripSubtitle = selectedTripObj?.from && selectedTripObj?.to
                            ? `${selectedTripObj.from} → ${selectedTripObj.to}`
                            : (selectedTripObj?.destination || (selectedTripObj?.startDate ? `Starts: ${selectedTripObj.startDate}` : "Trip Connected & Synced"));

                          return (
                            <>
                              <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                                <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, minWidth: 0 }}>
                                  <Avatar
                                    src={tripIconUrl}
                                    alt={displayTripTitle}
                                    sx={{
                                      width: 36,
                                      height: 36,
                                      borderRadius: 2.5,
                                      bgcolor: mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
                                      color: mode === "dark" ? "#ffffff" : "#000000",
                                      border: `0px solid ${mode === "dark" ? "rgba(255, 255, 255, 0.15)" : "rgba(0, 0, 0, 0.12)"}`,
                                      flexShrink: 0,
                                      fontWeight: 700,
                                    }}
                                  >
                                    <FlightTakeoffIcon sx={{ fontSize: 18 }} />
                                  </Avatar>
                                  <Box sx={{ minWidth: 0 }}>
                                    <Typography variant="subtitle2" fontWeight={800} noWrap sx={{ fontSize: "0.88rem", letterSpacing: "-0.01em", color: mode === "dark" ? "#fff" : "#000" }}>
                                      {displayTripTitle}
                                    </Typography>
                                    <Typography variant="caption" sx={{ fontSize: "0.68rem", opacity: 0.65, display: "block" }} noWrap>
                                      {tripSubtitle}
                                    </Typography>
                                  </Box>
                                </Box>
                              </Box>

                              {/* Live Trip Stats Badges (Monolithic B/W) */}
                              <Box sx={{ display: "flex", gap: 0.6, flexWrap: "wrap", my: 1 }}>
                                <Chip
                                  size="small"
                                  icon={<ChecklistRtlRoundedIcon sx={{ fontSize: "13px !important", color: "inherit" }} />}
                                  label={`${tripChecklist.length} tasks`}
                                  sx={{
                                    height: 22,
                                    fontSize: "0.68rem",
                                    fontWeight: 700,
                                    borderRadius: 6,
                                    bgcolor: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                                    color: mode === "dark" ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.8)",
                                    border: `0px solid ${mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"}`,
                                  }}
                                />
                                <Chip
                                  size="small"
                                  icon={<TimelineRoundedIcon sx={{ fontSize: "13px !important", color: "inherit" }} />}
                                  label={`${tripTimeline.length} events`}
                                  sx={{
                                    height: 22,
                                    fontSize: "0.68rem",
                                    fontWeight: 700,
                                    borderRadius: 6,
                                    bgcolor: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                                    color: mode === "dark" ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.8)",
                                    border: `0px solid ${mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"}`,
                                  }}
                                />
                                <Chip
                                  size="small"
                                  icon={<AccountBalanceWalletOutlinedIcon sx={{ fontSize: "13px !important", color: "inherit" }} />}
                                  label={
                                    tripBudget?.expenses?.length
                                      ? `₹${(tripBudget.expenses || []).reduce((s, e) => s + (Number(e.amount) || 0), 0).toLocaleString()}`
                                      : "₹0 spent"
                                  }
                                  sx={{
                                    height: 22,
                                    fontSize: "0.68rem",
                                    fontWeight: 700,
                                    px: 0.4,
                                    borderRadius: 6,
                                    bgcolor: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                                    color: mode === "dark" ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.8)",
                                    border: `0px solid ${mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"}`,
                                  }}
                                />
                              </Box>

                              {/* Quick Actions (Monolithic B/W with High Contrast) */}
                              <Box sx={{ display: "flex", flexDirection: "row", gap: 1, mt: 1.5, pt: 1.2, borderTop: mode === "dark" ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.06)" }}>
                                <Button
                                  fullWidth
                                  size="small"
                                  variant="outlined"
                                  onClick={() => navigate(`/trips/${note.tripId}`)}
                                  endIcon={<OpenInNewIcon sx={{ fontSize: 13 }} />}
                                  sx={{
                                    py: 0.5,
                                    fontSize: "0.72rem",
                                    fontWeight: 700,
                                    borderRadius: 4.5,
                                    textTransform: "none",
                                    borderColor: "transparent",
                                    bgcolor: mode === "dark" ? "#ffffff" : "#000000",
                                    color: mode === "dark" ? "#000000" : "#ffffff",
                                    boxShadow: "none",
                                    "&:hover": {
                                      bgcolor: mode === "dark" ? "#d3d3d3" : "#292929",
                                      boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                                    },
                                  }}
                                >
                                  Open Trip
                                </Button>
                                <Button
                                  fullWidth
                                  size="small"
                                  variant="outlined"
                                  onClick={() => navigate(`/notes/${note.id}/workspace`)}
                                  startIcon={<EditIcon sx={{ fontSize: 13 }} />}
                                  sx={{
                                    py: 0.5,
                                    fontSize: "0.72rem",
                                    fontWeight: 700,
                                    borderRadius: 4.5,
                                    textTransform: "none",
                                    bgcolor: mode === "dark" ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.07)",
                                    color: mode === "dark" ? "#ffffff" : "#000000",
                                    borderColor: "transparent",
                                    "&:hover": {
                                      bgcolor: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                                    },
                                  }}
                                >
                                  Edit Note
                                </Button>
                              </Box>
                            </>
                          );
                        })()}
                      </Box>
                    </Box>
                  )
                ) : null}

                {/* ── 2. Table of Contents Section (Collapsible Accordion when AI is open) ── */}
                {aiDrawerOpen && !tocSectionExpanded ? (
                  <Box
                    onClick={() => setTocSectionExpanded(true)}
                    sx={{
                      p: 1.2,
                      px: 1.6,
                      borderRadius: 4.5,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      cursor: "pointer",
                      flexShrink: 0,
                      backgroundColor: mode === "dark" ? "#0c0c0c" : "#f8f9fa",
                      border: `1px solid ${mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"}`,
                      transition: "all 0.16s ease",
                      "&:hover": {
                        backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.04)",
                      },
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
                      <FormatListBulletedIcon sx={{ fontSize: 16, color: mode === "dark" ? "#ffffff" : "#000000" }} />
                      <Typography variant="body2" sx={{ fontWeight: 700, fontSize: "0.78rem" }} noWrap>
                        Outline ({outline.length})
                      </Typography>
                    </Box>
                    <IconButton size="small" sx={{ p: 0.2, color: mode === "dark" ? "#fff" : "#000" }}>
                      <ExpandMoreIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                  </Box>
                ) : (
                  <Box sx={{ display: "flex", flexDirection: "column", gap: 1, flexShrink: 0 }}>
                    {aiDrawerOpen && tocSectionExpanded && (
                      <Box
                        onClick={() => setTocSectionExpanded(false)}
                        sx={{
                          p: 1,
                          px: 1.6,
                          borderRadius: 3.5,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          cursor: "pointer",
                          backgroundColor: mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                          border: `1px solid ${mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"}`,
                        }}
                      >
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
                          <FormatListBulletedIcon sx={{ fontSize: 15, color: mode === "dark" ? "#ffffff" : "#000000" }} />
                          <Typography variant="caption" sx={{ fontWeight: 700, fontSize: "0.75rem" }}>
                            Collapse Outline
                          </Typography>
                        </Box>
                        <ExpandLessIcon sx={{ fontSize: 17 }} />
                      </Box>
                    )}
                    <NoteTableOfContents
                      outline={outline}
                      isDark={mode === "dark"}
                      onSelectHeading={handleScrollToHeading}
                    />
                  </Box>
                )}

                {/* ── 3. AI Assistant Section (Full Height In-Pane Chat or Open Button) ── */}
                {aiDrawerOpen ? (
                  <Box
                    sx={{
                      flex: 1,
                      minHeight: 0,
                      display: "flex",
                      flexDirection: "column",
                      borderRadius: 6,
                      backgroundColor: mode === "dark" ? "#0c0c0c" : "#f8f9fa",
                      border: `1px solid ${mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"}`,
                      p: 1.5,
                      gap: 1.2,
                      overflow: "hidden",
                    }}
                  >
                    {/* AI Section Header */}
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        pb: 1,
                        borderBottom: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`,
                        flexShrink: 0,
                      }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
                        <AutoAwesomeIcon sx={{ fontSize: 16, color: mode === "dark" ? "#ffffff" : "#000000" }} />
                        <Typography
                          variant="body2"
                          sx={{
                            fontWeight: 800,
                            fontSize: "0.82rem",
                            color: mode === "dark" ? "#ffffff" : "#000000",
                          }}
                        >
                          AI Assistant
                        </Typography>
                      </Box>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                        {/* Model Selector with Usage Limits */}
                        <FormControl size="small" variant="outlined">
                          <Select
                            value={aiModel}
                            onChange={(e) => setAiModel(e.target.value)}
                            sx={{
                              borderRadius: 3.5,
                              fontSize: "0.72rem",
                              fontWeight: 700,
                              height: 28,
                              bgcolor: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                              color: mode === "dark" ? "#ffffff" : "#000000",
                              "& .MuiSelect-select": { py: 0.2, px: 0.8 },
                            }}
                            renderValue={(val) => {
                              const limit = getModelLimitString(val);
                              return (
                                <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
                                  <span style={{ maxWidth: 110, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                    {val.split("/").pop()}
                                  </span>
                                  <span style={{ fontSize: "0.64rem", opacity: 0.6 }}>
                                    ({limit})
                                  </span>
                                </Box>
                              );
                            }}
                          >
                            {availableModels.map((m) => {
                              const limit = getModelLimitString(m);
                              return (
                                <MenuItem key={m} value={m} sx={{ fontSize: "0.75rem", py: 0.8, display: "flex", justifyContent: "space-between", gap: 1.5 }}>
                                  <span style={{ fontWeight: 600 }}>{m}</span>
                                  <span style={{ fontSize: "0.68rem", opacity: 0.6, backgroundColor: mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)", padding: "2px 6px", borderRadius: 4 }}>
                                    {limit}
                                  </span>
                                </MenuItem>
                              );
                            })}
                          </Select>
                        </FormControl>
                        <IconButton
                          size="small"
                          onClick={() => setAiDrawerOpen(false)}
                          sx={{ p: 0.4, color: mode === "dark" ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.6)" }}
                        >
                          <CloseIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Box>
                    </Box>

                    {/* Chat Messages */}
                    <Box
                      sx={{
                        flex: 1,
                        minHeight: 0,
                        overflowY: "auto",
                        display: "flex",
                        flexDirection: "column",
                        gap: 1.2,
                        pr: 0.5,
                      }}
                    >
                      {aiChatMessages.length === 0 ? (
                        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.2, my: "auto", textAlign: "center", px: 0.5 }}>
                          <Typography
                            variant="caption"
                            sx={{
                              color: mode === "dark" ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.45)",
                              fontStyle: "italic",
                              fontSize: "0.75rem",
                              display: "block",
                            }}
                          >
                            Ask AI to edit, summarize, or enhance your notes.
                          </Typography>
                          <Box sx={{ display: "flex", flexDirection: "column", gap: 0.6 }}>
                            {PROMPT_SUGGESTIONS.slice(0, 4).map((sugg, idx) => (
                              <Chip
                                key={idx}
                                label={sugg}
                                size="small"
                                onClick={() => handleExecuteAiPrompt(sugg)}
                                sx={{
                                  justifyContent: "flex-start",
                                  height: "auto",
                                  py: 0.6,
                                  px: 0.8,
                                  borderRadius: 3,
                                  fontSize: "0.72rem",
                                  fontWeight: 600,
                                  bgcolor: mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                                  border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`,
                                  color: mode === "dark" ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.8)",
                                  "& .MuiChip-label": { whiteSpace: "normal", textAlign: "left" },
                                  "&:hover": {
                                    bgcolor: mode === "dark" ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.06)",
                                  },
                                }}
                              />
                            ))}
                          </Box>
                        </Box>
                      ) : (
                        aiChatMessages.map((msg) => (
                          <Box
                            key={msg.id}
                            sx={{
                              alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
                              maxWidth: "92%",
                              display: "flex",
                              flexDirection: "column",
                              gap: 0.5,
                            }}
                          >
                            <Box
                              sx={{
                                p: 1.2,
                                borderRadius: msg.role === "user" ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
                                bgcolor:
                                  msg.role === "user"
                                    ? mode === "dark"
                                      ? "#ffffff"
                                      : "#000000"
                                    : mode === "dark"
                                      ? "rgba(255,255,255,0.06)"
                                      : "rgba(0,0,0,0.04)",
                                color:
                                  msg.role === "user"
                                    ? mode === "dark"
                                      ? "#000000"
                                      : "#ffffff"
                                    : mode === "dark"
                                      ? "#ffffff"
                                      : "#000000",
                                border:
                                  msg.role === "user"
                                    ? "none"
                                    : `1px solid ${mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`,
                                fontSize: "0.78rem",
                                lineHeight: 1.5,
                                wordBreak: "break-word",
                              }}
                            >
                              {msg.role === "user" ? (
                                <Typography variant="body2" sx={{ fontSize: "0.78rem", fontWeight: 600 }}>
                                  {msg.content}
                                </Typography>
                              ) : (
                                <Box sx={{ fontSize: "0.78rem" }}>
                                  <BunkMarkdownRenderer content={msg.content} mode={mode} compact />
                                </Box>
                              )}
                            </Box>

                            {/* Assistant message action controls */}
                            {msg.role === "assistant" && !msg.isError && (
                              <Box sx={{ display: "flex", alignItems: "center", gap: 0.8, pl: 0.5 }}>
                                {msg.isDirectUpdate ? (
                                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
                                    <Chip
                                      size="small"
                                      icon={<CheckIcon sx={{ fontSize: "12px !important", color: "#10b981" }} />}
                                      label="Note updated directly"
                                      sx={{
                                        height: 22,
                                        fontSize: "0.68rem",
                                        fontWeight: 600,
                                        bgcolor: "transparent",
                                        color: "#10b981",
                                      }}
                                    />
                                    {!msg.undone && (
                                      <Button
                                        size="small"
                                        startIcon={<UndoIcon sx={{ fontSize: 13 }} />}
                                        onClick={() => handleUndoAiUpdate(msg.prevContent, msg.id)}
                                        sx={{
                                          fontSize: "0.68rem",
                                          py: 0.2,
                                          px: 0.8,
                                          borderRadius: 2,
                                          textTransform: "none",
                                          color: mode === "dark" ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.7)",
                                        }}
                                      >
                                        Undo
                                      </Button>
                                    )}
                                  </Box>
                                ) : (
                                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
                                    <Button
                                      size="small"
                                      variant="outlined"
                                      disabled={msg.inserted}
                                      onClick={() => handleInsertAiMessage(msg.id, msg.content)}
                                      sx={{
                                        borderRadius: 3,
                                        fontSize: "0.7rem",
                                        fontWeight: 700,
                                        textTransform: "none",
                                        py: 0.3,
                                        px: 1,
                                        borderColor: mode === "dark" ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.2)",
                                        color: mode === "dark" ? "#ffffff" : "#000000",
                                        "&:hover": {
                                          bgcolor: mode === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.06)",
                                        },
                                      }}
                                    >
                                      {msg.inserted ? "✓ Added to note" : "+ Insert into note"}
                                    </Button>
                                  </Box>
                                )}
                              </Box>
                            )}
                          </Box>
                        ))
                      )}
                      <div ref={chatMessagesEndRef} />
                    </Box>

                    {/* Chat Input (Optimized & Ergonomic - Zero Re-render Lag) */}
                    <Box sx={{ pt: 0.8, borderTop: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`, flexShrink: 0 }}>
                      <AiChatInput
                        onSend={handleExecuteAiPrompt}
                        isGenerating={isGenerating}
                        isDark={mode === "dark"}
                        externalPrompt={aiPrompt}
                        onClearExternalPrompt={() => setAiPrompt("")}
                        placeholder="Ask AI or instruct an edit..."
                      />
                    </Box>
                  </Box>
                ) : (
                  /* Open AI Assistant Button Card when collapsed */
                  <Box
                    onClick={() => setAiDrawerOpen(true)}
                    sx={{
                      p: 1.5,
                      borderRadius: 4.5,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      cursor: "pointer",
                      flexShrink: 0,
                      backgroundColor: mode === "dark" ? "#0c0c0c" : "#f8f9fa",
                      border: `1px solid ${mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"}`,
                      transition: "all 0.16s ease",
                      "&:hover": {
                        backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.04)",
                        transform: "translateY(-1px)",
                      },
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <AutoAwesomeIcon sx={{ fontSize: 17, color: mode === "dark" ? "#ffffff" : "#000000" }} />
                      <Typography variant="body2" sx={{ fontWeight: 700, fontSize: "0.8rem", color: mode === "dark" ? "#fff" : "#000" }}>
                        Open AI Assistant
                      </Typography>
                    </Box>
                    <Typography variant="caption" sx={{ opacity: 0.6, fontSize: "0.7rem", fontWeight: 600 }}>
                      Ask AI ↵
                    </Typography>
                  </Box>
                )}
              </Box>
            </Box>
          ) : (
            /* ══════════════════════════════════════════════════════════════
               MOBILE SINGLE-COLUMN VIEW NOTE
               ══════════════════════════════════════════════════════════════ */
            <>
              <Box
                sx={{
                  position: "fixed",
                  top: 51,
                  left: 11,
                  right: 11,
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
                      "&:hover": { background: mode === "dark" ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)" },
                    }}
                  >
                    <ArrowBackIcon />
                  </IconButton>
                </Box>
              </Box>

              <Typography
                variant="h4"
                fontWeight="600"
                sx={{ color: theme.palette.text.primary, mb: 1, mt: 2, fontFamily: dynamicFontFamily }}
              >
                {note.title || "Untitled Note"}
              </Typography>

              {/* Collaborator Avatars */}
              {note.sharedWith && note.sharedWith.length > 0 && (
                <Box sx={{ mb: 1, mt: 2 }}>
                  <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                    {note.sharedWith.map((uid) => {
                      const u = sharedUsersInfo[uid];
                      return (
                        <Box
                          key={uid}
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 1,
                            pl: 0.5,
                            pr: 1.5,
                            py: 0.5,
                            background: mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(255,255,255,0.08)",
                            backdropFilter: "blur(10px)",
                            boxShadow:
                              theme.palette.mode === "dark"
                                ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                                : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                            borderRadius: 8,
                          }}
                        >
                          <Avatar
                            src={u?.photoURL || ""}
                            alt={u?.username || "User"}
                            sx={{ width: 22, height: 22, fontSize: 11, bgcolor: theme.palette.primary.main, color: "#fff" }}
                          >
                            {u?.username ? u.username[0].toUpperCase() : "U"}
                          </Avatar>
                          <Typography
                            variant="caption"
                            sx={{ color: mode === "dark" ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.7)", fontWeight: 500 }}
                          >
                            {u?.username || uid.slice(0, 6) + "..."}
                          </Typography>
                        </Box>
                      );
                    })}
                  </Stack>
                </Box>
              )}

              {/* Linked Trip Badge on Mobile */}
              {note.tripTitle && (
                <Box sx={{ width: "100%", mb: 2, ml: 0.2 }}>
                  <Chip
                    icon={<FlightTakeoffIcon sx={{ fontSize: "14px !important" }} />}
                    label={`Trip: ${note.tripTitle}`}
                    onClick={() => note.tripId && navigate(`/trips/${note.tripId}`)}
                    clickable
                    color="primary"
                    variant="outlined"
                    sx={{
                      fontSize: "0.76rem",
                      fontWeight: 700,
                      borderRadius: 8,
                      height: 28,
                    }}
                  />
                </Box>
              )}

              {/* Label Chips */}
              {note.labels && note.labels.length > 0 && (
                <Box sx={{ width: "100%", mb: 3, ml: 0.2 }}>
                  <Stack direction="row" display="flex" alignItems="center" spacing={1} useFlexGap flexWrap="wrap">
                    {note.labels.map((label) => (
                      <Chip
                        key={label}
                        icon={<LabelIcon style={{ color: "inherit", fontSize: "0.9rem" }} />}
                        label={label}
                        size="small"
                        sx={{
                          fontSize: "0.75rem",
                          fontWeight: 500,
                          px: 0.5,
                          color: mode === "dark" ? "rgba(255, 255, 255, 0.75)" : "rgba(0, 0, 0, 0.7)",
                          background: mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(255,255,255,0.8)",
                          backdropFilter: "blur(10px)",
                          boxShadow:
                            theme.palette.mode === "dark"
                              ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                              : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                          borderRadius: 8,
                        }}
                      />
                    ))}
                  </Stack>
                </Box>
              )}

              <Box sx={{ pb: 10, userSelect: "text" }}>
                <BunkMarkdownRenderer
                  content={note.content}
                  mode={mode}
                  dynamicFont={dynamicFontFamily}
                  onToggleTask={handleToggleTaskDetail}
                  onUpdateContent={handleUpdateContentDetail}
                />
              </Box>

              {/* Core Action Command Dock */}
              <GlassActionToolbar
                mode={mode}
                isPinned={note.pinned}
                isDevBeta={isDevBeta}
                onEdit={() => navigate(`/notes/${note.id}/workspace`)}
                onShare={() => {
                  setCollaboratorsDrawerOpen(true);
                  fetchCurrentUsersFriends();
                }}
                onPin={() => handlePinNote(note)}
                onInfo={() => setDetailsDrawerOpen(true)}
                onDelete={() => setDeleteDialogOpen(true)}
                onAiAssistant={() => setAiDrawerOpen(true)}
                onExport={(e) => setExportMenuAnchor(e.currentTarget)}
                onOutline={() => setOutlineDrawerOpen(true)}
                hasOutline={outline.length > 0}
              />
            </>
          )}

          {/* AI WRITING ASSISTANT DRAWER (Mobile Only) */}
          {isDevBeta && (
            <SwipeableDrawer
              anchor="bottom"
              open={!isDesktop && aiDrawerOpen}
              onClose={() => setAiDrawerOpen(false)}
              onOpen={() => {}}
              disableSwipeToOpen
              sx={{ zIndex: 1450 }}
              PaperProps={{
                sx: {
                  borderRadius: 8,
                  p: 3,
                  pt: 2,
                  minHeight: "55vh",
                  maxHeight: "85vh",
                  background: mode === "dark" ? "rgba(20,20,20,0.85)" : "rgba(255,255,255,0.85)",
                  backdropFilter: "blur(20px)",
                  backgroundImage: "none",
                  boxShadow:
                    theme.palette.mode === "dark"
                      ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                      : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                  mx: "auto",
                  m: 2,
                  display: "flex",
                  flexDirection: "column",
                },
              }}
              ModalProps={{
                BackdropProps: { sx: { backdropFilter: "blur(10px)", backgroundColor: "rgba(0,0,0,0.2)" } },
              }}
            >
              <Box sx={{ display: "flex", justifyContent: "center", pb: 1.5 }}>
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

              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.5, flexShrink: 0 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <AutoAwesomeIcon sx={{ fontSize: 18 }} />
                  <Typography variant="subtitle1" fontWeight={700}>
                    AI Assistant
                  </Typography>
                </Box>

                {/* Model Selector Dropdown with limits */}
                {availableModels.length > 0 && (
                  <FormControl size="small" variant="outlined">
                    <Select
                      value={aiModel}
                      onChange={(e) => setAiModel(e.target.value)}
                      sx={{
                        borderRadius: 3.5,
                        fontSize: "0.75rem",
                        fontWeight: 600,
                        height: 30,
                      }}
                      renderValue={(val) => {
                        const limit = getModelLimitString(val);
                        return (
                          <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
                            <span>{val.split("/").pop()}</span>
                            <span style={{ fontSize: "0.64rem", opacity: 0.6 }}>
                              ({limit})
                            </span>
                          </Box>
                        );
                      }}
                    >
                      {availableModels.map((m) => {
                        const limit = getModelLimitString(m);
                        return (
                          <MenuItem key={m} value={m} sx={{ fontSize: "0.76rem", py: 0.8, display: "flex", justifyContent: "space-between", gap: 1.5 }}>
                            <span style={{ fontWeight: 600 }}>{m}</span>
                            <span style={{ fontSize: "0.68rem", opacity: 0.6, backgroundColor: mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)", padding: "2px 6px", borderRadius: 4 }}>
                              {limit}
                            </span>
                          </MenuItem>
                        );
                      })}
                    </Select>
                  </FormControl>
                )}
              </Box>

              {/* Chat Messages */}
              <Box
                sx={{
                  flex: 1,
                  minHeight: 0,
                  overflowY: "auto",
                  display: "flex",
                  flexDirection: "column",
                  gap: 1.2,
                  mb: 1.5,
                  pr: 0.5,
                }}
              >
                {aiChatMessages.length === 0 ? (
                  <Box sx={{ display: "flex", flexDirection: "column", gap: 1.2, my: "auto", textAlign: "center", px: 0.5 }}>
                    <Typography
                      variant="caption"
                      sx={{
                        color: mode === "dark" ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.45)",
                        fontStyle: "italic",
                        fontSize: "0.75rem",
                        display: "block",
                      }}
                    >
                      Ask AI to edit, summarize, or enhance your notes.
                    </Typography>
                    <Box sx={{ display: "flex", flexDirection: "column", gap: 0.6 }}>
                      {PROMPT_SUGGESTIONS.slice(0, 4).map((sugg, idx) => (
                        <Chip
                          key={idx}
                          label={sugg}
                          size="small"
                          onClick={() => handleExecuteAiPrompt(sugg)}
                          sx={{
                            justifyContent: "flex-start",
                            height: "auto",
                            py: 0.6,
                            px: 0.8,
                            borderRadius: 3,
                            fontSize: "0.72rem",
                            fontWeight: 600,
                            bgcolor: mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                            border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`,
                            color: mode === "dark" ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.8)",
                            "& .MuiChip-label": { whiteSpace: "normal", textAlign: "left" },
                          }}
                        />
                      ))}
                    </Box>
                  </Box>
                ) : (
                  aiChatMessages.map((msg) => (
                    <Box
                      key={msg.id}
                      sx={{
                        alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
                        maxWidth: "92%",
                        display: "flex",
                        flexDirection: "column",
                        gap: 0.5,
                      }}
                    >
                      <Box
                        sx={{
                          p: 1.2,
                          borderRadius: msg.role === "user" ? "14px 14px 4px 14px" : "14px 14px 14px 4px",
                          bgcolor:
                            msg.role === "user"
                              ? mode === "dark"
                                ? "#ffffff"
                                : "#000000"
                              : mode === "dark"
                                ? "rgba(255,255,255,0.06)"
                                : "rgba(0,0,0,0.04)",
                          color:
                            msg.role === "user"
                              ? mode === "dark"
                                ? "#000000"
                                : "#ffffff"
                              : mode === "dark"
                                ? "#ffffff"
                                : "#000000",
                          border:
                            msg.role === "user"
                              ? "none"
                              : `1px solid ${mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`,
                          fontSize: "0.78rem",
                          lineHeight: 1.5,
                          wordBreak: "break-word",
                        }}
                      >
                        {msg.role === "user" ? (
                          <Typography variant="body2" sx={{ fontSize: "0.78rem", fontWeight: 600 }}>
                            {msg.content}
                          </Typography>
                        ) : (
                          <Box sx={{ fontSize: "0.78rem" }}>
                            <BunkMarkdownRenderer content={msg.content} mode={mode} compact />
                          </Box>
                        )}
                      </Box>

                      {msg.role === "assistant" && !msg.isError && (
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.8, pl: 0.5 }}>
                          {msg.isDirectUpdate ? (
                            <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
                              <Chip
                                size="small"
                                icon={<CheckIcon sx={{ fontSize: "12px !important", color: "#10b981" }} />}
                                label="Note updated directly"
                                sx={{
                                  height: 22,
                                  fontSize: "0.68rem",
                                  fontWeight: 600,
                                  bgcolor: "transparent",
                                  color: "#10b981",
                                }}
                              />
                              {!msg.undone && (
                                <Button
                                  size="small"
                                  startIcon={<UndoIcon sx={{ fontSize: 13 }} />}
                                  onClick={() => handleUndoAiUpdate(msg.prevContent, msg.id)}
                                  sx={{
                                    fontSize: "0.68rem",
                                    py: 0.2,
                                    px: 0.8,
                                    borderRadius: 2,
                                    textTransform: "none",
                                    color: mode === "dark" ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.7)",
                                  }}
                                >
                                  Undo
                                </Button>
                              )}
                            </Box>
                          ) : (
                            <Button
                              size="small"
                              variant="outlined"
                              disabled={msg.inserted}
                              onClick={() => handleInsertAiMessage(msg.id, msg.content)}
                              sx={{
                                borderRadius: 3,
                                fontSize: "0.7rem",
                                fontWeight: 700,
                                textTransform: "none",
                                py: 0.3,
                                px: 1,
                                borderColor: mode === "dark" ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.2)",
                                color: mode === "dark" ? "#ffffff" : "#000000",
                              }}
                            >
                              {msg.inserted ? "✓ Added to note" : "+ Insert into note"}
                            </Button>
                          )}
                        </Box>
                      )}
                    </Box>
                  ))
                )}
              </Box>

              {/* Chat Input (Optimized & Ergonomic) */}
              <Box sx={{ pt: 1, borderTop: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`, flexShrink: 0 }}>
                <AiChatInput
                  onSend={handleExecuteAiPrompt}
                  isGenerating={isGenerating}
                  isDark={mode === "dark"}
                  externalPrompt={aiPrompt}
                  onClearExternalPrompt={() => setAiPrompt("")}
                  placeholder="Ask AI or instruct an edit..."
                />
              </Box>
            </SwipeableDrawer>
          )}

          {/* COLLABORATORS DRAWERS SELECTION CONTEXT LAYER */}
          <SwipeableDrawer
            anchor="bottom"
            open={collaboratorsDrawerOpen}
            onClose={() => {
              setCollaboratorsDrawerOpen(false);
              setSearchCollaboratorQuery("");
            }}
            onOpen={() => {}}
            disableSwipeToOpen
            sx={{ zIndex: 1450 }}
            PaperProps={{
              sx: {
                borderRadius: 8,
                p: 4,
                pt: 2,
                minHeight: "50vh",
                maxHeight: "80vh",
                background: mode === "dark" ? "rgba(20, 20, 20, 0.08)" : "rgba(255, 255, 255, 0.39)",
                backdropFilter: "blur(20px)",
                backgroundImage: "none",
                boxShadow:
                  theme.palette.mode === "dark"
                    ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                    : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                mx: "auto",
                m: 2,
              },
            }}
            ModalProps={{
              BackdropProps: { sx: { backdropFilter: "blur(10px)", backgroundColor: "rgba(0,0,0,0)" } },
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

            <Typography variant="h6" fontWeight={700} mb={1.5}>
              Collaborators
            </Typography>

            <Button
              fullWidth
              variant="contained"
              startIcon={<SendIcon />}
              onClick={() => setShareToChatOpen(true)}
              sx={{
                mb: 2,
                py: 1.2,
                borderRadius: "14px",
                textTransform: "none",
                fontWeight: 700,
                fontSize: "0.95rem",
                background: "linear-gradient(135deg, #ff9800, #f57c00)",
                boxShadow: "0 4px 14px rgba(255, 152, 0, 0.35)",
                color: "#fff",
              }}
            >
              Share Note to Chats & Groups
            </Button>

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
                  backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.03)" : "rgba(0, 0, 0, 0.02)",
                  boxShadow:
                    mode === "dark"
                      ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                      : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(162, 162, 162, 0.1)`,
                  border: "0px solid",
                  borderColor: mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)",
                  transition: "all 0.2s ease-in-out",
                  "& fieldset": { border: "none" },
                  "&:hover": {
                    backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.05)",
                    borderColor: mode === "dark" ? "rgba(255, 255, 255, 0.18)" : "rgba(0, 0, 0, 0.12)",
                  },
                  "&.Mui-focused": {
                    backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.04)" : "rgba(255, 255, 255, 0.8)",
                    borderColor: mode === "dark" ? "rgba(255, 255, 255, 0)" : "primary.main",
                    boxShadow:
                      mode === "dark"
                        ? `0 0 0 3px rgba(255, 255, 255, 0.05)`
                        : `0 0 0 3px rgba(25, 118, 210, 0.15)`,
                  },
                },
                "& .MuiOutlinedInput-input": {
                  py: 1.2,
                  fontSize: "0.9rem",
                  color: mode === "dark" ? "rgba(255, 255, 255, 0.9)" : "rgba(0, 0, 0, 0.85)",
                  "&::placeholder": {
                    color: mode === "dark" ? "rgba(255, 255, 255, 0.4)" : "rgba(0, 0, 0, 0.4)",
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
                    const isAdded = note.sharedWith.includes(friend.uid);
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
                              background: mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.8)",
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
                              <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, px: 0.5 }}>
                                <span style={{ fontSize: "0.75rem", fontWeight: 700 }}>Added</span>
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
                          secondary={`@${friend.username}`}
                          primaryTypographyProps={{ fontWeight: 600, sx: { pl: 1 } }}
                          secondaryTypographyProps={{ sx: { pl: 1 } }}
                        />
                      </ListItem>
                    );
                  })
                ) : (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 2, fontStyle: "italic", textAlign: "center" }}>
                    {friendsList.length === 0
                      ? "You haven't added any friends to your account yet."
                      : "No friends match your search criterion."}
                  </Typography>
                )}
              </List>
            )}
          </SwipeableDrawer>

          {/* Universal Share Note to Chat & Groups Dialog */}
          <UniversalShareToChatDialog
            open={shareToChatOpen}
            onClose={() => setShareToChatOpen(false)}
            itemType="note"
            itemData={note || {}}
            currentUser={user}
            effectiveChatTheme={mode === "dark" ? "dark" : "light"}
          />

          {/* LABELS DRAWER LAYER */}
          <SwipeableDrawer
            anchor="bottom"
            open={labelsDrawerOpen}
            onClose={() => {
              setLabelsDrawerOpen(false);
              setNewLabelText("");
            }}
            onOpen={() => {}}
            disableSwipeToOpen
            sx={{ zIndex: 1450 }}
            PaperProps={{
              sx: {
                borderRadius: 8,
                p: 4,
                pt: 2,
                minHeight: "20vh",
                maxHeight: "50vh",
                background: mode === "dark" ? "rgba(20, 20, 20, 0.08)" : "rgba(255,255,255,0.39)",
                backdropFilter: "blur(10px)",
                backgroundImage: "none",
                boxShadow:
                  theme.palette.mode === "dark"
                    ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                    : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                mx: "auto",
                m: 2,
              },
            }}
            ModalProps={{
              BackdropProps: { sx: { backdropFilter: "blur(10px)", backgroundColor: "rgba(0,0,0,0)" } },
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
              Labels
            </Typography>

            <Box sx={{ display: "flex", gap: 1, mb: 3 }}>
              <TextField
                placeholder="Create new label..."
                value={newLabelText}
                onChange={(e) => setNewLabelText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddNewLabel()}
                variant="outlined"
                size="small"
                fullWidth
                sx={{
                  width: "100%",
                  "& .MuiOutlinedInput-root": {
                    color: mode === "dark" ? "#fff" : "#111",
                    borderRadius: 3,
                    backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0)" : "rgba(0, 0, 0, 0.01)",
                    boxShadow:
                      mode === "dark"
                        ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                        : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.1)`,
                    border: "none",
                    // borderColor: mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)",
                    transition: "all 0.2s ease-in-out",
                    "& fieldset": { border: "none" },
                    "&:hover": {
                      backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.05)",
                      borderColor: mode === "dark" ? "rgba(255, 255, 255, 0.18)" : "rgba(0, 0, 0, 0.12)",
                    },
                    "&.Mui-focused": {
                      backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.04)" : "rgba(255, 255, 255, 0.8)",
                      borderColor: mode === "dark" ? "rgba(255, 255, 255, 0)" : "primary.main",
                      boxShadow:
                        mode === "dark"
                          ? `0 0 0 3px rgba(255, 255, 255, 0.05)`
                          : `0 0 0 3px rgba(25, 118, 210, 0.15)`,
                    },
                  },
                  "& .MuiOutlinedInput-input": {
                    py: 1.2,
                    fontSize: "0.9rem",
                    color: mode === "dark" ? "rgba(255, 255, 255, 0.9)" : "rgba(0, 0, 0, 0.85)",
                    "&::placeholder": {
                      color: mode === "dark" ? "rgba(255, 255, 255, 0.4)" : "rgba(0, 0, 0, 0.4)",
                      opacity: 1,
                    },
                  },
                }}
              />
              <IconButton
                onClick={handleAddNewLabel}
                color="primary"
                disabled={!newLabelText.trim()}
                sx={{
                  color: mode === "dark" ? "#fff" : "#000",
                  background: mode === "dark" ? "rgba(255, 255, 255, 0.18)" : "rgba(255,255,255,0.8)",
                  backdropFilter: "blur(10px)",
                  boxShadow:
                    theme.palette.mode === "dark"
                      ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                      : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                  borderRadius: 8,
                }}
              >
                <AddIcon />
              </IconButton>
            </Box>

            <Typography variant="subtitle2" fontWeight={600} mb={1.5} color="text.secondary">
              Your Labels Collection
            </Typography>

            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", maxHeight: "25vh", overflowY: "auto" }}>
              {labels.length > 0 ? (
                labels.map((label) => {
                  const isSelected = note.labels.includes(label);
                  return (
                    <Chip
                      key={label}
                      label={label}
                      onClick={() => handleToggleLabelMemo(label)}
                      variant={isSelected ? "filled" : "outlined"}
                      sx={{
                        borderRadius: 6,
                        px: 0.5,
                        fontWeight: 600,
                        border: 0,
                        color: isSelected ? (mode === "dark" ? "#000" : "#fff") : "text.primary",
                        backgroundColor: isSelected
                          ? mode === "dark"
                            ? "#ffffff"
                            : "rgba(21, 21, 21, 0.86)"
                          : mode === "dark"
                          ? "rgba(255,255,255,0.08)"
                          : "rgba(255,255,255,0.8)",
                        boxShadow: isSelected
                          ? mode === "dark"
                            ? `inset 0 1px 1px rgba(52, 52, 52, 0.96), inset 0 -1px 1px rgba(31, 31, 31, 0.68)`
                            : `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                          : mode === "dark"
                          ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                          : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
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

          {/* Details Metadata Drawer Context Layer Layout View */}
          <SwipeableDrawer
            anchor="bottom"
            open={detailsDrawerOpen}
            fullWidth
            onClose={() => setDetailsDrawerOpen(false)}
            onOpen={() => {}}
            disableSwipeToOpen={true}
            disableDiscovery={true}
            transitionDuration={{ enter: 200, exit: 150 }}
            sx={{ zIndex: 1400 }}
            PaperProps={{
              sx: {
                borderRadius: 8,
                pt: 2,
                background: mode === "dark" ? "rgba(20, 20, 20, 0.08)" : "rgba(255, 255, 255, 0.39)",
                backgroundImage: "none",
                backdropFilter: "blur(20px)",
                p: 3,
                m: 2,
                height: "auto",
                maxHeight: "65vh",
                width: "80%",
                mx: "auto",
                boxShadow:
                  theme.palette.mode === "dark"
                    ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                    : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
              },
            }}
            ModalProps={{
              BackdropProps: { sx: { backdropFilter: "blur(10px)", backgroundColor: "rgba(0,0,0,0)" } },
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

            <Typography
              variant="h6"
              fontWeight="800"
              sx={{
                mb: 3,
                letterSpacing: "0.5px",
                textTransform: "uppercase",
                fontSize: "0.85rem",
                color: "text.secondary",
              }}
            >
              Note Details
            </Typography>

            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {/* Section 1: Authors & Sharing */}
              <Box
                sx={{
                  p: 2.5,
                  borderRadius: 6,
                  background: mode === "dark" ? "rgba(255, 255, 255, 0.01)" : "rgba(0, 0, 0, 0.01)",
                  border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)"}`,
                }}
              >
                <Typography
                  variant="subtitle2"
                  sx={{
                    color: theme.palette.text.secondary,
                    fontWeight: 700,
                    mb: 2,
                    textTransform: "uppercase",
                    fontSize: "0.75rem",
                    letterSpacing: "0.5px",
                  }}
                >
                  Authors & Sharing
                </Typography>

                <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 4 }}>
                  <Box sx={{ flex: 1 }}>
                    <Typography
                      variant="caption"
                      sx={{ color: theme.palette.text.secondary, fontWeight: 600, display: "block", mb: 1 }}
                    >
                      Author:
                    </Typography>
                    {note?.owners && note.owners.length > 0 ? (
                      <Box
                        sx={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 1,
                          background: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                          borderRadius: "20px",
                          pl: 0.5,
                          pr: 1.5,
                          py: 0.5,
                        }}
                      >
                        <Avatar
                          src={sharedUsersInfo[note.owners[0]]?.photoURL || ""}
                          alt={sharedUsersInfo[note.owners[0]]?.username || "User"}
                          sx={{ width: 22, height: 22, fontSize: 11, bgcolor: theme.palette.secondary.main, color: "#fff" }}
                        >
                          {sharedUsersInfo[note.owners[0]]?.username
                            ? sharedUsersInfo[note.owners[0]].username[0].toUpperCase()
                            : "U"}
                        </Avatar>
                        <Typography variant="body2" sx={{ color: theme.palette.text.primary, fontSize: 13, fontWeight: 500 }}>
                          {sharedUsersInfo[note.owners[0]]?.username || note.owners[0].slice(0, 6) + "..."}
                        </Typography>
                      </Box>
                    ) : (
                      <Typography variant="body2" sx={{ color: "text.disabled", fontStyle: "italic" }}>
                        Unknown
                      </Typography>
                    )}
                  </Box>

                  <Box sx={{ flex: 2 }}>
                    <Typography
                      variant="caption"
                      sx={{ color: theme.palette.text.secondary, fontWeight: 600, display: "block", mb: 1 }}
                    >
                      Collaborators:
                    </Typography>
                    <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ gap: 0.5 }}>
                      {note?.sharedWith && note.sharedWith.length > 0 ? (
                        note.sharedWith.map((uid) => {
                          const u = sharedUsersInfo[uid];
                          return (
                            <Box
                              key={uid}
                              sx={{
                                display: "flex",
                                alignItems: "center",
                                gap: 1,
                                background: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                                borderRadius: "20px",
                                pl: 0.5,
                                pr: 1.5,
                                py: 0.5,
                              }}
                            >
                              <Avatar
                                src={u?.photoURL || ""}
                                alt={u?.username || "User"}
                                sx={{ width: 22, height: 22, fontSize: 11, bgcolor: theme.palette.primary.main, color: "#fff" }}
                              >
                                {u?.username ? u.username[0].toUpperCase() : "U"}
                              </Avatar>
                              <Typography variant="body2" sx={{ color: theme.palette.text.primary, fontSize: 13, fontWeight: 500 }}>
                                {u?.username || uid.slice(0, 6) + "..."}
                              </Typography>
                            </Box>
                          );
                        })
                      ) : (
                        <Typography variant="body2" sx={{ color: "text.disabled", fontStyle: "italic", mt: 0.5 }}>
                          Private Note
                        </Typography>
                      )}
                    </Stack>
                    <Button
                      startIcon={<AddIcon fontSize="small" />}
                      size="small"
                      onClick={() => {
                        setCollaboratorsDrawerOpen(true);
                        fetchCurrentUsersFriends();
                      }}
                      sx={{
                        mt: 1.5,
                        px: 2,
                        py: 0.1,
                        textTransform: "none",
                        fontSize: "0.9rem",
                        fontWeight: 200,
                        letterSpacing: 0.2,
                        color: "text.primary",
                        background: mode === "dark" ? "rgba(255, 255, 255, 0.02)" : "rgba(255,255,255,0.3)",
                        backdropFilter: "blur(10px)",
                        borderRadius: 18,
                        transition: "all 0.25s ease",
                        "& .MuiButton-startIcon": { mr: 0.75 },
                        "&:active": { transform: "scale(0.97)" },
                      }}
                    >
                      Manage Collaborators
                    </Button>
                  </Box>
                </Box>
              </Box>

              {/* Section 2: Properties & Style */}
              <Box sx={{ p: 0.5 }}>
                <Typography
                  variant="subtitle2"
                  sx={{
                    color: theme.palette.text.secondary,
                    fontWeight: 700,
                    mb: 2,
                    pl: 1,
                    textTransform: "uppercase",
                    fontSize: "0.75rem",
                    letterSpacing: "0.5px",
                  }}
                >
                  Properties & Style
                </Typography>

                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                  <Box
                    sx={{
                      p: 2.5,
                      borderRadius: 6,
                      background: mode === "dark" ? "rgba(255, 255, 255, 0.01)" : "rgba(0, 0, 0, 0.01)",
                      border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)"}`,
                    }}
                  >
                    <Typography
                      variant="caption"
                      sx={{ color: theme.palette.text.secondary, fontWeight: 600, display: "block", mb: 1 }}
                    >
                      Labels:
                    </Typography>
                    <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ gap: 0.5 }}>
                      {note?.labels && note.labels.length > 0 ? (
                        note.labels.map((label) => (
                          <Chip
                            key={label}
                            icon={<LabelIcon sx={{ color: mode === "dark" ? "#fff" : "#000", fontSize: "14px !important" }} />}
                            label={label}
                            size="small"
                            sx={{
                              fontSize: "0.75rem",
                              borderRadius: "8px",
                              fontWeight: 500,
                              color: mode === "dark" ? "#fff" : "#000",
                              background: mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
                            }}
                          />
                        ))
                      ) : (
                        <Typography variant="body2" sx={{ color: "text.disabled", fontStyle: "italic" }}>
                          No labels assigned
                        </Typography>
                      )}
                    </Stack>
                    <Button
                      startIcon={<AddIcon fontSize="small" />}
                      size="small"
                      onClick={() => setLabelsDrawerOpen(true)}
                      sx={{
                        mt: 1.5,
                        px: 2,
                        py: 0.1,
                        textTransform: "none",
                        fontSize: "0.9rem",
                        fontWeight: 200,
                        letterSpacing: 0.2,
                        color: "text.primary",
                        background: mode === "dark" ? "rgba(255, 255, 255, 0.02)" : "rgba(255,255,255,0.3)",
                        backdropFilter: "blur(10px)",
                        borderRadius: 18,
                        transition: "all 0.25s ease",
                        "& .MuiButton-startIcon": { mr: 0.75 },
                        "&:active": { transform: "scale(0.97)" },
                      }}
                    >
                      Manage Labels
                    </Button>
                  </Box>

                  <Box sx={{ display: "flex", gap: 2 }}>
                    <Box
                      sx={{
                        p: 2.5,
                        width: "50%",
                        borderRadius: 6,
                        background: mode === "dark" ? "rgba(255, 255, 255, 0.01)" : "rgba(0, 0, 0, 0.01)",
                        border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)"}`,
                      }}
                    >
                      <Typography
                        variant="caption"
                        sx={{ color: theme.palette.text.secondary, fontWeight: 600, display: "block", mb: 0.5 }}
                      >
                        Status:
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{ fontWeight: 700, color: note?.pinned ? "success.main" : "text.disabled", fontSize: 13 }}
                      >
                        {note?.pinned ? "📌 Pinned" : "Regular Note"}
                      </Typography>
                    </Box>

                    <Box
                      sx={{
                        p: 2.5,
                        width: "50%",
                        borderRadius: 6,
                        background: mode === "dark" ? "rgba(255, 255, 255, 0.01)" : "rgba(0, 0, 0, 0.01)",
                        border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)"}`,
                      }}
                    >
                      <Typography
                        variant="caption"
                        sx={{ color: theme.palette.text.secondary, fontWeight: 600, display: "block", mb: 0.5 }}
                      >
                        Active Font:
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 600,
                          textTransform: "capitalize",
                          fontFamily: dynamicFontFamily,
                          color: "text.main",
                          fontSize: 13,
                        }}
                      >
                        {note?.fontStyle || "Monospace"}
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              </Box>

              {/* Section 3: Row Alignment for Timestamps & System IDs */}
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 6,
                    background: mode === "dark" ? "rgba(255, 255, 255, 0.005)" : "rgba(0, 0, 0, 0.005)",
                    border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.03)"}`,
                  }}
                >
                  <Typography variant="subtitle2" sx={{ color: theme.palette.text.secondary, fontWeight: 600, mb: 0.5 }}>
                    Created On:
                  </Typography>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: "text.primary" }}>
                      {note?.createdAt?.toDate
                        ? note.createdAt.toDate().toLocaleDateString(undefined, { dateStyle: "medium" })
                        : note?.createdAt
                        ? new Date(note.createdAt).toLocaleDateString(undefined, { dateStyle: "medium" })
                        : "N/A"}
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500, color: "text.secondary" }}>
                      @{" "}
                      {note?.createdAt?.toDate
                        ? note.createdAt.toDate().toLocaleTimeString(undefined, { timeStyle: "short", hour12: true })
                        : note?.createdAt
                        ? new Date(note.createdAt).toLocaleTimeString(undefined, { timeStyle: "short", hour12: true })
                        : "N/A"}
                    </Typography>
                  </Box>
                </Box>

                <Box
                  sx={{
                    p: 2,
                    borderRadius: 6,
                    background: mode === "dark" ? "rgba(255, 255, 255, 0.005)" : "rgba(0, 0, 0, 0.005)",
                    border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.03)"}`,
                  }}
                >
                  <Typography variant="subtitle2" sx={{ color: theme.palette.text.secondary, fontWeight: 600, mb: 0.5 }}>
                    Note ID:
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ fontFamily: "monospace", color: "text.secondary", fontSize: "0.8rem", pt: 0.3 }}
                  >
                    {note?.id || "N/A"}
                  </Typography>
                </Box>
              </Box>
            </Box>
          </SwipeableDrawer>

          {/* Premium Custom Delete Confirm Dialog */}
          <SwipeableDrawer
            anchor="bottom"
            open={deleteDialogOpen}
            onClose={() => setDeleteDialogOpen(false)}
            onOpen={() => {}}
            disableSwipeToOpen
            sx={{ zIndex: 1500 }}
            PaperProps={{
              sx: {
                borderRadius: 8,
                p: 3,
                background: mode === "dark" ? "rgba(20, 20, 20, 0.08)" : "rgba(255,255,255,0.39)",
                backdropFilter: "blur(20px)",
                boxShadow:
                  theme.palette.mode === "dark"
                    ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                    : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                maxWidth: 540,
                mx: "auto",
                m: 3,
              },
            }}
            ModalProps={{
              BackdropProps: { sx: { backdropFilter: "blur(10px)", backgroundColor: "rgba(0,0,0,0)" } },
            }}
          >
            <Typography
              variant="h6"
              fontWeight="700"
              sx={{ textAlign: "center", color: mode === "dark" ? "#fff" : "#000", mb: 2 }}
            >
              Delete Note
            </Typography>
            <Box display="flex" flexDirection="column" alignItems="center" gap={2} sx={{ mb: 3 }}>
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: "50%",
                  backgroundColor: mode === "dark" ? "rgba(229, 57, 53, 0.15)" : "#ffebee",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Typography sx={{ fontSize: 26 }}>🗑️</Typography>
              </Box>
              <Typography variant="body1" textAlign="center" sx={{ fontWeight: 500, px: 2 }}>
                Are you sure you want to permanently delete <strong>{note?.title || "this note"}</strong>?
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontStyle: "italic" }}>
                This change can't be undone.
              </Typography>
            </Box>
            <Stack direction="row" spacing={2} justifyContent="center">
              <Button
                variant="outlined"
                fullWidth
                onClick={() => setDeleteDialogOpen(false)}
                sx={{
                  textTransform: "none",
                  background: mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(217, 217, 217, 0.42)",
                  backdropFilter: "blur(10px)",
                  boxShadow:
                    theme.palette.mode === "dark"
                      ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                      : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                  borderRadius: 8,
                  py: 1.2,
                  fontWeight: 600,
                  border: "none",
                  color: mode === "dark" ? "#fff" : "#000",
                  "&:hover": { backgroundColor: mode === "dark" ? "rgba(255,255,255,0.05)" : "#f5f5f5" },
                }}
              >
                Cancel
              </Button>
              <Button
                variant="contained"
                fullWidth
                onClick={async () => {
                  await handleDeleteNote(note.id);
                  setDeleteDialogOpen(false);
                }}
                sx={{
                  textTransform: "none",
                  background: mode === "dark" ? "rgba(229, 57, 53, 0.18)" : "rgba(255, 102, 102, 0.69)",
                  backdropFilter: "blur(10px)",
                  boxShadow:
                    theme.palette.mode === "dark"
                      ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
                      : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                  borderRadius: 8,
                  py: 1.2,
                  fontWeight: 600,
                  color: mode === "dark" ? "#fff" : "#000",
                  "&:hover": { backgroundColor: "#c62828" },
                }}
              >
                Delete Note
              </Button>
            </Stack>
          </SwipeableDrawer>

          {/* Table of Contents / Outline Drawer */}
          <SwipeableDrawer
            anchor={isDesktop ? "right" : "bottom"}
            open={outlineDrawerOpen}
            onClose={() => setOutlineDrawerOpen(false)}
            onOpen={() => setOutlineDrawerOpen(true)}
            PaperProps={{
              sx: {
                width: isDesktop ? 340 : "auto",
                maxHeight: isDesktop ? "100vh" : "75vh",
                borderRadius: isDesktop ? "20px 0 0 20px" : "24px 24px 0 0",
                p: 3,
                background: mode === "dark" ? "rgba(18,18,22,0.95)" : "rgba(255,255,255,0.95)",
                backdropFilter: "blur(20px)",
                boxShadow: 24,
              },
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <MenuOpenIcon color="primary" />
                <Typography variant="h6" fontWeight={700}>
                  Table of Contents
                </Typography>
              </Box>
              <IconButton onClick={() => setOutlineDrawerOpen(false)} size="small">
                <CloseIcon />
              </IconButton>
            </Box>
            {outline.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>
                No headings found in this note.
              </Typography>
            ) : (
              <List dense sx={{ overflowY: "auto", maxHeight: "60vh" }}>
                {outline.map((item, idx) => (
                  <ListItemButton
                    key={idx}
                    onClick={() => {
                      setOutlineDrawerOpen(false);
                      const el = document.getElementById(item.id);
                      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                    sx={{
                      pl: (item.level - 1) * 2 + 1,
                      py: 0.8,
                      borderRadius: 2.5,
                      mb: 0.5,
                      "&:hover": {
                        bgcolor: mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)",
                      },
                    }}
                  >
                    <ListItemText
                      primary={item.text}
                      primaryTypographyProps={{
                        fontSize: item.level === 1 ? "0.95rem" : "0.85rem",
                        fontWeight: item.level === 1 ? 700 : 500,
                        color: mode === "dark" ? "#e2e8f0" : "#1e293b",
                      }}
                    />
                  </ListItemButton>
                ))}
              </List>
            )}
          </SwipeableDrawer>

          {/* Export Menu */}
          <Menu
            anchorEl={exportMenuAnchor}
            open={Boolean(exportMenuAnchor)}
            onClose={() => setExportMenuAnchor(null)}
            PaperProps={{
              sx: {
                borderRadius: 4,
                p: 0.8,
                minWidth: 220,
                background: mode === "dark" ? "rgba(25,25,30,0.95)" : "rgba(255,255,255,0.95)",
                backdropFilter: "blur(20px)",
                boxShadow: 20,
              },
            }}
          >
            <MenuItem onClick={handlePrint} sx={{ gap: 1.5, py: 1.2, borderRadius: 2.5 }}>
              <PrintIcon fontSize="small" sx={{ color: "primary.main" }} />
              <Typography variant="body2" fontWeight={600}>
                Print / Save as PDF
              </Typography>
            </MenuItem>
            <MenuItem onClick={handleDownloadMarkdown} sx={{ gap: 1.5, py: 1.2, borderRadius: 2.5 }}>
              <FileDownloadIcon fontSize="small" sx={{ color: "#10b981" }} />
              <Typography variant="body2" fontWeight={600}>
                Download Markdown (.md)
              </Typography>
            </MenuItem>
            <MenuItem onClick={handleCopyMarkdown} sx={{ gap: 1.5, py: 1.2, borderRadius: 2.5 }}>
              <ContentCopyIcon fontSize="small" sx={{ color: "#3b82f6" }} />
              <Typography variant="body2" fontWeight={600}>
                Copy Note Content
              </Typography>
            </MenuItem>
          </Menu>

          {/* Feedback Snackbar */}
          <Snackbar
            open={snackbar.open}
            autoHideDuration={3000}
            onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
            anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
          >
            <Alert
              onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
              severity={snackbar.severity}
              variant="filled"
              sx={{ width: "100%", borderRadius: 3 }}
            >
              {snackbar.message}
            </Alert>
          </Snackbar>

          {/* Printable clean PDF formatting styles */}
          <Box component="style">
            {`
              @media print {
                body {
                  background: #ffffff !important;
                  color: #000000 !important;
                }
                .no-print, header, nav, .MuiDrawer-root, .MuiModal-root, .MuiIconButton-root, .MuiButtonBase-root, [class*="GlassActionToolbar"], [class*="NotesDesktopSidebar"] {
                  display: none !important;
                }
                #root, main, .MuiBox-root {
                  box-shadow: none !important;
                  background: transparent !important;
                  backdrop-filter: none !important;
                }
              }
            `}
          </Box>
        </Box>
      </BetaAccessGuard>
    </ThemeProvider>
  );
};

export default NoteDetail;