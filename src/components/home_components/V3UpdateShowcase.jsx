import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Button,
  Chip,
  Stack,
  SwipeableDrawer,
  GlobalStyles,
  alpha,
} from "@mui/material";
import { motion } from "framer-motion";
import ShopRoundedIcon from "@mui/icons-material/ShopRounded";
import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import LayersRoundedIcon from "@mui/icons-material/LayersRounded";
import ExploreRoundedIcon from "@mui/icons-material/ExploreRounded";
import ShieldRoundedIcon from "@mui/icons-material/ShieldRounded";
import TimerOutlinedIcon from "@mui/icons-material/TimerOutlined";
import VerifiedRoundedIcon from "@mui/icons-material/VerifiedRounded";
import { M3_EXPRESSIVE_PALETTE } from "../../theme/palette";
import {
  drawerBackdropSx,
  drawerPaperSx,
} from "../../theme/designSystem";

// Permanent full-screen lock timestamp: 1 Jan 2027, 08:00 PM IST (+05:30)
export const V3_PERMANENT_FULLSCREEN_TIMESTAMP = new Date(
  "2027-01-01T20:00:00+05:30"
).getTime();

export const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=com.bm.bunkmate&pcampaignid=web_share";

const DISMISS_SESSION_KEY = "bunkmates_v3_drawer_closed_pre8pm";

// 3 Main Features
const V3_FEATURES_GRID = [
  {
    title: "New v3 UI",
    sub: "Frosted glass",
    color: M3_EXPRESSIVE_PALETTE.blue.accent,
    icon: LayersRoundedIcon,
  },
  {
    title: "Travel AI",
    sub: "Groq & Gemini",
    color: M3_EXPRESSIVE_PALETTE.purple.accent,
    icon: AutoAwesomeRoundedIcon,
  },
  {
    title: "Explore & Calls",
    sub: "Maps, AQI & WebRTC",
    color: M3_EXPRESSIVE_PALETTE.emerald.accent,
    icon: ExploreRoundedIcon,
  },
];

// Subtle flat-stroke vector background artwork (no gradients)
function V3SubtleTrailArtwork({ isDark }) {
  const lineColor = isDark ? "rgba(255, 255, 255, 0.07)" : "rgba(15, 23, 42, 0.07)";
  return (
    <Box
      aria-hidden="true"
      sx={{
        position: "absolute",
        right: -14,
        bottom: 64,
        width: 190,
        height: 120,
        pointerEvents: "none",
        zIndex: 0,
      }}
    >
      <svg viewBox="0 0 220 140" width="100%" height="100%" fill="none">
        <path
          d="M12 126 C56 96, 94 128, 132 82 C164 44, 186 64, 210 24"
          stroke={lineColor}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray="5 6"
        />
        <circle cx="38" cy="112" r="4" fill="#88b7f0" fillOpacity="0.3" />
        <circle cx="92" cy="108" r="4" fill="#8cefcb" fillOpacity="0.3" />
        <circle cx="132" cy="82" r="4.5" fill="#f5d397" fillOpacity="0.3" />
        <circle cx="176" cy="54" r="4" fill="#ffd6b4" fillOpacity="0.3" />
        <circle cx="210" cy="24" r="5" fill="#c8b6ff" fillOpacity="0.36" />
      </svg>
    </Box>
  );
}

// Pure inset-box-shadow frosted surface (no gradients, no hard borders)
function getInsetContainerSx(isDark, radius = "26px") {
  return {
    borderRadius: radius,
    border: "none",
    backgroundImage: "none",
    backgroundColor: isDark ? "rgba(17, 18, 22, 0.88)" : "rgba(250, 251, 253, 0.92)",
    backdropFilter: "blur(28px) saturate(145%)",
    WebkitBackdropFilter: "blur(28px) saturate(145%)",
    boxShadow: isDark
      ? [
          "inset 0 1px 1px rgba(255, 255, 255, 0.16)",
          "inset 0 -1px 1px rgba(255, 255, 255, 0.05)",
          "inset 1px 0 1px rgba(255, 255, 255, 0.06)",
          "inset -1px 0 1px rgba(255, 255, 255, 0.04)",
          "inset 0 14px 30px rgba(255, 255, 255, 0.02)",
          "0 24px 60px rgba(0, 0, 0, 0.65)",
        ].join(", ")
      : [
          "inset 0 1px 1px rgba(255, 255, 255, 0.95)",
          "inset 0 -1px 2px rgba(15, 23, 42, 0.06)",
          "inset 0 12px 24px rgba(255, 255, 255, 0.5)",
          "0 20px 48px rgba(15, 23, 42, 0.10)",
        ].join(", "),
  };
}

function getInsetPillSx(isDark, subtle = false) {
  return {
    border: "none",
    backgroundImage: "none",
    backgroundColor: isDark
      ? subtle
        ? "rgba(255, 255, 255, 0.045)"
        : "rgba(255, 255, 255, 0.08)"
      : subtle
      ? "rgba(15, 23, 42, 0.035)"
      : "rgba(15, 23, 42, 0.065)",
    boxShadow: isDark
      ? "inset 0 1px 1px rgba(255, 255, 255, 0.13), inset 0 -1px 1px rgba(0, 0, 0, 0.35)"
      : "inset 0 1px 1px rgba(255, 255, 255, 0.9), inset 0 -1px 1px rgba(15, 23, 42, 0.07)",
  };
}

function getCountdownParts(ms) {
  if (ms <= 0) {
    return { hours: "00", minutes: "00", seconds: "00" };
  }
  const totalSec = Math.floor(ms / 1000);
  const hours = String(Math.floor(totalSec / 3600)).padStart(2, "0");
  const minutes = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
  const seconds = String(totalSec % 60).padStart(2, "0");
  return { hours, minutes, seconds };
}

function V3ShowcaseContent({
  isDark,
  isFullscreen,
  remainingMs,
  onCloseDrawer,
}) {
  const { hours, minutes, seconds } = getCountdownParts(remainingMs);
  const isLive = isFullscreen || remainingMs <= 0;

  return (
    <Box
      sx={{
        position: "relative",
        zIndex: 1,
        width: "100%",
      }}
    >
      {/* 1. Poster Image first — NOTHING above the image and NO box-shadow on the image */}
      <Box
        component="img"
        src="/assets/images/v3-update-poster.jpg"
        alt="BunkMates v3 Build 4108"
        sx={{
          width: "100%",
          height: "auto",
          display: "block",
          borderRadius: "18px",
          boxShadow: "none",
          objectFit: "cover",
          mb: 2,
        }}
      />

      {/* 2. Two-line Countdown Timer to 08:00 PM for v3 Launch -> "v3 is Live" once timer ends */}
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          gap: 0.9,
          px: 1.8,
          py: 1.35,
          mb: 2,
          borderRadius: "18px",
          ...(isLive
            ? {
                backgroundColor: isDark
                  ? alpha(M3_EXPRESSIVE_PALETTE.emerald.accent, 0.14)
                  : alpha(M3_EXPRESSIVE_PALETTE.emerald.accent, 0.22),
                boxShadow: isDark
                  ? "inset 0 1px 1px rgba(140, 239, 203, 0.28), inset 0 -1px 1px rgba(0, 0, 0, 0.35)"
                  : "inset 0 1px 1px rgba(255, 255, 255, 0.9), inset 0 -1px 1px rgba(0, 0, 0, 0.06)",
              }
            : getInsetPillSx(isDark, true)),
        }}
      >
        {/* Line 1: Title */}
        <Stack direction="row" spacing={0.85} alignItems="center" justifyContent="center">
          {isLive ? (
            <VerifiedRoundedIcon
              sx={{
                fontSize: 18,
                color: isDark ? M3_EXPRESSIVE_PALETTE.emerald.accent : "#006D37",
                flexShrink: 0,
              }}
            />
          ) : (
            <TimerOutlinedIcon
              sx={{
                fontSize: 18,
                color: isDark ? M3_EXPRESSIVE_PALETTE.amber.accent : "#765B00",
                flexShrink: 0,
              }}
            />
          )}
          <Typography
            sx={{
              fontSize: "0.78rem",
              fontWeight: 850,
              letterSpacing: "0.03em",
              textTransform: "uppercase",
              color: isLive
                ? isDark
                  ? "#d5ffe7"
                  : "#00381e"
                : isDark
                ? "#f4f4f5"
                : "#09090b",
            }}
          >
            {isLive ? "v3 is Live" : "v3 Launch Countdown · 08:00 PM"}
          </Typography>
        </Stack>

        {/* Line 2: Live Countdown Digits or Build Tag */}
        {isLive ? (
          <Chip
            label="Version 3.0.5 · Build 4108"
            size="small"
            sx={{
              height: 25,
              borderRadius: "999px",
              fontWeight: 800,
              fontSize: "0.72rem",
              backgroundColor: isDark
                ? alpha(M3_EXPRESSIVE_PALETTE.emerald.accent, 0.22)
                : "#ffffff",
              color: isDark ? M3_EXPRESSIVE_PALETTE.emerald.accent : "#006D37",
              boxShadow: "inset 0 1px 1px rgba(255,255,255,0.16)",
            }}
          />
        ) : (
          <Stack direction="row" spacing={0.75} alignItems="center" justifyContent="center">
            {[
              { val: hours, unit: "h" },
              { val: minutes, unit: "m" },
              { val: seconds, unit: "s" },
            ].map((seg, idx) => (
              <React.Fragment key={seg.unit}>
                <Box
                  sx={{
                    px: 1.25,
                    py: 0.45,
                    borderRadius: "10px",
                    minWidth: 46,
                    textAlign: "center",
                    fontVariantNumeric: "tabular-nums",
                    ...getInsetPillSx(isDark),
                  }}
                >
                  <Typography
                    sx={{
                      fontSize: "0.92rem",
                      fontWeight: 850,
                      color: isDark ? "#ffffff" : "#09090b",
                      lineHeight: 1.2,
                    }}
                  >
                    {seg.val}
                    <Box
                      component="span"
                      sx={{
                        fontSize: "0.68rem",
                        fontWeight: 700,
                        ml: 0.25,
                        color: isDark ? "rgba(255,255,255,0.55)" : "rgba(15,23,42,0.55)",
                      }}
                    >
                      {seg.unit}
                    </Box>
                  </Typography>
                </Box>
                {idx < 2 && (
                  <Typography
                    sx={{
                      fontSize: "0.85rem",
                      fontWeight: 850,
                      color: isDark ? "rgba(255,255,255,0.45)" : "rgba(15,23,42,0.45)",
                    }}
                  >
                    :
                  </Typography>
                )}
              </React.Fragment>
            ))}
          </Stack>
        )}
      </Box>

      {/* 3. Update Headline & Clear Data Safety Notice */}
      <Box sx={{ mb: 2 }}>
        <Typography
          variant="h5"
          sx={{
            fontWeight: 900,
            letterSpacing: "-0.03em",
            fontSize: { xs: "1.24rem", sm: "1.4rem" },
            lineHeight: 1.18,
            color: isDark ? "#ffffff" : "#09090b",
            mb: 0.75,
          }}
        >
          Welcome to BunkMates v3
        </Typography>

        <Typography
          sx={{
            fontSize: "0.83rem",
            lineHeight: 1.55,
            color: isDark ? "rgba(255, 255, 255, 0.72)" : "rgba(15, 23, 42, 0.72)",
            mb: 1.4,
          }}
        >
          Version 3.0.5 (Build 4108) brings a refined frosted UI, Travel AI, interactive maps, WebRTC call logs &amp; much more.
        </Typography>

        {/* Session Log-Out & Zero Data Loss Reassurance */}
        <Box
          sx={{
            display: "flex",
            alignItems: "flex-start",
            gap: 1.1,
            p: 1.3,
            borderRadius: "15px",
            backgroundColor: isDark
              ? alpha(M3_EXPRESSIVE_PALETTE.emerald.accent, 0.08)
              : alpha(M3_EXPRESSIVE_PALETTE.emerald.accent, 0.16),
            boxShadow: isDark
              ? "inset 0 1px 1px rgba(140, 239, 203, 0.2), inset 0 -1px 1px rgba(0, 0, 0, 0.3)"
              : "inset 0 1px 1px rgba(255, 255, 255, 0.9), inset 0 -1px 1px rgba(0, 0, 0, 0.05)",
          }}
        >
          <ShieldRoundedIcon
            sx={{
              fontSize: 17,
              mt: 0.15,
              flexShrink: 0,
              color: isDark ? M3_EXPRESSIVE_PALETTE.emerald.accent : "#006D37",
            }}
          />
          <Typography
            sx={{
              fontSize: "0.75rem",
              lineHeight: 1.45,
              color: isDark ? "#e4fcef" : "#00381e",
              fontWeight: 600,
            }}
          >
            After updating to v3, you will be logged out once to refresh your session —{" "}
            <strong>none of your data, trips, chats, or notes will be lost.</strong>
          </Typography>
        </Box>
      </Box>

      {/* 4. 3x3 Features Grid */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: { xs: 0.9, sm: 1.1 },
          mb: 2.2,
        }}
      >
        {V3_FEATURES_GRID.map((item) => {
          const IconComp = item.icon;
          return (
            <Box
              key={item.title}
              sx={{
                p: { xs: 1.05, sm: 1.25 },
                borderRadius: "16px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                gap: 0.65,
                ...getInsetPillSx(isDark, true),
              }}
            >
              <Box
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: "10px",
                  display: "grid",
                  placeItems: "center",
                  backgroundColor: isDark
                    ? alpha(item.color, 0.15)
                    : alpha(item.color, 0.24),
                  color: isDark ? item.color : "#09090b",
                  boxShadow: isDark
                    ? "inset 0 1px 1px rgba(255, 255, 255, 0.15)"
                    : "inset 0 1px 1px rgba(255, 255, 255, 0.85)",
                }}
              >
                <IconComp sx={{ fontSize: 17 }} />
              </Box>
              <Box sx={{ minWidth: 0, width: "100%" }}>
                <Typography
                  noWrap
                  sx={{
                    fontSize: { xs: "0.7rem", sm: "0.75rem" },
                    fontWeight: 800,
                    color: isDark ? "#ffffff" : "#09090b",
                    lineHeight: 1.2,
                  }}
                >
                  {item.title}
                </Typography>
                <Typography
                  noWrap
                  sx={{
                    fontSize: { xs: "0.61rem", sm: "0.66rem" },
                    color: isDark ? "rgba(255, 255, 255, 0.56)" : "rgba(15, 23, 42, 0.56)",
                    lineHeight: 1.25,
                    mt: 0.15,
                  }}
                >
                  {item.sub}
                </Typography>
              </Box>
            </Box>
          );
        })}
      </Box>

      {/* 5. Actions stacked in a column: Update on Google Play (+ Close only if pre-8pm) */}
      <Stack direction="column" spacing={1.1} sx={{ width: "100%" }}>
        <Button
          component={motion.a}
          href={PLAY_STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
          fullWidth
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.97 }}
          startIcon={<ShopRoundedIcon sx={{ fontSize: 19 }} />}
          sx={{
            py: 1.3,
            borderRadius: "16px",
            textTransform: "none",
            fontWeight: 850,
            fontSize: "0.92rem",
            backgroundColor: isDark ? "#ffffff" : "#09090b",
            color: isDark ? "#09090b" : "#ffffff",
            boxShadow: isDark
              ? "inset 0 1px 1px rgba(255,255,255,0.85), inset 0 -2px 4px rgba(0,0,0,0.18), 0 10px 26px rgba(0,0,0,0.42)"
              : "inset 0 1px 1px rgba(255,255,255,0.22), inset 0 -2px 4px rgba(0,0,0,0.45), 0 10px 24px rgba(15,23,42,0.18)",
            "&:hover": {
              backgroundColor: isDark ? "#e4e4e7" : "#18181b",
            },
          }}
        >
          Update on Google Play
        </Button>

        {!isFullscreen && onCloseDrawer && (
          <Button
            component={motion.button}
            type="button"
            fullWidth
            whileTap={{ scale: 0.97 }}
            onClick={onCloseDrawer}
            sx={{
              py: 1.15,
              borderRadius: "16px",
              textTransform: "none",
              fontWeight: 750,
              fontSize: "0.86rem",
              color: isDark ? "#e4e4e7" : "#18181b",
              ...getInsetPillSx(isDark),
              "&:hover": {
                backgroundColor: isDark ? "rgba(255,255,255,0.13)" : "rgba(0,0,0,0.09)",
              },
            }}
          >
            Close
          </Button>
        )}
      </Stack>
    </Box>
  );
}

export function V3UpdateReopenPill({ mode = "dark", onOpen }) {
  const isDark = mode === "dark";
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const remainingMs = Math.max(0, V3_PERMANENT_FULLSCREEN_TIMESTAMP - nowMs);
  if (remainingMs <= 0) return null;

  const { hours, minutes, seconds } = getCountdownParts(remainingMs);

  return (
    <Box
      component={motion.button}
      type="button"
      whileTap={{ scale: 0.97 }}
      onClick={onOpen}
      sx={{
        width: "100%",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 1.5,
        px: 1.8,
        py: 1.2,
        textAlign: "left",
        color: isDark ? "#ffffff" : "#09090b",
        ...getInsetContainerSx(isDark, "20px"),
      }}
    >
      <Stack direction="row" spacing={1.2} alignItems="center" sx={{ minWidth: 0 }}>
        <Box
          component="img"
          src="/assets/images/v3-update-poster.jpg"
          alt="BunkMates v3"
          sx={{
            width: 36,
            height: 36,
            borderRadius: "10px",
            objectFit: "cover",
            flexShrink: 0,
            boxShadow: "none",
          }}
        />
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap sx={{ fontSize: "0.82rem", fontWeight: 850 }}>
            BunkMates v3 · Update Available
          </Typography>
          <Typography
            noWrap
            sx={{
              fontSize: "0.71rem",
              fontVariantNumeric: "tabular-nums",
              color: isDark ? "rgba(255,255,255,0.62)" : "rgba(15,23,42,0.62)",
            }}
          >
            v3 Launch in {hours}h {minutes}m {seconds}s
          </Typography>
        </Box>
      </Stack>

      <Chip
        label="View"
        size="small"
        sx={{
          fontWeight: 800,
          fontSize: "0.72rem",
          color: isDark ? "#ffffff" : "#09090b",
          ...getInsetPillSx(isDark),
        }}
      />
    </Box>
  );
}

export default function V3UpdateShowcase({
  mode = "dark",
  drawerOpen,
  setDrawerOpen,
}) {
  const isDark = mode === "dark";
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (typeof drawerOpen === "undefined" || !setDrawerOpen) return;
    const isPastLock = Date.now() >= V3_PERMANENT_FULLSCREEN_TIMESTAMP;
    if (isPastLock) {
      setDrawerOpen(true);
      return;
    }
    try {
      const closed = sessionStorage.getItem(DISMISS_SESSION_KEY) === "true";
      if (!closed) {
        setDrawerOpen(true);
      }
    } catch {
      setDrawerOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const remainingMs = Math.max(0, V3_PERMANENT_FULLSCREEN_TIMESTAMP - nowMs);
  const isPermanentFullscreen = remainingMs <= 0;

  const handleClosePreLock = () => {
    if (isPermanentFullscreen) return;
    try {
      sessionStorage.setItem(DISMISS_SESSION_KEY, "true");
    } catch {
      // ignore
    }
    if (setDrawerOpen) setDrawerOpen(false);
  };

  // FROM 08:00 PM IST ONWARDS: Non-closable full-screen view with "v3 is Live" and ONLY the Google Play button
  if (isPermanentFullscreen) {
    return (
      <>
        <GlobalStyles styles={{ body: { overflow: "hidden !important" } }} />
        <Box
          role="dialog"
          aria-modal="true"
          aria-label="BunkMates v3 Update"
          sx={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            width: "100vw",
            height: "100dvh",
            overflowY: "auto",
            backgroundColor: isDark ? "rgba(6, 6, 8, 0.96)" : "rgba(240, 242, 245, 0.96)",
            backdropFilter: "blur(32px) saturate(140%)",
            WebkitBackdropFilter: "blur(32px) saturate(140%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            p: { xs: 2, sm: 3.5 },
          }}
        >
          <Box
            component={motion.div}
            initial={{ opacity: 0, scale: 0.97, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            sx={{
              position: "relative",
              overflow: "hidden",
              width: "100%",
              maxWidth: 480,
              p: { xs: 2, sm: 2.8 },
              my: "auto",
              ...getInsetContainerSx(isDark, "28px"),
            }}
          >
            <V3SubtleTrailArtwork isDark={isDark} />
            <V3ShowcaseContent
              isDark={isDark}
              isFullscreen={true}
              remainingMs={0}
            />
          </Box>
        </Box>
      </>
    );
  }

  // BEFORE 08:00 PM IST: Clean closable frosted Drawer with nothing above the image
  return (
    <SwipeableDrawer
      anchor="bottom"
      open={Boolean(drawerOpen)}
      onClose={handleClosePreLock}
      onOpen={() => setDrawerOpen && setDrawerOpen(true)}
      disableDiscovery
      ModalProps={{
        BackdropProps: {
          sx: drawerBackdropSx,
        },
      }}
      PaperProps={{
        sx: {
          ...drawerPaperSx(mode),
          maxWidth: { xs: "100%", sm: 480 },
          ...getInsetContainerSx(isDark, "28px"),
          p: { xs: 2, sm: 2.6 },
          maxHeight: "90vh",
          overflowY: "auto",
          position: "relative",
        },
      }}
    >
      <V3SubtleTrailArtwork isDark={isDark} />
      <V3ShowcaseContent
        isDark={isDark}
        isFullscreen={false}
        remainingMs={remainingMs}
        onCloseDrawer={handleClosePreLock}
      />
    </SwipeableDrawer>
  );
}
