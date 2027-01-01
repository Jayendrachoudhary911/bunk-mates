// src/components/home_components/ExplorePlacesGrid.jsx
import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  Box,
  Typography,
  Chip,
  Card,
  Stack,
  IconButton,
  Button,
  CircularProgress,
  useTheme,
  alpha,
  SwipeableDrawer,
} from "@mui/material";
import {
  Bookmark as BookmarkIcon,
  BookmarkBorder as BookmarkBorderIcon,
  Share as ShareIcon,
  Close as CloseIcon,
  LocationOn as LocationIcon,
} from "@mui/icons-material";
import { motion, AnimatePresence } from "framer-motion";
import { toggleSavePlace } from "../../utils/placeActions";
import { glass, drawerPaperSx, drawerBackdropSx, drawerHandleSx } from "../../theme/designSystem";
import UniversalShareToChatDialog from "../chats_components/UniversalShareToChatDialog";

const BATCH_SIZE = 12;

function PlaceCard({ place, userData, onPlanTrip, mode }) {
  const theme = useTheme();
  const isDark = (mode || theme.palette.mode) === "dark";

  const [open, setOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveAnim, setSaveAnim] = useState(false);

  useEffect(() => {
    setSaved(userData?.savedTrips?.includes(place.id) ?? false);
  }, [userData, place.id]);

  const handleSave = (e) => {
    e.stopPropagation();
    const next = !saved;
    setSaved(next);
    setSaveAnim(true);
    setTimeout(() => setSaveAnim(false), 260);
    toggleSavePlace(place.id, saved);
  };

  const heroImage = place.images?.[0] || place.image || "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80";

  return (
    <>
      <Card
        onClick={() => setOpen(true)}
        sx={{
          position: "relative",
          p: 1.2,
          cursor: "pointer",
          userSelect: "none",
          borderRadius: 4,
          bgcolor: isDark ? "rgba(22, 22, 26, 0.75)" : "rgba(255, 255, 255, 0.95)",
          border: `1px solid ${
            isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"
          }`,
          backdropFilter: "blur(14px)",
          WebkitBackdropFilter: "blur(14px)",
          boxShadow: isDark
            ? "0 4px 16px rgba(0,0,0,0.3)"
            : "0 4px 16px rgba(0,0,0,0.04)",
          transition: "transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease",
          "&:hover": {
            transform: "translateY(-4px)",
            boxShadow: isDark
              ? "0 12px 28px rgba(0,0,0,0.5), 0 0 0 1px rgba(0, 210, 255, 0.25)"
              : "0 12px 28px rgba(0,0,0,0.08), 0 0 0 1px rgba(0, 122, 255, 0.2)",
          },
          display: "flex",
          flexDirection: "column",
          width: "100%",
          boxSizing: "border-box",
        }}
      >
        {/* IMAGE HERO */}
        <Box
          sx={{
            height: 180,
            width: "100%",
            borderRadius: 3,
            position: "relative",
            overflow: "hidden",
            backgroundImage: `url(${heroImage})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          {/* FLOATING ACTION BUTTONS */}
          <Stack
            spacing={1}
            direction="row"
            sx={{ position: "absolute", top: 10, right: 10, zIndex: 3 }}
          >
            <IconButton
              size="small"
              onClick={handleSave}
              sx={{
                backdropFilter: "blur(12px)",
                background: alpha(isDark ? "#000" : "#fff", 0.45),
                color: saved ? "#facc15" : isDark ? "#fff" : "#111",
                transform: saveAnim ? "scale(1.3)" : "scale(1)",
                transition: "transform 200ms cubic-bezier(.34,1.56,.64,1)",
                p: 0.8,
              }}
            >
              {saved ? <BookmarkIcon sx={{ fontSize: 18, fill: "#facc15" }} /> : <BookmarkBorderIcon sx={{ fontSize: 18 }} />}
            </IconButton>

            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                setShareOpen(true);
              }}
              sx={{
                backdropFilter: "blur(12px)",
                background: alpha(isDark ? "#000" : "#fff", 0.45),
                color: isDark ? "#fff" : "#111",
                p: 0.8,
              }}
              title="Share Place to Chat"
            >
              <ShareIcon sx={{ fontSize: 18 }} />
            </IconButton>
          </Stack>

          {/* CATEGORY CHIP ON TOP LEFT */}
          {place.type && (
            <Box
              sx={{
                position: "absolute",
                top: 10,
                left: 10,
                px: 1.2,
                py: 0.35,
                borderRadius: "99px",
                backdropFilter: "blur(12px)",
                bgcolor: alpha(isDark ? "#000" : "#fff", 0.6),
                color: isDark ? "#fff" : "#000",
                fontSize: "0.72rem",
                fontWeight: 700,
                display: "flex",
                alignItems: "center",
                gap: 0.5,
              }}
            >
              {place.type}
            </Box>
          )}
        </Box>

        {/* DETAILS SECTION */}
        <Box sx={{ pt: 1.4, pb: 0.5, px: 0.5, display: "flex", flexDirection: "column", gap: 0.4 }}>
          <Typography
            variant="subtitle1"
            sx={{
              fontWeight: 800,
              fontSize: "1rem",
              lineHeight: 1.2,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {place.name}
          </Typography>

          {(place.city || place.state || place.location) && (
            <Typography
              variant="caption"
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.5,
                fontSize: "0.78rem",
                color: "text.secondary",
                fontWeight: 600,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              <LocationIcon sx={{ fontSize: 14, color: isDark ? "#00d2ff" : "#007aff", flexShrink: 0 }} />
              {place.location || `${place.city || ""}, ${place.state || ""}`.trim()}
            </Typography>
          )}

          {place.description && (
            <Typography
              variant="caption"
              sx={{
                color: isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.6)",
                fontSize: "0.75rem",
                lineHeight: 1.3,
                mt: 0.4,
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }}
            >
              {place.description}
            </Typography>
          )}
        </Box>
      </Card>

      {/* SWIPEABLE DETAIL DRAWER */}
      <SwipeableDrawer
        anchor="bottom"
        open={open}
        onOpen={() => setOpen(true)}
        onClose={() => setOpen(false)}
        disableBackdropTransition
        disableDiscovery
        PaperProps={{
          sx: drawerPaperSx(mode, { maxHeight: "90vh" }),
        }}
        sx={{ "& .MuiBackdrop-root": drawerBackdropSx }}
      >
        <Box sx={{ display: { xs: "flex", md: "none" }, justifyContent: "center", pt: 1, pb: 1 }}>
          <Box sx={{ ...drawerHandleSx() }} />
        </Box>

        <Box sx={{ p: 3, pt: 1, overflowY: "auto", flexGrow: 1, maxWidth: 640, mx: "auto", width: "100%" }}>
          <Box
            sx={{
              height: 260,
              backgroundImage: `url(${heroImage})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              borderRadius: 4,
              position: "relative",
              mb: 2.5,
            }}
          >
            <IconButton
              onClick={() => setOpen(false)}
              sx={{
                position: "absolute",
                top: 12,
                right: 12,
                backdropFilter: "blur(12px)",
                background: "rgba(0,0,0,0.5)",
                color: "#fff",
              }}
            >
              <CloseIcon />
            </IconButton>
          </Box>

          <Typography variant="h5" sx={{ fontWeight: 900, mb: 0.5 }}>
            {place.name}
          </Typography>

          <Typography variant="body2" sx={{ color: "text.secondary", mb: 2, display: "flex", alignItems: "center", gap: 0.5 }}>
            <LocationIcon sx={{ fontSize: 16, color: isDark ? "#00d2ff" : "#007aff" }} />
            {place.location || `${place.city || ""}, ${place.state || ""}`.trim()}
          </Typography>

          <Typography variant="body2" sx={{ lineHeight: 1.6, mb: 3, opacity: 0.85 }}>
            {place.description || "Discover this incredible landmark and immerse yourself in its natural and cultural charm."}
          </Typography>

          {onPlanTrip && (
            <Button
              fullWidth
              variant="contained"
              onClick={() => {
                setOpen(false);
                onPlanTrip(place);
              }}
              sx={{
                py: 1.4,
                borderRadius: 3,
                fontWeight: 800,
                textTransform: "none",
                fontSize: "0.95rem",
                bgcolor: isDark ? "#00d2ff" : "#007aff",
                color: "#fff",
                "&:hover": {
                  bgcolor: isDark ? "#00b4db" : "#0062cc",
                },
              }}
            >
              Plan Trip to {place.name}
            </Button>
          )}
        </Box>
      </SwipeableDrawer>

      {/* SHARE TO CHAT DIALOG */}
      <UniversalShareToChatDialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        itemType="place"
        itemData={{
          id: place.id,
          name: place.name,
          title: place.name,
          location: place.location || `${place.city || ""}, ${place.state || ""}`.trim(),
          image: heroImage,
          category: place.type,
          type: place.type,
        }}
      />
    </>
  );
}

export default function ExplorePlacesGrid({
  allFlattenedPlaces = [],
  userData,
  onPlanTrip,
  mode,
  navigate,
}) {
  const theme = useTheme();
  const isDark = (mode || theme.palette.mode) === "dark";

  // Category filter
  const [activeCategory, setActiveCategory] = useState("all");
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const observerRef = useRef(null);

  // Extract unique categories
  const categories = useMemo(() => {
    const set = new Set();
    allFlattenedPlaces.forEach((p) => {
      if (p.type && p.type.trim()) {
        set.add(p.type.trim());
      }
    });
    return Array.from(set).slice(0, 10);
  }, [allFlattenedPlaces]);

  // Filtered places
  const filteredPlaces = useMemo(() => {
    if (activeCategory === "all") return allFlattenedPlaces;
    return allFlattenedPlaces.filter(
      (p) => p.type?.toLowerCase() === activeCategory.toLowerCase()
    );
  }, [allFlattenedPlaces, activeCategory]);

  const displayedPlaces = useMemo(() => {
    return filteredPlaces.slice(0, visibleCount);
  }, [filteredPlaces, visibleCount]);

  // Infinite Scroll Observer
  useEffect(() => {
    if (!observerRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && visibleCount < filteredPlaces.length) {
          setVisibleCount((prev) => prev + BATCH_SIZE);
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(observerRef.current);
    return () => observer.disconnect();
  }, [visibleCount, filteredPlaces.length]);

  return (
    <Box sx={{ width: "100%", display: "flex", flexDirection: "column", gap: 2 }}>
      {/* ─── SECTION HEADER & CATEGORY CHIPS ─── */}
      <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", px: 0.5 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, fontSize: "1.15rem" }}>
            Explore Places
          </Typography>
          <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 700 }}>
            {filteredPlaces.length} destinations
          </Typography>
        </Box>

        {/* CATEGORY FILTER CHIPS */}
        <Box
          sx={{
            display: "flex",
            gap: 1,
            overflowX: "auto",
            pb: 0.5,
            scrollbarWidth: "none",
            "&::-webkit-scrollbar": { display: "none" },
          }}
        >
          {[{ key: "all", label: "All Places" }, ...categories.map((c) => ({ key: c, label: c }))].map(
            (chip) => {
              const isActive = activeCategory === chip.key;
              return (
                <Chip
                  key={chip.key}
                  label={chip.label}
                  onClick={() => {
                    setActiveCategory(chip.key);
                    setVisibleCount(BATCH_SIZE);
                  }}
                  sx={{
                    fontWeight: 700,
                    fontSize: "0.82rem",
                    borderRadius: "99px",
                    px: 0.5,
                    cursor: "pointer",
                    transition: "all 0.2s ease",
                    bgcolor: isActive
                      ? isDark
                        ? "#00d2ff"
                        : "#007aff"
                      : isDark
                      ? "rgba(255,255,255,0.06)"
                      : "rgba(0,0,0,0.04)",
                    color: isActive ? "#ffffff" : isDark ? "rgba(255,255,255,0.75)" : "rgba(0,0,0,0.75)",
                    border: `1px solid ${
                      isActive
                        ? isDark
                          ? "#00d2ff"
                          : "#007aff"
                        : isDark
                        ? "rgba(255,255,255,0.08)"
                        : "rgba(0,0,0,0.06)"
                    }`,
                    "&:hover": {
                      bgcolor: isActive
                        ? isDark
                          ? "#00b4db"
                          : "#0062cc"
                        : isDark
                        ? "rgba(255,255,255,0.12)"
                        : "rgba(0,0,0,0.08)",
                    },
                  }}
                />
              );
            }
          )}
        </Box>
      </Box>

      {/* ─── 3 CARDS PER ROW GRID ─── */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr",
            sm: "repeat(2, minmax(0, 1fr))",
            md: "repeat(3, minmax(0, 1fr))",
          },
          gap: 2.5,
          width: "100%",
        }}
      >
        {displayedPlaces.map((place) => (
          <PlaceCard
            key={place.id}
            place={place}
            userData={userData}
            onPlanTrip={onPlanTrip}
            mode={mode}
          />
        ))}
      </Box>

      {/* ─── INFINITE SCROLL SENTINEL & LOAD MORE BUTTON ─── */}
      <Box
        ref={observerRef}
        sx={{
          py: 3,
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          width: "100%",
        }}
      >
        {visibleCount < filteredPlaces.length ? (
          <Button
            onClick={() => setVisibleCount((prev) => prev + BATCH_SIZE)}
            sx={{
              textTransform: "none",
              fontWeight: 700,
              fontSize: "0.85rem",
              borderRadius: "99px",
              px: 3,
              py: 0.8,
              border: `1px solid ${
                isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.12)"
              }`,
              color: isDark ? "rgba(255,255,255,0.8)" : "rgba(0,0,0,0.7)",
            }}
          >
            Load more destinations
          </Button>
        ) : (
          filteredPlaces.length > 0 && (
            <Typography variant="caption" sx={{ color: "text.secondary", opacity: 0.6 }}>
              You've viewed all {filteredPlaces.length} destinations
            </Typography>
          )
        )}
      </Box>
    </Box>
  );
}

