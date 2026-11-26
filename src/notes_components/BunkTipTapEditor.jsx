// src/notes_components/BunkTipTapEditor.jsx
import React, { useEffect, useRef, useState, useCallback } from "react";
import { useEditor, EditorContent, NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "tiptap-markdown";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import Placeholder from "@tiptap/extension-placeholder";
import Link from "@tiptap/extension-link";
import { Node, mergeAttributes, Extension } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { Table, TableRow, TableHeader, TableCell } from "@tiptap/extension-table";
import { TextStyle, Color, FontFamily, FontSize } from "@tiptap/extension-text-style";
import { Box, Typography, Button, CircularProgress, Tooltip, IconButton, Popover } from "@mui/material";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import FormatAlignLeftIcon from "@mui/icons-material/FormatAlignLeft";
import FormatAlignCenterIcon from "@mui/icons-material/FormatAlignCenter";
import FormatAlignRightIcon from "@mui/icons-material/FormatAlignRight";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import FormatBoldIcon from "@mui/icons-material/FormatBold";
import FormatItalicIcon from "@mui/icons-material/FormatItalic";
import FormatUnderlinedIcon from "@mui/icons-material/FormatUnderlined";
import FormatStrikethroughIcon from "@mui/icons-material/FormatStrikethrough";
import CodeIcon from "@mui/icons-material/Code";
import FormatQuoteIcon from "@mui/icons-material/FormatQuote";
import CheckBoxOutlinedIcon from "@mui/icons-material/CheckBoxOutlined";
import FormatColorTextIcon from "@mui/icons-material/FormatColorText";
import LinkIcon from "@mui/icons-material/Link";
import TableChartOutlinedIcon from "@mui/icons-material/TableChartOutlined";
import AddIcon from "@mui/icons-material/Add";
import TableRowsOutlinedIcon from "@mui/icons-material/TableRowsOutlined";
import ViewColumnOutlinedIcon from "@mui/icons-material/ViewColumnOutlined";
import katex from "katex";
import "katex/dist/katex.min.css";

export const FONT_MAP = {
  sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  serif: "Georgia, Cambria, 'Times New Roman', Times, serif",
  dyslexic: "'OpenDyslexic', 'Comic Sans MS', cursive, sans-serif",
  monospace: "'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace",
};

/**
 * Custom TextStyle with markdown serializer support for inline HTML spans
 */
export const CustomTextStyle = TextStyle.extend({
  addStorage() {
    return {
      markdown: {
        serialize: {
          open(_state, mark) {
            const styles = [];
            if (mark.attrs.color) styles.push(`color: ${mark.attrs.color}`);
            if (mark.attrs.fontSize) styles.push(`font-size: ${mark.attrs.fontSize}`);
            if (mark.attrs.fontFamily) styles.push(`font-family: ${mark.attrs.fontFamily}`);
            return styles.length ? `<span style="${styles.join("; ")}">` : "";
          },
          close(_state, mark) {
            const hasStyle = mark.attrs.color || mark.attrs.fontSize || mark.attrs.fontFamily;
            return hasStyle ? "</span>" : "";
          },
        },
      },
    };
  },
});

/**
 * Helper to apply styling either to highlighted selection or to the current line/block
 */
export const applyToSelectionOrLine = (editor, callback) => {
  if (!editor) return;
  const { selection } = editor.state;
  if (selection.empty) {
    const { $from } = selection;
    const start = $from.start();
    const end = $from.end();
    if (start < end) {
      editor.commands.setTextSelection({ from: start, to: end });
    }
  }
  callback(editor.chain().focus()).run();
};

/**
 * Compress and convert file to base64 JPEG string
 * Keeps image quality crisp while keeping file size small (~30KB-90KB)
 * so it fits safely within Firestore document limits.
 */
export const compressFileToBase64 = (file, maxWidth = 1100, quality = 0.82) => {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("File is not an image"));
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new window.Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        const base64 = canvas.toDataURL("image/jpeg", quality);
        resolve(base64);
      };
      img.onerror = () => resolve(e.target.result);
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

/**
 * Custom React NodeView for Resizable & Draggable Images
 */
const ResizableImageComponent = ({ node, updateAttributes, selected, deleteNode }) => {
  const { src, alt, width, align } = node.attrs;
  const [currentWidth, setCurrentWidth] = useState(width || "100%");
  const [isResizing, setIsResizing] = useState(false);
  const imgRef = useRef(null);

  useEffect(() => {
    setCurrentWidth(width || "100%");
  }, [width]);

  const handleMouseDown = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizing(true);
    const startX = e.clientX;
    const startWidth = imgRef.current ? imgRef.current.clientWidth : 400;

    const handleMouseMove = (moveEvent) => {
      const diffX = moveEvent.clientX - startX;
      const newWidth = Math.max(120, Math.min(1100, startWidth + diffX));
      setCurrentWidth(`${newWidth}px`);
    };

    const handleMouseUp = (upEvent) => {
      setIsResizing(false);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      const diffX = upEvent.clientX - startX;
      const finalWidth = Math.max(120, Math.min(1100, startWidth + diffX));
      updateAttributes({ width: `${finalWidth}px` });
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
  };

  const justify =
    align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center";

  return (
    <NodeViewWrapper
      className="bunk-resizable-image-wrapper"
      style={{
        display: "flex",
        justifyContent: justify,
        margin: "18px 0",
        position: "relative",
      }}
    >
      <div
        style={{
          position: "relative",
          display: "inline-block",
          maxWidth: "100%",
          width: currentWidth,
        }}
      >
        <img
          ref={imgRef}
          src={src}
          alt={alt || "Note image"}
          draggable="true"
          data-drag-handle
          style={{
            width: "100%",
            height: "auto",
            display: "block",
            borderRadius: 6,
            boxShadow: selected
              ? "0 0 0 3px #38bdf8, 0 8px 30px rgba(0,0,0,0.3)"
              : "0 8px 24px rgba(0,0,0,0.12)",
            cursor: "grab",
            transition: isResizing ? "none" : "box-shadow 0.2s ease",
          }}
        />

        {/* Selection & Alignment Action Toolbar */}
        {selected && (
          <div
            style={{
              position: "absolute",
              top: 8,
              left: "50%",
              transform: "translateX(-50%)",
              display: "flex",
              alignItems: "center",
              gap: 4,
              backgroundColor: "#2020209a",
              backdropFilter: "blur(15px)",
              padding: "4px",
              borderRadius: '40px',
              boxShadow: "0 4px 16px rgba(0,0,0,0.3)",
              zIndex: 30,
            }}
          >
            <IconButton
              size="small"
              onClick={() => updateAttributes({ align: "left" })}
              sx={{ color: align === "left" ? "#ffffff" : "#d3d3d3b8", backgroundColor: align === "left" ? "#ffffff10" : "transparent", p: 0.5 }}
            >
              <FormatAlignLeftIcon sx={{ fontSize: 16 }} />
            </IconButton>
            <IconButton
              size="small"
              onClick={() => updateAttributes({ align: "center" })}
              sx={{ color: align === "center" ? "#ffffff" : "#d3d3d3b8", backgroundColor: align === "center" ? "#ffffff10" : "transparent", p: 0.5 }}
            >
              <FormatAlignCenterIcon sx={{ fontSize: 16 }} />
            </IconButton>
            <IconButton
              size="small"
              onClick={() => updateAttributes({ align: "right" })}
              sx={{ color: align === "right" ? "#ffffff" : "#d3d3d3b8", backgroundColor: align === "right" ? "#ffffff10" : "transparent", p: 0.5 }}
            >
              <FormatAlignRightIcon sx={{ fontSize: 16 }} />
            </IconButton>
            <IconButton
              size="small"
              onClick={deleteNode}
              sx={{ color: "#ef4444", backgroundColor: "#ff20201b", p: 0.5, ml: 0.5 }}
            >
              <DeleteOutlineIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </div>
        )}

        {/* Bottom-Right Corner Drag Resize Handle */}
        <div
          onMouseDown={handleMouseDown}
          title="Drag to resize image size"
          style={{
            position: "absolute",
            right: -6,
            bottom: -6,
            width: 12,
            height: 12,
            borderRadius: '50px',
            background: "#38bdf8",
            border: "2px solid #ffffff",
            cursor: "nwse-resize",
            zIndex: 25,
            boxShadow: "0 2px 6px rgba(0,0,0,0.4)",
          }}
        />
      </div>
    </NodeViewWrapper>
  );
};

/**
 * Resizable & Draggable Image Node Definition
 */
const ResizableImage = Node.create({
  name: "image",
  group: "block",
  inline: false,
  draggable: true,
  selectable: true,

  addAttributes() {
    return {
      src: {
        default: null,
      },
      alt: {
        default: null,
      },
      width: {
        default: "100%",
        parseHTML: (el) => el.getAttribute("width") || el.style.width || "100%",
        renderHTML: (attrs) => ({
          width: attrs.width,
          style: `width: ${attrs.width}; max-width: 100%;`,
        }),
      },
      align: {
        default: "center",
        parseHTML: (el) => el.getAttribute("data-align") || "center",
        renderHTML: (attrs) => ({
          "data-align": attrs.align,
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "img[src]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["img", mergeAttributes(HTMLAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ResizableImageComponent);
  },

  addCommands() {
    return {
      setImage:
        (options) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: options,
          });
        },
    };
  },

  addStorage() {
    return {
      markdown: {
        serialize(state, node) {
          const { src, alt, width, align } = node.attrs;
          if ((width && width !== "100%") || (align && align !== "center")) {
            state.write(
              `<img src="${src || ""}" alt="${alt || ""}" width="${width || "100%"}" data-align="${align || "center"}" />`
            );
          } else {
            state.write(`![${alt || ""}](${src || ""})`);
          }
          state.closeBlock(node);
        },
        parse: {
          // Handled by markdown-it and parseHTML
        },
      },
    };
  },
});

/**
 * KaTeX Live Formula Decoration Extension for TipTap
 * Automatically renders KaTeX formulas inside the editor
 */
const KaTeXMathExtension = Extension.create({
  name: "katexMathDecorations",
  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          decorations(state) {
            const decos = [];
            const doc = state.doc;
            doc.descendants((node, pos) => {
              if (node.isText && node.text) {
                const text = node.text;
                // Match $$block$$ or $inline$
                const regex = /\$\$([\s\S]+?)\$\$|\$([^$\n]+)\$/g;
                let match;
                while ((match = regex.exec(text)) !== null) {
                  const isBlock = Boolean(match[1]);
                  const mathText = match[1] || match[2];
                  if (!mathText.trim()) continue;

                  const endPos = pos + match.index + match[0].length;
                  const span = document.createElement("span");
                  span.className = "bunk-tiptap-katex-badge";
                  span.style.margin = "0 4px";
                  span.style.padding = "2px 6px";
                  span.style.borderRadius = "6px";
                  span.style.backgroundColor = "rgba(56, 189, 248, 0.12)";
                  span.style.display = isBlock ? "block" : "inline-block";
                  span.style.cursor = "default";

                  try {
                    span.innerHTML = katex.renderToString(mathText.trim(), {
                      displayMode: isBlock,
                      throwOnError: false,
                    });
                  } catch (e) {
                    span.textContent = match[0];
                  }

                  decos.push(Decoration.widget(endPos, span, { side: 1 }));
                }
              }
            });
            return DecorationSet.create(doc, decos);
          },
        },
      }),
    ];
  },
});

export const BunkTipTapEditor = ({
  initialContent = "",
  onChange = null,
  onSelectionUpdate = null,
  isDark = true,
  placeholder = "Start writing your note... Type '## ' for heading, '**bold**', '- [ ] ' for tasks, or paste images...",
  readOnly = false,
  editorRef = null,
  minHeight = "45vh",
  selectionTripAction = null,
  onQuickAddTrip = null,
  sx = {},
}) => {
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const lastEmittedRef = useRef(initialContent || "");
  const isFirstRender = useRef(true);
  const editorRefInternal = useRef(null);
  const containerBoxRef = useRef(null);

  // Floating Selection Text Editor Pill state
  const [bubblePos, setBubblePos] = useState(null);
  const [bubbleColorAnchor, setBubbleColorAnchor] = useState(null);

  // Floating Table Action Pill state
  const [tablePos, setTablePos] = useState(null);
  const [isInsideTable, setIsInsideTable] = useState(false);

  // Table Border Hover State (for inline '+' on table row/col borders)
  const [hoveredBorder, setHoveredBorder] = useState(null);

  // Link Hover Preview state
  const [linkHover, setLinkHover] = useState({
    open: false,
    anchorEl: null,
    url: "",
    domain: "",
  });

  const uploadAndInsertImage = useCallback(async (file, editorInstance) => {
    if (!file || !file.type.startsWith("image/")) return;
    try {
      setIsProcessingImage(true);
      // Convert to compressed base64 string directly
      const base64String = await compressFileToBase64(file);

      const targetEditor = editorInstance || editorRefInternal.current;
      if (targetEditor) {
        targetEditor
          .chain()
          .focus()
          .setImage({ src: base64String, alt: file.name || "Pasted image" })
          .run();
      }
    } catch (err) {
      console.error("TipTap base64 image processing failed:", err);
    } finally {
      setIsProcessingImage(false);
    }
  }, []);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3, 4],
        },
        codeBlock: {
          HTMLAttributes: {
            class: "bunk-code-block",
          },
        },
        bulletList: {
          keepMarks: true,
          keepAttributes: false,
        },
        orderedList: {
          keepMarks: true,
          keepAttributes: false,
        },
        link: false,
      }),
      Table.configure({
        resizable: true,
        HTMLAttributes: {
          class: "bunk-editor-table",
        },
      }),
      TableRow,
      TableHeader,
      TableCell,
      TaskList.configure({
        HTMLAttributes: {
          class: "bunk-task-list",
        },
      }),
      TaskItem.configure({
        nested: true,
        HTMLAttributes: {
          class: "bunk-task-item",
        },
      }),
      Placeholder.configure({
        placeholder,
        emptyEditorClass: "is-editor-empty",
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          class: "bunk-link",
        },
      }),
      CustomTextStyle,
      Color,
      FontFamily,
      FontSize,
      ResizableImage,
      KaTeXMathExtension,
      Markdown.configure({
        html: true,
        tightLists: true,
        bulletListMarker: "-",
        linkify: true,
        breaks: false,
        transformPastedText: true,
        transformCopiedText: true,
      }),
    ],
    content: initialContent || "",
    editable: !readOnly,
    editorProps: {
      handlePaste: (view, event) => {
        const items = event.clipboardData?.items;
        if (!items) return false;
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.indexOf("image") !== -1) {
            const file = items[i].getAsFile();
            if (file) {
              event.preventDefault();
              uploadAndInsertImage(file, editor);
              return true;
            }
          }
        }
        return false;
      },
      handleDrop: (view, event, slice, moved) => {
        if (!moved && event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0]) {
          const file = event.dataTransfer.files[0];
          if (file.type.startsWith("image/")) {
            event.preventDefault();
            uploadAndInsertImage(file, editor);
            return true;
          }
        }
        return false;
      },
      attributes: {
        class: "bunk-tiptap-prosemirror",
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      if (currentEditor && currentEditor.storage?.markdown) {
        const md = currentEditor.storage.markdown.getMarkdown();
        lastEmittedRef.current = md;
        if (onChange) {
          onChange(md);
        }
      }
    },
    onSelectionUpdate: ({ editor: currentEditor }) => {
      if (onSelectionUpdate) {
        onSelectionUpdate(currentEditor);
      }
    },
  });

  // Expose editor instance
  useEffect(() => {
    editorRefInternal.current = editor;
    if (editorRef) {
      editorRef.current = editor;
    }
  }, [editor, editorRef]);

  // Synchronize initialContent externally
  useEffect(() => {
    if (!editor) return;
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (initialContent !== undefined && initialContent !== lastEmittedRef.current) {
      lastEmittedRef.current = initialContent;
      editor.commands.setContent(initialContent || "");
    }
  }, [initialContent, editor]);

  // Update editable status
  useEffect(() => {
    if (editor && editor.isEditable !== !readOnly) {
      editor.setEditable(!readOnly);
    }
  }, [readOnly, editor]);

  // Link Hover Preview Event Listeners on editor DOM
  useEffect(() => {
    if (!editor) return;
    const dom = editor.view.dom;

    const handleMouseOver = (e) => {
      const linkEl = e.target.closest("a.bunk-link");
      if (linkEl && linkEl.href) {
        let domain = "";
        try {
          domain = new URL(linkEl.href).hostname;
        } catch (err) {
          domain = linkEl.href;
        }
        setLinkHover({
          open: true,
          anchorEl: linkEl,
          url: linkEl.href,
          domain,
        });
      }
    };

    const handleMouseOut = (e) => {
      if (e.relatedTarget && e.relatedTarget.closest(".bunk-link-popover")) {
        return;
      }
      const linkEl = e.target.closest("a.bunk-link");
      if (linkEl) {
        setLinkHover((prev) => ({ ...prev, open: false }));
      }
    };

    dom.addEventListener("mouseover", handleMouseOver);
    dom.addEventListener("mouseout", handleMouseOut);

    return () => {
      dom.removeEventListener("mouseover", handleMouseOver);
      dom.removeEventListener("mouseout", handleMouseOut);
    };
  }, [editor]);

  // Floating Selection Text Editor Pill positioning
  useEffect(() => {
    if (!editor) return;

    const updateBubble = () => {
      if (readOnly) {
        setBubblePos(null);
        return;
      }
      const { selection } = editor.state;
      if (!selection || selection.empty || selection.to <= selection.from) {
        setBubblePos(null);
        return;
      }

      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
        setBubblePos(null);
        return;
      }

      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      const containerRect = containerBoxRef.current?.getBoundingClientRect();

      if (!containerRect || rect.width === 0) {
        setBubblePos(null);
        return;
      }

      // Check if selection is above threshold
      const isAbove = (rect.top - containerRect.top) > 52;
      const top = isAbove ? (rect.top - containerRect.top - 46) : (rect.bottom - containerRect.top + 8);
      const left = rect.left - containerRect.left + (rect.width / 2);

      // Clamp left within container bounds
      const minLeft = 140;
      const maxLeft = Math.max(minLeft, containerRect.width - 140);
      const clampedLeft = Math.min(Math.max(minLeft, left), maxLeft);

      setBubblePos({
        top: Math.max(0, top),
        left: clampedLeft,
      });
    };

    editor.on("selectionUpdate", updateBubble);

    return () => {
      editor.off("selectionUpdate", updateBubble);
    };
  }, [editor, readOnly]);

  // Floating Table Action Pill positioning
  useEffect(() => {
    if (!editor) return;

    const updateTablePos = () => {
      if (readOnly || !editor.isEditable) {
        setTablePos(null);
        setIsInsideTable(false);
        return;
      }

      const isTable = Boolean(editor.isActive("table"));
      setIsInsideTable(isTable);

      if (!isTable) {
        setTablePos(null);
        return;
      }

      try {
        const { $anchor } = editor.state.selection;
        let tableNodePos = null;
        for (let depth = $anchor.depth; depth > 0; depth--) {
          if ($anchor.node(depth).type.name === "table") {
            tableNodePos = $anchor.before(depth);
            break;
          }
        }

        if (tableNodePos !== null && containerBoxRef.current) {
          const tableDom = editor.view.nodeDOM(tableNodePos);
          if (tableDom && tableDom.getBoundingClientRect) {
            const tableRect = tableDom.getBoundingClientRect();
            const containerRect = containerBoxRef.current.getBoundingClientRect();

            const top = tableRect.top - containerRect.top;
            const left = tableRect.left - containerRect.left;

            setTablePos({
              top: Math.max(0, top - 40),
              left: Math.max(0, left),
            });
            return;
          }
        }
      } catch (err) {
        // Fallback
      }
      setTablePos(null);
    };

    editor.on("selectionUpdate", updateTablePos);
    editor.on("transaction", updateTablePos);

    const handleScrollOrResize = () => {
      if (editor.isActive("table")) {
        updateTablePos();
      }
    };
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);

    return () => {
      editor.off("selectionUpdate", updateTablePos);
      editor.off("transaction", updateTablePos);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [editor, readOnly]);

  // Handle Table Border Addition on Click
  const handleBorderAdd = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!hoveredBorder || !editor) return;

    try {
      const pos = editor.view.posAtDOM(hoveredBorder.cell, 0);
      editor.commands.focus();
      editor.commands.setTextSelection(pos);

      if (hoveredBorder.type === "row") {
        if (hoveredBorder.isBefore) {
          editor.chain().focus().addRowBefore().run();
        } else {
          editor.chain().focus().addRowAfter().run();
        }
      } else if (hoveredBorder.type === "column") {
        if (hoveredBorder.isBefore) {
          editor.chain().focus().addColumnBefore().run();
        } else {
          editor.chain().focus().addColumnAfter().run();
        }
      }
    } catch (err) {
      console.error("Border add error:", err);
    }
    setHoveredBorder(null);
  }, [hoveredBorder, editor]);

  // Table Border Hover Detection (rows & columns, inside and outermosts)
  useEffect(() => {
    const container = containerBoxRef.current;
    if (!container || !editor || readOnly) return;

    const handleMouseMove = (e) => {
      if (e.target.closest(".bunk-table-add-border-btn")) return;

      const cell = e.target.closest("td, th");
      const table = e.target.closest("table.bunk-editor-table");

      if (!table || !cell) {
        setHoveredBorder(null);
        return;
      }

      const containerRect = container.getBoundingClientRect();
      const tableRect = table.getBoundingClientRect();
      const cellRect = cell.getBoundingClientRect();
      const row = cell.closest("tr");
      if (!row) return;

      const THRESHOLD = 10;
      const mouseY = e.clientY;
      const mouseX = e.clientX;

      const distToRowTop = Math.abs(mouseY - cellRect.top);
      const distToRowBottom = Math.abs(mouseY - cellRect.bottom);
      const distToColLeft = Math.abs(mouseX - cellRect.left);
      const distToColRight = Math.abs(mouseX - cellRect.right);

      const minDistY = Math.min(distToRowTop, distToRowBottom);
      const minDistX = Math.min(distToColLeft, distToColRight);

      if (minDistY <= THRESHOLD && minDistY <= minDistX) {
        const isTop = distToRowTop <= distToRowBottom;
        const borderY = isTop ? cellRect.top : cellRect.bottom;
        setHoveredBorder({
          type: "row",
          cell,
          isBefore: isTop,
          top: borderY - containerRect.top,
          left: tableRect.left - containerRect.left,
          width: tableRect.width,
        });
      } else if (minDistX <= THRESHOLD) {
        const isLeft = distToColLeft <= distToColRight;
        const borderX = isLeft ? cellRect.left : cellRect.right;
        setHoveredBorder({
          type: "column",
          cell,
          isBefore: isLeft,
          top: tableRect.top - containerRect.top,
          left: borderX - containerRect.left,
          height: tableRect.height,
        });
      } else {
        setHoveredBorder(null);
      }
    };

    const handleMouseLeave = (e) => {
      if (!e.relatedTarget?.closest?.(".bunk-table-add-border-btn")) {
        setHoveredBorder(null);
      }
    };

    container.addEventListener("mousemove", handleMouseMove);
    container.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      container.removeEventListener("mousemove", handleMouseMove);
      container.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [editor, readOnly]);

  return (
    <Box
      ref={containerBoxRef}
      sx={{
        position: "relative",
        width: "100%",
        minHeight,
        fontFamily: FONT_MAP.sans,
        cursor: "text",
        ...sx,
      }}
      onClick={() => {
        if (editor && !editor.isFocused && !readOnly) {
          editor.commands.focus();
        }
      }}
    >
      {/* Uploading / processing base64 image indicator */}
      {isProcessingImage && (
        <Box
          sx={{
            position: "absolute",
            top: 12,
            right: 16,
            zIndex: 50,
            display: "flex",
            alignItems: "center",
            gap: 1,
            px: 1.5,
            py: 0.6,
            borderRadius: 3,
            bgcolor: isDark ? "rgba(24, 24, 27, 0.88)" : "rgba(255, 255, 255, 0.92)",
            backdropFilter: "blur(10px)",
            boxShadow: isDark
              ? "0 4px 14px rgba(0,0,0,0.5)"
              : "0 4px 14px rgba(0,0,0,0.08)",
          }}
        >
          <CircularProgress size={13} color="primary" />
          <Typography
            variant="caption"
            sx={{
              fontWeight: 700,
              fontSize: "0.72rem",
              color: isDark ? "#38bdf8" : "#0284c7",
            }}
          >
            Encoding image to note...
          </Typography>
        </Box>
      )}

      {/* TipTap WYSIWYG Content Styles */}
<Box
  sx={{
    "& .bunk-tiptap-prosemirror": {
      outline: "none",
      minHeight,
      fontFamily: FONT_MAP.sans,
      color: isDark ? "#f3f4f6" : "#111111",
      fontSize: "1.06rem",
      lineHeight: 1.72,
      letterSpacing: "0.005em",
      "& > *:first-of-type": {
        marginTop: 0,
      },
      "& span[style]": {
        display: "inline",
      },
    },

    /* Placeholder */
    "& .bunk-tiptap-prosemirror p.is-editor-empty:first-of-type::before": {
      content: `attr(data-placeholder)`,
      float: "left",
      color: isDark ? "rgba(255, 255, 255, 0.28)" : "rgba(0, 0, 0, 0.32)",
      pointerEvents: "none",
      height: 0,
      fontStyle: "normal",
    },

    /* Headings */
    "& .bunk-tiptap-prosemirror h1": {
      fontSize: { xs: "1.6rem", md: "1.9rem" },
      fontWeight: 900,
      letterSpacing: "-0.03em",
      mt: 2.4,
      mb: 0.8,
      color: isDark ? "#ffffff" : "#000000",
      lineHeight: 1.25,
      scrollMarginTop: "95px",
    },
    "& .bunk-tiptap-prosemirror h2": {
      fontSize: { xs: "1.35rem", md: "1.55rem" },
      fontWeight: 850,
      letterSpacing: "-0.025em",
      mt: 2.1,
      mb: 0.6,
      color: isDark ? "#f5f5f5" : "#111111",
      lineHeight: 1.3,
      scrollMarginTop: "95px",
    },
    "& .bunk-tiptap-prosemirror h3": {
      fontSize: { xs: "1.15rem", md: "1.28rem" },
      fontWeight: 800,
      letterSpacing: "-0.015em",
      mt: 1.7,
      mb: 0.5,
      color: isDark ? "#e5e5e5" : "#222222",
      lineHeight: 1.35,
      scrollMarginTop: "95px",
    },
    "& .bunk-tiptap-prosemirror h4": {
      fontSize: "1.08rem",
      fontWeight: 750,
      mt: 1.4,
      mb: 0.4,
      color: isDark ? "#d4d4d4" : "#333333",
      scrollMarginTop: "95px",
    },

    /* Paragraphs */
    "& .bunk-tiptap-prosemirror p": {
      my: 0.7,
      lineHeight: 1.72,
    },

    /* Bold / Italic / Strike */
    "& .bunk-tiptap-prosemirror strong": {
      fontWeight: 800,
      color: isDark ? "#ffffff" : "#000000",
    },
    "& .bunk-tiptap-prosemirror em": {
      fontStyle: "italic",
    },
    "& .bunk-tiptap-prosemirror s": {
      textDecoration: "line-through",
      opacity: 0.55,
    },

    /* Inline Code (Monochrome Pill) */
    "& .bunk-tiptap-prosemirror code": {
      px: 0.85,
      py: 0.25,
      mx: 0.2,
      borderRadius: 2,
      fontSize: "0.85em",
      fontFamily:
        "'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace",
      background: isDark
        ? "rgba(255, 255, 255, 0.08)"
        : "rgba(0, 0, 0, 0.055)",
      color: isDark ? "#ffffff" : "#000000",
      boxShadow: isDark
        ? "inset 0 1px 1px rgba(255, 255, 255, 0.1)"
        : "inset 0 1px 1px rgba(255, 255, 255, 0.85)",
      border: `0px solid ${
        isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.08)"
      }`,
    },

    /* Code Block (Glassmorphic Dark/Light Surface) */
    "& .bunk-tiptap-prosemirror pre": {
      background: isDark
        ? "rgba(12, 12, 12, 0.78)"
        : "rgba(0, 0, 0, 0.035)",
      backdropFilter: "blur(14px)",
      WebkitBackdropFilter: "blur(14px)",
      borderRadius: 4,
      p: 2,
      my: 1.8,
      overflowX: "auto",
      boxShadow: isDark
        ? "inset 0 1px 2px rgba(255, 255, 255, 0.1), inset 0 -1px 1px rgba(0, 0, 0, 0.25)"
        : "inset 0 1px 1px rgba(255, 255, 255, 0.85), inset 0 -1px 1px rgba(0, 0, 0, 0.06)",
      border: `0px solid ${
        isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(0, 0, 0, 0.07)"
      }`,
      "& code": {
        background: "transparent !important",
        border: "none !important",
        boxShadow: "none !important",
        padding: "0 !important",
        color: isDark ? "#f3f4f6" : "#111111",
        fontSize: "0.9rem",
        lineHeight: 1.6,
      },
    },

    /* Blockquotes & Callouts (Monochrome Glass) */
    "& .bunk-tiptap-prosemirror blockquote": {
      borderLeft: `3px solid ${isDark ? "#ffffff" : "#000000"}`,
      pl: 2,
      pr: 1.5,
      py: 0.75,
      my: 1.8,
      mx: 0,
      borderRadius: "14px",
      background: isDark
        ? "rgba(255, 255, 255, 0.04)"
        : "rgba(0, 0, 0, 0.03)",
      backdropFilter: "blur(10px)",
      WebkitBackdropFilter: "blur(10px)",
      boxShadow: isDark
        ? "inset 0 1px 1px rgba(255, 255, 255, 0.08)"
        : "inset 0 1px 1px rgba(255, 255, 255, 0.8)",
      fontStyle: "italic",
      color: isDark ? "rgba(255, 255, 255, 0.9)" : "rgba(0, 0, 0, 0.85)",
      "& p": { my: 0.2 },
    },

    /* Tables (Monochrome WYSIWYG) */
    "& .bunk-tiptap-prosemirror table": {
      borderCollapse: "collapse",
      margin: "1.8rem 0",
      width: "100%",
      tableLayout: "fixed",
      overflow: "hidden",
      borderRadius: "16px",
      border: `1px solid ${
        isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)"
      }`,
      background: isDark
        ? "rgba(255, 255, 255, 0.02)"
        : "rgba(0, 0, 0, 0.015)",
    },
    "& .bunk-tiptap-prosemirror th": {
      background: isDark
        ? "rgba(255, 255, 255, 0.07)"
        : "rgba(0, 0, 0, 0.05)",
      fontWeight: 800,
      textAlign: "left",
      padding: "10px 14px",
      border: `1px solid ${
        isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(0, 0, 0, 0.1)"
      }`,
      position: "relative",
      color: isDark ? "#ffffff" : "#000000",
    },
    "& .bunk-tiptap-prosemirror td": {
      padding: "8px 14px",
      border: `1px solid ${
        isDark ? "rgba(255, 255, 255, 0.07)" : "rgba(0, 0, 0, 0.07)"
      }`,
      position: "relative",
      verticalAlign: "top",
      color: isDark ? "#e5e5e5" : "#222222",
    },
    "& .bunk-tiptap-prosemirror .selectedCell:after": {
      background: isDark
        ? "rgba(255, 255, 255, 0.1)"
        : "rgba(0, 0, 0, 0.08)",
      content: '""',
      left: 0,
      right: 0,
      top: 0,
      bottom: 0,
      pointerEvents: "none",
      position: "absolute",
      zIndex: 2,
    },
    "& .bunk-tiptap-prosemirror .column-resize-handle": {
      backgroundColor: isDark ? "#ffffff" : "#000000",
      bottom: "-2px",
      position: "absolute",
      right: "-2px",
      top: 0,
      width: "3px",
      pointerEvents: "none",
    },

    /* Lists */
    "& .bunk-tiptap-prosemirror ul:not(.bunk-task-list)": {
      pl: 3,
      my: 1,
      "& li": { my: 0.4 },
    },
    "& .bunk-tiptap-prosemirror ol": {
      pl: 3,
      my: 1,
      "& li": { my: 0.4 },
    },

    /* Task Lists (Monochrome Checklists) */
    "& .bunk-tiptap-prosemirror ul.bunk-task-list": {
      listStyle: "none",
      pl: 0.5,
      my: 1.2,
    },
    "& .bunk-tiptap-prosemirror li.bunk-task-item": {
      display: "flex",
      alignItems: "flex-start",
      gap: 1.2,
      my: 0.6,
      "& > label": {
        flex: "0 0 auto",
        mr: 0.5,
        mt: "2px",
        userSelect: "none",
        cursor: "pointer",
      },
      "& > label input[type='checkbox']": {
        appearance: "none",
        WebkitAppearance: "none",
        width: 17,
        height: 17,
        borderRadius: "6px",
        border: `1.5px solid ${
          isDark ? "rgba(255, 255, 255, 0.35)" : "rgba(0, 0, 0, 0.35)"
        }`,
        outline: "none",
        cursor: "pointer",
        transition: "all 0.18s cubic-bezier(0.16, 1, 0.3, 1)",
        position: "relative",
        verticalAlign: "middle",
        background: isDark
          ? "rgba(255, 255, 255, 0.03)"
          : "rgba(0, 0, 0, 0.02)",
        "&:hover": {
          borderColor: isDark ? "#ffffff" : "#000000",
          background: isDark
            ? "rgba(255, 255, 255, 0.1)"
            : "rgba(0, 0, 0, 0.07)",
        },
        "&:checked": {
          background: isDark ? "#ffffff" : "#000000",
          borderColor: isDark ? "#ffffff" : "#000000",
        },
        "&:checked::after": {
          content: '""',
          position: "absolute",
          left: "5px",
          top: "2px",
          width: "4px",
          height: "8px",
          border: `solid ${isDark ? "#000000" : "#ffffff"}`,
          borderWidth: "0 2px 2px 0",
          transform: "rotate(45deg)",
        },
      },
      "& > div": {
        flex: 1,
        minWidth: 0,
        "& p": { my: 0 },
      },
      "&[data-checked='true'] > div": {
        textDecoration: "line-through",
        opacity: 0.5,
        color: isDark ? "rgba(255, 255, 255, 0.5)" : "rgba(0, 0, 0, 0.5)",
      },
    },

    /* Links (High-Contrast Monochrome Underline) */
    "& .bunk-tiptap-prosemirror a.bunk-link": {
      color: isDark ? "#ffffff" : "#000000",
      textDecoration: "underline",
      textDecorationColor: isDark
        ? "rgba(255, 255, 255, 0.45)"
        : "rgba(0, 0, 0, 0.4)",
      textUnderlineOffset: 3,
      cursor: "pointer",
      fontWeight: 700,
      transition: "text-decoration-color 0.15s ease, opacity 0.15s ease",
      "&:hover": {
        textDecorationColor: isDark ? "#ffffff" : "#000000",
        opacity: 0.85,
      },
    },

    /* Horizontal Rule */
    "& .bunk-tiptap-prosemirror hr": {
      border: "none",
      borderTop: `1px solid ${
        isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(0, 0, 0, 0.1)"
      }`,
      my: 2.5,
    },
  }}
>
  <EditorContent editor={editor} />
</Box>

      {/* Link Hover Preview Popover */}
      <Popover
        open={linkHover.open}
        anchorEl={linkHover.anchorEl}
        onClose={() => setLinkHover((prev) => ({ ...prev, open: false }))}
        disableRestoreFocus
        sx={{ pointerEvents: "none" }}
        PaperProps={{
          className: "bunk-link-popover",
          sx: {
            pointerEvents: "auto",
            p: 1.2,
            px: 1.5,
            borderRadius: 4,
            bgcolor: isDark ? "rgba(0, 0, 0, 0.5)" : "rgba(255, 255, 255, 0.67)",
            backdropFilter: "blur(16px)",
            boxShadow: isDark
              ? "0 10px 30px rgba(0,0,0,0.6)"
              : "0 10px 30px rgba(0,0,0,0.1)",
            border: `1px solid ${isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)"}`,
            display: "flex",
            alignItems: "center",
            gap: 1.2,
            maxWidth: 380,
          },
          onMouseEnter: () => setLinkHover((prev) => ({ ...prev, open: true })),
          onMouseLeave: () => setLinkHover((prev) => ({ ...prev, open: false })),
        }}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "left",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "left",
        }}
      >
        <Box
          component="img"
          src={`https://www.google.com/s2/favicons?domain=${linkHover.domain}&sz=32`}
          alt="favicon"
          sx={{ width: 26, height: 26, borderRadius: "20px" }}
          onError={(e) => {
            e.target.style.display = "none";
          }}
        />
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            variant="caption"
            sx={{
              fontWeight: 700,
              fontSize: "0.78rem",
              display: "block",
              color: isDark ? "#ffffff" : "#0f172a",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {linkHover.domain}
          </Typography>
          <Typography
            variant="caption"
            sx={{
              fontSize: "0.7rem",
              color: isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)",
              display: "block",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {linkHover.url}
          </Typography>
        </Box>
        <Tooltip title="Open in new tab">
          <IconButton
            size="small"
            onClick={() => window.open(linkHover.url, "_blank", "noopener,noreferrer")}
            sx={{ color: isDark ? "#38bdf8" : "#0284c7", p: 0.6 }}
          >
            <OpenInNewIcon sx={{ fontSize: 15 }} />
          </IconButton>
        </Tooltip>
        <Tooltip title="Copy URL">
          <IconButton
            size="small"
            onClick={() => {
              if (navigator.clipboard) navigator.clipboard.writeText(linkHover.url);
            }}
            sx={{ color: isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.6)", p: 0.6 }}
          >
            <ContentCopyIcon sx={{ fontSize: 14 }} />
          </IconButton>
        </Tooltip>
      </Popover>

      {/* ── Floating Text Editor Pill over Selected Text ── */}
{bubblePos &&
  editor &&
  !readOnly &&
  (() => {
    const getToolButtonSx = (active) => ({
      width: 28,
      height: 28,
      borderRadius: 6,
      transition: "all 0.16s cubic-bezier(0.16, 1, 0.3, 1)",
      color: active
        ? isDark
          ? "#000000"
          : "#ffffff"
        : isDark
        ? "rgba(255, 255, 255, 0.85)"
        : "rgba(0, 0, 0, 0.8)",
      backgroundColor: active
        ? isDark
          ? "#ffffff"
          : "#000000"
        : "transparent",
      boxShadow: active
        ? isDark
          ? "inset 0 1px 4px rgba(0, 0, 0, 0.25), 0 1px 3px rgba(0,0,0,0.2)"
          : "inset 0 1px 2px rgba(255, 255, 255, 0.2), 0 1px 3px rgba(0,0,0,0.15)"
        : "none",
      "&:hover": {
        backgroundColor: active
          ? isDark
            ? "rgba(255, 255, 255, 0.9)"
            : "rgba(0, 0, 0, 0.88)"
          : isDark
          ? "rgba(255, 255, 255, 0.1)"
          : "rgba(0, 0, 0, 0.06)",
      },
      "&:active": {
        transform: "scale(0.94)",
      },
    });

    const dividerSx = {
      width: "1px",
      height: 16,
      mx: 0.35,
      backgroundColor: isDark
        ? "rgba(255, 255, 255, 0.12)"
        : "rgba(0, 0, 0, 0.1)",
      flexShrink: 0,
    };

    return (
      <Box  
        onMouseDown={(e) => {
          // Prevent deselecting editor text on mousedown
          e.preventDefault();
        }}
        sx={{
          position: "absolute",
          top: bubblePos.top,
          left: bubblePos.left,
          transform: "translateX(-50%)",
          zIndex: 160,
          display: "flex",
          alignItems: "center",
          gap: 0.3,
          p: 0.55,
          borderRadius: 8,
          backdropFilter: "blur(18px) saturate(160%)",
          WebkitBackdropFilter: "blur(18px) saturate(160%)",
          backgroundColor: isDark
            ? "rgba(12, 12, 12)"
            : "rgba(255, 255, 255)",
          border: isDark
            ? "1px solid rgba(255, 255, 255, 0.12)"
            : "1px solid rgba(0, 0, 0, 0.08)",
          boxShadow: isDark
            ? "0 12px 32px rgba(0, 0, 0, 0.65)"
            : "0 12px 32px rgba(0, 0, 0, 0.12)",
          userSelect: "none",
          animation: "bubbleFadeIn 0.15s cubic-bezier(0.16, 1, 0.3, 1)",
          "@keyframes bubbleFadeIn": {
            from: {
              opacity: 0,
              transform: "translateX(-50%) translateY(4px) scale(0.96)",
            },
            to: {
              opacity: 1,
              transform: "translateX(-50%) translateY(0) scale(1)",
            },
          },
        }}
      >
        {/* Text Formatting */}
        <Tooltip title="Bold (Ctrl+B)">
          <IconButton
            size="small"
            onClick={() => editor.chain().focus().toggleBold().run()}
            sx={getToolButtonSx(editor.isActive("bold"))}
          >
            <FormatBoldIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>

        <Tooltip title="Italic (Ctrl+I)">
          <IconButton
            size="small"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            sx={getToolButtonSx(editor.isActive("italic"))}
          >
            <FormatItalicIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>

        <Tooltip title="Underline (Ctrl+U)">
          <IconButton
            size="small"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            sx={getToolButtonSx(editor.isActive("underline"))}
          >
            <FormatUnderlinedIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>

        <Tooltip title="Strikethrough">
          <IconButton
            size="small"
            onClick={() => editor.chain().focus().toggleStrike().run()}
            sx={getToolButtonSx(editor.isActive("strike"))}
          >
            <FormatStrikethroughIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>

        <Box sx={dividerSx} />

        {/* Headings */}
        <Tooltip title="Heading 1">
          <IconButton
            size="small"
            onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
            sx={getToolButtonSx(editor.isActive("heading", { level: 1 }))}
          >
            <Typography
              variant="caption"
              sx={{ fontWeight: 850, fontSize: "0.72rem", lineHeight: 1 }}
            >
              H1
            </Typography>
          </IconButton>
        </Tooltip>

        <Tooltip title="Heading 2">
          <IconButton
            size="small"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            sx={getToolButtonSx(editor.isActive("heading", { level: 2 }))}
          >
            <Typography
              variant="caption"
              sx={{ fontWeight: 850, fontSize: "0.72rem", lineHeight: 1 }}
            >
              H2
            </Typography>
          </IconButton>
        </Tooltip>

        <Box sx={dividerSx} />

        {/* Blocks & Lists */}
        <Tooltip title="Convert to Checklist Task">
          <IconButton
            size="small"
            onClick={() => editor.chain().focus().toggleTaskList().run()}
            sx={getToolButtonSx(editor.isActive("taskList"))}
          >
            <CheckBoxOutlinedIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>

        <Tooltip title="Code snippet">
          <IconButton
            size="small"
            onClick={() => editor.chain().focus().toggleCode().run()}
            sx={getToolButtonSx(editor.isActive("code"))}
          >
            <CodeIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>

        <Tooltip title="Quote">
          <IconButton
            size="small"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            sx={getToolButtonSx(editor.isActive("blockquote"))}
          >
            <FormatQuoteIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>

        <Box sx={dividerSx} />

        {/* Text Color & Link */}
        <Tooltip title="Text Color">
          <IconButton
            size="small"
            onClick={(e) => setBubbleColorAnchor(e.currentTarget)}
            sx={getToolButtonSx(Boolean(bubbleColorAnchor))}
          >
            <FormatColorTextIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>

        <Tooltip title="Link">
          <IconButton
            size="small"
            onClick={() => {
              const prevUrl = editor.getAttributes("link").href || "";
              const url = window.prompt("Enter link URL:", prevUrl);
              if (url) {
                editor.chain().focus().setLink({ href: url }).run();
              } else if (url === "") {
                editor.chain().focus().unsetLink().run();
              }
            }}
            sx={getToolButtonSx(editor.isActive("link"))}
          >
            <LinkIcon sx={{ fontSize: 16 }} />
          </IconButton>
        </Tooltip>

        {/* Table Controls inside Selection Bubble */}
        {editor.isActive("table") && (
          <>
            <Box sx={dividerSx} />
            <Tooltip title="Add row below">
              <IconButton
                size="small"
                onClick={() => editor.chain().focus().addRowAfter().run()}
                sx={getToolButtonSx(false)}
              >
                <TableRowsOutlinedIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
            <Tooltip title="Add column to the right">
              <IconButton
                size="small"
                onClick={() => editor.chain().focus().addColumnAfter().run()}
                sx={getToolButtonSx(false)}
              >
                <ViewColumnOutlinedIcon sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
          </>
        )}

        {/* Contextual Trip Sync Quick Add (Monochrome Pill) */}
        {selectionTripAction && onQuickAddTrip && (
          <Box
            sx={{
              ml: 0.4,
              pl: 0.65,
              borderLeft: isDark
                ? "1px solid rgba(255,255,255,0.14)"
                : "1px solid rgba(0,0,0,0.12)",
            }}
          >
            <Button
              size="small"
              variant="contained"
              onClick={() => onQuickAddTrip(selectionTripAction)}
              sx={{
                height: 26,
                fontSize: "0.68rem",
                fontWeight: 800,
                textTransform: "none",
                borderRadius: 8,
                py: 0,
                px: 1.25,
                whiteSpace: "nowrap",
                backgroundColor: isDark ? "#ffffff" : "#000000",
                color: isDark ? "#000000" : "#ffffff",
                boxShadow: isDark
                  ? "inset 0 1px 6px rgba(0,0,0,0.3)"
                  : "inset 0 1px 2px rgba(255,255,255,0.2)",
                "&:hover": {
                  backgroundColor: isDark
                    ? "rgba(255, 255, 255, 0.85)"
                    : "rgba(0, 0, 0, 0.85)",
                },
              }}
            >
              {selectionTripAction.type === "expense"
                ? `+ ₹${selectionTripAction.amount || "Expense"}`
                : selectionTripAction.type === "timeline"
                ? "+ Event"
                : "+ Task"}
            </Button>
          </Box>
        )}

        {/* Mini Color Picker Popover */}
        <Popover
          open={Boolean(bubbleColorAnchor)}
          anchorEl={bubbleColorAnchor}
          onClose={() => setBubbleColorAnchor(null)}
          anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
          transformOrigin={{ vertical: "top", horizontal: "center" }}
          PaperProps={{
            sx: {
              mt: 0.8,
              p: 1,
              display: "flex",
              gap: 0.8,
              alignItems: "center",
              borderRadius: 8,
              backdropFilter: "blur(18px) saturate(160%)",
              WebkitBackdropFilter: "blur(18px) saturate(160%)",
              bgcolor: isDark
                ? "rgba(18, 18, 18, 0.9)"
                : "rgba(255, 255, 255, 0.92)",
              border: isDark
                ? "1px solid rgba(255,255,255,0.12)"
                : "1px solid rgba(0,0,0,0.08)",
              boxShadow: isDark
                ? "0 10px 28px rgba(0,0,0,0.6), inset 0 1px 1px rgba(255,255,255,0.1)"
                : "0 10px 28px rgba(0,0,0,0.14)",
            },
          }}
        >
          {[
            { label: "Default", color: "" },
            { label: "Silver", color: "#a1a1aa" },
            { label: "Cyan", color: "#38bdf8" },
            { label: "Emerald", color: "#34d399" },
            { label: "Amber", color: "#fbbf24" },
            { label: "Rose", color: "#f43f5e" },
            { label: "Purple", color: "#c084fc" },
          ].map((c) => (
            <Tooltip title={c.label} key={c.label}>
              <Box
                onClick={() => {
                  if (c.color) {
                    editor.chain().focus().setColor(c.color).run();
                  } else {
                    editor.chain().focus().unsetColor().run();
                  }
                  setBubbleColorAnchor(null);
                }}
                sx={{
                  width: 18,
                  height: 18,
                  borderRadius: "50%",
                  bgcolor: c.color || (isDark ? "#ffffff" : "#000000"),
                  cursor: "pointer",
                  border: c.color
                    ? `1px solid ${
                        isDark ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.15)"
                      }`
                    : `1.5px dashed ${
                        isDark ? "rgba(255,255,255,0.6)" : "rgba(0,0,0,0.5)"
                      }`,
                  transition: "transform 0.15s ease",
                  "&:hover": { transform: "scale(1.2)" },
                }}
              />
            </Tooltip>
          ))}
        </Popover>
      </Box>
    );
  })()}

      {/* ── Floating Table Action Pill (Add Rows & Columns, Delete) ── */}
      {tablePos && editor && !readOnly && isInsideTable && (
        <Box
          onMouseDown={(e) => {
            // Prevent editor from losing focus
            e.preventDefault();
          }}
          sx={{
            position: "absolute",
            top: tablePos.top,
            left: tablePos.left,
            zIndex: 155,
            display: "flex",
            alignItems: "center",
            gap: 0.4,
            p: 0.55,
            borderRadius: 7,
            backdropFilter: "blur(20px) saturate(180%)",
            WebkitBackdropFilter: "blur(20px) saturate(180%)",
            backgroundColor: isDark
              ? "rgba(14, 14, 14, 0.94)"
              : "rgba(255, 255, 255, 0.96)",
            border: isDark
              ? "1px solid rgba(255, 255, 255, 0.14)"
              : "1px solid rgba(0, 0, 0, 0.1)",
            boxShadow: isDark
              ? "0 10px 28px rgba(0, 0, 0, 0.7), inset 0 1px 1px rgba(255, 255, 255, 0.1)"
              : "0 10px 28px rgba(0, 0, 0, 0.12), inset 0 1px 1px rgba(255, 255, 255, 0.9)",
            userSelect: "none",
            animation: "tablePillFadeIn 0.16s cubic-bezier(0.16, 1, 0.3, 1)",
            "@keyframes tablePillFadeIn": {
              from: { opacity: 0, transform: "translateY(4px) scale(0.96)" },
              to: { opacity: 1, transform: "translateY(0) scale(1)" },
            },
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.5,
              px: 0.8,
              py: 0.2,
            }}
          >
            <TableChartOutlinedIcon
              sx={{
                fontSize: 15,
                color: isDark ? "rgba(255,255,255,0.7)" : "rgba(0,0,0,0.65)",
              }}
            />
            <Typography
              variant="caption"
              sx={{
                fontWeight: 800,
                fontSize: "0.72rem",
                letterSpacing: "0.02em",
                color: isDark ? "#ffffff" : "#000000",
              }}
            >
              Table
            </Typography>
          </Box>

          <Box
            sx={{
              width: "1px",
              height: 16,
              mx: 0.2,
              backgroundColor: isDark
                ? "rgba(255, 255, 255, 0.12)"
                : "rgba(0, 0, 0, 0.1)",
            }}
          />

          <Tooltip title="Add row below">
            <Button
              size="small"
              startIcon={<AddIcon sx={{ fontSize: 13 }} />}
              onClick={() => editor.chain().focus().addRowAfter().run()}
              sx={{
                height: 26,
                fontSize: "0.72rem",
                fontWeight: 700,
                textTransform: "none",
                borderRadius: 6,
                px: 1,
                py: 0,
                minWidth: "unset",
                color: isDark ? "#ffffff" : "#000000",
                backgroundColor: isDark
                  ? "rgba(255, 255, 255, 0.08)"
                  : "rgba(0, 0, 0, 0.06)",
                border: isDark
                  ? "1px solid rgba(255, 255, 255, 0.1)"
                  : "1px solid rgba(0, 0, 0, 0.08)",
                transition: "all 0.15s ease",
                "&:hover": {
                  backgroundColor: isDark
                    ? "rgba(255, 255, 255, 0.16)"
                    : "rgba(0, 0, 0, 0.12)",
                  transform: "translateY(-1px)",
                },
                "&:active": {
                  transform: "scale(0.96)",
                },
              }}
            >
              Row
            </Button>
          </Tooltip>

          <Tooltip title="Add column to the right">
            <Button
              size="small"
              startIcon={<AddIcon sx={{ fontSize: 13 }} />}
              onClick={() => editor.chain().focus().addColumnAfter().run()}
              sx={{
                height: 26,
                fontSize: "0.72rem",
                fontWeight: 700,
                textTransform: "none",
                borderRadius: 6,
                px: 1,
                py: 0,
                minWidth: "unset",
                color: isDark ? "#ffffff" : "#000000",
                backgroundColor: isDark
                  ? "rgba(255, 255, 255, 0.08)"
                  : "rgba(0, 0, 0, 0.06)",
                border: isDark
                  ? "1px solid rgba(255, 255, 255, 0.1)"
                  : "1px solid rgba(0, 0, 0, 0.08)",
                transition: "all 0.15s ease",
                "&:hover": {
                  backgroundColor: isDark
                    ? "rgba(255, 255, 255, 0.16)"
                    : "rgba(0, 0, 0, 0.12)",
                  transform: "translateY(-1px)",
                },
                "&:active": {
                  transform: "scale(0.96)",
                },
              }}
            >
              Column
            </Button>
          </Tooltip>

          <Box
            sx={{
              width: "1px",
              height: 16,
              mx: 0.2,
              backgroundColor: isDark
                ? "rgba(255, 255, 255, 0.12)"
                : "rgba(0, 0, 0, 0.1)",
            }}
          />

          <Tooltip title="Delete current row">
            <IconButton
              size="small"
              onClick={() => editor.chain().focus().deleteRow().run()}
              sx={{
                width: 26,
                height: 26,
                borderRadius: 6,
                color: isDark
                  ? "rgba(255, 255, 255, 0.75)"
                  : "rgba(0, 0, 0, 0.7)",
                transition: "all 0.15s ease",
                "&:hover": {
                  backgroundColor: isDark
                    ? "rgba(255, 255, 255, 0.1)"
                    : "rgba(0, 0, 0, 0.06)",
                  color: isDark ? "#ffffff" : "#000000",
                },
                "&:active": {
                  transform: "scale(0.94)",
                },
              }}
            >
              <TableRowsOutlinedIcon sx={{ fontSize: 15 }} />
            </IconButton>
          </Tooltip>

          <Tooltip title="Delete current column">
            <IconButton
              size="small"
              onClick={() => editor.chain().focus().deleteColumn().run()}
              sx={{
                width: 26,
                height: 26,
                borderRadius: 6,
                color: isDark
                  ? "rgba(255, 255, 255, 0.75)"
                  : "rgba(0, 0, 0, 0.7)",
                transition: "all 0.15s ease",
                "&:hover": {
                  backgroundColor: isDark
                    ? "rgba(255, 255, 255, 0.1)"
                    : "rgba(0, 0, 0, 0.06)",
                  color: isDark ? "#ffffff" : "#000000",
                },
                "&:active": {
                  transform: "scale(0.94)",
                },
              }}
            >
              <ViewColumnOutlinedIcon sx={{ fontSize: 15 }} />
            </IconButton>
          </Tooltip>

          <Tooltip title="Delete table">
            <IconButton
              size="small"
              onClick={() => editor.chain().focus().deleteTable().run()}
              sx={{
                width: 26,
                height: 26,
                borderRadius: 6,
                color: isDark
                  ? "rgba(255, 255, 255, 0.75)"
                  : "rgba(0, 0, 0, 0.7)",
                transition: "all 0.15s ease",
                "&:hover": {
                  backgroundColor: isDark
                    ? "rgba(239, 68, 68, 0.2)"
                    : "rgba(239, 68, 68, 0.1)",
                  color: "#ef4444",
                },
                "&:active": {
                  transform: "scale(0.94)",
                },
              }}
            >
              <DeleteOutlineIcon sx={{ fontSize: 15 }} />
            </IconButton>
          </Tooltip>
        </Box>
      )}

      {/* ── Table Border Hover: Dynamic Add Row / Add Column Guideline & '+' Button ── */}
      {hoveredBorder && editor && !readOnly && (
        <>
          {hoveredBorder.type === "row" ? (
            <>
              {/* Horizontal guideline on the row border */}
              <Box
                sx={{
                  position: "absolute",
                  top: hoveredBorder.top - 1,
                  left: hoveredBorder.left,
                  width: hoveredBorder.width,
                  height: 2,
                  bgcolor: isDark ? "rgba(255, 255, 255, 0.55)" : "rgba(0, 0, 0, 0.5)",
                  pointerEvents: "none",
                  zIndex: 140,
                  transition: "top 0.08s ease",
                }}
              />
              {/* '+' button at the left edge of the row border */}
              <Tooltip title={hoveredBorder.isBefore ? "Insert row above" : "Insert row below"}>
                <IconButton
                  size="small"
                  className="bunk-table-add-border-btn"
                  onClick={handleBorderAdd}
                  onMouseDown={(e) => e.preventDefault()}
                  sx={{
                    position: "absolute",
                    left: Math.max(0, hoveredBorder.left - 24),
                    top: hoveredBorder.top - 11,
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    bgcolor: isDark ? "#ffffff" : "#000000",
                    color: isDark ? "#000000" : "#ffffff",
                    boxShadow: isDark
                      ? "0 2px 8px rgba(0,0,0,0.7)"
                      : "0 2px 8px rgba(0,0,0,0.25)",
                    zIndex: 145,
                    transition: "all 0.15s cubic-bezier(0.16, 1, 0.3, 1)",
                    "&:hover": {
                      bgcolor: isDark ? "#e4e4e7" : "#27272a",
                      transform: "scale(1.18)",
                    },
                    "&:active": {
                      transform: "scale(0.92)",
                    },
                  }}
                >
                  <AddIcon sx={{ fontSize: 13 }} />
                </IconButton>
              </Tooltip>
            </>
          ) : (
            <>
              {/* Vertical guideline on the column border */}
              <Box
                sx={{
                  position: "absolute",
                  top: hoveredBorder.top,
                  left: hoveredBorder.left - 1,
                  height: hoveredBorder.height,
                  width: 2,
                  bgcolor: isDark ? "rgba(255, 255, 255, 0.55)" : "rgba(0, 0, 0, 0.5)",
                  pointerEvents: "none",
                  zIndex: 140,
                  transition: "left 0.08s ease",
                }}
              />
              {/* '+' button at the top edge of the column border */}
              <Tooltip title={hoveredBorder.isBefore ? "Insert column left" : "Insert column right"}>
                <IconButton
                  size="small"
                  className="bunk-table-add-border-btn"
                  onClick={handleBorderAdd}
                  onMouseDown={(e) => e.preventDefault()}
                  sx={{
                    position: "absolute",
                    left: hoveredBorder.left - 11,
                    top: Math.max(0, hoveredBorder.top - 24),
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    bgcolor: isDark ? "#ffffff" : "#000000",
                    color: isDark ? "#000000" : "#ffffff",
                    boxShadow: isDark
                      ? "0 2px 8px rgba(0,0,0,0.7)"
                      : "0 2px 8px rgba(0,0,0,0.25)",
                    zIndex: 145,
                    transition: "all 0.15s cubic-bezier(0.16, 1, 0.3, 1)",
                    "&:hover": {
                      bgcolor: isDark ? "#e4e4e7" : "#27272a",
                      transform: "scale(1.18)",
                    },
                    "&:active": {
                      transform: "scale(0.92)",
                    },
                  }}
                >
                  <AddIcon sx={{ fontSize: 13 }} />
                </IconButton>
              </Tooltip>
            </>
          )}
        </>
      )}
    </Box>
  );
};

export default BunkTipTapEditor;
