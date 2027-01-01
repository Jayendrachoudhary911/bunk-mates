import React, { useEffect, useRef, useState } from "react";
import {
  Box,
  Typography,
  Button,
  Chip,
  Stack,
  IconButton,
  Collapse,
  alpha,
} from "@mui/material";
import { motion, AnimatePresence } from "framer-motion";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import ShopRoundedIcon from "@mui/icons-material/ShopRounded";
import ArrowOutwardRoundedIcon from "@mui/icons-material/ArrowOutwardRounded";
import FlightTakeoffRoundedIcon from "@mui/icons-material/FlightTakeoffRounded";
import ExploreRoundedIcon from "@mui/icons-material/ExploreRounded";
import ForumRoundedIcon from "@mui/icons-material/ForumRounded";
import PaymentsRoundedIcon from "@mui/icons-material/PaymentsRounded";
import DashboardCustomizeRoundedIcon from "@mui/icons-material/DashboardCustomizeRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import ExpandMoreRoundedIcon from "@mui/icons-material/ExpandMoreRounded";
import VerifiedRoundedIcon from "@mui/icons-material/VerifiedRounded";
import LockClockRoundedIcon from "@mui/icons-material/LockClockRounded";
import { M3_EXPRESSIVE_PALETTE } from "../../theme/palette";

// Permanent homepage lock timestamp: 1 Jan 2027, 08:00 PM IST (+05:30)
export const V3_PERMANENT_STICK_TIMESTAMP = new Date("2027-01-01T20:00:00+05:30").getTime();

export const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.bm.bunkmate&pcampaignid=web_share";

const DISMISS_SESSION_KEY = "bunkmates_v3_update_dismissed_pre8pm";

const BRAND_COLORS = [
  M3_EXPRESSIVE_PALETTE.blue.accent,    // #88b7f0
  M3_EXPRESSIVE_PALETTE.emerald.accent, // #8cefcb
  M3_EXPRESSIVE_PALETTE.amber.accent,   // #f5d397
  M3_EXPRESSIVE_PALETTE.orange.accent,  // #ffd6b4
  M3_EXPRESSIVE_PALETTE.purple.accent,  // #c8b6ff
];

const FIVE_COLOR_GRADIENT =
  "linear-gradient(135deg, #88b7f0 0%, #8cefcb 25%, #f5d397 52%, #ffd6b4 76%, #c8b6ff 100%)";

const V3_HIGHLIGHTS = [
  {
    label: "Travel AI",
    detail: "Groq • Gemini • Places",
    color: M3_EXPRESSIVE_PALETTE.purple.accent,
    icon: AutoAwesomeRoundedIcon,
  },
  {
    label: "Trips & Calendar",
    detail: "Sticky Strip & Role Settings",
    color: M3_EXPRESSIVE_PALETTE.blue.accent,
    icon: FlightTakeoffRoundedIcon,
  },
  {
    label: "Explore & AQI",
    detail: "CPCB Grid & 2x Places",
    color: M3_EXPRESSIVE_PALETTE.emerald.accent,
    icon: ExploreRoundedIcon,
  },
  {
    label: "Chats & Calls",
    detail: "E2EE Media & WebRTC Logs",
    color: M3_EXPRESSIVE_PALETTE.amber.accent,
    icon: ForumRoundedIcon,
  },
  {
    label: "Quick Tiles",
    detail: "Drag & Drop Controls",
    color: M3_EXPRESSIVE_PALETTE.orange.accent,
    icon: DashboardCustomizeRoundedIcon,
  },
];

function formatRemainingCountdown(ms) {
  if (ms <= 0) return "00h 00m 00s";
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n) => String(n).padStart(2, "0");
  if (days > 0) return `${days}d ${pad(hrs)}h ${pad(mins)}m`;
  return `${pad(hrs)}h ${pad(mins)}m ${pad(secs)}s`;
}

// Custom multi-color v3 vector illustration (peaks + scenic dotted path + 5 brand waypoints + sparkles)
function V3BrandTrailIllustration({ isDark }) {
  return (
    <Box
      aria-hidden="true"
      sx={{
        position: "absolute",
        right: -10,
        bottom: -8,
        width: { xs: 195, sm: 250 },
        height: { xs: 135, sm: 170 },
        opacity: isDark ? 0.25 : 0.3,
        pointerEvents: "none",
        zIndex: 0,
      }}
    >
      <svg viewBox="0 0 260 180" width="100%" height="100%" fill="none">
        <defs>
          <linearGradient id="bmV3TrailGrad" x1="0" y1="0" x2="260" y2="160" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#88b7f0" />
            <stop offset="28%" stopColor="#8cefcb" />
            <stop offset="56%" stopColor="#f5d397" />
            <stop offset="80%" stopColor="#ffd6b4" />
            <stop offset="100%" stopColor="#c8b6ff" />
          </linearGradient>
        </defs>
        <path
          d="M15 168 L74 88 L112 130 L166 56 L246 168 Z"
          fill="url(#bmV3TrailGrad)"
          fillOpacity="0.18"
        />
        <path
          d="M18 148 C72 110, 108 152, 152 104 C188 64, 212 88, 240 42"
          stroke="url(#bmV3TrailGrad)"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeDasharray="6 7"
        />
        <circle cx="42" cy="134" r="5" fill="#88b7f0" />
        <circle cx="104" cy="128" r="5.5" fill="#8cefcb" />
        <circle cx="152" cy="104" r="6" fill="#f5d397" />
        <circle cx="198" cy="76" r="5.5" fill="#ffd6b4" />
        <circle cx="240" cy="42" r="7" fill="#c8b6ff" />
        <path d="M210 20 L213 28 L221 31 L213 34 L210 42 L207 34 L199 31 L207 28 Z" fill="#8cefcb" />
        <path d="M126 38 L128 43 L133 45 L128 47 L126 52 L124 47 L119 45 L124 43 Z" fill="#ffd6b4" />
      </svg>
    </Box>
  );
}

export default function V3UpdateShowcase({ mode = "dark" }) {
  const isDark = mode === "dark";
  const cardRef = useRef(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [scrolledPastCard, setScrolledPastCard] = useState(false);
  const [dismissedPreLock, setDismissedPreLock] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_SESSION_KEY) === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const remainingMs = Math.max(0, V3_PERMANENT_STICK_TIMESTAMP - nowMs);
  const isPermanentStick = nowMs >= V3_PERMANENT_STICK_TIMESTAMP;

  // After 1 Jan 2027 08:00 PM IST, keep a compact sticky bar visible when scrolling past the hero card.
  useEffect(() => {
    if (!isPermanentStick || !cardRef.current) {
      setScrolledPastCard(false);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setScrolledPastCard(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      { threshold: 0.08 }
    );
    observer.observe(cardRef.current);
    return () => observer.disconnect();
  }, [isPermanentStick]);

  // Pre-8:00 PM on 1 Jan 2027 users can temporarily hide it; once 8:00 PM arrives it forces visible permanently.
  if (!isPermanentStick && dismissedPreLock) {
    return null;
  }

  const handleDismissPreLock = () => {
    if (isPermanentStick) return;
    try {
      sessionStorage.setItem(DISMISS_SESSION_KEY, "true");
    } catch {
      // ignore storage failure
    }
    setDismissedPreLock(true);
  };

  return (
    <>
      {/* Full Homepage v3 Update Poster Showcase */}
      <Box
        ref={cardRef}
        component={motion.div}
        initial={{ opacity: 0, y: 12, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        sx={{
          position: "relative",
          zIndex: 5,
          overflow: "hidden",
          borderRadius: "26px",
          border: "none",
          backgroundColor: isDark ? "rgba(13, 14, 18, 0.84)" : "rgba(255, 255, 255, 0.88)",
          backdropFilter: "blur(24px)",
          WebkitBackdropFilter: "blur(24px)",
          boxShadow: isDark
            ? [
                "inset 0 0 28px rgba(136, 183, 240, 0.22)",
                "inset 16px -14px 34px rgba(200, 182, 255, 0.20)",
                "inset -16px -12px 32px rgba(140, 239, 203, 0.18)",
                "inset 0 12px 24px rgba(255, 214, 180, 0.10)",
                "inset 1px 1px 0px rgba(255, 255, 255, 0.22)",
                "0 18px 42px rgba(0, 0, 0, 0.56)",
              ].join(", ")
            : [
                "inset 0 0 24px rgba(136, 183, 240, 0.22)",
                "inset 14px -12px 28px rgba(200, 182, 255, 0.18)",
                "inset -14px -10px 26px rgba(140, 239, 203, 0.18)",
                "inset 1px 1px 0px rgba(255, 255, 255, 0.95)",
                "0 14px 34px rgba(15, 23, 42, 0.08)",
              ].join(", "),
        }}
      >
        <Box sx={{ height: "3px", width: "100%", background: FIVE_COLOR_GRADIENT }} />
        <V3BrandTrailIllustration isDark={isDark} />

        <Box sx={{ position: "relative", zIndex: 1, p: { xs: 2, sm: 2.5 } }}>
          {/* Header Row */}
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={1}
            sx={{ mb: 1.8, flexWrap: "wrap", gap: 1 }}
          >
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              <Box
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 0.7,
                  px: 1.3,
                  py: 0.45,
                  borderRadius: "999px",
                  background: FIVE_COLOR_GRADIENT,
                  color: "#09090b",
                  boxShadow: "0 6px 16px rgba(140, 239, 203, 0.28)",
                }}
              >
                <AutoAwesomeRoundedIcon sx={{ fontSize: 15 }} />
                <Typography sx={{ fontSize: "0.72rem", fontWeight: 900, letterSpacing: "0.04em" }}>
                  NEW UPDATE AVAILABLE · v3
                </Typography>
              </Box>

              <Chip
                icon={
                  isPermanentStick ? (
                    <VerifiedRoundedIcon sx={{ fontSize: "15px !important", color: "#8cefcb !important" }} />
                  ) : (
                    <LockClockRoundedIcon sx={{ fontSize: "14px !important", color: "#f5d397 !important" }} />
                  )
                }
                label={
                  isPermanentStick
                    ? "Sticked Permanently · Live Now"
                    : `Sticks at 8:00 PM IST · ${formatRemainingCountdown(remainingMs)}`
                }
                size="small"
                sx={{
                  height: 26,
                  borderRadius: "999px",
                  fontSize: "0.7rem",
                  fontWeight: 750,
                  backgroundColor: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(15, 23, 42, 0.06)",
                  color: isDark ? "#f8fafc" : "#0f172a",
                  boxShadow: "inset 1px 1px 0px rgba(255,255,255,0.12)",
                }}
              />
            </Stack>

            <Stack direction="row" spacing={0.7} alignItems="center">
              <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mr: 0.5 }}>
                {BRAND_COLORS.map((hex) => (
                  <Box
                    key={hex}
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      backgroundColor: hex,
                      boxShadow: `0 0 8px ${alpha(hex, 0.65)}`,
                    }}
                  />
                ))}
              </Stack>

              {!isPermanentStick && (
                <IconButton
                  size="small"
                  aria-label="Hide temporarily before 8 PM launch"
                  onClick={handleDismissPreLock}
                  sx={{
                    width: 28,
                    height: 28,
                    color: isDark ? "#a1a1aa" : "#64748b",
                    backgroundColor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)",
                  }}
                >
                  <CloseRoundedIcon sx={{ fontSize: 16 }} />
                </IconButton>
              )}
            </Stack>
          </Stack>

          {/* Main Grid: Poster Image + Exciting Update Copy & Play Store Download */}
          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", sm: "row" },
              gap: { xs: 2, sm: 2.6 },
              alignItems: { xs: "stretch", sm: "center" },
            }}
          >
            <Box
              component={motion.a}
              href={PLAY_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              sx={{
                display: "block",
                flexShrink: 0,
                width: { xs: "100%", sm: 245, md: 280 },
                borderRadius: "18px",
                overflow: "hidden",
                position: "relative",
                boxShadow: "0 14px 32px rgba(0, 0, 0, 0.52), inset 0 1px 1px rgba(255,255,255,0.22)",
                cursor: "pointer",
                textDecoration: "none",
              }}
            >
              <Box
                component="img"
                src="/assets/images/v3-update-poster.jpg"
                alt="BunkMates v3 Build 4108 Update Poster"
                sx={{
                  width: "100%",
                  height: "auto",
                  display: "block",
                  objectFit: "cover",
                }}
              />
            </Box>

            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography
                variant="h5"
                sx={{
                  fontWeight: 900,
                  letterSpacing: "-0.03em",
                  fontSize: { xs: "1.22rem", sm: "1.42rem" },
                  lineHeight: 1.2,
                  color: isDark ? "#ffffff" : "#09090b",
                  mb: 0.8,
                }}
              >
                BunkMates v3 (Build 4108) is Ready!
              </Typography>

              <Typography
                sx={{
                  fontSize: { xs: "0.84rem", sm: "0.89rem" },
                  lineHeight: 1.55,
                  color: isDark ? "#cbd5e1" : "#475569",
                  mb: 1.5,
                }}
              >
                Upgrade now for our frosted obsidian redesign, Groq + Gemini Travel AI, WebRTC call logs, nearest CPCB AQI grids, 2x Explore Places &amp; instant dual-account switching.
              </Typography>

              {/* 5-Brand Color Highlight Icons */}
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.85, mb: 1.9 }}>
                {V3_HIGHLIGHTS.map((item) => {
                  const IconComp = item.icon;
                  return (
                    <Box
                      key={item.label}
                      sx={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 0.7,
                        px: 1.15,
                        py: 0.52,
                        borderRadius: "12px",
                        backgroundColor: isDark ? alpha(item.color, 0.13) : alpha(item.color, 0.22),
                        boxShadow: "inset 1px 1px 0px rgba(255,255,255,0.14)",
                      }}
                    >
                      <IconComp sx={{ fontSize: 15, color: isDark ? item.color : "#0f172a" }} />
                      <Typography sx={{ fontSize: "0.73rem", fontWeight: 750, color: isDark ? "#f8fafc" : "#0f172a" }}>
                        {item.label}
                      </Typography>
                    </Box>
                  );
                })}
              </Box>

              {/* Google Play Store Download CTA */}
              <Stack direction="row" spacing={1.2} flexWrap="wrap" useFlexGap alignItems="center">
                <Button
                  component={motion.a}
                  href={PLAY_STORE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  startIcon={<ShopRoundedIcon sx={{ fontSize: 18 }} />}
                  endIcon={<ArrowOutwardRoundedIcon sx={{ fontSize: 16 }} />}
                  sx={{
                    px: 2.3,
                    py: 1,
                    borderRadius: "999px",
                    textTransform: "none",
                    fontWeight: 850,
                    fontSize: "0.86rem",
                    background: FIVE_COLOR_GRADIENT,
                    color: "#09090b",
                    boxShadow: "0 10px 24px rgba(136, 183, 240, 0.28), inset 0 1px 1px rgba(255,255,255,0.45)",
                    "&:hover": { opacity: 0.94 },
                  }}
                >
                  Update on Google Play
                </Button>

                <Button
                  type="button"
                  onClick={() => setDetailsOpen((prev) => !prev)}
                  endIcon={
                    <ExpandMoreRoundedIcon
                      sx={{
                        transform: detailsOpen ? "rotate(180deg)" : "rotate(0deg)",
                        transition: "transform 0.2s ease",
                      }}
                    />
                  }
                  sx={{
                    px: 1.8,
                    py: 0.95,
                    borderRadius: "999px",
                    textTransform: "none",
                    fontWeight: 750,
                    fontSize: "0.82rem",
                    color: isDark ? "#e2e8f0" : "#1e293b",
                    backgroundColor: isDark ? "rgba(255,255,255,0.07)" : "rgba(15,23,42,0.06)",
                    boxShadow: "inset 1px 1px 0px rgba(255,255,255,0.12)",
                  }}
                >
                  {detailsOpen ? "Hide Highlights" : "What's in v3"}
                </Button>
              </Stack>

              <Collapse in={detailsOpen}>
                <Box
                  sx={{
                    mt: 1.5,
                    p: 1.5,
                    borderRadius: "16px",
                    backgroundColor: isDark ? "rgba(255,255,255,0.04)" : "rgba(15,23,42,0.04)",
                    boxShadow: "inset 1px 1px 0px rgba(255,255,255,0.1)",
                  }}
                >
                  <Stack spacing={0.7}>
                    {V3_HIGHLIGHTS.map((item) => {
                      const IconComp = item.icon;
                      return (
                        <Stack key={item.label} direction="row" spacing={1} alignItems="center">
                          <IconComp sx={{ fontSize: 15, color: item.color }} />
                          <Typography sx={{ fontSize: "0.76rem", color: isDark ? "#e2e8f0" : "#1e293b" }}>
                            <strong>{item.label}:</strong> {item.detail}
                          </Typography>
                        </Stack>
                      );
                    })}
                    <Stack direction="row" spacing={1} alignItems="center">
                      <PaymentsRoundedIcon sx={{ fontSize: 15, color: M3_EXPRESSIVE_PALETTE.orange.accent }} />
                      <Typography sx={{ fontSize: "0.76rem", color: isDark ? "#e2e8f0" : "#1e293b" }}>
                        <strong>Version 3.0.5 · Build 4108:</strong> Available via Google Play Store (<code>com.bm.bunkmate</code>).
                      </Typography>
                    </Stack>
                  </Stack>
                </Box>
              </Collapse>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Permanent Sticky Floating Bar when scrolled down after 1 Jan 2027 08:00 PM IST */}
      <AnimatePresence>
        {isPermanentStick && scrolledPastCard && (
          <Box
            sx={{
              position: "fixed",
              top: { xs: 10, md: 16 },
              left: 0,
              right: 0,
              zIndex: 1200,
              display: "flex",
              justifyContent: "center",
              px: 1.5,
              pointerEvents: "none",
            }}
          >
            <Box
              component={motion.div}
              initial={{ opacity: 0, y: -24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -24 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              sx={{
                pointerEvents: "auto",
                width: { xs: "100%", sm: "auto" },
                maxWidth: 640,
                px: 1.5,
                py: 0.9,
                borderRadius: "999px",
                backgroundColor: isDark ? "rgba(13, 14, 18, 0.88)" : "rgba(255, 255, 255, 0.92)",
                backdropFilter: "blur(22px)",
                WebkitBackdropFilter: "blur(22px)",
                boxShadow:
                  "inset 0 0 18px rgba(136, 183, 240, 0.22), inset 10px -8px 20px rgba(200, 182, 255, 0.20), 0 14px 36px rgba(0, 0, 0, 0.48)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 1.5,
              }}
            >
              <Stack direction="row" spacing={1.1} alignItems="center" sx={{ minWidth: 0 }}>
                <Box
                  component="img"
                  src="/assets/images/v3-update-poster.jpg"
                  alt="v3"
                  sx={{
                    width: 34,
                    height: 34,
                    borderRadius: "10px",
                    objectFit: "cover",
                    flexShrink: 0,
                  }}
                />
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    noWrap
                    sx={{
                      fontSize: "0.78rem",
                      fontWeight: 850,
                      color: isDark ? "#ffffff" : "#09090b",
                    }}
                  >
                    BunkMates v3 · Update Available
                  </Typography>
                  <Typography
                    noWrap
                    sx={{
                      fontSize: "0.68rem",
                      color: isDark ? "#94a3b8" : "#475569",
                    }}
                  >
                    Build 4108 · New AI, Maps &amp; Calls
                  </Typography>
                </Box>
              </Stack>

              <Button
                component="a"
                href={PLAY_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                size="small"
                startIcon={<ShopRoundedIcon sx={{ fontSize: 15 }} />}
                sx={{
                  flexShrink: 0,
                  px: 1.6,
                  py: 0.55,
                  borderRadius: "999px",
                  textTransform: "none",
                  fontWeight: 850,
                  fontSize: "0.75rem",
                  background: FIVE_COLOR_GRADIENT,
                  color: "#09090b",
                  whiteSpace: "nowrap",
                }}
              >
                Get v3
              </Button>
            </Box>
          </Box>
        )}
      </AnimatePresence>
    </>
  );
}
