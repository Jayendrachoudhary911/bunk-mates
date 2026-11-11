// src/notes_components/FloatingNoteEditor.jsx
import React, { useMemo, useRef } from "react";
import {
  Box,
  Typography,
  IconButton,
  TextField,
  Tooltip,
  useTheme,
  useMediaQuery,
  Chip,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import RemoveIcon from "@mui/icons-material/Remove";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import FormatBoldIcon from "@mui/icons-material/FormatBold";
import FormatItalicIcon from "@mui/icons-material/FormatItalic";
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted";
import CheckBoxOutlinedIcon from "@mui/icons-material/CheckBoxOutlined";
import FormatQuoteIcon from "@mui/icons-material/FormatQuote";
import CodeIcon from "@mui/icons-material/Code";
import SyncIcon from "@mui/icons-material/Sync";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import StickyNote2OutlinedIcon from "@mui/icons-material/StickyNote2Outlined";

import { useFloatingNote } from "../contexts/FloatingNoteContext";
import { useThemeToggle } from "../contexts/ThemeToggleContext";

const FloatingNoteEditor = () => {
  const muiTheme = useTheme();
  const isDesktop = useMediaQuery(muiTheme.breakpoints.up("md"));
  const { mode } = useThemeToggle();
  const isDark = mode === "dark";

  const {
    isOpen,
    isCollapsed,
    title,
    content,
    labels,
    autoSaveStatus,
    closeFloatingNote,
    toggleCollapse,
    maximizeToWorkspace,
    updateNoteFields,
  } = useFloatingNote();

  const contentInputRef = useRef(null);

  const wordCount = useMemo(() => {
    if (!content.trim()) return 0;
    return content.trim().split(/\s+/).filter(Boolean).length;
  }, [content]);

  // If closed or on mobile, do not render
  if (!isOpen || !isDesktop) {
    return null;
  }

  const applyFormat = (format) => {
    const textarea = contentInputRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart || 0;
    const end = textarea.selectionEnd || 0;
    const before = content.slice(0, start);
    const selected = content.slice(start, end);
    const after = content.slice(end);

    const formatMap = {
      bold: `**${selected || "bold text"}**`,
      italic: `*${selected || "italic text"}*`,
      code: `\`${selected || "code"}\``,
      listBulleted: `\n- ${selected || "List item"}`,
      taskList: `\n- [ ] ${selected || "Task item"}`,
      quote: `\n> ${selected || "Quote"}`,
    };

    const formatted = formatMap[format] || selected;
    const nextContent = before + formatted + after;
    updateNoteFields({ content: nextContent });

    requestAnimationFrame(() => {
      textarea.focus();
      const pos = before.length + formatted.length;
      textarea.setSelectionRange(pos, pos);
    });
  };

  // Collapsed Pill View
  if (isCollapsed) {
    return (
      <Box
        sx={{
          position: "fixed",
          bottom: 24,
          right: 28,
          zIndex: 1400,
          width: 300,
          height: 48,
          borderRadius: 6,
          px: 1.8,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          // Liquid glass styling without harsh borders
          background: isDark
            ? "linear-gradient(135deg, rgba(30, 30, 30, 0.85) 0%, rgba(20, 20, 20, 0.95) 100%)"
            : "linear-gradient(135deg, rgba(255, 255, 255, 0.88) 0%, rgba(245, 245, 245, 0.95) 100%)",
          backdropFilter: "blur(20px)",
          WebkitBackdropFilter: "blur(20px)",
          boxShadow: isDark
            ? "0 10px 30px rgba(0, 0, 0, 0.5), inset 0 1px 1px rgba(255, 255, 255, 0.12)"
            : "0 10px 30px rgba(0, 0, 0, 0.08), inset 0 1px 1px rgba(255, 255, 255, 0.9)",
          border: "none",
          transition: "all 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
          animation: "floatPillSlideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
          "@keyframes floatPillSlideUp": {
            "0%": { opacity: 0, transform: "translateY(20px)" },
            "100%": { opacity: 1, transform: "translateY(0)" },
          },
        }}
      >
        <Box
          onClick={toggleCollapse}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            cursor: "pointer",
            flex: 1,
            minWidth: 0,
          }}
        >
          <StickyNote2OutlinedIcon
            sx={{
              fontSize: 18,
              color: isDark ? "#ffffff" : "#0f172a",
              opacity: 0.8,
            }}
          />
          <Typography
            variant="body2"
            fontWeight={700}
            sx={{
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              color: isDark ? "#ffffff" : "#0f172a",
              fontSize: "0.85rem",
            }}
          >
            {title.trim() || "Quick Note"}
          </Typography>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
          <Tooltip title="Expand Note">
            <IconButton
              size="small"
              onClick={toggleCollapse}
              sx={{
                p: 0.6,
                color: isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.7)",
                "&:hover": {
                  background: isDark
                    ? "rgba(255,255,255,0.1)"
                    : "rgba(0,0,0,0.06)",
                },
              }}
            >
              <ExpandLessIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>

          <Tooltip title="Open in Full Workspace">
            <IconButton
              size="small"
              onClick={maximizeToWorkspace}
              sx={{
                p: 0.6,
                color: isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.7)",
                "&:hover": {
                  background: isDark
                    ? "rgba(255,255,255,0.1)"
                    : "rgba(0,0,0,0.06)",
                },
              }}
            >
              <OpenInFullIcon sx={{ fontSize: 15 }} />
            </IconButton>
          </Tooltip>

          <Tooltip title="Close Note">
            <IconButton
              size="small"
              onClick={closeFloatingNote}
              sx={{
                p: 0.6,
                color: isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.7)",
                "&:hover": {
                  background: "rgba(239, 68, 68, 0.15)",
                  color: "#ef4444",
                },
              }}
            >
              <CloseIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>
    );
  }

  // Expanded Floating Note Window
  return (
    <Box
      sx={{
        position: "fixed",
        bottom: 24,
        right: 28,
        zIndex: 1400,
        width: 420,
        height: 520,
        maxHeight: "calc(100vh - 48px)",
        borderRadius: 5,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        // Soft liquid glassmorphism without rigid borders
        background: isDark
          ? "linear-gradient(135deg, rgba(24, 24, 27, 0.92) 0%, rgba(15, 15, 18, 0.96) 100%)"
          : "linear-gradient(135deg, rgba(255, 255, 255, 0.92) 0%, rgba(248, 250, 252, 0.96) 100%)",
        backdropFilter: "blur(28px)",
        WebkitBackdropFilter: "blur(28px)",
        boxShadow: isDark
          ? "0 20px 50px -10px rgba(0, 0, 0, 0.7), inset 0 1px 1px rgba(255, 255, 255, 0.14)"
          : "0 20px 50px -10px rgba(0, 0, 0, 0.12), inset 0 1px 1px rgba(255, 255, 255, 0.95)",
        border: "none",
        transition: "all 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
        animation: "floatWindowPop 0.28s cubic-bezier(0.16, 1, 0.3, 1)",
        "@keyframes floatWindowPop": {
          "0%": { opacity: 0, transform: "scale(0.92) translateY(30px)" },
          "100%": { opacity: 1, transform: "scale(1) translateY(0)" },
        },
      }}
    >
      {/* ── Floating Header ── */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          p: 1.5,
          px: 2,
          borderBottom: isDark
            ? "1px solid rgba(255, 255, 255, 0.05)"
            : "1px solid rgba(0, 0, 0, 0.05)",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <StickyNote2OutlinedIcon
            sx={{
              fontSize: 19,
              color: isDark ? "#ffffff" : "#0f172a",
              opacity: 0.85,
            }}
          />
          <Typography
            variant="subtitle2"
            fontWeight={800}
            sx={{ color: isDark ? "#ffffff" : "#0f172a", fontSize: "0.88rem" }}
          >
            Quick Note
          </Typography>

          {/* Auto-save status */}
          <Box sx={{ ml: 1 }}>
            {autoSaveStatus === "saving" ? (
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.4 }}>
                <SyncIcon
                  sx={{
                    fontSize: 13,
                    color: muiTheme.palette.warning.main,
                    animation: "spin 1s linear infinite",
                    "@keyframes spin": {
                      "0%": { transform: "rotate(0deg)" },
                      "100%": { transform: "rotate(360deg)" },
                    },
                  }}
                />
                <Typography
                  variant="caption"
                  sx={{
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    color: muiTheme.palette.warning.main,
                  }}
                >
                  Saving
                </Typography>
              </Box>
            ) : autoSaveStatus === "saved" ? (
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.3 }}>
                <CheckCircleOutlineIcon
                  sx={{ fontSize: 13, color: muiTheme.palette.success.main }}
                />
                <Typography
                  variant="caption"
                  sx={{
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    color: muiTheme.palette.success.main,
                  }}
                >
                  Saved
                </Typography>
              </Box>
            ) : null}
          </Box>
        </Box>

        {/* Action Controls: Minimize, Maximize, Close */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
          <Tooltip title="Minimize to Pill">
            <IconButton
              size="small"
              onClick={toggleCollapse}
              sx={{
                p: 0.6,
                color: isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.65)",
                "&:hover": {
                  background: isDark
                    ? "rgba(255,255,255,0.1)"
                    : "rgba(0,0,0,0.06)",
                },
              }}
            >
              <RemoveIcon sx={{ fontSize: 17 }} />
            </IconButton>
          </Tooltip>

          <Tooltip title="Open in Full Workspace">
            <IconButton
              size="small"
              onClick={maximizeToWorkspace}
              sx={{
                p: 0.6,
                color: isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.65)",
                "&:hover": {
                  background: isDark
                    ? "rgba(255,255,255,0.1)"
                    : "rgba(0,0,0,0.06)",
                },
              }}
            >
              <OpenInFullIcon sx={{ fontSize: 14 }} />
            </IconButton>
          </Tooltip>

          <Tooltip title="Close Note">
            <IconButton
              size="small"
              onClick={closeFloatingNote}
              sx={{
                p: 0.6,
                color: isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.65)",
                "&:hover": {
                  background: "rgba(239, 68, 68, 0.15)",
                  color: "#ef4444",
                },
              }}
            >
              <CloseIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* ── Title Input ── */}
      <Box sx={{ px: 2, pt: 1.5 }}>
        <TextField
          placeholder="Note title..."
          value={title}
          onChange={(e) => updateNoteFields({ title: e.target.value })}
          fullWidth
          variant="standard"
          InputProps={{
            disableUnderline: true,
            sx: {
              fontSize: "1.25rem",
              fontWeight: 800,
              color: isDark ? "#ffffff" : "#0f172a",
              "& input::placeholder": { opacity: 0.4 },
            },
          }}
        />
      </Box>

      {/* ── Quick Formatting Bar in a Single Row ── */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 0.5,
          px: 1.5,
          py: 0.6,
          overflowX: "auto",
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": { display: "none" },
          background: isDark
            ? "rgba(255, 255, 255, 0.02)"
            : "rgba(0, 0, 0, 0.015)",
        }}
      >
        <Tooltip title="Bold">
          <IconButton size="small" onClick={() => applyFormat("bold")} sx={{ p: 0.6 }}>
            <FormatBoldIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Italic">
          <IconButton size="small" onClick={() => applyFormat("italic")} sx={{ p: 0.6 }}>
            <FormatItalicIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Code">
          <IconButton size="small" onClick={() => applyFormat("code")} sx={{ p: 0.6 }}>
            <CodeIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Bullet List">
          <IconButton size="small" onClick={() => applyFormat("listBulleted")} sx={{ p: 0.6 }}>
            <FormatListBulletedIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Checklist">
          <IconButton size="small" onClick={() => applyFormat("taskList")} sx={{ p: 0.6 }}>
            <CheckBoxOutlinedIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Quote">
          <IconButton size="small" onClick={() => applyFormat("quote")} sx={{ p: 0.6 }}>
            <FormatQuoteIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>
      </Box>

      {/* ── Note Content Area ── */}
      <Box
        sx={{
          flex: 1,
          px: 2,
          py: 1,
          display: "flex",
          flexDirection: "column",
          overflowY: "auto",
        }}
      >
        <TextField
          placeholder="Start writing notes..."
          value={content}
          onChange={(e) => updateNoteFields({ content: e.target.value })}
          inputRef={contentInputRef}
          fullWidth
          multiline
          minRows={10}
          variant="standard"
          InputProps={{
            disableUnderline: true,
            sx: {
              color: isDark ? "#f1f5f9" : "#1e293b",
              fontSize: "0.95rem",
              lineHeight: 1.6,
              alignItems: "flex-start",
              "& .MuiInputBase-input": { padding: 0 },
            },
          }}
        />
      </Box>

      {/* ── Footer Stats & Tags ── */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          px: 2,
          py: 1.2,
          borderTop: isDark
            ? "1px solid rgba(255, 255, 255, 0.05)"
            : "1px solid rgba(0, 0, 0, 0.05)",
          background: isDark
            ? "rgba(0, 0, 0, 0.2)"
            : "rgba(255, 255, 255, 0.4)",
        }}
      >
        <Typography
          variant="caption"
          sx={{
            color: isDark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.45)",
            fontWeight: 600,
            fontSize: "0.72rem",
          }}
        >
          {wordCount} {wordCount === 1 ? "word" : "words"}
        </Typography>

        {labels && labels.length > 0 && (
          <Box sx={{ display: "flex", gap: 0.5, overflowX: "auto" }}>
            {labels.slice(0, 2).map((l) => (
              <Chip
                key={l}
                label={l}
                size="small"
                sx={{
                  height: 20,
                  fontSize: "0.68rem",
                  fontWeight: 600,
                  borderRadius: 2,
                  background: isDark
                    ? "rgba(255, 255, 255, 0.08)"
                    : "rgba(0, 0, 0, 0.05)",
                  color: isDark
                    ? "rgba(255, 255, 255, 0.7)"
                    : "rgba(0, 0, 0, 0.7)",
                  border: "none",
                }}
              />
            ))}
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default FloatingNoteEditor;

