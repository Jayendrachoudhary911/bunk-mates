// src/notes_components/BunkMarkdownRenderer.jsx
import React, { useState, useMemo, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeRaw from "rehype-raw";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

import {
  Box,
  Typography,
  IconButton,
  Button,
  Tooltip,
  Dialog,
  DialogContent,
  Chip,
  Fade,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckIcon from "@mui/icons-material/Check";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import LightbulbOutlinedIcon from "@mui/icons-material/LightbulbOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import PriorityHighIcon from "@mui/icons-material/PriorityHigh";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import FlightTakeoffIcon from "@mui/icons-material/FlightTakeoff";
import CloseIcon from "@mui/icons-material/Close";

import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark, oneLight } from "react-syntax-highlighter/dist/esm/styles/prism";

export const FONT_MAP = {
  sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  serif: "Georgia, Cambria, 'Times New Roman', Times, serif",
  dyslexic: "'OpenDyslexic', 'Comic Sans MS', cursive, sans-serif",
  monospace: "'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace",
};

/**
 * Helper to toggle a task at taskIndex in markdown text
 */
export const toggleTaskInMarkdown = (markdownText, taskIndex) => {
  if (!markdownText) return markdownText;
  let idx = 0;
  const regex = /^([ \t]*[-*+]\s+\[)([ xX])(\].*)$/gm;
  return markdownText.replace(regex, (match, prefix, checkChar, rest) => {
    if (idx === taskIndex) {
      idx++;
      const newChar = checkChar.trim().toLowerCase() === "x" ? " " : "x";
      return `${prefix}${newChar}${rest}`;
    }
    idx++;
    return match;
  });
};

/**
 * Helper to append a new row to the target markdown table
 */
export const addRowToMarkdown = (rawContent, targetIdx) => {
  if (!rawContent) return rawContent;
  const tableRegex = /((?:^|\n)\|[^\n]+\|\r?\n\|[-: |]+\|\r?\n(?:\|[^\n]+\|\r?\n?)+)/g;
  let idx = 0;
  return rawContent.replace(tableRegex, (match) => {
    if (idx === targetIdx) {
      idx++;
      const lines = match.trim().split("\n");
      if (lines.length >= 2) {
        const cols = lines[1].split("|").filter((s) => s.trim().length > 0).length;
        const newRow = "| " + Array(cols).fill(" ").join(" | ") + " |";
        return (match.startsWith("\n") ? "\n" : "") + lines.concat(newRow).join("\n") + (match.endsWith("\n") ? "\n" : "");
      }
      return match;
    }
    idx++;
    return match;
  });
};

/**
 * Helper to append a new column to the target markdown table
 */
export const addColumnToMarkdown = (rawContent, targetIdx) => {
  if (!rawContent) return rawContent;
  const tableRegex = /((?:^|\n)\|[^\n]+\|\r?\n\|[-: |]+\|\r?\n(?:\|[^\n]+\|\r?\n?)+)/g;
  let idx = 0;
  return rawContent.replace(tableRegex, (match) => {
    if (idx === targetIdx) {
      idx++;
      const lines = match.trim().split("\n");
      if (lines.length >= 2) {
        const newLines = lines.map((line, lIdx) => {
          const trimmed = line.trim();
          if (!trimmed.startsWith("|")) return line;
          const body = trimmed.endsWith("|") ? trimmed.slice(1, -1) : trimmed.slice(1);
          if (lIdx === 0) return `| ${body} | New Column |`;
          if (lIdx === 1) return `| ${body} | --- |`;
          return `| ${body} |   |`;
        });
        return (match.startsWith("\n") ? "\n" : "") + newLines.join("\n") + (match.endsWith("\n") ? "\n" : "");
      }
      return match;
    }
    idx++;
    return match;
  });
};

/**
 * Extract outline (headings h1..h4) for Table of Contents
 */
export const extractOutline = (markdownText) => {
  if (!markdownText) return [];
  const lines = markdownText.split("\n");
  const outline = [];
  lines.forEach((line, index) => {
    const match = line.match(/^(#{1,4})\s+(.+)$/);
    if (match) {
      const level = match[1].length;
      const rawText = match[2].trim();
      const cleanText = rawText.replace(/[*_`]/g, "");
      const id = "heading-" + cleanText.toLowerCase().replace(/[^\w\s-]/g, "").replace(/\s+/g, "-") + `-${index}`;
      outline.push({ level, text: cleanText, id, lineIndex: index });
    }
  });
  return outline;
};

// Detect GitHub / Obsidian style alert callouts: > [!NOTE], > [!TIP], > [!WARNING], > [!IMPORTANT], > [!CAUTION], > [!EXAM], > [!BUNK]
const parseAlertBlock = (children) => {
  if (!children) return null;
  // Children might be array of elements or string
  let text = "";
  if (Array.isArray(children)) {
    const firstP = children[0];
    if (firstP?.props?.children) {
      const pKids = Array.isArray(firstP.props.children)
        ? firstP.props.children
        : [firstP.props.children];
      text = pKids.map((k) => (typeof k === "string" ? k : "")).join("");
    }
  }

  const match = text.match(/^\s*\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION|EXAM|BUNK)\]\s*(.*)/i);
  if (!match) return null;

  return {
    type: match[1].toUpperCase(),
    title: match[2].trim(),
  };
};

const ALERT_CONFIG = {
  NOTE: {
    label: "NOTE",
    icon: <InfoOutlinedIcon fontSize="small" />,
    color: "#3b82f6",
    bgDark: "rgba(59, 130, 246, 0.12)",
    bgLight: "rgba(59, 130, 246, 0.08)",
  },
  TIP: {
    label: "TIP",
    icon: <LightbulbOutlinedIcon fontSize="small" />,
    color: "#10b981",
    bgDark: "rgba(16, 185, 129, 0.12)",
    bgLight: "rgba(16, 185, 129, 0.08)",
  },
  WARNING: {
    label: "WARNING",
    icon: <WarningAmberOutlinedIcon fontSize="small" />,
    color: "#f59e0b",
    bgDark: "rgba(245, 158, 11, 0.12)",
    bgLight: "rgba(245, 158, 11, 0.08)",
  },
  IMPORTANT: {
    label: "IMPORTANT",
    icon: <PriorityHighIcon fontSize="small" />,
    color: "#ef4444",
    bgDark: "rgba(239, 68, 68, 0.12)",
    bgLight: "rgba(239, 68, 68, 0.08)",
  },
  CAUTION: {
    label: "CAUTION",
    icon: <PriorityHighIcon fontSize="small" />,
    color: "#ef4444",
    bgDark: "rgba(239, 68, 68, 0.12)",
    bgLight: "rgba(239, 68, 68, 0.08)",
  },
  EXAM: {
    label: "EXAM ALERT",
    icon: <SchoolOutlinedIcon fontSize="small" />,
    color: "#8b5cf6",
    bgDark: "rgba(139, 92, 246, 0.14)",
    bgLight: "rgba(139, 92, 246, 0.09)",
  },
  BUNK: {
    label: "BUNK PLAN",
    icon: <FlightTakeoffIcon fontSize="small" />,
    color: "#06b6d4",
    bgDark: "rgba(6, 182, 212, 0.14)",
    bgLight: "rgba(6, 182, 212, 0.09)",
  },
};

/**
 * Code Block with Language Tag, Line Numbers, and Copy Button
 */
const CodeBlock = ({ language, value, isDark }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const cleanLang = (language || "text").toLowerCase();

  return (
    <Box
      sx={{
        my: 2.2,
        borderRadius: 3.5,
        overflow: "hidden",
        border: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"}`,
        boxShadow: isDark
          ? "0 4px 20px rgba(0,0,0,0.4)"
          : "0 4px 16px rgba(0,0,0,0.05)",
        background: isDark ? "#12141a" : "#f8fafc",
      }}
    >
      {/* Code Header Bar */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          px: 2,
          py: 0.8,
          background: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
          borderBottom: `1px solid ${isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"}`,
        }}
      >
        <Chip
          label={cleanLang}
          size="small"
          sx={{
            height: 20,
            fontSize: "0.68rem",
            fontWeight: 700,
            letterSpacing: "0.04em",
            textTransform: "uppercase",
            borderRadius: 1.5,
            bgcolor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
            color: isDark ? "#93c5fd" : "#2563eb",
          }}
        />
        <Tooltip title={copied ? "Copied!" : "Copy code"}>
          <IconButton
            size="small"
            onClick={handleCopy}
            sx={{
              color: copied
                ? "#10b981"
                : isDark
                ? "rgba(255,255,255,0.6)"
                : "rgba(0,0,0,0.6)",
              transition: "all 0.2s ease",
              "&:hover": {
                color: isDark ? "#fff" : "#000",
                bgcolor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)",
              },
            }}
          >
            {copied ? (
              <CheckIcon sx={{ fontSize: 16 }} />
            ) : (
              <ContentCopyIcon sx={{ fontSize: 16 }} />
            )}
          </IconButton>
        </Tooltip>
      </Box>

      {/* Syntax Highlighting Canvas */}
      <Box sx={{ fontSize: "0.88rem", fontFamily: "monospace", overflowX: "auto" }}>
        <SyntaxHighlighter
          language={cleanLang}
          style={isDark ? oneDark : oneLight}
          customStyle={{
            margin: 0,
            padding: "16px",
            background: "transparent",
            fontSize: "0.88rem",
            lineHeight: 1.6,
          }}
          wrapLongLines={false}
        >
          {value.replace(/\n$/, "")}
        </SyntaxHighlighter>
      </Box>
    </Box>
  );
};

/**
 * Image Component with Click-to-Zoom Lightbox
 */
const ZoomableImage = ({ src, alt, width, align, isDark }) => {
  const [open, setOpen] = useState(false);
  if (!src) return null;

  const effectiveAlign = align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center";

  return (
    <>
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: effectiveAlign,
          justifyContent: effectiveAlign,
          width: "100%",
          my: 2.5,
          position: "relative",
          clear: "both",
        }}
      >
        <Box
          component="img"
          src={src}
          alt={alt || "Note attached media"}
          onClick={() => setOpen(true)}
          loading="lazy"
          sx={{
            display: "block",
            width: width && width !== "100%" ? width : "auto",
            maxWidth: "100%",
            maxHeight: { xs: 440, md: 580 },
            objectFit: "contain",
            borderRadius: 3.5,
            cursor: "zoom-in",
            transition: "transform 0.25s ease, box-shadow 0.25s ease",
            border: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"}`,
            boxShadow: isDark
              ? "0 4px 20px rgba(0,0,0,0.3)"
              : "0 4px 16px rgba(0,0,0,0.06)",
            "&:hover": {
              transform: "scale(1.008)",
              boxShadow: isDark
                ? "0 8px 28px rgba(0,0,0,0.5)"
                : "0 8px 24px rgba(0,0,0,0.12)",
            },
          }}
        />
      </Box>

      {/* Fullscreen Lightbox Modal */}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth="lg"
        PaperProps={{
          sx: {
            background: isDark ? "rgba(10,10,12,0.92)" : "rgba(255,255,255,0.95)",
            backdropFilter: "blur(20px)",
            borderRadius: 4,
            p: 1.5,
            boxShadow: 24,
            position: "relative",
          },
        }}
      >
        <IconButton
          onClick={() => setOpen(false)}
          sx={{
            position: "absolute",
            top: 12,
            right: 12,
            color: isDark ? "#fff" : "#000",
            bgcolor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.06)",
            zIndex: 10,
            "&:hover": {
              bgcolor: isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.12)",
            },
          }}
        >
          <CloseIcon />
        </IconButton>
        <DialogContent sx={{ p: 1, display: "flex", justifyContent: "center", alignItems: "center" }}>
          <Box
            component="img"
            src={src}
            alt={alt || "Enlarged preview"}
            sx={{
              maxWidth: "100%",
              maxHeight: "85vh",
              objectFit: "contain",
              borderRadius: 2.5,
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
};

/**
 * Master BunkMarkdownRenderer Component
 */
const BunkMarkdownRenderer = ({
  content = "",
  mode = "dark",
  isDark: propIsDark = null,
  dynamicFont = "sans-serif",
  fontStyle = null,
  onToggleTask = null,
  onUpdateContent = null,
  onContentChange = null,
  compact = false,
  sx = {},
}) => {
  const isDark = propIsDark !== null ? Boolean(propIsDark) : mode === "dark";
  const handleUpdate = onUpdateContent || onContentChange;
  const effectiveFont = fontStyle ? (FONT_MAP[fontStyle] || fontStyle) : dynamicFont;

  // Task counter to track index of task items during rendering
  const taskIndexTrackerRef = useRef(0);
  // Table counter to track index of tables during rendering
  const tableIndexTrackerRef = useRef(0);

  const components = useMemo(() => {
    return {
      h1: ({ children, node }) => {
        const text = String(children).replace(/[*_`]/g, "");
        const id = "heading-" + text.toLowerCase().replace(/[^\w\s-]/g, "").replace(/\s+/g, "-");
        return (
          <Typography
            id={id}
            variant={compact ? "h5" : "h4"}
            sx={{
              mt: compact ? 2 : 3,
              mb: 1.2,
              fontWeight: 800,
              letterSpacing: "-0.02em",
              color: isDark ? "#ffffff" : "#0f172a",
              fontFamily: dynamicFont,
              scrollMarginTop: "90px",
            }}
          >
            {children}
          </Typography>
        );
      },
      h2: ({ children }) => {
        const text = String(children).replace(/[*_`]/g, "");
        const id = "heading-" + text.toLowerCase().replace(/[^\w\s-]/g, "").replace(/\s+/g, "-");
        return (
          <Typography
            id={id}
            variant={compact ? "h6" : "h5"}
            sx={{
              mt: compact ? 1.8 : 2.5,
              mb: 1,
              fontWeight: 700,
              letterSpacing: "-0.015em",
              color: isDark ? "#f1f5f9" : "#1e293b",
              fontFamily: dynamicFont,
              scrollMarginTop: "90px",
            }}
          >
            {children}
          </Typography>
        );
      },
      h3: ({ children }) => {
        const text = String(children).replace(/[*_`]/g, "");
        const id = "heading-" + text.toLowerCase().replace(/[^\w\s-]/g, "").replace(/\s+/g, "-");
        return (
          <Typography
            id={id}
            variant="subtitle1"
            sx={{
              mt: 2,
              mb: 0.8,
              fontWeight: 700,
              fontSize: compact ? "1rem" : "1.15rem",
              color: isDark ? "#e2e8f0" : "#334155",
              fontFamily: dynamicFont,
              scrollMarginTop: "90px",
            }}
          >
            {children}
          </Typography>
        );
      },
      h4: ({ children }) => (
        <Typography
          variant="subtitle2"
          sx={{
            mt: 1.8,
            mb: 0.6,
            fontWeight: 700,
            color: isDark ? "#cbd5e1" : "#475569",
            fontFamily: dynamicFont,
          }}
        >
          {children}
        </Typography>
      ),
      p: ({ children }) => (
        <Typography
          component="div"
          variant="body1"
          sx={{
            mb: compact ? 1.2 : 1.6,
            lineHeight: 1.72,
            fontSize: compact ? "0.92rem" : "1rem",
            color: isDark ? "#e2e8f0" : "#1e293b",
            fontFamily: dynamicFont,
            wordBreak: "break-word",
          }}
        >
          {children}
        </Typography>
      ),
      blockquote: ({ children }) => {
        const alert = parseAlertBlock(children);

        if (alert) {
          const cfg = ALERT_CONFIG[alert.type] || ALERT_CONFIG.NOTE;

          // Strip the first alert tag line from children if possible
          let cleanedChildren = children;
          if (Array.isArray(children)) {
            const firstP = children[0];
            if (firstP?.props?.children) {
              const pKids = Array.isArray(firstP.props.children)
                ? firstP.props.children
                : [firstP.props.children];
              const remaining = pKids.slice(1);
              if (remaining.length > 0) {
                cleanedChildren = [
                  React.cloneElement(firstP, { key: "first-p" }, remaining),
                  ...children.slice(1),
                ];
              } else {
                cleanedChildren = children.slice(1);
              }
            }
          }

          return (
            <Box
              sx={{
                my: 2.2,
                p: 2,
                borderRadius: 3.5,
                bgcolor: isDark ? cfg.bgDark : cfg.bgLight,
                borderLeft: `4px solid ${cfg.color}`,
                backdropFilter: "blur(10px)",
                boxShadow: isDark
                  ? "0 4px 16px rgba(0,0,0,0.25)"
                  : "0 4px 14px rgba(0,0,0,0.03)",
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                  mb: 0.8,
                  color: cfg.color,
                  fontWeight: 800,
                  fontSize: "0.82rem",
                  letterSpacing: "0.04em",
                  textTransform: "uppercase",
                }}
              >
                {cfg.icon}
                <span>{alert.title || cfg.label}</span>
              </Box>
              <Box
                sx={{
                  color: isDark ? "rgba(255,255,255,0.9)" : "rgba(0,0,0,0.85)",
                  fontSize: "0.95rem",
                  lineHeight: 1.65,
                  "& p:last-child": { mb: 0 },
                }}
              >
                {cleanedChildren}
              </Box>
            </Box>
          );
        }

        // Standard classic blockquote
        return (
          <Box
            component="blockquote"
            sx={{
              my: 2,
              mx: 0,
              pl: 2.5,
              py: 0.8,
              borderLeft: isDark
                ? "3.5px solid rgba(255,255,255,0.3)"
                : "3.5px solid rgba(0,0,0,0.25)",
              background: isDark
                ? "rgba(255, 255, 255, 0.03)"
                : "rgba(0, 0, 0, 0.02)",
              borderRadius: "0 12px 12px 0",
              color: isDark ? "rgba(255, 255, 255, 0.85)" : "rgba(0, 0, 0, 0.75)",
              fontStyle: "italic",
              "& p": { mb: 0 },
            }}
          >
            {children}
          </Box>
        );
      },
      code: ({ node, inline, className, children, ...props }) => {
        const match = /language-(\w+)/.exec(className || "");
        const rawContent = String(children);

        // Block code (either language tag or multiline)
        if (match || (!inline && rawContent.includes("\n"))) {
          return (
            <CodeBlock
              language={match ? match[1] : "text"}
              value={rawContent}
              isDark={isDark}
            />
          );
        }

        // Inline code pill
        return (
          <Box
            component="code"
            sx={{
              px: 0.8,
              py: 0.25,
              mx: 0.2,
              borderRadius: 1.5,
              fontSize: "0.85em",
              fontFamily: "monospace, Courier New, Courier",
              background: isDark ? "rgba(255, 255, 255, 0.09)" : "rgba(0, 0, 0, 0.06)",
              color: isDark ? "#93c5fd" : "#1d4ed8",
              border: `1px solid ${isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"}`,
              whiteSpace: "nowrap",
            }}
            {...props}
          >
            {children}
          </Box>
        );
      },
      ul: ({ children }) => (
        <Box component="ul" sx={{ pl: 3, mb: 1.8, "& li": { mb: 0.6 } }}>
          {children}
        </Box>
      ),
      ol: ({ children }) => (
        <Box component="ol" sx={{ pl: 3, mb: 1.8, "& li": { mb: 0.6 } }}>
          {children}
        </Box>
      ),
      li: ({ children, checked }) => {
        // GFM Task List interactive checkbox
        if (typeof checked === "boolean") {
          const currentTaskIdx = taskIndexTrackerRef.current++;
          const handleCheckClick = (e) => {
            e.stopPropagation();
            if (onToggleTask) {
              const updated = toggleTaskInMarkdown(content, currentTaskIdx);
              onToggleTask(currentTaskIdx, !checked, updated);
            }
          };

          return (
            <Box
              component="li"
              onClick={handleCheckClick}
              sx={{
                display: "flex",
                alignItems: "flex-start",
                gap: 1.2,
                listStyle: "none",
                ml: -2.5,
                mb: 0.8,
                cursor: onToggleTask ? "pointer" : "default",
                userSelect: "none",
                transition: "opacity 0.2s ease",
                "&:hover": onToggleTask ? { opacity: 0.85 } : {},
              }}
            >
              <Box
                sx={{
                  mt: 0.35,
                  minWidth: 18,
                  width: 18,
                  height: 18,
                  borderRadius: 1.4,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.75rem",
                  background: checked
                    ? isDark ? "#ffffff" : "#0f172a"
                    : isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
                  border: `1.5px solid ${
                    checked
                      ? isDark ? "#ffffff" : "#0f172a"
                      : isDark ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.2)"
                  }`,
                  color: checked ? (isDark ? "#000" : "#fff") : "transparent",
                  transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                }}
              >
                {checked ? "✓" : ""}
              </Box>
              <Typography
                variant="body1"
                sx={{
                  textDecoration: checked ? "line-through" : "none",
                  opacity: checked ? 0.55 : 1,
                  fontFamily: dynamicFont,
                  lineHeight: 1.6,
                  color: isDark ? "#e2e8f0" : "#1e293b",
                  flex: 1,
                }}
              >
                {children}
              </Typography>
            </Box>
          );
        }

        return (
          <Typography
            component="li"
            variant="body1"
            sx={{
              fontFamily: dynamicFont,
              lineHeight: 1.65,
              color: isDark ? "#e2e8f0" : "#1e293b",
            }}
          >
            {children}
          </Typography>
        );
      },
      table: ({ children }) => {
        const currentTableIdx = tableIndexTrackerRef.current++;
        return (
          <Box
            sx={{
              width: "100%",
              overflowX: "auto",
              my: compact ? 1 : 2.5,
              borderRadius: 3.5,
              border: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"}`,
              background: isDark ? "rgba(255, 255, 255, 0.02)" : "rgba(0, 0, 0, 0.015)",
              boxShadow: isDark
                ? "0 4px 16px rgba(0,0,0,0.2)"
                : "0 2px 10px rgba(0,0,0,0.03)",
            }}
          >
            <Box
              component="table"
              sx={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "left",
                fontSize: compact ? "0.8rem" : "0.92rem",
                fontFamily: dynamicFont,
                "& th": {
                  p: compact ? 0.8 : 1.5,
                  fontWeight: 700,
                  color: isDark ? "#f8fafc" : "#0f172a",
                  background: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                  borderBottom: `2px solid ${isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)"}`,
                },
                "& td": {
                  p: compact ? 0.6 : 1.3,
                  borderBottom: `1px solid ${isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)"}`,
                  color: isDark ? "#cbd5e1" : "#334155",
                },
                "& tr:hover td": {
                  background: isDark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.015)",
                },
              }}
            >
              {children}
            </Box>
          </Box>
        );
      },
      hr: () => (
        <Box
          sx={{
            my: 3,
            height: 1,
            background: isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)",
            border: "none",
          }}
        />
      ),
      img: ({ src, alt, width, align, ...props }) => (
        <ZoomableImage
          src={src}
          alt={alt}
          width={width || props.style?.width}
          align={align || props["data-align"]}
          isDark={isDark}
        />
      ),
      a: ({ href, children }) => {
        let domain = "";
        let isAnchor = false;
        try {
          if (href && href.startsWith("#")) {
            isAnchor = true;
          } else if (href) {
            domain = new URL(href).hostname;
          }
        } catch (e) {
          domain = "";
        }

        if (isAnchor) {
          return (
            <Box
              component="a"
              href={href}
              sx={{
                color: isDark ? "#ffffff" : "#000000",
                textDecoration: "underline",
                textUnderlineOffset: 3,
                fontWeight: 600,
                opacity: 0.85,
                transition: "opacity 0.2s ease",
                "&:hover": { opacity: 1 },
              }}
            >
              {children}
            </Box>
          );
        }

        return (
          <Box
            component="a"
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 0.6,
              verticalAlign: "baseline",
              px: 0.9,
              py: 0.2,
              mx: 0.3,
              borderRadius: 2,
              fontSize: "0.85em",
              fontWeight: 600,
              textDecoration: "none",
              color: isDark ? "#ffffff" : "#000000",
              backgroundColor: isDark
                ? "rgba(255, 255, 255, 0.08)"
                : "rgba(0, 0, 0, 0.05)",
              border: `1px solid ${
                isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.1)"
              }`,
              transition: "all 0.16s ease",
              "&:hover": {
                backgroundColor: isDark
                  ? "rgba(255, 255, 255, 0.15)"
                  : "rgba(0, 0, 0, 0.1)",
                borderColor: isDark
                  ? "rgba(255, 255, 255, 0.25)"
                  : "rgba(0, 0, 0, 0.2)",
                transform: "translateY(-1px)",
              },
            }}
          >
            {domain && (
              <Box
                component="img"
                src={`https://www.google.com/s2/favicons?domain=${domain}&sz=32`}
                alt=""
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
                sx={{
                  width: 13,
                  height: 13,
                  borderRadius: "2px",
                  flexShrink: 0,
                }}
              />
            )}
            <Box
              component="span"
              sx={{
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                maxWidth: 220,
              }}
            >
              {children}
            </Box>
            <OpenInNewIcon sx={{ fontSize: 11, opacity: 0.6, flexShrink: 0 }} />
          </Box>
        );
      },
      think: ({ children }) => (
        <Box
          component="div"
          sx={{
            my: 1.5,
            p: 1.5,
            borderRadius: 3.5,
            fontSize: "0.82rem",
            bgcolor: isDark ? "rgba(255, 255, 255, 0.04)" : "rgba(0, 0, 0, 0.03)",
            border: `1px dashed ${isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.1)"}`,
            color: isDark ? "rgba(255, 255, 255, 0.65)" : "rgba(0, 0, 0, 0.65)",
            fontStyle: "italic",
          }}
        >
          <Typography
            variant="caption"
            sx={{
              display: "block",
              fontWeight: 700,
              mb: 0.5,
              fontStyle: "normal",
              color: isDark ? "#ffffff" : "#000000",
              letterSpacing: "0.02em",
            }}
          >
            💭 Reasoning Process
          </Typography>
          {children}
        </Box>
      ),
    };
  }, [isDark, dynamicFont, compact, onToggleTask, content]);

  taskIndexTrackerRef.current = 0;
  tableIndexTrackerRef.current = 0;

  return (
    <Box
      sx={{
        width: "100%",
        fontFamily: effectiveFont,
        ...sx,
      }}
    >
      <ReactMarkdown
        urlTransform={(url) => url}
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeRaw, rehypeKatex]}
        components={components}
      >
        {content || "*No content*"}
      </ReactMarkdown>
    </Box>
  );
};

export default BunkMarkdownRenderer;
