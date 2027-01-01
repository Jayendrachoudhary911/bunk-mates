// src/notes_components/NoteTableOfContents.jsx
import React from "react";
import { Box, Typography, List, ListItemButton, Chip, Tooltip } from "@mui/material";
import FormatListNumberedIcon from "@mui/icons-material/FormatListNumbered";
import ArrowForwardIosIcon from "@mui/icons-material/ArrowForwardIos";

/**
 * Reusable Table of Contents panel for Notes Workspace and Note Detail.
 * Displays extracted headings (H1-H4) hierarchically with smooth-scroll on tap.
 */
const NoteTableOfContents = ({
  outline = [],
  onSelectHeading,
  isDark = true,
  sx = {},
}) => {
  return (
    <Box
      sx={{
        borderRadius: 6,
        p: 2.2,
        backgroundColor: isDark ? "#0c0c0c" : "#f8f9fa",
          border: `1px solid ${
            isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.08)"
          }`,
        boxShadow: isDark
          ? "0 10px 30px -10px rgba(0, 0, 0, 0.5)"
          : "0 10px 30px -10px rgba(0, 0, 0, 0.05)",
        position: "sticky",
        top: 84,
        maxHeight: "calc(100vh - 110px)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        ...sx,
      }}
    >
      {/* Header */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          pb: 1.5,
          mb: 1.2,
          borderBottom: `1px solid ${isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.06)"}`,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <FormatListNumberedIcon
            sx={{
              fontSize: 18,
              color: isDark ? "#f3f3f3" : "#101010",
            }}
          />
          <Typography
            variant="subtitle2"
            sx={{
              fontWeight: 800,
              letterSpacing: "-0.01em",
              color: isDark ? "#ffffff" : "#000000",
              fontSize: "0.86rem",
            }}
          >
            Table of Contents
          </Typography>
        </Box>

        <Chip
          label={`${outline.length}`}
          size="small"
          sx={{
            height: 20,
            fontSize: "0.7rem",
            fontWeight: 800,
            borderRadius: 6,
            bgcolor: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.07)",
            color: isDark ? "#f1f1f1" : "#141414",
          }}
        />
      </Box>

      {/* Headings List or Empty State */}
      <Box
        sx={{
          overflowY: "auto",
          flex: 1,
          pr: 0.5,
          "&::-webkit-scrollbar": {
            width: "4px",
          },
          "&::-webkit-scrollbar-track": {
            background: "transparent",
          },
          "&::-webkit-scrollbar-thumb": {
            background: isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.12)",
            borderRadius: "4px",
          },
        }}
      >
        {outline.length === 0 ? (
          <Box sx={{ py: 3, px: 1, textAlign: "center" }}>
            <Typography
              variant="caption"
              sx={{
                color: isDark ? "rgba(255, 255, 255, 0.45)" : "rgba(0, 0, 0, 0.45)",
                lineHeight: 1.6,
                display: "block",
                fontSize: "0.78rem",
              }}
            >
              No headings in this note yet. Use # Heading 1 or ## Heading 2 to generate sections.
            </Typography>
          </Box>
        ) : (
          <List dense disablePadding sx={{ display: "flex", flexDirection: "column", gap: 0.4 }}>
            {outline.map((item, index) => {
              const indent = Math.max(0, (item.level - 1) * 12);
              const isH1 = item.level === 1;
              const isH2 = item.level === 2;

              return (
                <Tooltip key={`${item.id}-${index}`} title={`Scroll to ${item.text}`} placement="left">
                  <ListItemButton
                    onClick={() => onSelectHeading && onSelectHeading(item, index)}
                    sx={{
                      py: 0.6,
                      px: 1,
                      pl: `${indent + 8}px`,
                      borderRadius: 6,
                      display: "flex",
                      alignItems: "center",
                      gap: 0.8,
                      transition: "all 0.15s ease",
                      "&:hover": {
                        bgcolor: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.05)",
                        transform: "translateX(2px)",
                      },
                    }}
                  >
                    <Box
                      sx={{
                        width: isH1 ? 6 : isH2 ? 5 : 4,
                        height: isH1 ? 6 : isH2 ? 5 : 4,
                        borderRadius: "50%",
                        bgcolor: isH1
                          ? isDark ? "#38bdf8" : "#0284c7"
                          : isH2
                          ? isDark ? "#818cf8" : "#4f46e5"
                          : isDark ? "rgba(255, 255, 255, 0.3)" : "rgba(0, 0, 0, 0.3)",
                        flexShrink: 0,
                      }}
                    />
                    <Typography
                      noWrap
                      variant="body2"
                      sx={{
                        flex: 1,
                        fontSize: isH1 ? "0.82rem" : isH2 ? "0.78rem" : "0.74rem",
                        fontWeight: isH1 ? 750 : isH2 ? 650 : 500,
                        color: isH1
                          ? isDark ? "#ffffff" : "#000000"
                          : isDark
                          ? "rgba(255, 255, 255, 0.8)"
                          : "rgba(23, 23, 23, 0.8)",
                        letterSpacing: "-0.01em",
                      }}
                    >
                      {item.text}
                    </Typography>
                    <ArrowForwardIosIcon
                      sx={{
                        fontSize: 9,
                        opacity: 0.3,
                        color: isDark ? "#ffffff" : "#000000",
                      }}
                    />
                  </ListItemButton>
                </Tooltip>
              );
            })}
          </List>
        )}
      </Box>
    </Box>
  );
};

export default NoteTableOfContents;
