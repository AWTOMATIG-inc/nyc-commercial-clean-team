"use client";
import { useRef, useState } from "react";
import { Icon } from "@iconify/react";
import { useEditorState } from "@tiptap/react";
import toast from "react-hot-toast";

const inputClass =
  "flex-1 min-w-48 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#1d2f64] text-slate-900";

function Button({ icon, label, onClick, active, disabled, children }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      // Keeps the text selection in the editor.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`h-8 min-w-8 px-2 inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-35 ${
        active ? "bg-[#1d2f64] text-white" : "text-slate-700 hover:bg-slate-200"
      }`}
    >
      {icon && <Icon icon={`lucide:${icon}`} className="w-4 h-4" />}
      {children}
    </button>
  );
}

const Divider = () => <span className="w-px h-5 bg-slate-300 mx-1" aria-hidden="true" />;

// One text field under the toolbar, for a link or a video address.
function UrlBar({ label, initial, placeholder, onSave, onRemove, onClose }) {
  const [url, setUrl] = useState(initial);
  const save = () => url.trim() && onSave(url.trim());
  return (
    <div className="flex flex-wrap items-center gap-2 px-3 py-2 border-t border-slate-200 bg-white">
      <input
        autoFocus
        aria-label={label}
        className={inputClass}
        placeholder={placeholder}
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            save();
          }
          if (e.key === "Escape") onClose();
        }}
      />
      <Button label={`Save ${label.toLowerCase()}`} onClick={save}>Save</Button>
      {onRemove && <Button label="Remove link" onClick={onRemove}>Remove</Button>}
      <Button label="Close" icon="x" onClick={onClose} />
    </div>
  );
}

function ImageBar({ editor, position, alt }) {
  // setNodeAttribute keeps the image selected while typing.
  const setAlt = (value) =>
    editor.commands.command(({ tr }) => {
      tr.setNodeAttribute(position, "alt", value);
      return true;
    });
  // The editor always keeps a paragraph after an image, so this lands in the
  // text below it.
  const done = () => {
    editor.commands.setTextSelection(position + 2);
    editor.view.focus();
  };
  return (
    <div className="flex flex-wrap items-center gap-2 px-3 py-2 border-t border-slate-200 bg-white">
      <label htmlFor="inline-image-alt" className="text-xs font-semibold text-slate-700">
        Image alt text
      </label>
      <input
        id="inline-image-alt"
        className={inputClass}
        maxLength={125}
        placeholder="Describe the image for Google and screen readers"
        value={alt}
        onChange={(e) => setAlt(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            done();
          }
        }}
      />
      <Button label="Done" onClick={done}>Done</Button>
      <Button
        label="Remove image"
        icon="trash-2"
        onClick={() => editor.chain().focus().deleteSelection().run()}
      />
    </div>
  );
}

function TableBar({ editor }) {
  const run = (command) => () => editor.chain().focus()[command]().run();
  return (
    <div className="flex flex-wrap items-center gap-1 px-3 py-2 border-t border-slate-200 bg-white">
      <span className="text-xs font-semibold text-slate-700 mr-1">Table</span>
      <Button label="Add row above" onClick={run("addRowBefore")}>+ Row above</Button>
      <Button label="Add row below" onClick={run("addRowAfter")}>+ Row below</Button>
      <Button label="Delete row" onClick={run("deleteRow")}>Delete row</Button>
      <Divider />
      <Button label="Add column left" onClick={run("addColumnBefore")}>+ Column left</Button>
      <Button label="Add column right" onClick={run("addColumnAfter")}>+ Column right</Button>
      <Button label="Delete column" onClick={run("deleteColumn")}>Delete column</Button>
      <Divider />
      <Button label="Header row on or off" onClick={run("toggleHeaderRow")}>Header row</Button>
      <Button label="Delete table" icon="trash-2" onClick={run("deleteTable")}>Delete table</Button>
    </div>
  );
}

export default function EditorToolbar({ editor, uploading, onPickImages, imageTypes }) {
  const [panel, setPanel] = useState(null);
  const fileInput = useRef(null);

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      block: [2, 3, 4].find((level) => e.isActive("heading", { level })) ?? 0,
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      strike: e.isActive("strike"),
      bulletList: e.isActive("bulletList"),
      orderedList: e.isActive("orderedList"),
      blockquote: e.isActive("blockquote"),
      center: e.isActive({ textAlign: "center" }),
      right: e.isActive({ textAlign: "right" }),
      link: e.isActive("link"),
      href: e.getAttributes("link").href || "",
      table: e.isActive("table"),
      image: e.isActive("image"),
      alt: e.getAttributes("image").alt || "",
      position: e.state.selection.from,
      hasSelection: !e.state.selection.empty,
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });

  const chain = () => editor.chain().focus();

  const saveLink = (value) => {
    // "example.com" would otherwise point to a page on this site.
    const href = /^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(value) ? value : `https://${value}`;
    const target = chain().extendMarkRange("link");
    const ok =
      state.hasSelection || state.link
        ? // target and rel are cleared so they follow the new address.
          target.setLink({ href, target: null, rel: null }).run()
        : target
            .insertContent({ type: "text", text: value, marks: [{ type: "link", attrs: { href } }] })
            .run();
    if (ok) setPanel(null);
    else toast.error("This link address isn't allowed");
  };

  const saveVideo = (src) => {
    if (chain().setYoutubeVideo({ src }).run()) setPanel(null);
    else toast.error("Paste a YouTube video link");
  };

  return (
    <div className="border-b border-slate-200 bg-slate-50">
      <div role="toolbar" aria-label="Text formatting" className="flex flex-wrap items-center gap-0.5 px-3 py-2">
        <Button icon="undo-2" label="Undo (Ctrl+Z)" disabled={!state.canUndo} onClick={() => chain().undo().run()} />
        <Button icon="redo-2" label="Redo (Ctrl+Shift+Z)" disabled={!state.canRedo} onClick={() => chain().redo().run()} />
        <Divider />
        <select
          aria-label="Text type"
          value={state.block}
          onChange={(e) => {
            const level = Number(e.target.value);
            if (level) chain().setHeading({ level }).run();
            else chain().setParagraph().run();
          }}
          className="h-8 px-2 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-700"
        >
          <option value={0}>Paragraph</option>
          <option value={2}>Heading 2</option>
          <option value={3}>Heading 3</option>
          <option value={4}>Heading 4</option>
        </select>
        <Divider />
        <Button icon="bold" label="Bold (Ctrl+B)" active={state.bold} onClick={() => chain().toggleBold().run()} />
        <Button icon="italic" label="Italic (Ctrl+I)" active={state.italic} onClick={() => chain().toggleItalic().run()} />
        <Button icon="underline" label="Underline (Ctrl+U)" active={state.underline} onClick={() => chain().toggleUnderline().run()} />
        <Button icon="strikethrough" label="Strikethrough" active={state.strike} onClick={() => chain().toggleStrike().run()} />
        <Divider />
        <Button icon="list" label="Bullet list" active={state.bulletList} onClick={() => chain().toggleBulletList().run()} />
        <Button icon="list-ordered" label="Numbered list" active={state.orderedList} onClick={() => chain().toggleOrderedList().run()} />
        <Button icon="quote" label="Quote" active={state.blockquote} onClick={() => chain().toggleBlockquote().run()} />
        <Divider />
        <Button icon="align-left" label="Align left" active={!state.center && !state.right} onClick={() => chain().unsetTextAlign().run()} />
        <Button icon="align-center" label="Align center" active={state.center} onClick={() => chain().setTextAlign("center").run()} />
        <Button icon="align-right" label="Align right" active={state.right} onClick={() => chain().setTextAlign("right").run()} />
        <Divider />
        <Button icon="link" label="Link" active={state.link} onClick={() => setPanel(panel === "link" ? null : "link")} />
        <Button icon="image" label="Add image" disabled={uploading} onClick={() => fileInput.current?.click()} />
        <Button icon="youtube" label="Add YouTube video" onClick={() => setPanel(panel === "video" ? null : "video")} />
        <Button
          icon="table"
          label="Add table"
          disabled={state.table}
          onClick={() => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
        />
        <Divider />
        <Button icon="remove-formatting" label="Clear formatting" onClick={() => chain().unsetAllMarks().clearNodes().run()} />
        <input
          ref={fileInput}
          type="file"
          multiple
          hidden
          accept={imageTypes.join(",")}
          onChange={(e) => {
            const files = [...e.target.files];
            e.target.value = "";
            if (files.length) onPickImages(files);
          }}
        />
      </div>

      {panel === "link" && (
        <UrlBar
          key={state.href}
          label="Link address"
          placeholder="https://example.com or /contact"
          initial={state.href}
          onSave={saveLink}
          onRemove={
            state.link
              ? () => {
                  chain().extendMarkRange("link").unsetLink().run();
                  setPanel(null);
                }
              : null
          }
          onClose={() => setPanel(null)}
        />
      )}
      {panel === "video" && (
        <UrlBar
          label="YouTube link"
          placeholder="https://www.youtube.com/watch?v=..."
          initial=""
          onSave={saveVideo}
          onClose={() => setPanel(null)}
        />
      )}
      {state.image && <ImageBar editor={editor} position={state.position} alt={state.alt} />}
      {state.table && !state.image && <TableBar editor={editor} />}
    </div>
  );
}
