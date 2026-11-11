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
        width: { md: 320, lg: 360 },
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        gap: 2,
        position: "sticky",
        top: 24,
        maxHeight: "calc(100vh - 48px)",
        borderRadius: 6,
        p: 2.5,
        // Fluid, soft glassmorphism with ZERO harsh borders
        background: isDark
          ? "linear-gradient(135deg, rgba(255, 255, 255, 0.035) 0%, rgba(255, 255, 255, 0.015) 100%)"
          : "linear-gradient(135deg, rgba(0, 0, 0, 0.025) 0%, rgba(0, 0, 0, 0.01) 100%)",
        backdropFilter: "blur(24px)",
        WebkitBackdropFilter: "blur(24px)",
        boxShadow: isDark
          ? "0 12px 40px -10px rgba(0, 0, 0, 0.5), inset 0 1px 1px rgba(255, 255, 255, 0.08)"
          : "0 12px 40px -10px rgba(0, 0, 0, 0.06), inset 0 1px 1px rgba(255, 255, 255, 0.9)",
        border: "none",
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
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
          {showBackToGrid && (
            <Tooltip title="View all in Grid">
              <IconButton
                size="small"
                onClick={() => navigate("/notes")}
                sx={{
                  color: isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.65)",
                  background: isDark
                    ? "rgba(255,255,255,0.06)"
                    : "rgba(0,0,0,0.04)",
                  borderRadius: 3,
                  p: 0.8,
                  "&:hover": {
                    background: isDark
                      ? "rgba(255,255,255,0.12)"
                      : "rgba(0,0,0,0.08)",
                  },
                }}
              >
                <GridViewIcon sx={{ fontSize: 18 }} />
              </IconButton>
            </Tooltip>
          )}

          <Typography
            variant="h6"
            fontWeight={800}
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
          onClick={handleCreateNewClick}
          startIcon={<AddIcon sx={{ fontSize: 18 }} />}
          size="small"
          sx={{
            borderRadius: 5,
            px: 1.8,
            py: 0.7,
            textTransform: "none",
            fontWeight: 700,
            fontSize: "0.82rem",
            background: isCreatingNew
              ? isDark
                ? "#ffffff"
                : "#0f172a"
              : isDark
              ? "rgba(255, 255, 255, 0.1)"
              : "rgba(15, 23, 42, 0.08)",
            color: isCreatingNew
              ? isDark
                ? "#000000"
                : "#ffffff"
              : isDark
              ? "#ffffff"
              : "#0f172a",
            boxShadow: isCreatingNew
              ? "0 4px 14px rgba(0, 0, 0, 0.2)"
              : "none",
            transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
            "&:hover": {
              background: isDark ? "#ffffff" : "#0f172a",
              color: isDark ? "#000000" : "#ffffff",
              transform: "translateY(-1px)",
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
          "& .MuiOutlinedInput-root": {
            borderRadius: 4,
            height: 38,
            backgroundColor: isDark
              ? "rgba(0, 0, 0, 0.25)"
              : "rgba(255, 255, 255, 0.65)",
            boxShadow: isDark
              ? "inset 0 1px 2px rgba(255, 255, 255, 0.06)"
              : "inset 0 1px 2px rgba(0, 0, 0, 0.04)",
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
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": { display: "none" },
          py: 0.3,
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
                    ? "rgba(255, 255, 255, 0.18)"
                    : "rgba(15, 23, 42, 0.12)"
                  : isDark
                  ? "rgba(255, 255, 255, 0.04)"
                  : "rgba(0, 0, 0, 0.03)",
                color: isSelected
                  ? isDark
                    ? "#ffffff"
                    : "#0f172a"
                  : isDark
                  ? "rgba(255, 255, 255, 0.65)"
                  : "rgba(0, 0, 0, 0.6)",
                border: "none",
                transition: "all 0.15s ease",
                "&:hover": {
                  background: isDark
                    ? "rgba(255, 255, 255, 0.1)"
                    : "rgba(0, 0, 0, 0.06)",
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
          overflowY: "auto",
          pr: 0.5,
          display: "flex",
          flexDirection: "column",
          gap: 1.2,
          scrollbarWidth: "thin",
          scrollbarColor: isDark
            ? "rgba(255,255,255,0.12) transparent"
            : "rgba(0,0,0,0.12) transparent",
          "&::-webkit-scrollbar": { width: 5 },
          "&::-webkit-scrollbar-thumb": {
            backgroundColor: isDark
              ? "rgba(255,255,255,0.12)"
              : "rgba(0,0,0,0.12)",
            borderRadius: 10,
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
                  <PushPinIcon sx={{ fontSize: 12, transform: "rotate(45deg)" }} />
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
  snippet,
  isDark,
  onClick,
}) => {
  const wordCount = useMemo(() => {
    if (!note.content?.trim()) return 0;
    return note.content.trim().split(/\s+/).filter(Boolean).length;
  }, [note.content]);

  const readingTime = Math.max(1, Math.ceil(wordCount / 200));

  return (
    <Box
      onClick={onClick}
      sx={{
        borderRadius: 4.5,
        p: 1.8,
        cursor: "pointer",
        position: "relative",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        gap: 0.8,
        transition: "all 0.18s cubic-bezier(0.4, 0, 0.2, 1)",
        // Active vs Inactive styling - NO HARSH BORDERS
        background: isActive
          ? isDark
            ? "linear-gradient(135deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.07) 100%)"
            : "linear-gradient(135deg, rgba(15, 23, 42, 0.08) 0%, rgba(15, 23, 42, 0.04) 100%)"
          : isDark
          ? "rgba(255, 255, 255, 0.025)"
          : "rgba(0, 0, 0, 0.015)",
        boxShadow: isActive
          ? isDark
            ? "0 6px 20px rgba(0, 0, 0, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.15)"
            : "0 6px 20px rgba(0, 0, 0, 0.05), inset 0 1px 1px rgba(255, 255, 255, 0.9)"
          : "none",
        border: "none",
        "&:hover": {
          background: isActive
            ? isDark
              ? "rgba(255, 255, 255, 0.14)"
              : "rgba(15, 23, 42, 0.1)"
            : isDark
            ? "rgba(255, 255, 255, 0.06)"
            : "rgba(0, 0, 0, 0.04)",
          transform: "translateY(-1px)",
        },
      }}
    >
      {/* Active Accent Left Indicator Strip */}
      {isActive && (
        <Box
          sx={{
            position: "absolute",
            left: 0,
            top: 10,
            bottom: 10,
            width: 3.5,
            borderRadius: "0 4px 4px 0",
            backgroundColor: isDark ? "#ffffff" : "#0f172a",
          }}
        />
      )}

      {/* Title & Pin Icon */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 1,
          pl: isActive ? 0.8 : 0,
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
          }}
        >
          {note.title?.trim() || "Untitled Note"}
        </Typography>

        {note.pinned && (
          <PushPinIcon
            sx={{
              fontSize: 14,
              color: isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.6)",
              transform: "rotate(45deg)",
              flexShrink: 0,
            }}
          />
        )}
      </Box>

      {/* Snippet */}
      <Typography
        variant="caption"
        sx={{
          color: isDark ? "rgba(255, 255, 255, 0.55)" : "rgba(0, 0, 0, 0.55)",
          fontSize: "0.78rem",
          lineHeight: 1.45,
          overflow: "hidden",
          textOverflow: "ellipsis",
          display: "-webkit-box",
          WebkitLineClamp: 2,
          WebkitBoxOrient: "vertical",
          pl: isActive ? 0.8 : 0,
        }}
      >
        {snippet || "No additional text"}
      </Typography>

      {/* Footer: Details Preview (Words & Reading Time, Date) */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          mt: 0.3,
          pl: isActive ? 0.8 : 0,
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
          {wordCount > 0 ? `${wordCount} words • ${readingTime}m read` : dateStr}
        </Typography>

        <Typography
          variant="caption"
          sx={{
            color: isDark ? "rgba(255, 255, 255, 0.4)" : "rgba(0, 0, 0, 0.4)",
            fontWeight: 600,
            fontSize: "0.72rem",
          }}
        >
          {wordCount > 0 ? dateStr : ""}
        </Typography>

        {note.labels && note.labels.length > 0 && (
          <Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap" }}>
            {note.labels.slice(0, 2).map((lbl) => (
              <Chip
                key={lbl}
                label={lbl}
                size="small"
                sx={{
                  height: 18,
                  fontSize: "0.68rem",
                  fontWeight: 600,
                  borderRadius: 2,
                  px: 0.3,
                  background: isDark
                    ? "rgba(255, 255, 255, 0.08)"
                    : "rgba(0, 0, 0, 0.05)",
                  color: isDark
                    ? "rgba(255, 255, 255, 0.65)"
                    : "rgba(0, 0, 0, 0.65)",
                  border: "none",
                  "& .MuiChip-label": { px: 0.8 },
                }}
              />
            ))}
            {note.labels.length > 2 && (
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
        )}
      </Box>
    </Box>
  );
};

export default NotesDesktopSidebar;

