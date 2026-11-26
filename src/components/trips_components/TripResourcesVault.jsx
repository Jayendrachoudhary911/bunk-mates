import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Box,
  Typography,
  Button,
  IconButton,
  Paper,
  Stack,
  Chip,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Tooltip,
  CircularProgress,
  InputAdornment,
  Divider,
} from "@mui/material";
import FolderIcon from "@mui/icons-material/Folder";
import FolderOpenIcon from "@mui/icons-material/FolderOpen";
import CreateNewFolderOutlinedIcon from "@mui/icons-material/CreateNewFolderOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import StickyNote2OutlinedIcon from "@mui/icons-material/StickyNote2Outlined";
import LinkIcon from "@mui/icons-material/Link";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import DriveFileMoveOutlinedIcon from "@mui/icons-material/DriveFileMoveOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import YouTubeIcon from "@mui/icons-material/YouTube";
import MapIcon from "@mui/icons-material/Map";
import { motion, AnimatePresence } from "framer-motion";

import { db, storage } from "../../firebase";
import {
  collection,
  doc,
  onSnapshot,
  updateDoc,
  addDoc,
  deleteDoc,
} from "firebase/firestore";
import { ref as storageRef, uploadBytes, getDownloadURL } from "firebase/storage";

const TripResourcesVault = ({
  tripId,
  trip,
  tripNotes = [],
  tripLinks = [],
  photos = [],
  memberDetails = [],
  currentUseruid,
  mode = "dark",
  navigate,
  setSnackbar,
}) => {
  const isDark = mode === "dark";

  // Documents state (trips/{tripId}/documents)
  const [documents, setDocuments] = useState([]);
  const [activeFolder, setActiveFolder] = useState(null); // null = root all folders view
  const [searchQuery, setSearchQuery] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  // Modals & Menus
  const [createFolderModalOpen, setCreateFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [addLinkModalOpen, setAddLinkModalOpen] = useState(false);
  const [newLinkData, setNewLinkData] = useState({ title: "", url: "", folder: "Links" });

  const [itemMenuAnchor, setItemMenuAnchor] = useState(null);
  const [selectedItemForMenu, setSelectedItemForMenu] = useState(null);

  const [folderMenuAnchor, setFolderMenuAnchor] = useState(null);
  const [selectedFolderForMenu, setSelectedFolderForMenu] = useState(null);

  const [moveModalOpen, setMoveModalOpen] = useState(false);
  const [targetMoveFolder, setTargetMoveFolder] = useState("");

  const fileInputRef = useRef(null);

  // Real-time synchronization of trips/{tripId}/documents
  useEffect(() => {
    if (!tripId) return;
    const docsRef = collection(db, `trips/${tripId}/documents`);
    const unsub = onSnapshot(
      docsRef,
      (snap) => {
        setDocuments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      },
      (err) => {
        console.warn("Could not sync trip documents:", err);
      }
    );
    return () => unsub();
  }, [tripId]);

  // User-created custom folders (persisted on trip doc)
  const customFolders = useMemo(() => {
    return Array.isArray(trip?.folders) ? trip.folders : [];
  }, [trip?.folders]);

  // All folders available: custom folders + default folders
  const allFolderNames = useMemo(() => {
    const defaults = ["Notes", "Links", "PDFs", "Photos"];
    return [...customFolders, ...defaults];
  }, [customFolders]);

  // Group items by folder
  // Rule: If item has item.folder that matches a folder, it goes there.
  // If item has no custom folder (or is unassigned), it goes to its default folder:
  // - note -> "Notes"
  // - link -> "Links"
  // - doc / pdf -> "PDFs"
  // - photo -> "Photos"
  const folderContents = useMemo(() => {
    const groups = {};
    allFolderNames.forEach((f) => {
      groups[f] = [];
    });

    // 1. Process Notes
    tripNotes.forEach((note) => {
      const targetFolder = note.folder && customFolders.includes(note.folder)
        ? note.folder
        : "Notes";
      if (!groups[targetFolder]) groups[targetFolder] = [];
      groups[targetFolder].push({
        id: note.id,
        type: "note",
        title: note.title || "Untitled Note",
        content: note.content || "",
        folder: targetFolder,
        date: note.createdAt || note.updatedAt || "",
        createdBy: note.userId || note.createdBy,
        raw: note,
      });
    });

    // 2. Process Links
    tripLinks.forEach((link) => {
      const targetFolder = link.folder && customFolders.includes(link.folder)
        ? link.folder
        : "Links";
      if (!groups[targetFolder]) groups[targetFolder] = [];
      groups[targetFolder].push({
        id: link.id,
        type: "link",
        title: link.title || link.url || "Shared Link",
        url: link.url,
        folder: targetFolder,
        date: link.createdAt || "",
        createdBy: link.createdBy,
        raw: link,
      });
    });

    // 3. Process Documents / PDFs
    documents.forEach((docItem) => {
      const targetFolder = docItem.folder && customFolders.includes(docItem.folder)
        ? docItem.folder
        : "PDFs";
      if (!groups[targetFolder]) groups[targetFolder] = [];
      groups[targetFolder].push({
        id: docItem.id,
        type: "doc",
        title: docItem.name || "Document",
        url: docItem.url,
        fileType: docItem.type,
        size: docItem.size,
        folder: targetFolder,
        date: docItem.createdAt || "",
        createdBy: docItem.createdBy,
        raw: docItem,
      });
    });

    // 4. Process Photos
    photos.forEach((photoUrl, index) => {
      // Photo url strings or photo objects
      const photoObj = typeof photoUrl === "object" ? photoUrl : { url: photoUrl, id: `photo_${index}` };
      const targetFolder = photoObj.folder && customFolders.includes(photoObj.folder)
        ? photoObj.folder
        : "Photos";
      if (!groups[targetFolder]) groups[targetFolder] = [];
      groups[targetFolder].push({
        id: photoObj.id || `photo_${index}`,
        type: "photo",
        title: photoObj.caption || `Photo ${index + 1}`,
        url: photoObj.url,
        folder: targetFolder,
        date: photoObj.createdAt || "",
        raw: photoObj,
      });
    });

    return groups;
  }, [allFolderNames, customFolders, tripNotes, tripLinks, documents, photos]);

  // Folder visual styles and metadata
  const getFolderMeta = (folderName) => {
    switch (folderName) {
      case "Notes":
        return {
          icon: <StickyNote2OutlinedIcon sx={{ fontSize: 26, color: "#60a5fa" }} />,
          accent: "#3b82f6",
          bg: isDark ? "rgba(59, 130, 246, 0.12)" : "rgba(37, 99, 235, 0.08)",
          label: "Notes & Docs",
        };
      case "Links":
        return {
          icon: <LinkIcon sx={{ fontSize: 26, color: "#34d399" }} />,
          accent: "#10b981",
          bg: isDark ? "rgba(16, 185, 129, 0.12)" : "rgba(16, 185, 129, 0.08)",
          label: "Shared Links & Web",
        };
      case "PDFs":
        return {
          icon: <PictureAsPdfOutlinedIcon sx={{ fontSize: 26, color: "#f87171" }} />,
          accent: "#ef4444",
          bg: isDark ? "rgba(239, 68, 68, 0.12)" : "rgba(239, 68, 68, 0.08)",
          label: "PDFs & Tickets",
        };
      case "Photos":
        return {
          icon: <ImageOutlinedIcon sx={{ fontSize: 26, color: "#c084fc" }} />,
          accent: "#a855f7",
          bg: isDark ? "rgba(168, 85, 247, 0.12)" : "rgba(168, 85, 247, 0.08)",
          label: "Photos & Media",
        };
      default:
        return {
          icon: <FolderIcon sx={{ fontSize: 26, color: "#fbbf24" }} />,
          accent: "#f59e0b",
          bg: isDark ? "rgba(245, 158, 11, 0.12)" : "rgba(245, 158, 11, 0.08)",
          label: "Custom Folder",
        };
    }
  };

  // Helper for member name
  const getMemberName = (uid) => {
    const m = memberDetails.find((mem) => mem.uid === uid || mem.id === uid);
    return m?.name || m?.displayName || "Member";
  };

  // ── Actions: Create, Delete, Move ──

  const handleCreateFolder = async () => {
    const cleanName = newFolderName.trim();
    if (!cleanName) return;
    if (allFolderNames.includes(cleanName)) {
      setSnackbar({ open: true, message: "A folder with this name already exists." });
      return;
    }
    try {
      const updated = [...customFolders, cleanName];
      await updateDoc(doc(db, "trips", tripId), { folders: updated });
      setNewFolderName("");
      setCreateFolderModalOpen(false);
      setSnackbar({ open: true, message: `📁 Folder "${cleanName}" created!` });
    } catch (err) {
      console.error(err);
      setSnackbar({ open: true, message: "Failed to create folder." });
    }
  };

  const handleDeleteFolder = async (folderName) => {
    setFolderMenuAnchor(null);
    try {
      const updated = customFolders.filter((f) => f !== folderName);
      await updateDoc(doc(db, "trips", tripId), { folders: updated });
      if (activeFolder === folderName) {
        setActiveFolder(null);
      }
      setSnackbar({ open: true, message: `Folder "${folderName}" deleted.` });
    } catch (err) {
      console.error(err);
      setSnackbar({ open: true, message: "Could not delete folder." });
    }
  };

  const handleAddLink = async () => {
    if (!newLinkData.url) {
      setSnackbar({ open: true, message: "Please provide a valid URL." });
      return;
    }
    try {
      const newLinkObj = {
        id: crypto.randomUUID(),
        title: newLinkData.title.trim() || newLinkData.url.trim(),
        url: newLinkData.url.trim(),
        folder: newLinkData.folder || activeFolder || "Links",
        createdBy: currentUseruid,
        createdAt: new Date().toISOString(),
      };
      const updated = [...(trip?.links || []), newLinkObj];
      await updateDoc(doc(db, "trips", tripId), { links: updated });
      setNewLinkData({ title: "", url: "", folder: "Links" });
      setAddLinkModalOpen(false);
      setSnackbar({ open: true, message: "🔗 Link added successfully!" });
    } catch (err) {
      console.error(err);
      setSnackbar({ open: true, message: "Failed to add link." });
    }
  };

  const handleDeleteLink = async (linkId) => {
    setItemMenuAnchor(null);
    try {
      const updated = (trip?.links || []).filter((l) => l.id !== linkId);
      await updateDoc(doc(db, "trips", tripId), { links: updated });
      setSnackbar({ open: true, message: "Link deleted." });
    } catch (err) {
      console.error(err);
      setSnackbar({ open: true, message: "Failed to delete link." });
    }
  };

  const handleDeleteDoc = async (docId) => {
    setItemMenuAnchor(null);
    try {
      await deleteDoc(doc(db, `trips/${tripId}/documents`, docId));
      setSnackbar({ open: true, message: "Document removed." });
    } catch (err) {
      console.error(err);
      setSnackbar({ open: true, message: "Failed to remove document." });
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      let fileUrl = "";
      const docPath = `trips/${tripId}/documents/${Date.now()}_${file.name}`;
      const fRef = storageRef(storage, docPath);
      try {
        const snap = await uploadBytes(fRef, file);
        fileUrl = await getDownloadURL(snap.ref);
      } catch (storageErr) {
        console.warn("Storage upload fallback:", storageErr);
        fileUrl = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target.result);
          reader.readAsDataURL(file);
        });
      }

      const targetFolder = activeFolder || (file.type?.includes("pdf") ? "PDFs" : "Documents");
      await addDoc(collection(db, `trips/${tripId}/documents`), {
        name: file.name,
        url: fileUrl,
        type: file.type || "application/pdf",
        size: file.size,
        folder: targetFolder,
        createdBy: currentUseruid,
        createdAt: new Date().toISOString(),
      });

      setSnackbar({ open: true, message: `📄 "${file.name}" uploaded to ${targetFolder}!` });
    } catch (err) {
      console.error(err);
      setSnackbar({ open: true, message: "Failed to upload file." });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleExecuteMove = async () => {
    if (!selectedItemForMenu || !targetMoveFolder) return;
    const item = selectedItemForMenu;
    try {
      if (item.type === "note") {
        await updateDoc(doc(db, "notes", item.id), { folder: targetMoveFolder });
      } else if (item.type === "link") {
        const links = trip?.links || [];
        const updated = links.map((l) => (l.id === item.id ? { ...l, folder: targetMoveFolder } : l));
        await updateDoc(doc(db, "trips", tripId), { links: updated });
      } else if (item.type === "doc") {
        await updateDoc(doc(db, `trips/${tripId}/documents`, item.id), { folder: targetMoveFolder });
      }
      setMoveModalOpen(false);
      setItemMenuAnchor(null);
      setSnackbar({ open: true, message: `Moved to "${targetMoveFolder}"` });
    } catch (err) {
      console.error(err);
      setSnackbar({ open: true, message: "Failed to move item." });
    }
  };

  // Filter items if searching or inside active folder
  const activeItems = useMemo(() => {
    if (!activeFolder) return [];
    let items = folderContents[activeFolder] || [];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      items = items.filter(
        (it) =>
          it.title.toLowerCase().includes(q) ||
          (it.content && it.content.toLowerCase().includes(q)) ||
          (it.url && it.url.toLowerCase().includes(q))
      );
    }
    return items;
  }, [activeFolder, folderContents, searchQuery]);

  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2, sm: 2.5 },
        borderRadius: { xs: 4, sm: 5 },
        minWidth: 0,
        bgcolor: isDark
          ? "linear-gradient(135deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.015) 100%)"
          : "linear-gradient(135deg, rgba(0,0,0,0.015) 0%, rgba(0,0,0,0.005) 100%)",
        border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.06)",
        backdropFilter: "blur(20px)",
        boxShadow: isDark ? "0 8px 30px rgba(0,0,0,0.3)" : "0 8px 30px rgba(0,0,0,0.03)",
        position: "relative",
      }}
    >
      {/* ── Top Header Bar ── */}
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2, flexWrap: "wrap", gap: 1 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          {activeFolder ? (
            <IconButton
              size="small"
              onClick={() => setActiveFolder(null)}
              sx={{
                bgcolor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.04)",
                "&:hover": { bgcolor: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)" },
              }}
            >
              <ArrowBackIcon fontSize="small" />
            </IconButton>
          ) : (
            <FolderOpenIcon sx={{ color: isDark ? "#60a5fa" : "#2563eb", fontSize: 22 }} />
          )}

          <Typography variant="subtitle1" fontWeight={800} sx={{ letterSpacing: "-0.01em" }}>
            {activeFolder ? `📁 ${activeFolder}` : "Trip Resources & Vault"}
          </Typography>

          {activeFolder && (
            <Chip
              size="small"
              label={`${activeItems.length} items`}
              sx={{
                height: 20,
                fontSize: "0.68rem",
                fontWeight: 700,
                bgcolor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.05)",
              }}
            />
          )}
        </Box>

        {/* Action Buttons: New Folder, Add Resource, Generate Note */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
          <Button
            size="small"
            variant="outlined"
            onClick={() => setCreateFolderModalOpen(true)}
            startIcon={<CreateNewFolderOutlinedIcon sx={{ fontSize: "14px !important" }} />}
            sx={{
              borderRadius: 5,
              fontSize: "0.7rem",
              textTransform: "none",
              fontWeight: 700,
              py: 0.5,
              px: 1.2,
              borderColor: isDark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.1)",
              color: isDark ? "#ffffff" : "#0f172a",
            }}
          >
            + New Folder
          </Button>

          <Button
            size="small"
            variant="outlined"
            onClick={() => setAddLinkModalOpen(true)}
            startIcon={<LinkIcon sx={{ fontSize: "14px !important" }} />}
            sx={{
              borderRadius: 5,
              fontSize: "0.7rem",
              textTransform: "none",
              fontWeight: 700,
              py: 0.5,
              px: 1.2,
              borderColor: isDark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.1)",
              color: isDark ? "#ffffff" : "#0f172a",
            }}
          >
            + Link
          </Button>

          <Button
            size="small"
            variant="outlined"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            startIcon={isUploading ? <CircularProgress size={12} /> : <UploadFileIcon sx={{ fontSize: "14px !important" }} />}
            sx={{
              borderRadius: 5,
              fontSize: "0.7rem",
              textTransform: "none",
              fontWeight: 700,
              py: 0.5,
              px: 1.2,
              borderColor: isDark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.1)",
              color: isDark ? "#ffffff" : "#0f172a",
            }}
          >
            + Upload PDF
          </Button>

          <Button
            size="small"
            variant="outlined"
            onClick={() =>
              navigate(
                `/notes/new/workspace?tripId=${tripId}&tripTitle=${encodeURIComponent(
                  trip?.name || trip?.tripName || trip?.destination || "Trip"
                )}${activeFolder ? `&folder=${encodeURIComponent(activeFolder)}` : ""}`
              )
            }
            startIcon={<StickyNote2OutlinedIcon sx={{ fontSize: "14px !important" }} />}
            sx={{
              borderRadius: 5,
              fontSize: "0.7rem",
              textTransform: "none",
              fontWeight: 700,
              py: 0.5,
              px: 1.2,
              borderColor: isDark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.1)",
              color: isDark ? "#ffffff" : "#0f172a",
            }}
          >
            + Note
          </Button>

          <Button
            size="small"
            variant="contained"
            onClick={() =>
              navigate(
                `/notes/new/workspace?tripId=${tripId}&tripTitle=${encodeURIComponent(
                  trip?.name || trip?.tripName || trip?.destination || "Trip"
                )}${activeFolder ? `&folder=${encodeURIComponent(activeFolder)}` : ""}&autoImport=all`
              )
            }
            startIcon={<AutoAwesomeIcon sx={{ fontSize: "14px !important" }} />}
            sx={{
              borderRadius: 5,
              fontSize: "0.7rem",
              textTransform: "none",
              fontWeight: 700,
              py: 0.5,
              px: 1.2,
              bgcolor: isDark ? "#3b82f6" : "#2563eb",
              color: "#ffffff",
              boxShadow: "none",
              "&:hover": { bgcolor: isDark ? "#2563eb" : "#1d4ed8" },
            }}
          >
            Generate Note
          </Button>

          {/* Hidden File Input for PDF/Doc Upload */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            style={{ display: "none" }}
            accept=".pdf,.doc,.docx,.txt,.csv,.jpg,.jpeg,.png"
          />
        </Box>
      </Box>

      {/* ── Search Input Bar ── */}
      <Box sx={{ mb: 2 }}>
        <TextField
          size="small"
          placeholder={activeFolder ? `Search in ${activeFolder}...` : "Search across docs, notes, links and files..."}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          fullWidth
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: 18, color: "text.secondary" }} />
              </InputAdornment>
            ),
            sx: {
              borderRadius: 4,
              fontSize: "0.82rem",
              bgcolor: isDark ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.02)",
              border: isDark ? "1px solid rgba(255,255,255,0.08)" : "1px solid rgba(0,0,0,0.06)",
              "& fieldset": { border: "none" },
            },
          }}
        />
      </Box>

      {/* ════════════════════════════════════════════════════════════════
          VIEW A: ROOT VIEW - ALL FOLDERS IN A SLEEK GRID
          ════════════════════════════════════════════════════════════════ */}
      {!activeFolder ? (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(2, minmax(0, 1fr))",
              sm: "repeat(3, minmax(0, 1fr))",
              md: "repeat(4, minmax(0, 1fr))",
            },
            gap: 1.5,
          }}
        >
          {allFolderNames.map((folderName) => {
            const meta = getFolderMeta(folderName);
            const items = folderContents[folderName] || [];
            const isCustom = customFolders.includes(folderName);

            return (
              <Paper
                key={folderName}
                elevation={0}
                onClick={() => setActiveFolder(folderName)}
                sx={{
                  p: 1.8,
                  borderRadius: 4,
                  cursor: "pointer",
                  bgcolor: isDark ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.9)",
                  border: isDark ? "1px solid rgba(255,255,255,0.07)" : "1px solid rgba(0,0,0,0.06)",
                  transition: "all 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
                  position: "relative",
                  overflow: "hidden",
                  "&:hover": {
                    transform: "translateY(-3px)",
                    borderColor: meta.accent,
                    boxShadow: isDark
                      ? `0 10px 25px -5px ${meta.accent}33`
                      : `0 10px 25px -5px rgba(0,0,0,0.08)`,
                  },
                }}
              >
                {/* Folder Top Row with Icon and Menu */}
                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: 1.2 }}>
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: 3,
                      display: "grid",
                      placeItems: "center",
                      bgcolor: meta.bg,
                    }}
                  >
                    {meta.icon}
                  </Box>

                  {isCustom && (
                    <IconButton
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFolderForMenu(folderName);
                        setFolderMenuAnchor(e.currentTarget);
                      }}
                      sx={{ opacity: 0.6, "&:hover": { opacity: 1 } }}
                    >
                      <MoreVertIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  )}
                </Box>

                {/* Folder Title & Count */}
                <Typography
                  variant="subtitle2"
                  fontWeight={800}
                  noWrap
                  sx={{
                    fontSize: "0.88rem",
                    color: isDark ? "#ffffff" : "#0f172a",
                    letterSpacing: "-0.01em",
                  }}
                >
                  {folderName}
                </Typography>

                <Typography
                  variant="caption"
                  sx={{
                    color: "text.secondary",
                    fontSize: "0.72rem",
                    fontWeight: 600,
                    display: "block",
                    mt: 0.3,
                  }}
                >
                  {items.length} {items.length === 1 ? "item" : "items"}
                </Typography>
              </Paper>
            );
          })}
        </Box>
      ) : (
        /* ════════════════════════════════════════════════════════════════
           VIEW B: INSIDE ACTIVE FOLDER - LIST OF ITEMS
           ════════════════════════════════════════════════════════════════ */
        <Box>
          {activeItems.length === 0 ? (
            <Box sx={{ py: 6, textAlign: "center", opacity: 0.7 }}>
              <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5 }}>
                {searchQuery ? "No matching items in this folder" : "This folder is empty"}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Use "+ Link", "+ Upload PDF", or create a note to populate this folder.
              </Typography>
            </Box>
          ) : (
            <Stack spacing={1} sx={{ maxHeight: 380, overflowY: "auto", pr: 0.5 }}>
              {activeItems.map((item) => {
                const isNote = item.type === "note";
                const isLink = item.type === "link";
                const isDoc = item.type === "doc";
                const isPhoto = item.type === "photo";

                // URL specific icon
                let linkEmoji = "🔗";
                if (isLink) {
                  const lower = (item.url || "").toLowerCase();
                  if (lower.includes("youtube.com") || lower.includes("youtu.be")) linkEmoji = "▶️";
                  else if (lower.includes("maps.google.com") || lower.includes("goo.gl/maps")) linkEmoji = "🗺️";
                  else if (lower.includes("drive.google.com")) linkEmoji = "📁";
                }

                return (
                  <Paper
                    key={item.id}
                    elevation={0}
                    onClick={() => {
                      if (isNote) navigate(`/notes/${item.id}/workspace`);
                      else if (isLink && item.url) window.open(item.url, "_blank");
                      else if (isDoc && item.url) window.open(item.url, "_blank");
                    }}
                    sx={{
                      p: 1.5,
                      borderRadius: 3.5,
                      cursor: "pointer",
                      bgcolor: isDark ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.85)",
                      border: isDark ? "1px solid rgba(255,255,255,0.06)" : "1px solid rgba(0,0,0,0.05)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1.5,
                      transition: "all 0.18s ease",
                      "&:hover": {
                        bgcolor: isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.03)",
                        borderColor: isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.1)",
                        transform: "translateY(-1px)",
                      },
                    }}
                  >
                    {/* Left: Type Icon + Title + Snippet/URL */}
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0, flex: 1 }}>
                      <Box
                        sx={{
                          width: 36,
                          height: 36,
                          borderRadius: 2.5,
                          display: "grid",
                          placeItems: "center",
                          fontSize: isLink ? "1.2rem" : "inherit",
                          bgcolor: isNote
                            ? (isDark ? "rgba(59, 130, 246, 0.2)" : "rgba(37, 99, 235, 0.1)")
                            : isDoc
                            ? (isDark ? "rgba(239, 68, 68, 0.2)" : "rgba(239, 68, 68, 0.1)")
                            : isPhoto
                            ? (isDark ? "rgba(168, 85, 247, 0.2)" : "rgba(168, 85, 247, 0.1)")
                            : (isDark ? "rgba(16, 185, 129, 0.2)" : "rgba(16, 185, 129, 0.1)"),
                          color: isNote
                            ? "#60a5fa"
                            : isDoc
                            ? "#f87171"
                            : isPhoto
                            ? "#c084fc"
                            : "#34d399",
                          flexShrink: 0,
                        }}
                      >
                        {isNote && <StickyNote2OutlinedIcon sx={{ fontSize: 19 }} />}
                        {isLink && <span>{linkEmoji}</span>}
                        {isDoc && <PictureAsPdfOutlinedIcon sx={{ fontSize: 19 }} />}
                        {isPhoto && <ImageOutlinedIcon sx={{ fontSize: 19 }} />}
                      </Box>

                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography
                          variant="subtitle2"
                          fontWeight={700}
                          noWrap
                          sx={{
                            fontSize: "0.85rem",
                            color: isDark ? "#ffffff" : "#0f172a",
                          }}
                        >
                          {item.title}
                        </Typography>

                        <Typography
                          variant="caption"
                          sx={{
                            color: "text.secondary",
                            fontSize: "0.72rem",
                            display: "block",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {isNote && (item.content ? item.content.slice(0, 70).replace(/[#*`]/g, "") : "Empty note")}
                          {isLink && (item.url ? item.url.replace(/^https?:\/\//, "") : "")}
                          {isDoc && (item.size ? `${(item.size / 1024).toFixed(0)} KB • PDF Document` : "PDF Document")}
                          {isPhoto && "Photo Media"}
                        </Typography>
                      </Box>
                    </Box>

                    {/* Right Action Menu */}
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                      {item.url && (
                        <Tooltip title="Open in new tab">
                          <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              window.open(item.url, "_blank");
                            }}
                            sx={{ opacity: 0.7, "&:hover": { opacity: 1 } }}
                          >
                            <OpenInNewIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </Tooltip>
                      )}

                      <IconButton
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedItemForMenu(item);
                          setTargetMoveFolder(item.folder || "Notes");
                          setItemMenuAnchor(e.currentTarget);
                        }}
                        sx={{ opacity: 0.7, "&:hover": { opacity: 1 } }}
                      >
                        <MoreVertIcon sx={{ fontSize: 17 }} />
                      </IconButton>
                    </Box>
                  </Paper>
                );
              })}
            </Stack>
          )}
        </Box>
      )}

      {/* ── Context Menu for Items (Move, Copy, Delete) ── */}
      <Menu
        anchorEl={itemMenuAnchor}
        open={Boolean(itemMenuAnchor)}
        onClose={() => setItemMenuAnchor(null)}
        PaperProps={{
          sx: {
            borderRadius: 3,
            minWidth: 160,
            bgcolor: isDark ? "rgba(24, 26, 32, 0.95)" : "rgba(255, 255, 255, 0.95)",
            backdropFilter: "blur(20px)",
          },
        }}
      >
        <MenuItem
          onClick={() => {
            setMoveModalOpen(true);
            setItemMenuAnchor(null);
          }}
        >
          <ListItemIcon>
            <DriveFileMoveOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Move to Folder..." primaryTypographyProps={{ fontSize: "0.82rem", fontWeight: 600 }} />
        </MenuItem>

        {selectedItemForMenu?.url && (
          <MenuItem
            onClick={() => {
              navigator.clipboard?.writeText(selectedItemForMenu.url);
              setSnackbar({ open: true, message: "URL copied to clipboard!" });
              setItemMenuAnchor(null);
            }}
          >
            <ListItemIcon>
              <ContentCopyIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText primary="Copy Link" primaryTypographyProps={{ fontSize: "0.82rem", fontWeight: 600 }} />
          </MenuItem>
        )}

        <Divider sx={{ my: 0.5 }} />

        <MenuItem
          onClick={() => {
            if (selectedItemForMenu?.type === "link") {
              handleDeleteLink(selectedItemForMenu.id);
            } else if (selectedItemForMenu?.type === "doc") {
              handleDeleteDoc(selectedItemForMenu.id);
            } else if (selectedItemForMenu?.type === "note") {
              // Unlink note from trip
              updateDoc(doc(db, "notes", selectedItemForMenu.id), { tripId: null, tripTitle: null })
                .then(() => setSnackbar({ open: true, message: "Note unlinked from trip." }))
                .catch(() => setSnackbar({ open: true, message: "Could not unlink note." }));
              setItemMenuAnchor(null);
            }
          }}
          sx={{ color: "error.main" }}
        >
          <ListItemIcon sx={{ color: "error.main" }}>
            <DeleteOutlineIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary={selectedItemForMenu?.type === "note" ? "Unlink from Trip" : "Delete"}
            primaryTypographyProps={{ fontSize: "0.82rem", fontWeight: 600 }}
          />
        </MenuItem>
      </Menu>

      {/* ── Context Menu for Custom Folders (Delete Folder) ── */}
      <Menu
        anchorEl={folderMenuAnchor}
        open={Boolean(folderMenuAnchor)}
        onClose={() => setFolderMenuAnchor(null)}
        PaperProps={{
          sx: {
            borderRadius: 3,
            minWidth: 150,
            bgcolor: isDark ? "rgba(24, 26, 32, 0.95)" : "rgba(255, 255, 255, 0.95)",
            backdropFilter: "blur(20px)",
          },
        }}
      >
        <MenuItem
          onClick={() => handleDeleteFolder(selectedFolderForMenu)}
          sx={{ color: "error.main" }}
        >
          <ListItemIcon sx={{ color: "error.main" }}>
            <DeleteOutlineIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Delete Folder" primaryTypographyProps={{ fontSize: "0.82rem", fontWeight: 600 }} />
        </MenuItem>
      </Menu>

      {/* ── Dialog: Create New Folder ── */}
      <Dialog
        open={createFolderModalOpen}
        onClose={() => setCreateFolderModalOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 4.5,
            p: 1.5,
            bgcolor: isDark ? "rgba(24, 26, 32, 0.95)" : "rgba(255, 255, 255, 0.98)",
            backdropFilter: "blur(24px)",
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 800, fontSize: "1.05rem" }}>Create New Folder</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 2 }}>
            Organize hotel bookings, flight tickets, day itineraries, and shared resources in custom folders.
          </Typography>
          <TextField
            autoFocus
            fullWidth
            size="small"
            placeholder="e.g. Hotel & Stays, Flight Passes"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleCreateFolder();
            }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setCreateFolderModalOpen(false)} sx={{ textTransform: "none", fontWeight: 600 }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleCreateFolder}
            sx={{ textTransform: "none", borderRadius: 3, fontWeight: 700 }}
          >
            Create Folder
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Dialog: Add Link with Folder Selector ── */}
      <Dialog
        open={addLinkModalOpen}
        onClose={() => setAddLinkModalOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 4.5,
            p: 1.5,
            bgcolor: isDark ? "rgba(24, 26, 32, 0.95)" : "rgba(255, 255, 255, 0.98)",
            backdropFilter: "blur(24px)",
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 800, fontSize: "1.05rem" }}>Add Shared Link</DialogTitle>
        <DialogContent sx={{ pt: 1, display: "flex", flexDirection: "column", gap: 2 }}>
          <TextField
            fullWidth
            size="small"
            label="Link Title / Description"
            placeholder="e.g. Hotel Booking Confirmation"
            value={newLinkData.title}
            onChange={(e) => setNewLinkData((prev) => ({ ...prev, title: e.target.value }))}
          />

          <TextField
            fullWidth
            size="small"
            label="URL Address"
            placeholder="https://..."
            value={newLinkData.url}
            onChange={(e) => setNewLinkData((prev) => ({ ...prev, url: e.target.value }))}
          />

          <TextField
            select
            fullWidth
            size="small"
            label="Assign to Folder"
            value={newLinkData.folder || activeFolder || "Links"}
            onChange={(e) => setNewLinkData((prev) => ({ ...prev, folder: e.target.value }))}
            SelectProps={{ native: true }}
          >
            {allFolderNames.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setAddLinkModalOpen(false)} sx={{ textTransform: "none", fontWeight: 600 }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleAddLink}
            sx={{ textTransform: "none", borderRadius: 3, fontWeight: 700 }}
          >
            Save Link
          </Button>
        </DialogActions>
      </Dialog>

      {/* ── Dialog: Move Item to Folder ── */}
      <Dialog
        open={moveModalOpen}
        onClose={() => setMoveModalOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 4.5,
            p: 1.5,
            bgcolor: isDark ? "rgba(24, 26, 32, 0.95)" : "rgba(255, 255, 255, 0.98)",
            backdropFilter: "blur(24px)",
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 800, fontSize: "1.05rem" }}>Move to Folder</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          <Typography variant="body2" sx={{ mb: 2 }}>
            Move <b>"{selectedItemForMenu?.title}"</b> to:
          </Typography>

          <TextField
            select
            fullWidth
            size="small"
            value={targetMoveFolder}
            onChange={(e) => setTargetMoveFolder(e.target.value)}
            SelectProps={{ native: true }}
          >
            {allFolderNames.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </TextField>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setMoveModalOpen(false)} sx={{ textTransform: "none", fontWeight: 600 }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleExecuteMove}
            sx={{ textTransform: "none", borderRadius: 3, fontWeight: 700 }}
          >
            Move
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
};

export default TripResourcesVault;
