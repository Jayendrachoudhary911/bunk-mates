// src/pages/Reminders.js
import React, { useEffect, useState, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useBackButtonClose } from "../hooks/useBackButtonClose";
import {
  Typography,
  Box,
  IconButton,
  CircularProgress,
  Checkbox,
  TextField,
  InputAdornment,
  Button,
  useMediaQuery,
  Alert,
  SwipeableDrawer,
  Divider,
  Chip,
  Tabs,
  Tab,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Select,
  FormControl,
  InputLabel,
  Tooltip,
} from "@mui/material";
import { ThemeProvider, useTheme } from "@mui/material/styles";
import {
  Add as AddIcon,
  Search as SearchIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Close as CloseIcon,
  ArrowBackRounded as ArrowBackRoundedIcon,
} from "../icons";
import FilterListRoundedIcon from "@mui/icons-material/FilterListRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import CalendarTodayRoundedIcon from "@mui/icons-material/CalendarTodayRounded";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import MoreHorizRoundedIcon from "@mui/icons-material/MoreHorizRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import RadioButtonUncheckedRoundedIcon from "@mui/icons-material/RadioButtonUncheckedRounded";
import EventNoteRoundedIcon from "@mui/icons-material/EventNoteRounded";
import WorkRoundedIcon from "@mui/icons-material/WorkRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import PriorityHighRoundedIcon from "@mui/icons-material/PriorityHighRounded";
import FitnessCenterRoundedIcon from "@mui/icons-material/FitnessCenterRounded";
import ChecklistRoundedIcon from "@mui/icons-material/ChecklistRounded";

import {
  collection,
  query,
  where,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { db, auth } from "../firebase";
import { onAuthStateChanged } from "firebase/auth";
import { useThemeToggle } from "../contexts/ThemeToggleContext";
import { getTheme } from "../theme";
import { motion, AnimatePresence } from "framer-motion";
import Notifications from "../elements/Notifications";
import InfiniteTimelineCalendar, { toDateKey } from "../components/reminders_components/InfiniteTimelineCalendar";
import MiniMonthCalendar from "../components/reminders_components/MiniMonthCalendar";
import TimelineResourceGrid, { RESOURCE_CATEGORIES } from "../components/reminders_components/TimelineResourceGrid";
import {
  drawerPaperSx,
  drawerBackdropSx,
  glassInputSx,
  glassIconBtnSx,
  DrawerHandle,
} from "../theme/designSystem";

// Safe date parsing helper
const parseDateSafe = (val) => {
  if (!val) return null;
  if (val instanceof Date) return isNaN(val.getTime()) ? null : val;
  if (typeof val.toDate === "function") {
    try {
      const d = val.toDate();
      return isNaN(d.getTime()) ? null : d;
    } catch (_) {}
  }
  if (typeof val === "object" && val !== null && typeof val.seconds === "number") {
    const d = new Date(val.seconds * 1000);
    return isNaN(d.getTime()) ? null : d;
  }
  if (typeof val === "string" || typeof val === "number") {
    const d = new Date(val);
    return isNaN(d.getTime()) ? null : d;
  }
  return null;
};

// Format as YYYY-MM-DD
const formatDateKey = (date) => {
  const d = parseDateSafe(date);
  if (!d) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

// Format as "Nov 20, 2026"
const formatDisplayDate = (date) => {
  const d = parseDateSafe(date);
  if (!d) return "";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

// Format as "HH:MM"
const formatTimeForInput = (date) => {
  if (!date) return "";
  const d = parseDateSafe(date);
  if (!d) return "";
  return d.toTimeString().slice(0, 5);
};

// Format as "2:30 PM"
const formatDisplayTime = (timeStr) => {
  if (!timeStr) return "";
  const parts = timeStr.split(":");
  if (parts.length < 2) return timeStr;
  const h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  const ampm = h >= 12 ? "PM" : "AM";
  const displayH = h > 12 ? h - 12 : h === 0 ? 12 : h;
  const minuteStr = m > 0 ? `:${String(m).padStart(2, "0")}` : ":00";
  return `${displayH}${minuteStr} ${ampm}`;
};

// Category Options
const CATEGORY_OPTIONS = [
  { id: "General", label: "General", Icon: ChecklistRoundedIcon },
  { id: "Work", label: "Work & Projects", Icon: WorkRoundedIcon },
  { id: "Personal", label: "Personal & Errands", Icon: PersonRoundedIcon },
  { id: "Urgent", label: "Urgent & Priority", Icon: PriorityHighRoundedIcon },
  { id: "Health", label: "Health & Fitness", Icon: FitnessCenterRoundedIcon },
];

export const getReminderCategoryKey = (r) => {
  if (r.completed) return "completed";
  if (r.category) {
    const c = r.category.toLowerCase();
    if (c.includes("work") || c.includes("project")) return "work";
    if (c.includes("personal") || c.includes("errand")) return "personal";
    if (c.includes("urgent") || c.includes("priority")) return "urgent";
    if (c.includes("health") || c.includes("fitness")) return "health";
    return "general";
  }
  const t = (r.text || "").toLowerCase();
  if (
    t.includes("urgent") ||
    t.includes("asap") ||
    t.includes("priority") ||
    t.includes("important") ||
    t.includes("due") ||
    t.includes("pay") ||
    t.includes("bill") ||
    t.includes("tax")
  ) {
    return "urgent";
  }
  if (
    t.includes("work") ||
    t.includes("meet") ||
    t.includes("project") ||
    t.includes("client") ||
    t.includes("sync") ||
    t.includes("call") ||
    t.includes("deadline") ||
    t.includes("office") ||
    t.includes("code") ||
    t.includes("review")
  ) {
    return "work";
  }
  if (
    t.includes("buy") ||
    t.includes("grocer") ||
    t.includes("home") ||
    t.includes("mom") ||
    t.includes("dad") ||
    t.includes("car") ||
    t.includes("pick") ||
    t.includes("clean") ||
    t.includes("dinner") ||
    t.includes("movie") ||
    t.includes("friend")
  ) {
    return "personal";
  }
  if (
    t.includes("gym") ||
    t.includes("workout") ||
    t.includes("doctor") ||
    t.includes("dentist") ||
    t.includes("med") ||
    t.includes("run") ||
    t.includes("walk") ||
    t.includes("pill") ||
    t.includes("health")
  ) {
    return "health";
  }
  return "general";
};

// Compute Reminder Status (Matches Trips.js Upcoming/Ongoing/Past)
const getReminderStatus = (r) => {
  if (r.completed) return { key: "completed", label: "Completed" };
  const todayKey = formatDateKey(new Date());
  const rDate = r.date || formatDateKey(r.createdAt);
  if (!rDate) return { key: "upcoming", label: "Upcoming" };
  if (rDate < todayKey) return { key: "overdue", label: "Overdue" };
  if (rDate === todayKey) return { key: "today", label: "Today" };
  return { key: "upcoming", label: "Upcoming" };
};

export default function Reminders() {
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState(0); // 0: All, 1: Upcoming, 2: Today, 3: Completed
  const [viewMode, setViewMode] = useState("cards"); // 'cards' | 'timeline'
  const [selectedDate, setSelectedDate] = useState(formatDateKey(new Date()));
  const [categoryFilter, setCategoryFilter] = useState("all");

  // Add/Edit Reminder Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [currentReminder, setCurrentReminder] = useState(null);
  const [reminderText, setReminderText] = useState("");
  const [reminderDate, setReminderDate] = useState(formatDateKey(new Date()));
  const [reminderTime, setReminderTime] = useState(formatTimeForInput(new Date()));
  const [reminderCategory, setReminderCategory] = useState("General");

  // Card menu anchor state
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [menuTargetReminder, setMenuTargetReminder] = useState(null);

  // Filter popover anchor
  const [filterAnchor, setFilterAnchor] = useState(null);

  const { mode } = useThemeToggle();
  const isDark = mode === "dark";
  const theme = getTheme(mode);
  const muiTheme = useTheme();
  const isMobile = useMediaQuery(muiTheme.breakpoints.down("md"));
  const isDesktop = !isMobile;
  const navigate = useNavigate();

  useBackButtonClose(drawerOpen, () => setDrawerOpen(false));

  // Current authenticated user listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      if (!user) setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Reminders Firestore Subscription (Only Reminders)
  useEffect(() => {
    if (!currentUser) {
      setReminders([]);
      return;
    }
    const q = query(collection(db, "reminders"), where("uid", "==", currentUser.uid));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const remindersData = snapshot.docs.map((d) => {
          const data = d.data() || {};
          const createdAt = parseDateSafe(data.createdAt) || new Date();
          let dateStr = typeof data.date === "string" ? data.date : "";
          let timeStr = typeof data.time === "string" ? data.time : "";

          return {
            id: d.id,
            ...data,
            text: data.text || data.title || "",
            date: dateStr,
            time: timeStr,
            category: data.category || "General",
            completed: Boolean(data.completed),
            createdAt,
          };
        });
        setReminders(remindersData);
        setLoading(false);
      },
      (error) => {
        console.error("Firestore error fetching reminders:", error);
        setReminders([]);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [currentUser]);

  // Event counts by date
  const eventCountsByDate = useMemo(() => {
    const map = {};
    reminders.forEach((r) => {
      const key = r.date || formatDateKey(r.createdAt);
      if (key) {
        if (!map[key]) {
          map[key] = { reminders: 0, total: 0 };
        }
        map[key].reminders += 1;
        map[key].total += 1;
      }
    });
    return map;
  }, [reminders]);

  // Reminders for the selected date (for left calendar detail & timeline)
  const dayReminders = useMemo(() => {
    if (!selectedDate) return [];
    return reminders
      .filter((r) => r.date === selectedDate)
      .sort((a, b) => (a.time || "").localeCompare(b.time || ""));
  }, [reminders, selectedDate]);

  // Filtered Reminders for the Main Cards Grid
  const filteredReminders = useMemo(() => {
    const queryLower = searchQuery.toLowerCase().trim();
    const todayKey = formatDateKey(new Date());

    return reminders.filter((r) => {
      // 1. Text search
      const text = (r.text || "").toLowerCase();
      const matchesSearch = !queryLower || text.includes(queryLower);
      if (!matchesSearch) return false;

      // 2. Category filter
      if (categoryFilter !== "all") {
        const catKey = getReminderCategoryKey(r);
        if (catKey !== categoryFilter) return false;
      }

      // 3. Tab filter: 0: All, 1: Upcoming, 2: Today, 3: Completed
      const status = getReminderStatus(r);
      if (activeTab === 1) {
        // Upcoming: active and date >= today (or future)
        return !r.completed && (r.date > todayKey || status.key === "upcoming");
      }
      if (activeTab === 2) {
        // Today
        return r.date === todayKey;
      }
      if (activeTab === 3) {
        // Completed
        return Boolean(r.completed);
      }
      return true;
    }).sort((a, b) => {
      // Sort incomplete first, then chronologically
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      const dateA = `${a.date || "9999"}T${a.time || "00:00"}`;
      const dateB = `${b.date || "9999"}T${b.time || "00:00"}`;
      return dateA.localeCompare(dateB);
    });
  }, [reminders, searchQuery, categoryFilter, activeTab]);

  // Firestore update: Toggle completion status
  const handleToggleCompleted = async (id, currentStatus) => {
    if (!currentUser) return;
    try {
      const reminderRef = doc(db, "reminders", id);
      await updateDoc(reminderRef, {
        completed: !currentStatus,
      });
    } catch (err) {
      console.error("Error toggling completed:", err);
    }
  };

  // Firestore delete
  const handleDeleteReminder = async (id) => {
    if (!currentUser) return;
    try {
      await deleteDoc(doc(db, "reminders", id));
    } catch (err) {
      console.error("Error deleting reminder:", err);
    }
  };

  // Dialog handlers
  const handleOpenDialog = (reminder = null, prefillDate = null, prefillTime = null, prefillCategory = null) => {
    setCurrentReminder(reminder);
    if (reminder) {
      setReminderText(reminder.text || "");
      setReminderDate(reminder.date || formatDateKey(new Date()));
      setReminderTime(reminder.time || formatTimeForInput(new Date()));
      setReminderCategory(reminder.category || "General");
    } else {
      setReminderText("");
      setReminderDate(prefillDate || selectedDate || formatDateKey(new Date()));
      setReminderTime(prefillTime || formatTimeForInput(new Date()));
      if (prefillCategory) {
        const found = CATEGORY_OPTIONS.find(
          (c) => c.id.toLowerCase() === prefillCategory.toLowerCase()
        );
        setReminderCategory(found ? found.id : "General");
      } else {
        setReminderCategory("General");
      }
    }
    setDrawerOpen(true);
  };

  const handleCloseDialog = () => {
    setDrawerOpen(false);
    setCurrentReminder(null);
    setReminderText("");
  };

  // Save Reminder
  const handleSaveReminder = async () => {
    if (!currentUser || !reminderText.trim() || !reminderDate.trim() || !reminderTime.trim()) {
      alert("Please enter reminder text, date, and time.");
      return;
    }

    const reminderData = {
      text: reminderText.trim(),
      date: reminderDate,
      time: reminderTime,
      category: reminderCategory || "General",
      uid: currentUser.uid,
    };

    try {
      if (currentReminder) {
        await updateDoc(doc(db, "reminders", currentReminder.id), reminderData);
      } else {
        await addDoc(collection(db, "reminders"), {
          ...reminderData,
          completed: false,
          createdAt: new Date(),
        });
      }
    } catch (err) {
      console.error("Error saving reminder:", err);
      alert("Failed to save reminder: " + err.message);
    }
    handleCloseDialog();
  };

  const onBack = () => navigate(-1);

  // Kebab menu handlers
  const handleOpenMenu = (e, reminder) => {
    e.stopPropagation();
    setMenuAnchor(e.currentTarget);
    setMenuTargetReminder(reminder);
  };

  const handleCloseMenu = () => {
    setMenuAnchor(null);
    setMenuTargetReminder(null);
  };

  return (
    <ThemeProvider theme={theme}>
      <Box
        sx={{
          bgcolor: isDark ? "#0c0c0e" : "#fbfbfb",
          color: isDark ? "#ffffff" : "#000000",
          minHeight: "100vh",
          px: { xs: 2.2, sm: 3.5, md: 5, lg: 6 },
          pt: { xs: 2.5, md: 3.5 },
          pb: 12,
        }}
      >
        {/* ══════════════════════════════════════════════════════════════
            TOP HEADER BAR (Styled directly like Trips.js Where next?)
            ══════════════════════════════════════════════════════════════ */}
        <Box
          sx={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            mb: { xs: 2.5, md: 3.5 },
            flexWrap: "wrap",
            gap: 2,
          }}
        >
          {/* Left Title: Reminders */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <IconButton onClick={onBack} sx={glassIconBtnSx(theme.palette.mode)}>
              <ArrowBackRoundedIcon />
            </IconButton>
            <Box>
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 950,
                  letterSpacing: "-1.8px",
                  fontSize: { xs: "1.8rem", md: "2.3rem" },
                  color: isDark ? "#ffffff" : "#000000",
                  lineHeight: 1.1,
                }}
              >
                Reminders
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  display: "block",
                  mt: 0.3,
                  color: isDark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.5)",
                  fontWeight: 650,
                  fontSize: "0.75rem",
                }}
              >
                Stay organized, on track, and ahead of schedule
              </Typography>
            </Box>
          </Box>

          {/* Right Controls: Tabs + View Switcher + New Reminder Button */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1.2,
              flexWrap: "wrap",
            }}
          >
            {/* Segmented Filter Tabs (Styled like Trips.js Tabs) */}
            <Tabs
              value={activeTab}
              onChange={(_, v) => setActiveTab(v)}
              variant="scrollable"
              scrollButtons={false}
              sx={{
                minHeight: 38,
                height: 38,
                backgroundColor: isDark ? "rgba(20, 20, 24, 0.65)" : "rgba(255, 255, 255, 0.45)",
                borderRadius: 2,
                backdropFilter: "blur(10px)",
                border: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"}`,
                p: "3px",
                "& .MuiTabs-indicator": {
                  height: "100%",
                  borderRadius: 2,
                  backgroundColor: isDark ? "#ffffff" : "#000000",
                  transition: "all 0.25s cubic-bezier(0.4, 0, 0.2, 1) !important",
                },
                "& .MuiTabs-flexContainer": { height: "100%" },
              }}
            >
              {["All", "Upcoming", "Today", "Completed"].map((lbl, idx) => (
                <Tab
                  label={lbl}
                  key={idx}
                  disableRipple
                  sx={{
                    textTransform: "none",
                    fontWeight: 750,
                    fontSize: "0.78rem",
                    letterSpacing: "0.01em",
                    minHeight: "100%",
                    height: "100%",
                    zIndex: 1,
                    minWidth: "auto",
                    px: 2,
                    color: isDark ? "rgba(255, 255, 255, 0.6)" : "rgba(0, 0, 0, 0.6)",
                    "&.Mui-selected": {
                      color: isDark ? "#000000" : "#ffffff",
                    },
                  }}
                />
              ))}
            </Tabs>

            {/* View Mode Toggle: Cards vs Timeline */}
            <Box
              sx={{
                display: { xs: "none", sm: "flex" },
                alignItems: "center",
                bgcolor: isDark ? "rgba(20, 20, 24, 0.65)" : "rgba(255, 255, 255, 0.45)",
                borderRadius: 2,
                p: "3px",
                border: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"}`,
                backdropFilter: "blur(10px)",
                height: 38,
              }}
            >
              <Button
                size="small"
                onClick={() => setViewMode("cards")}
                sx={{
                  borderRadius: 1.5,
                  px: 1.6,
                  height: "100%",
                  fontSize: "0.74rem",
                  fontWeight: 800,
                  textTransform: "none",
                  bgcolor: viewMode === "cards" ? (isDark ? "#ffffff" : "#000000") : "transparent",
                  color:
                    viewMode === "cards"
                      ? isDark
                        ? "#000000"
                        : "#ffffff"
                      : isDark
                      ? "rgba(255,255,255,0.6)"
                      : "rgba(0,0,0,0.6)",
                  boxShadow: viewMode === "cards" ? "0 2px 8px rgba(0,0,0,0.15)" : "none",
                  transition: "all 0.2s ease",
                }}
              >
                Cards
              </Button>
              <Button
                size="small"
                onClick={() => setViewMode("timeline")}
                sx={{
                  borderRadius: 1.5,
                  px: 1.6,
                  height: "100%",
                  fontSize: "0.74rem",
                  fontWeight: 800,
                  textTransform: "none",
                  bgcolor: viewMode === "timeline" ? (isDark ? "#ffffff" : "#000000") : "transparent",
                  color:
                    viewMode === "timeline"
                      ? isDark
                        ? "#000000"
                        : "#ffffff"
                      : isDark
                      ? "rgba(255,255,255,0.6)"
                      : "rgba(0,0,0,0.6)",
                  boxShadow: viewMode === "timeline" ? "0 2px 8px rgba(0,0,0,0.15)" : "none",
                  transition: "all 0.2s ease",
                }}
              >
                Timeline
              </Button>
            </Box>

            {/* + New Reminder Button (Solid White Pill with Black Text) */}
            <Button
              variant="contained"
              onClick={() => handleOpenDialog(null, selectedDate)}
              startIcon={<AddIcon sx={{ fontSize: 18 }} />}
              sx={{
                height: 38,
                borderRadius: 2,
                px: 2.4,
                fontWeight: 800,
                fontSize: "0.82rem",
                textTransform: "none",
                backgroundColor: isDark ? "#ffffff" : "#000000",
                color: isDark ? "#000000" : "#ffffff",
                boxShadow: isDark
                  ? "inset 0 1px 10px rgba(1, 1, 1, 0.64), 0 1px 4px rgba(0,0,0,0.1)"
                  : "inset 0 1px 4px rgba(255, 255, 255, 0.11), 0 1px 4px rgba(0,0,0,0.1)",
                "&:hover": {
                  backgroundColor: isDark ? "rgba(255,255,255,0.85)" : "rgba(0,0,0,0.85)",
                  transform: "translateY(-1px)",
                },
                transition: "all 0.2s ease",
              }}
            >
              + New Reminder
            </Button>
            <Notifications />
          </Box>
        </Box>

        {!currentUser && !loading && (
          <Alert severity="info" sx={{ mb: 3, borderRadius: 3 }}>
            Not signed in. Sign in to view and sync your reminders.
          </Alert>
        )}

        {/* ══════════════════════════════════════════════════════════════
            RESPONSIVE TWO-COLUMN LAYOUT (Styled like Trips.js)
            Left: Search & Month Calendar Sidebar
            Right: Cards Grid or Timeline Schedule
            ══════════════════════════════════════════════════════════════ */}
        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", md: "row" },
            gap: { xs: 3, md: 3.5, lg: 4 },
            alignItems: "flex-start",
          }}
        >
          {/* ══════════════════════════════════════════════════════════════
              LEFT SIDEBAR:
              Search Bar with Filter Icon + Trips-styled Calendar
              ══════════════════════════════════════════════════════════════ */}
          <Box
            sx={{
              width: { xs: "100%", md: "380px", lg: "410px" },
              flexShrink: 0,
              display: "flex",
              flexDirection: "column",
              gap: 2.2,
            }}
          >
            {/* Pill Search Input + Filter Button */}
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <TextField
                fullWidth
                variant="outlined"
                placeholder="Search your reminders..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: "text.secondary", fontSize: 19 }} />
                    </InputAdornment>
                  ),
                  endAdornment: searchQuery && (
                    <InputAdornment position="end">
                      <IconButton size="small" onClick={() => setSearchQuery("")}>
                        <CloseIcon fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    height: 44,
                    borderRadius: 2,
                    bgcolor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.035)",
                    border: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)"}`,
                    color: "inherit",
                    fontSize: "0.84rem",
                    fontWeight: 650,
                    "& fieldset": { border: "none" },
                    "&:hover": {
                      bgcolor: isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)",
                    },
                    "&.Mui-focused": {
                      bgcolor: isDark ? "rgba(255,255,255,0.09)" : "rgba(0,0,0,0.06)",
                      border: `1px solid ${isDark ? "#ffffff" : "#000000"}`,
                    },
                  },
                }}
              />

              <IconButton
                onClick={(e) => setFilterAnchor(e.currentTarget)}
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 2,
                  bgcolor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.035)",
                  border: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)"}`,
                  color: isDark ? "#ffffff" : "#000000",
                  boxShadow: "inset 0 1px 1px rgba(255, 255, 255, 0.11), 0 1px 0px rgba(0,0,0,0.1)",
                  "&:hover": {
                    bgcolor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)",
                  },
                }}
              >
                <FilterListRoundedIcon sx={{ fontSize: 20 }} />
              </IconButton>
            </Box>

            {/* Filter Categories Popover */}
            <Menu
              anchorEl={filterAnchor}
              open={Boolean(filterAnchor)}
              onClose={() => setFilterAnchor(null)}
              PaperProps={{
                sx: {
                  borderRadius: 2.5,
                  bgcolor: isDark ? "#17181c" : "#ffffff",
                  color: isDark ? "#ffffff" : "#000000",
                  border: `1px solid ${isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)"}`,
                  boxShadow: "0 12px 32px rgba(0,0,0,0.4)",
                  minWidth: 180,
                },
              }}
            >
              {[
                { id: "all", label: "All Categories" },
                { id: "work", label: "Work & Projects" },
                { id: "personal", label: "Personal & Errands" },
                { id: "urgent", label: "Urgent & Priority" },
                { id: "health", label: "Health & Fitness" },
                { id: "general", label: "General Reminders" },
              ].map((c) => (
                <MenuItem
                  key={c.id}
                  selected={categoryFilter === c.id}
                  onClick={() => {
                    setCategoryFilter(c.id);
                    setFilterAnchor(null);
                  }}
                  sx={{
                    fontSize: "0.78rem",
                    fontWeight: 700,
                    borderRadius: 1.5,
                    mx: 0.5,
                    my: 0.2,
                  }}
                >
                  {c.label}
                </MenuItem>
              ))}
            </Menu>

            {/* Trips-Styled Month Calendar Widget */}
            <MiniMonthCalendar
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              eventCountsByDate={eventCountsByDate}
              isDark={isDark}
              onOpenCreateReminder={handleOpenDialog}
              dayReminders={dayReminders}
            />
          </Box>

          {/* ══════════════════════════════════════════════════════════════
              RIGHT MAIN CONTENT AREA:
              View Mode 1: Cards Grid (Matches Trips.js cards in the screenshot!)
              View Mode 2: Timeline Schedule Grid (Gantt-style calendar)
              ══════════════════════════════════════════════════════════════ */}
          <Box
            sx={{
              flex: 1,
              minWidth: 0,
              width: "100%",
            }}
          >
            {loading ? (
              <Box sx={{ display: "flex", justifyContent: "center", py: 12 }}>
                <CircularProgress size={32} color="inherit" />
              </Box>
            ) : viewMode === "cards" ? (
              /* ── 1. CARDS GRID (Matches screenshot) ── */
              filteredReminders.length === 0 ? (
                <Box
                  sx={{
                    py: 12,
                    textAlign: "center",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 1.5,
                    borderRadius: "28px",
                    bgcolor: isDark ? "rgba(20, 20, 24, 0.4)" : "rgba(255, 255, 255, 0.5)",
                    border: `1px solid ${isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)"}`,
                  }}
                >
                  <EventNoteRoundedIcon sx={{ fontSize: 44, opacity: 0.3 }} />
                  <Typography variant="h6" sx={{ fontWeight: 850, fontSize: "1rem" }}>
                    No reminders found
                  </Typography>
                  <Typography variant="body2" sx={{ color: "text.secondary", fontSize: "0.8rem", maxWidth: 280 }}>
                    {searchQuery
                      ? `No reminders match "${searchQuery}"`
                      : "You have no reminders in this view. Create one to get started."}
                  </Typography>
                  <Button
                    onClick={() => handleOpenDialog(null, selectedDate)}
                    sx={{
                      mt: 1,
                      borderRadius: 2,
                      px: 2.2,
                      py: 0.7,
                      fontWeight: 800,
                      fontSize: "0.78rem",
                      textTransform: "none",
                      bgcolor: isDark ? "#ffffff" : "#000000",
                      color: isDark ? "#000000" : "#ffffff",
                    }}
                  >
                    + Add Reminder
                  </Button>
                </Box>
              ) : (
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "1fr", lg: "repeat(2, 1fr)" },
                    gap: 2.5,
                  }}
                >
                  {filteredReminders.map((r) => {
                    const status = getReminderStatus(r);
                    const formattedDate = formatDisplayDate(r.date);
                    const formattedTime = formatDisplayTime(r.time);

                    return (
                      <Box
                        key={r.id}
                        sx={{
                          borderRadius: "28px",
                          backgroundColor: isDark ? "rgba(20, 20, 24, 0.75)" : "rgba(255, 255, 255, 0.75)",
                          backdropFilter: "blur(20px)",
                          WebkitBackdropFilter: "blur(20px)",
                          border: `1px solid ${isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)"}`,
                          boxShadow: isDark
                            ? "inset 0 1px 1px rgba(255,255,255,0.18), inset 0 -1px 2px rgba(0,0,0,0.35)"
                            : "inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 2px rgba(0,0,0,0.05)",
                          p: 2.5,
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                          minHeight: 185,
                          position: "relative",
                          overflow: "hidden",
                          transition:
                            "transform 250ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 250ms ease, border-color 250ms ease",
                          "&:hover": {
                            transform: "translateY(-4px) scale(1.01)",
                            borderColor: isDark ? "rgba(255, 255, 255, 0.25)" : "rgba(0, 0, 0, 0.2)",
                            boxShadow: isDark
                              ? "0 18px 45px rgba(0,0,0,0.5), inset 0 1px 1px rgba(255,255,255,0.3)"
                              : "0 18px 45px rgba(0,0,0,0.1), inset 0 1px 1px rgba(255,255,255,0.9)",
                          },
                        }}
                      >
                        {/* Top Row: Pill Badges & Options Menu Button */}
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            mb: 1.5,
                          }}
                        >
                          <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
                            {/* Status Badge */}
                            <Chip
                              size="small"
                              label={`• ${status.label}`}
                              sx={{
                                height: 24,
                                fontSize: "0.68rem",
                                fontWeight: 800,
                                borderRadius: "35px",
                                bgcolor:
                                  status.key === "completed"
                                    ? isDark
                                      ? "rgba(255,255,255,0.06)"
                                      : "rgba(0,0,0,0.05)"
                                    : status.key === "overdue"
                                    ? isDark
                                      ? "rgba(255,255,255,0.15)"
                                      : "rgba(0,0,0,0.1)"
                                    : isDark
                                    ? "rgba(255,255,255,0.12)"
                                    : "rgba(0,0,0,0.08)",
                                color: isDark ? "#ffffff" : "#000000",
                                border: `1px solid ${isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}`,
                              }}
                            />

                            {/* Category Badge */}
                            <Chip
                              size="small"
                              label={r.category || "General"}
                              sx={{
                                height: 24,
                                fontSize: "0.68rem",
                                fontWeight: 700,
                                borderRadius: "35px",
                                bgcolor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                                color: isDark ? "rgba(255,255,255,0.85)" : "rgba(0,0,0,0.85)",
                                border: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`,
                              }}
                            />
                          </Box>

                          {/* Kebab Options Button */}
                          <IconButton
                            size="small"
                            onClick={(e) => handleOpenMenu(e, r)}
                            sx={{
                              width: 32,
                              height: 32,
                              borderRadius: 2,
                              bgcolor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                              color: isDark ? "#ffffff" : "#000000",
                              boxShadow: "inset 0 1px 1px rgba(255, 255, 255, 0.11)",
                              "&:hover": {
                                bgcolor: isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.08)",
                              },
                            }}
                          >
                            <MoreHorizRoundedIcon sx={{ fontSize: 18 }} />
                          </IconButton>
                        </Box>

                        {/* Middle: Reminder Title */}
                        <Box sx={{ mb: 1.5 }}>
                          <Typography
                            variant="h6"
                            sx={{
                              fontWeight: 900,
                              fontSize: "1.18rem",
                              letterSpacing: "-0.4px",
                              lineHeight: 1.25,
                              color: isDark ? "#ffffff" : "#000000",
                              textDecoration: r.completed ? "line-through" : "none",
                              opacity: r.completed ? 0.6 : 1,
                            }}
                          >
                            {r.text}
                          </Typography>

                          {/* Metadata row: Date & Time icons */}
                          <Box sx={{ display: "flex", alignItems: "center", gap: 1.8, mt: 1 }}>
                            <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
                              <CalendarTodayRoundedIcon
                                sx={{ fontSize: 14, color: isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)" }}
                              />
                              <Typography
                                variant="caption"
                                sx={{
                                  fontSize: "0.74rem",
                                  fontWeight: 700,
                                  color: isDark ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.65)",
                                }}
                              >
                                {formattedDate || "No date"}
                              </Typography>
                            </Box>

                            <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
                              <AccessTimeRoundedIcon
                                sx={{ fontSize: 14, color: isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)" }}
                              />
                              <Typography
                                variant="caption"
                                sx={{
                                  fontSize: "0.74rem",
                                  fontWeight: 700,
                                  color: isDark ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.65)",
                                }}
                              >
                                {formattedTime || "All day"}
                              </Typography>
                            </Box>
                          </Box>
                        </Box>

                        {/* Bottom Row: Completion Checkbox & Details Button */}
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            pt: 1.2,
                            borderTop: `1px solid ${isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"}`,
                          }}
                        >
                          <Box
                            onClick={() => handleToggleCompleted(r.id, r.completed)}
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 0.8,
                              cursor: "pointer",
                              userSelect: "none",
                            }}
                          >
                            <Checkbox
                              size="small"
                              checked={Boolean(r.completed)}
                              icon={<RadioButtonUncheckedRoundedIcon sx={{ fontSize: 18 }} />}
                              checkedIcon={<CheckCircleRoundedIcon sx={{ fontSize: 18 }} />}
                              sx={{
                                p: 0,
                                color: isDark ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.4)",
                                "&.Mui-checked": {
                                  color: isDark ? "#ffffff" : "#000000",
                                },
                              }}
                            />
                            <Typography
                              variant="caption"
                              sx={{
                                fontSize: "0.76rem",
                                fontWeight: 750,
                                color: isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.7)",
                              }}
                            >
                              {r.completed ? "Completed" : "Mark as done"}
                            </Typography>
                          </Box>

                          <Button
                            size="small"
                            onClick={() => handleOpenDialog(r)}
                            endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: "15px !important" }} />}
                            sx={{
                              fontSize: "0.78rem",
                              fontWeight: 800,
                              textTransform: "none",
                              color: isDark ? "#ffffff" : "#000000",
                              p: "4px 8px",
                              "&:hover": {
                                bgcolor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
                              },
                            }}
                          >
                            Details
                          </Button>
                        </Box>
                      </Box>
                    );
                  })}
                </Box>
              )
            ) : (
              /* ── 2. TIMELINE SCHEDULE VIEW ── */
              <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
                <InfiniteTimelineCalendar
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                  eventCountsByDate={eventCountsByDate}
                  isDark={isDark}
                  compact={isMobile}
                />

                <TimelineResourceGrid
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                  reminders={reminders}
                  onOpenReminderDialog={handleOpenDialog}
                  onToggleReminder={handleToggleCompleted}
                  isDark={isDark}
                  selectedCategoryFilter={categoryFilter}
                  onSelectCategoryFilter={setCategoryFilter}
                />
              </Box>
            )}
          </Box>
        </Box>

        {/* Kebab Context Menu */}
        <Menu
          anchorEl={menuAnchor}
          open={Boolean(menuAnchor)}
          onClose={handleCloseMenu}
          PaperProps={{
            sx: {
              borderRadius: 2.5,
              bgcolor: isDark ? "#17181c" : "#ffffff",
              color: isDark ? "#ffffff" : "#000000",
              border: `1px solid ${isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)"}`,
              boxShadow: "0 12px 32px rgba(0,0,0,0.4)",
              minWidth: 160,
            },
          }}
        >
          <MenuItem
            onClick={() => {
              if (menuTargetReminder) handleOpenDialog(menuTargetReminder);
              handleCloseMenu();
            }}
            sx={{ fontSize: "0.78rem", fontWeight: 700, py: 1 }}
          >
            <ListItemIcon sx={{ color: "inherit", minWidth: 28 }}>
              <EditIcon sx={{ fontSize: 16 }} />
            </ListItemIcon>
            <ListItemText primary="Edit" primaryTypographyProps={{ fontSize: "0.78rem", fontWeight: 700 }} />
          </MenuItem>

          <MenuItem
            onClick={() => {
              if (menuTargetReminder) {
                handleToggleCompleted(menuTargetReminder.id, menuTargetReminder.completed);
              }
              handleCloseMenu();
            }}
            sx={{ fontSize: "0.78rem", fontWeight: 700, py: 1 }}
          >
            <ListItemIcon sx={{ color: "inherit", minWidth: 28 }}>
              <CheckCircleRoundedIcon sx={{ fontSize: 16 }} />
            </ListItemIcon>
            <ListItemText
              primary={menuTargetReminder?.completed ? "Mark incomplete" : "Mark complete"}
              primaryTypographyProps={{ fontSize: "0.78rem", fontWeight: 700 }}
            />
          </MenuItem>

          <Divider sx={{ my: 0.5, borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)" }} />

          <MenuItem
            onClick={() => {
              if (menuTargetReminder) handleDeleteReminder(menuTargetReminder.id);
              handleCloseMenu();
            }}
            sx={{ fontSize: "0.78rem", fontWeight: 700, py: 1, color: "#ef4444" }}
          >
            <ListItemIcon sx={{ color: "#ef4444", minWidth: 28 }}>
              <DeleteIcon sx={{ fontSize: 16 }} />
            </ListItemIcon>
            <ListItemText primary="Delete" primaryTypographyProps={{ fontSize: "0.78rem", fontWeight: 700 }} />
          </MenuItem>
        </Menu>

        {/* ══════════════════════════════════════════════════════════════
            ADD / EDIT REMINDER DRAWER (B/W Design Language)
            ══════════════════════════════════════════════════════════════ */}
        <SwipeableDrawer
          anchor="bottom"
          open={drawerOpen}
          onClose={handleCloseDialog}
          onOpen={() => setDrawerOpen(true)}
          disableSwipeToOpen={false}
          swipeAreaWidth={40}
          PaperProps={{
            sx: {
              ...drawerPaperSx(mode, {
                maxHeight: "90vh",
                p: 0,
                m: 0,
                borderRadius: "24px 24px 0 0",
                maxWidth: 600,
                mx: "auto",
              }),
            },
          }}
          sx={{ "& .MuiBackdrop-root": drawerBackdropSx }}
        >
          <Box sx={{ p: 2.5, pb: 4, display: "flex", flexDirection: "column", height: "100%" }}>
            <DrawerHandle mode={mode} />

            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1 }}>
              <Typography variant="h6" sx={{ fontWeight: 900, color: "text.primary", fontSize: "1.08rem" }}>
                {currentReminder ? "Edit Reminder" : "Add New Reminder"}
              </Typography>
              <IconButton onClick={handleCloseDialog} size="small">
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>
            <Divider sx={{ mb: 2.5 }} />

            <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
              <TextField
                fullWidth
                label="Reminder Text"
                variant="outlined"
                value={reminderText}
                onChange={(e) => setReminderText(e.target.value)}
                sx={{ mb: 2, ...glassInputSx(mode) }}
              />
              <Box sx={{ display: "flex", gap: 2, mb: 2 }}>
                <TextField
                  fullWidth
                  label="Date"
                  type="date"
                  value={reminderDate}
                  onChange={(e) => setReminderDate(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  sx={{ ...glassInputSx(mode) }}
                />
                <TextField
                  fullWidth
                  label="Time"
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                  sx={{ ...glassInputSx(mode) }}
                />
              </Box>

              <FormControl fullWidth sx={{ mb: 3, ...glassInputSx(mode) }}>
                <InputLabel id="category-select-label">Category</InputLabel>
                <Select
                  labelId="category-select-label"
                  value={reminderCategory}
                  label="Category"
                  onChange={(e) => setReminderCategory(e.target.value)}
                  sx={{ borderRadius: 2 }}
                >
                  {CATEGORY_OPTIONS.map((cat) => (
                    <MenuItem key={cat.id} value={cat.id}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                        <cat.Icon sx={{ fontSize: 16 }} />
                        <span>{cat.label}</span>
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </motion.div>

            <Box sx={{ mt: "auto", display: "flex", justifyContent: "space-between", gap: 2 }}>
              <Button
                fullWidth
                onClick={handleCloseDialog}
                sx={{
                  py: 1.1,
                  borderRadius: 2,
                  textTransform: "none",
                  fontWeight: 700,
                  bgcolor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
                  color: isDark ? "#ffffff" : "#000000",
                }}
              >
                Cancel
              </Button>
              <Button
                fullWidth
                onClick={handleSaveReminder}
                sx={{
                  py: 1.1,
                  borderRadius: 2,
                  textTransform: "none",
                  fontWeight: 800,
                  bgcolor: isDark ? "#ffffff" : "#000000",
                  color: isDark ? "#000000" : "#ffffff",
                  "&:hover": {
                    bgcolor: isDark ? "#dcdcdc" : "#222222",
                  },
                }}
              >
                {currentReminder ? "Save Changes" : "Add Reminder"}
              </Button>
            </Box>
          </Box>
        </SwipeableDrawer>
      </Box>
    </ThemeProvider>
  );
}
