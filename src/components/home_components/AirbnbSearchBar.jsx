// src/components/home_components/AirbnbSearchBar.jsx
import React, { useState } from "react";
import {
  Box,
  Typography,
  InputBase,
  IconButton,
  Popover,
  Button,
  Stack,
  useTheme,
  alpha,
} from "@mui/material";
import {
  Search as SearchIcon,
  LocationOn as LocationIcon,
  CalendarToday as CalendarIcon,
  People as PeopleIcon,
  Add as AddIcon,
  Remove as RemoveIcon,
  Close as CloseIcon,
} from "@mui/icons-material";

export default function AirbnbSearchBar({ mode, navigate }) {
  const theme = useTheme();
  const isDark = (mode || theme.palette.mode) === "dark";

  // State
  const [destination, setDestination] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [guests, setGuests] = useState(2);

  // Popover state for Guests
  const [guestsAnchorEl, setGuestsAnchorEl] = useState(null);
  const guestsOpen = Boolean(guestsAnchorEl);

  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return null;
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return null;
      return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    } catch {
      return null;
    }
  };

  const handleSearch = () => {
    const parts = [];
    const dest = destination.trim();

    if (dest) {
      parts.push(`Trip to ${dest}`);
    } else {
      parts.push("Trip");
    }

    if (fromDate && toDate) {
      parts.push(`from ${fromDate} to ${toDate}`);
    } else if (fromDate) {
      parts.push(`starting ${fromDate}`);
    }

    if (guests > 1) {
      parts.push(`for ${guests} persons`);
    } else if (guests === 1) {
      parts.push(`for 1 person`);
    }

    const prompt = parts.join(" ");
    if (navigate) {
      navigate(`/search?q=${encodeURIComponent(prompt)}`);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSearch();
    }
  };

  return (
    <Box
      sx={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        gap: 1,
      }}
    >
      {/* ─── MAIN AIRBNB SEARCH BAR PILL ─── */}
      <Box
        sx={{
          width: "100%",
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          alignItems: "center",
          borderRadius: { xs: 4, sm: "999px" },
          p: { xs: 1.2, sm: 0.8 },
          pl: { sm: 2 },
          bgcolor: isDark ? "rgba(22, 22, 26, 0.75)" : "rgba(255, 255, 255, 0.92)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          border: `0px solid ${
            isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.08)"
          }`,
          boxShadow: 'none',
          transition: "box-shadow 0.25s ease, border-color 0.25s ease",
          "&:hover": {
            borderColor: isDark ? "rgba(0, 210, 255, 0.4)" : "rgba(0, 122, 255, 0.35)",
            boxShadow: 'none',
          },
        }}
      >
        {/* SECTION 1: WHERE / DESTINATION */}
        <Box
          sx={{
            flex: { xs: "none", sm: 1.4 },
            width: { xs: "100%", sm: "auto" },
            px: { xs: 1, sm: 1.5 },
            py: { xs: 0.8, sm: 0.5 },
            display: "flex",
            alignItems: "center",
            gap: 1.2,
            minWidth: 0,
          }}
        >
          <LocationIcon
            sx={{
              fontSize: 20,
              color: isDark ? "#00d2ff" : "#007aff",
              flexShrink: 0,
            }}
          />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              variant="caption"
              sx={{
                fontWeight: 800,
                fontSize: "0.68rem",
                letterSpacing: 0.6,
                textTransform: "uppercase",
                color: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.55)",
                display: "block",
                lineHeight: 1.1,
              }}
            >
              Where
            </Typography>
            <InputBase
              placeholder="Search destination, city, place..."
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              onKeyDown={handleKeyDown}
              sx={{
                width: "100%",
                fontSize: "0.88rem",
                fontWeight: 600,
                color: isDark ? "#ffffff" : "#111111",
                "& input": {
                  p: 0,
                  "&::placeholder": {
                    opacity: 0.5,
                    fontSize: "0.85rem",
                  },
                },
              }}
            />
          </Box>
          {destination && (
            <IconButton
              size="small"
              onClick={() => setDestination("")}
              sx={{ p: 0.3, opacity: 0.6, "&:hover": { opacity: 1 } }}
            >
              <CloseIcon sx={{ fontSize: 16 }} />
            </IconButton>
          )}
        </Box>

        {/* VERTICAL DIVIDER */}
        <Box
          sx={{
            display: { xs: "none", sm: "block" },
            width: "1px",
            height: 32,
            bgcolor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
          }}
        />

        {/* SECTION 2: FROM (START DATE) */}
        <Box
          sx={{
            flex: { xs: "none", sm: 1 },
            width: { xs: "100%", sm: "auto" },
            px: { xs: 1, sm: 1.5 },
            py: { xs: 0.8, sm: 0.5 },
            display: "flex",
            alignItems: "center",
            gap: 1,
            position: "relative",
          }}
        >
          <CalendarIcon
            sx={{
              fontSize: 18,
              color: isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.45)",
              flexShrink: 0,
            }}
          />
          <Box sx={{ flex: 1, minWidth: 0, position: "relative" }}>
            <Typography
              variant="caption"
              sx={{
                fontWeight: 800,
                fontSize: "0.68rem",
                letterSpacing: 0.6,
                textTransform: "uppercase",
                color: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.55)",
                display: "block",
                lineHeight: 1.1,
              }}
            >
              From
            </Typography>
            <Typography
              variant="body2"
              sx={{
                fontWeight: 600,
                fontSize: "0.85rem",
                color: fromDate
                  ? isDark
                    ? "#fff"
                    : "#000"
                  : isDark
                  ? "rgba(255,255,255,0.45)"
                  : "rgba(0,0,0,0.4)",
              }}
            >
              {formatDateDisplay(fromDate) || "Add date"}
            </Typography>
            {/* Native date picker invisible overlay */}
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              style={{
                position: "absolute",
                inset: 0,
                opacity: 0,
                cursor: "pointer",
                width: "100%",
                height: "100%",
              }}
            />
          </Box>
          {fromDate && (
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                setFromDate("");
              }}
              sx={{ p: 0.3, opacity: 0.6, "&:hover": { opacity: 1 }, zIndex: 2 }}
            >
              <CloseIcon sx={{ fontSize: 14 }} />
            </IconButton>
          )}
        </Box>

        {/* VERTICAL DIVIDER */}
        <Box
          sx={{
            display: { xs: "none", sm: "block" },
            width: "1px",
            height: 32,
            bgcolor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
          }}
        />

        {/* SECTION 3: TO (END DATE) */}
        <Box
          sx={{
            flex: { xs: "none", sm: 1 },
            width: { xs: "100%", sm: "auto" },
            px: { xs: 1, sm: 1.5 },
            py: { xs: 0.8, sm: 0.5 },
            display: "flex",
            alignItems: "center",
            gap: 1,
            position: "relative",
          }}
        >
          <CalendarIcon
            sx={{
              fontSize: 18,
              color: isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.45)",
              flexShrink: 0,
            }}
          />
          <Box sx={{ flex: 1, minWidth: 0, position: "relative" }}>
            <Typography
              variant="caption"
              sx={{
                fontWeight: 800,
                fontSize: "0.68rem",
                letterSpacing: 0.6,
                textTransform: "uppercase",
                color: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.55)",
                display: "block",
                lineHeight: 1.1,
              }}
            >
              To
            </Typography>
            <Typography
              variant="body2"
              sx={{
                fontWeight: 600,
                fontSize: "0.85rem",
                color: toDate
                  ? isDark
                    ? "#fff"
                    : "#000"
                  : isDark
                  ? "rgba(255,255,255,0.45)"
                  : "rgba(0,0,0,0.4)",
              }}
            >
              {formatDateDisplay(toDate) || "Add date"}
            </Typography>
            <input
              type="date"
              min={fromDate || undefined}
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              style={{
                position: "absolute",
                inset: 0,
                opacity: 0,
                cursor: "pointer",
                width: "100%",
                height: "100%",
              }}
            />
          </Box>
          {toDate && (
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                setToDate("");
              }}
              sx={{ p: 0.3, opacity: 0.6, "&:hover": { opacity: 1 }, zIndex: 2 }}
            >
              <CloseIcon sx={{ fontSize: 14 }} />
            </IconButton>
          )}
        </Box>

        {/* VERTICAL DIVIDER */}
        <Box
          sx={{
            display: { xs: "none", sm: "block" },
            width: "1px",
            height: 32,
            bgcolor: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
          }}
        />

        {/* SECTION 4: WHO / PERSONS */}
        <Box
          onClick={(e) => setGuestsAnchorEl(e.currentTarget)}
          sx={{
            flex: { xs: "none", sm: 1 },
            width: { xs: "100%", sm: "auto" },
            px: { xs: 1, sm: 1.5 },
            py: { xs: 0.8, sm: 0.5 },
            display: "flex",
            alignItems: "center",
            gap: 1,
            cursor: "pointer",
            borderRadius: 3,
            transition: "background 0.2s ease",
            "&:hover": {
              bgcolor: isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)",
            },
          }}
        >
          <PeopleIcon
            sx={{
              fontSize: 20,
              color: isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.45)",
              flexShrink: 0,
            }}
          />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography
              variant="caption"
              sx={{
                fontWeight: 800,
                fontSize: "0.68rem",
                letterSpacing: 0.6,
                textTransform: "uppercase",
                color: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.55)",
                display: "block",
                lineHeight: 1.1,
              }}
            >
              Who
            </Typography>
            <Typography
              variant="body2"
              sx={{
                fontWeight: 600,
                fontSize: "0.85rem",
                color: isDark ? "#fff" : "#000",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {guests} {guests === 1 ? "person" : "persons"}
            </Typography>
          </Box>
        </Box>

        {/* GUESTS POPOVER STEPPER */}
        <Popover
          open={guestsOpen}
          anchorEl={guestsAnchorEl}
          onClose={() => setGuestsAnchorEl(null)}
          anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
          transformOrigin={{ vertical: "top", horizontal: "center" }}
          PaperProps={{
            sx: {
              p: 2.5,
              width: 260,
              borderRadius: "20px",
              backdropFilter: "blur(20px)",
              bgcolor: isDark ? "rgba(24, 24, 28, 0.95)" : "rgba(255, 255, 255, 0.95)",
              border: `1px solid ${
                isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.08)"
              }`,
              boxShadow: isDark
                ? "0 20px 48px rgba(0,0,0,0.6)"
                : "0 20px 48px rgba(0,0,0,0.15)",
            },
          }}
        >
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 1.5,
            }}
          >
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                Travelers
              </Typography>
              <Typography variant="caption" sx={{ color: "text.secondary" }}>
                Number of persons going
              </Typography>
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <IconButton
                size="small"
                disabled={guests <= 1}
                onClick={() => setGuests((g) => Math.max(1, g - 1))}
                sx={{
                  border: `1px solid ${
                    isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.15)"
                  }`,
                }}
              >
                <RemoveIcon fontSize="small" />
              </IconButton>
              <Typography variant="body1" sx={{ fontWeight: 800, minWidth: 20, textAlign: "center" }}>
                {guests}
              </Typography>
              <IconButton
                size="small"
                disabled={guests >= 30}
                onClick={() => setGuests((g) => Math.min(30, g + 1))}
                sx={{
                  border: `1px solid ${
                    isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.15)"
                  }`,
                }}
              >
                <AddIcon fontSize="small" />
              </IconButton>
            </Box>
          </Box>
          <Button
            fullWidth
            size="small"
            variant="contained"
            onClick={() => setGuestsAnchorEl(null)}
            sx={{
              mt: 1,
              borderRadius: "12px",
              textTransform: "none",
              fontWeight: 700,
              bgcolor: isDark ? "#00d2ff" : "#007aff",
              color: "#fff",
              "&:hover": {
                bgcolor: isDark ? "#00b4db" : "#0062cc",
              },
            }}
          >
            Done
          </Button>
        </Popover>

        {/* SEARCH SUBMIT BUTTON */}
        <Button
          variant="contained"
          onClick={handleSearch}
          sx={{
            minWidth: { xs: "100%", sm: "auto" },
            height: { xs: 44, sm: 48 },
            px: { xs: 2, sm: 2.8 },
            borderRadius: { xs: 3, sm: "999px" },
            textTransform: "none",
            fontWeight: 800,
            fontSize: "0.92rem",
            background: isDark
              ? "linear-gradient(135deg, #00d2ff 0%, #007aff 100%)"
              : "linear-gradient(135deg, #ff385c 0%, #e61e4d 100%)",
            color: "#ffffff",
            boxShadow: isDark
              ? "0 4px 16px rgba(0, 210, 255, 0.4)"
              : "0 4px 16px rgba(230, 30, 77, 0.35)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 1,
            flexShrink: 0,
            transition: "all 0.2s ease",
            "&:hover": {
              transform: "scale(1.03)",
              boxShadow: isDark
                ? "0 6px 20px rgba(0, 210, 255, 0.55)"
                : "0 6px 20px rgba(230, 30, 77, 0.5)",
            },
            "&:active": {
              transform: "scale(0.98)",
            },
          }}
        >
          <SearchIcon sx={{ fontSize: 20 }} />
          <Typography variant="body2" sx={{ fontWeight: 800 }}>
            Search
          </Typography>
        </Button>
      </Box>
    </Box>
  );
}

