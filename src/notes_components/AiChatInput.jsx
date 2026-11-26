import React, { useState, useEffect, useRef, useCallback } from "react";
import Box from "@mui/material/Box";
import InputBase from "@mui/material/InputBase";
import IconButton from "@mui/material/IconButton";
import CircularProgress from "@mui/material/CircularProgress";
import SendIcon from "@mui/icons-material/Send";

const AiChatInput = React.memo(function AiChatInput({
  onSend,
  isGenerating = false,
  isDark = true,
  placeholder = "Ask AI or instruct an edit...",
  externalPrompt = "",
  onClearExternalPrompt,
  sx = {},
}) {
  const [localText, setLocalText] = useState("");
  const inputRef = useRef(null);

  // Sync external prompt when a suggestion chip or shortcut is clicked
  useEffect(() => {
    if (externalPrompt) {
      setLocalText(externalPrompt);
      if (onClearExternalPrompt) {
        onClearExternalPrompt();
      }
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [externalPrompt, onClearExternalPrompt]);

  const handleSend = useCallback(() => {
    const trimmed = localText.trim();
    if (!trimmed || isGenerating) return;
    onSend(trimmed);
    setLocalText("");
  }, [localText, isGenerating, onSend]);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  const canSend = !isGenerating && localText.trim().length > 0;

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "flex-end",
        gap: 1,
        bgcolor: isDark ? "rgba(255, 255, 255, 0.04)" : "rgba(0, 0, 0, 0.025)",
        border: `1px solid ${isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.08)"}`,
        borderRadius: 4.5,
        p: "6px 8px 6px 14px",
        transition: "border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease",
        "&:focus-within": {
          borderColor: isDark ? "rgba(255, 255, 255, 0.3)" : "rgba(0, 0, 0, 0.3)",
          bgcolor: isDark ? "rgba(255, 255, 255, 0.07)" : "rgba(0, 0, 0, 0.04)",
          boxShadow: isDark
            ? "0 0 0 3px rgba(255, 255, 255, 0.04)"
            : "0 0 0 3px rgba(0, 0, 0, 0.03)",
        },
        ...sx,
      }}
    >
      <InputBase
        inputRef={inputRef}
        multiline
        maxRows={4}
        placeholder={placeholder}
        value={localText}
        onChange={(e) => setLocalText(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={isGenerating}
        sx={{
          flex: 1,
          fontSize: "0.82rem",
          color: isDark ? "#ffffff" : "#000000",
          lineHeight: 1.45,
          "& textarea": {
            scrollbarWidth: "none",
            "&::-webkit-scrollbar": { display: "none" },
          },
        }}
      />
      <IconButton
        size="small"
        onClick={handleSend}
        disabled={!canSend}
        sx={{
          width: 32,
          height: 32,
          borderRadius: 3.5,
          flexShrink: 0,
          bgcolor: isDark ? "#ffffff" : "#000000",
          color: isDark ? "#000000" : "#ffffff",
          transition: "all 0.16s ease",
          opacity: canSend ? 1 : 0.35,
          "&:hover": {
            bgcolor: isDark ? "#dcdcdc" : "#222222",
            transform: canSend ? "scale(1.04)" : "none",
          },
          "&:active": {
            transform: canSend ? "scale(0.94)" : "none",
          },
          "&.Mui-disabled": {
            bgcolor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
            color: isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.2)",
          },
        }}
      >
        {isGenerating ? (
          <CircularProgress size={15} sx={{ color: "inherit" }} />
        ) : (
          <SendIcon sx={{ fontSize: 15 }} />
        )}
      </IconButton>
    </Box>
  );
});

export default AiChatInput;
