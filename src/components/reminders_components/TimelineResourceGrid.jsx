import React, { useState, useMemo, useRef, useCallback } from "react";
import {
  Box,
  Typography,
  IconButton,
  Button,
  Tooltip,
  Select,
  MenuItem,
  Chip,
} from "@mui/material";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import TodayRoundedIcon from "@mui/icons-material/TodayRounded";
import ZoomInRoundedIcon from "@mui/icons-material/ZoomInRounded";
import ZoomOutRoundedIcon from "@mui/icons-material/ZoomOutRounded";
import ChecklistRoundedIcon from "@mui/icons-material/ChecklistRounded";
import WorkRoundedIcon from "@mui/icons-material/WorkRounded";
import PersonRoundedIcon from "@mui/icons-material/PersonRounded";
import PriorityHighRoundedIcon from "@mui/icons-material/PriorityHighRounded";
import FitnessCenterRoundedIcon from "@mui/icons-material/FitnessCenterRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import RadioButtonUncheckedRoundedIcon from "@mui/icons-material/RadioButtonUncheckedRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";

// Time range: 8 AM to 8 PM (13 hourly markers)
const START_HOUR = 8;
const END_HOUR = 20;
const HOURS_COUNT = END_HOUR - START_HOUR + 1; // 13 slots

const HOURS = Array.from({ length: HOURS_COUNT }, (_, i) => {
  const h = START_HOUR + i;
  const displayNum = h > 12 ? h - 12 : h === 0 ? 12 : h;
  const ampm = h >= 12 ? "pm" : "am";
  return {
    hour24: h,
    label: `${displayNum}`,
    fullLabel: `${displayNum}${ampm}`,
  };
});

const ZOOM_LEVELS = [
  { level: 0.8, label: "0.8x", slotWidth: 46 },
  { level: 1, label: "1x", slotWidth: 58 },
  { level: 1.25, label: "1.25x", slotWidth: 74 },
  { level: 1.5, label: "1.5x", slotWidth: 90 },
];

export const toDateKey = (date) => {
  if (!date) return "";
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDayHeader = (date) => {
  const d = date instanceof Date ? date : new Date(date);
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}.${month}.${year}`;
};

// Monochromatic B/W Category definitions matching the resource rows
export const RESOURCE_CATEGORIES = [
  {
    id: "work",
    label: "Work & Projects",
    color: "#ffffff",
    border: "rgba(255, 255, 255, 0.35)",
    glow: "rgba(255, 255, 255, 0.2)",
    bgDark: "rgba(255, 255, 255, 0.08)",
    textDark: "#ffffff",
    Icon: WorkRoundedIcon,
    matches: (r) => {
      if (r.completed) return false;
      if (r.category) return r.category.toLowerCase().includes("work") || r.category.toLowerCase().includes("project");
      const t = (r.text || "").toLowerCase();
      return (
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
      );
    },
  },
  {
    id: "personal",
    label: "Personal & Errands",
    color: "#e4e4e7",
    border: "rgba(255, 255, 255, 0.25)",
    glow: "rgba(255, 255, 255, 0.15)",
    bgDark: "rgba(255, 255, 255, 0.06)",
    textDark: "#e4e4e7",
    Icon: PersonRoundedIcon,
    matches: (r) => {
      if (r.completed) return false;
      if (r.category) return r.category.toLowerCase().includes("personal") || r.category.toLowerCase().includes("errand");
      const t = (r.text || "").toLowerCase();
      return (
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
      );
    },
  },
  {
    id: "urgent",
    label: "Urgent & Priority",
    color: "#ffffff",
    border: "rgba(255, 255, 255, 0.45)",
    glow: "rgba(255, 255, 255, 0.25)",
    bgDark: "rgba(255, 255, 255, 0.1)",
    textDark: "#ffffff",
    Icon: PriorityHighRoundedIcon,
    matches: (r) => {
      if (r.completed) return false;
      if (r.category) return r.category.toLowerCase().includes("urgent") || r.category.toLowerCase().includes("priority");
      const t = (r.text || "").toLowerCase();
      return (
        t.includes("urgent") ||
        t.includes("asap") ||
        t.includes("priority") ||
        t.includes("important") ||
        t.includes("due") ||
        t.includes("pay") ||
        t.includes("bill") ||
        t.includes("tax")
      );
    },
  },
  {
    id: "health",
    label: "Health & Fitness",
    color: "#d4d4d8",
    border: "rgba(255, 255, 255, 0.25)",
    glow: "rgba(255, 255, 255, 0.15)",
    bgDark: "rgba(255, 255, 255, 0.06)",
    textDark: "#d4d4d8",
    Icon: FitnessCenterRoundedIcon,
    matches: (r) => {
      if (r.completed) return false;
      if (r.category) return r.category.toLowerCase().includes("health") || r.category.toLowerCase().includes("fitness");
      const t = (r.text || "").toLowerCase();
      return (
        t.includes("gym") ||
        t.includes("workout") ||
        t.includes("doctor") ||
        t.includes("dentist") ||
        t.includes("med") ||
        t.includes("run") ||
        t.includes("walk") ||
        t.includes("pill") ||
        t.includes("health")
      );
    },
  },
  {
    id: "general",
    label: "General Reminders",
    color: "#a1a1aa",
    border: "rgba(255, 255, 255, 0.2)",
    glow: "rgba(255, 255, 255, 0.12)",
    bgDark: "rgba(255, 255, 255, 0.05)",
    textDark: "#a1a1aa",
    Icon: ChecklistRoundedIcon,
    matches: (r) => !r.completed,
  },
  {
    id: "completed",
    label: "Completed Tasks",
    color: "#71717a",
    border: "rgba(255, 255, 255, 0.15)",
    glow: "rgba(255, 255, 255, 0.08)",
    bgDark: "rgba(255, 255, 255, 0.04)",
    textDark: "#71717a",
    Icon: CheckCircleRoundedIcon,
    matches: (r) => Boolean(r.completed),
  },
];

// Helper: assign vertical lanes to avoid overlapping pills in the same slot
function assignLanes(items) {
  const sorted = [...items].sort((a, b) => a.startPx - b.startPx);
  const laneEndTimes = [];
  return sorted.map((item) => {
    let lane = laneEndTimes.findIndex((end) => end <= item.startPx);
    if (lane === -1) {
      lane = laneEndTimes.length;
      laneEndTimes.push(item.startPx + item.widthPx + 8);
    } else {
      laneEndTimes[lane] = item.startPx + item.widthPx + 8;
    }
    return { ...item, laneIndex: lane };
  });
}

export default function TimelineResourceGrid({
  selectedDate,
  onSelectDate,
  reminders = [],
  onOpenReminderDialog,
  onToggleReminder,
  isDark = true,
  selectedCategoryFilter = "all",
  onSelectCategoryFilter,
}) {
  const [viewRange, setViewRange] = useState("week"); // 'day' | '3days' | 'week'
  const [zoomIndex, setZoomIndex] = useState(1); // default 1x
  const scrollContainerRef = useRef(null);

  const currentZoom = ZOOM_LEVELS[zoomIndex];
  const slotWidth = currentZoom.slotWidth;
  const dayTrackWidth = slotWidth * HOURS_COUNT;

  const todayKey = useMemo(() => toDateKey(new Date()), []);

  // Compute days in view based on selectedDate and viewRange
  const daysInView = useMemo(() => {
    let base = new Date();
    if (selectedDate) {
      const parts = selectedDate.split("-");
      if (parts.length === 3) {
        base = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      }
    }
    if (isNaN(base.getTime())) base = new Date();

    const result = [];
    if (viewRange === "day") {
      result.push({
        date: new Date(base),
        key: toDateKey(base),
        headerLabel: formatDayHeader(base),
        isToday: toDateKey(base) === todayKey,
        isSelected: toDateKey(base) === selectedDate,
      });
    } else if (viewRange === "3days") {
      for (let i = -1; i <= 1; i++) {
        const d = new Date(base);
        d.setDate(base.getDate() + i);
        const key = toDateKey(d);
        result.push({
          date: d,
          key,
          headerLabel: formatDayHeader(d),
          isToday: key === todayKey,
          isSelected: key === selectedDate,
        });
      }
    } else {
      // Week view: start on Monday
      const dayOfWeek = base.getDay();
      const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
      const monday = new Date(base);
      monday.setDate(base.getDate() + diffToMonday);

      for (let i = 0; i < 7; i++) {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        const key = toDateKey(d);
        result.push({
          date: d,
          key,
          headerLabel: formatDayHeader(d),
          isToday: key === todayKey,
          isSelected: key === selectedDate,
        });
      }
    }
    return result;
  }, [selectedDate, viewRange, todayKey]);

  // Range label for top bar, e.g. "Nov 20 – Nov 26, 2026"
  const rangeHeaderLabel = useMemo(() => {
    if (!daysInView.length) return "";
    const first = daysInView[0].date;
    const last = daysInView[daysInView.length - 1].date;
    const firstStr = first.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const lastStr = last.toLocaleDateString("en-US", {
      month: first.getMonth() === last.getMonth() ? undefined : "short",
      day: "numeric",
      year: "numeric",
    });
    return `${firstStr} – ${lastStr}`;
  }, [daysInView]);

  const handleShiftRange = useCallback((delta) => {
    let base = new Date();
    if (selectedDate) {
      const parts = selectedDate.split("-");
      if (parts.length === 3) {
        base = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
      }
    }
    const daysToShift = viewRange === "day" ? delta : viewRange === "3days" ? delta * 3 : delta * 7;
    base.setDate(base.getDate() + daysToShift);
    if (onSelectDate) onSelectDate(toDateKey(base));
  }, [selectedDate, viewRange, onSelectDate]);

  const handleGoToday = useCallback(() => {
    if (onSelectDate) onSelectDate(todayKey);
  }, [onSelectDate, todayKey]);

  const handleZoomIn = () => {
    if (zoomIndex < ZOOM_LEVELS.length - 1) setZoomIndex((z) => z + 1);
  };
  const handleZoomOut = () => {
    if (zoomIndex > 0) setZoomIndex((z) => z - 1);
  };

  const dayIndexByKey = useMemo(() => {
    const map = new Map();
    daysInView.forEach((d, idx) => {
      map.set(d.key, idx);
    });
    return map;
  }, [daysInView]);

  // Categorize reminders into B/W Resource Lanes
  const categorizedGridItems = useMemo(() => {
    const buckets = {
      work: [],
      personal: [],
      urgent: [],
      health: [],
      general: [],
      completed: [],
    };

    reminders.forEach((r) => {
      const dateKey = r.date || toDateKey(r.createdAt);
      if (!dayIndexByKey.has(dateKey)) return;
      const dayIdx = dayIndexByKey.get(dateKey);

      let hour = 9;
      let minute = 0;
      if (r.time && typeof r.time === "string") {
        const parts = r.time.split(":");
        if (parts.length >= 2) {
          hour = parseInt(parts[0], 10);
          minute = parseInt(parts[1], 10);
        }
      }

      let displayHour = hour;
      if (hour < START_HOUR) displayHour = START_HOUR;
      if (hour > END_HOUR) displayHour = END_HOUR;

      const hourOffset = displayHour - START_HOUR + minute / 60;
      const startPx = dayIdx * dayTrackWidth + hourOffset * slotWidth;
      const widthPx = Math.max(slotWidth * 1.85, 112);

      const ampm = hour >= 12 ? "pm" : "am";
      const displayH = hour > 12 ? hour - 12 : hour === 0 ? 12 : hour;
      const minuteStr = minute > 0 ? `:${String(minute).padStart(2, "0")}` : "";
      const timeTag = `${displayH}${minuteStr}${ampm}`;

      const item = {
        id: `rem-${r.id}`,
        raw: r,
        title: r.text || "Reminder",
        timeTag,
        completed: Boolean(r.completed),
        startPx,
        widthPx,
        dayIdx,
        dateKey,
        hour,
        minute,
      };

      if (r.completed) {
        buckets.completed.push(item);
      } else if (RESOURCE_CATEGORIES.find((c) => c.id === "urgent").matches(r)) {
        buckets.urgent.push(item);
      } else if (RESOURCE_CATEGORIES.find((c) => c.id === "work").matches(r)) {
        buckets.work.push(item);
      } else if (RESOURCE_CATEGORIES.find((c) => c.id === "personal").matches(r)) {
        buckets.personal.push(item);
      } else if (RESOURCE_CATEGORIES.find((c) => c.id === "health").matches(r)) {
        buckets.health.push(item);
      } else {
        buckets.general.push(item);
      }
    });

    const result = {};
    Object.keys(buckets).forEach((key) => {
      result[key] = assignLanes(buckets[key]);
    });
    return result;
  }, [reminders, dayIndexByKey, dayTrackWidth, slotWidth]);

  const rowHeights = useMemo(() => {
    const heights = {};
    RESOURCE_CATEGORIES.forEach((cat) => {
      const items = categorizedGridItems[cat.id] || [];
      const maxLane = items.reduce((max, it) => Math.max(max, it.laneIndex || 0), 0);
      heights[cat.id] = Math.max(54, 34 + (maxLane + 1) * 32);
    });
    return heights;
  }, [categorizedGridItems]);

  const totalGridWidth = daysInView.length * dayTrackWidth;

  const visibleCategories = useMemo(() => {
    if (!selectedCategoryFilter || selectedCategoryFilter === "all") {
      return RESOURCE_CATEGORIES;
    }
    const found = RESOURCE_CATEGORIES.filter((c) => c.id === selectedCategoryFilter);
    return found.length ? found : RESOURCE_CATEGORIES;
  }, [selectedCategoryFilter]);

  return (
    <Box
      sx={{
        borderRadius: "28px",
        backgroundColor: isDark ? "rgba(20, 20, 24, 0.75)" : "rgba(255, 255, 255, 0.8)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        border: `1px solid ${isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)"}`,
        boxShadow: isDark
          ? "inset 0 1px 1px rgba(255,255,255,0.18), inset 0 -1px 2px rgba(0,0,0,0.35)"
          : "inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 2px rgba(0,0,0,0.05)",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        transition: "transform 300ms cubic-bezier(0.16, 1, 0.3, 1), border-color 300ms ease",
      }}
    >
      {/* ══════════════════════════════════════════════════════════════
          TOP CONTROLS BAR (B/W Design Language)
          ══════════════════════════════════════════════════════════════ */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          px: 2.5,
          py: 1.6,
          borderBottom: `1px solid ${isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"}`,
          flexWrap: "wrap",
          gap: 1.5,
        }}
      >
        {/* Left: Navigation and Date Range Title */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <IconButton
            size="small"
            onClick={() => handleShiftRange(-1)}
            sx={{
              width: 32,
              height: 32,
              borderRadius: 2,
              color: isDark ? "#ffffff" : "#000000",
              bgcolor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)",
              boxShadow: "inset 0 1px 1px rgba(255, 255, 255, 0.11), 0 1px 0px rgba(0,0,0,0.1)",
              transition: "all 0.2s ease",
              "&:hover": {
                bgcolor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.09)",
                transform: "scale(1.04)",
              },
            }}
          >
            <ChevronLeftRoundedIcon sx={{ fontSize: 19 }} />
          </IconButton>

          <Button
            size="small"
            onClick={handleGoToday}
            startIcon={<TodayRoundedIcon sx={{ fontSize: 16 }} />}
            sx={{
              borderRadius: 2,
              px: 1.6,
              py: 0.5,
              fontSize: "0.76rem",
              fontWeight: 800,
              textTransform: "none",
              color: isDark ? "#ffffff" : "#000000",
              bgcolor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
              boxShadow: "inset 0 1px 1px rgba(255, 255, 255, 0.11), 0 1px 0px rgba(0,0,0,0.1)",
              transition: "all 0.2s ease",
              "&:hover": {
                bgcolor: isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.1)",
                transform: "scale(1.02)",
              },
            }}
          >
            Today
          </Button>

          <IconButton
            size="small"
            onClick={() => handleShiftRange(1)}
            sx={{
              width: 32,
              height: 32,
              borderRadius: 2,
              color: isDark ? "#ffffff" : "#000000",
              bgcolor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)",
              boxShadow: "inset 0 1px 1px rgba(255, 255, 255, 0.11), 0 1px 0px rgba(0,0,0,0.1)",
              transition: "all 0.2s ease",
              "&:hover": {
                bgcolor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.09)",
                transform: "scale(1.04)",
              },
            }}
          >
            <ChevronRightRoundedIcon sx={{ fontSize: 19 }} />
          </IconButton>

          <Typography
            variant="subtitle1"
            sx={{
              ml: 1,
              fontWeight: 900,
              fontSize: "0.95rem",
              letterSpacing: "-0.01em",
              color: isDark ? "#ffffff" : "#000000",
            }}
          >
            {rangeHeaderLabel}
          </Typography>
        </Box>

        {/* Right: B/W Schedule Timeline badge */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Chip
            size="small"
            label="Schedule Timeline"
            sx={{
              fontWeight: 800,
              fontSize: "0.74rem",
              height: 28,
              borderRadius: "35px",
              bgcolor: isDark ? "#ffffff" : "#000000",
              color: isDark ? "#000000" : "#ffffff",
              boxShadow: isDark ? "0 0 12px rgba(255,255,255,0.25)" : "0 2px 8px rgba(0,0,0,0.15)",
            }}
          />
        </Box>
      </Box>

      {/* Secondary Controls Bar */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          px: 2.5,
          py: 1.1,
          borderBottom: `1px solid ${isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"}`,
          bgcolor: isDark ? "rgba(255, 255, 255, 0.02)" : "rgba(0, 0, 0, 0.015)",
          flexWrap: "wrap",
          gap: 1.5,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Typography
            variant="caption"
            sx={{
              color: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.6)",
              fontSize: "0.74rem",
              fontWeight: 700,
            }}
          >
            Date range:
          </Typography>
          <Select
            size="small"
            value={viewRange}
            onChange={(e) => setViewRange(e.target.value)}
            sx={{
              height: 28,
              fontSize: "0.74rem",
              fontWeight: 800,
              borderRadius: 2,
              bgcolor: isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)",
              color: isDark ? "#ffffff" : "#000000",
              "& fieldset": { border: "none" },
              "& .MuiSelect-select": { py: 0.4, pr: "28px !important" },
            }}
          >
            <MenuItem value="day" sx={{ fontSize: "0.75rem", fontWeight: 700 }}>
              Day
            </MenuItem>
            <MenuItem value="3days" sx={{ fontSize: "0.75rem", fontWeight: 700 }}>
              3 Days
            </MenuItem>
            <MenuItem value="week" sx={{ fontSize: "0.75rem", fontWeight: 700 }}>
              Week
            </MenuItem>
          </Select>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 0.6 }}>
          <Typography
            variant="caption"
            sx={{
              color: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.6)",
              fontSize: "0.74rem",
              fontWeight: 700,
              mr: 0.5,
            }}
          >
            Zoom:
          </Typography>
          <IconButton
            size="small"
            disabled={zoomIndex <= 0}
            onClick={handleZoomOut}
            sx={{
              width: 26,
              height: 26,
              borderRadius: 1.5,
              bgcolor: isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)",
              color: isDark ? "#ffffff" : "#000000",
              "&.Mui-disabled": { opacity: 0.3 },
            }}
          >
            <ZoomOutRoundedIcon sx={{ fontSize: 16 }} />
          </IconButton>
          <Typography
            variant="caption"
            sx={{
              minWidth: 32,
              textAlign: "center",
              fontWeight: 800,
              fontSize: "0.74rem",
            }}
          >
            {currentZoom.label}
          </Typography>
          <IconButton
            size="small"
            disabled={zoomIndex >= ZOOM_LEVELS.length - 1}
            onClick={handleZoomIn}
            sx={{
              width: 26,
              height: 26,
              borderRadius: 1.5,
              bgcolor: isDark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.05)",
              color: isDark ? "#ffffff" : "#000000",
              "&.Mui-disabled": { opacity: 0.3 },
            }}
          >
            <ZoomInRoundedIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Box>
      </Box>

      {/* Main Grid View */}
      <Box
        ref={scrollContainerRef}
        sx={{
          display: "flex",
          overflowX: "auto",
          overflowY: "hidden",
          position: "relative",
          width: "100%",
          scrollbarWidth: "thin",
          "&::-webkit-scrollbar": { height: 8 },
          "&::-webkit-scrollbar-thumb": {
            bgcolor: isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.2)",
            borderRadius: 4,
          },
        }}
      >
        {/* Sticky Resource Categories Column */}
        <Box
          sx={{
            width: { xs: 150, sm: 175, md: 200 },
            minWidth: { xs: 150, sm: 175, md: 200 },
            flexShrink: 0,
            position: "sticky",
            left: 0,
            zIndex: 4,
            bgcolor: isDark ? "#141418" : "#fbfbfb",
            borderRight: `1px solid ${isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}`,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Header Spacer */}
          <Box
            sx={{
              height: 60,
              minHeight: 60,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              px: 2,
              borderBottom: `1px solid ${isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}`,
            }}
          >
            <Typography
              variant="caption"
              sx={{
                fontWeight: 900,
                fontSize: "0.72rem",
                color: isDark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.5)",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              Categories
            </Typography>
            <Tooltip title="Add Reminder">
              <IconButton
                size="small"
                onClick={() => onOpenReminderDialog && onOpenReminderDialog(null, selectedDate)}
                sx={{
                  width: 24,
                  height: 24,
                  borderRadius: 1.5,
                  bgcolor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
                  color: isDark ? "#ffffff" : "#000000",
                }}
              >
                <AddRoundedIcon sx={{ fontSize: 14 }} />
              </IconButton>
            </Tooltip>
          </Box>

          {/* Dynamic Resource Rows */}
          {visibleCategories.map((cat) => {
            const items = categorizedGridItems[cat.id] || [];
            const rHeight = rowHeights[cat.id];
            const CatIcon = cat.Icon;

            return (
              <Box
                key={cat.id}
                onClick={() => onSelectCategoryFilter && onSelectCategoryFilter(cat.id)}
                sx={{
                  height: rHeight,
                  minHeight: rHeight,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  px: 2,
                  borderBottom: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`,
                  cursor: "pointer",
                  transition: "background 0.2s ease",
                  "&:hover": {
                    bgcolor: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                  },
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.1, minWidth: 0 }}>
                  <Box
                    sx={{
                      width: 7,
                      height: 7,
                      borderRadius: "50%",
                      bgcolor: isDark ? "#ffffff" : "#000000",
                      boxShadow: "0 0 6px rgba(255,255,255,0.5)",
                      flexShrink: 0,
                    }}
                  />
                  <CatIcon sx={{ fontSize: 16, color: isDark ? "#ffffff" : "#000000", flexShrink: 0 }} />
                  <Typography
                    variant="body2"
                    noWrap
                    sx={{
                      fontWeight: 800,
                      fontSize: "0.8rem",
                      color: isDark ? "#ffffff" : "#000000",
                    }}
                  >
                    {cat.label}
                  </Typography>
                </Box>
                <Chip
                  size="small"
                  label={items.length}
                  sx={{
                    height: 19,
                    fontSize: "0.64rem",
                    fontWeight: 800,
                    bgcolor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
                    color: isDark ? "#ffffff" : "#000000",
                    borderRadius: "35px",
                    flexShrink: 0,
                  }}
                />
              </Box>
            );
          })}
        </Box>

        {/* Right Grid Track Canvas */}
        <Box
          sx={{
            width: totalGridWidth,
            minWidth: totalGridWidth,
            display: "flex",
            flexDirection: "column",
            position: "relative",
          }}
        >
          {/* Header Tier 1 & 2 */}
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              height: 60,
              minHeight: 60,
              borderBottom: `1px solid ${isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}`,
              position: "sticky",
              top: 0,
              zIndex: 3,
              bgcolor: isDark ? "#141418" : "#fbfbfb",
            }}
          >
            {/* Tier 1: Dates */}
            <Box sx={{ display: "flex", height: 32, minHeight: 32 }}>
              {daysInView.map((day) => (
                <Box
                  key={day.key}
                  onClick={() => onSelectDate && onSelectDate(day.key)}
                  sx={{
                    width: dayTrackWidth,
                    minWidth: dayTrackWidth,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 0.8,
                    cursor: "pointer",
                    borderRight: `1px solid ${isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}`,
                    bgcolor: day.isToday
                      ? isDark
                        ? "rgba(255, 255, 255, 0.14)"
                        : "rgba(0, 0, 0, 0.08)"
                      : day.isSelected
                      ? isDark
                        ? "rgba(255,255,255,0.06)"
                        : "rgba(0,0,0,0.03)"
                      : "transparent",
                    transition: "background 0.2s ease",
                    "&:hover": {
                      bgcolor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)",
                    },
                  }}
                >
                  {day.isToday && (
                    <Box
                      sx={{
                        width: 6,
                        height: 6,
                        borderRadius: "50%",
                        bgcolor: isDark ? "#ffffff" : "#000000",
                        boxShadow: "0 0 6px rgba(255,255,255,0.8)",
                      }}
                    />
                  )}
                  <Typography
                    variant="caption"
                    sx={{
                      fontWeight: 800,
                      fontSize: "0.76rem",
                      letterSpacing: "0.02em",
                      color: day.isToday
                        ? isDark
                          ? "#ffffff"
                          : "#000000"
                        : day.isSelected
                        ? isDark
                          ? "#ffffff"
                          : "#000000"
                        : isDark
                        ? "rgba(255,255,255,0.75)"
                        : "rgba(0,0,0,0.7)",
                    }}
                  >
                    {day.headerLabel}
                  </Typography>
                </Box>
              ))}
            </Box>

            {/* Tier 2: Hours */}
            <Box
              sx={{
                display: "flex",
                height: 28,
                minHeight: 28,
                borderTop: `1px solid ${isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)"}`,
              }}
            >
              {daysInView.map((day) => (
                <Box
                  key={`hours-${day.key}`}
                  sx={{
                    display: "flex",
                    width: dayTrackWidth,
                    minWidth: dayTrackWidth,
                    borderRight: `1px solid ${isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}`,
                  }}
                >
                  {HOURS.map((h) => (
                    <Box
                      key={`h-${day.key}-${h.hour24}`}
                      sx={{
                        width: slotWidth,
                        minWidth: slotWidth,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        borderRight: `1px solid ${isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)"}`,
                      }}
                    >
                      <Typography
                        variant="caption"
                        sx={{
                          fontSize: "0.66rem",
                          fontWeight: 700,
                          color: isDark ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.4)",
                        }}
                      >
                        {h.label}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              ))}
            </Box>
          </Box>

          {/* Background Grid Lines */}
          <Box
            sx={{
              position: "absolute",
              top: 60,
              bottom: 0,
              left: 0,
              right: 0,
              display: "flex",
              pointerEvents: "none",
              zIndex: 1,
            }}
          >
            {daysInView.map((day) => (
              <Box
                key={`grid-day-${day.key}`}
                sx={{
                  display: "flex",
                  width: dayTrackWidth,
                  minWidth: dayTrackWidth,
                  borderRight: `1px solid ${isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)"}`,
                }}
              >
                {HOURS.map((h) => (
                  <Box
                    key={`grid-slot-${day.key}-${h.hour24}`}
                    sx={{
                      width: slotWidth,
                      minWidth: slotWidth,
                      borderRight: `1px solid ${isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)"}`,
                    }}
                  />
                ))}
              </Box>
            ))}
          </Box>

          {/* Resource Tracks with B/W Event Pills */}
          {visibleCategories.map((cat) => {
            const items = categorizedGridItems[cat.id] || [];
            const rHeight = rowHeights[cat.id];

            return (
              <Box
                key={`row-track-${cat.id}`}
                sx={{
                  height: rHeight,
                  minHeight: rHeight,
                  position: "relative",
                  borderBottom: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`,
                  zIndex: 2,
                }}
              >
                {/* Empty slot quick-click */}
                <Box
                  sx={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    zIndex: 1,
                  }}
                >
                  {daysInView.map((day) => (
                    <Box
                      key={`click-day-${day.key}`}
                      sx={{
                        display: "flex",
                        width: dayTrackWidth,
                        minWidth: dayTrackWidth,
                      }}
                    >
                      {HOURS.map((h) => (
                        <Box
                          key={`click-slot-${day.key}-${h.hour24}`}
                          onClick={() => {
                            const timeStr = `${String(h.hour24).padStart(2, "0")}:00`;
                            if (onOpenReminderDialog) {
                              onOpenReminderDialog(null, day.key, timeStr, cat.id);
                            }
                          }}
                          sx={{
                            width: slotWidth,
                            minWidth: slotWidth,
                            height: "100%",
                            cursor: "pointer",
                            transition: "background 0.15s ease",
                            "&:hover": {
                              bgcolor: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                            },
                          }}
                        />
                      ))}
                    </Box>
                  ))}
                </Box>

                {/* Event Pills: Sleek Obsidian Glass with White Highlights */}
                {items.map((item) => {
                  const topPx = 7 + (item.laneIndex || 0) * 32;

                  return (
                    <Tooltip
                      key={item.id}
                      title={`${item.title} (${item.timeTag})${item.completed ? " · Completed" : ""}`}
                      arrow
                    >
                      <Box
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onOpenReminderDialog) onOpenReminderDialog(item.raw);
                        }}
                        sx={{
                          position: "absolute",
                          left: item.startPx,
                          top: topPx,
                          width: item.widthPx,
                          height: 26,
                          borderRadius: "14px",
                          px: 0.9,
                          display: "flex",
                          alignItems: "center",
                          gap: 0.6,
                          cursor: "pointer",
                          bgcolor: isDark ? "rgba(28, 28, 32, 0.95)" : "rgba(240, 240, 245, 0.95)",
                          color: isDark ? "#ffffff" : "#000000",
                          border: isDark
                            ? "1px solid rgba(255, 255, 255, 0.2)"
                            : "1px solid rgba(0, 0, 0, 0.15)",
                          boxShadow: isDark
                            ? "inset 0 1px 1px rgba(255,255,255,0.22), 0 3px 10px rgba(0,0,0,0.4)"
                            : "0 2px 6px rgba(0,0,0,0.1)",
                          opacity: item.completed ? 0.5 : 1,
                          zIndex: 3,
                          transition:
                            "transform 200ms cubic-bezier(0.16,1,0.3,1), box-shadow 200ms ease, opacity 200ms ease",
                          "&:hover": {
                            transform: "scale(1.025) translateY(-1px)",
                            borderColor: isDark ? "rgba(255, 255, 255, 0.45)" : "#000000",
                            boxShadow: isDark
                              ? "0 6px 16px rgba(255,255,255,0.15)"
                              : "0 6px 16px rgba(0,0,0,0.15)",
                            opacity: 1,
                            zIndex: 10,
                          },
                        }}
                      >
                        <Box
                          component="span"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onToggleReminder) onToggleReminder(item.raw.id, item.completed);
                          }}
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            cursor: "pointer",
                            opacity: 0.9,
                            "&:hover": { opacity: 1 },
                          }}
                        >
                          {item.completed ? (
                            <CheckCircleRoundedIcon sx={{ fontSize: 13, color: "inherit" }} />
                          ) : (
                            <RadioButtonUncheckedRoundedIcon sx={{ fontSize: 13, color: "inherit" }} />
                          )}
                        </Box>
                        <Typography
                          variant="caption"
                          sx={{
                            fontSize: "0.66rem",
                            fontWeight: 900,
                            lineHeight: 1,
                            whiteSpace: "nowrap",
                            bgcolor: isDark ? "#ffffff" : "#000000",
                            color: isDark ? "#000000" : "#ffffff",
                            px: 0.5,
                            py: 0.2,
                            borderRadius: "10px",
                          }}
                        >
                          {item.timeTag}
                        </Typography>
                        <Typography
                          variant="caption"
                          noWrap
                          sx={{
                            fontSize: "0.71rem",
                            fontWeight: 800,
                            textDecoration: item.completed ? "line-through" : "none",
                            lineHeight: 1,
                          }}
                        >
                          {item.title}
                        </Typography>
                      </Box>
                    </Tooltip>
                  );
                })}
              </Box>
            );
          })}
        </Box>
      </Box>
    </Box>
  );
}
