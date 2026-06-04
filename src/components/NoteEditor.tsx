import React, { useState, useEffect } from "react";
import { Note } from "../types";
import { Pin, X, Check, ArrowRight, Loader2 } from "lucide-react";

interface NoteEditorProps {
  activeNote: Note | null;
  onSave: (noteData: {
    id?: string;
    title: string;
    content: string;
    color: string;
    tags: string[];
    isPinned: boolean;
  }) => void;
  onCancel: () => void;
  isSaving: boolean;
}

const colorOptions = [
  { value: "neutral", label: "Midnight Slate", bg: "bg-slate-900 border-slate-700", ring: "ring-slate-500", text: "text-slate-300" },
  { value: "indigo", label: "Ocean Indigo", bg: "bg-indigo-950 border-indigo-800", ring: "ring-indigo-500", text: "text-indigo-400" },
  { value: "amber", label: "Desert Amber", bg: "bg-amber-950 border-amber-800", ring: "ring-amber-500", text: "text-amber-400" },
  { value: "rose", label: "Quartz Rose", bg: "bg-rose-950 border-rose-800", ring: "ring-rose-500", text: "text-rose-400" },
  { value: "emerald", label: "Sage Emerald", bg: "bg-emerald-950 border-emerald-800", ring: "ring-emerald-500", text: "text-emerald-400" },
];

export const NoteEditor: React.FC<NoteEditorProps> = ({
  activeNote,
  onSave,
  onCancel,
  isSaving,
}) => {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [color, setColor] = useState("neutral");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [isPinned, setIsPinned] = useState(false);

  // Sync state with selected active note (for edits)
  useEffect(() => {
    if (activeNote) {
      setTitle(activeNote.title);
      setContent(activeNote.content);
      setColor(activeNote.color);
      setTags([...activeNote.tags]);
      setIsPinned(activeNote.isPinned);
    } else {
      setTitle("");
      setContent("");
      setColor("neutral");
      setTags([]);
      setIsPinned(false);
    }
  }, [activeNote]);

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      const cleaned = tagInput.trim().replace(/,/g, "");
      if (cleaned && !tags.includes(cleaned)) {
        setTags([...tags, cleaned]);
        setTagInput("");
      }
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && !title.trim()) return;

    onSave({
      id: activeNote?.id,
      title: title.trim() || "Untitled Note",
      content: content.trim(),
      color,
      tags,
      isPinned,
    });
  };

  const isFormEmpty = !title.trim() && !content.trim();

  return (
    <form
      id="note-editor-form"
      onSubmit={handleSubmit}
      className="flex flex-col gap-5 rounded-2xl border border-slate-800/80 bg-slate-900/40 p-6 shadow-xl backdrop-blur-md"
    >
      <div className="flex items-center justify-between border-b border-slate-800/60 pb-4">
        <h2 className="font-heading text-xl font-bold text-slate-100">
          {activeNote ? "✍️ Refine Note" : "✨ Write a Note"}
        </h2>
        
        {/* Is Pinned Indicator */}
        <button
          type="button"
          id="editor-pin-toggle"
          onClick={() => setIsPinned(!isPinned)}
          className={`cursor-pointer rounded-lg p-2 transition-colors ${
            isPinned
              ? "bg-amber-500/10 text-amber-500 hover:bg-amber-500/20"
              : "text-slate-500 hover:bg-slate-800 hover:text-slate-400"
          }`}
          title={isPinned ? "Pinned note" : "Pin note"}
        >
          <Pin className={`h-5 w-5 ${isPinned ? "fill-amber-500/15" : ""}`} />
        </button>
      </div>

      {/* Title block */}
      <div className="flex flex-col gap-1.5">
        <label className="font-mono text-xs text-slate-500" htmlFor="editor-title">
          TITLE
        </label>
        <input
          id="editor-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Give your note a title..."
          maxLength={80}
          className="w-full rounded-lg border border-slate-800 bg-slate-950/60 px-4 py-2.5 font-heading text-base font-semibold text-slate-100 placeholder:text-slate-600 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 focus:outline-none transition-all"
        />
      </div>

      {/* Content block */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label className="font-mono text-xs text-slate-500" htmlFor="editor-content">
            CONTENT
          </label>
          <span className="font-mono text-[10px] text-slate-600">
            {content.length} characters
          </span>
        </div>
        <textarea
          id="editor-content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Capture your thoughts, code, or list..."
          rows={7}
          required
          className="w-full resize-none rounded-lg border border-slate-800 bg-slate-950/60 px-4 py-3 font-sans text-sm leading-relaxed text-slate-200 placeholder:text-slate-600 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 focus:outline-none transition-all"
        />
      </div>

      {/* Color Themes */}
      <div className="flex flex-col gap-2">
        <label className="font-mono text-xs text-slate-500">COLOR ACCENT</label>
        <div className="flex flex-wrap gap-2.5">
          {colorOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              id={`color-opt-${opt.value}`}
              onClick={() => setColor(opt.value)}
              className={`h-7 w-7 cursor-pointer rounded-full border transition-all ${
                opt.bg
              } ${
                color === opt.value
                  ? `scale-110 ring-2 ring-offset-2 ring-offset-[#0c0f17] ${opt.ring}`
                  : "hover:scale-105 opacity-70"
              } flex items-center justify-center`}
              title={opt.label}
            >
              {color === opt.value && <Check className="h-3.5 w-3.5 text-slate-300" />}
            </button>
          ))}
        </div>
      </div>

      {/* Tags Block */}
      <div className="flex flex-col gap-2">
        <label className="font-mono text-xs text-slate-500" htmlFor="editor-tags">
          TAG CATEGORIES
        </label>
        <div className="flex flex-col gap-2 rounded-lg border border-slate-800 bg-slate-950/40 p-3">
          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 font-mono text-xs text-slate-300"
              >
                #{tag}
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  className="rounded p-0.5 text-slate-500 hover:bg-slate-700 hover:text-slate-300"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </span>
            ))}
            {tags.length === 0 && (
              <span className="text-xs text-slate-600 italic">No tags added yet</span>
            )}
          </div>
          <div className="mt-1 flex items-center gap-2">
            <input
              id="editor-tags"
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleAddTag}
              placeholder="Add tag and press Enter..."
              className="flex-1 bg-transparent px-1 py-1 font-mono text-xs text-slate-300 focus:outline-none placeholder:text-slate-600"
            />
            {tagInput && (
              <span className="font-mono text-[9px] text-slate-500">Press Enter</span>
            )}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="mt-2 flex items-center justify-end gap-3 border-t border-slate-800/60 pt-4">
        {activeNote && (
          <button
            id="editor-cancel-btn"
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="cursor-pointer rounded-lg border border-slate-800 px-4 py-2 font-heading text-sm font-medium text-slate-400 transition-colors hover:bg-slate-850 hover:text-slate-200 disabled:opacity-50"
          >
            Cancel
          </button>
        )}
        <button
          id="editor-save-btn"
          type="submit"
          disabled={isSaving || isFormEmpty}
          className="flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-indigo-500 px-5 py-2 font-heading text-sm font-semibold text-white shadow-lg shadow-indigo-500/15 transition-all hover:-translate-y-0.5 hover:from-indigo-550 hover:to-indigo-500 hover:shadow-indigo-500/25 active:translate-y-0 disabled:translate-y-0 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 disabled:shadow-none"
        >
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving note...
            </>
          ) : (
            <>
              {activeNote ? "Update and Persist" : "Post Note to DB"}
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </form>
  );
};
