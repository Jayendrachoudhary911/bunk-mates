import { notifyNoteShared, notifyNotePinned } from "../services/notificationService";
import React, { useState, useEffect, useRef, useCallback, useMemo, useTransition, useDeferredValue } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  IconButton,
  Button,
  TextField,
  Stack,
  CircularProgress,
  Chip,
  Tooltip,
  SwipeableDrawer,
  Avatar,
  ThemeProvider,
  ToggleButton,
  ToggleButtonGroup,
  Zoom,
  Link,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  InputAdornment,
  useMediaQuery,
  Menu,
  MenuItem,
  ListItemIcon,
  Divider,
} from "@mui/material";
import {
  Add as AddIcon,
  Edit as EditIcon,
  DeleteOutline as DeleteOutlineIcon,
  MoreVert as MoreVertIcon,
  ArrowBack as ArrowBackIcon,
  Share as ShareIcon,
  Search as SearchIcon,
  PushPin as PushPinIcon,
  Label as LabelIcon,
  ViewList as ViewListIcon,
  ViewModule as ViewModuleIcon,
  FilterList as FilterListIcon,
  Info as InfoIcon,
  Close as CloseIcon,
} from "../icons";
import GridViewIcon from "@mui/icons-material/GridView";
import ClearIcon from "@mui/icons-material/Clear";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import ReactMarkdown from 'react-markdown';
import ScheduleRoundedIcon from "@mui/icons-material/ScheduleRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import SortByAlphaRoundedIcon from "@mui/icons-material/SortByAlphaRounded";
import SwapVertRoundedIcon from "@mui/icons-material/SwapVertRounded";
import FlightTakeoffIcon from "@mui/icons-material/FlightTakeoff";
import { Transition } from "react-transition-group";
import { motion, AnimatePresence } from "framer-motion";
import { SquarePen } from "lucide-react";
import { db, auth } from "../firebase";
import {
  collection,
  query,
  where,
  getDocs,
  deleteDoc,
  doc,
  orderBy,
  updateDoc,
  getDoc,
  arrayUnion,
  onSnapshot,
  limit,
  documentId
} from "firebase/firestore";
import { useWeather } from "../contexts/WeatherContext";
import BetaAccessGuard from "../components/BetaAccessGuard";
import NotesDesktopSidebar from "../notes_components/NotesDesktopSidebar";
import BunkMarkdownRenderer from "../notes_components/BunkMarkdownRenderer";
import { useThemeToggle } from "../contexts/ThemeToggleContext";
import { getTheme } from "../theme";
import NotificationsPage from "../elements/Notifications";
import { useNavigate, useParams } from "react-router-dom";
import { useBackButtonClose } from "../hooks/useBackButtonClose";
import {
  glass,
  cardHover,
} from "../theme/designSystem";

// Utility to clean markdown characters for preview snippet
const cleanMarkdownSnippet = (text) => {
  if (!text) return "";
  return text
    .replace(/^#+\s+/gm, "")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/`{1,3}[\s\S]*?`{1,3}/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/^>\s+/gm, "")
    .replace(/^-\s+\[[ x]\]\s+/gm, "")
    .replace(/^[-*+]\s+/gm, "")
    .replace(/\n+/g, " ")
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

const WEATHER_STORAGE_KEY = "bunkmate_weather";

const CARD_CONTENT_SX = { pb: 1.5 };
const OVERFLOW_SX = { overflowX: "auto", mb: 2 };
const TRANSPARENT_CONTENT_SX = { mb: 2, backgroundColor: "transparent", height: "auto" };
const CARD_STATIC_SX = { mb: 8, padding: 0, backgroundColor: "transparent" };

// Fluid spring transition component for the sort/filter menu
const FluidMenuTransition = React.forwardRef(function FluidMenuTransition(props, ref) {
  const {
    children,
    in: inProp,
    onEnter,
    onEntered,
    onEntering,
    onExit,
    onExited,
    onExiting,
    style,
    ...other
  } = props;

  const nodeRef = useRef(null);

  const handleRef = useCallback(
    (node) => {
      nodeRef.current = node;
      if (typeof ref === "function") {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
      const childRef = children && children.ref;
      if (typeof childRef === "function") {
        childRef(node);
      } else if (childRef && "current" in childRef) {
        childRef.current = node;
      }
    },
    [ref, children]
  );

  const handleEnter = (isAppearing) => {
    const node = nodeRef.current;
    if (node) {
      // Anchored directly to the filter button (top right, 21px in from right)
      node.style.setProperty("transform-origin", "calc(100% - 21px) 0px", "important");
      node.style.opacity = "0";
      // Minimised state: tightly collapsed into the filter button
      node.style.transform = "scale(0.12) translateY(-14px)";
      node.style.filter = "blur(8px)";
      node.style.transition =
        "opacity 240ms cubic-bezier(0.16, 1, 0.3, 1), transform 280ms cubic-bezier(0.16, 1, 0.3, 1), filter 240ms cubic-bezier(0.16, 1, 0.3, 1)";
    }
    if (onEnter) onEnter(node, isAppearing);
  };

  const handleEntering = (isAppearing) => {
    const node = nodeRef.current;
    if (node) {
      void node.offsetHeight; // Force reflow
      node.style.setProperty("transform-origin", "calc(100% - 21px) 0px", "important");
      // Maximised state: full size smoothly blooming from the filter button
      node.style.opacity = "1";
      node.style.transform = "scale(1) translateY(0)";
      node.style.filter = "blur(0px)";
    }
    if (onEntering) onEntering(node, isAppearing);
  };

  const handleEntered = (isAppearing) => {
    const node = nodeRef.current;
    if (node) {
      node.style.setProperty("transform-origin", "calc(100% - 21px) 0px", "important");
      node.style.transform = "none";
      node.style.filter = "none";
    }
    if (onEntered) onEntered(node, isAppearing);
  };

  const handleExit = () => {
    const node = nodeRef.current;
    if (node) {
      // Minimising transition: collapses back into the filter button
      node.style.setProperty("transform-origin", "calc(100% - 21px) 0px", "important");
      node.style.transition =
        "opacity 180ms cubic-bezier(0.4, 0, 0.2, 1), transform 210ms cubic-bezier(0.4, 0, 0.2, 1), filter 180ms ease";
      node.style.opacity = "0";
      node.style.transform = "scale(0.12) translateY(-14px)";
      node.style.filter = "blur(6px)";
    }
    if (onExit) onExit(node);
  };

  const handleExiting = () => {
    const node = nodeRef.current;
    if (onExiting) onExiting(node);
  };

  const handleExited = () => {
    const node = nodeRef.current;
    if (onExited) onExited(node);
  };

  return (
    <Transition
      nodeRef={nodeRef}
      appear
      in={inProp}
      timeout={{ enter: 280, exit: 210 }}
      onEnter={handleEnter}
      onEntering={handleEntering}
      onEntered={handleEntered}
      onExit={handleExit}
      onExiting={handleExiting}
      onExited={handleExited}
      {...other}
    >
      {(state) =>
        React.cloneElement(children, {
          ref: handleRef,
          style: {
            opacity: 0,
            transformOrigin: "calc(100% - 21px) 0px",
            visibility: state === "exited" && !inProp ? "hidden" : undefined,
            ...style,
            ...children.props.style,
          },
        })
      }
    </Transition>
  );
});

const FloatingNewNotes = ({ mode }) => {
  const [expanded, setExpanded] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const isScrolled = window.scrollY > 20;
          setScrolled((prev) => (prev !== isScrolled ? isScrolled : prev));
          if (isScrolled) setExpanded(false);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setExpanded(false), 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Box sx={{ position: "fixed", bottom: 85, right: 41, zIndex: 1100, pointerEvents: "none" }}>
      <Button
        onClick={() => navigate(`/notes/new/workspace`)}
        onMouseEnter={() => !scrolled && setExpanded(true)}
        onMouseLeave={() => !scrolled && setExpanded(false)}
        startIcon={<SquarePen sx={{ fontSize: expanded ? 27 : 42 }} />}
        sx={{
          pointerEvents: "auto",
          position: "relative",
          overflow: "hidden",
          minWidth: expanded ? { xs: "130px", md: "200px" } : 56,
          height: 56,
          borderRadius: expanded ? "35px" : "50%",
          px: expanded ? 3 : 0,
          transition: "all 0.45s cubic-bezier(0.4, 0, 0.2, 1)",
          willChange: "transform, min-width, border-radius",
          backdropFilter: "blur(2px) saturate(2)",
          WebkitBackdropFilter: "blur(2px) saturate(2)",
          background: mode === "dark" ? "rgba(0, 0, 0, 0.65)" : "rgba(255, 255, 255, 0.25)",
          color: mode === "dark" ? "#fff" : "#000",
          boxShadow: mode === "dark"
            ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`
            : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.1)`,
          "& .MuiButton-startIcon": {
            margin: expanded ? "0 8px 0 0" : 0,
            marginLeft: expanded ? 0 : "0px",
          },
          "&::before": {
            content: '""', position: "absolute", top: 0, left: "-75%", width: "50%", height: "100%",
            background: "linear-gradient(120deg, transparent, rgba(255, 255, 255, 0.17), transparent)",
            transform: "skewX(-20deg)", transition: "all 0.6s ease",
          },
          "&:hover::before": { left: "125%" },
          "&::after": {
            content: '""', position: "absolute", inset: 0, borderRadius: "inherit",
            background: "linear-gradient(to bottom right, rgba(255, 255, 255, 0.13), transparent)",
            opacity: 0.3, pointerEvents: "none",
          },
          "&:hover": { transform: "scale(1.05)" },
        }}
      >
        <AnimatePresence>
          {expanded && (
            <motion.span
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: "auto" }}
              exit={{ opacity: 0, width: 0 }}
              style={{ whiteSpace: "nowrap", fontWeight: 300, overflow: "hidden" }}
            >
              New Note
            </motion.span>
          )}
        </AnimatePresence>
      </Button>
    </Box>
  );
};

const NoteCardContent = React.memo(({ content, mode, maxHeight = 90 }) => {
  const containerRef = React.useRef(null);
  const [isVisible, setIsVisible] = React.useState(false);

  useEffect(() => {
    if (!window.IntersectionObserver) { setIsVisible(true); return; }
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setIsVisible(true); observer.disconnect(); } },
      { rootMargin: "200px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  if (!content) return null;

  return (
    <Box
      ref={containerRef}
      sx={{
        maxHeight,
        overflow: "hidden",
        pointerEvents: "none",
        position: "relative",
        mt: 0.5,
        opacity: 0.88,
        maskImage: "linear-gradient(to bottom, black 65%, transparent 100%)",
        WebkitMaskImage: "linear-gradient(to bottom, black 65%, transparent 100%)",
        minHeight: isVisible ? undefined : 16,
        "& *": {
          userSelect: "none",
        },
        "& h1, & h2, & h3, & h4": {
          mt: "2px !important",
          mb: "3px !important",
          fontSize: "0.85rem !important",
          fontWeight: "700 !important",
          lineHeight: "1.3 !important",
        },
        "& p": {
          fontSize: "0.78rem !important",
          lineHeight: "1.45 !important",
          mb: "3px !important",
          wordBreak: "break-word",
        },
        "& pre, & code": {
          fontSize: "0.72rem !important",
        },
        "& blockquote": {
          my: "4px !important",
          py: "2px !important",
          px: "8px !important",
          fontSize: "0.75rem !important",
        },
        "& table": {
          my: "4px !important",
          fontSize: "0.72rem !important",
        },
        "& ul, & ol": {
          pl: "16px !important",
          my: "2px !important",
        },
        "& li": {
          fontSize: "0.78rem !important",
          mb: "2px !important",
        },
      }}
    >
      {isVisible ? (
        <BunkMarkdownRenderer
          content={content}
          mode={mode}
          compact={true}
        />
      ) : (
        <Box sx={{ height: 56, width: "60%", borderRadius: 1, bgcolor: mode === "dark" ? "#ffffff15" : "#00000010" }} />
      )}
    </Box>
  );
});

const createMdComponents = (mode) => ({
  p: ({ children }) => (
    <Typography variant="body2" sx={{ fontSize: 12, lineHeight: 1.4, color: mode === "dark" ? "rgba(255,255,255,0.72)" : "rgba(0,0,0,0.65)", mb: 0.3, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
      {children}
    </Typography>
  ),
  h1: ({ children }) => <Typography variant="body2" sx={{ fontWeight: 700, fontSize: 12, color: mode === "dark" ? "rgba(255,255,255,0.85)" : "rgba(0,0,0,0.8)" }}>{children}</Typography>,
  h2: ({ children }) => <Typography variant="body2" sx={{ fontWeight: 700, fontSize: 12, color: mode === "dark" ? "rgba(255,255,255,0.85)" : "rgba(0,0,0,0.8)" }}>{children}</Typography>,
  h3: ({ children }) => <Typography variant="body2" sx={{ fontWeight: 600, fontSize: 12, color: mode === "dark" ? "rgba(255,255,255,0.85)" : "rgba(0,0,0,0.8)" }}>{children}</Typography>,
  strong: ({ children }) => <strong style={{ color: mode === "dark" ? "rgba(255,255,255,0.9)" : "rgba(0,0,0,0.85)", fontSize: 12 }}>{children}</strong>,
  em: ({ children }) => <em style={{ fontSize: 12 }}>{children}</em>,
  ul: ({ children }) => <Box component="ul" sx={{ pl: 1, m: 0, mb: 0.3 }}>{children}</Box>,
  ol: ({ children }) => <Box component="ol" sx={{ pl: 1, m: 0, mb: 0.3 }}>{children}</Box>,
  li: ({ children }) => <Typography component="li" variant="body2" sx={{ fontSize: 12, color: mode === "dark" ? "rgba(255,255,255,0.72)" : "rgba(0,0,0,0.65)", mb: 0.2 }}>{children}</Typography>,
  code: ({ children }) => <Box component="code" sx={{ fontSize: 10, fontFamily: "monospace", bgcolor: mode === "dark" ? "#ffffff15" : "#00000010", px: 0.3, borderRadius: 0.3 }}>{children}</Box>,
  pre: ({ children }) => <Box component="pre" sx={{ fontSize: 10, fontFamily: "monospace", bgcolor: mode === "dark" ? "#ffffff15" : "#00000010", p: 0.3, borderRadius: 0.5, whiteSpace: "pre-wrap", m: 0, display: "none" }}>{children}</Box>,
  br: () => null,
});

// Upgraded Scroll-Safe Long Press Hook
const useLongPress = (callback, ms = 500) => {
  const timeoutRef = useRef(null);
  const isLongPressTriggeredRef = useRef(false);
  const coordinatesRef = useRef({ x: 0, y: 0 });

  const start = useCallback((event) => {
    const clientX = event.touches ? event.touches[0].clientX : event.clientX;
    const clientY = event.touches ? event.touches[0].clientY : event.clientY;
    
    coordinatesRef.current = { x: clientX, y: clientY };
    isLongPressTriggeredRef.current = false;

    timeoutRef.current = setTimeout(() => {
      isLongPressTriggeredRef.current = true;
      callback(event);
    }, ms);
  }, [callback, ms]);

  const move = useCallback((event) => {
    if (!timeoutRef.current) return;

    const clientX = event.touches ? event.touches[0].clientX : event.clientX;
    const clientY = event.touches ? event.touches[0].clientY : event.clientY;

    const diffX = Math.abs(clientX - coordinatesRef.current.x);
    const diffY = Math.abs(clientY - coordinatesRef.current.y);

    if (diffX > 10 || diffY > 10) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const stop = useCallback((event) => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    return isLongPressTriggeredRef.current;
  }, []);

  return {
    onMouseDown: start,
    onTouchStart: start,
    onMouseMove: move,
    onTouchMove: move,
    onMouseUp: stop,
    onTouchEnd: stop,
    onMouseLeave: () => timeoutRef.current && clearTimeout(timeoutRef.current),
  };
};

const NoteCard = React.memo(({
  note,
  onOpen,
  onMenu,
  mode,
  theme,
  isSelected,
  actionMode,
  isDesktop = false,
  isTall = false,
  isHero = false,
}) => {
  const tall = isTall || isHero;
  const longPressHandlers = useLongPress((e) => onMenu(e), 600);

  const wordCount = React.useMemo(() => {
    if (!tall || !note.content) return 0;
    return note.content.trim().split(/\s+/).filter(Boolean).length;
  }, [tall, note.content]);

  return (
    <Card
      {...(!isDesktop ? longPressHandlers : {})}
      onClick={(e) => {
        if (!isDesktop) {
          const wasLongPress = longPressHandlers.onMouseUp(e);
          if (wasLongPress) return;
        }
        onOpen();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      component="button"
      type="button"
      aria-label={`View note: ${note.title || "Untitled"}`}
      sx={{
        ...glass(mode),
        ...cardHover,
        width: "100%",
        height: isDesktop ? "100%" : "auto",
        display: "flex",
        flexDirection: "column",
        textAlign: "left",
        fontFamily: "inherit",
        borderRadius: tall ? 6 : 5,
        boxShadow: 'none',
        cursor: "pointer",
        position: "relative",
        padding: 0,
        outline: "none",
        boxSizing: "border-box",
        transition: "all 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
        WebkitTapHighlightColor: "transparent",
        "&:active": {
          transform: "scale(0.985)",
        },
        "&:hover": {
          boxShadow: mode === "dark"
            ? "inset 0 1px 1px rgba(255, 255, 255, 0.11), 0 1px 0px rgba(0,0,0,0.1)"
            : "inset 0 1px 1px rgba(255, 255, 255, 0.11), 0 1px 0px rgba(0,0,0,0.1)",
            transform: "translate(0px) scale(1.01)",
        },

        ...(tall && {
          ...glass(mode),
          boxShadow: 'none',
        }),

        ...(isSelected && {
          transform: "scale(1.03) translateY(0px) !important",
          zIndex: 10001,
        }),

        ...(actionMode && !isSelected && {
          filter: "blur(6px)",
          opacity: 0.25,
          transform: "scale(0.97)",
          pointerEvents: "none",
        }),
      }}
    >
      <CardContent
        sx={{
          ...CARD_CONTENT_SX,
          width: "100%",
          boxSizing: "border-box",
          pointerEvents: "auto",
          display: "flex",
          flexDirection: "column",
          flex: 1,
          justifyContent: "space-between",
          p: tall ? 2.2 : 1.8,
          pb: "12px !important",
          height: "100%",
        }}
      >
        <Box sx={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          {/* Header Row */}
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1} mb={0.5}>
            <Box sx={{ flex: 1, minWidth: 0, pointerEvents: "none" }}>
              <Typography
                component="div"
                fontWeight={700}
                fontSize={tall ? 17 : 15}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  lineHeight: 1.3,
                  wordBreak: "break-word",
                }}
              >
                {note.title || "Untitled"}
              </Typography>
            </Box>
            <IconButton
              component="span"
              onClick={(e) => {
                e.stopPropagation();
                onMenu(e);
              }}
              size="small"
              sx={{
                flexShrink: 0,
                alignSelf: "flex-start",
                ml: 0.5,
                p: 1.2,
                position: "relative",
                zIndex: 2,
                color: mode === "dark" ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.6)",
                "&:hover": {
                  color: mode === "dark" ? "#fff" : "#000",
                  backgroundColor: mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
                },
              }}
            >
              <MoreVertIcon fontSize="small" />
            </IconButton>
          </Stack>

          {/* Preview Markdown */}
          <Box sx={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
            <NoteCardContent
              content={note.content}
              mode={mode}
              maxHeight={tall ? 260 : 95}
            />
          </Box>

        </Box>

        {/* Card Footer / Labels & Trip */}
        <Box sx={{ mt: 1.2, pt: 1, borderTop: isDesktop ? `0px solid ${mode === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)"}` : "none" }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={0.6} sx={{ pointerEvents: "none" }}>
            <Box sx={{ display: "flex", gap: 0.5, alignItems: "center", flexWrap: "wrap" }}>
              {note.tripTitle && (
                <Chip
                  icon={<FlightTakeoffIcon sx={{ fontSize: "11px !important" }} />}
                  size="small"
                  label={note.tripTitle}
                  color="primary"
                  variant="outlined"
                  sx={{
                    height: 20,
                    fontSize: 10,
                    fontWeight: 700,
                    borderRadius: 4,
                  }}
                />
              )}
{note.pinned && (
  <Chip
    size="small"
    label={<PushPinIcon sx={{ fontSize: 12, display: "block" }} />}
    sx={{
      height: 20,
      width: 20,
      borderRadius: 4,
      transform: "rotate(15deg)",
      backgroundColor: mode === "dark" ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)",
      border: `0px solid ${mode === "dark" ? "rgba(74, 222, 128, 0.3)" : "rgba(34, 197, 94, 0.25)"}`,
      "& .MuiChip-label": {
        p: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      },
    }}
  />
)}
              {note.labels?.length > 0 && (
                <Stack direction="row" spacing={0.5} flexWrap="wrap" sx={{ gap: 0.4 }}>
                  {note.labels.slice(0, tall ? 4 : 2).map((label) => (
                    <Chip
                      key={label}
                      size="small"
                      label={label}
                      sx={{
                        fontSize: 10,
                        height: 20,
                        borderRadius: 4,
                        backgroundColor: mode === "dark" ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)",
                      }}
                    />
                  ))}
                  {note.labels.length > (tall ? 4 : 2) && (
                    <Typography variant="caption" sx={{ fontSize: 10, opacity: 0.6, alignSelf: "center" }}>
                      +{note.labels.length - (tall ? 4 : 2)}
                    </Typography>
                  )}
                </Stack>
              )}
            </Box>

            {isDesktop && note.createdAt && (
              <Typography variant="caption" sx={{ fontSize: 10.5, opacity: 0.55, fontWeight: 500 }}>
                {note.createdAt?.toDate
                  ? note.createdAt.toDate().toLocaleDateString(undefined, { month: "short", day: "numeric" })
                  : new Date(note.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
              </Typography>
            )}
          </Stack>
        </Box>
      </CardContent>
    </Card>
  );
},
(prevProps, nextProps) =>
  prevProps.note.id === nextProps.note.id &&
  prevProps.note.title === nextProps.note.title &&
  prevProps.note.content === nextProps.note.content &&
  prevProps.note.pinned === nextProps.note.pinned &&
  prevProps.note.labels === nextProps.note.labels &&
  prevProps.isSelected === nextProps.isSelected &&
  prevProps.actionMode === nextProps.actionMode &&
  (prevProps.isTall || prevProps.isHero) === (nextProps.isTall || nextProps.isHero) &&
  prevProps.isDesktop === nextProps.isDesktop &&
  prevProps.mode === nextProps.mode
);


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

const Notes = () => {
  const navigate = useNavigate();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedNote, setSelectedNote] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchDisplayValue, setSearchDisplayValue] = useState("");
  const [user, setUser] = useState(null);
  const [sharedUsersInfo, setSharedUsersInfo] = useState({});
  const [labels, setLabels] = useState([]);
  const [noteLabels, setNoteLabels] = useState([]);
  const [collaborators, setCollaborators] = useState([]);
  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);
  const [addCollaboratorDrawerOpen, setAddCollaboratorDrawerOpen] = useState(false);
  const [addLabelDrawerOpen, setAddLabelDrawerOpen] = useState(false);
  const [newLabelText, setNewLabelText] = useState("");
  const [searchCollaboratorQuery, setSearchCollaboratorQuery] = useState("");
  const [sortOption, setSortOption] = useState(() => localStorage.getItem("noteSortOption") || "newest");
  const [viewMode, setViewMode] = useState(() => localStorage.getItem("noteViewMode") || "list");
  const [selectedLabelFilter, setSelectedLabelFilter] = useState(() => localStorage.getItem("noteLabelFilter") || "All");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [noteToDelete, setNoteToDelete] = useState(null);
  const [selectedNotes, setSelectedNotes] = useState([]);
  const [actionMode, setActionMode] = useState(false);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [friendsList, setFriendsList] = useState([]);
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [infoDrawerOpen, setInfoDrawerOpen] = useState(false);
  const [infoNote, setInfoNote] = useState(null);
  const [desktopMenuAnchor, setDesktopMenuAnchor] = useState(null);
  const [desktopMenuNote, setDesktopMenuNote] = useState(null);
  const [filterMenuAnchor, setFilterMenuAnchor] = useState(null);
  const [recentNoteIds, setRecentNoteIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("recentNotes") || "[]");
    } catch (e) {
      return [];
    }
  });

  const { weather, setWeather } = useWeather();
  const searchDebounceRef = useRef(null);
  
  const collaboratorCacheRef = useRef({});
  const snapshotDebounceRef = useRef(null);
  const [pageSize] = useState(15);

  const { mode, accent } = useThemeToggle();
  const theme = useMemo(() => getTheme(mode, accent), [mode, accent]);
  const dynamicFontFamily = useMemo(() => getFontFamily(selectedNote?.fontStyle), [selectedNote?.fontStyle]);

  const [, startTransition] = useTransition();
  const deferredSearchTerm = useDeferredValue(searchTerm);

  useBackButtonClose(addCollaboratorDrawerOpen, () => setAddCollaboratorDrawerOpen(false));
  useBackButtonClose(addLabelDrawerOpen, () => setAddLabelDrawerOpen(false));
  useBackButtonClose(detailsDrawerOpen, () => setDetailsDrawerOpen(false));
  useBackButtonClose(deleteDialogOpen, () => setDeleteDialogOpen(false));
  useBackButtonClose(actionMode, () => setActionMode(false));
  useBackButtonClose(infoDrawerOpen, () => setInfoDrawerOpen(false));

  useEffect(() => {
    if (!weather) {
      let cachedWeather = null;
      try {
        const local = localStorage.getItem(WEATHER_STORAGE_KEY);
        if (local) cachedWeather = JSON.parse(local);
      } catch {}
      if (cachedWeather) setTimeout(() => setWeather(cachedWeather), 100);
    }
  }, [weather, setWeather]);

  useEffect(() => {
    try {
      localStorage.setItem("noteSortOption", sortOption);
      localStorage.setItem("noteViewMode", viewMode);
      localStorage.setItem("noteLabelFilter", selectedLabelFilter);
    } catch (e) {}
  }, [sortOption, viewMode, selectedLabelFilter]);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((currentUser) => setUser(currentUser));
    return () => unsubscribe();
  }, []);

  const fetchCollaboratorProfiles = useCallback(async (uids) => {
    const idsToFetch = []; const fromCache = {};
    for (const uid of uids) {
      if (collaboratorCacheRef.current[uid]) fromCache[uid] = collaboratorCacheRef.current[uid];
      else idsToFetch.push(uid);
    }
    if (Object.keys(fromCache).length > 0) setSharedUsersInfo(prev => ({ ...prev, ...fromCache }));
    if (idsToFetch.length === 0) return;
    try {
      const docs = await Promise.all(idsToFetch.map(uid => getDoc(doc(db, "users", uid))));
      const newData = {};
      docs.forEach((docSnap, idx) => {
        if (docSnap.exists()) {
          const userData = { username: docSnap.data().username, photoURL: docSnap.data().photoURL };
          newData[idsToFetch[idx]] = userData;
          collaboratorCacheRef.current[idsToFetch[idx]] = userData;
        }
      });
      if (Object.keys(newData).length > 0) setSharedUsersInfo(prev => ({ ...prev, ...newData }));
    } catch (e) {}
  }, []);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, "notes"), where("owners", "array-contains", user.uid), orderBy("createdAt", "desc"), limit(pageSize));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (snapshotDebounceRef.current) clearTimeout(snapshotDebounceRef.current);
      snapshotDebounceRef.current = setTimeout(async () => {
        const fetched = []; const uids = new Set();
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          const note = {
            id: docSnap.id, title: data.title || "", content: data.content || "", createdAt: data.createdAt,
            owners: data.owners || [], pinned: data.pinned ?? false, labels: data.labels || [], sharedWith: data.sharedWith || [],
            fontStyle: data.fontStyle || "monospace"
          };
          note.owners.forEach((u) => uids.add(u)); note.sharedWith.forEach((u) => uids.add(u));
          fetched.push(note);
        });
        const processed = fetched.map((n) => ({
          ...n, labels: !n.owners.includes(user.uid) ? Array.from(new Set([...n.labels, "Shared"])) : n.labels,
        }));
        setNotes(processed); setLoading(false);
        if (uids.size > 0) fetchCollaboratorProfiles(Array.from(uids));
      }, 200);
    });
    return () => unsubscribe();
  }, [user, pageSize, fetchCollaboratorProfiles]);

  const labelsFromNotes = useMemo(() => {
    const labelSet = new Set();
    notes.forEach((note) => { (note.labels || []).forEach((label) => { if (label !== "Shared") labelSet.add(label); }); });
    return Array.from(labelSet).sort((a, b) => a.localeCompare(b));
  }, [notes]);

  useEffect(() => { setLabels(labelsFromNotes); }, [labelsFromNotes]);

  useEffect(() => {
    if (selectedNote) {
      setCollaborators(selectedNote.sharedWith || []); setNoteLabels(selectedNote.labels || []);
    }
  }, [selectedNote]);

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
                email: data.email || ""
              });
            });
          }
          setFriendsList(resolvedFriends);
        } else {
          setFriendsList([]);
        }
      }
    } catch (err) {
      console.error("Failed to query friends list:", err);
    } finally {
      setLoadingFriends(false);
    }
  };

  const handleToggleCollaborator = async (uid) => {
    if (!selectedNote) return;
    const isAdding = !collaborators.includes(uid);
    const updatedSharedWith = isAdding
      ? [...collaborators, uid]
      : collaborators.filter(id => id !== uid);

    try {
      await updateDoc(doc(db, "notes", selectedNote.id), {
        sharedWith: updatedSharedWith,
        owners: arrayUnion(user.uid, uid)
      });
      setCollaborators(updatedSharedWith);
      if (isAdding) {
        notifyNoteShared(selectedNote, uid, user).catch(() => {});
      }
    } catch (err) {
      console.error("Failed to update cloud collaborators:", err);
    }
  };

  const handleToggleLabelMemo = async (label) => {
    if (!selectedNote) return;
    const updatedLabels = noteLabels.includes(label)
      ? noteLabels.filter(l => l !== label)
      : [...noteLabels, label];

    try {
      await updateDoc(doc(db, "notes", selectedNote.id), { labels: updatedLabels });
      setNoteLabels(updatedLabels);
    } catch (err) {
      console.error("Failed to update labels:", err);
    }
  };

  const handleAddNewLabel = async () => {
    const sanitized = newLabelText.trim();
    if (!sanitized || !selectedNote) return;
    if (!labels.includes(sanitized)) {
      setLabels(prev => [...prev, sanitized].sort((a, b) => a.localeCompare(b)));
    }
    if (!noteLabels.includes(sanitized)) {
      try {
        await updateDoc(doc(db, "notes", selectedNote.id), { labels: arrayUnion(sanitized) });
        setNoteLabels(prev => [...prev, sanitized]);
      } catch (err) {
        console.error("Failed to write label reference link:", err);
      }
    }
    setNewLabelText("");
  };

  const filteredFriends = useMemo(() => {
    return friendsList.filter(f => 
      f.name.toLowerCase().includes(searchCollaboratorQuery.toLowerCase()) ||
      (f.email && f.email.toLowerCase().includes(searchCollaboratorQuery.toLowerCase()))
    );
  }, [friendsList, searchCollaboratorQuery]);

  const handlePinNote = useCallback(async (note) => {
    if (!note) return;
    await updateDoc(doc(db, "notes", note.id), { pinned: !note.pinned });
    setSelectedNote(prev => prev?.id === note.id ? { ...prev, pinned: !note.pinned } : prev);
  }, []);

  const handleDeleteNote = useCallback(async (id) => { await deleteDoc(doc(db, "notes", id)); }, []);
  const openView = useCallback((note) => {
    if (note?.id) {
      try {
        const existing = JSON.parse(localStorage.getItem("recentNotes") || "[]");
        const filtered = existing.filter((id) => id !== note.id);
        const updated = [note.id, ...filtered].slice(0, 10);
        localStorage.setItem("recentNotes", JSON.stringify(updated));
        setRecentNoteIds(updated);
      } catch (e) {}
    }
    navigate(`/notes/${note.id}`);
  }, [navigate]);

  const handleSearchChange = useCallback((e) => {
    const value = e.target.value; setSearchDisplayValue(value);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => { startTransition(() => setSearchTerm(value)); }, 350);
  }, [startTransition]);

  const filteredNotes = useMemo(() => {
    const s = (deferredSearchTerm || "").toLowerCase().trim();
    return notes.filter(note => {
      if (selectedLabelFilter !== "All") {
        if (selectedLabelFilter === "Pinned" && !note.pinned) return false;
        if (selectedLabelFilter === "Shared" && !(note.labels || []).includes("Shared")) return false;
        if (!["Pinned", "Shared"].includes(selectedLabelFilter) && !(note.labels || []).includes(selectedLabelFilter)) return false;
      }
      if (!s) return true;
      return (note.title || "").toLowerCase().includes(s) || (note.content || "").toLowerCase().includes(s);
    });
  }, [notes, deferredSearchTerm, selectedLabelFilter]);

  const sortedNotes = useMemo(() => {
    const copy = [...filteredNotes];
    if (sortOption === "title-asc") copy.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
    else if (sortOption === "title-desc") copy.sort((a, b) => (b.title || "").localeCompare(a.title || ""));
    else if (sortOption === "oldest") copy.reverse();
    return copy;
  }, [filteredNotes, sortOption]);

    const isDesktop = useMediaQuery(theme.breakpoints.up("md"));

  const currentInfoNote = useMemo(() => {
    if (!infoNote) return null;
    return notes.find((n) => n.id === infoNote.id) || infoNote;
  }, [infoNote, notes]);

  const infoWordCount = useMemo(() => {
    if (!currentInfoNote?.content) return 0;
    return currentInfoNote.content.trim().split(/\s+/).filter(Boolean).length;
  }, [currentInfoNote?.content]);

  const infoCharCount = currentInfoNote?.content ? currentInfoNote.content.length : 0;
  const infoReadingTime = Math.max(1, Math.ceil(infoWordCount / 200));

  const { pinnedNotes, unpinnedNotes } = useMemo(() => {
    const pinned = []; const unpinned = [];
    sortedNotes.forEach(n => (n.pinned ? pinned : unpinned).push(n));
    return { pinnedNotes: pinned, unpinnedNotes: unpinned };
  }, [sortedNotes]);

  const allNotesCount = notes.length;
  const pinnedNotesCount = useMemo(() => notes.filter((n) => Boolean(n.pinned)).length, [notes]);
  const sharedNotesCount = useMemo(() => {
    return notes.filter((n) => 
      (n.labels || []).includes("Shared") || 
      (n.sharedWith && n.sharedWith.length > 0) || 
      (user && !n.owners?.includes(user.uid))
    ).length;
  }, [notes, user]);

  const desktopCategoryNavItems = useMemo(() => {
    return [
      { id: "All", label: "All", icon: <GridViewIcon sx={{ fontSize: 18 }} />, count: allNotesCount },
      { id: "Pinned", label: "Pinned", icon: <PushPinIcon sx={{ fontSize: 18, transform: "rotate(45deg)" }} />, count: pinnedNotesCount },
      { id: "Shared", label: "Shared", icon: <ShareIcon sx={{ fontSize: 18 }} />, count: sharedNotesCount },
      ...labelsFromNotes.map((lbl) => ({
        id: lbl,
        label: lbl,
        icon: <LabelIcon sx={{ fontSize: 18 }} />,
        count: notes.filter((n) => (n.labels || []).includes(lbl)).length,
      })),
    ];
  }, [allNotesCount, pinnedNotesCount, sharedNotesCount, labelsFromNotes, notes]);

  const recentNotes = useMemo(() => {
    if (!notes || notes.length === 0) return [];
    const found = [];
    const usedIds = new Set();

    // First, fill from recentNoteIds in order
    for (const id of recentNoteIds) {
      const matched = notes.find((n) => n.id === id);
      if (matched && !usedIds.has(matched.id)) {
        found.push(matched);
        usedIds.add(matched.id);
        if (found.length >= 4) break;
      }
    }

    // Fallback: If fewer than 4 recent notes are recorded, populate from latest notes
    if (found.length < 4) {
      for (const n of notes) {
        if (!usedIds.has(n.id)) {
          found.push(n);
          usedIds.add(n.id);
          if (found.length >= 4) break;
        }
      }
    }

    return found.slice(0, 4);
  }, [notes, recentNoteIds]);

  return (
    <ThemeProvider theme={theme}>
      <BetaAccessGuard>
        <Box
          component={motion.div}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.28, ease: "easeOut" }}
          sx={{
            p: { xs: 2.5, sm: 3, md: 2, lg: 2 },
            px: { xs: 2, sm: 3, md: 2, lg: 2 },
            backgroundColor: "transparent",
            color: theme.palette.text.primary,
            minHeight: "100vh",
            height: "auto",
            maxWidth: isDesktop ? "100%" : 700,
            mx: "auto",
            pt: { xs: 12, md: 5 },
            pb: { xs: 12, md: 6 },
            boxSizing: "border-box",
            position: "relative",
          }}
        >
          {isDesktop ? (
            // ─── DESKTOP TWO-SECTION LAYOUT ───
            // Left: Unified Persistent NotesDesktopSidebar
            // Right: Notes cards in Bento grid with morph transition
            <Box
              sx={{
                display: "flex",
                flexDirection: "row",
                gap: { md: 3.5, lg: 4.5 },
                alignItems: "flex-start",
                width: "100%",
              }}
            >
              {/* ─── LEFT SECTION: Categories & Labels Navigation (Matching Reference) ─── */}
              <Box
                sx={{
                  width: { md: 260, lg: 260 },
                  flexShrink: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: 1.5,
                  position: "sticky",
                  top: 30,
                  maxHeight: "calc(100vh - 48px)",
                  overflowY: "auto",
                  scrollbarWidth: "none",
                  "&::-webkit-scrollbar": { display: "none" },
                  pr: 0.5,
                }}
              >
                {/* ── Top Header: Notes Page Title & New Note Button ── */}
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    px: 0.5,
                    mb: 0.5,
                  }}
                >
                  <Typography
                    variant="h5"
                    fontWeight={800}
                    sx={{
                      letterSpacing: -0.4,
                      color: mode === "dark" ? "#ffffff" : "#0f172a",
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                    }}
                  >
                    Notes
                  </Typography>

                  <Button
                    variant="contained"
                    onClick={() => navigate("/notes/new/workspace")}
                    startIcon={<AddIcon sx={{ fontSize: 17 }} />}
                    size="small"
                    sx={{
                      borderRadius: 5,
                      px: 1.8,
                      py: 0.6,
                      textTransform: "none",
                      fontWeight: 700,
                      fontSize: "0.82rem",
                      bgcolor: mode === "dark" ? "#ffffff" : "#000000",
                      color: mode === "dark" ? "#000000" : "#ffffff",
                      boxShadow: "none",
                      transition: "all 0.18s ease",
                      "&:hover": {
                        bgcolor: mode === "dark" ? "#e2e8f0" : "#1e293b",
                        transform: "translateY(-1px)",
                      },
                    }}
                  >
                    New Note
                  </Button>
                </Box>

                {/* Search Bar & Circular Filter Button Row */}
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <TextField
                    fullWidth
                    size="small"
                    placeholder="Search notes..."
                    value={searchDisplayValue}
                    onChange={handleSearchChange}
                    InputProps={{
                       startAdornment: (<InputAdornment position="start"><SearchIcon sx={{ color: mode === "dark" ? "rgba(255, 255, 255, 0.5)" : "rgba(0, 0, 0, 0.4)", mr: 1, fontSize: "1.25rem" }} /></InputAdornment>),
                      endAdornment: searchDisplayValue ? (
                        <InputAdornment position="end">
                          <IconButton
                            size="small"
                            onClick={() => {
                              setSearchDisplayValue("");
                              setSearchTerm("");
                            }}
                            sx={{ p: 0.3 }}
                          >
                            <ClearIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </InputAdornment>
                      ) : null,
                    }}
                            sx={{
                              width: "100%",
                              "& .MuiOutlinedInput-root": {
                                color: mode === "dark" ? "#fff" : "#111", borderRadius: 8, height: 44, backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.04)" : "rgba(0, 0, 0, 0.04)",
                                boxShadow: mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.1)`,
                                border: "0px solid", borderColor: mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)", transition: "all 0.2s ease-in-out", "& fieldset": { border: "none" },
                                "&:hover": { backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.05)" },
                                "&.Mui-focused": { backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.04)" : "rgba(255, 255, 255, 0.8)" }
                              },
                              "& .MuiOutlinedInput-input": { py: 1.2, fontSize: "0.9rem" }
                            }}
                  />

                  <Tooltip title="Filter notes">
                    <IconButton
                      onClick={(e) => setFilterMenuAnchor(e.currentTarget)}
                      size="small"
                      sx={{
                        width: 42,
                        height: 42,
                        flexShrink: 0,
                        borderRadius: "50%",
                        backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.04)" : "rgba(0, 0, 0, 0.04)",
                        boxShadow: mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.1)`,
                        border: `0px solid ${
                          Boolean(filterMenuAnchor)
                            ? mode === "dark"
                              ? "rgba(255, 255, 255, 0.22)"
                              : "rgba(0, 0, 0, 0.18)"
                            : mode === "dark"
                              ? "rgba(255, 255, 255, 0.08)"
                              : "rgba(0, 0, 0, 0.08)"
                        }`,
                        color: Boolean(filterMenuAnchor)
                          ? mode === "dark"
                            ? "#ffffff"
                            : "#000000"
                          : mode === "dark"
                            ? "rgba(255, 255, 255, 0.8)"
                            : "rgba(0, 0, 0, 0.75)",
                        transform: Boolean(filterMenuAnchor) ? "scale(1.06)" : "scale(1)",
                        transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
                        "&:hover": {
                          bgcolor: mode === "dark" ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.08)",
                          transform: "scale(1.08)",
                        },
                      }}
                    >
                      <FilterListIcon sx={{ fontSize: 18 }} />
                    </IconButton>
                  </Tooltip>
                </Box>

                {/* Vertical Categories & Labels Navigation List */}
                <Stack spacing={0.6} sx={{ mt: 1.5, mb: 0.5, px: 0 }}>
                  {desktopCategoryNavItems.map((item) => {
                    const isSelected = selectedLabelFilter === item.id;
                    return (
                      <Box
                        key={item.id}
                        onClick={() => setSelectedLabelFilter(item.id)}
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          px: 2,
                          py: 0.8,
                          borderRadius: "24px",
                          cursor: "pointer",
                          userSelect: "none",
                          transition: "all 0.16s cubic-bezier(0.16, 1, 0.3, 1)",
                          bgcolor: isSelected
                            ? mode === "dark"
                              ? "rgba(255, 255, 255, 0.04)"
                              : "rgba(0, 0, 0, 0.06)"
                            : "transparent",
                          color: isSelected
                            ? mode === "dark"
                              ? "#ffffff"
                              : "#000000"
                            : mode === "dark"
                            ? "rgba(255, 255, 255, 0.75)"
                            : "rgba(0, 0, 0, 0.75)",
                          "&:hover": {
                            bgcolor: isSelected
                              ? mode === "dark"
                                ? "rgba(255, 255, 255, 0.18)"
                                : "rgba(0, 0, 0, 0.11)"
                              : mode === "dark"
                              ? "rgba(255, 255, 255, 0.05)"
                              : "rgba(0, 0, 0, 0.04)",
                              transform: "translateX(2px)",
                          },
                        }}
                      >
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}>
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: isSelected
                                ? mode === "dark"
                                  ? "#ffffff"
                                  : "#000000"
                                : mode === "dark"
                                ? "rgba(255, 255, 255, 0.6)"
                                : "rgba(0, 0, 0, 0.55)",
                            }}
                          >
                            {item.icon}
                          </Box>
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: isSelected ? 800 : 600,
                              fontSize: "0.92rem",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                              color: isSelected
                                ? mode === "dark"
                                  ? "#ffffff"
                                  : "#000000"
                                : mode === "dark"
                                ? "rgba(255, 255, 255, 0.45)"
                                : "rgba(0, 0, 0, 0.45)",
                            }}
                          >
                            {item.label}
                          </Typography>
                        </Box>

                        <Typography
                          variant="body2"
                          sx={{
                            fontWeight: isSelected ? 800 : 600,
                            fontSize: "0.85rem",
                            color: isSelected
                              ? mode === "dark"
                                ? "#ffffff"
                                : "#000000"
                              : mode === "dark"
                              ? "rgba(255, 255, 255, 0.45)"
                              : "rgba(0, 0, 0, 0.45)",
                            ml: 1,
                          }}
                        >
                          {item.count}
                        </Typography>
                      </Box>
                    );
                  })}
                </Stack>

                {/* ── Section: Last 4 Recently Opened Notes ── */}
                {recentNotes.length > 0 && (
                  <>
                    <Typography
                      variant="caption"
                      sx={{
                        textTransform: "uppercase",
                        fontWeight: 800,
                        letterSpacing: "0.08em",
                        fontSize: "0.72rem",
                        color: mode === "dark" ? "rgba(255, 255, 255, 0.45)" : "rgba(0, 0, 0, 0.45)",
                        px: 1,
                        mt: 2.5,
                        mb: 0.6,
                        display: "block",
                      }}
                    >
                      Recently Opened
                    </Typography>

                    <Stack spacing={0.5}>
                      {recentNotes.map((recNote) => {
                        const dateStr = formatNoteDate(recNote.createdAt);
                        return (
                          <Box
                            key={recNote.id}
                            onClick={() => openView(recNote)}
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              px: 1.8,
                              py: 0.9,
                              borderRadius: "20px",
                              cursor: "pointer",
                              userSelect: "none",
                              transition: "all 0.16s cubic-bezier(0.16, 1, 0.3, 1)",
                              bgcolor: "transparent",
                              color: mode === "dark" ? "rgba(255, 255, 255, 0.85)" : "rgba(0, 0, 0, 0.85)",
                              "&:hover": {
                                bgcolor: mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.05)",
                                transform: "translateX(2px)",
                              },
                            }}
                          >
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1.2, minWidth: 0, flex: 1 }}>
                              <DescriptionOutlinedIcon
                                sx={{
                                  fontSize: 16,
                                  color: mode === "dark" ? "rgba(255, 255, 255, 0.45)" : "rgba(0, 0, 0, 0.45)",
                                  flexShrink: 0,
                                }}
                              />
                              <Typography
                                variant="body2"
                                sx={{
                                  fontWeight: 600,
                                  fontSize: "0.86rem",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                  flex: 1,
                                }}
                              >
                                {recNote.title?.trim() || "Untitled Note"}
                              </Typography>
                            </Box>

                            {dateStr && (
                              <Typography
                                variant="caption"
                                sx={{
                                  fontSize: "0.72rem",
                                  fontWeight: 600,
                                  color: mode === "dark" ? "rgba(255, 255, 255, 0.4)" : "rgba(0, 0, 0, 0.4)",
                                  ml: 1,
                                  flexShrink: 0,
                                }}
                              >
                                {dateStr}
                              </Typography>
                            )}
                          </Box>
                        );
                      })}
                    </Stack>
                  </>
                )}
              </Box>

              {/* ─── RIGHT SECTION: Notes cards in Bento grid with morph transition ─── */}
              <Box
                component={motion.div}
                initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -6, filter: "blur(2px)" }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2.5, pt: 2 }}
              >
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", px: 0.5, mb: 0.5 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                    <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 700 }}>
                      {sortedNotes.length} {sortedNotes.length === 1 ? "note" : "notes"}
                    </Typography>
                  </Box>
                </Box>

                {loading ? (
                  <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
                    <CircularProgress />
                  </Box>
                ) : sortedNotes.length === 0 ? (
                  <Box sx={{ py: 10, textAlign: "center", opacity: 0.6 }}>
                    <Typography variant="body1" fontWeight={600}>No notes found</Typography>
                    <Typography variant="caption">Create your first note to get started.</Typography>
                  </Box>
                ) : (
                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: {
                        xs: "repeat(1, minmax(0, 1fr))",
                        sm: "repeat(2, minmax(0, 1fr))",
                        md: "repeat(2, minmax(0, 1fr))",
                        lg: "repeat(3, minmax(0, 1fr))",
                        xl: "repeat(4, minmax(0, 1fr))",
                        "@media (min-width: 1800px)": "repeat(5, minmax(0, 1fr))",
                        "@media (min-width: 2200px)": "repeat(6, minmax(0, 1fr))",
                        "@media (min-width: 2600px)": "repeat(7, minmax(0, 1fr))",
                        "@media (min-width: 3000px)": "repeat(8, minmax(0, 1fr))",
                      },
                      gridAutoRows: "210px",
                      gridAutoFlow: "dense",
                      gap: 1.5,
                      width: "100%",
                    }}
                  >
                    {[...pinnedNotes, ...unpinnedNotes].map((note, index) => {
                      const isPinned = Boolean(note.pinned);
                      const isFirstHero = pinnedNotes.length === 0 && index === 0;
                      // Y-axis Bento rhythm for 4 columns: staggered tall cards across 4 columns
                      const isRhythmTall = !isPinned && sortedNotes.length > 5 && (index === 0 || index === 5 || index === 10 || index === 15);
                      const isTall = isPinned || isFirstHero || isRhythmTall;

                      return (
                        <Box
                          key={note.id}
                          sx={{
                            gridColumn: "span 1",
                            gridRow: isTall ? "span 2" : "span 1",
                            width: "100%",
                            height: "100%",
                            display: "flex",
                          }}
                        >
                          <NoteCard
                            note={note}
                            mode={mode}
                            theme={theme}
                            isDesktop={true}
                            isTall={isTall}
                            onOpen={() => openView(note)}
                            onMenu={(e) => {
                              setDesktopMenuAnchor(e.currentTarget);
                              setDesktopMenuNote(note);
                            }}
                            isSelected={selectedNotes.some((n) => n.id === note.id) && actionMode}
                            actionMode={actionMode}
                          />
                        </Box>
                      );
                    })}
                  </Box>
                )}
              </Box>
            </Box>
          ) : (
            // ─── MOBILE DISPLAY (UNTOUCHED ORIGINAL LAYOUT) ───
            <>
          <Box sx={{ display: "flex", flexDirection: "row", gap: 3, justifyContent: "space-between", mb: -4, px: 1 }}>
            <Typography zIndex={12} variant="h4" fontWeight="bold" sx={{ flex: 1, color: mode === "dark" ? "#fff" : "#000" }}>Notes</Typography>
            <Box zIndex={12} sx={{ display: "flex", flexDirection: "row", gap: 1, alignItems: "center" }}>
              <NotificationsPage />
            </Box>
          </Box>

          <AnimatePresence>
            {actionMode && selectedNote && (
              <>
                <Box onClick={() => setActionMode(false)} sx={{ position: "fixed", inset: 0, zIndex: 1300, WebkitOverflowScrolling: "touch", backdropFilter: "blur(10px) saturate(140%)", WebkitBackdropFilter: "blur(10px) saturate(140%)", background: "rgba(0, 0, 0, 0.4)" }} />
                <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }} style={{ position: "fixed", bottom: 20, width: "calc(100% - 32px)", maxWidth: "540px", mx: "auto", zIndex: 1301 }}>
                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1.5, p: "8px 16px", width: "100%", boxSizing: "border-box", "& .MuiButton-root": { textTransform: "none", fontWeight: 600, minWidth: 44, height: 38, px: 1.5, color: mode === "dark" ? "rgba(255, 255, 255, 0.8)" : "rgba(0, 0, 0, 0.7)"} }}>
                    <Stack direction="row" spacing={1} sx={{ width: "100%", alignItems: "center", justifyContent: "space-between" }}>
                      <Tooltip title="Share" TransitionComponent={Zoom} arrow>
                        <IconButton 
                          onClick={() => { setAddCollaboratorDrawerOpen(true); fetchCurrentUsersFriends(); }}
                          sx={{ color: 'text.secondary', p: 1.8, borderRadius: 8, backdropFilter: "blur(25px)", background: mode === "dark" ? "rgba(25, 25, 25, 0.75)" : "rgba(255, 255, 255, 0.35)", boxShadow: theme.palette.mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.1)` }}
                        >
                          <ShareIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      <Stack direction="row" spacing={0.5} sx={{ backdropFilter: "blur(25px)", background: mode === "dark" ? "rgba(25, 25, 25, 0.75)" : "rgba(255, 255, 255, 0.35)", p: 0.5, borderRadius: 8, boxShadow: theme.palette.mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.1)` }}>
                        <Tooltip title="Labels" TransitionComponent={Zoom} arrow>
                          <IconButton onClick={() => setAddLabelDrawerOpen(true)} sx={{ color: 'text.secondary', p: 1.5 }}><LabelIcon fontSize="small" /></IconButton>
                        </Tooltip>
                        <Tooltip title="Edit Note" TransitionComponent={Zoom} arrow>
                          <IconButton onClick={() => { navigate(`/notes/${selectedNote.id}/workspace`); setActionMode(false); }} sx={{ color: 'text.secondary', p: 1.5 }}><EditIcon fontSize="small" /></IconButton>
                        </Tooltip>
                        <Tooltip title="Pin Note" TransitionComponent={Zoom} arrow>
                          <IconButton onClick={() => { handlePinNote(selectedNote); setActionMode(false); }} sx={{ color: 'text.secondary', p: 1.5 }}><PushPinIcon fontSize="small" /></IconButton>
                        </Tooltip>
                      </Stack>

                      <Tooltip title="Delete Note" TransitionComponent={Zoom} arrow>
                        <IconButton 
                          color="error" onClick={() => { setNoteToDelete(selectedNote); setDeleteDialogOpen(true); }} 
                          sx={{ color: 'text.secondary', p: 1.8, borderRadius: 8, backdropFilter: "blur(25px)", background: mode === "dark" ? "rgba(25, 25, 25, 0.75)" : "rgba(255, 255, 255, 0.35)", boxShadow: theme.palette.mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.1)` }}
                        >
                          <DeleteOutlineIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </Box>
                </motion.div>

                <motion.div initial={{ scale: 0.95, opacity: 0, y: 10 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 10 }} style={{ position: "fixed", mx: "auto", zIndex: 1300, width: "calc(100% - 32px)", maxWidth: "540px", maxHeight: "75vh", display: "flex", flexDirection: "column" }}>
                  <Box>
                    <Box sx={{ borderRadius: 8, p: 3, mb: 2, height: 150, background: mode === "dark" ? "rgba(20, 20, 20, 0.75)" : "rgba(255, 255, 255, 0.55)", boxShadow: theme.palette.mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.1)` }}>
                      <Typography variant="h5" fontWeight={700} sx={{ borderBottom: `2px solid ${mode === "dark" ? "#f1f1f111" : "#0c0c0c11"}`, pb: 1 }}>{selectedNote.title || "Untitled"}</Typography>
                      <Box onClick={() => navigate(`/notes/${selectedNote.id}`)} sx={{ mt: 2, cursor: "pointer" }}>
                        {selectedNote?.content ? (
                          <>
                            <ReactMarkdown children={selectedNote.content.length > 100 ? `${selectedNote.content.substring(0, 100)}... ` : selectedNote.content} />
                            {selectedNote.content.length > 140 && <Link component="button" variant="body1" underline="hover" onClick={(e) => { e.stopPropagation(); }} sx={{ fontSize: "0.95rem", fontWeight: 600, color: "#7e7e7e", textDecoration: "underline", ml: 0.5, cursor: "pointer" }}>Read more</Link>}
                          </>
                        ) : (
                          <Typography variant="body1" sx={{ fontStyle: 'italic', color: 'text.secondary' }}>*No Content*</Typography>
                        )}
                      </Box>
                    </Box>

                    <Box sx={{ flex: 1, overflowY: "auto", pr: 1, height: 400, borderRadius: 8, p: 3, background: mode === "dark" ? "rgba(20, 20, 20, 0.75)" : "rgba(255, 255, 255, 0.55)", boxShadow: theme.palette.mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255, 255, 255, 0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)` }}>
                      <Typography variant="h6" fontWeight="800" sx={{ mb: 3, textTransform: "uppercase", fontSize: "0.85rem", color: "text.secondary" }}>Note Details</Typography>
                      <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        <Box sx={{ p: 2.5, borderRadius: 6, background: mode === "dark" ? "rgba(255, 255, 255, 0.01)" : "rgba(0, 0, 0, 0.01)", border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)"}` }}>
                          <Typography variant="subtitle2" sx={{ color: theme.palette.text.secondary, fontWeight: 700, mb: 2, textTransform: "uppercase", fontSize: "0.75rem" }}>Authors & Sharing</Typography>
                          <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 4 }}>
                            <Box sx={{ flex: 1 }}>
                              <Typography variant="caption" sx={{ color: theme.palette.text.secondary, fontWeight: 600, display: "block", mb: 1 }}>Created By:</Typography>
                              {selectedNote?.owners && selectedNote.owners.length > 0 ? (
                                <Box sx={{ display: "inline-flex", alignItems: "center", gap: 1, background: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)", borderRadius: "20px", pl: 0.5, pr: 1.5, py: 0.5 }}>
                                  <Avatar src={sharedUsersInfo[selectedNote.owners[0]]?.photoURL || ""} alt={sharedUsersInfo[selectedNote.owners[0]]?.username || "User"} sx={{ width: 22, height: 22, fontSize: 11, bgcolor: theme.palette.secondary.main, color: "#fff" }}>{sharedUsersInfo[selectedNote.owners[0]]?.username ? sharedUsersInfo[selectedNote.owners[0]].username[0].toUpperCase() : "U"}</Avatar>
                                  <Typography variant="body2" sx={{ color: theme.palette.text.primary, fontSize: 13, fontWeight: 500 }}>{sharedUsersInfo[selectedNote.owners[0]]?.username || selectedNote.owners[0].slice(0, 6) + "..."}</Typography>
                                </Box>
                              ) : <Typography variant="body2" sx={{ color: "text.disabled", fontStyle: "italic" }}>Unknown</Typography>}
                            </Box>
                            <Box sx={{ flex: 2 }}>
                              <Typography variant="caption" sx={{ color: theme.palette.text.secondary, fontWeight: 600, display: "block", mb: 1 }}>Collaborators:</Typography>
                              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ gap: 0.5 }}>
                                {selectedNote?.sharedWith && selectedNote.sharedWith.length > 0 ? selectedNote.sharedWith.map((uid) => (
                                  <Box key={uid} sx={{ display: "flex", alignItems: "center", gap: 1, background: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)", borderRadius: "20px", pl: 0.5, pr: 1.5, py: 0.5 }}>
                                    <Avatar src={sharedUsersInfo[uid]?.photoURL || ""} sx={{ width: 22, height: 22, fontSize: 11, bgcolor: theme.palette.primary.main, color: "#fff" }}>{sharedUsersInfo[uid]?.username ? sharedUsersInfo[uid].username[0].toUpperCase() : "U"}</Avatar>
                                    <Typography variant="body2" sx={{ color: theme.palette.text.primary, fontSize: 13, fontWeight: 500 }}>{sharedUsersInfo[uid]?.username || uid.slice(0, 6) + "..."}</Typography>
                                  </Box>
                                )) : <Typography variant="body2" sx={{ color: "text.disabled", fontStyle: "italic", mt: 0.5 }}>Private Note</Typography>}
                              </Stack>
                            </Box>
                          </Box>
                        </Box>

                        <Box sx={{ p: 0.5 }}>
                          <Typography variant="subtitle2" sx={{ color: theme.palette.text.secondary, fontWeight: 700, mb: 2, pl: 1, textTransform: "uppercase", fontSize: "0.75rem" }}>Properties & Style</Typography>
                          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                            <Box sx={{ p: 2.5, borderRadius: 6, background: mode === "dark" ? "rgba(255, 255, 255, 0.01)" : "rgba(0, 0, 0, 0.01)", border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)"}` }}>
                              <Typography variant="caption" sx={{ color: theme.palette.text.secondary, fontWeight: 600, display: "block", mb: 1 }}>Labels:</Typography>
                              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ gap: 0.5 }}>
                                {selectedNote?.labels && selectedNote.labels.length > 0 ? selectedNote.labels.map((label) => <Chip key={label} icon={<LabelIcon sx={{ color: mode === "dark" ? "#fff" : "#000", fontSize: "14px !important" }} />} label={label} size="small" sx={{ fontSize: "0.75rem", borderRadius: "8px", fontWeight: 500, color: mode === "dark" ? "#fff" : "#000", background: mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" }} />) : <Typography variant="body2" sx={{ color: "text.disabled", fontStyle: "italic" }}>No labels assigned</Typography>}
                              </Stack>
                            </Box>
                            <Box sx={{ display: "flex", gap: 2 }}>
                              <Box sx={{ p: 2.5, width: "50%", borderRadius: 6, background: mode === "dark" ? "rgba(255, 255, 255, 0.01)" : "rgba(0, 0, 0, 0.01)", border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)"}` }}>
                                <Typography variant="caption" sx={{ color: theme.palette.text.secondary, fontWeight: 600, display: "block", mb: 0.5 }}>Status:</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 700, color: selectedNote?.pinned ? "success.main" : "text.disabled", fontSize: 13 }}>{selectedNote?.pinned ? "📌 Pinned" : "Regular Note"}</Typography>
                              </Box>
                              <Box sx={{ p: 2.5, width: "50%", borderRadius: 6, background: mode === "dark" ? "rgba(255, 255, 255, 0.01)" : "rgba(0, 0, 0, 0.01)", border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)"}` }}>
                                <Typography variant="caption" sx={{ color: theme.palette.text.secondary, fontWeight: 600, display: "block", mb: 0.5 }}>Active Font:</Typography>
                                <Typography variant="body2" sx={{ fontWeight: 600, textTransform: "capitalize", fontFamily: dynamicFontFamily, color: "primary.main", fontSize: 13 }}>{selectedNote?.fontStyle || "Monospace"}</Typography>
                              </Box>
                            </Box>
                          </Box>
                        </Box>

                        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                          <Box sx={{ p: 2, borderRadius: 6, background: mode === "dark" ? "rgba(255, 255, 255, 0.005)" : "rgba(0, 0, 0, 0.005)", border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.03)"}` }}>
                            <Typography variant="subtitle2" sx={{ color: theme.palette.text.secondary, fontWeight: 600, mb: 0.5 }}>Created On:</Typography>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
                              <Typography variant="body2" sx={{ fontWeight: 600, color: "text.primary" }}>{selectedNote?.createdAt?.toDate ? selectedNote.createdAt.toDate().toLocaleDateString(undefined, { dateStyle: 'medium' }) : selectedNote?.createdAt ? new Date(selectedNote.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' }) : "N/A"}</Typography>
                              <Typography variant="body2" sx={{ fontWeight: 500, color: "text.secondary" }}>@ {selectedNote?.createdAt?.toDate ? selectedNote.createdAt.toDate().toLocaleTimeString(undefined, { timeStyle: 'short', hour12: true }) : selectedNote?.createdAt ? new Date(selectedNote.createdAt).toLocaleTimeString(undefined, { timeStyle: 'short', hour12: true }) : "N/A"}</Typography>
                            </Box>
                          </Box>
                          <Box sx={{ p: 2, borderRadius: 6, background: mode === "dark" ? "rgba(255, 255, 255, 0.005)" : "rgba(0, 0, 0, 0.005)", border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.03)"}` }}>
                            <Typography variant="subtitle2" sx={{ color: theme.palette.text.secondary, fontWeight: 600, mb: 0.5 }}>Note ID:</Typography>
                            <Typography variant="body2" sx={{ fontFamily: "monospace", color: "text.secondary", fontSize: "0.8rem", pt: 0.3 }}>{selectedNote?.id || "N/A"}</Typography>
                          </Box>
                        </Box>
                      </Box>
                    </Box>
                  </Box>
                </motion.div>
              </>
            )}
          </AnimatePresence>

<Box sx={{ position: "sticky", top: 0, zIndex: 10, pb: 3, px: 0, pt: 6.5, backgroundColor: "transparent" }}>
  <Box px={1}>
    
    {/* Search Field & Floating Filter Drawer Button Module */}
    <Box sx={{ display: "flex", gap: 1.5, alignItems: "center", mb: 2 }}>
      <TextField
        size="small" 
        placeholder="Search notes..." 
        variant="outlined" 
        value={searchDisplayValue} 
        onChange={handleSearchChange}
        InputProps={{ 
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon sx={{ color: mode === "dark" ? "rgba(255, 255, 255, 0.5)" : "rgba(0, 0, 0, 0.4)", mr: 1, fontSize: "1.25rem" }} />
            </InputAdornment>
          ) 
        }}
        sx={{
          flex: 1,
          "& .MuiOutlinedInput-root": {
            color: mode === "dark" ? "#fff" : "#111", 
            borderRadius: 8, 
            height: 44,
            backdropFilter: "blur(10px)", 
            WebkitBackdropFilter: "blur(10px)", 
            backgroundColor: mode === "dark" ? "rgba(0, 0, 0, 0.2)" : "rgba(255, 255, 255, 0.2)",
            boxShadow: mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.1)`,
            border: "0px solid", 
            borderColor: mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)", 
            transition: "all 0.2s ease-in-out", 
            "& fieldset": { border: "none" },
            "&:hover": { backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.05)", borderColor: mode === "dark" ? "rgba(255, 255, 255, 0.18)" : "rgba(0, 0, 0, 0.12)" },
            "&.Mui-focused": { backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.04)" : "rgba(255, 255, 255, 0.8)", borderColor: mode === "dark" ? "rgba(255, 255, 255, 0)" : "primary.main", boxShadow: mode === "dark" ? `0 0 0 3px rgba(255, 255, 255, 0.05)` : `0 0 0 3px rgba(25, 118, 210, 0.15)` }
          },
          "& .MuiOutlinedInput-input": { py: 1.2, fontSize: "0.9rem", color: mode === "dark" ? "rgba(255, 255, 255, 0.9)" : "rgba(0, 0, 0, 0.85)", "&::placeholder": { color: mode === "dark" ? "rgba(255, 255, 255, 0.4)" : "rgba(0, 0, 0, 0.4)", opacity: 1 } }
        }}
      />

      {/* Redesigned Floating Morphic Filter Framework Key Trigger */}
      <IconButton
        onClick={() => setFilterDrawerOpen(true)} // Declare state [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
        sx={{
          width: 44,
          height: 44,
          borderRadius: 8,
          boxShadow: mode === "dark" 
            ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` 
            : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.1)`,
          backgroundColor: mode === "dark" ? "rgba(0, 0, 0, 0.2)" : "rgba(255, 255, 255, 0.2)",
          color: mode === "dark" ? "rgba(255, 255, 255, 0.8)" : "rgba(0, 0, 0, 0.7)",
          backdropFilter: "blur(10px)",
          transition: "all 0.25s cubic-bezier(0.22, 0.61, 0.36, 1)",
          "&:hover": { 
            backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.05)",
            transform: "scale(1.03)"
          }
        }}
      >
        <FilterListIcon />
      </IconButton>
    </Box>

    {/* Horizontal Context Inline Stream Track */}
    <Stack direction="row" spacing={1} sx={{ ...OVERFLOW_SX, mb: 1, pb: 0.5 }}>
      {["All", "Pinned", "Shared", ...labels].map((label) => {
        const isSelected = selectedLabelFilter === label;
        return (
          <Chip
            key={label} 
            label={label === "Pinned" ? "📌 Pinned" : label} 
            clickable 
            onClick={() => setSelectedLabelFilter(label)}
            sx={{
              borderRadius: 4, 
              fontSize: "0.85rem", 
              fontWeight: isSelected ? 600 : 500, 
              px: 0.5, 
              transition: "all 0.2s ease-in-out", 
              backdropFilter: "blur(10px)", 
              WebkitBackdropFilter: "blur(10px)", 
              border: "0px solid",
              ...(isSelected ? { backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.9)" : "rgba(0, 0, 0, 0.85)", color: mode === "dark" ? "#000" : "#fff", borderColor: "transparent", boxShadow: mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.05)`, "&:hover": { backgroundColor: mode === "dark" ? "#ffffff" : "#000000" } } : { backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0)" : "rgba(0, 0, 0, 0.03)", color: mode === "dark" ? "rgba(255, 255, 255, 0.7)" : "rgba(0, 0, 0, 0.65)", borderColor: mode === "dark" ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.05)", boxShadow: mode === "dark" ? `inset 0 1px 1px rgba(255, 255, 255, 0.08)` : `inset 0 1px 1px rgba(255, 255, 255, 0.6)`, "&:hover": { backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.09)" : "rgba(0, 0, 0, 0.06)", borderColor: mode === "dark" ? "rgba(255, 255, 255, 0.15)" : "rgba(0, 0, 0, 0.12)", color: mode === "dark" ? "#fff" : "#000" } })
            }}
          />
        );
      })}
    </Stack>
  </Box>
  {/* Apple Photos / iOS Style Deep Blur Top Cover Mask */}
  <Box sx={{ position: "absolute", top: -5, left: 0, right: 0, height: 200, zIndex: -1, mx: -2, pointerEvents: "none", backdropFilter: "blur(80px)", WebkitBackdropFilter: "blur(80px)", maskImage: `linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 18%, rgba(0,0,0,0.72) 38%, rgba(0,0,0,0.42) 62%, rgba(0,0,0,0.12) 82%, rgba(0,0,0,0) 100%)`, WebkitMaskImage: `linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.92) 18%, rgba(0,0,0,0.72) 38%, rgba(0,0,0,0.42) 62%, rgba(0,0,0,0.12) 82%, rgba(0,0,0,0) 100%)`, background: mode === "dark" ? `linear-gradient(to bottom, rgba(0,0,0,0), rgba(0,0,0,0))` : `linear-gradient(to bottom, rgba(255,255,255,0), rgba(255,255,255,0))` }} />
</Box>

          <Box sx={TRANSPARENT_CONTENT_SX} px={1}>
            <CardContent sx={CARD_STATIC_SX}>
              {loading ? ( <Box sx={{ display: "flex", justifyContent: "center", py: 1 }}><CircularProgress /></Box> ) : (
                <Box>
                  <Stack spacing={1.4}>
                    {[...pinnedNotes, ...unpinnedNotes].map((note) => (
                      <div key={note.id} style={{ filter: actionMode ? "blur(4px)" : "none", opacity: actionMode ? 0.35 : 1, transition: "all 0.3s ease" }}>
                        <NoteCard note={note} mode={mode} theme={theme} onOpen={() => openView(note)} onMenu={() => { setSelectedNotes([note]); setSelectedNote(note); setActionMode(true); }} isSelected={selectedNotes.some(n => n.id === note.id) && actionMode} actionMode={actionMode} />
                      </div>
                    ))}
                  </Stack>
                </Box>
              )}
            </CardContent>
          </Box>
            </>
          )}


{/* Premium Glassmorphic Configuration Matrix Drawer */}
<SwipeableDrawer
  anchor="bottom"
  open={filterDrawerOpen}
  onClose={() => setFilterDrawerOpen(false)}
  onOpen={() => {}}
  disableSwipeToOpen
  sx={{ zIndex: 1500 }}
  PaperProps={{
    sx: {
      borderRadius: 8,
      p: 3.5,
      pb: 4,
      background: mode === "dark" ? "rgba(20, 20, 20, 0.15)" : "rgba(255, 255, 255, 0.45)",
      backdropFilter: "blur(30px) saturate(160%)",
      WebkitBackdropFilter: "blur(30px) saturate(160%)",
      boxShadow: mode === "dark" 
        ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07), 0 20px 50px rgba(0,0,0,0.5)` 
        : `inset 0 1px 1px rgba(255, 255, 255, 0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1), 0 20px 50px rgba(0,0,0,0.05)`,
      maxWidth: 480,
      mx: "auto",
      m: 2
    }
  }}
  ModalProps={{
    BackdropProps: { sx: { backdropFilter: "blur(12px)", backgroundColor: "rgba(0,0,0,0.25)" } }
  }}
>

  
            <Box sx={{ display: "flex", justifyContent: "center", py: -1.5, pb: 3 }}>
              <Box
                sx={{
                  width: 60, height: 5, borderRadius: 999,
                  background: mode === "dark" ? "#f1f1f127" : "#0c0c0c3e",
                  backdropFilter: "blur(12px)", cursor: "grab", transition: "all .25s ease",
                  "&:hover": { width: 72 },
                  "&:active": { cursor: "grabbing", transform: "scale(0.95)" },
                }}
              />
            </Box>

  {/* Header Section */}
  <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
    <Typography variant="h6" fontWeight={650}>
      Display Configurations
    </Typography>
  </Box>

  <Stack spacing={3}>
    
    {/* Deck 1: Sort Order Metric Tab Matrix */}
    <Box>
      <Typography variant="caption" sx={{ display: "block", mb: 1, letterSpacing: "0.06em", color: mode === "dark" ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.4)" }}>
        SORT ORDER METRIC
      </Typography>
      
      <ToggleButtonGroup
        value={sortOption}
        exclusive
        onChange={(e, next) => next && setSortOption(next)}
        size="small"
        fullWidth
        sx={{
          borderRadius: 4,
          backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.02)" : "rgba(0, 0, 0, 0.02)",
          border: `1px solid ${mode === "dark" ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.05)"}`,
          p: "3px",
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "4px",
          "& .MuiToggleButton-root": {
            border: "none !important", 
            borderRadius: 3, 
            py: 1, 
            fontWeight: 700, 
            fontSize: "0.8rem", 
            textTransform: "none",
            color: mode === "dark" ? "rgba(255, 255, 255, 0.4)" : "rgba(0, 0, 0, 0.4)",
            transition: "all 0.2s cubic-bezier(0.22, 0.61, 0.36, 1)",
            "&:hover": { backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.03)" },
            "&.Mui-selected": {
              backgroundColor: mode === "dark" ? "#ffffff" : "#111111",
              color: mode === "dark" ? "#000000" : "#ffffff",
              boxShadow: "0 4px 12px rgba(0,0,0,0.08)"
            }
          }
        }}
      >
        <ToggleButton value="newest">Newest First</ToggleButton>
        <ToggleButton value="oldest">Oldest First</ToggleButton>
        <ToggleButton value="title-asc">Title A–Z</ToggleButton>
        <ToggleButton value="title-desc">Title Z–A</ToggleButton>
      </ToggleButtonGroup>
    </Box>

    {/* Deck 2: Notes Layout Mode Toggle */}
    <Box>
      <Typography variant="caption" sx={{ display: "block", mb: 1, letterSpacing: "0.06em", color: mode === "dark" ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.4)" }}>
        INTERFACE LAYOUT matrix
      </Typography>
      <ToggleButtonGroup
        value={viewMode}
        exclusive
        onChange={(e, next) => next && setViewMode(next)}
        size="small"
        fullWidth
        sx={{
          borderRadius: 4,
          backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.02)" : "rgba(0, 0, 0, 0.02)",
          border: `1px solid ${mode === "dark" ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.05)"}`,
          p: "3px",
          "& .MuiToggleButton-root": {
            border: "none", borderRadius: 3, py: 1, fontWeight: 700, fontSize: "0.8rem", textTransform: "none",
            color: mode === "dark" ? "rgba(255, 255, 255, 0.4)" : "rgba(0, 0, 0, 0.4)",
            transition: "all 0.2s cubic-bezier(0.22, 0.61, 0.36, 1)",
            "&:hover": { backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.03)" },
            "&.Mui-selected": {
              backgroundColor: mode === "dark" ? "#ffffff" : "#111111",
              color: mode === "dark" ? "#000000" : "#ffffff",
              boxShadow: "0 4px 12px rgba(0,0,0,0.08)"
            }
          }
        }}
      >
        <ToggleButton value="list"><ViewListIcon sx={{ mr: 1, fontSize: "1.1rem" }} /> Standard List</ToggleButton>
        <ToggleButton value="grid"><ViewModuleIcon sx={{ mr: 1, fontSize: "1.1rem" }} /> Grid Deck</ToggleButton>
      </ToggleButtonGroup>
    </Box>

    {/* Deck 3: Dynamic Label Substructures */}
    <Box>
      <Typography variant="caption" sx={{ display: "block", mb: 1, letterSpacing: "0.06em", color: mode === "dark" ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.4)" }}>
        LABEL SCOPE REGISTER
      </Typography>
      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, p: 1, backgroundColor: "transparent", border: `0px solid ${mode === "dark" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.03)"}` }}>
        {["All", "Pinned", "Shared", ...labels].map((label) => {
          const isSelected = selectedLabelFilter === label;
          return (
            <Chip
              key={label}
              label={label === "Pinned" ? "📌 Pinned" : label}
              clickable
              onClick={() => { setSelectedLabelFilter(label); setFilterDrawerOpen(false); }}
              sx={{
                borderRadius: 3, fontWeight: 700, fontSize: "0.75rem", height: 28,
                transition: "all 0.2s ease",
                backgroundColor: isSelected ? (mode === "dark" ? "#fff" : "#111") : (mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)"),
                color: isSelected ? (mode === "dark" ? "#000" : "#fff") : "inherit",
                border: `1px solid ${isSelected ? "transparent" : mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)"}`
              }}
            />
          );
        })}
      </Box>
    </Box>

  </Stack>
</SwipeableDrawer>

          {/* COLLABORATORS DRAWER */}
          <SwipeableDrawer
            anchor="bottom"
            open={addCollaboratorDrawerOpen}
            onClose={() => { setAddCollaboratorDrawerOpen(false); setSearchCollaboratorQuery(""); }}
            onOpen={() => {}}
            disableSwipeToOpen
            sx={{ zIndex: 1400 }}
            PaperProps={{
              sx: {
                borderRadius: 8, p: 4, minHeight: "50vh", maxHeight: "80vh",backgroundImage: "none",
                background: mode === "dark" ? "rgba(20,20,20,0.08)" : "rgba(255,255,255,0.39)", backdropFilter: "blur(20px)",
                boxShadow: theme.palette.mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                mx: "auto", m: 2
              },
            }}
            ModalProps={{ BackdropProps: { sx: { backdropFilter: "blur(10px)", backgroundColor: "rgba(0,0,0,0)" } } }}
          >
            <Box sx={{ display: "flex", justifyContent: "center", py: -1.5, pb: 3 }}>
              <Box
                sx={{
                  width: 60, height: 5, borderRadius: 999,
                  background: mode === "dark" ? "#f1f1f127" : "#0c0c0c3e",
                  backdropFilter: "blur(12px)", cursor: "grab", transition: "all .25s ease",
                  "&:hover": { width: 72 },
                  "&:active": { cursor: "grabbing", transform: "scale(0.95)" },
                }}
              />
            </Box>

            <Typography variant="h6" fontWeight={700} mb={2}>Collaborators</Typography>
            <TextField
              placeholder="Search friends by name or email..." value={searchCollaboratorQuery} onChange={(e) => setSearchCollaboratorQuery(e.target.value)} fullWidth variant="outlined" size="small"
              InputProps={{ startAdornment: (<InputAdornment position="start"><SearchIcon fontSize="small" style={{ color: "gray" }} /></InputAdornment>) }}
              sx={{
                width: "100%", mb: 2,
                "& .MuiOutlinedInput-root": {
                  color: mode === "dark" ? "#fff" : "#111", borderRadius: 3, backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.03)" : "rgba(0, 0, 0, 0.02)",
                  boxShadow: mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.1)`, border: "0px solid", "& fieldset": { border: "none" },
                  "&:hover": { backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.05)" },
                  "&.Mui-focused": { backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.04)" : "rgba(255, 255, 255, 0.8)", boxShadow: mode === "dark" ? `0 0 0 3px rgba(255, 255, 255, 0.05)` : `0 0 0 3px rgba(25, 118, 210, 0.15)` }
                }
              }}
            />
            {loadingFriends ? <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}><CircularProgress size={28} color="inherit" /></Box> : (
              <List dense sx={{ width: '100%', maxHeight: "50vh", overflowY: "auto" }}>
                {filteredFriends.length > 0 ? filteredFriends.map((friend) => {
                  const isAdded = collaborators.includes(friend.uid);
                  return (
                    <ListItem key={friend.uid} disablePadding secondaryAction={
                      <IconButton edge="end" onClick={() => handleToggleCollaborator(friend.uid)} color={isAdded ? "success" : "default"} sx={{ borderRadius: "20px", background: mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.8)", backdropFilter: "blur(10px)", boxShadow: theme.palette.mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)` }}>
                        {isAdded ? <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, px: 0.5 }}><span style={{ fontSize: "0.75rem", fontWeight: 700 }}>Added</span></Box> : <AddIcon fontSize="small" />}
                      </IconButton>
                    } sx={{ py: 1 }}>
                      <ListItemAvatar><Avatar src={friend.photoURL || friend.profilePic} sx={{ width: 40, height: 40, fontWeight: 700, bgcolor: theme.palette.primary.main, color: mode === "dark" ? "#000" : "#fff" }}>{friend.name.charAt(0).toUpperCase()}</Avatar></ListItemAvatar>
                      <ListItemText primary={friend.name} secondary={friend.username} primaryTypographyProps={{ fontWeight: 600, sx: { pl: 1 } }} secondaryTypographyProps={{ sx: { pl: 1 } }} />
                    </ListItem>
                  );
                }) : <Typography variant="body2" color="text.secondary" sx={{ mt: 2, fontStyle: "italic", textAlign: "center" }}>No friends match your search criterion.</Typography>}
              </List>
            )}
          </SwipeableDrawer>

          {/* LABELS DRAWER */}
          <SwipeableDrawer
            anchor="bottom"
            open={addLabelDrawerOpen}
            onClose={() => { setAddLabelDrawerOpen(false); setNewLabelText(""); }}
            onOpen={() => {}}
            disableSwipeToOpen
            sx={{ zIndex: 1400 }}
            PaperProps={{
              sx: {
                borderRadius: 8, p: 4, minHeight: "20vh", maxHeight: "50vh",
                background: mode === "dark" ? "rgba(20,20,20,0.08)" : "rgba(255,255,255,0.39)", backdropFilter: "blur(10px)", backgroundImage: "none",
                boxShadow: theme.palette.mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`,
                mx: "auto", m: 2
              },
            }}
            ModalProps={{ BackdropProps: { sx: { backdropFilter: "blur(10px)", backgroundColor: "rgba(0,0,0,0)" } } }}
          >
            <Box sx={{ display: "flex", justifyContent: "center", py: -1.5, pb: 3 }}>
              <Box
                sx={{
                  width: 60, height: 5, borderRadius: 999,
                  background: mode === "dark" ? "#f1f1f127" : "#0c0c0c3e",
                  backdropFilter: "blur(12px)", cursor: "grab", transition: "all .25s ease",
                  "&:hover": { width: 72 },
                  "&:active": { cursor: "grabbing", transform: "scale(0.95)" },
                }}
              />
            </Box>

            <Typography variant="h6" fontWeight={700} mb={2}>Labels</Typography>
            <Box sx={{ display: "flex", gap: 1, mb: 3 }}>
              <TextField
                placeholder="Create new label..." value={newLabelText} onChange={(e) => setNewLabelText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAddNewLabel()} variant="outlined" size="small" fullWidth                
                sx={{
                  width: "100%",
                  "& .MuiOutlinedInput-root": {
                    color: mode === "dark" ? "#fff" : "#111", borderRadius: 3, backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0)" : "rgba(0, 0, 0, 0.02)",
                    boxShadow: mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0,0,0,0.1)`, border: "none", "& fieldset": { border: "none" },
                    "&:hover": { backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.05)" },
                    "&.Mui-focused": { backgroundColor: mode === "dark" ? "rgba(255, 255, 255, 0.04)" : "rgba(255, 255, 255, 0.8)", boxShadow: mode === "dark" ? `0 0 0 3px rgba(255, 255, 255, 0.05)` : `0 0 0 3px rgba(25, 118, 210, 0.15)` }
                  }
                }}
              />
              <IconButton onClick={handleAddNewLabel} color="primary" disabled={!newLabelText.trim()} sx={{ color: mode === "dark" ? "#fff" : "#000", background: mode === "dark" ? "rgba(255, 255, 255, 0.18)" : "rgba(255,255,255,0.8)", backdropFilter: "blur(10px)", boxShadow: theme.palette.mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`, borderRadius: 8 }}><AddIcon /></IconButton>
            </Box>
            <Typography variant="subtitle2" fontWeight={600} mb={1.5} color="text.secondary">Your Labels Collection</Typography>
            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", maxHeight: "25vh", overflowY: "auto" }}>
              {labels.length > 0 ? labels.map((label) => {
                const isSelected = noteLabels.includes(label);
                return (<Chip key={label} label={label} onClick={() => handleToggleLabelMemo(label)} variant={isSelected ? "filled" : "outlined"} sx={{ borderRadius: 6, px: 0.5, fontWeight: 600, border: 0, color: isSelected ? (mode === "dark" ? "#000" : "#fff") : "text.primary", backgroundColor: isSelected ? (mode === "dark" ? "#ffffff" : "rgba(21, 21, 21, 0.86)") : (mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.8)"), boxShadow: isSelected ? (mode === "dark" ? `inset 0 1px 1px rgba(52, 52, 52, 0.96), inset 0 -1px 1px rgba(31, 31, 31, 0.68)` : `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)`) : (mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`), backdropFilter: "blur(10px)" }} />);
              }) : <Typography variant="body2" color="text.secondary" fontStyle="italic">No labels created yet.</Typography>}
            </Box>
          </SwipeableDrawer>

          {/* Note Details Drawer */}
          <SwipeableDrawer
            anchor="bottom" open={detailsDrawerOpen} fullWidth onClose={() => setDetailsDrawerOpen(false)} onOpen={() => {}} disableSwipeToOpen disableDiscovery transitionDuration={{ enter: 200, exit: 150 }}
            PaperProps={{ sx: { borderRadius: 8, background: mode === "dark" ? "rgba(20, 20, 20, 0.08)" : "rgba(255, 255, 255, 0.39)", backgroundImage: "none", backdropFilter: "blur(20px)", p: 3, m: 2, height: "auto", maxHeight: "50vh", width: "80%", mx: "auto", boxShadow: theme.palette.mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)` } }}
          >
            <Box sx={{ display: "flex", justifyContent: "center", py: -1.5, pb: 3 }}>
              <Box
                sx={{
                  width: 60, height: 5, borderRadius: 999,
                  background: mode === "dark" ? "#f1f1f127" : "#0c0c0c3e",
                  backdropFilter: "blur(12px)", cursor: "grab", transition: "all .25s ease",
                  "&:hover": { width: 72 },
                  "&:active": { cursor: "grabbing", transform: "scale(0.95)" },
                }}
              />
            </Box>

            <Box sx={{ display: "flex", justifyContent: "center", py: -1.5, pb: 3 }}><Box sx={{ width: 60, height: 5, borderRadius: 999, background: mode === "dark" ? "#f1f1f127" : "#0c0c0c", backdropFilter: "blur(12px)", cursor: "grab", transition: "all .25s ease", "&:hover": { width: 72 }, "&:active": { cursor: "grabbing", transform: "scale(0.95)" } }} /></Box>
            <Typography variant="h6" fontWeight="800" sx={{ mb: 3, letterSpacing: "0.5px", textTransform: "uppercase", fontSize: "0.85rem", color: "text.secondary" }}>Note Details</Typography>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Box sx={{ p: 2.5, borderRadius: 4, background: mode === "dark" ? "rgba(255, 255, 255, 0.01)" : "rgba(0, 0, 0, 0.01)", border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)"}` }}>
                <Typography variant="subtitle2" sx={{ color: theme.palette.text.secondary, fontWeight: 700, mb: 2, textTransform: "uppercase", fontSize: "0.75rem", letterSpacing: "0.5px" }}>Authors & Sharing</Typography>
                <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 4 }}>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="caption" sx={{ color: theme.palette.text.secondary, fontWeight: 600, display: "block", mb: 1 }}>Created By:</Typography>
                    {selectedNote?.owners && selectedNote.owners.length > 0 ? (
                      <Box sx={{ display: "inline-flex", alignItems: "center", gap: 1, background: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)", borderRadius: "20px", pl: 0.5, pr: 1.5, py: 0.5 }}>
                        <Avatar src={sharedUsersInfo[selectedNote.owners[0]]?.photoURL || ""} sx={{ width: 22, height: 22, fontSize: 11, bgcolor: theme.palette.secondary.main, color: "#fff" }}>{sharedUsersInfo[selectedNote.owners[0]]?.username ? sharedUsersInfo[selectedNote.owners[0]].username[0].toUpperCase() : "U"}</Avatar>
                        <Typography variant="body2" sx={{ color: theme.palette.text.primary, fontSize: 13, fontWeight: 500 }}>{sharedUsersInfo[selectedNote.owners[0]]?.username || selectedNote.owners[0].slice(0, 6) + "..."}</Typography>
                      </Box>
                    ) : <Typography variant="body2" sx={{ color: "text.disabled", fontStyle: "italic" }}>Unknown</Typography>}
                  </Box>
                  <Box sx={{ flex: 2 }}>
                    <Typography variant="caption" sx={{ color: theme.palette.text.secondary, fontWeight: 600, display: "block", mb: 1 }}>Collaborators:</Typography>
                    <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ gap: 0.5 }}>
                      {selectedNote?.sharedWith && selectedNote.sharedWith.length > 0 ? selectedNote.sharedWith.map((uid) => (
                        <Box key={uid} sx={{ display: "flex", alignItems: "center", gap: 1, background: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)", borderRadius: "20px", pl: 0.5, pr: 1.5, py: 0.5 }}>
                          <Avatar src={sharedUsersInfo[uid]?.photoURL || ""} sx={{ width: 22, height: 22, fontSize: 11, bgcolor: theme.palette.primary.main, color: "#fff" }}>{sharedUsersInfo[uid]?.username ? sharedUsersInfo[uid].username[0].toUpperCase() : "U"}</Avatar>
                          <Typography variant="body2" sx={{ color: theme.palette.text.primary, fontSize: 13, fontWeight: 500 }}>{sharedUsersInfo[uid]?.username || uid.slice(0, 6) + "..."}</Typography>
                        </Box>
                      )) : <Typography variant="body2" sx={{ color: "text.disabled", fontStyle: "italic", mt: 0.5 }}>Private Note</Typography>}
                    </Stack>
                  </Box>
                </Box>
              </Box>

              <Box sx={{ p: 0.5 }}>
                <Typography variant="subtitle2" sx={{ color: theme.palette.text.secondary, fontWeight: 700, mb: 2, textTransform: "uppercase", fontSize: "0.75rem", letterSpacing: "0.5px" }}>Properties & Style</Typography>
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                  <Box sx={{ p: 2.5, borderRadius: 4, background: mode === "dark" ? "rgba(255, 255, 255, 0.01)" : "rgba(0, 0, 0, 0.01)", border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)"}` }}>
                    <Typography variant="caption" sx={{ color: theme.palette.text.secondary, fontWeight: 600, display: "block", mb: 1 }}>Labels:</Typography>
                    <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ gap: 0.5 }}>
                      {selectedNote?.labels && selectedNote.labels.length > 0 ? selectedNote.labels.map((label) => <Chip key={label} icon={<LabelIcon sx={{ color: mode === "dark" ? "#fff" : "#000", fontSize: "14px !important" }} />} label={label} size="small" sx={{ fontSize: "0.75rem", borderRadius: "8px", fontWeight: 500, color: mode === "dark" ? "#fff" : "#000", background: mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)" }} />) : <Typography variant="body2" sx={{ color: "text.disabled", fontStyle: "italic" }}>No labels assigned</Typography>}
                    </Stack>
                  </Box>
                  <Box sx={{ display: "flex", gap: 2 }}>
                    <Box sx={{ p: 2.5, width: "50%", borderRadius: 4, background: mode === "dark" ? "rgba(255, 255, 255, 0.01)" : "rgba(0, 0, 0, 0.01)", border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)"}` }}>
                      <Typography variant="caption" sx={{ color: theme.palette.text.secondary, fontWeight: 600, display: "block", mb: 0.5 }}>Status:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: selectedNote?.pinned ? "success.main" : "text.disabled", fontSize: 13 }}>{selectedNote?.pinned ? "📌 Pinned" : "Regular Note"}</Typography>
                    </Box>
                    <Box sx={{ p: 2.5, width: "50%", borderRadius: 4, background: mode === "dark" ? "rgba(255, 255, 255, 0.01)" : "rgba(0, 0, 0, 0.01)", border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)"}` }}>
                      <Typography variant="caption" sx={{ color: theme.palette.text.secondary, fontWeight: 600, display: "block", mb: 0.5 }}>Active Font:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 600, textTransform: "capitalize", fontFamily: dynamicFontFamily, color: "primary.main", fontSize: 13 }}>{selectedNote?.fontStyle || "Monospace"}</Typography>
                    </Box>
                  </Box>
                </Box>
              </Box>

              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                <Box sx={{ p: 2, borderRadius: 3, background: mode === "dark" ? "rgba(255, 255, 255, 0.005)" : "rgba(0, 0, 0, 0.005)", border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.03)"}` }}>
                  <Typography variant="subtitle2" sx={{ color: theme.palette.text.secondary, fontWeight: 600, mb: 0.5 }}>Created On:</Typography>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap" }}>
                    <Typography variant="body2" sx={{ fontWeight: 600, color: "text.primary" }}>{selectedNote?.createdAt?.toDate ? selectedNote.createdAt.toDate().toLocaleDateString(undefined, { dateStyle: 'medium' }) : selectedNote?.createdAt ? new Date(selectedNote.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' }) : "N/A"}</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 500, color: "text.secondary" }}>{selectedNote?.createdAt?.toDate ? selectedNote.createdAt.toDate().toLocaleTimeString(undefined, { timeStyle: 'short', hour12: true }) : selectedNote?.createdAt ? new Date(selectedNote.createdAt).toLocaleTimeString(undefined, { timeStyle: 'short', hour12: true }) : "N/A"}</Typography>
                  </Box>
                </Box>
                <Box sx={{ p: 2, borderRadius: 3, background: mode === "dark" ? "rgba(255, 255, 255, 0.005)" : "rgba(0, 0, 0, 0.005)", border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.03)"}` }}>
                  <Typography variant="subtitle2" sx={{ color: theme.palette.text.secondary, fontWeight: 600, mb: 0.5 }}>Note ID:</Typography>
                  <Typography variant="body2" sx={{ fontFamily: "monospace", color: "text.secondary", fontSize: "0.8rem", pt: 0.3 }}>{selectedNote?.id || "N/A"}</Typography>
                </Box>
              </Box>
            </Box>
          </SwipeableDrawer>

          {/* Premium Glassmorphic Delete Swipeable Bottom Sheet */}
          <SwipeableDrawer
            anchor="bottom" open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)} onOpen={() => {}} disableSwipeToOpen sx={{ zIndex: 1500 }}
            PaperProps={{ sx: { borderRadius: 8, p: 3, background: mode === "dark" ? "rgba(20, 20, 20, 0.08)" : "rgba(255,255,255,0.39)", backdropFilter: "blur(20px)", boxShadow: theme.palette.mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`, maxWidth: 540, mx: "auto", m: 3 } }}
            ModalProps={{
              BackdropProps: { sx: { backdropFilter: "blur(10px)", backgroundColor: "rgba(0,0,0,0)" } }
            }}
          >
            <Typography variant="h6" fontWeight="700" sx={{ textAlign: "center", color: mode === "dark" ? "#fff" : "#000", mb: 2 }}>Delete Note</Typography>
            <Box display="flex" flexDirection="column" alignItems="center" gap={2} sx={{ mb: 3 }}>
              <Box sx={{ width: 56, height: 56, borderRadius: "50%", backgroundColor: mode === "dark" ? "rgba(229, 57, 53, 0.15)" : "#ffebee", display: "flex", alignItems: "center", justifyContent: "center" }}><Typography sx={{ fontSize: 26 }}>🗑️</Typography></Box>
              <Typography variant="body1" textAlign="center" sx={{ fontWeight: 500, px: 2 }}>Are you sure you want to permanently delete <strong>{noteToDelete?.title || "this note"}</strong>?</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontStyle: "italic" }}>This change can't be undone.</Typography>
            </Box>
            <Stack direction="row" spacing={2} justifyContent="center" sx={{ pb: 1 }}>
              <Button variant="outlined" fullWidth onClick={() => setDeleteDialogOpen(false)} sx={{ textTransform: "none", background: mode === "dark" ? "rgba(255, 255, 255, 0.08)" : "rgba(255,255,255,0.42)", backdropFilter: "blur(10px)", boxShadow: theme.palette.mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`, borderRadius: 8, py: 1.2, fontWeight: 600, border: "none", color: mode === "dark" ? "#fff" : "#000", "&:hover": { backgroundColor: mode === "dark" ? "rgba(255,255,255,0.05)" : "#f5f5f5" } }}>Cancel</Button>
              <Button variant="contained" fullWidth onClick={async () => { await handleDeleteNote(noteToDelete.id); setDeleteDialogOpen(false); setActionMode(false); }} sx={{ textTransform: "none", background: mode === "dark" ? "rgba(229, 57, 53, 0.18)" : "rgba(255, 102, 102, 0.69)", backdropFilter: "blur(10px)", boxShadow: theme.palette.mode === "dark" ? `inset 0 1px 2px rgba(255, 255, 255, 0.11), inset 0 -1px 1px rgba(35, 35, 35, 0.07)` : `inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 1px rgba(0, 0, 0, 0.1)`, borderRadius: 8, py: 1.2, fontWeight: 600, color: mode === "dark" ? "#fff" : "#000", "&:hover": { backgroundColor: "#c62828" } }}>Delete Note</Button>
            </Stack>
          </SwipeableDrawer>

          {/* DESKTOP CONTEXT MENU DROPDOWN */}
<Menu
  anchorEl={desktopMenuAnchor}
  open={Boolean(desktopMenuAnchor)}
  onClose={() => {
    setDesktopMenuAnchor(null);
    setDesktopMenuNote(null);
  }}
  anchorOrigin={{
    vertical: "bottom",
    horizontal: "right",
  }}
  transformOrigin={{
    vertical: "top",
    horizontal: "right",
  }}
  slotProps={{
    paper: {
      sx: {
        mt: 1,
        p: 0.7,
        px: 0,
        minWidth: 195,
        borderRadius: 6,
        overflow: "hidden",
        backgroundImage: "none",
        bgcolor:
          mode === "dark"
            ? "rgba(0, 0, 0, 0.26)"
            : "rgba(255, 255, 255, 0.41)",
        backdropFilter: "blur(28px) saturate(180%)",
        WebkitBackdropFilter: "blur(28px) saturate(180%)",
        border: "1px solid",
        borderColor: mode === "dark" ? "#f1f1f111" : "#00000012",
        color: mode === "dark" ? "#dcdcdc" : "#000",

        "& .MuiMenu-list": {
          p: 0,
          display: "flex",
          flexDirection: "column",
          gap: "0px",
        },

        "& .MuiDivider-root": {
          my: 0.5,
          mx: 0.75,
          borderColor:
            mode === "dark"
              ? "rgba(255,255,255,0.09)"
              : "rgba(0,0,0,0.07)",
        },
      },
    },
  }}
>
  {[
    {
      label: "Edit",
      icon: <EditIcon />,
      action: () => {
        const targetNote = desktopMenuNote;
        setDesktopMenuAnchor(null);
        setDesktopMenuNote(null);
        if (targetNote) navigate(`/notes/${targetNote.id}/workspace`);
      },
    },
    {
      label: "Add Tags",
      icon: <LabelIcon />,
      action: () => {
        const targetNote = desktopMenuNote;
        setDesktopMenuAnchor(null);
        setDesktopMenuNote(null);
        if (targetNote) {
          setSelectedNote(targetNote);
          setAddLabelDrawerOpen(true);
        }
      },
    },
    {
      label: "Share",
      icon: <ShareIcon />,
      action: () => {
        const targetNote = desktopMenuNote;
        setDesktopMenuAnchor(null);
        setDesktopMenuNote(null);
        if (targetNote) {
          setSelectedNote(targetNote);
          setAddCollaboratorDrawerOpen(true);
          fetchCurrentUsersFriends();
        }
      },
    },
    {
      label: desktopMenuNote?.pinned ? "Unpin Note" : "Pin Note",
      icon: <PushPinIcon />,
      action: () => {
        const targetNote = desktopMenuNote;
        setDesktopMenuAnchor(null);
        setDesktopMenuNote(null);
        if (targetNote) handlePinNote(targetNote);
      },
    },
    {
      label: "Info",
      icon: <InfoIcon />,
      action: () => {
        const targetNote = desktopMenuNote;
        setDesktopMenuAnchor(null);
        setDesktopMenuNote(null);
        if (targetNote) {
          setInfoNote(targetNote);
          setInfoDrawerOpen(true);
        }
      },
    },
  ].map((item) => (
    <MenuItem
      key={item.label}
      onClick={item.action}
      sx={{
        minHeight: 44,
        pr: 1,
        pl: 0.1,
        py: 0.7,
        borderRadius: 4.5,
        gap: 1.05,
        transition: "background-color 160ms ease, transform 160ms ease",
        "&:hover": {
          bgcolor:
            mode === "dark"
              ? "rgba(255,255,255,0.07)"
              : "rgba(20,35,55,0.045)",
        },
        "&:active": {
          transform: "scale(0.985)",
        },
      }}
    >
      <ListItemIcon
        sx={{
          borderRadius: "11px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "text.secondary",
          "& .MuiSvgIcon-root": {
            fontSize: 20,
          },
        }}
      >
        {item.icon}
      </ListItemIcon>

      <ListItemText
        primary={item.label}
        primaryTypographyProps={{
          fontSize: "0.875rem",
          fontWeight: 600,
          letterSpacing: "-0.01em",
          color: "text.secondary",
        }}
      />
    </MenuItem>
  ))}

  <Divider />

  <MenuItem
    onClick={() => {
      const targetNote = desktopMenuNote;
      setDesktopMenuAnchor(null);
      setDesktopMenuNote(null);
      if (targetNote) {
        setNoteToDelete(targetNote);
        setDeleteDialogOpen(true);
      }
    }}
    sx={{
      minHeight: 44,
      pr: 1,
      pl: 0.1,
      py: 0.7,
      borderRadius: 4.5,
      gap: 1.05,
      color: "error.main",
      transition: "background-color 160ms ease, transform 160ms ease",
      "&:hover": {
        bgcolor: "rgba(244, 67, 54, 0.08)",
      },
      "&:active": {
        transform: "scale(0.985)",
      },
    }}
  >
    <ListItemIcon
      sx={{
        borderRadius: "11px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "error.main",
        "& .MuiSvgIcon-root": {
          fontSize: 20,
        },
      }}
    >
      <DeleteOutlineIcon />
    </ListItemIcon>

    <ListItemText
      primary="Delete"
      primaryTypographyProps={{
        fontSize: "0.875rem",
        fontWeight: 600,
        color: "error.main",
        letterSpacing: "-0.01em",
      }}
    />
  </MenuItem>
</Menu>

          {/* DESKTOP FILTER & SORT MENU */}
          <Menu
            anchorEl={filterMenuAnchor}
            open={Boolean(filterMenuAnchor)}
            onClose={() => setFilterMenuAnchor(null)}
            TransitionComponent={FluidMenuTransition}
            anchorOrigin={{
              vertical: "bottom",
              horizontal: "right",
            }}
            transformOrigin={{
              vertical: "top",
              horizontal: "right",
            }}
            slotProps={{
              paper: {
                elevation: 0,
                sx: {
                  mt: 1,
                  p: 0.6,
                  width: 260,
                  maxWidth: "calc(100vw - 32px)",
                  borderRadius: 6,
                  overflow: "hidden",
                  backgroundImage: "none",
                  bgcolor:
                    mode === "dark"
                      ? "rgba(18, 18, 18, 0.78)"
                      : "rgba(255, 255, 255, 0.78)",
                  backdropFilter: "blur(28px) saturate(180%)",
                  WebkitBackdropFilter: "blur(28px) saturate(180%)",
                  border: "1px solid",
                  borderColor:
                    mode === "dark"
                      ? "rgba(255, 255, 255, 0.08)"
                      : "rgba(0, 0, 0, 0.08)",
                  boxShadow:
                    mode === "dark"
                      ? "0 22px 45px -10px rgba(0, 0, 0, 0.8), inset 0 1px 1px rgba(255, 255, 255, 0.12)"
                      : "0 22px 45px -10px rgba(0, 0, 0, 0.15), inset 0 1px 2px rgba(255, 255, 255, 0.85)",
                  color: mode === "dark" ? "#dcdcdc" : "#000",

                  "& .MuiMenu-list": {
                    p: 0,
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: "2px",
                  },
                },
              },
            }}
          >
            {[
              {
                value: "newest",
                label: "Newest",
                icon: <ScheduleRoundedIcon />,
              },
              {
                value: "oldest",
                label: "Oldest",
                icon: <HistoryRoundedIcon />,
              },
              {
                value: "title-asc",
                label: "A–Z",
                icon: <SortByAlphaRoundedIcon />,
              },
              {
                value: "title-desc",
                label: "Z–A",
                icon: <SwapVertRoundedIcon />,
              },
            ].map((item) => {
              const isSelected = sortOption === item.value;
              return (
                <MenuItem
                  key={item.value}
                  selected={isSelected}
                  onClick={() => {
                    setSortOption(item.value);
                    setFilterMenuAnchor(null);
                  }}
                  sx={{
                    minWidth: "unset",
                    width: "100%",
                    minHeight: 56,
                    px: 0.5,
                    py: 0.9,
                    borderRadius: 4.5,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 0.5,
                    position: "relative",
                    transition:
                      "background-color 180ms cubic-bezier(0.16, 1, 0.3, 1), transform 180ms cubic-bezier(0.16, 1, 0.3, 1), border-color 180ms ease, box-shadow 180ms ease",
                    border: isSelected
                      ? mode === "dark"
                        ? "1px solid rgba(255, 255, 255, 0.16)"
                        : "1px solid rgba(0, 0, 0, 0.12)"
                      : "1px solid transparent",
                    "&:hover": {
                      bgcolor:
                        mode === "dark"
                          ? "rgba(255, 255, 255, 0.08)"
                          : "rgba(0, 0, 0, 0.05)",
                      transform: "translateY(-1.5px)",
                    },
                    "&.Mui-selected": {
                      bgcolor:
                        mode === "dark"
                          ? "rgba(255, 255, 255, 0.16)"
                          : "rgba(0, 0, 0, 0.09)",
                      boxShadow:
                        mode === "dark"
                          ? "0 4px 12px rgba(0, 0, 0, 0.3)"
                          : "0 4px 12px rgba(0, 0, 0, 0.06)",
                      "&:hover": {
                        bgcolor:
                          mode === "dark"
                            ? "rgba(255, 255, 255, 0.22)"
                            : "rgba(0, 0, 0, 0.13)",
                        transform: "translateY(-1.5px)",
                      },
                    },
                    "&:active": {
                      transform: "scale(0.95)",
                    },
                  }}
                >
                  <ListItemIcon
                    sx={{
                      minWidth: "unset !important",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      transition:
                        "transform 180ms cubic-bezier(0.16, 1, 0.3, 1), color 180ms ease",
                      transform: isSelected ? "scale(1.08)" : "scale(1)",
                      color: isSelected
                        ? mode === "dark"
                          ? "#ffffff"
                          : "#000000"
                        : mode === "dark"
                          ? "rgba(255, 255, 255, 0.55)"
                          : "rgba(0, 0, 0, 0.55)",
                      "& .MuiSvgIcon-root": {
                        fontSize: 20,
                      },
                    }}
                  >
                    {item.icon}
                  </ListItemIcon>

                  <ListItemText
                    primary={item.label}
                    sx={{ m: 0 }}
                    primaryTypographyProps={{
                      fontSize: "0.76rem",
                      fontWeight: isSelected ? 700 : 600,
                      letterSpacing: "-0.01em",
                      textAlign: "center",
                      lineHeight: 1.2,
                      color: isSelected
                        ? mode === "dark"
                          ? "#ffffff"
                          : "#000000"
                        : mode === "dark"
                          ? "rgba(255, 255, 255, 0.6)"
                          : "rgba(0, 0, 0, 0.6)",
                    }}
                  />
                </MenuItem>
              );
            })}
          </Menu>

          {/* NOTE INFO DRAWER */}
          <SwipeableDrawer
            anchor={isDesktop ? "right" : "bottom"}
            open={infoDrawerOpen}
            onClose={() => setInfoDrawerOpen(false)}
            onOpen={() => {}}
            disableSwipeToOpen
            sx={{ zIndex: 1450 }}
            PaperProps={{
              sx: {
                width: { xs: "100%", sm: 440, md: 460 },
                maxWidth: "100%",
                height: { xs: "auto", sm: "100%" },
                maxHeight: { xs: "85vh", sm: "100vh" },
                borderRadius: { xs: "24px 24px 0 0", sm: "24px 0 0 24px" },
                p: { xs: 3, sm: 3.5 },
                overflowY: "auto",
                background: mode === "dark" ? "rgba(18, 18, 22, 0.88)" : "rgba(255, 255, 255, 0.94)",
                backdropFilter: "blur(30px) saturate(180%)",
                WebkitBackdropFilter: "blur(30px) saturate(180%)",
                borderLeft: { sm: `1px solid ${mode === "dark" ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.08)"}` },
                boxShadow: mode === "dark"
                  ? "-16px 0 40px rgba(0,0,0,0.6), inset 0 1px 1px rgba(255,255,255,0.1)"
                  : "-16px 0 40px rgba(0,0,0,0.12), inset 0 1px 1px rgba(255,255,255,0.9)",
              },
            }}
            ModalProps={{
              BackdropProps: { sx: { backdropFilter: "blur(8px)", backgroundColor: "rgba(0,0,0,0.3)" } },
            }}
          >
            {!isDesktop && (
              <Box sx={{ display: "flex", justifyContent: "center", py: -1.5, pb: 2.5 }}>
                <Box
                  sx={{
                    width: 50,
                    height: 4,
                    borderRadius: 999,
                    background: mode === "dark" ? "#f1f1f127" : "#0c0c0c3e",
                  }}
                />
              </Box>
            )}

            {/* Header */}
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2.5 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.2 }}>
                <Box
                  sx={{
                    width: 38,
                    height: 38,
                    borderRadius: 3,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    bgcolor: mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)",
                    color: mode === "dark" ? "#fff" : "#000",
                  }}
                >
                  <InfoIcon fontSize="small" />
                </Box>
                <Typography variant="h6" fontWeight={800} sx={{ fontSize: "1.15rem" }}>
                  Note Details
                </Typography>
              </Box>
              <IconButton
                onClick={() => setInfoDrawerOpen(false)}
                size="small"
                sx={{
                  borderRadius: 3,
                  bgcolor: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                  "&:hover": { bgcolor: mode === "dark" ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)" },
                }}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>

            {/* Note Title & Overview Card */}
            <Box
              sx={{
                p: 2.5,
                borderRadius: 5,
                bgcolor: mode === "dark" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
                border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)"}`,
                mb: 2,
              }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1} mb={1}>
                <Typography variant="h6" fontWeight={700} sx={{ fontSize: "1.1rem", wordBreak: "break-word" }}>
                  {currentInfoNote?.title || "Untitled Note"}
                </Typography>
                {currentInfoNote?.pinned && (
                  <Chip
                    size="small"
                    icon={<PushPinIcon sx={{ fontSize: "13px !important" }} />}
                    label="Pinned"
                    color="success"
                    sx={{ fontWeight: 700, fontSize: "0.75rem", borderRadius: 2 }}
                  />
                )}
              </Stack>

              <Typography variant="caption" sx={{ display: "block", color: "text.secondary", fontWeight: 700, mb: 1, letterSpacing: 0.5 }}>
                CONTENT PREVIEW
              </Typography>
              <Box
                sx={{
                  maxHeight: 110,
                  overflowY: "auto",
                  p: 1.5,
                  borderRadius: 3,
                  bgcolor: mode === "dark" ? "rgba(0,0,0,0.2)" : "rgba(255,255,255,0.5)",
                  fontSize: "0.85rem",
                  color: mode === "dark" ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.75)",
                }}
              >
                {currentInfoNote?.content ? (
                  <ReactMarkdown components={createMdComponents(mode)}>
                    {currentInfoNote.content.slice(0, 300)}
                  </ReactMarkdown>
                ) : (
                  <Typography variant="body2" sx={{ fontStyle: "italic", opacity: 0.6 }}>
                    Empty note content
                  </Typography>
                )}
              </Box>
            </Box>

            {/* Mini Stats Bento Grid */}
            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1.5, mb: 2 }}>
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: 4,
                  textAlign: "center",
                  bgcolor: mode === "dark" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
                  border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)"}`,
                }}
              >
                <Typography variant="h6" fontWeight={800} sx={{ fontSize: "1.15rem" }}>
                  {infoWordCount}
                </Typography>
                <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 700, fontSize: "0.7rem", display: "block" }}>
                  WORDS
                </Typography>
              </Box>
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: 4,
                  textAlign: "center",
                  bgcolor: mode === "dark" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
                  border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)"}`,
                }}
              >
                <Typography variant="h6" fontWeight={800} sx={{ fontSize: "1.15rem" }}>
                  {infoCharCount}
                </Typography>
                <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 700, fontSize: "0.7rem", display: "block" }}>
                  CHARS
                </Typography>
              </Box>
              <Box
                sx={{
                  p: 1.5,
                  borderRadius: 4,
                  textAlign: "center",
                  bgcolor: mode === "dark" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
                  border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)"}`,
                }}
              >
                <Typography variant="h6" fontWeight={800} sx={{ fontSize: "1.15rem" }}>
                  ~{infoReadingTime}m
                </Typography>
                <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 700, fontSize: "0.7rem", display: "block" }}>
                  READ TIME
                </Typography>
              </Box>
            </Box>

            {/* Authors & Sharing */}
            <Box
              sx={{
                p: 2,
                borderRadius: 4,
                bgcolor: mode === "dark" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
                border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)"}`,
                mb: 2,
              }}
            >
              <Typography variant="caption" sx={{ display: "block", color: "text.secondary", fontWeight: 700, mb: 1.2, letterSpacing: 0.5 }}>
                AUTHORS & SHARING
              </Typography>
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1.2 }}>
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <Typography variant="body2" sx={{ color: "text.secondary", fontWeight: 600 }}>Created By</Typography>
                  {currentInfoNote?.owners && currentInfoNote.owners.length > 0 ? (
                    <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.8, px: 1, py: 0.4, borderRadius: 5, bgcolor: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)" }}>
                      <Avatar
                        src={sharedUsersInfo[currentInfoNote.owners[0]]?.photoURL || ""}
                        sx={{ width: 20, height: 20, fontSize: 10, bgcolor: theme.palette.secondary.main, color: "#fff" }}
                      >
                        {sharedUsersInfo[currentInfoNote.owners[0]]?.username ? sharedUsersInfo[currentInfoNote.owners[0]].username[0].toUpperCase() : "U"}
                      </Avatar>
                      <Typography variant="body2" fontWeight={600} fontSize={12}>
                        {sharedUsersInfo[currentInfoNote.owners[0]]?.username || (currentInfoNote.owners[0] === user?.uid ? "You" : currentInfoNote.owners[0].slice(0, 6) + "...")}
                      </Typography>
                    </Box>
                  ) : <Typography variant="body2" sx={{ color: "text.disabled", fontStyle: "italic" }}>Unknown</Typography>}
                </Box>

                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <Typography variant="body2" sx={{ color: "text.secondary", fontWeight: 600 }}>Collaborators</Typography>
                  <Button
                    size="small"
                    onClick={() => {
                      setSelectedNote(currentInfoNote);
                      setAddCollaboratorDrawerOpen(true);
                      fetchCurrentUsersFriends();
                    }}
                    startIcon={<ShareIcon sx={{ fontSize: "14px !important" }} />}
                    sx={{ fontSize: "0.78rem", py: 0.3, px: 1, textTransform: "none", borderRadius: 3 }}
                  >
                    Manage
                  </Button>
                </Box>

                <Stack direction="row" spacing={0.8} useFlexGap flexWrap="wrap">
                  {currentInfoNote?.sharedWith && currentInfoNote.sharedWith.length > 0 ? (
                    currentInfoNote.sharedWith.map((uid) => (
                      <Box key={uid} sx={{ display: "flex", alignItems: "center", gap: 0.8, bgcolor: mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)", borderRadius: 5, pl: 0.5, pr: 1.2, py: 0.4 }}>
                        <Avatar src={sharedUsersInfo[uid]?.photoURL || ""} sx={{ width: 20, height: 20, fontSize: 10, bgcolor: theme.palette.primary.main, color: "#fff" }}>
                          {sharedUsersInfo[uid]?.username ? sharedUsersInfo[uid].username[0].toUpperCase() : "U"}
                        </Avatar>
                        <Typography variant="caption" fontWeight={600}>
                          {sharedUsersInfo[uid]?.username || uid.slice(0, 6) + "..."}
                        </Typography>
                      </Box>
                    ))
                  ) : (
                    <Typography variant="caption" sx={{ color: "text.disabled", fontStyle: "italic" }}>
                      Private Note — not shared
                    </Typography>
                  )}
                </Stack>
              </Box>
            </Box>

            {/* Labels & Tags */}
            <Box
              sx={{
                p: 2,
                borderRadius: 4,
                bgcolor: mode === "dark" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
                border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)"}`,
                mb: 2,
              }}
            >
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.2 }}>
                <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 700, letterSpacing: 0.5 }}>
                  LABELS & TAGS
                </Typography>
                <Button
                  size="small"
                  onClick={() => {
                    setSelectedNote(currentInfoNote);
                    setAddLabelDrawerOpen(true);
                  }}
                  startIcon={<LabelIcon sx={{ fontSize: "14px !important" }} />}
                  sx={{ fontSize: "0.78rem", py: 0.3, px: 1, textTransform: "none", borderRadius: 3 }}
                >
                  Edit Tags
                </Button>
              </Box>
              <Stack direction="row" spacing={0.8} useFlexGap flexWrap="wrap">
                {currentInfoNote?.labels && currentInfoNote.labels.length > 0 ? (
                  currentInfoNote.labels.map((label) => (
                    <Chip
                      key={label}
                      label={label}
                      size="small"
                      sx={{
                        borderRadius: 2,
                        fontSize: "0.75rem",
                        fontWeight: 600,
                        bgcolor: mode === "dark" ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.06)",
                      }}
                    />
                  ))
                ) : (
                  <Typography variant="caption" sx={{ color: "text.disabled", fontStyle: "italic" }}>
                    No labels assigned
                  </Typography>
                )}
              </Stack>
            </Box>

            {/* Timestamps & Technical Details */}
            <Box
              sx={{
                p: 2,
                borderRadius: 4,
                bgcolor: mode === "dark" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
                border: `1px solid ${mode === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)"}`,
                mb: 3,
                display: "flex",
                flexDirection: "column",
                gap: 1.2,
              }}
            >
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 600 }}>Created Date</Typography>
                <Typography variant="caption" fontWeight={600}>
                  {currentInfoNote?.createdAt?.toDate
                    ? currentInfoNote.createdAt.toDate().toLocaleDateString(undefined, { dateStyle: "medium" })
                    : currentInfoNote?.createdAt
                    ? new Date(currentInfoNote.createdAt).toLocaleDateString(undefined, { dateStyle: "medium" })
                    : "N/A"}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 600 }}>Created Time</Typography>
                <Typography variant="caption" fontWeight={600}>
                  {currentInfoNote?.createdAt?.toDate
                    ? currentInfoNote.createdAt.toDate().toLocaleTimeString(undefined, { timeStyle: "short", hour12: true })
                    : currentInfoNote?.createdAt
                    ? new Date(currentInfoNote.createdAt).toLocaleTimeString(undefined, { timeStyle: "short", hour12: true })
                    : "N/A"}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 600 }}>Active Font</Typography>
                <Typography variant="caption" fontWeight={700} sx={{ textTransform: "capitalize" }}>
                  {currentInfoNote?.fontStyle || "Monospace"}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 600 }}>Note ID</Typography>
                <Typography variant="caption" sx={{ fontFamily: "monospace", opacity: 0.7 }}>
                  {currentInfoNote?.id || "N/A"}
                </Typography>
              </Box>
            </Box>

            {/* Bottom Action Buttons */}
            <Stack direction="row" spacing={1.5} sx={{ mt: "auto", pt: 1 }}>
              <Button
                variant="contained"
                fullWidth
                onClick={() => {
                  setInfoDrawerOpen(false);
                  navigate(`/notes/${currentInfoNote?.id}/workspace`);
                }}
                startIcon={<EditIcon />}
                sx={{
                  py: 1.2,
                  borderRadius: 6,
                  textTransform: "none",
                  fontWeight: 700,
                  bgcolor: mode === "dark" ? "#ffffff" : "#0f172a",
                  color: mode === "dark" ? "#000000" : "#ffffff",
                  "&:hover": {
                    bgcolor: mode === "dark" ? "#e2e8f0" : "#1e293b",
                  },
                }}
              >
                Edit Note
              </Button>
              <Button
                variant="outlined"
                onClick={() => {
                  handlePinNote(currentInfoNote);
                }}
                sx={{
                  borderRadius: 6,
                  px: 2,
                  minWidth: 48,
                  color: mode === "dark" ? "#fff" : "#000",
                  borderColor: mode === "dark" ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.15)",
                }}
              >
                <PushPinIcon />
              </Button>
              <Button
                variant="outlined"
                color="error"
                onClick={() => {
                  setInfoDrawerOpen(false);
                  setNoteToDelete(currentInfoNote);
                  setDeleteDialogOpen(true);
                }}
                sx={{
                  borderRadius: 6,
                  px: 2,
                  minWidth: 48,
                }}
              >
                <DeleteOutlineIcon />
              </Button>
            </Stack>
          </SwipeableDrawer>

          {!isDesktop && <FloatingNewNotes mode={mode} />}
        </Box>
      </BetaAccessGuard>
    </ThemeProvider>
  );
};

export const ViewNotePage = () => {
  const { noteId } = useParams();
  const navigate = useNavigate();
  const [note, setNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const { mode } = useThemeToggle();
  const theme = useMemo(() => getTheme(mode, "blue"), [mode]);
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));

  useEffect(() => {
    const fetchNoteIndependent = async () => {
      if (!noteId) return;
      try {
        const docSnap = await getDoc(doc(db, "notes", noteId));
        if (docSnap.exists()) setNote({ id: docSnap.id, ...docSnap.data() });
        setLoading(false);
      } catch (e) { setLoading(false); }
    };
    fetchNoteIndependent();
  }, [noteId]);

  if (loading) return <Box sx={{ display: "flex", height: "100vh", alignItems: "center", justifyContent: "center" }}><CircularProgress /></Box>;
  if (!note) return <Box sx={{ p: 4, textAlign: "center" }}><Typography>Note not found.</Typography><Button onClick={() => navigate("/notes")}>Return</Button></Box>;

  return (
    <ThemeProvider theme={theme}>
      <Box
        component={motion.div}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.28, ease: "easeOut" }}
        sx={{
          minHeight: "100vh",
          bgcolor: theme.palette.background.default,
          color: theme.palette.text.primary,
          p: { xs: 3, md: 4, lg: 5 },
          pt: { xs: 6, md: 3 },
          maxWidth: isDesktop ? '100%' : 700,
          mx: "auto",
        }}
      >
        {isDesktop ? (
          <Box sx={{ display: "flex", flexDirection: "row", gap: { md: 3.5, lg: 4.5 }, width: "100%", alignItems: "flex-start" }}>
            <NotesDesktopSidebar
              activeNoteId={noteId}
              activeMode="view"
              onSelectNote={(n) => navigate(`/notes/${n.id}`)}
              onCreateNewNote={() => navigate("/notes/new/workspace")}
            />
            <Box
              component={motion.div}
              key={noteId}
              initial={{ opacity: 0, y: 14, scale: 0.995 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}
            >
              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", p: 1.5, px: 2, borderRadius: 5, background: mode === "dark" ? "rgba(255, 255, 255, 0.025)" : "rgba(0, 0, 0, 0.015)", backdropFilter: "blur(16px)", border: "none" }}>
                <Button onClick={() => navigate(-1)} startIcon={<ArrowBackIcon />} size="small" sx={{ color: mode === "dark" ? "#fff" : "#000", textTransform: "none", fontWeight: 700 }}>
                  Back
                </Button>
                <Button variant="contained" onClick={() => navigate(`/notes/${note.id}/workspace`)} size="small" sx={{ borderRadius: 4, textTransform: "none", fontWeight: 700, bgcolor: mode === "dark" ? "#fff" : "#0f172a", color: mode === "dark" ? "#000" : "#fff" }}>
                  Edit Note
                </Button>
              </Box>
              <Box sx={{ p: { md: 3.5, lg: 4 }, borderRadius: 6, background: mode === "dark" ? "linear-gradient(135deg, rgba(255,255,255,0.035) 0%, rgba(255,255,255,0.015) 100%)" : "linear-gradient(135deg, rgba(0,0,0,0.02) 0%, rgba(0,0,0,0.008) 100%)", backdropFilter: "blur(20px)", border: "none", minHeight: "75vh" }}>
                <Typography variant="h3" fontWeight={800} sx={{ mb: 2, fontSize: { md: "2rem", lg: "2.4rem" }, color: mode === "dark" ? "#fff" : "#0f172a" }}>
                  {note.title || "Untitled Note"}
                </Typography>
                <Box sx={{ mt: 2, lineHeight: 1.7 }}>
                  <BunkMarkdownRenderer content={note.content} mode={mode} />
                </Box>
              </Box>
            </Box>
          </Box>
        ) : (
          <>
            <Button onClick={() => navigate(-1)} startIcon={<ArrowBackIcon />} sx={{ mb: 4, color: mode === "dark" ? "#fff" : "#000" }}>Back</Button>
            <Typography variant="h4" fontWeight={800} sx={{ mb: 2 }}>{note.title || "Untitled Note"}</Typography>
            <Box sx={{ mt: 2, lineHeight: 1.7 }}>
              <BunkMarkdownRenderer content={note.content} mode={mode} />
            </Box>
          </>
        )}
      </Box>
    </ThemeProvider>
  );
};

export default Notes;