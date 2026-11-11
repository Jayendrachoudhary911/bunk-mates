// src/components/auth/QrLoginPanel.jsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Box,
  Typography,
  Button,
  Stack,
  Divider,
  IconButton,
  useTheme,
} from "@mui/material";
import { motion, AnimatePresence } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import RefreshIcon from "@mui/icons-material/Refresh";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import SmartphoneIcon from "@mui/icons-material/Smartphone";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import {
  createQrLoginSession,
  subscribeToQrSession,
  cancelQrSession,
  exchangeQrLoginToken,
  listenToDeviceKillSwitch,
} from "../../services/qrAuthService";

// QR code refresh interval set to 2 minutes (2 * 60 * 1000 ms)
const QR_ROTATION_INTERVAL_MS = 2 * 60 * 1000;
// Overall session lifetime (e.g. 10 minutes or prolonged until total expiration)
const TOTAL_SESSION_TIMEOUT_MS = 10 * 60 * 1000;

const springEase = [0.16, 1, 0.3, 1];

export default function QrLoginPanel({
  onSuccess,
  onBackToConventional,
  activeTheme,
  haptic,
}) {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";

  const accentColor = activeTheme?.accent || "#88b7f0";
  const primaryBg = activeTheme?.light?.bg || "#D7E3FF";

  // Component state
  const [session, setSession] = useState(null);
  const [status, setStatus] = useState("creating"); // creating | waiting_scan | scanned | approved | completed | rejected | expired | error
  const [errorMessage, setErrorMessage] = useState("");
  const [timeLeftSec, setTimeLeftSec] = useState(Math.round(QR_ROTATION_INTERVAL_MS / 1000));
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [approvedUser, setApprovedUser] = useState(null);

  // Refs for tracking lifecycle
  const clientSecretRef = useRef(null);
  const sessionUnsubRef = useRef(null);
  const killSwitchUnsubRef = useRef(null);
  const timerIntervalRef = useRef(null);
  const totalSessionTimerRef = useRef(null);
  const isCancelledRef = useRef(false);
  const isExchangingRef = useRef(false);

  // Clean up timers and listeners
  const cleanupListeners = useCallback(() => {
    if (sessionUnsubRef.current) {
      sessionUnsubRef.current();
      sessionUnsubRef.current = null;
    }
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
  }, []);

  // Initialize or rotate QR login session seamlessly without killing the master session
  const initSession = useCallback(async (isRotation = false) => {
    try {
      if (!isRotation) {
        cleanupListeners();
        isCancelledRef.current = false;
        isExchangingRef.current = false;
        setStatus("creating");
        setErrorMessage("");
      } else {
        setIsRefreshing(true);
      }

      setTimeLeftSec(Math.round(QR_ROTATION_INTERVAL_MS / 1000));

      const newSession = await createQrLoginSession(QR_ROTATION_INTERVAL_MS);
      if (isCancelledRef.current) {
        cancelQrSession(newSession.sessionId);
        return;
      }

      setSession(newSession);
      clientSecretRef.current = newSession.clientSecret;
      setStatus("waiting_scan");
      setIsRefreshing(false);

      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);

      // Start 2-minute rotation countdown timer for the current active code
      const expiresAt = Date.now() + QR_ROTATION_INTERVAL_MS;
      timerIntervalRef.current = setInterval(() => {
        const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
        setTimeLeftSec(remaining);
        if (remaining <= 0) {
          clearInterval(timerIntervalRef.current);
          setStatus("expired");
        }
      }, 1000);

      // Only subscribe once per master session lifecycle if not already listening
      if (!isRotation) {
        sessionUnsubRef.current = subscribeToQrSession(
          newSession.sessionId,
          async (updatedData) => {
            if (isCancelledRef.current) return;

            if (updatedData.notFound) {
              setStatus("expired");
              cleanupListeners();
              return;
            }

            const newStatus = updatedData.status;

            if (newStatus === "pending" || newStatus === "waiting_scan") {
              setStatus("waiting_scan");
            } else if (newStatus === "scanned") {
              setStatus("scanned");
            } else if (newStatus === "rejected") {
              setStatus("rejected");
              cleanupListeners();
            } else if (newStatus === "expired") {
              // Automatically rotate to a new QR code after 2 mins without destroying the login session
              initSession(true);
            } else if (newStatus === "approved" && !isExchangingRef.current) {
              isExchangingRef.current = true;
              setStatus("approved");
              setApprovedUser(updatedData.user || updatedData.approvedBy || updatedData);

              try {
                const result = await exchangeQrLoginToken({
                  sessionId: newSession.sessionId,
                  clientSecret: clientSecretRef.current,
                });

                if (result && result.success) {
                  setStatus("completed");
                  cleanupListeners();
                  if (totalSessionTimerRef.current) clearTimeout(totalSessionTimerRef.current);
                  if (haptic) haptic(30);

                  if (result.approvedDevice?.id && result.uid) {
                    killSwitchUnsubRef.current = listenToDeviceKillSwitch(
                      result.uid,
                      result.approvedDevice.id,
                      () => {
                        console.warn("Session revoked remotely by phone.");
                        window.location.href = "/auth/login";
                      }
                    );
                  }

                  setTimeout(() => {
                    if (onSuccess) {
                      onSuccess(result.user);
                    }
                  }, 800);
                }
              } catch (exchangeErr) {
                console.error("Token exchange failed:", exchangeErr);
                setStatus("error");
                setErrorMessage(exchangeErr.message || "Failed to finalize authentication.");
                isExchangingRef.current = false;
              }
            }
          },
          (subErr) => {
            console.error("Real-time listener failed:", subErr);
            setStatus("error");
            setErrorMessage("Connection to login server lost.");
          }
        );
      }
    } catch (err) {
      console.error("Failed to create QR login session:", err);
      setStatus("error");
      setErrorMessage(err.message || "Could not generate QR session.");
      setIsRefreshing(false);
    }
  }, [cleanupListeners, haptic, onSuccess]);

  useEffect(() => {
    initSession(false);

    // Hard ceiling for total session expiration (e.g., 10 minutes max before complete reset)
    totalSessionTimerRef.current = setTimeout(() => {
      setStatus("expired");
      cleanupListeners();
    }, TOTAL_SESSION_TIMEOUT_MS);

    return () => {
      isCancelledRef.current = true;
      cleanupListeners();
      if (totalSessionTimerRef.current) clearTimeout(totalSessionTimerRef.current);
      if (session?.sessionId && status !== "completed") {
        cancelQrSession(session.sessionId);
      }
      clientSecretRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleRefresh = async () => {
    if (isRefreshing) return;
    if (haptic) haptic(15);
    await initSession(true);
  };

  const handleCancel = () => {
    if (haptic) haptic(15);
    isCancelledRef.current = true;
    cleanupListeners();
    if (totalSessionTimerRef.current) clearTimeout(totalSessionTimerRef.current);
    if (session?.sessionId) {
      cancelQrSession(session.sessionId);
    }
    if (onBackToConventional) {
      onBackToConventional();
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  // Calculate parameters for the rounded-square SVG progress border
  const progressRatio = Math.min(1, Math.max(0, timeLeftSec / (QR_ROTATION_INTERVAL_MS / 1000)));
  const boxDimension = 310;
  const strokeWidth = 4;
  const perimeter = (boxDimension - strokeWidth) * 4;
  const strokeDashoffset = perimeter * (1 - progressRatio);

  const timerColor = timeLeftSec < 20 ? "#f87171" : timeLeftSec < 40 ? "#facc15" : accentColor;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.3, ease: springEase }}
      style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        minHeight: "100%",
        padding: "2px 0",
      }}
    >
      {/* SVG Filter for Dotted QR Pixels */}
      <svg width="0" height="0" style={{ position: "absolute", pointerEvents: "none" }}>
        <filter id="qr-dots-filter">  
          <feColorMatrix in="blur" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -7.5" result="contrast" />
        </filter>
      </svg>

 
      {/* Minimal Card Container */}
      <Box
        sx={{
          width: "100%",
          maxWidth: 320,
          mx: "auto",
          my: 0.5,
          position: "relative",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          p: 0,
          borderRadius: "22px",
          bgcolor: 'transparent',
          border: "0px solid",
        }}
      >
        {/* Rounded-Square QR Code Frame with Rounded-Square Border Progress Indicator */}
        <Box
          sx={{
            position: "relative",
            width: boxDimension,
            height: boxDimension,
            borderRadius: "20px",
            overflow: "hidden",
            bgcolor: "#ffffff",
            p: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 6px 18px rgba(0,0,0,0.08)",
          }}
        >
          {/* SVG Rounded-Square Progress Border */}
          <svg
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
              zIndex: 5,
            }}
            viewBox={`0 0 ${boxDimension} ${boxDimension}`}
          >
            <rect
              x={strokeWidth / 2}
              y={strokeWidth / 2}
              width={boxDimension - strokeWidth}
              height={boxDimension - strokeWidth}
              rx={18}
              ry={18}
              fill="none"
              stroke={isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"}
              strokeWidth={strokeWidth}
            />
            <rect
              x={strokeWidth / 2}
              y={strokeWidth / 2}
              width={boxDimension - strokeWidth}
              height={boxDimension - strokeWidth}
              rx={18}
              ry={18}
              fill="none"
              stroke={timerColor}
              strokeWidth={strokeWidth}
              strokeDasharray={perimeter}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              style={{ transition: "stroke-dashoffset 0.4s linear, stroke 0.3s ease" }}
            />
          </svg>

          {status === "creating" ? (
            <Box
              sx={{
                width: "100%",
                height: "100%",
                borderRadius: "16px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                bgcolor: "rgba(0,0,0,0.03)",
              }}
            >
              <Box
                component="img"
                src="/logo.svg"
                alt="BunkMates"
                sx={{
                  width: 34,
                  height: 34,
                  borderRadius: "8px",
                  animation: "pulse 1.8s ease-in-out infinite",
                  "@keyframes pulse": {
                    "0%, 100%": { transform: "scale(1)", opacity: 0.8 },
                    "50%": { transform: "scale(1.06)", opacity: 1 },
                  },
                }}
              />
              <Typography variant="caption" sx={{ mt: 1, color: "#666", fontWeight: 600, fontSize: "0.7rem" }}>
                Loading...
              </Typography>
            </Box>
          ) : session?.qrPayload ? (
            <Box sx={{ filter: "url(#qr-dots-filter)", display: "flex", alignItems: "center", justifyContent: "center", width: "100%", height: "100%" }}>
              <QRCodeSVG
                value={session.qrPayload}
                size={272}
                level="H"
                includeMargin={false}
                imageSettings={{
                  src: "/logo.svg",
                  height: 28,
                  width: 28,
                  excavate: true,
                }}
              />
              
            </Box>
          ) : null}

          {/* Expired Overlay with Refresh Button on top of QR code */}
          {status === "expired" && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={{
                position: "absolute",
                inset: 0,
                backgroundColor: 'rgba(255, 255, 255, 0.75)',
                backdropFilter: "blur(6px)",
                borderRadius: "20px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                padding: "16px",
                textAlign: "center",
                zIndex: 6,
              }}
            >
              <IconButton
                onClick={handleRefresh}
                disabled={isRefreshing}
                aria-label="Refresh QR code"
                sx={{
                  width: 78,
                  height: 78,
                  bgcolor: accentColor,
                  color: "#000",
                  boxShadow: "0",
                  mb: 1,
                  transition: "transform 0.2s ease",
                  "&:hover": {
                    bgcolor: accentColor,
                    transform: "scale(1.05)",
                  },
                }}
              >
                <RefreshIcon
                  sx={{
                    fontSize: 34,
                    animation: isRefreshing ? "spin 0.8s linear infinite" : "none",
                    "@keyframes spin": {
                      "0%": { transform: "rotate(0deg)" },
                      "100%": { transform: "rotate(360deg)" },
                    },
                  }}
                />
              </IconButton>
              <Typography sx={{ fontWeight: 700, fontSize: "0.75rem", color: "#111" }}>
                Refresh QR code
              </Typography>
              <Typography variant="caption" sx={{ color: "#11111192", fontSize: "0.62rem", mt: 0.2 }}>
                Generate a new QR code
              </Typography>
            </motion.div>
          )}

          {/* Active Overlays for Scanned / Approved / Error / Completed */}
          <AnimatePresence>
            {status !== "waiting_scan" && status !== "creating" && status !== "expired" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                style={{
                  position: "absolute",
                  inset: 0,
                  backgroundColor: 'rgba(255, 255, 255, 0.75)',
                  borderRadius: "20px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "16px",
                  textAlign: "center",
                  color: "#141414",
                  zIndex: 3,
                }}
              >
                {status === "scanned" && (
                  <Stack spacing={0.8} alignItems="center">
                    <SmartphoneIcon sx={{ fontSize: 30, color: "#38f84e" }} />
                    <Typography sx={{ fontWeight: 700, fontSize: "0.8rem" }}>
                      Scanned! Confirm on phone
                    </Typography>
                  </Stack>
                )}

                {status === "approved" && (
                  <Stack spacing={0.8} alignItems="center">
                    <CheckCircleIcon sx={{ fontSize: 32, color: "#4ade80" }} />
                    <Typography sx={{ fontWeight: 700, fontSize: "0.8rem" }}>
                      Login Approved!
                    </Typography>
                  </Stack>
                )}

                {status === "completed" && (
                  <Stack spacing={0.8} alignItems="center">
                    <CheckCircleIcon sx={{ fontSize: 34, color: "#4ade80" }} />
                    <Typography sx={{ fontWeight: 700, fontSize: "0.82rem" }}>
                      Authenticated!
                    </Typography>
                  </Stack>
                )}

                {status === "rejected" && (
                  <Stack spacing={0.8} alignItems="center">
                    <CancelOutlinedIcon sx={{ fontSize: 30, color: "#f87171" }} />
                    <Typography sx={{ fontWeight: 700, fontSize: "0.8rem", color: "#f87171" }}>
                      Declined
                    </Typography>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={handleRefresh}
                      sx={{ borderRadius: "16px", color: "#fff", borderColor: "rgba(255,255,255,0.3)", textTransform: "none", fontSize: "0.68rem", py: 0.2 }}
                    >
                      Try Again
                    </Button>
                  </Stack>
                )}

                {status === "error" && (
                  <Stack spacing={0.8} alignItems="center">
                    <ErrorOutlineIcon sx={{ fontSize: 30, color: "#f87171" }} />
                    <Typography sx={{ fontWeight: 700, fontSize: "0.8rem", color: "#f87171" }}>
                      Error
                    </Typography>
                    <Button
                      size="small"
                      variant="contained"
                      onClick={handleRefresh}
                      sx={{ borderRadius: "16px", bgcolor: primaryBg, color: "#000", textTransform: "none", fontSize: "0.68rem", py: 0.2 }}
                    >
                      Retry
                    </Button>
                  </Stack>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </Box>
      </Box>

      {/* Steps to Login with QR Code */}
<Box
        sx={{
          width: '100%',
          p: 2,
          my: 1,
          borderRadius: "18px",
          bgcolor: isDark ? "rgba(255, 255, 255, 0.025)" : "rgba(0, 0, 0, 0.015)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          border: "1px solid",
          borderColor: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)",
          boxShadow: isDark
            ? "inset 0 1px 1px rgba(255, 255, 255, 0.06)"
            : "inset 0 1px 1px rgba(255, 255, 255, 0.6)",
        }}
      >
        {/* Main Instruction Subtitle */}
        <Typography
          sx={{
            fontSize: "0.76rem",
            color: isDark ? "rgba(255, 255, 255, 0.7)" : "rgba(0, 0, 0, 0.7)",
            lineHeight: 1.4,
            mb: 1.5,
            fontWeight: 500,
          }}
        >
          Scan with the <b>BunkMates</b> mobile app to sign in instantly.
        </Typography>

        <Divider 
          sx={{ 
            my: 1.2, 
            borderColor: isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.05)" 
          }} 
        />

        {/* Section Header */}
        <Typography
          sx={{
            fontSize: "0.68rem",
            fontWeight: 800,
            color: isDark ? "rgba(255, 255, 255, 0.45)" : "rgba(0, 0, 0, 0.45)",
            mb: 1,
            textTransform: "uppercase",
            letterSpacing: "0.08em",
          }}
        >
          How to login
        </Typography>

        {/* Step-by-Step List */}
        <Stack spacing={0.8}>
          {[
            "Open BunkMates app on your phone",
            "Go to Settings → Scan QR Code",
            "Point camera & confirm login",
          ].map((stepText, idx) => (
            <Stack key={idx} direction="row" spacing={1.2} alignItems="center">
              {/* Step Number Pill Badge */}
              <Box
                sx={{
                  width: 18,
                  height: 18,
                  borderRadius: "50%",
                  bgcolor: isDark ? `${accentColor}18` : `${accentColor}25`,
                  color: accentColor,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "0.62rem",
                  fontWeight: 800,
                  flexShrink: 0,
                }}
              >
                {idx + 1}
              </Box>

              {/* Step Text */}
              <Typography
                sx={{
                  fontSize: "0.72rem",
                  color: isDark ? "rgba(255, 255, 255, 0.8)" : "rgba(0, 0, 0, 0.8)",
                  lineHeight: 1.3,
                  fontWeight: 500,
                }}
              >
                {stepText}
              </Typography>
            </Stack>
          ))}
        </Stack>
      </Box>
    </motion.div>
  );
}