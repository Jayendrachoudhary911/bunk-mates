import React, { useState, useMemo } from "react";
import { Box, Typography, IconButton, Button, Tooltip } from "@mui/material";
import ChevronLeftRoundedIcon from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRoundedIcon from "@mui/icons-material/ChevronRightRounded";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

// Format Date to YYYY-MM-DD
const toDateStr = (year, month, day) => {
  const m = String(month + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
};

const MiniMonthCalendar = React.memo(function MiniMonthCalendar({
  selectedDate,
  onSelectDate,
  eventCountsByDate = {},
  isDark = true,
  onOpenCreateReminder,
  dayReminders = [],
}) {
  // Center month on selectedDate or today
  const initialDate = useMemo(() => {
    if (selectedDate) {
      const parts = selectedDate.split("-");
      if (parts.length === 3) {
        return new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, 1);
      }
    }
    return new Date();
  }, [selectedDate]);

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  const today = useMemo(() => new Date(), []);
  const todayStr = useMemo(
    () => toDateStr(today.getFullYear(), today.getMonth(), today.getDate()),
    [today]
  );

  const isViewingCurrentMonth =
    viewYear === today.getFullYear() && viewMonth === today.getMonth();

  // Compute 42 or 35 cell grid for the month
  const calendarCells = useMemo(() => {
    const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay(); // 0 = Sun
    const daysInCurrentMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells = [];

    // 1. Previous month trailing days
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const day = daysInPrevMonth - i;
      const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
      const prevYear = viewMonth === 0 ? viewYear - 1 : viewYear;
      const key = toDateStr(prevYear, prevMonth, day);
      cells.push({
        day,
        key,
        isCurrentMonth: false,
        isToday: key === todayStr,
      });
    }

    // 2. Current month days
    for (let day = 1; day <= daysInCurrentMonth; day++) {
      const key = toDateStr(viewYear, viewMonth, day);
      cells.push({
        day,
        key,
        isCurrentMonth: true,
        isToday: key === todayStr,
      });
    }

    // 3. Next month leading days
    const totalSlots = cells.length > 35 ? 42 : 35;
    const remainingSlots = totalSlots - cells.length;
    for (let day = 1; day <= remainingSlots; day++) {
      const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;
      const nextYear = viewMonth === 11 ? viewYear + 1 : viewYear;
      const key = toDateStr(nextYear, nextMonth, day);
      cells.push({
        day,
        key,
        isCurrentMonth: false,
        isToday: key === todayStr,
      });
    }

    return cells;
  }, [viewYear, viewMonth, todayStr]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleResetToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    if (onSelectDate) onSelectDate(todayStr);
  };

  // Month stats
  const totalRemindersThisMonth = useMemo(() => {
    let count = 0;
    calendarCells.forEach((c) => {
      if (c.isCurrentMonth && eventCountsByDate[c.key]) {
        count += eventCountsByDate[c.key].reminders || eventCountsByDate[c.key].total || 0;
      }
    });
    return count;
  }, [calendarCells, eventCountsByDate]);

  return (
    <Box
      sx={{
        borderRadius: "28px",
        p: 2.2,
        backgroundColor: isDark ? "rgba(20, 20, 24, 0.75)" : "rgba(255, 255, 255, 0.75)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        border: `1px solid ${isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)"}`,
        boxShadow: isDark
          ? "inset 0 1px 1px rgba(255,255,255,0.18), inset 0 -1px 2px rgba(0,0,0,0.35)"
          : "inset 0 1px 1px rgba(255,255,255,0.8), inset 0 -1px 2px rgba(0,0,0,0.05)",
        display: "flex",
        flexDirection: "column",
        gap: 1.5,
      }}
    >
      {/* Month Navigation Header - Styled like Trips.js */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
          mb: 0.5,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="h5"
            sx={{
              fontWeight: 900,
              fontSize: "1.22rem",
              letterSpacing: "-0.2px",
              color: isDark ? "#ffffff" : "#000000",
              lineHeight: 1.2,
            }}
          >
            {MONTH_NAMES[viewMonth]} {viewYear}
          </Typography>
          <Typography
            variant="caption"
            sx={{
              display: "block",
              mt: 0.35,
              color: isDark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.5)",
              fontWeight: 650,
              fontSize: "0.68rem",
            }}
          >
            Plan your schedule at a glance
          </Typography>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 0.6, flexShrink: 0 }}>
          {!isViewingCurrentMonth && (
            <Button
              size="small"
              onClick={handleResetToday}
              sx={{
                fontSize: "0.68rem",
                fontWeight: 800,
                textTransform: "none",
                borderRadius: 2,
                px: 1.2,
                py: 0.2,
                bgcolor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
                color: isDark ? "#ffffff" : "#000000",
                "&:hover": {
                  bgcolor: isDark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.1)",
                },
              }}
            >
              Today
            </Button>
          )}

          <IconButton
            size="small"
            onClick={handlePrevMonth}
            sx={{
              width: 32,
              height: 32,
              borderRadius: 2,
              color: isDark ? "#ffffff" : "#000000",
              bgcolor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)",
              boxShadow: "inset 0 1px 1px rgba(255, 255, 255, 0.11), 0 1px 0px rgba(0,0,0,0.1)",
              "&:hover": {
                bgcolor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.09)",
                transform: "scale(1.04)",
              },
            }}
          >
            <ChevronLeftRoundedIcon sx={{ fontSize: "1.15rem" }} />
          </IconButton>

          <IconButton
            size="small"
            onClick={handleNextMonth}
            sx={{
              width: 32,
              height: 32,
              borderRadius: 2,
              color: isDark ? "#ffffff" : "#000000",
              bgcolor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)",
              boxShadow: "inset 0 1px 1px rgba(255, 255, 255, 0.11), 0 1px 0px rgba(0,0,0,0.1)",
              "&:hover": {
                bgcolor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.09)",
                transform: "scale(1.04)",
              },
            }}
          >
            <ChevronRightRoundedIcon sx={{ fontSize: "1.15rem" }} />
          </IconButton>
        </Box>
      </Box>

      {/* Weekday Row */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
          gap: 0.55,
          mb: 0.2,
          px: 0.15,
          textAlign: "center",
        }}
      >
        {WEEKDAYS.map((day) => (
          <Typography
            key={day}
            variant="caption"
            sx={{
              fontSize: "0.68rem",
              fontWeight: 900,
              color: isDark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.5)",
              letterSpacing: "0.15px",
            }}
          >
            {day}
          </Typography>
        ))}
      </Box>

      {/* Days Grid - B/W Theme: Selected Day in Solid White Box with Black Text */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
          gap: "4px",
        }}
      >
        {calendarCells.map((cell) => {
          const isSelected = selectedDate === cell.key;
          const dayStats = eventCountsByDate[cell.key];
          const reminderCount = dayStats ? (dayStats.reminders || dayStats.total || 0) : 0;
          const hasReminders = reminderCount > 0;

          return (
            <Box
              key={cell.key}
              onClick={() => onSelectDate(cell.key)}
              sx={{
                height: { xs: 36, md: 44 },
                borderRadius: 2,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                userSelect: "none",
                position: "relative",
                transition: "all 0.18s cubic-bezier(0.16,1,0.3,1)",
                bgcolor: isSelected
                  ? isDark
                    ? "#ffffff"
                    : "#000000"
                  : cell.isToday
                  ? isDark
                    ? "rgba(255,255,255,0.12)"
                    : "rgba(0,0,0,0.08)"
                  : "transparent",
                color: isSelected
                  ? isDark
                    ? "#000000"
                    : "#ffffff"
                  : !cell.isCurrentMonth
                  ? isDark
                    ? "rgba(255,255,255,0.22)"
                    : "rgba(0,0,0,0.25)"
                  : isDark
                  ? "#ffffff"
                  : "#000000",
                boxShadow: isSelected
                  ? isDark
                    ? "0 4px 14px rgba(255,255,255,0.25)"
                    : "0 4px 14px rgba(0,0,0,0.2)"
                  : "none",
                border: isSelected
                  ? "none"
                  : cell.isToday
                  ? `1px solid ${isDark ? "rgba(255,255,255,0.3)" : "rgba(0,0,0,0.25)"}`
                  : "1px solid transparent",
                "&:hover": {
                  bgcolor: isSelected
                    ? isDark
                      ? "#ffffff"
                      : "#000000"
                    : isDark
                    ? "rgba(255,255,255,0.09)"
                    : "rgba(0,0,0,0.06)",
                  transform: "scale(1.06)",
                },
              }}
            >
              <Typography
                variant="caption"
                sx={{
                  fontSize: "0.76rem",
                  fontWeight: isSelected || cell.isToday ? 950 : 700,
                  lineHeight: 1,
                }}
              >
                {cell.day}
              </Typography>

              {/* White indicator dot for reminders */}
              {!isSelected && hasReminders && (
                <Box
                  sx={{
                    position: "absolute",
                    bottom: 3.5,
                    width: reminderCount > 1 ? 5 : 4,
                    height: reminderCount > 1 ? 5 : 4,
                    borderRadius: "50%",
                    bgcolor: isDark ? "#ffffff" : "#000000",
                    boxShadow: isDark
                      ? "0 0 6px rgba(255,255,255,0.8)"
                      : "0 0 4px rgba(0,0,0,0.5)",
                  }}
                />
              )}
            </Box>
          );
        })}
      </Box>

      {/* Bottom Section: NOTHING SCHEDULED or DAY REMINDERS (Matches Trips.js) */}
      <Box
        sx={{
          mt: 1,
          pt: 1.5,
          borderTop: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)"}`,
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            mb: 1.2,
          }}
        >
          <Typography
            variant="caption"
            sx={{
              fontSize: "0.68rem",
              fontWeight: 900,
              color: isDark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.5)",
              textTransform: "uppercase",
              letterSpacing: "0.65px",
            }}
          >
            {dayReminders.length === 0 ? "Nothing scheduled" : "Scheduled on this day"}
          </Typography>

          <Typography
            variant="caption"
            sx={{
              fontSize: "0.65rem",
              color: isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)",
              fontWeight: 700,
            }}
          >
            {dayReminders.length} total
          </Typography>
        </Box>

        {dayReminders.length === 0 ? (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              py: 2.2,
              px: 1.5,
              borderRadius: "18px",
              bgcolor: isDark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.015)",
              border: `1px solid ${isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.04)"}`,
            }}
          >
            <Box
              sx={{
                width: 44,
                height: 44,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 2.5,
                boxShadow:
                  "inset 0 1px 4px rgba(255, 255, 255, 0.11), inset 0 -1px 4px rgba(255, 255, 255, 0.11), 0 1px 0px rgba(0,0,0,0.1)",
                mb: 1.2,
                bgcolor: isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.045)",
                color: isDark ? "#ffffff" : "#000000",
              }}
            >
              <CalendarMonthRoundedIcon sx={{ fontSize: 22 }} />
            </Box>

            <Typography
              sx={{
                fontSize: "0.85rem",
                fontWeight: 850,
                color: isDark ? "#ffffff" : "#000000",
                lineHeight: 1.2,
              }}
            >
              No reminders scheduled
            </Typography>

            <Typography
              sx={{
                mt: 0.5,
                maxWidth: 220,
                fontSize: "0.7rem",
                lineHeight: 1.45,
                fontWeight: 500,
                color: isDark ? "rgba(255,255,255,0.55)" : "rgba(0,0,0,0.5)",
              }}
            >
              You don't have any reminders planned for this day.
            </Typography>

            <Button
              onClick={() => onOpenCreateReminder && onOpenCreateReminder(null, selectedDate)}
              startIcon={<AddRoundedIcon sx={{ fontSize: "16px !important" }} />}
              sx={{
                mt: 1.6,
                borderRadius: 2,
                px: 2,
                py: 0.6,
                fontWeight: 800,
                fontSize: "0.75rem",
                textTransform: "none",
                bgcolor: isDark ? "#ffffff" : "#000000",
                color: isDark ? "#000000" : "#ffffff",
                boxShadow: isDark
                  ? "inset 0 1px 10px rgba(1, 1, 1, 0.64), 0 1px 4px rgba(0,0,0,0.1)"
                  : "0 1px 4px rgba(0,0,0,0.1)",
                "&:hover": {
                  bgcolor: isDark ? "rgba(255,255,255,0.85)" : "rgba(0,0,0,0.85)",
                  transform: "translateY(-1px)",
                },
                transition: "all 0.2s ease",
              }}
            >
              Create new reminder
            </Button>
          </Box>
        ) : (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              gap: 0.8,
              maxHeight: 200,
              overflowY: "auto",
              pr: 0.3,
              scrollbarWidth: "thin",
              "&::-webkit-scrollbar": { width: 4 },
              "&::-webkit-scrollbar-thumb": {
                backgroundColor: isDark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.12)",
                borderRadius: 99,
              },
            }}
          >
            {dayReminders.map((r) => (
              <Box
                key={r.id}
                onClick={() => onOpenCreateReminder && onOpenCreateReminder(r)}
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  p: 1.2,
                  borderRadius: "14px",
                  bgcolor: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
                  border: `1px solid ${isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"}`,
                  cursor: "pointer",
                  transition: "all 0.18s ease",
                  "&:hover": {
                    bgcolor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
                    transform: "translateX(2px)",
                  },
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    variant="body2"
                    noWrap
                    sx={{
                      fontWeight: 800,
                      fontSize: "0.78rem",
                      color: isDark ? "#ffffff" : "#000000",
                      textDecoration: r.completed ? "line-through" : "none",
                      opacity: r.completed ? 0.6 : 1,
                    }}
                  >
                    {r.text}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      fontSize: "0.68rem",
                      color: isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)",
                    }}
                  >
                    {r.time || "All day"} · {r.category || "General"}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </Box>
  );
});

export default MiniMonthCalendar;
