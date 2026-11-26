import { notifyNoteCreated, notifyNoteUpdated, notifyNoteShared } from "../services/notificationService";
import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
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
  InputBase,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Divider,
  useMediaQuery,
  Popover,
  Menu,
  Snackbar,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import FormatBoldIcon from "@mui/icons-material/FormatBold";
import FormatItalicIcon from "@mui/icons-material/FormatItalic";
import FormatStrikethroughIcon from "@mui/icons-material/FormatStrikethrough";
import FormatUnderlinedIcon from "@mui/icons-material/FormatUnderlined";
import PersonAddIcon from "@mui/icons-material/PersonAdd";
import LabelOutlinedIcon from "@mui/icons-material/LabelOutlined";
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted";
import CloseFullscreenRoundedIcon from "@mui/icons-material/CloseFullscreenRounded";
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
import TableRowsOutlinedIcon from "@mui/icons-material/TableRowsOutlined";
import ViewColumnOutlinedIcon from "@mui/icons-material/ViewColumnOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import UndoIcon from "@mui/icons-material/Undo";
import CheckIcon from "@mui/icons-material/Check";
import EditNoteIcon from "@mui/icons-material/EditNote";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationCityOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import SyncIcon from "@mui/icons-material/Sync";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import InputRoundedIcon from "@mui/icons-material/InputRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import SendIcon from "@mui/icons-material/Send";
import FormatColorTextIcon from "@mui/icons-material/FormatColorText";
import FunctionsIcon from "@mui/icons-material/Functions";
import LightbulbOutlinedIcon from "@mui/icons-material/LightbulbOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import FlightTakeoffIcon from "@mui/icons-material/FlightTakeoff";
import ChecklistRtlRoundedIcon from "@mui/icons-material/ChecklistRtlRounded";
import TimelineRoundedIcon from "@mui/icons-material/TimelineRounded";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import CloseIcon from "@mui/icons-material/Close";
import MenuOpenIcon from "@mui/icons-material/MenuOpen";
import FolderIcon from "@mui/icons-material/Folder";

import BunkMarkdownRenderer, { toggleTaskInMarkdown, extractOutline } from "./BunkMarkdownRenderer";
import BunkTipTapEditor, { compressFileToBase64, FONT_MAP, applyToSelectionOrLine } from "./BunkTipTapEditor";
import NoteTableOfContents from "./NoteTableOfContents";
import AiChatInput from "./AiChatInput";

import { db, auth, storage } from "../firebase";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";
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
  setDoc,
  serverTimestamp,
  documentId,
} from "firebase/firestore";
import BetaAccessGuard from "../components/BetaAccessGuard";
import { useThemeToggle } from "../contexts/ThemeToggleContext";
import { getTheme } from "../theme";
import NotesDesktopSidebar from "./NotesDesktopSidebar";

// Resolve human-readable trip title with fallback hierarchy
export const getResolvedTripTitle = (t) => {
  if (!t) return "Trip";
  if (t.name && t.name !== "Untitled Trip") return t.name;
  if (t.tripName && t.tripName !== "Untitled Trip") return t.tripName;
  if (t.destination) return t.destination;
  if (t.from && t.to) return `${t.from} → ${t.to}`;
  if (t.to) return t.to;
  if (t.from) return `${t.from} Trip`;
  if (t.title && t.title !== "Untitled Trip") return t.title;
  if (t.location) return t.location;
  return t.name || t.title || "BunkMate Trip";
};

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

// Supported Default Chat Models (Excludes non-chat guardrail/audio/whisper models)
export const DEFAULT_CHAT_MODELS = [
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant",
  "qwen/qwen3.6-27b",
  "deepseek-r1-distill-llama-70b",
  "mixtral-8x7b-32768",
  "gemma2-9b-it",
];

// Helper to filter out non-chat / guardrail / whisper models that return 400 on chat completions
export const filterGroqChatModels = (modelsList) => {
  if (!Array.isArray(modelsList) || modelsList.length === 0) return [];
  const excludedSubstrings = ["guard", "whisper", "embed", "tts", "moderation", "audio", "vision", "bge", "safeguard"];
  return modelsList
    .map((m) => (typeof m === "string" ? m : m?.id))
    .filter((id) => {
      if (!id || typeof id !== "string") return false;
      const lower = id.toLowerCase();
      return !excludedSubstrings.some((sub) => lower.includes(sub));
    });
};

// AI Model Usage Limitations (RPM and ITPM / tokens per minute)
export const MODEL_LIMITS = {
  "llama-3.3-70b-versatile": "30 RPM · 30k ITPM",
  "llama-3.1-8b-instant": "30 RPM · 30k ITPM",
  "qwen/qwen3.8-27b": "30 RPM · 7k ITPM",
  "qwen/qwen3.6-27b": "30 RPM · 7k ITPM",
  "deepseek-r1-distill-llama-70b": "30 RPM · 6k ITPM",
  "mixtral-8x7b-32768": "30 RPM · 5k ITPM",
  "gemma2-9b-it": "30 RPM · 15k ITPM",
  "llama3-70b-8192": "30 RPM · 6k ITPM",
  "llama3-8b-8192": "30 RPM · 30k ITPM",
};

export const getModelLimitString = (modelId) => {
  if (!modelId) return "30 RPM · Active";
  if (MODEL_LIMITS[modelId]) return MODEL_LIMITS[modelId];
  const lower = modelId.toLowerCase();
  if (lower.includes("llama-3.3") || lower.includes("llama-3.1")) return "30 RPM · 30k ITPM";
  if (lower.includes("qwen")) return "30 RPM · 7k ITPM";
  if (lower.includes("deepseek")) return "30 RPM · 6k ITPM";
  if (lower.includes("mixtral")) return "30 RPM · 5k ITPM";
  if (lower.includes("gemma")) return "30 RPM · 15k ITPM";
  return "30 RPM · Standard Limit";
};

/**
 * Replaces heavy base64 image data URIs with lightweight placeholders (__BUNKMATE_IMG_0__)
 * before sending to Groq/LLM, preventing massive token blowouts (e.g. 77,000+ tokens)
 * and avoiding input tokens per minute (ITPM) quota limits.
 */
export const extractAndSanitizeImages = (text) => {
  if (!text || typeof text !== "string") {
    return { sanitizedText: text || "", imageMap: new Map() };
  }
  const imageMap = new Map();
  let counter = 0;
  const sanitizedText = text.replace(/data:image\/[^"')\s]+/g, (match) => {
    const placeholder = `__BUNKMATE_IMG_${counter}__`;
    imageMap.set(placeholder, match);
    counter++;
    return placeholder;
  });
  return { sanitizedText, imageMap };
};

/**
 * Restores original base64 images from placeholders.
 * If the AI model dropped placeholders during a direct rewrite, appends missing images
 * so user attachments are never lost!
 */
export const restoreImages = (text, imageMap, isDirectUpdate = false) => {
  if (!text || typeof text !== "string") return text || "";
  if (!imageMap || imageMap.size === 0) return text;

  let result = text;
  const missingImages = [];

  imageMap.forEach((origUrl, placeholder) => {
    if (result.includes(placeholder)) {
      result = result.split(placeholder).join(origUrl);
    } else {
      missingImages.push(origUrl);
    }
  });

  // Preserve user images if model omitted placeholders during direct update
  if (isDirectUpdate && missingImages.length > 0) {
    const recovered = missingImages.map((url) => `\n\n![Image](${url})`).join("");
    result += recovered;
  }

  return result;
};

/**
 * Parses the AI response cleanly. Handles JSON, markdown code-fenced JSON,
 * or direct text answers to questions.
 */
export const parseAiResponse = (rawResponseText) => {
  if (!rawResponseText) {
    return { type: "answer", message: "" };
  }

  const cleaned = rawResponseText.trim();

  // Try extracting JSON
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0]);
      if (parsed && typeof parsed === "object") {
        const type = parsed.type || (parsed.target ? "edit_target" : "answer");
        return {
          type,
          target: parsed.target || parsed.search || "",
          replacement: parsed.replacement !== undefined ? parsed.replacement : parsed.content || "",
          content: parsed.content || parsed.replacement || "",
          message: parsed.message || parsed.reply || parsed.answer || (type === "answer" ? parsed.content : "") || "",
        };
      }
    } catch (_) {}
  }

  // Fallback: If not JSON, treat it as a direct answer to the user's question
  return {
    type: "answer",
    message: cleaned,
  };
};

/**
 * Applies a targeted edit to the note content based on AI structured response.
 * Returns { success: boolean, updatedContent: string, message: string, isDirect: boolean }
 */
export const applyTargetedAiUpdate = (currentContent, aiResult) => {
  if (!currentContent || !aiResult) {
    return { success: false, updatedContent: currentContent || "", message: "", isDirect: false };
  }

  const { type, target, replacement, content, message } = aiResult;

  // Case 1: Targeted edit (single line, phrase, or section)
  if (type === "edit_target" && replacement !== undefined) {
    const rawTarget = typeof target === "string" ? target : "";
    const rawReplacement = typeof replacement === "string" ? replacement : "";

    // 1a. If target is empty or indicates append
    if (!rawTarget || rawTarget.toLowerCase() === "end" || rawTarget.toLowerCase() === "append") {
      const updated = currentContent ? `${currentContent}\n\n${rawReplacement}` : rawReplacement;
      return {
        success: true,
        updatedContent: updated,
        message: message || "Added new content to note.",
        isDirect: true,
      };
    }

    // 1b. Exact substring match
    if (currentContent.includes(rawTarget)) {
      const updated = currentContent.replace(rawTarget, rawReplacement);
      return {
        success: true,
        updatedContent: updated,
        message: message || `Updated: "${rawTarget}" → "${rawReplacement}"`,
        isDirect: true,
      };
    }

    // 1c. Line-by-line normalized match (handles trimmed whitespace / indentation)
    const lines = currentContent.split("\n");
    const targetTrimmed = rawTarget.trim();

    let foundIndex = lines.findIndex((line) => line.trim() === targetTrimmed);

    if (foundIndex === -1 && targetTrimmed.length > 4) {
      foundIndex = lines.findIndex((line) => line.includes(targetTrimmed));
    }

    if (foundIndex === -1 && targetTrimmed.length > 4) {
      const lowerTarget = targetTrimmed.toLowerCase();
      foundIndex = lines.findIndex((line) => line.toLowerCase().includes(lowerTarget));
    }

    if (foundIndex !== -1) {
      const matchedLine = lines[foundIndex];
      const leadingSpaces = matchedLine.match(/^\s*/)?.[0] || "";
      if (matchedLine.trim() === targetTrimmed) {
        lines[foundIndex] = leadingSpaces + rawReplacement.trim();
      } else {
        lines[foundIndex] = matchedLine.replace(targetTrimmed, rawReplacement.trim());
      }
      return {
        success: true,
        updatedContent: lines.join("\n"),
        message: message || `Updated line ${foundIndex + 1}.`,
        isDirect: true,
      };
    }

    // 1d. Multi-line fuzzy block match
    const normalizedTarget = rawTarget.replace(/\r\n/g, "\n").trim();
    const normalizedContent = currentContent.replace(/\r\n/g, "\n");
    if (normalizedContent.includes(normalizedTarget)) {
      const updated = normalizedContent.replace(normalizedTarget, rawReplacement.trim());
      return {
        success: true,
        updatedContent: updated,
        message: message || "Updated note section.",
        isDirect: true,
      };
    }

    // If target couldn't be located precisely in note
    return {
      success: false,
      updatedContent: currentContent,
      message: message || `Suggested edit:\n\n${rawReplacement}`,
      isDirect: false,
    };
  }

  // Case 2: Full rewrite requested explicitly
  if (type === "rewrite_all") {
    const newContent = content || replacement || "";
    if (newContent) {
      return {
        success: true,
        updatedContent: newContent,
        message: message || "Rewrote complete note.",
        isDirect: true,
      };
    }
  }

  // Case 3: Standard Q&A / Answer
  return {
    success: false,
    updatedContent: currentContent,
    message: message || "",
    isDirect: false,
  };
};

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

const TEXT_COLORS = [
  { label: "Default / Reset", value: "default", color: "inherit" },
  { label: "Charcoal", value: "#0f172a", color: "#0f172a" },
  { label: "Pure White", value: "#ffffff", color: "#ffffff" },
  { label: "Crimson Red", value: "#ef4444", color: "#ef4444" },
  { label: "Warm Orange", value: "#f97316", color: "#f97316" },
  { label: "Amber Yellow", value: "#f59e0b", color: "#f59e0b" },
  { label: "Emerald Green", value: "#10b981", color: "#10b981" },
  { label: "Teal Cyan", value: "#14b8a6", color: "#14b8a6" },
  { label: "Sky Blue", value: "#0ea5e9", color: "#0ea5e9" },
  { label: "Indigo", value: "#6366f1", color: "#6366f1" },
  { label: "Purple", value: "#a855f7", color: "#a855f7" },
  { label: "Rose Pink", value: "#ec4899", color: "#ec4899" },
  { label: "Slate Grey", value: "#64748b", color: "#64748b" },
];

// Markdown rendering is powered by BunkMarkdownRenderer (supports KaTeX, Prism, alerts, and interactive checklists)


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
  const [fontStyle, setFontStyle] = useState(draftState?.draftFontStyle || "sans");
  const [fontSize, setFontSize] = useState(draftState?.draftFontSize || "16px");
  const [headingLevel, setHeadingLevel] = useState("paragraph");

  // Inline Font Styling States for Selected Text / Line
  const [selectedFontSize, setSelectedFontSize] = useState("default");
  const [selectedFontFamily, setSelectedFontFamily] = useState("default");
  const [activeTextColor, setActiveTextColor] = useState("");
  const [colorAnchorEl, setColorAnchorEl] = useState(null);
  const [tableMenuAnchorEl, setTableMenuAnchorEl] = useState(null);

  // Layout states
  const [showToolbar, setShowToolbar] = useState(false);
  const [layoutBar, setLayoutBar] = useState(false);
  const [desktopViewMode, setDesktopViewMode] = useState("write"); // "write" (WYSIWYG) | "split" | "preview"
  const [mobileTab, setMobileTab] = useState("write"); // "write" | "preview"
  const tiptapEditorRef = useRef(null);

  // Outline / Table of Contents
  const [outlineDrawerOpen, setOutlineDrawerOpen] = useState(false);
  const outline = useMemo(() => extractOutline(noteContent), [noteContent]);

  // Trip integration states
  const [userTrips, setUserTrips] = useState([]);
  const [tripSelectOpen, setTripSelectOpen] = useState(false);
  const [selectedTripId, setSelectedTripId] = useState(draftState?.draftTripId || "");
  const [selectedTripTitle, setSelectedTripTitle] = useState(draftState?.draftTripTitle || "");
  const [noteFolder, setNoteFolder] = useState(draftState?.draftFolder || "Notes");
  const [folderMenuAnchorEl, setFolderMenuAnchorEl] = useState(null);

  const selectedTripObj = useMemo(() => {
    return userTrips.find((t) => t.id === selectedTripId) || null;
  }, [userTrips, selectedTripId]);

  const availableFoldersForTrip = useMemo(() => {
    const custom = Array.isArray(selectedTripObj?.folders) ? selectedTripObj.folders : [];
    return ["Notes", ...custom.filter((f) => f !== "Notes")];
  }, [selectedTripObj]);

  // Live Trip Data for Linked Trip (Checklist, Timeline, Budget/Expenses, Places)
  const [tripChecklist, setTripChecklist] = useState([]);
  const [tripTimeline, setTripTimeline] = useState([]);
  const [tripBudget, setTripBudget] = useState(null);
  const [tripPlaces, setTripPlaces] = useState([]);
  const [loadingTripData, setLoadingTripData] = useState(false);
  const [tripImportDrawerOpen, setTripImportDrawerOpen] = useState(false);
  const autoImportExecutedRef = useRef(false);

  // Contextual Selection Trip Sync states
  const [selectionTripAction, setSelectionTripAction] = useState(null);
  const [quickAddModal, setQuickAddModal] = useState({ open: false, type: "checklist", text: "", amount: "" });
  const [toastState, setToastState] = useState({ open: false, message: "", severity: "success" });

  // Image upload pipeline states
  const fileInputRef = useRef(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Synchronized scrolling refs
  const previewScrollRef = useRef(null);
  const isSyncingScroll = useRef(false);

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
  const [aiModel, setAiModel] = useState("llama-3.3-70b-versatile");
  const [availableModels, setAvailableModels] = useState([]);
  const [aiPrompt, setAiPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiChatMessages, setAiChatMessages] = useState([]);
  const [tripSectionExpanded, setTripSectionExpanded] = useState(false);
  const [tocSectionExpanded, setTocSectionExpanded] = useState(false);
  const chatMessagesEndRef = useRef(null);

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

  // Auto-pop-up floating editor if user navigates away from workspace to other routes (e.g. /home, /trips, /chats)
  // Strictly does NOT trigger when navigating to /notes
  useEffect(() => {
    return () => {
      if (isDesktopRef.current && !isExplicitActionRef.current) {
        const destPath = window.location.pathname;
        if (!destPath.startsWith("/notes")) {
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
              tripId: selectedTripId,
              tripTitle: selectedTripTitle,
              force: true,
            });
          }
        }
      }
    };
  }, [openFloatingNote, selectedTripId, selectedTripTitle]);

  // Document statistics
  const wordCount = useMemo(() => {
    if (!noteContent.trim()) return 0;
    return noteContent.trim().split(/\s+/).filter(Boolean).length;
  }, [noteContent]);

  const charCount = noteContent.length;
  const readingTime = Math.max(1, Math.ceil(wordCount / 200));

  // Synchronized scroll handlers between editor and preview
  const handleEditorScroll = useCallback((e) => {
    if (isSyncingScroll.current || !previewScrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = e.target;
    const maxScroll = scrollHeight - clientHeight;
    if (maxScroll <= 0) return;
    const ratio = scrollTop / maxScroll;
    isSyncingScroll.current = true;
    const p = previewScrollRef.current;
    p.scrollTop = ratio * (p.scrollHeight - p.clientHeight);
    requestAnimationFrame(() => {
      isSyncingScroll.current = false;
    });
  }, []);

  const handlePreviewScroll = useCallback((e) => {
    if (isSyncingScroll.current || !noteContentRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = e.target;
    const maxScroll = scrollHeight - clientHeight;
    if (maxScroll <= 0) return;
    const ratio = scrollTop / maxScroll;
    isSyncingScroll.current = true;
    const ed = noteContentRef.current;
    ed.scrollTop = ratio * (ed.scrollHeight - ed.clientHeight);
    requestAnimationFrame(() => {
      isSyncingScroll.current = false;
    });
  }, []);

  // Image Upload Pipeline: Convert & Compress to Base64 in Firestore Note
  const uploadAndInsertImage = useCallback(async (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    setIsUploadingImage(true);
    try {
      const base64 = await compressFileToBase64(file);
      const safeName = file.name ? file.name.replace(/[^\w.-]/g, "_") : `image_${Date.now()}.png`;

      if (tiptapEditorRef.current) {
        tiptapEditorRef.current
          .chain()
          .focus()
          .setImage({ src: base64, alt: safeName })
          .run();
      } else {
        const textarea = noteContentRef.current;
        const start = textarea ? (textarea.selectionStart || 0) : noteContent.length;
        const end = textarea ? (textarea.selectionEnd || 0) : noteContent.length;
        const before = noteContent.slice(0, start);
        const after = noteContent.slice(end);
        const markdownImg = `\n![${safeName}](${base64})\n`;
        const next = before + markdownImg + after;
        setNoteContent(next);
        contentInputRef.current = next;
      }
    } catch (err) {
      console.error("Failed to process note image to base64:", err);
    } finally {
      setIsUploadingImage(false);
    }
  }, [noteContent]);

  // Table of Contents Smooth Scrolling Handler
  const handleScrollToHeading = useCallback((item, index) => {
    if (tiptapEditorRef.current) {
      const editorDom = tiptapEditorRef.current.view?.dom;
      if (editorDom) {
        const headings = editorDom.querySelectorAll("h1, h2, h3, h4");
        const target =
          Array.from(headings).find(
            (el) => el.textContent.trim().toLowerCase() === item.text.trim().toLowerCase()
          ) || headings[index];
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "start" });
          return;
        }
      }
    }
    const el = document.getElementById(item.id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const handlePaste = useCallback((e) => {
    const clipboardData = e.clipboardData;
    if (!clipboardData || !clipboardData.items) return;
    const items = Array.from(clipboardData.items);
    const imageItem = items.find((item) => item.type && item.type.startsWith("image/"));
    if (imageItem) {
      e.preventDefault();
      const file = imageItem.getAsFile();
      if (file) uploadAndInsertImage(file);
    }
  }, [uploadAndInsertImage]);

  const handleDrop = useCallback((e) => {
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith("image/")) {
        e.preventDefault();
        uploadAndInsertImage(file);
      }
    }
  }, [uploadAndInsertImage]);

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

            // Dynamically fetch available models from Groq using the verified API key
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

          if (draftState?.draftFontSize) {
            setFontSize(draftState.draftFontSize);
          } else if (data.fontSize) {
            setFontSize(data.fontSize);
          }

          if (draftState?.draftTripId !== undefined) {
            setSelectedTripId(draftState.draftTripId);
            setSelectedTripTitle(draftState.draftTripTitle || "");
          } else if (data.tripId) {
            setSelectedTripId(data.tripId);
            setSelectedTripTitle(data.tripTitle || "");
          }
          if (data.folder) {
            setNoteFolder(data.folder);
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

  // Read URL query params for initial trip binding (e.g. from TripDetails "+ New Note")
  useEffect(() => {
    if (!isEditMode) {
      const searchParams = new URLSearchParams(location.search);
      const qTripId = searchParams.get("tripId");
      const qTripTitle = searchParams.get("tripTitle");
      const qFolder = searchParams.get("folder");
      if (qTripId) {
        setSelectedTripId(qTripId);
        if (qTripTitle) setSelectedTripTitle(qTripTitle);
        if (qFolder) setNoteFolder(qFolder);
      }
    }
  }, [isEditMode, location.search]);

  // Fetch user's trips for BunkMate trip linking by matching createdBy, members, and admins
  useEffect(() => {
    if (!user?.uid) return;
    const tripsRef = collection(db, "trips");
    const createdQuery = query(tripsRef, where("createdBy", "==", user.uid));
    const memberQuery = query(tripsRef, where("members", "array-contains", user.uid));
    const adminQuery = query(tripsRef, where("admins", "array-contains", user.uid));

    Promise.allSettled([getDocs(createdQuery), getDocs(memberQuery), getDocs(adminQuery)])
      .then(([createdRes, memberRes, adminRes]) => {
        const tripMap = new Map();
        if (createdRes.status === "fulfilled") {
          createdRes.value.docs.forEach((d) => tripMap.set(d.id, { id: d.id, ...d.data() }));
        }
        if (memberRes.status === "fulfilled") {
          memberRes.value.docs.forEach((d) => tripMap.set(d.id, { id: d.id, ...d.data() }));
        }
        if (adminRes.status === "fulfilled") {
          adminRes.value.docs.forEach((d) => tripMap.set(d.id, { id: d.id, ...d.data() }));
        }
        const tripsArr = Array.from(tripMap.values());
        setUserTrips(tripsArr);
      })
      .catch((err) => {
        console.warn("Could not fetch user trips for note workspace:", err);
      });
  }, [user]);

  // Keep selectedTripTitle synced with live user trips data
  useEffect(() => {
    if (selectedTripId && userTrips.length > 0 && (!selectedTripTitle || selectedTripTitle === "Untitled Trip")) {
      const matched = userTrips.find((t) => t.id === selectedTripId);
      if (matched) {
        setSelectedTripTitle(getResolvedTripTitle(matched));
      }
    }
  }, [selectedTripId, userTrips, selectedTripTitle]);

  // Real-time synchronization of subcollections (checklist, timeline, budget, places) for selected trip
  useEffect(() => {
    if (!selectedTripId) {
      setTripChecklist([]);
      setTripTimeline([]);
      setTripBudget(null);
      setTripPlaces([]);
      return;
    }

    setLoadingTripData(true);

    // 1. Checklist Subcollection (trips/{id}/checklist)
    const checklistRef = collection(db, `trips/${selectedTripId}/checklist`);
    const unsubChecklist = onSnapshot(
      checklistRef,
      (snap) => {
        setTripChecklist(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.warn("Checklist sync warning:", err)
    );

    // 2. Timeline Subcollection (trips/{id}/timeline)
    const timelineRef = collection(db, `trips/${selectedTripId}/timeline`);
    const unsubTimeline = onSnapshot(
      timelineRef,
      (snap) => {
        setTripTimeline(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.warn("Timeline sync warning:", err)
    );

    // 3. Budget Document (budgets/{id})
    const budgetRef = doc(db, "budgets", selectedTripId);
    const unsubBudget = onSnapshot(
      budgetRef,
      (snap) => {
        if (snap.exists()) {
          setTripBudget(snap.data());
        } else {
          // Fallback to trip doc budget
          const matched = userTrips.find((t) => t.id === selectedTripId);
          if (matched?.budget) {
            const num = typeof matched.budget === "object" ? (matched.budget.total || matched.budget.amount) : matched.budget;
            setTripBudget({ total: Number(num) || 0, expenses: matched.budget?.expenses || [] });
          } else {
            setTripBudget(null);
          }
        }
        setLoadingTripData(false);
      },
      (err) => {
        console.warn("Budget sync warning:", err);
        setLoadingTripData(false);
      }
    );

    // 4. Places Subcollection (trips/{id}/places)
    const placesRef = collection(db, `trips/${selectedTripId}/places`);
    const unsubPlaces = onSnapshot(
      placesRef,
      (snap) => {
        setTripPlaces(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => console.warn("Places sync warning:", err)
    );

    return () => {
      unsubChecklist();
      unsubTimeline();
      unsubBudget();
      unsubPlaces();
    };
  }, [selectedTripId, userTrips]);

  // ── Formatters from Firestore Trip Subcollections to Markdown ──

  const formatTripChecklistToMarkdown = useCallback((items, title) => {
    if (!items || items.length === 0) return "";
    let md = `### 📋 ${title || "Trip"} Checklist (${items.length} items)\n\n`;
    items.forEach((item) => {
      const checkMark = item.completed ? "x" : " ";
      md += `- [${checkMark}] ${item.text || "Checklist item"}\n`;
    });
    return md;
  }, []);

  const formatTripTimelineToMarkdown = useCallback((events, title) => {
    if (!events || events.length === 0) return "";
    const sorted = [...events].sort((a, b) => (a.time || "").localeCompare(b.time || ""));
    let md = `### ⏱️ ${title || "Trip"} Timeline & Itinerary\n\n`;
    sorted.forEach((ev) => {
      let timeStr = ev.time || "";
      if (timeStr.includes("T")) {
        const [d, t] = timeStr.split("T");
        timeStr = `${d} at ${t.slice(0, 5)}`;
      }
      const timeBadge = timeStr ? `**${timeStr}** — ` : "";
      const noteBadge = ev.note ? ` *(${ev.note})*` : "";
      const statusBadge = ev.completed ? "✓ " : "";
      md += `- ${statusBadge}${timeBadge}${ev.title || "Timeline event"}${noteBadge}\n`;
    });
    return md;
  }, []);

  const formatTripBudgetToMarkdown = useCallback((budgetDoc, title) => {
    const totalBudget = Number(budgetDoc?.total || budgetDoc?.amount) || 0;
    const expenses = Array.isArray(budgetDoc?.expenses) ? budgetDoc.expenses : [];
    const totalSpent = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const remaining = totalBudget - totalSpent;

    let md = `### 💰 ${title || "Trip"} Budget & Expense Ledger\n\n`;
    md += `> **Total Budget:** ₹${totalBudget.toLocaleString()} | **Total Spent:** ₹${totalSpent.toLocaleString()} | **Remaining:** ₹${remaining.toLocaleString()}\n\n`;

    if (expenses.length > 0) {
      md += `| Expense Item | Category | Paid By | Date | Amount |\n`;
      md += `| :--- | :--- | :--- | :--- | :--- |\n`;
      expenses.forEach((e) => {
        const name = (e.name || "Expense").replace(/\|/g, "/");
        const cat = (e.category || "General").replace(/\|/g, "/");
        let paidBy = "Everyone";
        if (e.payers && Array.isArray(e.payers) && e.payers.length > 0) {
          paidBy = e.payers.map((p) => p.name || "Member").join(", ");
        } else if (e.paidBy) {
          paidBy = e.paidBy;
        }
        paidBy = paidBy.replace(/\|/g, "/");
        const date = e.date || (e.dateTime ? e.dateTime.slice(0, 10) : "-");
        const amt = `₹${Number(e.amount || 0).toLocaleString()}`;
        md += `| ${name} | ${cat} | ${paidBy} | ${date} | ${amt} |\n`;
      });
      md += `\n`;
    } else {
      md += `*No expenses logged in this trip yet.*\n\n`;
    }
    return md;
  }, []);

  const formatTripPlacesToMarkdown = useCallback((places, title) => {
    if (!places || places.length === 0) return "";
    let md = `### 📍 ${title || "Trip"} Places to Visit\n\n`;
    places.forEach((p) => {
      const cat = p.category ? ` *(${p.category})*` : "";
      const desc = p.description ? `: ${p.description}` : "";
      md += `- **${p.name || "Place"}**${cat}${desc}\n`;
    });
    return md;
  }, []);

  const formatAllTripDataToMarkdown = useCallback((trip, checklist, timeline, budgetDoc, places) => {
    const tripTitle = trip?.name || trip?.tripName || trip?.destination || trip?.to || selectedTripTitle || "Trip";
    let md = `## ✈️ ${tripTitle} — BunkMate Trip Guide\n\n`;
    if (trip?.from || trip?.to || trip?.destination) {
      const fromStr = trip.from ? `**From:** ${trip.from}` : "";
      const toStr = (trip.to || trip.destination) ? `**Destination:** ${trip.to || trip.destination}` : "";
      const dates = (trip.startDate || trip.endDate) ? `**Dates:** ${trip.startDate || ""} to ${trip.endDate || ""}` : "";
      md += `> ${[fromStr, toStr, dates].filter(Boolean).join(" • ")}\n\n`;
    }

    if (places && places.length > 0) {
      md += formatTripPlacesToMarkdown(places, tripTitle) + "\n\n";
    }
    if (timeline && timeline.length > 0) {
      md += formatTripTimelineToMarkdown(timeline, tripTitle) + "\n\n";
    }
    if (checklist && checklist.length > 0) {
      md += formatTripChecklistToMarkdown(checklist, tripTitle) + "\n\n";
    }
    if (budgetDoc) {
      md += formatTripBudgetToMarkdown(budgetDoc, tripTitle) + "\n\n";
    }
    return md;
  }, [selectedTripTitle, formatTripPlacesToMarkdown, formatTripTimelineToMarkdown, formatTripChecklistToMarkdown, formatTripBudgetToMarkdown]);

  // Insert formatted markdown into TipTap editor & state
  const insertFormattedContentIntoNote = useCallback((formattedMarkdown, sectionTitle) => {
    if (!formattedMarkdown || !formattedMarkdown.trim()) {
      setToastState({
        open: true,
        message: `No ${sectionTitle} data found in this trip to insert.`,
        severity: "info",
      });
      return;
    }

    const editor = tiptapEditorRef.current;
    if (editor) {
      const parsed = editor.storage?.markdown?.parser
        ? editor.storage.markdown.parser.parse(`\n\n${formattedMarkdown.trim()}\n\n`)
        : `\n\n${formattedMarkdown.trim()}\n\n`;
      editor.chain().focus().insertContent(parsed).run();
      const updated = editor.storage?.markdown ? editor.storage.markdown.getMarkdown() : editor.getText();
      setNoteContent(updated);
      contentInputRef.current = updated;
    } else {
      setNoteContent((prev) => {
        const next = prev ? `${prev.trim()}\n\n${formattedMarkdown.trim()}\n` : `${formattedMarkdown.trim()}\n`;
        contentInputRef.current = next;
        return next;
      });
    }

    setToastState({
      open: true,
      message: `✨ Added ${sectionTitle} to note workspace!`,
      severity: "success",
    });
  }, []);

  // Handle autoImport URL parameter (e.g. from TripDetails or Trips page)
  useEffect(() => {
    if (autoImportExecutedRef.current || !selectedTripId || loadingTripData) return;
    const searchParams = new URLSearchParams(location.search);
    const autoImport = searchParams.get("autoImport");
    if (!autoImport) return;

    autoImportExecutedRef.current = true;
    const activeTrip = userTrips.find((t) => t.id === selectedTripId);

    const timer = setTimeout(() => {
      if (autoImport === "all") {
        const md = formatAllTripDataToMarkdown(activeTrip, tripChecklist, tripTimeline, tripBudget, tripPlaces);
        if (md) insertFormattedContentIntoNote(md, "Trip Guide");
      } else if (autoImport === "checklist") {
        const md = formatTripChecklistToMarkdown(tripChecklist, selectedTripTitle);
        if (md) insertFormattedContentIntoNote(md, "Checklist");
      } else if (autoImport === "timeline") {
        const md = formatTripTimelineToMarkdown(tripTimeline, selectedTripTitle);
        if (md) insertFormattedContentIntoNote(md, "Timeline");
      } else if (autoImport === "budget") {
        const md = formatTripBudgetToMarkdown(tripBudget, selectedTripTitle);
        if (md) insertFormattedContentIntoNote(md, "Budget & Expenses");
      } else if (autoImport === "places") {
        const md = formatTripPlacesToMarkdown(tripPlaces, selectedTripTitle);
        if (md) insertFormattedContentIntoNote(md, "Places");
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [
    selectedTripId,
    loadingTripData,
    location.search,
    userTrips,
    tripChecklist,
    tripTimeline,
    tripBudget,
    tripPlaces,
    selectedTripTitle,
    formatAllTripDataToMarkdown,
    formatTripChecklistToMarkdown,
    formatTripTimelineToMarkdown,
    formatTripBudgetToMarkdown,
    formatTripPlacesToMarkdown,
    insertFormattedContentIntoNote,
  ]);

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
            fontSize: fontSize,
            tripId: selectedTripId || null,
            tripTitle: selectedTripTitle || null,
            folder: selectedTripId ? (noteFolder || "Notes") : null,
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
            fontSize: fontSize,
            tripId: selectedTripId || null,
            tripTitle: selectedTripTitle || null,
            folder: selectedTripId ? (noteFolder || "Notes") : null,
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
  }, [noteTitle, noteContent, currentNoteId, collaborators, noteLabels, user, fontStyle, fontSize, selectedTripId, selectedTripTitle, noteFolder]);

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
          fontSize: fontSize,
          tripId: selectedTripId || null,
          tripTitle: selectedTripTitle || null,
          folder: selectedTripId ? (noteFolder || "Notes") : null,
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
          fontSize: fontSize,
          tripId: selectedTripId || null,
          tripTitle: selectedTripTitle || null,
          folder: selectedTripId ? (noteFolder || "Notes") : null,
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
  }, [currentNoteId, noteTitle, noteContent, collaborators, noteLabels, user, fontStyle, fontSize, selectedTripId, selectedTripTitle, noteFolder, navigate]);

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
      if (tiptapEditorRef.current) {
        const editor = tiptapEditorRef.current;
        switch (format) {
          case "bold":
            editor.chain().focus().toggleBold().run();
            return;
          case "italic":
            editor.chain().focus().toggleItalic().run();
            return;
          case "strikethrough":
            editor.chain().focus().toggleStrike().run();
            return;
          case "code":
            editor.chain().focus().toggleCode().run();
            return;
          case "paragraph":
            editor.chain().focus().setParagraph().run();
            return;
          case "h1":
            editor.chain().focus().toggleHeading({ level: 1 }).run();
            return;
          case "h2":
            editor.chain().focus().toggleHeading({ level: 2 }).run();
            return;
          case "h3":
            editor.chain().focus().toggleHeading({ level: 3 }).run();
            return;
          case "h4":
            editor.chain().focus().toggleHeading({ level: 4 }).run();
            return;
          case "listBulleted":
            editor.chain().focus().toggleBulletList().run();
            return;
          case "listNumbered":
            editor.chain().focus().toggleOrderedList().run();
            return;
          case "taskList":
            editor.chain().focus().toggleTaskList().run();
            return;
          case "quote":
            editor.chain().focus().toggleBlockquote().run();
            return;
          case "codeblock":
            editor.chain().focus().toggleCodeBlock().run();
            return;
          case "divider":
            editor.chain().focus().setHorizontalRule().run();
            return;
          case "link": {
            const url = window.prompt("Enter link URL:", "https://");
            if (url) {
              editor.chain().focus().setLink({ href: url }).run();
            }
            return;
          }
          case "math":
            editor.chain().focus().insertContent("\n$$\nE = mc^2\n$$\n").run();
            return;
          case "inlineMath":
            editor.chain().focus().insertContent("$x$").run();
            return;
          case "calloutTip":
            editor.chain().focus().insertContent("\n> [!TIP]\n> ").run();
            return;
          case "calloutBunk":
            editor.chain().focus().insertContent("\n> [!BUNK]\n> ").run();
            return;
          case "calloutWarning":
            editor.chain().focus().insertContent("\n> [!WARNING]\n> ").run();
            return;
          case "table":
            if (editor.isActive("table")) {
              editor.chain().focus().addRowAfter().run();
            } else {
              editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
            }
            return;
          default:
            break;
        }
      }

      const textarea = noteContentRef.current;
      if (!textarea) return;

      const start = textarea.selectionStart || 0;
      const end = textarea.selectionEnd || 0;
      const before = noteContent.slice(0, start);
      const selected = noteContent.slice(start, end);
      const after = noteContent.slice(end);

      let nextContent = noteContent;
      let newCursorPos = start;

      // Smart toggling & multi-line format
      if (format === "bold") {
        if (selected.startsWith("**") && selected.endsWith("**") && selected.length >= 4) {
          nextContent = before + selected.slice(2, -2) + after;
          newCursorPos = start + selected.length - 4;
        } else if (before.endsWith("**") && after.startsWith("**")) {
          nextContent = before.slice(0, -2) + selected + after.slice(2);
          newCursorPos = start - 2 + selected.length;
        } else {
          const formatted = `**${selected || "bold text"}**`;
          nextContent = before + formatted + after;
          newCursorPos = start + formatted.length;
        }
      } else if (format === "italic") {
        if (selected.startsWith("*") && selected.endsWith("*") && selected.length >= 2) {
          nextContent = before + selected.slice(1, -1) + after;
          newCursorPos = start + selected.length - 2;
        } else if (before.endsWith("*") && after.startsWith("*")) {
          nextContent = before.slice(0, -1) + selected + after.slice(1);
          newCursorPos = start - 1 + selected.length;
        } else {
          const formatted = `*${selected || "italic text"}*`;
          nextContent = before + formatted + after;
          newCursorPos = start + formatted.length;
        }
      } else if (format === "strikethrough") {
        if (selected.startsWith("~~") && selected.endsWith("~~") && selected.length >= 4) {
          nextContent = before + selected.slice(2, -2) + after;
          newCursorPos = start + selected.length - 4;
        } else {
          const formatted = `~~${selected || "strikethrough text"}~~`;
          nextContent = before + formatted + after;
          newCursorPos = start + formatted.length;
        }
      } else if (format === "code") {
        if (selected.startsWith("`") && selected.endsWith("`") && selected.length >= 2) {
          nextContent = before + selected.slice(1, -1) + after;
          newCursorPos = start + selected.length - 2;
        } else {
          const formatted = `\`${selected || "code"}\``;
          nextContent = before + formatted + after;
          newCursorPos = start + formatted.length;
        }
      } else if (format === "math") {
        const formatted = `\n$$\n${selected || "\\sum_{i=1}^n x_i = \\frac{n(n+1)}{2}"}\n$$\n`;
        nextContent = before + formatted + after;
        newCursorPos = start + formatted.length;
      } else if (format === "inlineMath") {
        const formatted = `$${selected || "f(x)"}$`;
        nextContent = before + formatted + after;
        newCursorPos = start + formatted.length;
      } else if (format === "calloutTip") {
        const formatted = `\n> [!TIP]\n> ${selected || "Key concept or exam tip"}\n`;
        nextContent = before + formatted + after;
        newCursorPos = start + formatted.length;
      } else if (format === "calloutWarning") {
        const formatted = `\n> [!WARNING]\n> ${selected || "Warning: check deadline or syllabus"}\n`;
        nextContent = before + formatted + after;
        newCursorPos = start + formatted.length;
      } else if (format === "calloutBunk") {
        const formatted = `\n> [!BUNK]\n> ${selected || "Bunk plan / Trip itinerary notice"}\n`;
        nextContent = before + formatted + after;
        newCursorPos = start + formatted.length;
      } else if (format === "listBulleted") {
        if (selected.includes("\n")) {
          const prefixed = selected.split("\n").map((line) => (line ? `- ${line}` : line)).join("\n");
          nextContent = before + prefixed + after;
          newCursorPos = start + prefixed.length;
        } else {
          const formatted = `\n- ${selected || "List item"}`;
          nextContent = before + formatted + after;
          newCursorPos = start + formatted.length;
        }
      } else if (format === "listNumbered") {
        if (selected.includes("\n")) {
          const prefixed = selected.split("\n").map((line, i) => (line ? `${i + 1}. ${line}` : line)).join("\n");
          nextContent = before + prefixed + after;
          newCursorPos = start + prefixed.length;
        } else {
          const formatted = `\n1. ${selected || "List item"}`;
          nextContent = before + formatted + after;
          newCursorPos = start + formatted.length;
        }
      } else if (format === "taskList") {
        if (selected.includes("\n")) {
          const prefixed = selected.split("\n").map((line) => (line ? `- [ ] ${line}` : line)).join("\n");
          nextContent = before + prefixed + after;
          newCursorPos = start + prefixed.length;
        } else {
          const formatted = `\n- [ ] ${selected || "Task item"}`;
          nextContent = before + formatted + after;
          newCursorPos = start + formatted.length;
        }
      } else {
        const formatMap = {
          highlight: `==${selected || "highlighted text"}==`,
          codeblock: `\n\`\`\`javascript\n${selected || "// your code block here"}\n\`\`\`\n`,
          h1: `\n# ${selected || "Heading 1"}\n`,
          h2: `\n## ${selected || "Heading 2"}\n`,
          h3: `\n### ${selected || "Heading 3"}\n`,
          subtitle: `\n## ${selected || "Subtitle"}\n`,
          caption: `\n.[${selected || "Caption standard snippet text"}]\n`,
          quote: `\n> ${selected || "Quote"}\n`,
          divider: `\n\n---\n\n`,
          link: `[${selected || "link text"}](https://)`,
          table: `\n| Subject / Feature | Details | Status |\n| --- | --- | --- |\n| Unit 1 | Completed | Done |\n| Unit 2 | Notes pending | In Progress |\n`,
        };
        const formatted = formatMap[format] || selected;
        nextContent = before + formatted + after;
        newCursorPos = start + formatted.length;
      }

      setNoteContent(nextContent);
      contentInputRef.current = nextContent;

      requestAnimationFrame(() => {
        textarea.focus();
        textarea.setSelectionRange(newCursorPos, newCursorPos);
      });
    },
    [noteContent]
  );

  const handleHeadingChange = useCallback(
    (e) => {
      const val = e.target.value;
      setHeadingLevel(val);
      if (tiptapEditorRef.current) {
        if (val === "paragraph") {
          tiptapEditorRef.current.chain().focus().setParagraph().run();
        } else if (val === "h1") {
          tiptapEditorRef.current.chain().focus().toggleHeading({ level: 1 }).run();
        } else if (val === "h2") {
          tiptapEditorRef.current.chain().focus().toggleHeading({ level: 2 }).run();
        } else if (val === "h3") {
          tiptapEditorRef.current.chain().focus().toggleHeading({ level: 3 }).run();
        } else if (val === "h4") {
          tiptapEditorRef.current.chain().focus().toggleHeading({ level: 4 }).run();
        }
      } else {
        if (val === "h1") applyFormat("h1");
        else if (val === "h2") applyFormat("h2");
        else if (val === "h3") applyFormat("h3");
        else if (val === "h4") applyFormat("h4");
      }
    },
    [applyFormat]
  );

  // Apply font size to selected text or current line
  const handleFontSizeSelect = useCallback((e) => {
    const size = e.target.value;
    setSelectedFontSize(size);
    if (tiptapEditorRef.current) {
      applyToSelectionOrLine(tiptapEditorRef.current, (chain) => {
        if (size === "default") {
          return chain.unsetFontSize();
        }
        return chain.setFontSize(size);
      });
    }
  }, []);

  // Apply font family to selected text or current line
  const handleFontFamilySelect = useCallback((e) => {
    const familyKey = e.target.value;
    setSelectedFontFamily(familyKey);
    if (tiptapEditorRef.current) {
      applyToSelectionOrLine(tiptapEditorRef.current, (chain) => {
        if (familyKey === "default") {
          return chain.unsetFontFamily();
        }
        const cssFamily = FONT_MAP[familyKey] || familyKey;
        return chain.setFontFamily(cssFamily);
      });
    }
  }, []);

  // Apply text color to selected text or current line
  const handleTextColorSelect = useCallback((color) => {
    setColorAnchorEl(null);
    setActiveTextColor(color === "default" ? "" : color);
    if (tiptapEditorRef.current) {
      applyToSelectionOrLine(tiptapEditorRef.current, (chain) => {
        if (color === "default") {
          return chain.unsetColor();
        }
        return chain.setColor(color);
      });
    }
  }, []);

  // Synchronize toolbar formatting dropdowns live with editor cursor selection
  const handleSelectionUpdate = useCallback((editor) => {
    if (!editor) return;
    const attrs = editor.getAttributes("textStyle") || {};
    // Font size
    setSelectedFontSize(attrs.fontSize || "default");
    // Text color
    setActiveTextColor(attrs.color || "");
    // Font family
    if (attrs.fontFamily) {
      const fam = attrs.fontFamily.toLowerCase();
      if (fam.includes("georgia") || fam.includes("serif")) {
        setSelectedFontFamily("serif");
      } else if (fam.includes("consolas") || fam.includes("monospace")) {
        setSelectedFontFamily("monospace");
      } else if (fam.includes("opendyslexic") || fam.includes("comic")) {
        setSelectedFontFamily("dyslexic");
      } else if (fam.includes("system-ui") || fam.includes("sans")) {
        setSelectedFontFamily("sans");
      } else {
        setSelectedFontFamily("default");
      }
    } else {
      setSelectedFontFamily("default");
    }

    // Heading level
    if (editor.isActive("heading", { level: 1 })) setHeadingLevel("h1");
    else if (editor.isActive("heading", { level: 2 })) setHeadingLevel("h2");
    else if (editor.isActive("heading", { level: 3 })) setHeadingLevel("h3");
    else if (editor.isActive("heading", { level: 4 })) setHeadingLevel("h4");
    else setHeadingLevel("paragraph");

    // Contextual Trip Sync Detection on Highlighted Content
    if (selectedTripId) {
      const { from, to, empty } = editor.state.selection;
      if (!empty && to > from) {
        const text = editor.state.doc.textBetween(from, to, " ").trim();
        if (text.length > 1) {
          let detectedType = "checklist";
          const isExpense =
            /(?:[$₹€£]|rs\.?|inr|usd)\s*([0-9]+(?:[.,][0-9]{1,2})?)|([0-9]+(?:[.,][0-9]{1,2})?)\s*(?:[$₹€£]|rs\.?|inr|usd|bucks)/i.test(text) ||
            /(?:cost|price|fee|spent|paid|bill|budget|ticket|fare|rate|amount)/i.test(text);
          const isTimeline =
            /\b(?:[0-1]?[0-9]|2[0-3])(?::[0-5][0-9])?\s*(?:am|pm)\b|\bday\s*\d+\b|\b(?:arrive|depart|flight|train|bus|hotel|check-in|checkout|visit|reach|tour|museum|beach|dinner|lunch|breakfast|stay|destination)\b/i.test(text);

          if (isExpense) detectedType = "expense";
          else if (isTimeline) detectedType = "timeline";

          let amount = "";
          const amtMatch = text.match(/(?:[$₹€£]|rs\.?|inr|usd)?\s*([0-9]+(?:[.,][0-9]{1,2})?)\s*(?:[$₹€£]|rs\.?|inr|usd|bucks)?/i);
          if (amtMatch && (amtMatch[1] || amtMatch[2])) {
            amount = amtMatch[1] || amtMatch[2];
          }

          setSelectionTripAction({
            text,
            type: detectedType,
            amount,
          });
          return;
        }
      }
    }
    setSelectionTripAction(null);
  }, [selectedTripId]);

  // Actions to format & add note content to linked trip
  const handleAddToTripChecklist = useCallback(async (rawText) => {
    if (!selectedTripId || !rawText) return;
    try {
      const cleanText = rawText.replace(/^([-*•]|\d+\.|-\s*\[[ xX]\])\s*/, "").trim();
      await addDoc(collection(db, "trips", selectedTripId, "checklist"), {
        text: cleanText,
        completed: false,
        createdBy: user?.uid || "user",
        createdAt: serverTimestamp(),
      });
      setSelectionTripAction(null);
      setToastState({
        open: true,
        message: `Added "${cleanText.slice(0, 30)}${cleanText.length > 30 ? "..." : ""}" to ${selectedTripTitle || "Trip"}'s Checklist!`,
        severity: "success",
      });
    } catch (err) {
      console.error("Failed to add checklist item to trip:", err);
      setToastState({ open: true, message: "Could not add to checklist.", severity: "error" });
    }
  }, [selectedTripId, selectedTripTitle, user]);

  const handleAddToTripTimeline = useCallback(async (rawText) => {
    if (!selectedTripId || !rawText) return;
    try {
      const cleanText = rawText.replace(/^([-*•]|\d+\.|-\s*\[[ xX]\])\s*/, "").trim();
      await addDoc(collection(db, "trips", selectedTripId, "timeline"), {
        title: cleanText,
        time: new Date().toISOString(),
        note: `From Note: ${noteTitle || "Untitled Note"}`,
        completed: false,
        createdBy: user?.uid || "user",
        createdAt: serverTimestamp(),
      });
      setSelectionTripAction(null);
      setToastState({
        open: true,
        message: `Added "${cleanText.slice(0, 30)}${cleanText.length > 30 ? "..." : ""}" to ${selectedTripTitle || "Trip"}'s Timeline!`,
        severity: "success",
      });
    } catch (err) {
      console.error("Failed to add timeline item to trip:", err);
      setToastState({ open: true, message: "Could not add to timeline.", severity: "error" });
    }
  }, [selectedTripId, selectedTripTitle, user, noteTitle]);

  const handleAddToTripBudget = useCallback(async (rawText, customAmount) => {
    if (!selectedTripId || !rawText) return;
    try {
      let amountNum = parseFloat(customAmount);
      if (isNaN(amountNum) || amountNum <= 0) {
        const match = rawText.match(/([0-9]+(?:[.,][0-9]{1,2})?)/);
        amountNum = match ? parseFloat(match[1]) : 0;
      }
      const cleanName = rawText.replace(/[$₹€£]|rs\.?|inr|usd|[0-9]+(?:[.,][0-9]{1,2})?/gi, "").trim() || "Note Expense";
      const budgetRef = doc(db, "budgets", selectedTripId);
      const budgetSnap = await getDoc(budgetRef);
      const existingExpenses = budgetSnap.exists() && Array.isArray(budgetSnap.data().expenses)
        ? budgetSnap.data().expenses
        : [];
      const newExpense = {
        id: `exp_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        name: cleanName,
        amount: amountNum,
        category: "Notes",
        date: new Date().toISOString().split("T")[0],
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        paidBy: user?.uid || "user",
        sourceNoteId: currentNoteId,
        sourceNoteTitle: noteTitle,
      };
      await setDoc(budgetRef, {
        expenses: [...existingExpenses, newExpense],
        updatedAt: serverTimestamp(),
        tripId: selectedTripId,
      }, { merge: true });
      setSelectionTripAction(null);
      setToastState({
        open: true,
        message: `Added expense "₹${amountNum} - ${cleanName}" to ${selectedTripTitle || "Trip"} Budget!`,
        severity: "success",
      });
    } catch (err) {
      console.error("Failed to add expense to trip budget:", err);
      setToastState({ open: true, message: "Could not add to budget.", severity: "error" });
    }
  }, [selectedTripId, selectedTripTitle, user, currentNoteId, noteTitle]);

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
    let cleaned = rawText.replace(/<think>[\s\S]*?<\/think>/gi, "");
    cleaned = cleaned.replace(/<think>[\s\S]*/gi, "");
    return cleaned.trim();
  };

  // Generate / Enhance Note using Groq API
  const handleExecuteAiPrompt = async (customPrompt) => {
    const promptToRun = (typeof customPrompt === "string" ? customPrompt : aiPrompt).trim();
    if (!promptToRun) return;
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
      const { sanitizedText, imageMap } = extractAndSanitizeImages(noteContent);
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
      const generatedRaw = resultData?.choices?.[0]?.message?.content || "";
      const cleanedGenerated = stripReasoningProcess(generatedRaw);
      const parsedAi = parseAiResponse(cleanedGenerated);

      // Apply targeted update or extract answer
      const updateResult = applyTargetedAiUpdate(sanitizedText, parsedAi);

      if (updateResult.isDirect && updateResult.success) {
        // Restore base64 images into the updated note content
        const restoredNote = restoreImages(updateResult.updatedContent, imageMap, true);
        const prevContent = noteContent;
        setNoteContent(restoredNote);
        contentInputRef.current = restoredNote;
        if (tiptapEditorRef.current) {
          tiptapEditorRef.current.commands.setContent(restoredNote);
        }

        const assistantMsg = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: updateResult.message,
          type: "direct_update",
          previousContent: prevContent,
          timestamp: new Date(),
        };
        setAiChatMessages((prev) => [...prev, assistantMsg]);
      } else {
        // Question answer, summary, or suggestion: stays in chat with "+ Insert into note"
        const displayAnswer = restoreImages(updateResult.message || parsedAi.message || cleanedGenerated, imageMap);
        const assistantMsg = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: displayAnswer,
          type: "chat",
          inserted: false,
          timestamp: new Date(),
        };
        setAiChatMessages((prev) => [...prev, assistantMsg]);
      }
    } catch (err) {
      console.error("AI Generation operation exception:", err);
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
      const errorMsg = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: errorText,
        type: "error",
        timestamp: new Date(),
      };
      setAiChatMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsGenerating(false);
      setTimeout(() => {
        chatMessagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  };

  const handleInsertAiMessage = (msgId) => {
    const msg = aiChatMessages.find((m) => m.id === msgId);
    if (!msg) return;
    const nextContent = noteContent ? `${noteContent}\n\n${msg.content}` : msg.content;
    setNoteContent(nextContent);
    contentInputRef.current = nextContent;
    if (tiptapEditorRef.current) {
      tiptapEditorRef.current.commands.setContent(nextContent);
    }
    setAiChatMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, inserted: true } : m))
    );
  };

  const handleUndoAiUpdate = (prevContent) => {
    if (prevContent === undefined || prevContent === null) return;
    setNoteContent(prevContent);
    contentInputRef.current = prevContent;
    if (tiptapEditorRef.current) {
      tiptapEditorRef.current.commands.setContent(prevContent);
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
            bgcolor: 'transparent',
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
            p: { xs: 2.5, sm: 3, md: 3, lg: 3.5 },
            px: { xs: 2, sm: 3, md: 3, lg: 3.5 },
            backgroundColor: "transparent",
            color: theme.palette.text.primary,
            minHeight: "100vh",
            maxWidth: isDesktop ? '100%' : 700,
            mx: "auto",
            pb: { xs: 12, md: 6 },
            pt: { xs: 12, md: 3 },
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
                gap: { md: 3.5, lg: 2.5 },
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
                component={motion.div}
                key={currentNoteId || "new"}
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
                {/* ── Top Header Controls Bar ── */}
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    p: 1.5,
                    borderRadius: 8,
                    backgroundColor: mode === 'dark' ? "#0c0c0c" : "#f8f9fa",
                    backdropFilter: "blur(16px)",
                    border: `1px solid ${
                      mode === 'dark' ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)"
                    }`,
                    boxShadow: "none",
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
                          borderRadius: 6,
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
                        borderRadius: 6,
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
                    </Box>

                    {/* AI Writing Assistant Button (Dev Beta) */}
                    {isDevBeta && (
                      <Tooltip title="AI Note Assistant">
                        <IconButton
                          size="small"
                          onClick={() => setAiDrawerOpen(true)}
                          sx={{
                            borderRadius: 6,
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
                          borderRadius: 6,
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
                          borderRadius: 6,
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
      borderRadius: 6,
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
    <CloseFullscreenRoundedIcon fontSize="small" />
  </IconButton>
</Tooltip>

                    {/* Manual Save Button */}
                    <Button
                      variant="contained"
                      onClick={handleSaveNote}
                      disabled={saving}
                      size="small"
                      sx={{
                        borderRadius: 6,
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
                    p: { md: 3.5, lg: 2.5 },
                    background: 'transparent',
                    boxShadow: 'none',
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

                  {/* Hidden File Input for Image Upload */}
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*"
                    style={{ display: "none" }}
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        uploadAndInsertImage(e.target.files[0]);
                        e.target.value = "";
                      }
                    }}
                  />

                  {/* Image Uploading Progress Pill */}
                  {isUploadingImage && (
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.2,
                        py: 0.6,
                        px: 1.8,
                        borderRadius: 4,
                        bgcolor: "primary.main",
                        color: "#fff",
                        width: "fit-content",
                        boxShadow: "none",
                      }}
                    >
                      <CircularProgress size={14} color="inherit" />
                      <Typography variant="caption" fontWeight={700}>
                        Uploading image to BunkMate notes...
                      </Typography>
                    </Box>
                  )}

                  {/* Attached Labels & BunkMate Trip Row */}
                  <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "center" }}>
                    {/* Linked Trip Chip */}
                    {selectedTripTitle ? (
                      <>
                        <Chip
                          icon={<FolderIcon sx={{ fontSize: "14px !important", color: "#f59e0b" }} />}
                          label={`📁 ${noteFolder || "Notes"}`}
                          onClick={(e) => setFolderMenuAnchorEl(e.currentTarget)}
                          size="small"
                          clickable
                          variant="outlined"
                          sx={{
                            height: 28,
                            px: 1,
                            borderRadius: 6,
                            fontWeight: 700,
                            fontSize: "0.78rem",
                            borderColor: isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.12)",
                            bgcolor: isDark ? "rgba(245, 158, 11, 0.08)" : "rgba(245, 158, 11, 0.04)",
                          }}
                        />
                        <Menu
                          anchorEl={folderMenuAnchorEl}
                          open={Boolean(folderMenuAnchorEl)}
                          onClose={() => setFolderMenuAnchorEl(null)}
                          PaperProps={{
                            sx: {
                              borderRadius: 3,
                              bgcolor: isDark ? "#1e293b" : "#ffffff",
                              border: isDark ? "1px solid rgba(255,255,255,0.1)" : "1px solid rgba(0,0,0,0.08)",
                              boxShadow: "0 10px 25px rgba(0,0,0,0.2)",
                            },
                          }}
                        >
                          {availableFoldersForTrip.map((fName) => (
                            <MenuItem
                              key={fName}
                              selected={noteFolder === fName}
                              onClick={() => {
                                setNoteFolder(fName);
                                setFolderMenuAnchorEl(null);
                              }}
                              sx={{ fontSize: "0.82rem", fontWeight: 600, gap: 1 }}
                            >
                              <FolderIcon sx={{ fontSize: 16, color: fName === "Notes" ? "#3b82f6" : "#f59e0b" }} />
                              {fName}
                            </MenuItem>
                          ))}
                        </Menu>
                      </>
                    ) : (
                      <Chip
                        icon={<FlightTakeoffIcon sx={{ fontSize: "14px !important" }} />}
                        label="+ Link to Trip"
                        size="small"
                        onClick={() => setTripSelectOpen(true)}
                        clickable
                        sx={{
                          height: 28,
                          borderRadius: 3.5,
                          fontWeight: 600,
                          fontSize: "0.76rem",
                          bgcolor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)",
                          "&:hover": {
                            bgcolor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)",
                          },
                        }}
                      />
                    )}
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
                      position: "sticky",
                      top: 8,
                      zIndex: 35,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "flex-start",
                      flexWrap: "nowrap",
                      overflowX: "auto",
                      gap: 0.85,
                      py: 0.9,
                      px: 0.9,
                      borderRadius: 6,
                      background: isDark
                        ? "rgb(26, 26, 26)"
                        : "rgb(255, 255, 255)",
                      border: isDark
                        ? "0px solid rgba(255, 255, 255, 0.1)"
                        : "0px solid rgba(0, 0, 0, 0.08)",
                      boxShadow: isDark
                        ? "inset 0 1px 1px rgba(255, 255, 255, 0.08)"
                        : "inset 0 1px 1px rgba(255, 255, 255, 0.8)",
                      scrollbarWidth: "none",
                      "&::-webkit-scrollbar": { display: "none" },
                    }}
                  >
                    {/* Headings Dropdown */}
                    <FormControl size="small" variant="standard" sx={{ minWidth: 120, flexShrink: 0 }}>
                      <Select
                        value={headingLevel}
                        onChange={handleHeadingChange}
                        disableUnderline
                        sx={{
                          height: 32,
                          px: 1.2,
                          borderRadius: 6,
                          bgcolor: isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)",
                          color: "text.primary",
                          fontSize: "0.8rem",
                          fontWeight: 700,
                          "& .MuiSelect-select": { py: 0.4, pr: "24px !important" },
                          "& .MuiSelect-icon": { right: 4, color: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.6)" },
                        }}
                      >
                        <MenuItem value="paragraph">Paragraph</MenuItem>
                        <MenuItem value="h1">Heading 1</MenuItem>
                        <MenuItem value="h2">Heading 2</MenuItem>
                        <MenuItem value="h3">Heading 3</MenuItem>
                        <MenuItem value="h4">Heading 4</MenuItem>
                      </Select>
                    </FormControl>

                    {/* Font Family Dropdown for Selected Text / Line */}
                    <FormControl size="small" variant="standard" sx={{ minWidth: 115, flexShrink: 0 }}>
                      <Select
                        value={selectedFontFamily}
                        onChange={handleFontFamilySelect}
                        disableUnderline
                        IconComponent={FontDownloadIcon}
                        sx={{
                          height: 32,
                          px: 1,
                          borderRadius: 6,
                          bgcolor: isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)",
                          color: "text.primary",
                          fontSize: "0.8rem",
                          fontWeight: 700,
                          "& .MuiSelect-select": { py: 0.4, pr: "22px !important" },
                          "& .MuiSelect-icon": { fontSize: "1rem", right: 4, borderRadius: 6, p: 0, color: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.6)" },
                        }}
                      >
                        <MenuItem value="default">Default Font</MenuItem>
                        <MenuItem value="sans" style={{ fontFamily: FONT_MAP.sans }}>Sans-Serif</MenuItem>
                        <MenuItem value="serif" style={{ fontFamily: FONT_MAP.serif }}>Serif</MenuItem>
                        <MenuItem value="dyslexic" style={{ fontFamily: FONT_MAP.dyslexic }}>OpenDyslexic</MenuItem>
                        <MenuItem value="monospace" style={{ fontFamily: FONT_MAP.monospace }}>Monospace</MenuItem>
                      </Select>
                    </FormControl>

                    {/* Font Size Dropdown for Selected Text / Line */}
                    <FormControl size="small" variant="standard" sx={{ minWidth: 95, flexShrink: 0 }}>
                      <Select
                        value={selectedFontSize}
                        onChange={handleFontSizeSelect}
                        disableUnderline
                        sx={{
                          height: 32,
                          px: 1,
                          borderRadius: 6,
                          bgcolor: isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)",
                          color: "text.primary",
                          fontSize: "0.8rem",
                          fontWeight: 700,
                          "& .MuiSelect-select": { py: 0.4, pr: "22px !important" },
                          "& .MuiSelect-icon": { right: 4, color: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.6)" },
                        }}
                      >
                        <MenuItem value="default">Default Size</MenuItem>
                        <MenuItem value="12px">12px</MenuItem>
                        <MenuItem value="14px">14px</MenuItem>
                        <MenuItem value="16px">16px</MenuItem>
                        <MenuItem value="18px">18px</MenuItem>
                        <MenuItem value="20px">20px</MenuItem>
                        <MenuItem value="24px">24px</MenuItem>
                        <MenuItem value="28px">28px</MenuItem>
                        <MenuItem value="32px">32px</MenuItem>
                      </Select>
                    </FormControl>

                    {/* Text Color Picker for Selected Text / Line */}
                    <Tooltip title="Text Color (Selected text / lines)">
                      <IconButton
                        size="small"
                        onClick={(e) => setColorAnchorEl(e.currentTarget)}
                        sx={{
                          p: 0.8,
                          borderRadius: 6,
                          position: "relative",
                        }}
                      >
                        <FormatColorTextIcon
                          fontSize="small"
                          sx={{
                            color: activeTextColor || (isDark ? "#ffffff" : "#1d1d1d"),
                          }}
                        />
                        <Box
                          sx={{
                            position: "absolute",
                            bottom: 3,
                            left: 6,
                            right: 6,
                            height: 3,
                            borderRadius: 2,
                          }}
                        />
                      </IconButton>
                    </Tooltip>

                    <Box
                      sx={{
                        width: 1.1,
                        height: 20,
                        bgcolor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)",
                        mx: 0.5,
                        flexShrink: 0,
                      }}
                    />

                    {/* Text Styles */}
                    <Tooltip title="Bold (Ctrl+B)">
                      <IconButton size="small" onClick={() => applyFormat("bold")} sx={{ p: 0.8, borderRadius: 6 }}>
                        <FormatBoldIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Italic (Ctrl+I)">
                      <IconButton size="small" onClick={() => applyFormat("italic")} sx={{ p: 0.8, borderRadius: 6 }}>
                        <FormatItalicIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Strikethrough (~~)">
                      <IconButton size="small" onClick={() => applyFormat("strikethrough")} sx={{ p: 0.8, borderRadius: 6 }}>
                        <FormatStrikethroughIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Underline / Highlight">
                      <IconButton size="small" onClick={() => applyFormat("highlight")} sx={{ p: 0.8, borderRadius: 6 }}>
                        <FormatUnderlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Inline Code">
                      <IconButton size="small" onClick={() => applyFormat("code")} sx={{ p: 0.8, borderRadius: 6 }}>
                        <CodeIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Box
                      sx={{
                        width: 1.1,
                        height: 20,
                        bgcolor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)",
                        mx: 0.5,
                        flexShrink: 0,
                      }}
                    />

                    {/* Lists */}
                    <Tooltip title="Bullet List (- )">
                      <IconButton size="small" onClick={() => applyFormat("listBulleted")} sx={{ p: 0.8, borderRadius: 6 }}>
                        <FormatListBulletedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Numbered List (1. )">
                      <IconButton size="small" onClick={() => applyFormat("listNumbered")} sx={{ p: 0.8, borderRadius: 6 }}>
                        <FormatListNumberedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Checklist / Task List (- [ ])">
                      <IconButton size="small" onClick={() => applyFormat("taskList")} sx={{ p: 0.8, borderRadius: 6 }}>
                        <CheckBoxOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>

                    <Box
                      sx={{
                        width: 1.1,
                        height: 20,
                        bgcolor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)",
                        mx: 0.5,
                        flexShrink: 0,
                      }}
                    />

                    {/* Inserts */}
                    <Tooltip title="Quote (> )">
                      <IconButton size="small" onClick={() => applyFormat("quote")} sx={{ p: 0.8, borderRadius: 6 }}>
                        <FormatQuoteIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Code Block (```)">
                      <IconButton size="small" onClick={() => applyFormat("codeblock")} sx={{ p: 0.8, borderRadius: 6 }}>
                        <CodeIcon fontSize="small" sx={{ transform: "scale(1.2)" }} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Divider Line (---)">
                      <IconButton size="small" onClick={() => applyFormat("divider")} sx={{ p: 0.8, borderRadius: 6 }}>
                        <HorizontalRuleIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Insert Link [text](url)">
                      <IconButton size="small" onClick={() => applyFormat("link")} sx={{ p: 0.8, borderRadius: 6 }}>
                        <LinkIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Table Options">
                      <IconButton
                        size="small"
                        onClick={(e) => setTableMenuAnchorEl(e.currentTarget)}
                        sx={{
                          p: 0.8,
                          borderRadius: 6,
                          backgroundColor: Boolean(tableMenuAnchorEl)
                            ? isDark
                              ? "rgba(255, 255, 255, 0.12)"
                              : "rgba(0, 0, 0, 0.08)"
                            : "transparent",
                        }}
                      >
                        <TableChartOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Math / LaTeX Formula ($$)">
                      <IconButton size="small" onClick={() => applyFormat("math")} sx={{ p: 0.8, borderRadius: 6 }}>
                        <FunctionsIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Concept / Exam Alert (> [!TIP])">
                      <IconButton size="small" onClick={() => applyFormat("calloutTip")} sx={{ p: 0.8, borderRadius: 6 }}>
                        <LightbulbOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Upload / Attach Image (Stored in note as base64)">
                      <IconButton size="small" onClick={() => fileInputRef.current?.click()} sx={{ p: 0.8, borderRadius: 6 }}>
                        <ImageOutlinedIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>

                  {/* Font Color Picker Palette Popover */}
                  <Popover
                    open={Boolean(colorAnchorEl)}
                    anchorEl={colorAnchorEl}
                    onClose={() => setColorAnchorEl(null)}
                    anchorOrigin={{
                      vertical: "bottom",
                      horizontal: "left",
                    }}
                    transformOrigin={{
                      vertical: "top",
                      horizontal: "left",
                    }}
                    PaperProps={{
                      sx: {
                        p: 1.5,
                        borderRadius: 6,
                        bgcolor: isDark ? "rgba(19, 19, 19, 0.45)" : "rgba(255, 255, 255, 0.49)",
                        backdropFilter: "blur(20px)",
                        boxShadow: isDark
                          ? "0 10px 30px rgba(0,0,0,0.6)"
                          : "0 10px 30px rgba(0,0,0,0.12)",
                        border: `1px solid ${isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"}`,
                        maxWidth: 240,
                      },
                    }}
                  >
                    <Box sx={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 1 }}>
                      {TEXT_COLORS.map((col) => {
                        const isSelected = (activeTextColor || "default") === col.value;
                        const isDefault = col.value === "default";

                        return (
                          <Tooltip key={col.value} title={col.label}>
                            <Box
                              onClick={() => handleTextColorSelect(col.value)}
                              sx={{
                                width: 32,
                                height: 32,
                                borderRadius: "50%",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                bgcolor: isDefault
                                  ? isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"
                                  : col.value,
                                border: isSelected
                                  ? `2px solid ${isDark ? "#ffffff" : "#000000"}`
                                  : `1px solid ${isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.15)"}`,
                                boxShadow: "none",
                                transition: "transform 0.15s ease",
                                "&:hover": {
                                  transform: "scale(1.15)",
                                },
                              }}
                            >
                              {isDefault ? (
                                <Typography sx={{ fontSize: 10, fontWeight: 800, color: "text.primary" }}>
                                  Auto
                                </Typography>
                              ) : null}
                            </Box>
                          </Tooltip>
                        );
                      })}
                    </Box>
                  </Popover>

                  {/* Table Actions Menu (Insert, Add Row/Col, Delete) */}
                  <Menu
                    anchorEl={tableMenuAnchorEl}
                    open={Boolean(tableMenuAnchorEl)}
                    onClose={() => setTableMenuAnchorEl(null)}
                    anchorOrigin={{
                      vertical: "bottom",
                      horizontal: "left",
                    }}
                    transformOrigin={{
                      vertical: "top",
                      horizontal: "left",
                    }}
                    slotProps={{
                      paper: {
                        sx: {
                          mt: 1,
                          p: 0.6,
                          minWidth: 200,
                          borderRadius: 4.5,
                          bgcolor: isDark ? "rgba(18, 18, 18, 0.94)" : "rgba(255, 255, 255, 0.96)",
                          backdropFilter: "blur(24px) saturate(180%)",
                          WebkitBackdropFilter: "blur(24px) saturate(180%)",
                          border: `1px solid ${isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.1)"}`,
                          boxShadow: isDark
                            ? "0 12px 32px rgba(0, 0, 0, 0.7), inset 0 1px 1px rgba(255, 255, 255, 0.1)"
                            : "0 12px 32px rgba(0, 0, 0, 0.12), inset 0 1px 1px rgba(255, 255, 255, 0.8)",
                          color: isDark ? "#ffffff" : "#000000",
                        },
                      },
                    }}
                  >
                    <MenuItem
                      onClick={() => {
                        setTableMenuAnchorEl(null);
                        if (tiptapEditorRef.current) {
                          tiptapEditorRef.current.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
                        } else {
                          applyFormat("table");
                        }
                      }}
                      sx={{
                        borderRadius: 3,
                        py: 0.8,
                        px: 1.2,
                        gap: 1.2,
                        fontSize: "0.82rem",
                        fontWeight: 650,
                        "&:hover": {
                          bgcolor: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.05)",
                        },
                      }}
                    >
                      <TableChartOutlinedIcon sx={{ fontSize: 18 }} />
                      Insert New Table (3×3)
                    </MenuItem>

                    <Box
                      sx={{
                        my: 0.5,
                        height: "1px",
                        bgcolor: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)",
                      }}
                    />

                    <MenuItem
                      onClick={() => {
                        setTableMenuAnchorEl(null);
                        tiptapEditorRef.current?.chain().focus().addRowBefore().run();
                      }}
                      sx={{
                        borderRadius: 3,
                        py: 0.7,
                        px: 1.2,
                        gap: 1.2,
                        fontSize: "0.82rem",
                        fontWeight: 600,
                        "&:hover": {
                          bgcolor: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.05)",
                        },
                      }}
                    >
                      <TableRowsOutlinedIcon sx={{ fontSize: 18 }} />
                      Add Row Above
                    </MenuItem>

                    <MenuItem
                      onClick={() => {
                        setTableMenuAnchorEl(null);
                        tiptapEditorRef.current?.chain().focus().addRowAfter().run();
                      }}
                      sx={{
                        borderRadius: 3,
                        py: 0.7,
                        px: 1.2,
                        gap: 1.2,
                        fontSize: "0.82rem",
                        fontWeight: 600,
                        "&:hover": {
                          bgcolor: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.05)",
                        },
                      }}
                    >
                      <TableRowsOutlinedIcon sx={{ fontSize: 18 }} />
                      Add Row Below
                    </MenuItem>

                    <MenuItem
                      onClick={() => {
                        setTableMenuAnchorEl(null);
                        tiptapEditorRef.current?.chain().focus().addColumnBefore().run();
                      }}
                      sx={{
                        borderRadius: 3,
                        py: 0.7,
                        px: 1.2,
                        gap: 1.2,
                        fontSize: "0.82rem",
                        fontWeight: 600,
                        "&:hover": {
                          bgcolor: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.05)",
                        },
                      }}
                    >
                      <ViewColumnOutlinedIcon sx={{ fontSize: 18 }} />
                      Add Column Left
                    </MenuItem>

                    <MenuItem
                      onClick={() => {
                        setTableMenuAnchorEl(null);
                        tiptapEditorRef.current?.chain().focus().addColumnAfter().run();
                      }}
                      sx={{
                        borderRadius: 3,
                        py: 0.7,
                        px: 1.2,
                        gap: 1.2,
                        fontSize: "0.82rem",
                        fontWeight: 600,
                        "&:hover": {
                          bgcolor: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.05)",
                        },
                      }}
                    >
                      <ViewColumnOutlinedIcon sx={{ fontSize: 18 }} />
                      Add Column Right
                    </MenuItem>

                    <Box
                      sx={{
                        my: 0.5,
                        height: "1px",
                        bgcolor: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)",
                      }}
                    />

                    <MenuItem
                      onClick={() => {
                        setTableMenuAnchorEl(null);
                        tiptapEditorRef.current?.chain().focus().deleteRow().run();
                      }}
                      sx={{
                        borderRadius: 3,
                        py: 0.7,
                        px: 1.2,
                        gap: 1.2,
                        fontSize: "0.82rem",
                        fontWeight: 600,
                        "&:hover": {
                          bgcolor: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.05)",
                        },
                      }}
                    >
                      <DeleteOutlineIcon sx={{ fontSize: 18 }} />
                      Delete Current Row
                    </MenuItem>

                    <MenuItem
                      onClick={() => {
                        setTableMenuAnchorEl(null);
                        tiptapEditorRef.current?.chain().focus().deleteColumn().run();
                      }}
                      sx={{
                        borderRadius: 3,
                        py: 0.7,
                        px: 1.2,
                        gap: 1.2,
                        fontSize: "0.82rem",
                        fontWeight: 600,
                        "&:hover": {
                          bgcolor: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.05)",
                        },
                      }}
                    >
                      <DeleteOutlineIcon sx={{ fontSize: 18 }} />
                      Delete Current Column
                    </MenuItem>

                    <MenuItem
                      onClick={() => {
                        setTableMenuAnchorEl(null);
                        tiptapEditorRef.current?.chain().focus().deleteTable().run();
                      }}
                      sx={{
                        borderRadius: 3,
                        py: 0.7,
                        px: 1.2,
                        gap: 1.2,
                        fontSize: "0.82rem",
                        fontWeight: 600,
                        color: "#ef4444",
                        "&:hover": {
                          bgcolor: isDark ? "rgba(239, 68, 68, 0.12)" : "rgba(239, 68, 68, 0.08)",
                        },
                      }}
                    >
                      <DeleteOutlineIcon sx={{ fontSize: 18 }} />
                      Delete Table
                    </MenuItem>
                  </Menu>

                  {/* ── Editor Canvas: Unified Hybrid WYSIWYG Editor ── */}
                  <Box sx={{ flex: 1, display: "flex", flexDirection: "column", minHeight: "55vh" }}>
                    <BunkTipTapEditor
                      initialContent={noteContent}
                      onChange={(newMd) => {
                        setNoteContent(newMd);
                        contentInputRef.current = newMd;
                      }}
                      onSelectionUpdate={handleSelectionUpdate}
                      isDark={isDark}
                      editorRef={tiptapEditorRef}
                      selectionTripAction={selectionTripAction}
                      onQuickAddTrip={(action) =>
                        setQuickAddModal({
                          open: true,
                          type: action.type,
                          text: action.text,
                          amount: action.amount || "",
                        })
                      }
                      minHeight="55vh"
                    />
                  </Box>
                </Box>
              </Box>

              {/* Right Column: Dedicated Persistent Table of Contents & Sticky Trip Card */}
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
                {aiDrawerOpen && !tripSectionExpanded ? (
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
                      backgroundColor: isDark ? "#0c0c0c" : "#f8f9fa",
                      border: `1px solid ${isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"}`,
                      transition: "all 0.16s ease",
                      "&:hover": {
                        backgroundColor: isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.04)",
                      },
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
                      <FlightTakeoffIcon sx={{ fontSize: 16, color: isDark ? "#ffffff" : "#000000" }} />
                      <Typography variant="body2" sx={{ fontWeight: 700, fontSize: "0.78rem" }} noWrap>
                        {selectedTripId
                          ? ((selectedTripObj ? getResolvedTripTitle(selectedTripObj) : null) || (selectedTripTitle && selectedTripTitle !== "Trip" ? selectedTripTitle : "Linked Trip"))
                          : "Link to a Trip"}
                      </Typography>
                    </Box>
                    <IconButton size="small" sx={{ p: 0.2, color: isDark ? "#fff" : "#000" }}>
                      <ExpandMoreIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                  </Box>
                ) : (
                  <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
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
                          backgroundColor: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                          border: `1px solid ${isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"}`,
                        }}
                      >
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
                          <FlightTakeoffIcon sx={{ fontSize: 15, color: isDark ? "#ffffff" : "#000000" }} />
                          <Typography variant="caption" sx={{ fontWeight: 700, fontSize: "0.75rem" }}>
                            Collapse Trip
                          </Typography>
                        </Box>
                        <ExpandLessIcon sx={{ fontSize: 17 }} />
                      </Box>
                    )}
                    {selectedTripId ? (
                      <Box
                        sx={{
                          p: 2,
                          borderRadius: 6,
                          backgroundColor: isDark ? "#0c0c0c" : "#f8f9fa",
                          backdropFilter: "blur(20px)",
                          border: isDark ? "1px solid rgba(255, 255, 255, 0.08)" : "1px solid rgba(0, 0, 0, 0.06)",
                          boxShadow: 'none',
                        }}
                      >
                        {(() => {
                          const displayTripTitle = (selectedTripObj ? getResolvedTripTitle(selectedTripObj) : null) || (selectedTripTitle && selectedTripTitle !== "Trip" ? selectedTripTitle : "Linked Trip");
                          const tripIconUrl = selectedTripObj?.iconDataUri || selectedTripObj?.iconURL || selectedTripObj?.photoURL || selectedTripObj?.coverImage || "";
                          const tripSubtitle = selectedTripObj?.from && selectedTripObj?.to
                            ? `${selectedTripObj.from} → ${selectedTripObj.to}`
                            : (selectedTripObj?.destination || (selectedTripObj?.startDate ? `Starts: ${selectedTripObj.startDate}` : "Trip Connected & Synced"));

                          return (
                            <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", mb: 1 }}>
                              <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, minWidth: 0 }}>
                                <Avatar
                                  src={tripIconUrl}
                                  alt={displayTripTitle}
                                  sx={{
                                    width: 36,
                                    height: 36,
                                    borderRadius: 2.5,
                                    bgcolor: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)",
                                    color: isDark ? "#ffffff" : "#000000",
                                    border: `0px solid ${isDark ? "rgba(255, 255, 255, 0.15)" : "rgba(0, 0, 0, 0.12)"}`,
                                    flexShrink: 0,
                                    fontWeight: 700,
                                  }}
                                >
                                  <FlightTakeoffIcon sx={{ fontSize: 18 }} />
                                </Avatar>
                                <Box sx={{ minWidth: 0 }}>
                                  <Typography variant="subtitle2" fontWeight={800} noWrap sx={{ fontSize: "0.88rem", letterSpacing: "-0.01em" }}>
                                    {displayTripTitle}
                                  </Typography>
                                  <Typography variant="caption" sx={{ fontSize: "0.68rem", opacity: 0.7, display: "block" }} noWrap>
                                    {tripSubtitle}
                                  </Typography>
                                </Box>
                              </Box>
                              <Tooltip title="Change or Unlink Trip">
                                <IconButton size="small" onClick={() => setTripSelectOpen(true)} sx={{ p: 0.5 }}>
                                  <CloseIcon sx={{ fontSize: 14 }} />
                                </IconButton>
                              </Tooltip>
                            </Box>
                          );
                        })()}

                    {/* ── 📥 Insert into Note Actions ── */}
<Box
  sx={{
    pt: 1.4,
    borderTop: isDark
      ? "0px solid rgba(255,255,255,0.06)"
      : "0px solid rgba(0,0,0,0.05)",
  }}
>

  {/* 2x2 Grid for Checklist, Timeline, Budget & Places */}
  <Box
    sx={{
      display: "grid",
      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
      gap: 0.85,
      mb: 1,
    }}
  >
    {[
      {
        label: "Checklist",
        count: tripChecklist.length,
        icon: <ChecklistRtlRoundedIcon sx={{ fontSize: 16 }} />,
        onClick: () =>
          insertFormattedContentIntoNote(
            formatTripChecklistToMarkdown(tripChecklist, selectedTripTitle),
            "Checklist"
          ),
      },
      {
        label: "Timeline",
        count: tripTimeline.length,
        icon: <TimelineRoundedIcon sx={{ fontSize: 16 }} />,
        onClick: () =>
          insertFormattedContentIntoNote(
            formatTripTimelineToMarkdown(tripTimeline, selectedTripTitle),
            "Timeline"
          ),
      },
      {
        label: "Budget",
        count: `${tripBudget?.expenses?.length || 0}`,
        icon: <AccountBalanceWalletOutlinedIcon sx={{ fontSize: 16 }} />,
        onClick: () =>
          insertFormattedContentIntoNote(
            formatTripBudgetToMarkdown(tripBudget, selectedTripTitle),
            "Budget & Expenses Table"
          ),
      },
      ...(tripPlaces.length > 0
        ? [
            {
              label: "Places",
              count: tripPlaces.length,
              icon: <LocationOnOutlinedIcon sx={{ fontSize: 16 }} />,
              onClick: () =>
                insertFormattedContentIntoNote(
                  formatTripPlacesToMarkdown(tripPlaces, selectedTripTitle),
                  "Places"
                ),
            },
          ]
        : []),
    ].map((item) => (
      <Button
        key={item.label}
        onClick={item.onClick}
        sx={{
          minWidth: 0,
          p: 1.1,
          borderRadius: 4,
          textTransform: "none",
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 0.9,
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          backgroundColor: isDark
            ? "rgba(255, 255, 255, 0.04)"
            : "rgba(0, 0, 0, 0.035)",
          boxShadow: 'none',
          color: isDark ? "#f1f5f9" : "#111111",
          transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
          "&:hover": {
            backgroundColor: isDark
              ? "rgba(255, 255, 255, 0.09)"
              : "rgba(0, 0, 0, 0.065)",
            transform: "translateY(-1.5px)",
          },
          "&:active": {
            transform: "scale(0.97)",
          },
        }}
      >
        {/* Top Row: Category Icon + Count Pill */}
        <Box
          sx={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Box
            sx={{
              width: 26,
              height: 26,
              borderRadius: 2.5,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              backgroundColor: isDark
                ? "rgba(255, 255, 255, 0.07)"
                : "rgba(0, 0, 0, 0.06)",
              color: isDark ? "#ffffff" : "#111111",
            }}
          >
            {item.icon}
          </Box>

          <Box
            sx={{
              px: 0.8,
              py: 0.15,
              borderRadius: 99,
              fontSize: "0.65rem",
              fontWeight: 800,
              backgroundColor: isDark
                ? "rgba(255, 255, 255, 0.08)"
                : "rgba(0, 0, 0, 0.06)",
              color: isDark
                ? "rgba(255, 255, 255, 0.75)"
                : "rgba(0, 0, 0, 0.65)",
            }}
          >
            {item.count}
          </Box>
        </Box>

        {/* Bottom Row: Label + Insert Icon */}
        <Box
          sx={{
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 0.5,
          }}
        >
          <Typography
            sx={{
              fontSize: "0.75rem",
              fontWeight: 700,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {item.label}
          </Typography>
          <AddRoundedIcon sx={{ fontSize: 15, opacity: 0.6, flexShrink: 0 }} />
        </Box>
      </Button>
    ))}
  </Box>

  {/* Full-width Primary Action Below */}
  <Button
    fullWidth
    variant="contained"
    onClick={() => {
      const activeTrip = userTrips.find((t) => t.id === selectedTripId);
      const fullMd = formatAllTripDataToMarkdown(
        activeTrip,
        tripChecklist,
        tripTimeline,
        tripBudget,
        tripPlaces
      );
      insertFormattedContentIntoNote(fullMd, "Full Trip Guide");
    }}
    startIcon={<AutoAwesomeIcon sx={{ fontSize: "15px !important" }} />}
    sx={{
      height: 30,
      borderRadius: 8,
      px: 2,
      fontSize: "0.76rem",
      fontWeight: 700,
      textTransform: "none",
      backgroundColor: isDark ? "#ffffff" : "#000000",
      color: isDark ? "#18181b" : "#ffffff",
      boxShadow: 'none',
      transition: "all 0.2s ease",
      "&:hover": {
        backgroundColor: isDark
          ? "rgba(255, 255, 255, 0.88)"
          : "rgba(0, 0, 0, 0.85)",
        transform: "translateY(-1px)",
      },
      "&:active": {
        transform: "scale(0.98)",
      },
    }}
  >
    Insert Full Trip Guide
  </Button>
</Box>

                    {/* ── ✨ Quick Add to Trip Actions ── */}
<Box
  sx={{
    mt: 1.5,
    pt: 1.4,
    borderTop: isDark
      ? "1px solid rgba(255,255,255,0.06)"
      : "1px solid rgba(0,0,0,0.05)",
  }}
>
  <Box
    sx={{
      display: "flex",
      alignItems: "center",
      gap: 0.6,
      mb: 1,
      color: isDark ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.6)",
    }}
  >
    <AutoAwesomeIcon sx={{ fontSize: 13 }} />
    <Typography
      variant="caption"
      sx={{
        fontSize: "0.66rem",
        letterSpacing: "0.06em",
        textTransform: "uppercase",
      }}
    >
      Add to Trip
    </Typography>
  </Box>

  {/* 3-Column Glassmorphic Quick-Add Row */}
<Box
  sx={{
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: 0.5,
  }}
>
  {[
    {
      label: "Task",
      type: "checklist",
      icon: <ChecklistRtlRoundedIcon />,
    },
    {
      label: "Event",
      type: "timeline",
      icon: <TimelineRoundedIcon />,
    },
    {
      label: "Expense",
      type: "budget",
      icon: <AccountBalanceWalletOutlinedIcon />,
    },
  ].map((action) => (
    <Button
      key={action.type}
      onClick={() =>
        setQuickAddModal({ open: true, type: action.type, text: "", amount: "" })
      }
      startIcon={action.icon}
      sx={{
        minWidth: 0,
        height: 24,
        px: 1,
        borderRadius: 8,
        textTransform: "none",
        fontSize: "0.68rem",
        lineHeight: 1,
        whiteSpace: "nowrap",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        backgroundColor: isDark
          ? "rgba(255, 255, 255, 0.07)"
          : "rgba(0, 0, 0, 0.04)",
        boxShadow: 'none',
        color: isDark ? "#f1f5f9" : "#111111",
        "& .MuiButton-startIcon": {
          mr: 0.45,
          ml: 0,
          opacity: 0.85,
          "& > *:nth-of-type(1)": {
            fontSize: "12.5px",
          },
        },
        transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
        "&:hover": {
          backgroundColor: isDark
            ? "rgba(255, 255, 255, 0.1)"
            : "rgba(0, 0, 0, 0.075)",
          transform: "translateY(-1px)",
        },
        "&:active": {
          transform: "scale(0.97)",
        },
      }}
    >
      {action.label}
    </Button>
  ))}
</Box>

  {/* Full-width High-Contrast Pill Action */}
  <Button
    fullWidth
    variant="contained"
    onClick={() => window.open(`/trips/${selectedTripId}`, "_blank")}
    endIcon={<OpenInNewIcon sx={{ fontSize: "14px !important" }} />}
    sx={{
      mt: 1.1,
      height: 30,
      borderRadius: 8,
      px: 2,
      fontSize: "0.76rem",
      fontWeight: 700,
      textTransform: "none",
      backgroundColor: isDark ? "#dadada" : "#000000",
      color: isDark ? "#18181b" : "#ffffff",
      boxShadow: 'none',
      transition: "all 0.2s ease",
      "&:hover": {
        backgroundColor: isDark
          ? "rgba(255, 255, 255, 0.88)"
          : "rgba(0, 0, 0, 0.85)",
        transform: "translateY(-1px)",
      },
      "&:active": {
        transform: "scale(0.98)",
      },
    }}
  >
    Open Trip Details
  </Button>
</Box>
                  </Box>
                ) : (
                  <Box
                    onClick={() => setTripSelectOpen(true)}
                    sx={{
                      p: 2,
                      borderRadius: 6,
                      cursor: "pointer",
                      backgroundColor: isDark ? "#0c0c0c" : "#f8f9fa",
                      backdropFilter: "blur(20px)",
                      border: `1px dashed ${isDark ? "rgba(255, 255, 255, 0.15)" : "rgba(0, 0, 0, 0.12)"}`,
                      transition: "all 0.25s ease",
                      "&:hover": {
                        borderColor: isDark ? "#ffffff96" : "#0000007e",
                        transform: "translateY(0px)",
                      },
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.8 }}>
                      <FlightTakeoffIcon sx={{ fontSize: 18, color: isDark ? "#cbcbcb" : "#1f1f1f" }} />
                      <Typography variant="subtitle2" fontWeight={800} sx={{ fontSize: "0.82rem" }}>
                        Link to a Trip
                      </Typography>
                    </Box>
                    <Typography variant="caption" sx={{ fontSize: "0.72rem", opacity: 0.65, display: "block", mb: 1.2, lineHeight: 1.4 }}>
                      Connect this note to unlock synced checklists, timelines & budget items.
                    </Typography>
                    <Button
                      size="small"
                      fullWidth
                      variant="contained"
                      sx={{
                        borderRadius: 3,
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        textTransform: "none",
                        bgcolor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.06)",
                        color: isDark ? "#fff" : "#000",
                        boxShadow: "none",
                        "&:hover": {
                          bgcolor: isDark ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.1)",
                        },
                      }}
                    >
                      + Connect Trip
                    </Button>
                  </Box>
                )}
                </Box>
              )}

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
                      backgroundColor: isDark ? "#0c0c0c" : "#f8f9fa",
                      border: `1px solid ${isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"}`,
                      transition: "all 0.16s ease",
                      "&:hover": {
                        backgroundColor: isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.04)",
                      },
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, minWidth: 0 }}>
                      <FormatListBulletedIcon sx={{ fontSize: 16, color: isDark ? "#ffffff" : "#000000" }} />
                      <Typography variant="body2" sx={{ fontWeight: 700, fontSize: "0.78rem" }} noWrap>
                        Outline ({outline.length})
                      </Typography>
                    </Box>
                    <IconButton size="small" sx={{ p: 0.2, color: isDark ? "#fff" : "#000" }}>
                      <ExpandMoreIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                  </Box>
                ) : (
                  <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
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
                          backgroundColor: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                          border: `1px solid ${isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"}`,
                        }}
                      >
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
                          <FormatListBulletedIcon sx={{ fontSize: 15, color: isDark ? "#ffffff" : "#000000" }} />
                          <Typography variant="caption" sx={{ fontWeight: 700, fontSize: "0.75rem" }}>
                            Collapse Outline
                          </Typography>
                        </Box>
                        <ExpandLessIcon sx={{ fontSize: 17 }} />
                      </Box>
                    )}
                    <NoteTableOfContents
                      outline={outline}
                      isDark={isDark}
                      onSelectHeading={handleScrollToHeading}
                    />
                  </Box>
                )}

                {/* ── 3. AI Assistant Section (In-Pane Chat or Open Button) ── */}
                {aiDrawerOpen ? (
                  <Box
                    sx={{
                      flex: 1,
                      minHeight: 0,
                      display: "flex",
                      flexDirection: "column",
                      borderRadius: 6,
                      backgroundColor: isDark ? "#0c0c0c" : "#f8f9fa",
                      border: `1px solid ${isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"}`,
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
                        borderBottom: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`,
                      }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
                        <AutoAwesomeIcon sx={{ fontSize: 16, color: isDark ? "#ffffff" : "#000000" }} />
                        <Typography
                          variant="body2"
                          sx={{
                            fontWeight: 800,
                            fontSize: "0.82rem",
                            color: isDark ? "#ffffff" : "#000000",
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
                              bgcolor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                              color: isDark ? "#ffffff" : "#000000",
                              "& .MuiSelect-select": { py: 0.2, px: 0.8 },
                              border: `1px solid ${isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"}`,
                            }}
                            renderValue={(val) => {
                              const limit = getModelLimitString(val);
                              return (
                                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                                  <span>{val.split("/").pop()}</span>
                                  <Typography variant="caption" sx={{ fontSize: "0.62rem", opacity: 0.55 }}>
                                    ({limit})
                                  </Typography>
                                </Box>
                              );
                            }}
                          >
                            {(availableModels.length > 0 ? availableModels : [
                              "llama-3.3-70b-versatile",
                              "llama-3.1-8b-instant",
                              "qwen/qwen3.6-27b",
                              "mixtral-8x7b-32768",
                              "gemma2-9b-it",
                            ]).map((m) => {
                              const limit = getModelLimitString(m);
                              return (
                                <MenuItem key={m} value={m} sx={{ display: "flex", flexDirection: "column", alignItems: "flex-start", py: 0.6 }}>
                                  <Typography variant="body2" sx={{ fontWeight: 700, fontSize: "0.78rem" }}>
                                    {m}
                                  </Typography>
                                  <Typography variant="caption" sx={{ fontSize: "0.68rem", opacity: 0.65 }}>
                                    Limit: {limit}
                                  </Typography>
                                </MenuItem>
                              );
                            })}
                          </Select>
                        </FormControl>
                        <Tooltip title="Collapse AI section">
                          <IconButton
                            size="small"
                            onClick={() => setAiDrawerOpen(false)}
                            sx={{ p: 0.4, color: isDark ? "#fff" : "#000" }}
                          >
                            <CloseIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Box>

                    {/* Chat Messages */}
                    <Box
                      sx={{
                        flex: 1,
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
                              color: isDark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.45)",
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
                                  bgcolor: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                                  border: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`,
                                  color: isDark ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.8)",
                                  "& .MuiChip-label": { whiteSpace: "normal", textAlign: "left" },
                                  "&:hover": {
                                    bgcolor: isDark ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.06)",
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
                              maxWidth: msg.role === "user" ? "88%" : "100%",
                              borderRadius: 3.5,
                              p: 1.2,
                              bgcolor:
                                msg.role === "user"
                                  ? isDark
                                    ? "rgba(255, 255, 255, 0.12)"
                                    : "rgba(0, 0, 0, 0.08)"
                                  : isDark
                                  ? "rgba(255, 255, 255, 0.04)"
                                  : "rgba(0, 0, 0, 0.03)",
                              border: `1px solid ${
                                isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"
                              }`,
                            }}
                          >
                            {msg.role === "user" ? (
                              <Typography variant="body2" sx={{ fontSize: "0.78rem", fontWeight: 600, color: isDark ? "#fff" : "#000" }}>
                                {msg.content}
                              </Typography>
                            ) : (
                              <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                                <BunkMarkdownRenderer content={msg.content} isDark={isDark} compact={true} />
                                {msg.type === "direct_update" ? (
                                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pt: 0.5, borderTop: `1px solid ${isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"}` }}>
                                    <Typography variant="caption" sx={{ fontWeight: 700, fontSize: "0.7rem", color: isDark ? "#ffffff" : "#000000", display: "flex", alignItems: "center", gap: 0.4 }}>
                                      <CheckIcon sx={{ fontSize: 13 }} /> Note updated directly
                                    </Typography>
                                    {msg.previousContent !== undefined && (
                                      <Button
                                        size="small"
                                        startIcon={<UndoIcon sx={{ fontSize: 13 }} />}
                                        onClick={() => handleUndoAiUpdate(msg.previousContent)}
                                        sx={{
                                          fontSize: "0.68rem",
                                          fontWeight: 700,
                                          textTransform: "none",
                                          py: 0.1,
                                          px: 0.8,
                                          borderRadius: 2,
                                          color: isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.7)",
                                          "&:hover": { color: isDark ? "#fff" : "#000" },
                                        }}
                                      >
                                        Undo
                                      </Button>
                                    )}
                                  </Box>
                                ) : (
                                  <Box sx={{ display: "flex", justifyContent: "flex-end", pt: 0.5, borderTop: `1px solid ${isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"}` }}>
                                    <Button
                                      size="small"
                                      disabled={msg.inserted}
                                      onClick={() => handleInsertAiMessage(msg.id)}
                                      sx={{
                                        fontSize: "0.72rem",
                                        fontWeight: 700,
                                        textTransform: "none",
                                        borderRadius: 2.5,
                                        py: 0.3,
                                        px: 1.2,
                                        bgcolor: msg.inserted
                                          ? "transparent"
                                          : isDark
                                          ? "rgba(255, 255, 255, 0.1)"
                                          : "rgba(0, 0, 0, 0.08)",
                                        color: msg.inserted
                                          ? isDark
                                            ? "rgba(255,255,255,0.4)"
                                            : "rgba(0,0,0,0.4)"
                                          : isDark
                                          ? "#ffffff"
                                          : "#000000",
                                        border: msg.inserted
                                          ? "none"
                                          : `1px solid ${isDark ? "rgba(255, 255, 255, 0.15)" : "rgba(0, 0, 0, 0.12)"}`,
                                        "&:hover": {
                                          bgcolor: isDark
                                            ? "rgba(255, 255, 255, 0.18)"
                                            : "rgba(0, 0, 0, 0.12)",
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
                    <Box sx={{ pt: 0.8, borderTop: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`, flexShrink: 0 }}>
                      <AiChatInput
                        onSend={handleExecuteAiPrompt}
                        isGenerating={isGenerating}
                        isDark={isDark}
                        externalPrompt={aiPrompt}
                        onClearExternalPrompt={() => setAiPrompt("")}
                        placeholder="Ask AI or instruct an edit..."
                      />
                    </Box>
                  </Box>
                ) : (
                  /* Open AI Assistant Button when collapsed */
                  <Box
                    onClick={() => setAiDrawerOpen(true)}
                    sx={{
                      p: 1.4,
                      borderRadius: 4.5,
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      backgroundColor: isDark ? "#0c0c0c" : "#f8f9fa",
                      border: `1px solid ${isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"}`,
                      transition: "all 0.18s ease",
                      "&:hover": {
                        backgroundColor: isDark ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.03)",
                        borderColor: isDark ? "rgba(255, 255, 255, 0.16)" : "rgba(0, 0, 0, 0.12)",
                      },
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <AutoAwesomeIcon sx={{ fontSize: 16, color: isDark ? "#ffffff" : "#000000" }} />
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 750, fontSize: "0.8rem", color: isDark ? "#ffffff" : "#000000" }}>
                          AI Assistant
                        </Typography>
                        <Typography variant="caption" sx={{ fontSize: "0.68rem", opacity: 0.6, display: "block" }}>
                          Summarize, edit, or chat
                        </Typography>
                      </Box>
                    </Box>
                    <Button
                      size="small"
                      sx={{
                        borderRadius: 2.5,
                        fontSize: "0.7rem",
                        fontWeight: 700,
                        textTransform: "none",
                        bgcolor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
                        color: isDark ? "#fff" : "#000",
                      }}
                    >
                      Open
                    </Button>
                  </Box>
                )}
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

                  {/* Linked Trip Chip on Mobile */}
                  {selectedTripTitle ? (
                    <>
                      <Chip
                        icon={<FlightTakeoffIcon sx={{ fontSize: "14px !important" }} />}
                        label={`Trip: ${selectedTripTitle}`}
                        onClick={() => setTripImportDrawerOpen(true)}
                        onDelete={() => {
                          setSelectedTripId("");
                          setSelectedTripTitle("");
                          setNoteFolder("Notes");
                        }}
                        clickable
                        size="small"
                        color="primary"
                        variant="outlined"
                        sx={{ height: 30, borderRadius: 6, fontWeight: 700, fontSize: "0.76rem" }}
                      />
                      <Chip
                        icon={<FolderIcon sx={{ fontSize: "14px !important", color: "#f59e0b" }} />}
                        label={`📁 ${noteFolder || "Notes"}`}
                        onClick={(e) => setFolderMenuAnchorEl(e.currentTarget)}
                        clickable
                        size="small"
                        variant="outlined"
                        sx={{ height: 30, borderRadius: 6, fontWeight: 700, fontSize: "0.76rem" }}
                      />
                    </>
                  ) : (
                    <Chip
                      icon={<FlightTakeoffIcon sx={{ fontSize: "14px !important" }} />}
                      label="+ Trip"
                      size="small"
                      onClick={() => setTripSelectOpen(true)}
                      clickable
                      sx={{
                        height: 30,
                        borderRadius: 6,
                        fontWeight: 600,
                        fontSize: "0.76rem",
                        bgcolor: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)",
                      }}
                    />
                  )}
                </Box>

                {/* Mobile View Mode Switcher: Write vs Preview */}
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    mb: 1.5,
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      p: 0.4,
                      borderRadius: 3.5,
                      background: mode === "dark" ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)",
                    }}
                  >
                    <Button
                      size="small"
                      startIcon={<EditNoteIcon sx={{ fontSize: 16 }} />}
                      onClick={() => setMobileTab("write")}
                      sx={{
                        borderRadius: 3,
                        py: 0.35,
                        px: 1.6,
                        fontSize: "0.76rem",
                        fontWeight: mobileTab === "write" ? 800 : 500,
                        textTransform: "none",
                        background:
                          mobileTab === "write"
                            ? mode === "dark"
                              ? "rgba(255,255,255,0.18)"
                              : "rgba(255,255,255,0.9)"
                            : "transparent",
                        color:
                          mobileTab === "write"
                            ? mode === "dark"
                              ? "#fff"
                              : "#000"
                            : "text.secondary",
                        boxShadow: mobileTab === "write" ? "0 2px 8px rgba(0,0,0,0.12)" : "none",
                      }}
                    >
                      Write
                    </Button>
                    <Button
                      size="small"
                      startIcon={<VisibilityOutlinedIcon sx={{ fontSize: 16 }} />}
                      onClick={() => setMobileTab("preview")}
                      sx={{
                        borderRadius: 3,
                        py: 0.35,
                        px: 1.6,
                        fontSize: "0.76rem",
                        fontWeight: mobileTab === "preview" ? 800 : 500,
                        textTransform: "none",
                        background:
                          mobileTab === "preview"
                            ? mode === "dark"
                              ? "rgba(255,255,255,0.18)"
                              : "rgba(255,255,255,0.9)"
                            : "transparent",
                        color:
                          mobileTab === "preview"
                            ? mode === "dark"
                              ? "#fff"
                              : "#000"
                            : "text.secondary",
                        boxShadow: mobileTab === "preview" ? "0 2px 8px rgba(0,0,0,0.12)" : "none",
                      }}
                    >
                      Preview
                    </Button>
                  </Box>

                  {outline.length > 0 && (
                    <Chip
                      icon={<MenuOpenIcon sx={{ fontSize: "15px !important" }} />}
                      label={`Outline (${outline.length})`}
                      size="small"
                      onClick={() => setOutlineDrawerOpen(true)}
                      clickable
                      sx={{
                        borderRadius: 3,
                        fontSize: "0.74rem",
                        fontWeight: 600,
                        bgcolor: mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)",
                      }}
                    />
                  )}
                </Box>

                {/* Note Editor Canvas or Rendered Preview */}
                {mobileTab === "write" ? (
                  <Box sx={{ flex: 1, mb: 2, py: 1 }}>
                    <BunkTipTapEditor
                      initialContent={noteContent}
                      onChange={(newMd) => {
                        setNoteContent(newMd);
                        contentInputRef.current = newMd;
                      }}
                      onSelectionUpdate={handleSelectionUpdate}
                      isDark={mode === "dark"}
                      editorRef={tiptapEditorRef}
                      selectionTripAction={selectionTripAction}
                      onQuickAddTrip={(action) =>
                        setQuickAddModal({
                          open: true,
                          type: action.type,
                          text: action.text,
                          amount: action.amount || "",
                        })
                      }
                      minHeight="45vh"
                    />
                  </Box>
                ) : (
                  <Box sx={{ flex: 1, py: 1.5, pb: 16 }}>
                    <BunkMarkdownRenderer
                      content={noteContent}
                      mode={mode}
                      dynamicFont={getFontFamily(fontStyle)}
                      onToggleTask={(taskIdx, checked, updated) => {
                        setNoteContent(updated);
                        contentInputRef.current = updated;
                      }}
                    />
                  </Box>
                )}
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
                      {
                        title: "Math ($$)",
                        type: "math",
                        icon: <FunctionsIcon fontSize="small" />,
                        delay: "240ms",
                      },
                      {
                        title: "Exam Alert",
                        type: "calloutTip",
                        icon: <LightbulbOutlinedIcon fontSize="small" />,
                        delay: "280ms",
                      },
                      {
                        title: "Attach Photo",
                        type: "image",
                        icon: <ImageOutlinedIcon fontSize="small" />,
                        delay: "320ms",
                      },
                    ].map((btn) => (
                      <Tooltip key={btn.type} title={btn.title}>
                        <IconButton
                          onClick={() => {
                            if (btn.type === "image") {
                              fileInputRef.current?.click();
                            } else {
                              applyFormat(btn.type);
                            }
                          }}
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

          {/* AI WRITING ASSISTANT DRAWER (Dev Beta users only - Mobile Only) */}
          {isDevBeta && (
            <SwipeableDrawer
              anchor="bottom"
              open={!isDesktop && aiDrawerOpen}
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
                        <MenuItem
                          key={m}
                          value={m}
                          sx={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 1.5,
                          }}
                        >
                          <Typography variant="body2" sx={{ fontSize: "0.82rem", fontWeight: 600 }}>
                            {m}
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{
                              fontSize: "0.7rem",
                              opacity: 0.6,
                              bgcolor: mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
                              px: 0.8,
                              py: 0.2,
                              borderRadius: 1.5,
                            }}
                          >
                            {getModelLimitString(m)}
                          </Typography>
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

              {/* Prompt Input & Execute Button (Zero Lag) */}
              <Box sx={{ pt: 1 }}>
                <AiChatInput
                  onSend={handleExecuteAiPrompt}
                  isGenerating={isGenerating}
                  isDark={mode === "dark"}
                  externalPrompt={aiPrompt}
                  onClearExternalPrompt={() => setAiPrompt("")}
                  placeholder="Ask AI to expand, edit, or write notes..."
                />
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
                No headings found in this note. Use # Heading 1 or ## Heading 2 to generate an outline.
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

          {/* Link to Trip Dialog */}
          <SwipeableDrawer
            anchor="bottom"
            open={tripSelectOpen}
            onClose={() => setTripSelectOpen(false)}
            onOpen={() => setTripSelectOpen(true)}
            PaperProps={{
              sx: {
                borderRadius: "24px 24px 0 0",
                p: 3,
                maxHeight: "75vh",
                background: mode === "dark" ? "rgba(0, 0, 0, 0.14)" : "rgba(255,255,255,0.35)",
                backdropFilter: "blur(20px)",
              },
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.5 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <FlightTakeoffIcon color="primary" />
                <Typography variant="subtitle1" fontWeight={700}>
                  Link Note to a BunkMate Trip
                </Typography>
              </Box>
              <IconButton size="small" onClick={() => setTripSelectOpen(false)}>
                <CloseIcon />
              </IconButton>
            </Box>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Connecting notes to trips keeps packing checklists, bunking itineraries, and schedules synced with friends.
            </Typography>
            {userTrips.length === 0 ? (
              <Box sx={{ py: 3, textAlign: "center" }}>
                <Typography variant="body2" color="text.secondary" fontStyle="italic">
                  No trips found. Create or join a trip from the Trips page first!
                </Typography>
              </Box>
            ) : (
              <List sx={{ maxHeight: "40vh", overflowY: "auto", pr: 0.5 }}>
                {userTrips.map((t) => {
                  const tripName = getResolvedTripTitle(t);
                  const tripSubtitle = t.from && t.to
                    ? `${t.from} → ${t.to}`
                    : (t.destination || t.to || t.location || (t.startDate ? `Starts: ${t.startDate}` : "BunkMate Trip"));
                  const tripPhoto = t.iconURL || t.photoURL || t.coverImage || t.image || "";

                  return (
                    <ListItemButton
                      key={t.id}
                      selected={selectedTripId === t.id}
                      onClick={() => {
                        setSelectedTripId(t.id);
                        setSelectedTripTitle(tripName);
                        setTripSelectOpen(false);
                      }}
                      sx={{
                        borderRadius: 3.5,
                        mb: 1,
                        px: 1.6,
                        py: 1,
                        border: selectedTripId === t.id
                          ? (isDark ? "1px solid #3b82f6" : "1px solid #2563eb")
                          : (isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.06)"),
                        bgcolor: selectedTripId === t.id
                          ? (isDark ? "rgba(59, 130, 246, 0.18) !important" : "rgba(37, 99, 235, 0.08) !important")
                          : (isDark ? "rgba(255, 255, 255, 0.03)" : "rgba(0, 0, 0, 0.015)"),
                        "&:hover": {
                          bgcolor: isDark ? "rgba(255, 255, 255, 0.07)" : "rgba(0, 0, 0, 0.04)",
                          transform: "translateY(-1px)",
                        },
                        transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                      }}
                    >
                      <ListItemAvatar>
                        <Avatar
                          src={tripPhoto}
                          alt={tripName}
                          sx={{
                            width: 38,
                            height: 38,
                            borderRadius: 2.5,
                            bgcolor: isDark ? "rgba(59, 130, 246, 0.22)" : "rgba(37, 99, 235, 0.12)",
                            color: isDark ? "#60a5fa" : "#2563eb",
                            border: `1px solid ${isDark ? "rgba(96, 165, 250, 0.35)" : "rgba(59, 130, 246, 0.25)"}`,
                            fontWeight: 700,
                          }}
                        >
                          <FlightTakeoffIcon sx={{ fontSize: 19, color: isDark ? "#60a5fa" : "#2563eb" }} />
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={
                          <Typography
                            variant="subtitle2"
                            fontWeight={700}
                            sx={{
                              color: isDark ? "#ffffff" : "#0f172a",
                              fontSize: "0.92rem",
                              letterSpacing: "-0.01em",
                            }}
                          >
                            {tripName}
                          </Typography>
                        }
                        secondary={
                          <Typography
                            variant="caption"
                            sx={{
                              display: "block",
                              color: isDark ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.55)",
                              fontSize: "0.76rem",
                              mt: 0.2,
                            }}
                          >
                            {tripSubtitle}
                          </Typography>
                        }
                      />
                    </ListItemButton>
                  );
                })}
              </List>
            )}
            {selectedTripId && (
              <Button
                color="error"
                onClick={() => {
                  setSelectedTripId("");
                  setSelectedTripTitle("");
                  setTripSelectOpen(false);
                }}
                sx={{ mt: 1.5, textTransform: "none", fontWeight: 600 }}
              >
                Unlink Current Trip
              </Button>
            )}
          </SwipeableDrawer>

          {/* Quick Add Trip Item Dialog */}
          <Dialog
            open={quickAddModal.open}
            onClose={() => setQuickAddModal({ open: false, type: "checklist", text: "", amount: "" })}
            maxWidth="xs"
            fullWidth
            PaperProps={{
              sx: {
                borderRadius: 4.5,
                p: 1.5,
                background: isDark ? "rgba(24, 26, 32, 0.95)" : "rgba(255, 255, 255, 0.98)",
                backdropFilter: "blur(24px)",
                boxShadow: 24,
              },
            }}
          >
            <DialogTitle sx={{ fontWeight: 800, fontSize: "1.05rem" }}>
              {quickAddModal.type === "checklist"
                ? "Add Item to Trip Checklist"
                : quickAddModal.type === "timeline"
                ? "Add Event to Trip Timeline"
                : "Add Expense to Trip Budget"}
            </DialogTitle>
            <DialogContent>
              <Typography variant="caption" sx={{ color: "text.secondary", display: "block", mb: 1.5 }}>
                Syncing with: <b>{selectedTripTitle || "Trip"}</b>
              </Typography>
              <TextField
                autoFocus
                fullWidth
                size="small"
                label={
                  quickAddModal.type === "checklist"
                    ? "Checklist item (e.g. Passport, Power bank)"
                    : quickAddModal.type === "timeline"
                    ? "Timeline event (e.g. Flight to Goa, Check-in at 2 PM)"
                    : "Expense description (e.g. Beach shack dinner)"
                }
                value={quickAddModal.text}
                onChange={(e) => setQuickAddModal((prev) => ({ ...prev, text: e.target.value }))}
                sx={{ mb: quickAddModal.type === "budget" ? 2 : 0.5 }}
              />
              {quickAddModal.type === "budget" && (
                <TextField
                  fullWidth
                  size="small"
                  type="number"
                  label="Amount (₹)"
                  value={quickAddModal.amount}
                  onChange={(e) => setQuickAddModal((prev) => ({ ...prev, amount: e.target.value }))}
                />
              )}
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
              <Button
                onClick={() => setQuickAddModal({ open: false, type: "checklist", text: "", amount: "" })}
                sx={{ textTransform: "none", borderRadius: 3 }}
              >
                Cancel
              </Button>
              <Button
                variant="contained"
                disabled={!quickAddModal.text.trim()}
                onClick={() => {
                  if (quickAddModal.type === "checklist") handleAddToTripChecklist(quickAddModal.text);
                  else if (quickAddModal.type === "timeline") handleAddToTripTimeline(quickAddModal.text);
                  else handleAddToTripBudget(quickAddModal.text, quickAddModal.amount);
                  setQuickAddModal({ open: false, type: "checklist", text: "", amount: "" });
                }}
                sx={{ textTransform: "none", borderRadius: 3, fontWeight: 700 }}
              >
                Add to Trip
              </Button>
            </DialogActions>
          </Dialog>

          {/* Trip Data Import & Sync Hub Drawer (for Mobile & Quick Access) */}
          <SwipeableDrawer
            anchor="bottom"
            open={tripImportDrawerOpen}
            onClose={() => setTripImportDrawerOpen(false)}
            onOpen={() => setTripImportDrawerOpen(true)}
            PaperProps={{
              sx: {
                borderRadius: "24px 24px 0 0",
                p: 3,
                maxHeight: "85vh",
                background: mode === "dark" ? "rgba(20,20,24,0.95)" : "rgba(255,255,255,0.95)",
                backdropFilter: "blur(20px)",
              },
            }}
          >
            {(() => {
              const displayTripTitle = (selectedTripObj ? getResolvedTripTitle(selectedTripObj) : null) || (selectedTripTitle && selectedTripTitle !== "Trip" ? selectedTripTitle : "Trip");
              const tripIconUrl = selectedTripObj?.iconDataUri || selectedTripObj?.iconURL || selectedTripObj?.photoURL || selectedTripObj?.coverImage || "";

              return (
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.5 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, minWidth: 0 }}>
                    <Avatar
                      src={tripIconUrl}
                      alt={displayTripTitle}
                      sx={{
                        width: 32,
                        height: 32,
                        borderRadius: 2,
                        bgcolor: isDark ? "rgba(59, 130, 246, 0.22)" : "rgba(37, 99, 235, 0.12)",
                        color: isDark ? "#60a5fa" : "#2563eb",
                        border: `1px solid ${isDark ? "rgba(96, 165, 250, 0.35)" : "rgba(59, 130, 246, 0.25)"}`,
                      }}
                    >
                      <FlightTakeoffIcon sx={{ fontSize: 16 }} />
                    </Avatar>
                    <Typography variant="subtitle1" fontWeight={800} noWrap>
                      {displayTripTitle} Hub
                    </Typography>
                  </Box>
                  <IconButton size="small" onClick={() => setTripImportDrawerOpen(false)}>
                    <CloseIcon />
                  </IconButton>
                </Box>
              );
            })()}

            {/* Live Stats */}
            <Box sx={{ display: "flex", gap: 0.8, flexWrap: "wrap", mb: 2 }}>
              <Chip
                size="small"
                icon={<ChecklistRtlRoundedIcon sx={{ fontSize: "14px !important" }} />}
                label={`${tripChecklist.length} tasks`}
                sx={{ fontWeight: 700 }}
              />
              <Chip
                size="small"
                icon={<TimelineRoundedIcon sx={{ fontSize: "14px !important" }} />}
                label={`${tripTimeline.length} events`}
                sx={{ fontWeight: 700 }}
              />
              <Chip
                size="small"
                icon={<AccountBalanceWalletOutlinedIcon sx={{ fontSize: "14px !important" }} />}
                label={
                  tripBudget?.expenses?.length
                    ? `₹${(tripBudget.expenses || []).reduce((s, e) => s + (Number(e.amount) || 0), 0).toLocaleString()} spent`
                    : "₹0 spent"
                }
                sx={{ fontWeight: 700 }}
              />
            </Box>

            <Typography variant="caption" sx={{ fontWeight: 800, textTransform: "uppercase", letterSpacing: 0.8, color: "primary.main", display: "block", mb: 1 }}>
              📥 Insert into Note Workspace
            </Typography>

            <Stack spacing={1} sx={{ mb: 2.5 }}>
              <Button
                variant="outlined"
                onClick={() => {
                  insertFormattedContentIntoNote(formatTripChecklistToMarkdown(tripChecklist, selectedTripTitle), "Checklist");
                  setTripImportDrawerOpen(false);
                }}
                startIcon={<ChecklistRtlRoundedIcon />}
                sx={{ justifyContent: "flex-start", textTransform: "none", borderRadius: 3, fontWeight: 700 }}
              >
                Insert Checklist ({tripChecklist.length} items)
              </Button>

              <Button
                variant="outlined"
                onClick={() => {
                  insertFormattedContentIntoNote(formatTripTimelineToMarkdown(tripTimeline, selectedTripTitle), "Timeline");
                  setTripImportDrawerOpen(false);
                }}
                startIcon={<TimelineRoundedIcon />}
                sx={{ justifyContent: "flex-start", textTransform: "none", borderRadius: 3, fontWeight: 700 }}
              >
                Insert Timeline & Itinerary ({tripTimeline.length} events)
              </Button>

              <Button
                variant="outlined"
                onClick={() => {
                  insertFormattedContentIntoNote(formatTripBudgetToMarkdown(tripBudget, selectedTripTitle), "Budget & Expenses");
                  setTripImportDrawerOpen(false);
                }}
                startIcon={<AccountBalanceWalletOutlinedIcon />}
                sx={{ justifyContent: "flex-start", textTransform: "none", borderRadius: 3, fontWeight: 700 }}
              >
                Insert Budget & Expenses Table ({tripBudget?.expenses?.length || 0} expenses)
              </Button>

              {tripPlaces.length > 0 && (
                <Button
                  variant="outlined"
                  onClick={() => {
                    insertFormattedContentIntoNote(formatTripPlacesToMarkdown(tripPlaces, selectedTripTitle), "Places");
                    setTripImportDrawerOpen(false);
                  }}
                  sx={{ justifyContent: "flex-start", textTransform: "none", borderRadius: 3, fontWeight: 700 }}
                >
                  Insert Places to Visit ({tripPlaces.length} places)
                </Button>
              )}

              <Button
                variant="contained"
                onClick={() => {
                  const activeTrip = userTrips.find((t) => t.id === selectedTripId);
                  const fullMd = formatAllTripDataToMarkdown(activeTrip, tripChecklist, tripTimeline, tripBudget, tripPlaces);
                  insertFormattedContentIntoNote(fullMd, "Full Trip Guide");
                  setTripImportDrawerOpen(false);
                }}
                startIcon={<AutoAwesomeIcon />}
                sx={{ textTransform: "none", borderRadius: 3, fontWeight: 700 }}
              >
                Insert Full Structured Trip Guide
              </Button>
            </Stack>

            <Divider sx={{ my: 1.5 }} />

            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <Button
                size="small"
                onClick={() => {
                  setTripImportDrawerOpen(false);
                  setTripSelectOpen(true);
                }}
                sx={{ textTransform: "none", fontWeight: 600 }}
              >
                Change Trip
              </Button>

              <Button
                size="small"
                color="error"
                onClick={() => {
                  setSelectedTripId("");
                  setSelectedTripTitle("");
                  setTripImportDrawerOpen(false);
                }}
                sx={{ textTransform: "none", fontWeight: 600 }}
              >
                Unlink Trip
              </Button>
            </Box>
          </SwipeableDrawer>

          {/* Feedback Snackbar */}
          <Snackbar
            open={toastState.open}
            autoHideDuration={4000}
            onClose={() => setToastState((prev) => ({ ...prev, open: false }))}
            anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
          >
            <Alert
              onClose={() => setToastState((prev) => ({ ...prev, open: false }))}
              severity={toastState.severity}
              variant="filled"
              sx={{ width: "100%", borderRadius: 3.5, fontWeight: 700, boxShadow: 6 }}
            >
              {toastState.message}
            </Alert>
          </Snackbar>
         </Box>
      </BetaAccessGuard>
    </ThemeProvider>
  );
};

export default NoteWorkspace;
