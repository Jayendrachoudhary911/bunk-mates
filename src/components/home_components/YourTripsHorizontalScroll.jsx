// src/components/home_components/YourTripsHorizontalScroll.jsx
import React from "react";
import {
  Box,
  Typography,
  Card,
  Avatar,
  AvatarGroup,
  Button,
  useTheme,
  alpha,
} from "@mui/material";
import {
  LocationOn as LocationIcon,
  CalendarToday as CalendarIcon,
  FlightTakeoff as FlightIcon,
  Add as AddIcon,
} from "@mui/icons-material";
import { isValidImageUrl } from "../../utils/uiHelpers";

export default function YourTripsHorizontalScroll({
  myTrips = [],
  tripGroupsMap = {},
  tripMembersMap = {},
  mode,
  navigate,
}) {
  const theme = useTheme();
  const isDark = (mode || theme.palette.mode) === "dark";

  return (
    <Box sx={{ width: "100%", display: "flex", flexDirection: "column", gap: 1.5 }}>
      {/* ─── HEADER ─── */}
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", px: 0.5 }}>
        <Typography variant="h6" sx={{ fontWeight: 800, fontSize: "1.15rem" }}>
          Your Trips
        </Typography>
        {myTrips.length > 0 && (
          <Button
            size="small"
            onClick={() => navigate("/trips")}
            sx={{
              textTransform: "none",
              fontWeight: 700,
              fontSize: "0.82rem",
              color: isDark ? "#00d2ff" : "#007aff",
            }}
          >
            View all ({myTrips.length})
          </Button>
        )}
      </Box>

      {/* ─── X-AXIS HORIZONTAL SCROLLER ─── */}
      <Box
        sx={{
          display: "flex",
          gap: 2,
          overflowX: "auto",
          pb: 1,
          pt: 0.5,
          px: 0.5,
          scrollbarWidth: "none",
          "&::-webkit-scrollbar": { display: "none" },
          WebkitOverflowScrolling: "touch",
        }}
      >
        {myTrips.length > 0 ? (
          myTrips.map((trip) => {
            const groupInfo = tripGroupsMap[trip.id] || {};
            const members = tripMembersMap[trip.id] || trip.members || [];
            const cover =
              groupInfo.iconURL ||
              trip.coverImage ||
              trip.iconURL ||
              "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=80";

            return (
              <Card
                key={trip.id}
                onClick={() => navigate(`/trips/${trip.id}`)}
                sx={{
                  width: { xs: 260, sm: 290, md: 320 },
                  height: 140,
                  flexShrink: 0,
                  borderRadius: 4,
                  cursor: "pointer",
                  position: "relative",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  p: 2,
                  boxSizing: "border-box",
                  backgroundImage: `url(${cover})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                  border: `1px solid ${
                    isDark ? "rgba(255, 255, 255, 0.15)" : "rgba(0, 0, 0, 0.08)"
                  }`,
                  boxShadow: isDark
                    ? "0 8px 24px rgba(0,0,0,0.5)"
                    : "0 8px 24px rgba(0,0,0,0.08)",
                  transition: "transform 0.2s ease, box-shadow 0.2s ease",
                  "&:hover": {
                    transform: "translateY(-3px)",
                    boxShadow: isDark
                      ? "0 14px 32px rgba(0,0,0,0.7)"
                      : "0 14px 32px rgba(0,0,0,0.15)",
                  },
                  "&::before": {
                    content: '""',
                    position: "absolute",
                    inset: 0,
                    background:
                      "linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0.85) 100%)",
                    zIndex: 1,
                  },
                }}
              >
                {/* TOP ROW: DATES OR BADGE */}
                <Box
                  sx={{
                    position: "relative",
                    zIndex: 2,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Box
                    sx={{
                      px: 1.2,
                      py: 0.35,
                      borderRadius: "99px",
                      bgcolor: "rgba(0,0,0,0.55)",
                      backdropFilter: "blur(10px)",
                      color: "#fff",
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      gap: 0.5,
                    }}
                  >
                    <FlightIcon sx={{ fontSize: 13, color: "#00d2ff" }} />
                    {trip.destination || trip.location || "Trip"}
                  </Box>

                  {/* MEMBERS AVATAR GROUP */}
                  {Array.isArray(members) && members.length > 0 && (
                    <AvatarGroup
                      max={3}
                      sx={{
                        "& .MuiAvatar-root": {
                          width: 24,
                          height: 24,
                          fontSize: "0.7rem",
                          border: "1.5px solid #fff",
                        },
                      }}
                    >
                      {members.map((m, idx) => (
                        <Avatar
                          key={m.id || idx}
                          src={m.photoURL || m.avatar}
                          alt={m.name || "Member"}
                        />
                      ))}
                    </AvatarGroup>
                  )}
                </Box>

                {/* BOTTOM ROW: TRIP TITLE & DATES */}
                <Box sx={{ position: "relative", zIndex: 2 }}>
                  <Typography
                    variant="subtitle1"
                    sx={{
                      fontWeight: 900,
                      color: "#ffffff",
                      fontSize: "1.05rem",
                      lineHeight: 1.2,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      textShadow: "0 2px 6px rgba(0,0,0,0.6)",
                    }}
                  >
                    {trip.name || trip.title || "Adventure"}
                  </Typography>

                  <Typography
                    variant="caption"
                    sx={{
                      color: "rgba(255,255,255,0.85)",
                      fontWeight: 600,
                      fontSize: "0.75rem",
                      display: "flex",
                      alignItems: "center",
                      gap: 0.5,
                      mt: 0.3,
                    }}
                  >
                    <CalendarIcon sx={{ fontSize: 12, opacity: 0.8 }} />
                    {trip.startDate
                      ? `${trip.startDate}${trip.endDate ? ` - ${trip.endDate}` : ""}`
                      : "Dates not set"}
                  </Typography>
                </Box>
              </Card>
            );
          })
        ) : (
          /* EMPTY STATE CARD: PLAN FIRST TRIP */
          <Box
            onClick={() => navigate("/trips/create")}
            sx={{
              minWidth: { xs: 260, sm: 290 },
              height: 140,
              borderRadius: 4,
              p: 2.5,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "column",
              gap: 1,
              cursor: "pointer",
              border: `1.5px dashed ${
                isDark ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.15)"
              }`,
              bgcolor: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
              transition: "all 0.2s ease",
              "&:hover": {
                borderColor: isDark ? "#00d2ff" : "#007aff",
                bgcolor: isDark ? "rgba(0,210,255,0.06)" : "rgba(0,122,255,0.04)",
                transform: "translateY(-2px)",
              },
            }}
          >
            <Box
              sx={{
                width: 42,
                height: 42,
                borderRadius: "50%",
                bgcolor: isDark ? "rgba(0,210,255,0.15)" : "rgba(0,122,255,0.1)",
                color: isDark ? "#00d2ff" : "#007aff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <AddIcon sx={{ fontSize: 24 }} />
            </Box>
            <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
              Plan a new trip
            </Typography>
            <Typography variant="caption" sx={{ color: "text.secondary", textAlign: "center" }}>
              Start an itinerary and invite travel mates
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  );
}

