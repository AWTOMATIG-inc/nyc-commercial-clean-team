"use client";
import { useRef, useState } from "react";
import { FileHandler } from "@tiptap/extension-file-handler";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import toast from "react-hot-toast";
import { cleanPastedHtml, contentExtensions, fixHeadings } from "./editorExtensions";
import EditorToolbar from "./EditorToolbar";
import "./editor.css";

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

// The editor adds an empty last paragraph on the first click, so there is always
// room to type. That isn't part of the article.
const articleHtml = (editor) => editor.getHTML().replace(/(?:<p><\/p>)+$/, "");

// The size goes into the article, so the page doesn't jump while images load.
async function uploadImage(file) {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error("This image can't be read. Try another file.");
  const { width, height } = bitmap;
  bitmap.close();
  const body = new FormData();
  body.append("image", file);
  const res = await fetch("/api/blog/image", { method: "POST", body });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || "Image upload failed");
  return { src: data.src, width, height };
}

// `value` is read once, when the editor opens.
export default function Editor({ value, onChange, onUploadingChange }) {
  const [uploads, setUploads] = useState(0);
  const uploadCount = useRef(0);
  // Opening an article must not rewrite it. While the text is unchanged, the
  // form gets the stored HTML back, not the editor's version of it.
  const original = useRef({ stored: value || "", opened: null });

  const changeUploads = (step) => {
    uploadCount.current += step;
    setUploads(uploadCount.current);
    onUploadingChange?.(uploadCount.current > 0);
  };

  const addImages = async (editor, files, position) => {
    changeUploads(1);
    try {
      for (const file of files) {
        const { src, width, height } = await uploadImage(file);
        if (editor.isDestroyed) return;
        const at = Math.min(position ?? editor.state.selection.to, editor.state.doc.content.size);
        editor.commands.insertContentAt(at, {
          type: "image",
          attrs: { src, width, height, alt: "" },
        });
        // Select the new image, so the alt text field shows.
        editor.state.doc.descendants((node, pos) => {
          if (node.type.name === "image" && node.attrs.src === src) {
            editor.commands.setNodeSelection(pos);
          }
        });
      }
    } catch (error) {
      toast.error(error.message);
    } finally {
      changeUploads(-1);
    }
  };

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      ...contentExtensions,
      CharacterCount,
      Placeholder.configure({ placeholder: "Write the article..." }),
      FileHandler.configure({
        allowedMimeTypes: IMAGE_TYPES,
        onDrop: (instance, files, position) => addImages(instance, files, position),
        onPaste: (instance, files, html) => {
          // Word and Excel add a picture of the copied text. Keep only the text.
          const text = html.replace(/<style[\s\S]*?<\/style>|<!--[\s\S]*?-->|<[^>]*>/gi, "").trim();
          if (!text) addImages(instance, files);
        },
      }),
    ],
    content: fixHeadings(value),
    editorProps: {
      attributes: {
        class: "post-content editor-body",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Article content",
      },
      transformPastedHTML: cleanPastedHtml,
      handlePaste: (_view, event) => {
        const html = event.clipboardData?.getData("text/html") || "";
        const hasFile = event.clipboardData?.files.length > 0;
        if (!hasFile && /<img[^>]+src=["'](?!\/api\/uploads\/|https:\/\/nyccleantinc\.com\/api\/uploads\/)/i.test(html)) {
          toast("Pictures in the pasted text were left out. Add them with the image button.");
        }
        return false;
      },
    },
    onCreate: ({ editor: instance }) => {
      original.current.opened = articleHtml(instance);
    },
    onUpdate: ({ editor: instance }) => {
      const html = articleHtml(instance);
      const { stored, opened } = original.current;
      if (html === opened) onChange(stored);
      else onChange(instance.isEmpty ? "" : html);
    },
  });

  if (!editor) return <div className="h-105 animate-pulse bg-slate-50" />;

  return (
    <div>
      <EditorToolbar
        editor={editor}
        uploading={uploads > 0}
        onPickImages={(files) => addImages(editor, files)}
        imageTypes={IMAGE_TYPES}
      />
      <EditorContent editor={editor} className="h-[60vh] min-h-80 overflow-y-auto" />
      <WordCount editor={editor} uploading={uploads > 0} />
    </div>
  );
}

function WordCount({ editor, uploading }) {
  const words = useEditorState({
    editor,
    selector: ({ editor: instance }) => instance.storage.characterCount.words(),
  });
  return (
    <div className="flex justify-between px-4 py-2 border-t border-slate-200 text-[11px] text-slate-500">
      <span role="status">{uploading ? "Uploading image..." : ""}</span>
      <span>{words} words</span>
    </div>
  );
}
