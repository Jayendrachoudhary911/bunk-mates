// src/notes_components/FloatingNoteEditor.jsx
import React, { useState, useMemo, useRef } from "react";
import {
  Box,
  Typography,
  IconButton,
  TextField,
  Tooltip,
  useTheme,
  useMediaQuery,
  Chip,
  CircularProgress,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import RemoveIcon from "@mui/icons-material/Remove";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import FormatBoldIcon from "@mui/icons-material/FormatBold";
import FormatItalicIcon from "@mui/icons-material/FormatItalic";
import FormatStrikethroughIcon from "@mui/icons-material/FormatStrikethrough";
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted";
import CheckBoxOutlinedIcon from "@mui/icons-material/CheckBoxOutlined";
import FormatQuoteIcon from "@mui/icons-material/FormatQuote";
import CodeIcon from "@mui/icons-material/Code";
import FunctionsIcon from "@mui/icons-material/Functions";
import TipsAndUpdatesOutlinedIcon from "@mui/icons-material/TipsAndUpdatesOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import FlightTakeoffIcon from "@mui/icons-material/FlightTakeoff";
import SyncIcon from "@mui/icons-material/Sync";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import StickyNote2OutlinedIcon from "@mui/icons-material/StickyNote2Outlined";

import { storage, auth } from "../firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { useLocation } from "react-router-dom";
import BunkMarkdownRenderer from "./BunkMarkdownRenderer";
import BunkTipTapEditor from "./BunkTipTapEditor";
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
    fontStyle,
    tripId,
    tripTitle,
    autoSaveStatus,
    openFloatingNote,
    closeFloatingNote,
    toggleCollapse,
    maximizeToWorkspace,
    updateNoteFields,
  } = useFloatingNote();

  const [viewMode, setViewMode] = useState("write"); // "write" | "preview"
  const [uploadingImage, setUploadingImage] = useState(false);
  const contentInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const tiptapEditorRef = useRef(null);

  const wordCount = useMemo(() => {
    if (!content.trim()) return 0;
    return content.trim().split(/\s+/).filter(Boolean).length;
  }, [content]);

  const location = useLocation();

  // Strictly hidden on mobile, on any route starting with /notes, or when closed
  if (!isOpen || !isDesktop || location.pathname.startsWith("/notes")) {
    return null;
  }

  const uploadImageFile = async (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    try {
      setUploadingImage(true);
      const user = auth.currentUser;
      const uid = user ? user.uid : "anonymous";
      const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
      const storageRef = ref(storage, `notes_media/${uid}/quick_${Date.now()}_${sanitizedName}`);
      await uploadBytes(storageRef, file);
      const downloadUrl = await getDownloadURL(storageRef);

      const cleanName = file.name.replace(/\.[^/.]+$/, "") || "Image";
      if (tiptapEditorRef.current) {
        tiptapEditorRef.current.chain().focus().setImage({ src: downloadUrl, alt: cleanName }).run();
      } else {
        const textarea = contentInputRef.current;
        const start = textarea ? textarea.selectionStart : content.length;
        const end = textarea ? textarea.selectionEnd : content.length;
        const mdImage = `\n![${cleanName}](${downloadUrl})\n`;
        const nextContent = content.slice(0, start) + mdImage + content.slice(end);
        updateNoteFields({ content: nextContent });
      }
    } catch (err) {
      console.error("Failed to upload quick note image:", err);
    } finally {
      setUploadingImage(false);
    }
  };

  const handlePaste = (e) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf("image") !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          uploadImageFile(file);
          return;
        }
      }
    }
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadImageFile(file);
    }
    e.target.value = "";
  };

  const applyFormat = (format) => {
    if (tiptapEditorRef.current && viewMode === "write") {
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
        case "math":
          editor.chain().focus().insertContent("\n$$\nE = mc^2\n$$\n").run();
          return;
        case "listBulleted":
          editor.chain().focus().toggleBulletList().run();
          return;
        case "taskList":
          editor.chain().focus().toggleTaskList().run();
          return;
        case "quote":
          editor.chain().focus().toggleBlockquote().run();
          return;
        case "calloutTip":
          editor.chain().focus().insertContent("\n> [!TIP]\n> ").run();
          return;
        case "calloutBunk":
          editor.chain().focus().insertContent("\n> [!BUNK]\n> ").run();
          return;
        default:
          break;
      }
    }

    const textarea = contentInputRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart || 0;
    const end = textarea.selectionEnd || 0;
    const before = content.slice(0, start);
    const selected = content.slice(start, end);
    const after = content.slice(end);

    const toggleWrap = (prefix, suffix, defaultPlaceholder) => {
      if (before.endsWith(prefix) && after.startsWith(suffix)) {
        return {
          nextContent: before.slice(0, before.length - prefix.length) + selected + after.slice(suffix.length),
          cursorStart: start - prefix.length,
          cursorEnd: end - prefix.length,
        };
      }
      if (selected.startsWith(prefix) && selected.endsWith(suffix) && selected.length >= prefix.length + suffix.length) {
        const unwrapped = selected.slice(prefix.length, selected.length - suffix.length);
        return {
          nextContent: before + unwrapped + after,
          cursorStart: start,
          cursorEnd: start + unwrapped.length,
        };
      }
      const text = selected || defaultPlaceholder;
      const wrapped = `${prefix}${text}${suffix}`;
      return {
        nextContent: before + wrapped + after,
        cursorStart: start + prefix.length,
        cursorEnd: start + prefix.length + text.length,
      };
    };

    let result;
    switch (format) {
      case "bold":
        result = toggleWrap("**", "**", "bold text");
        break;
      case "italic":
        result = toggleWrap("*", "*", "italic text");
        break;
      case "strikethrough":
        result = toggleWrap("~~", "~~", "strikethrough");
        break;
      case "code":
        result = toggleWrap("`", "`", "code");
        break;
      case "math":
        result = toggleWrap("$$\n", "\n$$", "E = mc^2");
        break;
      case "listBulleted": {
        const item = selected
          ? selected.split("\n").map((l) => (l.startsWith("- ") ? l : `- ${l}`)).join("\n")
          : "- List item";
        result = {
          nextContent: before + (before.endsWith("\n") || !before ? "" : "\n") + item + after,
          cursorStart: start,
          cursorEnd: start + item.length,
        };
        break;
      }
      case "taskList": {
        const item = selected
          ? selected.split("\n").map((l) => (l.startsWith("- [ ] ") || l.startsWith("- [x] ") ? l : `- [ ] ${l}`)).join("\n")
          : "- [ ] Task item";
        result = {
          nextContent: before + (before.endsWith("\n") || !before ? "" : "\n") + item + after,
          cursorStart: start,
          cursorEnd: start + item.length,
        };
        break;
      }
      case "quote":
        result = {
          nextContent: before + (before.endsWith("\n") || !before ? "" : "\n") + `> ${selected || "Quote"}\n` + after,
          cursorStart: start,
          cursorEnd: start + 2 + (selected || "Quote").length,
        };
        break;
      case "calloutTip":
        result = {
          nextContent: before + `\n> [!TIP]\n> ${selected || "Important study tip or key formula"}\n` + after,
          cursorStart: start,
          cursorEnd: start + 12 + (selected || "Important study tip or key formula").length,
        };
        break;
      case "calloutBunk":
        result = {
          nextContent: before + `\n> [!BUNK]\n> ${selected || "Bunk plan / attendance reminder"}\n` + after,
          cursorStart: start,
          cursorEnd: start + 13 + (selected || "Bunk plan / attendance reminder").length,
        };
        break;
      default:
        return;
    }

    if (result) {
      updateNoteFields({ content: result.nextContent });
      requestAnimationFrame(() => {
        textarea.focus();
        textarea.setSelectionRange(result.cursorStart, result.cursorEnd);
      });
    }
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
          width: 320,
          height: 48,
          borderRadius: 6,
          px: 1.8,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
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
        width: 440,
        height: 540,
        maxHeight: "calc(100vh - 48px)",
        borderRadius: 5,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        background: isDark
          ? "linear-gradient(135deg, rgba(24, 24, 27, 0.94) 0%, rgba(15, 15, 18, 0.98) 100%)"
          : "linear-gradient(135deg, rgba(255, 255, 255, 0.94) 0%, rgba(248, 250, 252, 0.98) 100%)",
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
          p: 1.4,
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

        {/* Action Controls: Preview Toggle, Minimize, Maximize, Close */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
          <Tooltip title={viewMode === "write" ? "Switch to Preview (GFM & Math)" : "Switch to Write Mode"}>
            <IconButton
              size="small"
              onClick={() => setViewMode((prev) => (prev === "write" ? "preview" : "write"))}
              sx={{
                p: 0.6,
                bgcolor: viewMode === "preview" ? (isDark ? "rgba(56, 189, 248, 0.2)" : "rgba(2, 132, 199, 0.15)") : "transparent",
                color: viewMode === "preview" ? (isDark ? "#38bdf8" : "#0284c7") : (isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.65)"),
                "&:hover": {
                  background: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.06)",
                },
              }}
            >
              {viewMode === "write" ? (
                <VisibilityOutlinedIcon sx={{ fontSize: 16 }} />
              ) : (
                <EditOutlinedIcon sx={{ fontSize: 16 }} />
              )}
            </IconButton>
          </Tooltip>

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
      <Box sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
        <TextField
          placeholder="Note title..."
          value={title}
          onChange={(e) => updateNoteFields({ title: e.target.value })}
          fullWidth
          variant="standard"
          InputProps={{
            disableUnderline: true,
            sx: {
              fontSize: "1.2rem",
              fontWeight: 800,
              color: isDark ? "#ffffff" : "#0f172a",
              "& input::placeholder": { opacity: 0.4 },
            },
          }}
        />
      </Box>

      {/* ── Quick Formatting Bar in a Single Row ── */}
      {viewMode === "write" && (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.4,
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
          <Tooltip title="Strikethrough">
            <IconButton size="small" onClick={() => applyFormat("strikethrough")} sx={{ p: 0.6 }}>
              <FormatStrikethroughIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Inline Code">
            <IconButton size="small" onClick={() => applyFormat("code")} sx={{ p: 0.6 }}>
              <CodeIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="LaTeX Math Formula ($$)">
            <IconButton size="small" onClick={() => applyFormat("math")} sx={{ p: 0.6 }}>
              <FunctionsIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Interactive Checklist (- [ ])">
            <IconButton size="small" onClick={() => applyFormat("taskList")} sx={{ p: 0.6 }}>
              <CheckBoxOutlinedIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Bullet List (-)">
            <IconButton size="small" onClick={() => applyFormat("listBulleted")} sx={{ p: 0.6 }}>
              <FormatListBulletedIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Quote">
            <IconButton size="small" onClick={() => applyFormat("quote")} sx={{ p: 0.6 }}>
              <FormatQuoteIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Study Tip Callout (> [!TIP])">
            <IconButton size="small" onClick={() => applyFormat("calloutTip")} sx={{ p: 0.6 }}>
              <TipsAndUpdatesOutlinedIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Upload Image or Paste (Ctrl+V)">
            <IconButton
              size="small"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingImage}
              sx={{ p: 0.6 }}
            >
              {uploadingImage ? <CircularProgress size={14} /> : <ImageOutlinedIcon sx={{ fontSize: 16 }} />}
            </IconButton>
          </Tooltip>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileInputChange}
            accept="image/*"
            style={{ display: "none" }}
          />
        </Box>
      )}

      {/* ── Note Content Area (Write or Rendered Preview) ── */}
      {viewMode === "preview" ? (
        <Box
          sx={{
            flex: 1,
            px: 2,
            py: 1,
            overflowY: "auto",
            "&::-webkit-scrollbar": { width: 5 },
            "&::-webkit-scrollbar-thumb": {
              backgroundColor: isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.15)",
              borderRadius: 3,
            },
          }}
        >
          {content.trim() ? (
            <BunkMarkdownRenderer
              content={content}
              onContentChange={(newMd) => updateNoteFields({ content: newMd })}
              isDark={isDark}
              fontStyle={fontStyle || "sans"}
              enableChecklistToggle={true}
            />
          ) : (
            <Typography
              variant="body2"
              sx={{
                color: isDark ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.4)",
                fontStyle: "italic",
                mt: 3,
                textAlign: "center",
              }}
            >
              Nothing to preview yet. Switch to write mode to start taking notes.
            </Typography>
          )}
        </Box>
      ) : (
        <Box
          sx={{
            flex: 1,
            px: 2,
            py: 1,
            display: "flex",
            flexDirection: "column",
            overflowY: "auto",
            position: "relative",
          }}
        >
          {uploadingImage && (
            <Box
              sx={{
                position: "absolute",
                top: 8,
                right: 16,
                zIndex: 10,
                display: "flex",
                alignItems: "center",
                gap: 0.8,
                px: 1.2,
                py: 0.4,
                borderRadius: 2,
                bgcolor: isDark ? "rgba(0,0,0,0.7)" : "rgba(255,255,255,0.85)",
                backdropFilter: "blur(4px)",
              }}
            >
              <CircularProgress size={12} />
              <Typography variant="caption" sx={{ fontSize: "0.7rem", fontWeight: 700 }}>
                Uploading image...
              </Typography>
            </Box>
          )}
          <BunkTipTapEditor
            initialContent={content}
            onChange={(newMd) => updateNoteFields({ content: newMd })}
            isDark={isDark}
            fontStyle={fontStyle || "sans"}
            editorRef={tiptapEditorRef}
            minHeight="280px"
          />
        </Box>
      )}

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

        <Box sx={{ display: "flex", gap: 0.5, overflowX: "auto", alignItems: "center" }}>
          {tripTitle && (
            <Chip
              icon={<FlightTakeoffIcon sx={{ fontSize: 11, color: isDark ? "#38bdf8" : "#0284c7" }} />}
              label={tripTitle}
              size="small"
              sx={{
                height: 20,
                fontSize: "0.68rem",
                fontWeight: 700,
                borderRadius: 2,
                background: isDark ? "rgba(56, 189, 248, 0.15)" : "rgba(2, 132, 199, 0.12)",
                color: isDark ? "#38bdf8" : "#0284c7",
                border: "none",
              }}
            />
          )}
          {labels && labels.length > 0 && (
            labels.slice(0, 2).map((l) => (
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
            ))
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default FloatingNoteEditor;
