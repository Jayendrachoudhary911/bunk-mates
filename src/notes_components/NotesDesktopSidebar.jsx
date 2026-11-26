import React, { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  Button,
  TextField,
  InputAdornment,
  IconButton,
  Chip,
  Tooltip,
  Stack,
  CircularProgress,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";
import AddIcon from "@mui/icons-material/Add";
import PushPinIcon from "@mui/icons-material/PushPin";
import LabelIcon from "@mui/icons-material/Label";
import ShareIcon from "@mui/icons-material/Share";
import GridViewIcon from "@mui/icons-material/GridView";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import FlightTakeoffIcon from "@mui/icons-material/FlightTakeoff";
import BunkMarkdownRenderer from "./BunkMarkdownRenderer";
import { db, auth } from "../firebase";
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
} from "firebase/firestore";
import { useThemeToggle } from "../contexts/ThemeToggleContext";

// Utility to clean markdown characters for preview snippet
const cleanMarkdownSnippet = (text) => {
  if (!text) return "";
  return text
    .replace(/^#+\s+/gm, "") // Remove headers
    .replace(/(\*\*|__)(.*?)\1/g, "$2") // Remove bold
    .replace(/(\*|_)(.*?)\1/g, "$2") // Remove italic
    .replace(/`{1,3}[\s\S]*?`{1,3}/g, "") // Remove code blocks
    .replace(/\[(.*?)\]\(.*?\)/g, "$1") // Remove links
    .replace(/^>\s+/gm, "") // Remove quotes
    .replace(/^-\s+\[[ x]\]\s+/gm, "") // Remove task boxes
    .replace(/^[-*+]\s+/gm, "") // Remove bullet items
    .replace(/\n+/g, " ") // Single line
    .trim();
};

// Relative/formatted date helper
const formatNoteDate = (createdAt) => {
  if (!createdAt) return "";
  try {
    const date = createdAt?.toDate ? createdAt.toDate() : new Date(createdAt);
    if (isNaN(date.getTime())) return "";

    const now = new Date();
    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    if (isToday) {
      return date.toLocaleTimeString(undefined, {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    }

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday =
      date.getDate() === yesterday.getDate() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getFullYear() === yesterday.getFullYear();

    if (isYesterday) return "Yesterday";

    return date.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  } catch (e) {
    return "";
  }
};

const NotesDesktopSidebar = ({
  activeNoteId = null,
  activeMode = "browse", // "browse" | "view" | "edit" | "create"
  onSelectNote = null,
  onCreateNewNote = null,
  preloadedNotes = null,
  preloadedLabels = null,
  showBackToGrid = true,
  sx = {},
}) => {
  const navigate = useNavigate();
  const { mode } = useThemeToggle();
  const isDark = mode === "dark";

  const [notes, setNotes] = useState(preloadedNotes || []);
  const [loading, setLoading] = useState(!preloadedNotes || preloadedNotes.length === 0);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLabel, setSelectedLabel] = useState("All");
  const [user, setUser] = useState(auth.currentUser);

  // Sync user state
  useEffect(() => {
    const unsub = auth.onAuthStateChanged((curr) => {
      setUser(curr);
    });
    return () => unsub();
  }, []);

  // Sync preloaded notes when passed from parent
  useEffect(() => {
    if (preloadedNotes && preloadedNotes.length >= 0) {
      setNotes(preloadedNotes);
      setLoading(false);
    }
  }, [preloadedNotes]);

  // If no preloaded notes, subscribe directly to user's notes
  useEffect(() => {
    if (preloadedNotes) return;
    if (!user) {
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, "notes"),
      where("owners", "array-contains", user.uid),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const fetched = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          fetched.push({
            id: docSnap.id,
            title: data.title || "",
            content: data.content || "",
            createdAt: data.createdAt,
            owners: data.owners || [],
            pinned: Boolean(data.pinned),
            labels: data.labels || [],
            sharedWith: data.sharedWith || [],
            fontStyle: data.fontStyle || "monospace",
            tripId: data.tripId || "",
            tripTitle: data.tripTitle || "",
          });
        });
        setNotes(fetched);
        setLoading(false);
      },
      (err) => {
        console.error("NotesDesktopSidebar fetch error:", err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [user, preloadedNotes]);

  // Extract distinct labels from notes
  const availableLabels = useMemo(() => {
    if (preloadedLabels && preloadedLabels.length > 0) return preloadedLabels;
    const labelSet = new Set();
    notes.forEach((note) => {
      (note.labels || []).forEach((l) => {
        if (l && l !== "Shared") labelSet.add(l);
      });
    });
    return Array.from(labelSet).sort();
  }, [notes, preloadedLabels]);

  // Filter notes by search query and category
  const filteredNotes = useMemo(() => {
    const queryLower = searchQuery.trim().toLowerCase();

    return notes.filter((note) => {
      // Label filter
      if (selectedLabel === "Pinned" && !note.pinned) return false;
      if (selectedLabel === "Shared") {
        const isShared =
          (note.labels || []).includes("Shared") ||
          (note.sharedWith && note.sharedWith.length > 0);
        if (!isShared) return false;
      }
      if (
        selectedLabel !== "All" &&
        selectedLabel !== "Pinned" &&
        selectedLabel !== "Shared"
      ) {
        if (!(note.labels || []).includes(selectedLabel)) return false;
      }

      // Search text filter
      if (!queryLower) return true;
      const titleMatch = (note.title || "").toLowerCase().includes(queryLower);
      const contentMatch = (note.content || "").toLowerCase().includes(queryLower);
      return titleMatch || contentMatch;
    });
  }, [notes, searchQuery, selectedLabel]);

  // Separate pinned and unpinned within the filtered list
  const { pinnedNotes, unpinnedNotes } = useMemo(() => {
    const pinned = [];
    const unpinned = [];
    filteredNotes.forEach((n) => {
      if (n.pinned) pinned.push(n);
      else unpinned.push(n);
    });
    return { pinnedNotes: pinned, unpinnedNotes: unpinned };
  }, [filteredNotes]);

  const handleCardClick = (note) => {
    if (onSelectNote) {
      onSelectNote(note);
      return;
    }

    if (activeMode === "edit" || activeMode === "create") {
      navigate(`/notes/${note.id}/workspace`);
    } else {
      navigate(`/notes/${note.id}`);
    }
  };

  const handleCreateNewClick = () => {
    if (onCreateNewNote) {
      onCreateNewNote();
      return;
    }
    navigate("/notes/new/workspace");
  };

  const isCreatingNew = activeNoteId === "new" || activeMode === "create";

  return (
    <Box
      sx={{
        width: { md: 320, lg: 290 },
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        gap: 1.5,
        position: "sticky",
        top: { md: 20, lg: 24 },
        height: "calc(100vh - 48px)",
        maxHeight: "calc(100vh - 48px)",
        minHeight: 0,
        borderRadius: 6,
        p: 2.2,
        boxSizing: "border-box",
        overflow: "hidden",
          border: `1px solid ${
            isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)"
          }`,
          backgroundColor: isDark ? "#0c0c0c" : "#f8f9fa",
        ...sx,
      }}
    >
      {/* ── Top Header Row ── */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          px: 0.5,
          flexShrink: 0,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
          <Typography
            variant="h6"
            fontWeight={800}
            onClick={() => navigate("/notes")}
            sx={{
              letterSpacing: -0.3,
              color: isDark ? "#ffffff" : "#0f172a",
              display: "flex",
              alignItems: "center",
              gap: 1,
            }}
          >
            Notes
            <Typography
              component="span"
              sx={{
                fontSize: "0.78rem",
                fontWeight: 700,
                px: 1,
                py: 0.2,
                alignSelf: "center",
                borderRadius: 5,
                background: isDark
                  ? "rgba(255, 255, 255, 0.08)"
                  : "rgba(0, 0, 0, 0.06)",
                color: isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.6)",
              }}
            >
              {notes.length}
            </Typography>
          </Typography>
        </Box>

        {/* Action Button: Create New Note */}
<Button
  variant="contained"
  onClick={handleCreateNewClick}
  startIcon={<AddIcon sx={{ fontSize: 18 }} />}
  sx={{
    height: 30,
    borderRadius: 8,
    px: 1.2,
    fontWeight: 700,
    fontSize: "0.85rem",
    textTransform: "none",
    backgroundColor: isCreatingNew
      ? isDark
        ? "rgba(255, 255, 255, 0.85)"
        : "rgba(0, 0, 0, 0.85)"
      : isDark
      ? "#ffffff"
      : "#000000",
    color: isDark ? "#313131" : "#ffffff",
    boxShadow: isDark
      ? "inset 0 1px 10px rgba(1, 1, 1, 0.64), 0 1px 4px rgba(0,0,0,0.1)"
      : "inset 0 1px 4px rgba(255, 255, 255, 0.4), 0 1px 4px rgba(0,0,0,0.1)",
    transition: "all 0.2s ease",
    "&:hover": {
      backgroundColor: isDark
        ? "rgba(255, 255, 255, 0.85)"
        : "rgba(0, 0, 0, 0.85)",
      transform: "translateY(-1px)",
    },
    "&:active": {
      transform: "scale(0.98)",
    },
  }}
>
  New Note
</Button>
      </Box>

      {/* ── Search Input ── */}
      <TextField
        size="small"
        placeholder="Search notes..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon
                sx={{
                  color: isDark
                    ? "rgba(255, 255, 255, 0.45)"
                    : "rgba(0, 0, 0, 0.4)",
                  fontSize: 19,
                }}
              />
            </InputAdornment>
          ),
          endAdornment: searchQuery ? (
            <InputAdornment position="end">
              <IconButton
                size="small"
                onClick={() => setSearchQuery("")}
                sx={{
                  p: 0.3,
                  color: isDark
                    ? "rgba(255, 255, 255, 0.5)"
                    : "rgba(0, 0, 0, 0.4)",
                }}
              >
                <ClearIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </InputAdornment>
          ) : null,
        }}
        sx={{
          flexShrink: 0,
          "& .MuiOutlinedInput-root": {
            borderRadius: 8,
            height: 38,
            backgroundColor: isDark
            ? "rgba(255, 255, 255, 0.04)"
            : "rgba(0, 0, 0, 0.04)",
            boxShadow: isDark
              ? "inset 0 1px 2px rgba(255, 255, 255, 0.06)"
              : "inset 0 1px 2px rgb(255, 255, 255), inset 0 -1px 2px rgba(0, 0, 0, 0.09)",
            border: "none",
            "& fieldset": { border: "none" },
          },
          "& .MuiOutlinedInput-input": {
            fontSize: "0.86rem",
            color: isDark ? "#fff" : "#111",
          },
        }}
      />

      {/* ── Category Filter Pills ── */}
      <Box
        sx={{
          display: "flex",
          gap: 0.8,
          overflowX: "auto",
          flexShrink: 0,
          borderRadius: 6,
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": { display: "none" },
        }}
      >
        {["All", "Pinned", "Shared", ...availableLabels].map((label) => {
          const isSelected = selectedLabel === label;
          return (
            <Chip
              key={label}
              label={label}
              onClick={() => setSelectedLabel(label)}
              size="small"
              sx={{
                height: 26,
                fontSize: "0.75rem",
                fontWeight: isSelected ? 800 : 600,
                borderRadius: 3.5,
                cursor: "pointer",
                background: isSelected
                  ? isDark
                    ? "rgba(255, 255, 255, 0.16)"
                    : "rgba(0, 0, 0, 0.1)"
                  : isDark
                  ? "rgba(255, 255, 255, 0.04)"
                  : "rgba(0, 0, 0, 0.03)",
                color: isSelected
                  ? isDark
                    ? "#ffffff"
                    : "#000000"
                  : isDark
                  ? "rgba(255, 255, 255, 0.65)"
                  : "rgba(0, 0, 0, 0.6)",
                border: `1px solid ${
                  isSelected
                    ? isDark
                      ? "rgba(255, 255, 255, 0.2)"
                      : "rgba(0, 0, 0, 0.16)"
                    : isDark
                    ? "rgba(255, 255, 255, 0.06)"
                    : "rgba(0, 0, 0, 0.05)"
                }`,
                transition: "all 0.16s ease",
                "&:hover": {
                  background: isDark
                    ? "rgba(255, 255, 255, 0.1)"
                    : "rgba(0, 0, 0, 0.06)",
                  transform: "translateY(-1px)",
                },
              }}
            />
          );
        })}
      </Box>

      {/* ── Scrollable Notes List ── */}
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          overflowX: "hidden",
          overscrollBehavior: "contain",
          display: "flex",
          flexDirection: "column",
          gap: 1.2,
            borderRadius: 3.8,
          scrollbarWidth: "thin",
          scrollbarColor: isDark
            ? "rgba(255, 255, 255, 0.22) transparent"
            : "rgba(0, 0, 0, 0.2) transparent",
          "&::-webkit-scrollbar": { width: 6 },
          "&::-webkit-scrollbar-track": { background: "transparent" },
          "&::-webkit-scrollbar-thumb": {
            backgroundColor: isDark
              ? "rgba(255, 255, 255, 0.22)"
              : "rgba(0, 0, 0, 0.2)",
            borderRadius: 10,
          },
          "&::-webkit-scrollbar-thumb:hover": {
            backgroundColor: isDark
              ? "rgba(255, 255, 255, 0.38)"
              : "rgba(0, 0, 0, 0.35)",
          },
        }}
      >
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
            <CircularProgress size={24} color="inherit" />
          </Box>
        ) : filteredNotes.length === 0 ? (
          <Box sx={{ py: 6, textAlign: "center", opacity: 0.6 }}>
            <DescriptionOutlinedIcon sx={{ fontSize: 32, mb: 1, opacity: 0.5 }} />
            <Typography variant="body2" fontWeight={600}>
              {searchQuery ? "No matching notes" : "No notes yet"}
            </Typography>
            <Typography variant="caption" sx={{ display: "block", mt: 0.3 }}>
              {searchQuery ? "Try a different search" : "Click 'New Note' to create one"}
            </Typography>
          </Box>
        ) : (
          <>
            {/* Pinned section header if any */}
            {pinnedNotes.length > 0 && selectedLabel !== "Pinned" && (
              <Box sx={{ px: 0.5, pt: 0.5 }}>
                <Typography
                  variant="caption"
                  sx={{
                    textTransform: "uppercase",
                    fontWeight: 800,
                    letterSpacing: 0.8,
                    fontSize: "0.7rem",
                    color: isDark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.45)",
                    display: "flex",
                    alignItems: "center",
                    gap: 0.5,
                  }}
                >
                  <PushPinIcon sx={{ fontSize: 13, transform: "rotate(45deg)", color: isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.6)" }} />
                  Pinned
                </Typography>
              </Box>
            )}

            {pinnedNotes.map((note) => {
              const isActive = activeNoteId === note.id;
              const dateStr = formatNoteDate(note.createdAt);
              const snippet = cleanMarkdownSnippet(note.content);

              return (
                <NoteListItemCard
                  key={note.id}
                  note={note}
                  isActive={isActive}
                  dateStr={dateStr}
                  snippet={snippet}
                  isDark={isDark}
                  mode={mode}
                  onClick={() => handleCardClick(note)}
                />
              );
            })}

            {/* Other Notes Header */}
            {pinnedNotes.length > 0 &&
              unpinnedNotes.length > 0 &&
              selectedLabel !== "Pinned" && (
                <Box sx={{ px: 0.5, pt: 1 }}>
                  <Typography
                    variant="caption"
                    sx={{
                      textTransform: "uppercase",
                      fontWeight: 800,
                      letterSpacing: 0.8,
                      fontSize: "0.7rem",
                      color: isDark
                        ? "rgba(255,255,255,0.45)"
                        : "rgba(0,0,0,0.45)",
                    }}
                  >
                    Notes
                  </Typography>
                </Box>
              )}

            {unpinnedNotes.map((note) => {
              const isActive = activeNoteId === note.id;
              const dateStr = formatNoteDate(note.createdAt);
              const snippet = cleanMarkdownSnippet(note.content);

              return (
                <NoteListItemCard
                  key={note.id}
                  note={note}
                  isActive={isActive}
                  dateStr={dateStr}
                  snippet={snippet}
                  isDark={isDark}
                  mode={mode}
                  onClick={() => handleCardClick(note)}
                />
              );
            })}
          </>
        )}
      </Box>
    </Box>
  );
};

// Sub-component for individual note item in the list
const NoteListItemCard = ({
  note,
  isActive,
  dateStr,
  isDark,
  mode = "dark",
  onClick,
}) => {
  const wordCount = useMemo(() => {
    if (!note.content?.trim()) return 0;
    return note.content.trim().split(/\s+/).filter(Boolean).length;
  }, [note.content]);

  return (
    <Box
      onClick={onClick}
      sx={{
        borderRadius: 4.5,
        p: 1.8,
        minHeight: 88,
        cursor: "pointer",
        position: "relative",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        gap: 0.8,
        transition: "all 0.18s cubic-bezier(0.16, 1, 0.3, 1)",
        // Monolithic B/W Theme: Active vs Inactive
        background: isActive
          ? isDark
            ? "rgba(255, 255, 255, 0.08)"
            : "rgba(0, 0, 0, 0.06)"
          : isDark
          ? "rgba(255, 255, 255, 0.02)"
          : "rgba(0, 0, 0, 0.015)",
        border: `1px solid ${
          isActive
            ? isDark
              ? "rgba(255, 255, 255, 0.16)"
              : "rgba(0, 0, 0, 0.12)"
            : isDark
            ? "rgba(255, 255, 255, 0.04)"
            : "rgba(0, 0, 0, 0.04)"
        }`,
        boxShadow: isActive
          ? isDark
            ? "0 8px 24px -4px rgba(0, 0, 0, 0.6), inset 0 1px 1px rgba(255, 255, 255, 0.14)"
            : "0 8px 24px -4px rgba(0, 0, 0, 0.06), inset 0 1px 1px rgba(255, 255, 255, 0.9)"
          : "none",
        "&:hover": {
          background: isActive
            ? isDark
              ? "rgba(255, 255, 255, 0.11)"
              : "rgba(0, 0, 0, 0.08)"
            : isDark
            ? "rgba(255, 255, 255, 0.05)"
            : "rgba(0, 0, 0, 0.035)",
          border: `1px solid ${
            isActive
              ? isDark
                ? "rgba(255, 255, 255, 0.22)"
                : "rgba(0, 0, 0, 0.18)"
              : isDark
              ? "rgba(255, 255, 255, 0.09)"
              : "rgba(0, 0, 0, 0.08)"
          }`,
          transform: "translateY(-1.5px)",
        },
        "&:active": {
          transform: "scale(0.985)",
        },
      }}
    >
      {/* Title & Pin Icon */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 1,
          pl: isActive ? 0.6 : 0,
        }}
      >
        <Typography
          variant="body2"
          fontWeight={isActive ? 800 : 700}
          sx={{
            color: isDark ? "#ffffff" : "#0f172a",
            fontSize: "0.88rem",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            flex: 1,
            letterSpacing: "-0.01em",
          }}
        >
          {note.title?.trim() || "Untitled Note"}
        </Typography>

        {note.pinned && (
          <PushPinIcon
            sx={{
              fontSize: 14,
              color: isDark ? "#ffffff" : "#000000",
              opacity: 0.85,
              transform: "rotate(45deg)",
              flexShrink: 0,
            }}
          />
        )}
      </Box>

      {/* Real Rich Formatted Note Preview (B/W Monolithic Theme) */}
      {note.content?.trim() ? (
        <Box
          sx={{
            maxHeight: 74,
            overflow: "hidden",
            pointerEvents: "none",
            position: "relative",
            my: 0.3,
            opacity: isDark ? 0.82 : 0.88,
            maskImage: "linear-gradient(to bottom, black 60%, transparent 100%)",
            WebkitMaskImage: "linear-gradient(to bottom, black 60%, transparent 100%)",
            "& *": {
              userSelect: "none",
            },
            "& p": {
              fontSize: "0.76rem !important",
              lineHeight: "1.4 !important",
              mb: "2px !important",
              wordBreak: "break-word",
              color: isDark ? "rgba(255, 255, 255, 0.65)" : "rgba(0, 0, 0, 0.65)",
            },
            "& h1, & h2, & h3, & h4": {
              fontSize: "0.82rem !important",
              fontWeight: "750 !important",
              my: "1px !important",
              color: isDark ? "#ffffff" : "#0f172a",
            },
            "& li": {
              fontSize: "0.75rem !important",
              mb: "1px !important",
              color: isDark ? "rgba(255, 255, 255, 0.65)" : "rgba(0, 0, 0, 0.65)",
            },
            "& pre, & code": {
              fontSize: "0.7rem !important",
            },
            "& table": {
              fontSize: "0.7rem !important",
              my: "2px !important",
            },
          }}
        >
          <BunkMarkdownRenderer content={note.content} mode={mode} compact={true} />
        </Box>
      ) : (
        <Typography
          variant="caption"
          sx={{
            color: isDark ? "rgba(255, 255, 255, 0.32)" : "rgba(0, 0, 0, 0.35)",
            fontSize: "0.74rem",
            fontStyle: "italic",
            display: "block",
            my: 0.4,
            pl: isActive ? 0.6 : 0,
          }}
        >
          Empty note
        </Typography>
      )}

      {/* Footer: Details Preview (Words & Reading Time, Date, Badges) */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mt: 0.2,
          pl: isActive ? 0.6 : 0,
        }}
      >
        <Typography
          variant="caption"
          sx={{
            color: isDark ? "rgba(255, 255, 255, 0.45)" : "rgba(0, 0, 0, 0.45)",
            fontWeight: 600,
            fontSize: "0.72rem",
          }}
        >
          {wordCount > 0 ? `${wordCount} words` : (dateStr || "Note")}
        </Typography>

        {wordCount > 0 && dateStr && (
          <Typography
            variant="caption"
            sx={{
              color: isDark ? "rgba(255, 255, 255, 0.4)" : "rgba(0, 0, 0, 0.4)",
              fontWeight: 600,
              fontSize: "0.72rem",
            }}
          >
            {dateStr}
          </Typography>
        )}

        <Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap", alignItems: "center" }}>
          {note.tripTitle && (
            <Chip
              icon={<FlightTakeoffIcon sx={{ fontSize: "11px !important", color: isDark ? "#ffffff" : "#000000" }} />}
              label={note.tripTitle}
              size="small"
              sx={{
                height: 19,
                fontSize: "0.68rem",
                fontWeight: 700,
                borderRadius: 2,
                px: 0.3,
                background: isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.04)",
                color: isDark ? "rgba(255, 255, 255, 0.8)" : "rgba(0, 0, 0, 0.75)",
                border: `1px solid ${isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.08)"}`,
                "& .MuiChip-label": { px: 0.6 },
              }}
            />
          )}
          {note.labels && note.labels.length > 0 && (
            note.labels.slice(0, 2).map((lbl) => (
              <Chip
                key={lbl}
                label={lbl}
                size="small"
                sx={{
                  height: 19,
                  fontSize: "0.68rem",
                  fontWeight: 600,
                  borderRadius: 2,
                  px: 0.3,
                  background: isDark
                    ? "rgba(255, 255, 255, 0.05)"
                    : "rgba(0, 0, 0, 0.035)",
                  color: isDark
                    ? "rgba(255, 255, 255, 0.7)"
                    : "rgba(0, 0, 0, 0.65)",
                  border: `1px solid ${
                    isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"
                  }`,
                  "& .MuiChip-label": { px: 0.7 },
                }}
              />
            ))
          )}
          {note.labels && note.labels.length > 2 && (
            <Typography
              variant="caption"
              sx={{
                color: isDark
                  ? "rgba(255, 255, 255, 0.4)"
                  : "rgba(0, 0, 0, 0.4)",
                fontSize: "0.68rem",
                fontWeight: 600,
              }}
            >
              +{note.labels.length - 2}
            </Typography>
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default NotesDesktopSidebar;

