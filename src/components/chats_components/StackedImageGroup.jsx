// src/components/chats_components/StackedImageGroup.jsx
import React, { useState } from "react";
import { Box, Typography, CircularProgress } from "@mui/material";
import { Check as CheckIcon, DoneAll as DoneAllIcon } from "@mui/icons-material";
import { formatMessageTime } from "../../utils/chatCache";

/**
 * Fanned-out stacked image deck for albums and multi-photo messages:
 * - Max 3 visible cards in the stack.
 * - Center image is placed ON TOP of the other two (left and right fanned behind it).
 * - No border and no sharp shadows (soft, diffused shadows).
 * - Shows "+N more" badge ONLY when there are more than 3 images.
 *   When 2 or 3 images, no badge is displayed.
 * - Embedded timestamp and delivery checkmark badge on the top card.
 */
export default function StackedImageGroup({
  imagesList = [],
  onImageClick,
  msg = {},
  isOwn = false,
  isDark = true,
}) {
  const [isHovered, setIsHovered] = useState(false);

  if (!imagesList || imagesList.length <= 1) return null;

  const count = imagesList.length;
  const isTwo = count === 2;
  const extraCount = count - 3;

  // Max 3 visible images in the deck:
  // For 3+ images:
  // - cardImages[0] = Left card
  // - cardImages[1] = Right card
  // - cardImages[2] = Center card (rendered last with highest z-index so it's on top)
  const cardImages = isTwo
    ? [imagesList[0], imagesList[1]]
    : [imagesList[0], imagesList[1], imagesList[2]];

  const isSending =
    Boolean(msg.isSending || msg.hasPendingWrites || msg.status === "sending");

  const handleCardClick = (e, index) => {
    e.stopPropagation();
    if (onImageClick) {
      onImageClick(imagesList[index], imagesList, { text: msg.text });
    }
  };

  const handlePillClick = (e) => {
    e.stopPropagation();
    if (onImageClick) {
      // Open gallery at first extra image (index 3) or index 0
      onImageClick(imagesList[3] || imagesList[0], imagesList, { text: msg.text });
    }
  };

  const timeString = formatMessageTime(msg.timestamp) || "";

  // Soft, diffused shadow (no sharp outlines)
  const softCardShadow = isDark
    ? "0 14px 34px rgba(0, 0, 0, 0.45)"
    : "0 14px 30px rgba(0, 0, 0, 0.12)";

  return (
    <Box
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      sx={{
        position: "relative",
        width: { xs: 245, sm: 270 },
        height: { xs: 215, sm: 235 },
        my: 0.8,
        mx: 0.5,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "visible",
        userSelect: "none",
        cursor: "pointer",
        alignSelf: isOwn ? "flex-end" : "flex-start",
      }}
    >
      {/* ─── CARD A: LEFT TILTED CARD (Tucked behind center) ─── */}
      <Box
        onClick={(e) => handleCardClick(e, 0)}
        sx={{
          position: "absolute",
          top: isTwo ? 10 : 12,
          left: "50%",
          width: { xs: 140, sm: 155 },
          height: { xs: 185, sm: 205 },
          borderRadius: "18px",
          overflow: "hidden",
          border: "none",
          outline: "none",
          bgcolor: isDark ? "#1a1a1e" : "#e5e5ea",
          boxShadow: softCardShadow,
          zIndex: 1,
          transformOrigin: "bottom center",
          transform: isTwo
            ? isHovered
              ? "translateX(-74%) translateY(2px) rotate(-12deg) scale(1.02)"
              : "translateX(-68%) rotate(-8deg)"
            : isHovered
            ? "translateX(-78%) translateY(4px) rotate(-14deg) scale(0.98)"
            : "translateX(-72%) translateY(6px) rotate(-10deg) scale(0.96)",
          transition:
            "transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease",
          cursor: "zoom-in",
        }}
      >
        <Box
          component="img"
          src={cardImages[0]}
          alt="media left"
          sx={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
        />
      </Box>

      {/* ─── CARD B: RIGHT TILTED CARD (Tucked behind center if >= 3) ─── */}
      <Box
        onClick={(e) => handleCardClick(e, 1)}
        sx={{
          position: "absolute",
          top: isTwo ? 14 : 12,
          left: "50%",
          width: { xs: 140, sm: 155 },
          height: { xs: 185, sm: 205 },
          borderRadius: "18px",
          overflow: "hidden",
          border: "none",
          outline: "none",
          bgcolor: isDark ? "#1a1a1e" : "#e5e5ea",
          boxShadow: softCardShadow,
          zIndex: isTwo ? 3 : 2,
          transformOrigin: "bottom center",
          transform: isTwo
            ? isHovered
              ? "translateX(-26%) translateY(10px) rotate(14deg) scale(1.03)"
              : "translateX(-32%) translateY(6px) rotate(10deg)"
            : isHovered
            ? "translateX(-22%) translateY(4px) rotate(14deg) scale(0.98)"
            : "translateX(-28%) translateY(6px) rotate(10deg) scale(0.96)",
          transition:
            "transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease",
          cursor: "zoom-in",
        }}
      >
        <Box
          component="img"
          src={cardImages[1]}
          alt="media right"
          sx={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
        />

        {/* For 2-photo deck: embedded timestamp badge on right card */}
        {isTwo && (
          <Box
            sx={{
              position: "absolute",
              bottom: 8,
              right: 8,
              zIndex: 4,
              px: 1,
              py: 0.3,
              borderRadius: "10px",
              bgcolor: "rgba(0, 0, 0, 0.58)",
              backdropFilter: "blur(10px)",
              WebkitBackdropFilter: "blur(10px)",
              display: "flex",
              alignItems: "center",
              gap: 0.5,
              color: "#ffffff",
              pointerEvents: "none",
            }}
          >
            <Typography
              variant="caption"
              sx={{
                fontSize: "0.72rem",
                fontWeight: 600,
                lineHeight: 1.1,
                letterSpacing: 0.2,
                color: "#ffffff",
              }}
            >
              {timeString}
            </Typography>

            {isOwn && (
              isSending ? (
                <CircularProgress
                  size={11}
                  thickness={5}
                  sx={{ color: "rgba(255, 255, 255, 0.85)" }}
                />
              ) : msg.isRead ? (
                <DoneAllIcon sx={{ fontSize: 13, color: "#00d2ff" }} />
              ) : (
                <CheckIcon sx={{ fontSize: 13, color: "rgba(255, 255, 255, 0.9)" }} />
              )
            )}
          </Box>
        )}
      </Box>

      {/* ─── CARD C: CENTER CARD (ON TOP OF BOTH LEFT & RIGHT) ─── */}
      {!isTwo && (
        <Box
          onClick={(e) => handleCardClick(e, 2)}
          sx={{
            position: "absolute",
            top: 10,
            left: "50%",
            width: { xs: 140, sm: 155 },
            height: { xs: 185, sm: 205 },
            borderRadius: "18px",
            overflow: "hidden",
            border: "none",
            outline: "none",
            bgcolor: isDark ? "#1a1a1e" : "#e5e5ea",
            boxShadow: isDark
              ? "0 18px 40px rgba(0, 0, 0, 0.6)"
              : "0 18px 36px rgba(0, 0, 0, 0.16)",
            zIndex: 3, // CENTER IMAGE IS ON TOP OF THE OTHER TWO!
            transformOrigin: "bottom center",
            transform: isHovered
              ? "translateX(-50%) translateY(-2px) scale(1.03)"
              : "translateX(-50%) translateY(2px) scale(1)",
            transition:
              "transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease",
            cursor: "zoom-in",
          }}
        >
          <Box
            component="img"
            src={cardImages[2]}
            alt="media center top"
            sx={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
            }}
          />

          {/* ─── EMBEDDED TIMESTAMP & DELIVERY BADGE (Bottom-Right of Center Top Card) ─── */}
          <Box
            sx={{
              position: "absolute",
              bottom: 8,
              right: 8,
              zIndex: 4,
              px: 1,
              py: 0.3,
              borderRadius: "10px",
              bgcolor: "rgba(0, 0, 0, 0.58)",
              backdropFilter: "blur(10px)",
              WebkitBackdropFilter: "blur(10px)",
              display: "flex",
              alignItems: "center",
              gap: 0.5,
              color: "#ffffff",
              pointerEvents: "none",
            }}
          >
            <Typography
              variant="caption"
              sx={{
                fontSize: "0.72rem",
                fontWeight: 600,
                lineHeight: 1.1,
                letterSpacing: 0.2,
                color: "#ffffff",
              }}
            >
              {timeString}
            </Typography>

            {isOwn && (
              isSending ? (
                <CircularProgress
                  size={11}
                  thickness={5}
                  sx={{ color: "rgba(255, 255, 255, 0.85)" }}
                />
              ) : msg.isRead ? (
                <DoneAllIcon sx={{ fontSize: 13, color: "#00d2ff" }} />
              ) : (
                <CheckIcon sx={{ fontSize: 13, color: "rgba(255, 255, 255, 0.9)" }} />
              )
            )}
          </Box>
        </Box>
      )}

      {/* ─── CENTER PILL BADGE: ONLY SHOWN WHEN MORE THAN 3 IMAGES ─── */}
      {count > 3 && (
        <Box
          onClick={handlePillClick}
          sx={{
            position: "absolute",
            top: "48%",
            left: "50%",
            transform: isHovered
              ? "translate(-50%, -50%) scale(1.06)"
              : "translate(-50%, -50%)",
            zIndex: 10,
            px: 1.8,
            py: 0.6,
            borderRadius: "999px",
            bgcolor: "rgba(22, 22, 26, 0.72)",
            backdropFilter: "blur(14px)",
            WebkitBackdropFilter: "blur(14px)",
            border: "1px solid rgba(255, 255, 255, 0.18)",
            boxShadow: "0 8px 24px rgba(0, 0, 0, 0.4)",
            color: "#ffffff",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            transition:
              "transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), background-color 0.2s ease",
            "&:hover": {
              bgcolor: "rgba(10, 10, 12, 0.9)",
            },
          }}
        >
          <Typography
            variant="caption"
            sx={{
              fontWeight: 800,
              fontSize: "0.82rem",
              letterSpacing: 0.3,
              lineHeight: 1,
              whiteSpace: "nowrap",
              color: "#ffffff",
            }}
          >
            +{extraCount} more
          </Typography>
        </Box>
      )}
    </Box>
  );
}
