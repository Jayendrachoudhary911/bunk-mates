// src/components/chats_components/ImageUploadCropperModal.jsx
import React, { useState, useCallback } from "react";
import {
  Dialog,
  Box,
  Typography,
  IconButton,
  Button,
  TextField,
  Tooltip,
} from "@mui/material";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import CropIcon from "@mui/icons-material/Crop";
import RotateRightRoundedIcon from "@mui/icons-material/RotateRightRounded";
import LooksOneRoundedIcon from "@mui/icons-material/LooksOneRounded";
import SendRoundedIcon from "@mui/icons-material/SendRounded";
import Cropper from "react-easy-crop";
import { motion } from "framer-motion";

const ImageUploadCropperModal = ({
  open,
  onClose,
  imageDataUri,
  onSend,
  effectiveChatTheme = "dark",
}) => {
  const [cropMode, setCropMode] = useState(false);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [currentImage, setCurrentImage] = useState(imageDataUri);
  const [textOverlay, setTextOverlay] = useState("");
  const [isViewOnce, setIsViewOnce] = useState(false);
  const [imageAspect, setImageAspect] = useState(4 / 5);

  // Load image natural dimensions to determine initial aspect ratio (portrait vs landscape)
  React.useEffect(() => {
    if (!imageDataUri) return;
    const img = new Image();
    img.src = imageDataUri;
    img.onload = () => {
      if (img.width && img.height) {
        setImageAspect(img.width / img.height);
      }
    };
    setCurrentImage(imageDataUri);
    setCropMode(false);
    setRotation(0);
    setTextOverlay("");
    setIsViewOnce(false);
  }, [imageDataUri, open]);

  const onCropComplete = useCallback(() => {}, []);

  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  const handleSend = () => {
    onSend(currentImage, textOverlay, { viewOnce: isViewOnce });
    onClose();
  };

  if (!open || !currentImage) return null;

  // Determine if rotation is 90 or 270 degrees (swaps horizontal/vertical axes)
  const isSideways = rotation === 90 || rotation === 270;
  
  // Calculate effective aspect ratio considering rotation
  const effectiveAspect = isSideways ? 1 / imageAspect : imageAspect;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen
      PaperProps={{
        sx: {
          bgcolor: "#0c0c0c",
          color: "#fff",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          boxSizing: "border-box",
          p: 0,
          m: 0,
          width: "100vw",
          height: "100vh",
          overflow: "hidden",
          border: 0,
          borderRadius: 0,
        },
      }}
    >
      {/* ─── Top Bar ─── */}
      <Box
        sx={{
          width: "100%",
          boxSizing: "border-box",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          px: { xs: 2, sm: 3 },
          py: 2,
          flexShrink: 0,
        }}
      >
        {/* Left: Close & Title */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Typography
            sx={{
              fontSize: "0.95rem",
              fontWeight: 650,
              color: "#fff",
              letterSpacing: "-0.01em",
            }}
          >
            Preview & Send
          </Typography>
        </Box>

        {/* Right: Delete, Rotate, Crop Icons */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Tooltip title="Discard">
            <IconButton
              onClick={onClose}
              size="small"
              sx={{
                color: "rgba(255, 255, 255, 0.85)",
                bgcolor: "rgba(255, 255, 255, 0.06)",
                p: 1,
                borderRadius: "50%",
                "&:hover": { bgcolor: "rgba(239, 68, 68, 0.2)", color: "#f87171" },
                transition: "all 0.2s ease",
              }}
            >
              <DeleteOutlineRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title="Rotate 90°">
            <IconButton
              onClick={handleRotate}
              size="small"
              sx={{
                color: "rgba(255, 255, 255, 0.85)",
                bgcolor: "rgba(255, 255, 255, 0.06)",
                p: 1,
                borderRadius: "50%",
                "&:hover": { bgcolor: "rgba(255, 255, 255, 0.12)" },
              }}
            >
              <RotateRightRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title={cropMode ? "Done Cropping" : "Crop"}>
            <IconButton
              onClick={() => setCropMode((prev) => !prev)}
              size="small"
              sx={{
                color: cropMode ? "#00b7ff" : "rgba(255, 255, 255, 0.85)",
                bgcolor: cropMode ? "rgba(0, 183, 255, 0.15)" : "rgba(255, 255, 255, 0.06)",
                p: 1,
                borderRadius: "50%",
                "&:hover": { bgcolor: "rgba(255, 255, 255, 0.12)" },
              }}
            >
              <CropIcon fontSize="small" />
            </IconButton>
          </Tooltip>

          <Tooltip title="Close">
            <IconButton
              onClick={onClose}
              size="small"
              sx={{
                color: "rgba(255, 255, 255, 0.85)",
                bgcolor: "rgba(255, 255, 255, 0.06)",
                p: 1,
                borderRadius: "50%",
                "&:hover": { bgcolor: "rgba(255, 255, 255, 0.12)" },
              }}
            >
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* ─── Central Image / Cropper Stage (Fully Adaptive Stage) ─── */}
      <Box
        sx={{
          flex: 1,
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          px: 2,
          py: 1,
          minHeight: 0,
          overflow: "hidden",
        }}
      >
        <Box
          component={motion.div}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.2 }}
          sx={{
            position: "relative",
            width: "100%",
            maxWidth: isSideways ? "68vh" : "620px",
            height: "100%",
            maxHeight: "68vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: "20px",
            overflow: "hidden",
          }}
        >
          {cropMode ? (
            <Cropper
              image={currentImage}
              crop={crop}
              zoom={zoom}
              rotation={rotation}
              aspect={effectiveAspect}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onCropComplete}
            />
          ) : (
            <motion.img
              src={currentImage}
              alt="preview"
              animate={{ rotate: rotation }}
              transition={{ duration: 0.2 }}
              style={{
                maxWidth: "100%",
                maxHeight: "100%",
                width: "auto",
                height: "auto",
                objectFit: "contain",
                borderRadius: "16px",
                userSelect: "none",
              }}
            />
          )}
        </Box>
      </Box>

      {/* ─── Bottom Action Bar (Thumbnail Tray & Caption Input) ─── */}
      <Box
        sx={{
          width: "100%",
          maxWidth: "480px",
          mx: "auto",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          gap: 1.5,
          p: { xs: 2, sm: 3 },
          flexShrink: 0,
        }}
      >

        {/* Caption & Send Container */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            width: "100%",
            boxSizing: "border-box",
          }}
        >
          <TextField
            value={textOverlay}
            onChange={(e) => setTextOverlay(e.target.value)}
            placeholder="Add a caption..."
            fullWidth
            variant="outlined"
            InputProps={{
              sx: {
                borderRadius: "99px",
                bgcolor: "rgba(41, 41, 41, 0.85)",
                color: "#fff",
                fontSize: "0.9rem",
                pl: 2.5,
                pr: 1,
                border: "0px solid rgba(255, 255, 255, 0.08)",
                "& fieldset": { border: "none" },
                "&.Mui-focused": {
                  borderColor: "rgba(255, 255, 255, 0.15)",
                },
              },
            }}
          />

                <Tooltip title={isViewOnce ? "View once active" : "Set view once"}>
                  <IconButton
                    variant="contained"
                    onClick={() => setIsViewOnce((prev) => !prev)}
                    sx={{
                      color: isViewOnce ? "#000000" : "rgb(255, 255, 255)",
                      bgcolor: isViewOnce ? "rgb(255, 255, 255)" : "rgba(255, 255, 255, 0.15)",
                      borderRadius: 8,
                      p: 1.75,
                      width: "fit-content",
                      minWidth: 0,
                      textTransform: "none",
                      fontSize: "0.85rem",
                      fontWeight: 600,
                      "&:hover": { bgcolor: isViewOnce ? "rgba(222, 222, 222, 0.88)" : "rgba(255, 255, 255, 0.1)" }
                    }}
                  >
                    <LooksOneRoundedIcon sx={{ fontSize: "1.5rem !important" }} />
                  </IconButton>
                </Tooltip>

          <IconButton
            variant="contained"
            onClick={handleSend}
            sx={{
              borderRadius: "99px",
              bgcolor: "#fff",
              color: "#000",
              textTransform: "none",
              fontSize: "0.9rem",
              fontWeight: 750,
              flexShrink: 0,
              p: 1.75,
              boxShadow: "none",
              "&:hover": {
                bgcolor: "#e2e2e2",
              },
              transition: "all 0.2s ease",
            }}
          >
            <SendRoundedIcon sx={{ fontSize: "1.3rem !important" }} />
          </IconButton>
        </Box>
      </Box>
    </Dialog>
  );
};

export default React.memo(ImageUploadCropperModal);