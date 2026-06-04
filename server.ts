import express from "express";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Define Note interface for back-end database
interface Note {
  id: string;
  title: string;
  content: string;
  color: string;
  tags: string[];
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

const DB_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DB_DIR, "notes-db.json");

// Helper to load notes with fallback to seed data
function loadNotes(): Note[] {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (!fs.existsSync(DB_FILE)) {
      const seedNotes: Note[] = [
        {
          id: "welcome-note",
          title: "📌 Welcome to Simple Notes!",
          content: "This is a full-stack Note-taking Application designed with React, Tailwind CSS, and a persistent server-side API.\n\nHere is how the request-response cycle works:\n1. Your browser makes a request (GET/POST/PUT/DELETE) to this Express backend.\n2. The server processes the request, safely reads or writes to the database file, and sends back structured JSON data.\n3. The React app updates state dynamically and renders changes with beautiful frame-rate independent animations.\n\nTry writing a new note, applying color themes, pinning important info, or editing tags!",
          color: "indigo",
          tags: ["Guide", "Architecture"],
          isPinned: true,
          createdAt: new Date(Date.now() - 3600000).toISOString(),
          updatedAt: new Date(Date.now() - 3600000).toISOString(),
        },
        {
          id: "features-note",
          title: "💡 Interactive Features Tour",
          content: "Explore the different capabilities on this page:\n\n• **Color Themes**: Select from Amber, Slate, Indigo, Emerald, or Rose to keep your dashboard visually distinct.\n• **Filter & Search**: Type keywords or click tags to filter your list instantly.\n• **Dynamic Sorting**: Arrange thoughts by latest updates or name.",
          color: "emerald",
          tags: ["Tips", "Interactive"],
          isPinned: false,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
      ];
      fs.writeFileSync(DB_FILE, JSON.stringify(seedNotes, null, 2), "utf-8");
      return seedNotes;
    }
    const data = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Error loading notes database:", err);
    return [];
  }
}

// Helper to save notes
function saveNotes(notes: Note[]): boolean {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(notes, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.error("Error saving notes database:", err);
    return false;
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for body-parsing
  app.use(express.json());

  // ----------------------------------------
  // API Routes
  // ----------------------------------------

  // Get all notes
  app.get("/api/notes", (req, res) => {
    const notes = loadNotes();
    res.json({ notes });
  });

  // Get a single note
  app.get("/api/notes/:id", (req, res) => {
    const notes = loadNotes();
    const note = notes.find((n) => n.id === req.params.id);
    if (!note) {
      return res.status(404).json({ error: "Note not found" });
    }
    res.json({ note });
  });

  // Create a new note
  app.post("/api/notes", (req, res) => {
    const { title, content, color, tags, isPinned } = req.body;
    
    if (typeof title !== "string" || typeof content !== "string") {
      return res.status(400).json({ error: "Title and content must be strings" });
    }

    const notes = loadNotes();
    const newNote: Note = {
      id: "note_" + Math.random().toString(36).substring(2, 11),
      title: title || "Untitled Note",
      content,
      color: color || "neutral",
      tags: Array.isArray(tags) ? tags : [],
      isPinned: !!isPinned,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    notes.push(newNote);
    if (saveNotes(notes)) {
      res.status(201).json({ note: newNote, message: "Note saved successfully" });
    } else {
      res.status(500).json({ error: "Failed to persist note" });
    }
  });

  // Update a note
  app.put("/api/notes/:id", (req, res) => {
    const id = req.params.id;
    const { title, content, color, tags, isPinned } = req.body;

    const notes = loadNotes();
    const index = notes.findIndex((n) => n.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Note not found" });
    }

    const currentNote = notes[index];
    const updatedNote: Note = {
      ...currentNote,
      title: typeof title === "string" ? title : currentNote.title,
      content: typeof content === "string" ? content : currentNote.content,
      color: typeof color === "string" ? color : currentNote.color,
      tags: Array.isArray(tags) ? tags : currentNote.tags,
      isPinned: typeof isPinned === "boolean" ? isPinned : currentNote.isPinned,
      updatedAt: new Date().toISOString(),
    };

    notes[index] = updatedNote;
    if (saveNotes(notes)) {
      res.json({ note: updatedNote, message: "Note updated successfully" });
    } else {
      res.status(500).json({ error: "Failed to persist note update" });
    }
  });

  // Delete a note
  app.delete("/api/notes/:id", (req, res) => {
    const id = req.params.id;
    const notes = loadNotes();
    const noteExists = notes.some((n) => n.id === id);
    
    if (!noteExists) {
      return res.status(404).json({ error: "Note not found" });
    }

    const filtered = notes.filter((n) => n.id !== id);
    if (saveNotes(filtered)) {
      res.json({ message: "Note deleted successfully", id });
    } else {
      res.status(500).json({ error: "Failed to delete note from storage" });
    }
  });

  // ----------------------------------------
  // Vite Integration & Asset Serving
  // ----------------------------------------

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Support modern Vite React routing
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Server] Express full-stack backend running on port ${PORT}`);
  });
}

startServer();
