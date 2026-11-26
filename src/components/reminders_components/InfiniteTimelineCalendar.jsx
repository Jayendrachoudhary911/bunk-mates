import React, { useRef, useEffect, useState, useMemo, useCallback } from "react";
import {
  Box,
  Typography,
  IconButton,
  Button,
  Tooltip,
} from "@mui/material";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import TodayRoundedIcon from "@mui/icons-material/TodayRounded";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";

// Format date as YYYY-MM-DD
export const toDateKey = (date) => {
  if (!date) return "";
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_FULL = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const InfiniteTimelineCalendar = React.memo(function InfiniteTimelineCalendar({
  selectedDate,
  onSelectDate,
  eventCountsByDate = {},
  isDark = true,
  compact = false,
}) {
  const scrollContainerRef = useRef(null);
  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const [centerOffsetDays, setCenterOffsetDays] = useState(0);

  // Generate 90 days window (-30 days to +60 days from center offset)
  const daysList = useMemo(() => {
    const list = [];
    const base = new Date();
    base.setDate(base.getDate() + centerOffsetDays);

    const start = new Date(base);
    start.setDate(start.getDate() - 25);

    for (let i = 0; i < 90; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = toDateKey(d);
      list.push({
        date: d,
        key,
        dayOfWeek: WEEKDAYS[d.getDay()],
        dayNumber: d.getDate(),
        monthShort: MONTHS_SHORT[d.getMonth()],
        monthFull: MONTHS_FULL[d.getMonth()],
        year: d.getFullYear(),
        isToday: key === todayKey,
      });
    }
    return list;
  }, [centerOffsetDays, todayKey]);

  // Determine current viewing month name from selectedDate or today
  const activeMonthLabel = useMemo(() => {
    if (selectedDate) {
      const parts = selectedDate.split("-");
      if (parts.length === 3) {
        const mIdx = parseInt(parts[1], 10) - 1;
        return `${MONTHS_FULL[mIdx]} ${parts[0]}`;
      }
    }
    const now = new Date();
    return `${MONTHS_FULL[now.getMonth()]} ${now.getFullYear()}`;
  }, [selectedDate]);

  // Center selected date on mount or date change
  const scrollToSelected = useCallback((targetKey, smooth = true) => {
    if (!scrollContainerRef.current) return;
    const targetEl = scrollContainerRef.current.querySelector(`[data-date-key="${targetKey}"]`);
    if (targetEl) {
      const container = scrollContainerRef.current;
      const targetLeft = targetEl.offsetLeft;
      const targetWidth = targetEl.offsetWidth;
      const containerWidth = container.offsetWidth;
      const scrollPos = targetLeft - containerWidth / 2 + targetWidth / 2;
      container.scrollTo({
        left: Math.max(0, scrollPos),
        behavior: smooth ? "smooth" : "auto",
      });
    }
  }, []);

  useEffect(() => {
    const initialKey = selectedDate || todayKey;
    const timer = setTimeout(() => {
      scrollToSelected(initialKey, false);
    }, 120);
    return () => clearTimeout(timer);
  }, [selectedDate, todayKey, scrollToSelected]);

  // Shift view by 7 days
  const handleShift = (direction) => {
    if (!scrollContainerRef.current) return;
    const shiftAmount = direction === "left" ? -300 : 300;
    scrollContainerRef.current.scrollBy({ left: shiftAmount, behavior: "smooth" });
  };

  const handleJumpToday = () => {
    setCenterOffsetDays(0);
    onSelectDate(todayKey);
    setTimeout(() => {
      scrollToSelected(todayKey, true);
    }, 50);
  };

  return (
    <Box
      sx={{
        borderRadius: { xs: "24px", sm: "28px", md: "32px" },
        backgroundColor: isDark ? "rgba(24, 25, 29, 0.78)" : "rgba(255, 255, 255, 0.8)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        border: `1px solid ${isDark ? "rgba(255, 255, 255, 0.09)" : "rgba(0, 0, 0, 0.08)"}`,
        boxShadow: isDark
          ? "inset 0 1px 1px rgba(255,255,255,0.22), inset 0 -1px 2px rgba(0,0,0,0.35)"
          : "inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 2px rgba(0,0,0,0.05)",
        p: { xs: 1.8, sm: 2.2 },
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Top Header Bar */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          mb: 1.5,
          flexWrap: "wrap",
          gap: 1,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <CalendarMonthRoundedIcon
            sx={{
              fontSize: 20,
              color: isDark ? "#ffffff" : "#000000",
            }}
          />
          <Typography
            variant="subtitle1"
            sx={{
              fontWeight: 800,
              fontSize: { xs: "0.85rem", sm: "0.95rem" },
              letterSpacing: "-0.01em",
              color: isDark ? "#ffffff" : "#000000",
            }}
          >
            {activeMonthLabel}
          </Typography>
        </Box>

        {/* Calendar Navigation Actions */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
          <Button
            size="small"
            onClick={() => onSelectDate(null)}
            sx={{
              fontSize: "0.7rem",
              fontWeight: 700,
              textTransform: "none",
              borderRadius: 3,
              px: 1.2,
              py: 0.2,
              bgcolor:
                selectedDate === null
                  ? isDark
                    ? "#ffffff"
                    : "#000000"
                  : isDark
                  ? "rgba(255, 255, 255, 0.06)"
                  : "rgba(0, 0, 0, 0.05)",
              color:
                selectedDate === null
                  ? isDark
                    ? "#000000"
                    : "#ffffff"
                  : isDark
                  ? "rgba(255, 255, 255, 0.7)"
                  : "rgba(0, 0, 0, 0.7)",
              "&:hover": {
                bgcolor:
                  selectedDate === null
                    ? isDark
                      ? "#ffffff"
                      : "#000000"
                    : isDark
                    ? "rgba(255, 255, 255, 0.12)"
                    : "rgba(0, 0, 0, 0.09)",
              },
            }}
          >
            All Dates
          </Button>

          <Button
            size="small"
            onClick={handleJumpToday}
            startIcon={<TodayRoundedIcon sx={{ fontSize: "14px !important" }} />}
            sx={{
              fontSize: "0.7rem",
              fontWeight: 700,
              textTransform: "none",
              borderRadius: 3,
              px: 1.2,
              py: 0.2,
              bgcolor:
                selectedDate === todayKey
                  ? isDark
                    ? "#ffffff"
                    : "#000000"
                  : isDark
                  ? "rgba(255, 255, 255, 0.06)"
                  : "rgba(0, 0, 0, 0.05)",
              color:
                selectedDate === todayKey
                  ? isDark
                    ? "#000000"
                    : "#ffffff"
                  : isDark
                  ? "rgba(255, 255, 255, 0.7)"
                  : "rgba(0, 0, 0, 0.7)",
              "&:hover": {
                bgcolor:
                  selectedDate === todayKey
                    ? isDark
                      ? "#ffffff"
                      : "#000000"
                    : isDark
                    ? "rgba(255, 255, 255, 0.12)"
                    : "rgba(0, 0, 0, 0.09)",
              },
            }}
          >
            Today
          </Button>

          <Tooltip title="Scroll backward">
            <IconButton
              size="small"
              onClick={() => handleShift("left")}
              sx={{
                width: 28,
                height: 28,
                borderRadius: 2.5,
                bgcolor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)",
                color: isDark ? "#ffffff" : "#000000",
                "&:hover": {
                  bgcolor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)",
                },
              }}
            >
              <ChevronLeftRoundedIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>

          <Tooltip title="Scroll forward">
            <IconButton
              size="small"
              onClick={() => handleShift("right")}
              sx={{
                width: 28,
                height: 28,
                borderRadius: 2.5,
                bgcolor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)",
                color: isDark ? "#ffffff" : "#000000",
                "&:hover": {
                  bgcolor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)",
                },
              }}
            >
              <ChevronRightRoundedIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* Horizontal Continuous Date Strip */}
      <Box
        ref={scrollContainerRef}
        sx={{
          display: "flex",
          gap: 1,
          overflowX: "auto",
          py: 0.5,
          px: 0.5,
          scrollBehavior: "smooth",
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": { display: "none" },
        }}
      >
        {daysList.map((dayItem) => {
          const isSelected = selectedDate === dayItem.key;
          const dayStats = eventCountsByDate[dayItem.key] || { reminders: 0, notes: 0, trips: 0, total: 0 };
          const hasEvents = dayStats.total > 0;

          return (
            <Box
              key={dayItem.key}
              data-date-key={dayItem.key}
              onClick={() => onSelectDate(dayItem.key)}
              sx={{
                minWidth: compact ? 48 : 56,
                height: compact ? 68 : 78,
                borderRadius: 3.5,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                userSelect: "none",
                flexShrink: 0,
                transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                position: "relative",
                bgcolor: isSelected
                  ? isDark
                    ? "#ffffff"
                    : "#000000"
                  : dayItem.isToday
                  ? isDark
                    ? "rgba(255, 255, 255, 0.08)"
                    : "rgba(0, 0, 0, 0.06)"
                  : isDark
                  ? "rgba(255, 255, 255, 0.03)"
                  : "rgba(0, 0, 0, 0.02)",
                color: isSelected
                  ? isDark
                    ? "#000000"
                    : "#ffffff"
                  : isDark
                  ? "#ffffff"
                  : "#000000",
                border: isSelected
                  ? "none"
                  : dayItem.isToday
                  ? `1px solid ${isDark ? "rgba(255, 255, 255, 0.25)" : "rgba(0, 0, 0, 0.2)"}`
                  : `1px solid ${isDark ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.05)"}`,
                boxShadow: isSelected
                  ? isDark
                    ? "0 4px 16px rgba(255, 255, 255, 0.2)"
                    : "0 4px 16px rgba(0, 0, 0, 0.2)"
                  : "none",
                "&:hover": {
                  bgcolor: isSelected
                    ? isDark
                      ? "#ffffff"
                      : "#000000"
                    : isDark
                    ? "rgba(255, 255, 255, 0.09)"
                    : "rgba(0, 0, 0, 0.07)",
                  transform: "translateY(-1px)",
                },
                "&:active": {
                  transform: "scale(0.96)",
                },
              }}
            >
              {/* Day of Week */}
              <Typography
                variant="caption"
                sx={{
                  fontSize: "0.62rem",
                  fontWeight: 700,
                  letterSpacing: "0.03em",
                  opacity: isSelected ? 0.8 : 0.6,
                  textTransform: "uppercase",
                  lineHeight: 1,
                  mb: 0.4,
                }}
              >
                {dayItem.dayOfWeek}
              </Typography>

              {/* Day Number */}
              <Typography
                variant="body2"
                sx={{
                  fontSize: compact ? "1.05rem" : "1.2rem",
                  fontWeight: 900,
                  lineHeight: 1,
                  mb: 0.4,
                  letterSpacing: "-0.02em",
                }}
              >
                {dayItem.dayNumber}
              </Typography>

              {/* Month or Today Indicator */}
              <Typography
                variant="caption"
                sx={{
                  fontSize: "0.58rem",
                  fontWeight: 700,
                  opacity: isSelected ? 0.75 : 0.5,
                  lineHeight: 1,
                }}
              >
                {dayItem.isToday ? "TODAY" : dayItem.monthShort}
              </Typography>

              {/* Reminder indicator dot with B/W white glow */}
              {hasEvents && (
                <Box
                  sx={{
                    position: "absolute",
                    bottom: 4,
                    display: "flex",
                    alignItems: "center",
                    gap: "2.5px",
                  }}
                >
                  <Box
                    sx={{
                      width: (dayStats.reminders || dayStats.total) > 1 ? 5 : 4,
                      height: (dayStats.reminders || dayStats.total) > 1 ? 5 : 4,
                      borderRadius: "50%",
                      bgcolor: isSelected ? (isDark ? "#000000" : "#ffffff") : (isDark ? "#ffffff" : "#000000"),
                      boxShadow: isDark
                        ? "0 0 6px rgba(255,255,255,0.8)"
                        : "0 0 4px rgba(0,0,0,0.5)",
                    }}
                  />
                </Box>
              )}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
});

export default InfiniteTimelineCalendar;
