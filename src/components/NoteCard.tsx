import React from "react";
import { Note } from "../types";
import { Pin, Trash2, Calendar, Edit3 } from "lucide-react";
import { motion } from "motion/react";

interface NoteCardProps {
  note: Note;
  onEdit: (note: Note) => void;
  onDelete: (id: string) => void;
  onTogglePin: (note: Note) => void;
}

const colorThemes: Record<string, { border: string; bg: string; text: string; badge: string; circle: string }> = {
  neutral: {
    border: "border-slate-800",
    bg: "bg-slate-900/60",
    text: "text-slate-200",
    badge: "bg-slate-800/80 text-slate-300 border-slate-700/50",
    circle: "bg-slate-500",
  },
  indigo: {
    border: "border-indigo-900/50",
    bg: "bg-indigo-950/20",
    text: "text-indigo-200",
    badge: "bg-indigo-950/60 text-indigo-300 border-indigo-800/30",
    circle: "bg-indigo-500",
  },
  amber: {
    border: "border-amber-900/50",
    bg: "bg-amber-950/15",
    text: "text-amber-200",
    badge: "bg-amber-950/50 text-amber-300 border-amber-800/30",
    circle: "bg-amber-500",
  },
  rose: {
    border: "border-rose-900/50",
    bg: "bg-rose-950/15",
    text: "text-rose-200",
    badge: "bg-rose-950/50 text-rose-300 border-rose-800/30",
    circle: "bg-rose-500",
  },
  emerald: {
    border: "border-emerald-900/50",
    bg: "bg-emerald-950/15",
    text: "text-emerald-200",
    badge: "bg-emerald-950/50 text-emerald-300 border-emerald-800/30",
    circle: "bg-emerald-500",
  },
};

export const NoteCard: React.FC<NoteCardProps> = ({
  note,
  onEdit,
  onDelete,
  onTogglePin,
}) => {
  const theme = colorThemes[note.color] || colorThemes.neutral;

  // Format date readable
  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2 }}
      className={`group relative flex flex-col justify-between rounded-xl border ${theme.border} ${theme.bg} p-5 shadow-lg backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:shadow-indigo-500/5 hover:shadow-xl`}
      id={`note-card-${note.id}`}
    >
      <div>
        {/* Top bar */}
        <div className="mb-3 flex items-start justify-between gap-3">
          <h3 className={`font-heading text-lg font-semibold tracking-tight ${theme.text} line-clamp-1`}>
            {note.title || "Untitled Note"}
          </h3>
          <button
            id={`pin-btn-${note.id}`}
            onClick={(e) => {
              e.stopPropagation();
              onTogglePin(note);
            }}
            className={`cursor-pointer rounded-lg p-1.5 transition-colors ${
              note.isPinned
                ? "bg-amber-500/10 text-amber-500 hover:bg-amber-500/20"
                : "text-slate-500 hover:bg-slate-800 hover:text-slate-300"
            }`}
            title={note.isPinned ? "Unpin Note" : "Pin Note"}
          >
            <Pin className={`h-4.5 w-4.5 ${note.isPinned ? "fill-amber-500/20" : ""}`} />
          </button>
        </div>

        {/* Content Preview */}
        <p className="mb-4 whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-300 line-clamp-5">
          {note.content}
        </p>
      </div>

      <div>
        {/* Badges / Tags */}
        {note.tags && note.tags.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-1.5">
            {note.tags.map((tag) => (
              <span
                key={tag}
                className={`rounded-md border px-2 py-0.5 text-xs font-medium font-mono ${theme.badge}`}
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Bottom Panel */}
        <div className="flex items-center justify-between border-t border-slate-800/60 pt-3 text-slate-500">
          <div className="flex items-center gap-1.5 font-mono text-xs">
            <Calendar className="h-3.5 w-3.5" />
            <span>{formatDate(note.updatedAt)}</span>
          </div>

          <div className="flex items-center gap-1 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            <button
              id={`edit-btn-${note.id}`}
              onClick={() => onEdit(note)}
              className="cursor-pointer rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-200"
              title="Edit Note"
            >
              <Edit3 className="h-4 w-4" />
            </button>
            <button
              id={`delete-btn-${note.id}`}
              onClick={() => onDelete(note.id)}
              className="cursor-pointer rounded-md p-1.5 text-red-500/85 transition-colors hover:bg-red-500/10 hover:text-red-400"
              title="Delete Note"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
