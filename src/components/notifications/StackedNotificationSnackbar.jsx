// src/components/notifications/StackedNotificationSnackbar.jsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Box,
  Typography,
  IconButton,
  Avatar,
  Badge,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import LuggageOutlinedIcon from "@mui/icons-material/LuggageOutlined";
import StickyNote2OutlinedIcon from "@mui/icons-material/StickyNote2Outlined";
import ChatBubbleOutlineRoundedIcon from "@mui/icons-material/ChatBubbleOutlineRounded";
import PhoneRoundedIcon from "@mui/icons-material/PhoneRounded";
import PhoneMissedRoundedIcon from "@mui/icons-material/PhoneMissedRounded";
import GroupAddOutlinedIcon from "@mui/icons-material/GroupAddOutlined";
import NotificationsNoneRoundedIcon from "@mui/icons-material/NotificationsNoneRounded";
import ChecklistRtlRoundedIcon from "@mui/icons-material/ChecklistRtlRounded";
import TimelineRoundedIcon from "@mui/icons-material/TimelineRounded";
import AlternateEmailRoundedIcon from "@mui/icons-material/AlternateEmailRounded";

import { db, auth } from "../../firebase";
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  updateDoc,
  doc,
} from "firebase/firestore";
import { useThemeToggle } from "../../contexts/ThemeToggleContext";

const MAX_STACKED = 4;
const AUTO_DISMISS_MS = 7500;

const StackedNotificationSnackbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { mode } = useThemeToggle();
  const isDark = mode === "dark";

  const [activeQueue, setActiveQueue] = useState([]);
  const [isHovered, setIsHovered] = useState(false);
  const knownNotifIdsRef = useRef(new Set());
  const initialLoadDoneRef = useRef(false);

  // Current page detection for route-aware suppression
  const currentPath = location.pathname;
  const isNotesPage = currentPath.startsWith("/notes");
  const isTripsPage = currentPath.startsWith("/trips");
  const isChatsPage =
    currentPath.startsWith("/chats") || currentPath.startsWith("/groupchat");

  // Determine if a notification should be suppressed on the current page
  const isSuppressedOnCurrentRoute = useCallback(
    (notif) => {
      const type = (notif.type || "").toLowerCase();
      const cat = (notif.category || "").toLowerCase();

      // 1. Notes page suppresses notes notifications
      if (isNotesPage) {
        if (cat === "notes" || type.startsWith("note")) {
          return true;
        }
      }

      // 2. Trips page suppresses trips notifications
      if (isTripsPage) {
        if (
          cat === "trips" ||
          type.startsWith("trip") ||
          type === "checklist" ||
          type === "timeline"
        ) {
          return true;
        }
      }

      // 3. Chats page suppresses chats notifications
      if (isChatsPage) {
        if (
          cat === "chat" ||
          cat === "group_chat" ||
          cat === "calls" ||
          cat === "mentions" ||
          type.startsWith("chat") ||
          type.startsWith("group") ||
          type === "message" ||
          type === "dm" ||
          type === "call" ||
          type === "missed_call" ||
          type === "mention"
        ) {
          return true;
        }
      }

      return false;
    },
    [isNotesPage, isTripsPage, isChatsPage]
  );

  // Real-time listener for unseen notifications
  useEffect(() => {
    let unsubscribe = null;

    const authUnsub = auth.onAuthStateChanged((user) => {
      if (!user) {
        setActiveQueue([]);
        knownNotifIdsRef.current.clear();
        if (unsubscribe) unsubscribe();
        return;
      }

      const q = query(
        collection(db, "notifications"),
        where("uid", "==", user.uid)
      );

      unsubscribe = onSnapshot(
        q,
        (snapshot) => {
          // On first snapshot load, remember all current notif IDs so we only alert for fresh arrivals
          if (!initialLoadDoneRef.current) {
            snapshot.forEach((d) => knownNotifIdsRef.current.add(d.id));
            initialLoadDoneRef.current = true;
            return;
          }

          const newlyArrived = [];
          snapshot.docChanges().forEach((change) => {
            if (change.type === "added") {
              const data = { id: change.doc.id, ...change.doc.data() };
              if (!data.seen && !knownNotifIdsRef.current.has(data.id)) {
                knownNotifIdsRef.current.add(data.id);
                newlyArrived.push(data);
              }
            }
          });

          if (newlyArrived.length > 0) {
            setActiveQueue((prev) => {
              const combined = [...newlyArrived, ...prev];
              return combined.slice(0, MAX_STACKED + 2);
            });
          }
        },
        (err) => {
          console.warn("Stacked notification listener error:", err);
        }
      );
    });

    return () => {
      authUnsub();
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // Filter out suppressed notifications from the visible queue based on current route
  const visibleNotifications = activeQueue.filter(
    (n) => !isSuppressedOnCurrentRoute(n)
  );

  // Auto-dismiss the top notification after timeout
  useEffect(() => {
    if (visibleNotifications.length === 0 || isHovered) return;

    const timer = setTimeout(() => {
      setActiveQueue((prev) => {
        if (prev.length === 0) return prev;
        const [dismissed, ...rest] = prev;
        // Mark as seen in Firestore
        if (dismissed?.id) {
          updateDoc(doc(db, "notifications", dismissed.id), { seen: true }).catch(() => {});
        }
        return rest;
      });
    }, AUTO_DISMISS_MS);

    return () => clearTimeout(timer);
  }, [visibleNotifications.length, isHovered]);

  const handleDismiss = (e, notifId) => {
    e.stopPropagation();
    setActiveQueue((prev) => prev.filter((n) => n.id !== notifId));
    if (notifId) {
      updateDoc(doc(db, "notifications", notifId), { seen: true }).catch(() => {});
    }
  };

  const handleClickNotif = (notif) => {
    if (notif.id) {
      updateDoc(doc(db, "notifications", notif.id), { seen: true }).catch(() => {});
    }
    setActiveQueue((prev) => prev.filter((n) => n.id !== notif.id));

    if (notif.link) {
      navigate(notif.link);
      return;
    }

    const type = (notif.type || "").toLowerCase();
    const cat = (notif.category || "").toLowerCase();

    if (cat === "trips" || type.startsWith("trip")) {
      navigate(notif.metadata?.tripId ? `/trips/${notif.metadata.tripId}` : "/trips");
    } else if (cat === "notes" || type.startsWith("note")) {
      navigate(notif.metadata?.noteId ? `/notes/${notif.metadata.noteId}` : "/notes");
    } else if (cat === "chat" || cat === "group_chat" || type.startsWith("chat")) {
      navigate("/chats");
    } else {
      navigate("/notifications");
    }
  };

  if (visibleNotifications.length === 0) {
    return null;
  }

  // Get matching category icon and liquid gradient
  const getCategoryStyles = (notif) => {
    const type = (notif.type || "").toLowerCase();
    const cat = (notif.category || "").toLowerCase();

    if (cat === "trips" || type.startsWith("trip")) {
      return {
        icon: <LuggageOutlinedIcon sx={{ fontSize: 20 }} />,
        accent: "#10b981",
        gradient: isDark
          ? "linear-gradient(135deg, rgba(16, 185, 129, 0.25) 0%, rgba(6, 182, 212, 0.2) 100%)"
          : "linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(6, 182, 212, 0.12) 100%)",
      };
    }

    if (cat === "notes" || type.startsWith("note")) {
      return {
        icon: <StickyNote2OutlinedIcon sx={{ fontSize: 20 }} />,
        accent: "#8b5cf6",
        gradient: isDark
          ? "linear-gradient(135deg, rgba(139, 92, 246, 0.25) 0%, rgba(168, 85, 247, 0.2) 100%)"
          : "linear-gradient(135deg, rgba(139, 92, 246, 0.15) 0%, rgba(168, 85, 247, 0.12) 100%)",
      };
    }

    if (type === "checklist") {
      return {
        icon: <ChecklistRtlRoundedIcon sx={{ fontSize: 20 }} />,
        accent: "#06b6d4",
        gradient: "linear-gradient(135deg, rgba(6, 182, 212, 0.2) 0%, rgba(59, 130, 246, 0.2) 100%)",
      };
    }

    if (type === "timeline") {
      return {
        icon: <TimelineRoundedIcon sx={{ fontSize: 20 }} />,
        accent: "#f59e0b",
        gradient: "linear-gradient(135deg, rgba(245, 158, 11, 0.2) 0%, rgba(239, 68, 68, 0.2) 100%)",
      };
    }

    if (type === "missed_call") {
      return {
        icon: <PhoneMissedRoundedIcon sx={{ fontSize: 20 }} />,
        accent: "#ef4444",
        gradient: "linear-gradient(135deg, rgba(239, 68, 68, 0.25) 0%, rgba(244, 63, 94, 0.2) 100%)",
      };
    }

    if (type === "call" || type === "video_call" || cat === "calls") {
      return {
        icon: <PhoneRoundedIcon sx={{ fontSize: 20 }} />,
        accent: "#10b981",
        gradient: "linear-gradient(135deg, rgba(16, 185, 129, 0.25) 0%, rgba(34, 197, 94, 0.2) 100%)",
      };
    }

    if (type === "mention" || cat === "mentions") {
      return {
        icon: <AlternateEmailRoundedIcon sx={{ fontSize: 20 }} />,
        accent: "#3b82f6",
        gradient: "linear-gradient(135deg, rgba(59, 130, 246, 0.25) 0%, rgba(99, 102, 241, 0.2) 100%)",
      };
    }

    if (type === "group_chat" || cat === "group_chat") {
      return {
        icon: <GroupAddOutlinedIcon sx={{ fontSize: 20 }} />,
        accent: "#06b6d4",
        gradient: "linear-gradient(135deg, rgba(6, 182, 212, 0.25) 0%, rgba(59, 130, 246, 0.2) 100%)",
      };
    }

    if (cat === "chat" || type.startsWith("chat") || type === "message") {
      return {
        icon: <ChatBubbleOutlineRoundedIcon sx={{ fontSize: 20 }} />,
        accent: "#3b82f6",
        gradient: "linear-gradient(135deg, rgba(59, 130, 246, 0.25) 0%, rgba(147, 51, 234, 0.2) 100%)",
      };
    }

    return {
      icon: <NotificationsNoneRoundedIcon sx={{ fontSize: 20 }} />,
      accent: "#f59e0b",
      gradient: "linear-gradient(135deg, rgba(245, 158, 11, 0.25) 0%, rgba(217, 119, 6, 0.2) 100%)",
    };
  };

  const displayedList = visibleNotifications.slice(0, MAX_STACKED);

  return (
    <Box
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      sx={{
        position: "fixed",
        top: { xs: 16, sm: 24 },
        right: { xs: 16, sm: 28 },
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-end",
        pointerEvents: "none",
        width: { xs: "calc(100% - 32px)", sm: 380 },
        maxWidth: 380,
      }}
    >
      <Box
        sx={{
          position: "relative",
          width: "100%",
          height: isHovered
            ? `${displayedList.length * 84}px`
            : "86px",
          transition: "height 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
          pointerEvents: "auto",
        }}
      >
        {displayedList.map((notif, idx) => {
          const { icon, accent, gradient } = getCategoryStyles(notif);
          const offsetTop = isHovered ? idx * 82 : idx * 7;
          const scale = isHovered ? 1 : 1 - idx * 0.04;
          const opacity = isHovered ? 1 : 1 - idx * 0.18;
          const zIndex = displayedList.length - idx;

          return (
            <Box
              key={notif.id}
              onClick={() => handleClickNotif(notif)}
              sx={{
                position: "absolute",
                top: `${offsetTop}px`,
                right: 0,
                width: "100%",
                borderRadius: 4,
                p: 1.6,
                boxSizing: "border-box",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 1.4,
                zIndex,
                opacity,
                transform: `scale(${scale})`,
                transformOrigin: "top center",
                transition: "all 0.3s cubic-bezier(0.16, 1, 0.3, 1)",
                // Soft liquid glass aesthetic with NO harsh borders
                background: isDark
                  ? "linear-gradient(135deg, rgba(32, 32, 32, 0.92) 0%, rgba(18, 18, 18, 0.96) 100%)"
                  : "linear-gradient(135deg, rgba(255, 255, 255, 0.94) 0%, rgba(245, 245, 247, 0.98) 100%)",
                backdropFilter: "blur(28px)",
                WebkitBackdropFilter: "blur(28px)",
                boxShadow: isDark
                  ? "0 12px 36px -4px rgba(0, 0, 0, 0.65), inset 0 1px 1px rgba(255, 255, 255, 0.12)"
                  : "0 12px 36px -4px rgba(0, 0, 0, 0.1), inset 0 1px 1px rgba(255, 255, 255, 0.95)",
                border: "none",
                "&:hover": {
                  boxShadow: isDark
                    ? "0 16px 42px -4px rgba(0, 0, 0, 0.8), inset 0 1px 1px rgba(255, 255, 255, 0.18)"
                    : "0 16px 42px -4px rgba(0, 0, 0, 0.15), inset 0 1px 1px rgba(255, 255, 255, 0.95)",
                },
              }}
            >
              {/* Category Icon / Sender Avatar */}
              <Box
                sx={{
                  width: 42,
                  height: 42,
                  borderRadius: 3.5,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: gradient,
                  color: accent,
                  flexShrink: 0,
                  position: "relative",
                  boxShadow: `0 4px 14px ${accent}25`,
                }}
              >
                {notif.senderPhoto || notif.profilePic || notif.photoURL || notif.avatar || notif.senderImage || notif.userPhoto ? (
                  <Avatar
                    src={notif.senderPhoto || notif.profilePic || notif.photoURL || notif.avatar || notif.senderImage || notif.userPhoto}
                    alt={notif.senderName || "Sender"}
                    sx={{ width: 42, height: 42, borderRadius: 3.5 }}
                  />
                ) : (
                  icon
                )}
                {/* Small indicator dot on icon */}
                <Box
                  sx={{
                    position: "absolute",
                    top: -2,
                    right: -2,
                    width: 9,
                    height: 9,
                    borderRadius: "50%",
                    bgcolor: accent,
                    boxShadow: `0 0 8px ${accent}`,
                  }}
                />
              </Box>

              {/* Title & Body */}
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 1,
                    mb: 0.2,
                  }}
                >
                  <Typography
                    variant="subtitle2"
                    fontWeight={800}
                    sx={{
                      fontSize: "0.86rem",
                      color: isDark ? "#ffffff" : "#0f172a",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {notif.title || notif.senderName || "Notification"}
                  </Typography>

                  <Typography
                    variant="caption"
                    sx={{
                      fontSize: "0.7rem",
                      fontWeight: 600,
                      color: isDark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.45)",
                      flexShrink: 0,
                    }}
                  >
                    Just now
                  </Typography>
                </Box>

                <Typography
                  variant="caption"
                  sx={{
                    fontSize: "0.78rem",
                    lineHeight: 1.35,
                    color: isDark ? "rgba(255,255,255,0.65)" : "rgba(0,0,0,0.65)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                  }}
                >
                  {notif.message || notif.content || "Tap to view details"}
                </Typography>
              </Box>

              {/* Dismiss Button */}
              <IconButton
                size="small"
                onClick={(e) => handleDismiss(e, notif.id)}
                sx={{
                  p: 0.6,
                  borderRadius: 2.5,
                  color: isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.4)",
                  "&:hover": {
                    color: isDark ? "#ffffff" : "#000000",
                    background: isDark
                      ? "rgba(255, 255, 255, 0.1)"
                      : "rgba(0, 0, 0, 0.06)",
                  },
                }}
              >
                <CloseIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Box>
          );
        })}
      </Box>

      {/* Stack Count Pill when multiple stacked and not hovered */}
      {!isHovered && visibleNotifications.length > 1 && (
        <Box
          sx={{
            mt: 1.2,
            px: 1.4,
            py: 0.4,
            borderRadius: 4,
            background: isDark
              ? "rgba(255, 255, 255, 0.08)"
              : "rgba(0, 0, 0, 0.06)",
            backdropFilter: "blur(12px)",
            color: isDark ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.7)",
            fontSize: "0.72rem",
            fontWeight: 700,
            pointerEvents: "auto",
            display: "flex",
            alignItems: "center",
            gap: 0.6,
          }}
        >
          <Badge
            color="primary"
            variant="dot"
            sx={{ "& .MuiBadge-badge": { width: 6, height: 6 } }}
          />
          +{visibleNotifications.length - 1} more notifications (hover to expand)
        </Box>
      )}
    </Box>
  );
};

export default StackedNotificationSnackbar;

