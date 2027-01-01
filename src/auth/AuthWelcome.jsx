import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Box, Button, Typography, Stack, Divider, alpha } from "@mui/material";
import MailOutlineIcon from "@mui/icons-material/MailOutline";
import PersonAddOutlinedIcon from "@mui/icons-material/PersonAddOutlined";
import { motion } from "framer-motion";
import QrLoginPanel from "../components/auth/QrLoginPanel";
import { db } from "../firebase";
import { doc, setDoc } from "firebase/firestore";

export const GoogleColoredIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 48 48"
    style={{ marginRight: 8, display: "inline-block", verticalAlign: "middle" }}
  >
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.55 10.78l7.98-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
);

const smoothEase = [0.16, 1, 0.3, 1];

const containerVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.38,
      ease: smoothEase,
      staggerChildren: 0.06,
      delayChildren: 0.02,
    },
  },
  exit: {
    opacity: 0,
    y: -12,
    transition: { duration: 0.22, ease: "easeIn" },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.32, ease: smoothEase },
  },
};

export default function AuthWelcome({
  onGoogleLogin,
  loading,
  haptic,
  activeTheme,
}) {
  const navigate = useNavigate();
  const [showQrLogin, setShowQrLogin] = useState(false);

    const handleQrSuccess = async (authenticatedUser) => {
      try {
        sessionStorage.setItem("bunkmates_auth_welcome", "true");
        if (authenticatedUser?.uid) {
          // Preserve user profile, update only non-destructive lastLogin metadata
          await setDoc(
            doc(db, "users", authenticatedUser.uid),
            { lastLogin: new Date().toISOString() },
            { merge: true }
          ).catch((err) => console.warn("Could not update lastLogin metadata:", err));
        }
      } finally {
        navigate("/auth/continue");
      }
    };

  const primaryBg = activeTheme?.light?.bg || "#D7E3FF";

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      style={{ width: "100%", willChange: "transform, opacity" }}
    >
      <Stack spacing={2.2}>
        {/* Header Titles */}
        <motion.div variants={itemVariants}>
          <Box sx={{ mb: 0.5 }}>
            <Typography
              sx={{
                fontSize: "0.75rem",
                fontWeight: 700,
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                color: "rgba(255, 255, 255, 0.65)",
                mb: 0.3,
              }}
            >
              WELCOME TO
            </Typography>
            <Typography
              sx={{
                fontSize: { xs: "1.9rem", sm: "2.15rem" },
                fontWeight: 900,
                color: "#ffffff",
                letterSpacing: "-0.03em",
                lineHeight: 1.1,
              }}
            >
              BunkMates
            </Typography>
          </Box>
        </motion.div>

      <QrLoginPanel
        onSuccess={handleQrSuccess}
        onBackToConventional={() => setShowQrLogin(false)}
        activeTheme={activeTheme}
        haptic={haptic}
      />

        {/* Divider */}
        <motion.div variants={itemVariants}>
          <Divider
            sx={{
              my: 0.5,
              color: "rgba(255, 255, 255, 0.35)",
              fontSize: "0.72rem",
              fontWeight: 700,
              letterSpacing: "0.1em",
              "&::before, &::after": { borderColor: "rgba(255, 255, 255, 0.12)" },
            }}
          >
            OR
          </Divider>
        </motion.div>

{/* AUTHENTICATION BUTTONS ROW (3X SIDE-BY-SIDE) */}
<Stack 
  direction="row" 
  spacing={1.5} 
  sx={{ width: "100%", alignItems: "stretch" }}
>
  {/* LOGIN WITH EMAIL */}
  <motion.div
    variants={itemVariants}
    whileHover={{ scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    style={{ flex: 1, willChange: "transform" }}
  >
    <Button
      fullWidth
      startIcon={<MailOutlineIcon sx={{ fontSize: { xs: 16, sm: 19 } }} />}
      onClick={() => {
        if (haptic) haptic(15);
        navigate("/auth/login");
      }}
      sx={{
        height: "100%",
        backgroundColor: primaryBg,
        color: "#000000",
        borderRadius: 8,
        py: { xs: 1.2, sm: 1.5 },
        px: 1,
        fontWeight: 800,
        fontSize: { xs: "0.65rem", sm: "0.75rem" },
        textTransform: "uppercase",
        letterSpacing: "0.03em",
        boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.11), 0 1px 0px rgba(0,0,0,0.1)',
        transition: "background-color 0.25s ease, box-shadow 0.25s ease",
        "&:hover": {
          backgroundColor: alpha(primaryBg, 0.9),
          boxShadow: "0 6px 24px rgba(255, 255, 255, 0.16)",
        },
      }}
    >
      EMAIL
    </Button>
  </motion.div>

  {/* CREATE NEW ACCOUNT */}
  <motion.div
    variants={itemVariants}
    whileHover={{ scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    style={{ flex: 1, willChange: "transform" }}
  >
    <Button
      fullWidth
      startIcon={<PersonAddOutlinedIcon sx={{ fontSize: { xs: 16, sm: 19 } }} />}
      onClick={() => {
        if (haptic) haptic(15);
        navigate("/auth/signup");
      }}
      sx={{
        height: "100%",
        backgroundColor: primaryBg,
        color: "#000000",
        border: "0px solid rgba(255, 255, 255, 0.15)",
        boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.11), 0 1px 0px rgba(0,0,0,0.1)',
        borderRadius: 8,
        py: { xs: 1.2, sm: 1.5 },
        px: 1,
        fontWeight: 800,
        fontSize: { xs: "0.62rem", sm: "0.72rem" },
        textTransform: "uppercase",
        letterSpacing: "0.03em",
        transition: "border-color 0.25s ease, background-color 0.25s ease",
        "&:hover": {
          boxShadow: "0 6px 24px rgba(255, 255, 255, 0.16)",
          backgroundColor: alpha(primaryBg, 0.9),
        },
      }}
    >
      SIGN UP
    </Button>
  </motion.div>

  {/* CONTINUE WITH GOOGLE */}
  <motion.div
    variants={itemVariants}
    whileHover={{ scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    style={{ flex: 1, willChange: "transform" }}
  >
    <Button
      fullWidth
      startIcon={<GoogleColoredIcon />}
      onClick={() => {
        if (haptic) haptic(15);
        if (onGoogleLogin) onGoogleLogin();
      }}
      disabled={loading}
      sx={{
        height: "100%",
        backgroundColor: "#ffffff11",
        color: "#ffffff",
        borderRadius: 8,
        py: { xs: 1.2, sm: 1.5 },
        px: 1,
        fontWeight: 800,
        fontSize: { xs: "0.65rem", sm: "0.75rem" },
        textTransform: "uppercase",
        letterSpacing: "0.03em",
        boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.11), 0 1px 0px rgba(0,0,0,0.1)',
        transition: "background-color 0.25s ease, box-shadow 0.25s ease",
        "&:hover": {
          backgroundColor: "rgba(255, 255, 255, 0.12)",
        },
      }}
    >
      GOOGLE
    </Button>
  </motion.div>
</Stack>

      </Stack>
    </motion.div>
  );
}

