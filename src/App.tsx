import { useState, useEffect, useMemo } from "react";
import { Note, NoteFilter, SortField, SortOrder } from "./types";
import { NoteCard } from "./components/NoteCard";
import { NoteEditor } from "./components/NoteEditor";
import {
  FileText,
  Search,
  Server,
  Database,
  ArrowUpDown,
  RefreshCw,
  FolderMinus,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Hash,
  Terminal,
  Activity,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface RequestLog {
  id: string;
  timestamp: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
  url: string;
  status: number;
  durationMs: number;
}

export default function App() {
  // State variables
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  const [activeNote, setActiveNote] = useState<Note | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  // Filtering & Sorting State
  const [search, setSearch] = useState("");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortField>("updatedAt");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");

  // Server performance monitoring logs
  const [logs, setLogs] = useState<RequestLog[]>([]);
  const [backendUrl] = useState("/api/notes");

  // Helper to add mock transaction log entries representing real request timings
  const addLog = (method: "GET" | "POST" | "PUT" | "DELETE", url: string, status: number, durationMs: number) => {
    const newLog: RequestLog = {
      id: Math.random().toString(36).substring(7),
      timestamp: new Date().toLocaleTimeString(),
      method,
      url,
      status,
      durationMs,
    };
    setLogs((prev) => [newLog, ...prev].slice(0, 5)); // Keep last 5 transaction records
  };

  // Fetch Notes from Express Backend Database
  const fetchNotes = async () => {
    const startTime = performance.now();
    setLoading(true);
    try {
      const response = await fetch("/api/notes");
      const endTime = performance.now();
      const latency = Math.round(endTime - startTime);
      
      if (!response.ok) {
        throw new Error(`Failed to load: HTTP ${response.status}`);
      }
      
      const data = await response.json();
      setNotes(data.notes || []);
      setError(null);
      addLog("GET", "/api/notes", response.status, latency);
    } catch (err: any) {
      console.error(err);
      setError("Unable to synchronize with local notes database. Is the server running?");
      addLog("GET", "/api/notes", 500, 0);
    } finally {
      setLoading(false);
    }
  };

  // Trigger initial database fetch
  useEffect(() => {
    fetchNotes();
  }, []);

  // Handle Note Save/Create/Update Requests
  const handleSaveNote = async (noteData: {
    id?: string;
    title: string;
    content: string;
    color: string;
    tags: string[];
    isPinned: boolean;
  }) => {
    const startTime = performance.now();
    setIsSaving(true);
    
    const isEditing = !!noteData.id;
    const url = isEditing ? `/api/notes/${noteData.id}` : "/api/notes";
    const method = isEditing ? "PUT" : "POST";

    try {
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(noteData),
      });
      const endTime = performance.now();
      const latency = Math.round(endTime - startTime);

      if (!response.ok) {
        throw new Error(`Server returned HTTP Error ${response.status}`);
      }

      const resJson = await response.json();
      
      // Update local React state efficiently
      if (isEditing) {
        setNotes((prev) =>
          prev.map((n) => (n.id === resJson.note.id ? resJson.note : n))
        );
        // Clear active note being edited
        setActiveNote(null);
      } else {
        setNotes((prev) => [...prev, resJson.note]);
      }
      
      addLog(method, url, response.status, latency);
    } catch (err: any) {
      console.error(err);
      alert(`Save Failure: ${err.message}`);
      addLog(method, url, 500, 0);
    } finally {
      setIsSaving(false);
    }
  };

  // Handle Note Pinned State Toggles
  const handleTogglePin = async (note: Note) => {
    const startTime = performance.now();
    const url = `/api/notes/${note.id}`;
    
    // Optimistic client-side update
    setNotes((prev) =>
      prev.map((n) => (n.id === note.id ? { ...n, isPinned: !n.isPinned, updatedAt: new Date().toISOString() } : n))
    );

    try {
      const response = await fetch(url, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ isPinned: !note.isPinned }),
      });
      const endTime = performance.now();
      const latency = Math.round(endTime - startTime);
      
      if (!response.ok) {
        throw new Error();
      }

      const resJson = await response.json();
      // Sync corrected item from server response
      setNotes((prev) =>
        prev.map((n) => (n.id === note.id ? resJson.note : n))
      );
      addLog("PUT", url, response.status, latency);
    } catch {
      // Revert optimism if server is down
      setNotes((prev) =>
        prev.map((n) => (n.id === note.id ? note : n))
      );
      addLog("PUT", url, 500, 0);
    }
  };

  // Handle Note Deletions
  const handleDeleteNote = async (id: string) => {
    const startTime = performance.now();
    const url = `/api/notes/${id}`;
    
    // Optimistically filter
    const previousNotes = [...notes];
    setNotes((prev) => prev.filter((n) => n.id !== id));
    if (activeNote?.id === id) {
      setActiveNote(null);
    }

    try {
      const response = await fetch(url, {
        method: "DELETE",
      });
      const endTime = performance.now();
      const latency = Math.round(endTime - startTime);

      if (!response.ok) {
        throw new Error();
      }
      addLog("DELETE", url, response.status, latency);
    } catch {
      // Revert if API fails
      setNotes(previousNotes);
      alert("Failed to delete Note from backend database.");
      addLog("DELETE", url, 500, 0);
    }
  };

  // Compile unique lists of all existing tags across notes to display in tag filters
  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    notes.forEach((note) => {
      if (note.tags) {
        note.tags.forEach((t) => tagSet.add(t));
      }
    });
    return Array.from(tagSet);
  }, [notes]);

  // Handle Sorting & Searching calculations
  const filteredAndSortedNotes = useMemo(() => {
    // 1. Search Query and Selected Tag
    let result = notes.filter((note) => {
      const matchSearch =
        note.title.toLowerCase().includes(search.toLowerCase()) ||
        note.content.toLowerCase().includes(search.toLowerCase()) ||
        (note.tags && note.tags.some((t) => t.toLowerCase().includes(search.toLowerCase())));
      
      const matchTag = selectedTag ? note.tags && note.tags.includes(selectedTag) : true;
      
      return matchSearch && matchTag;
    });

    // 2. Sorting function (always keep pinned at top first, then user's selected Sort Option)
    result.sort((a, b) => {
      // Pinned status priority
      if (a.isPinned && !b.isPinned) return -1;
      if (!a.isPinned && b.isPinned) return 1;

      // Secondary sorting based on fields
      let comparison = 0;
      if (sortBy === "updatedAt") {
        comparison = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      } else {
        comparison = a.title.localeCompare(b.title);
      }

      return sortOrder === "asc" ? comparison : -comparison;
    });

    return result;
  }, [notes, search, selectedTag, sortBy, sortOrder]);

  const toggleSortOrder = () => {
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
  };

  return (
    <div className="min-h-screen pb-16" id="notes-app-root">
      
      {/* Elegantly Crafted Navigation Header */}
      <header className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#0c0f17]/95 px-6 py-4 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-md shadow-indigo-500/20">
              <FileText className="h-5.5 w-5.5 text-white" />
            </div>
            <div>
              <h1 className="font-heading text-lg font-bold tracking-tight text-white lg:text-xl">
                Simple Notes
              </h1>
              <p className="font-mono text-[10px] text-slate-500">
                DATABASE STACK // COMPILATION STABLE
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Live syncing status indicator */}
            <div className="flex items-center gap-2 rounded-lg bg-slate-900 border border-slate-800 px-3 py-1.5 font-mono text-xs text-slate-400">
              <div className={`h-2 w-2 rounded-full ${error ? "bg-red-500 animate-pulse" : "bg-emerald-500 animate-pulse"}`} />
              <span className="hidden sm:inline">
                {error ? "Desynced from Server" : "DB Online (Port 3000)"}
              </span>
            </div>

            <button
              id="refresh-db-btn"
              onClick={fetchNotes}
              disabled={loading}
              className="flex cursor-pointer items-center justify-center rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 font-mono text-xs text-slate-400 hover:bg-slate-900 hover:text-slate-200 disabled:opacity-50"
              title="Manual refresh of REST database"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${loading ? "animate-spin text-indigo-400" : ""}`} />
              Fetch
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Layout Block */}
      <main className="mx-auto max-w-7xl px-4 pt-8 lg:px-6">
        
        {/* Error Boundary Announcement */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 flex items-center gap-3 rounded-xl border border-red-900/40 bg-red-950/15 p-4 text-sm text-red-300"
          >
            <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
            <p className="flex-1 font-sans">{error}</p>
            <button
              onClick={fetchNotes}
              className="font-mono text-xs font-semibold underline text-red-400 hover:text-red-300"
            >
              Retry Sync
            </button>
          </motion.div>
        )}

        {/* Dynamic Layout Grid */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          
          {/* LEFT SIDEBAR: Composing desk & API telemetry log */}
          <div className="flex flex-col gap-6 lg:col-span-5">
            
            {/* Quick Context Onboarding Callout */}
            <div className="rounded-2xl border border-slate-800/40 bg-slate-900/10 p-5">
              <h2 className="flex items-center gap-2 font-heading text-sm font-semibold text-slate-200">
                <HelpCircle className="h-4 w-4 text-indigo-400" />
                Vite + Express Architecture
              </h2>
              <p className="mt-2 font-sans text-xs leading-relaxed text-slate-400">
                This app runs a React-Vite web frontend in cooperation with an Express backend server. Since the developer sandbox workspace relies on an optimized Node runtime environment rather than dual runtimes, notes are posted to an Express REST API database engine writing to a JSON storage container. This ensures 100% stable database transactions inside your browsers!
              </p>
            </div>

            {/* Core writing editor */}
            <NoteEditor
              activeNote={activeNote}
              onSave={handleSaveNote}
              onCancel={() => setActiveNote(null)}
              isSaving={isSaving}
            />

            {/* Network Latency Logs Widget */}
            <div className="rounded-2xl border border-slate-800/80 bg-[#0e121f] p-5 shadow-lg">
              <div className="mb-4 flex items-center justify-between border-b border-slate-800/50 pb-2.5">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-emerald-400" />
                  <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-slate-400">
                    HTTP Telegram Traffic Log
                  </h3>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-[9px] text-slate-600">
                  <Terminal className="h-3 w-3" />
                  <span>实时通信</span>
                </div>
              </div>

              {logs.length === 0 ? (
                <div className="py-4 text-center">
                  <p className="font-mono text-xs text-slate-600 italic">No network traffic registered yet.</p>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5">
                  {logs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between rounded-lg bg-slate-950/70 p-2.5 font-mono text-xs border border-slate-900"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            log.method === "GET"
                              ? "bg-emerald-500/10 text-emerald-400"
                              : log.method === "POST"
                              ? "bg-indigo-500/10 text-indigo-400"
                              : log.method === "PUT"
                              ? "bg-amber-500/10 text-amber-400"
                              : "bg-red-500/10 text-red-400"
                          }`}
                        >
                          {log.method}
                        </span>
                        <span className="text-slate-400 text-[11px] truncate max-w-[140px]" title={log.url}>
                          {log.url}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <span className={`text-[11px] font-bold ${log.status >= 200 && log.status < 300 ? "text-emerald-500" : "text-red-400"}`}>
                          {log.status}
                        </span>
                        <span className="text-slate-600 text-[10px]">
                          {log.durationMs}ms
                        </span>
                        <span className="text-slate-600 text-[9px]">
                          {log.timestamp}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

          {/* MAIN COLUMN: Search, tags and Note Vault Grid */}
          <div className="flex flex-col gap-6 lg:col-span-7">
            
            {/* Filters panel containing search input, sorting selectors, and tags row */}
            <div className="flex flex-col gap-4 rounded-2xl border border-slate-800/80 bg-slate-900/20 p-5 shadow-lg">
              
              {/* Search block and Sort order toggle */}
              <div className="flex flex-wrap items-center gap-3">
                
                {/* Search Inputs */}
                <div className="relative flex-1 min-w-[240px]">
                  <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="table-search"
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search folder details, tags, keyword match..."
                    className="w-full rounded-lg border border-slate-800/80 bg-slate-950/60 py-2 pl-9 pr-4 font-sans text-sm text-slate-200 placeholder:text-slate-650 focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 focus:outline-none transition-all"
                  />
                  {search && (
                    <button
                      onClick={() => setSearch("")}
                      className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-slate-300 font-mono text-[10px]"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {/* Sort Field Options */}
                <div className="flex items-center gap-2">
                  <select
                    id="sort-select"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortField)}
                    className="rounded-lg border border-slate-800/80 bg-slate-950/60 py-2.5 px-3 font-mono text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="updatedAt">Sort: Edited Time</option>
                    <option value="title">Sort: Alphabetical</option>
                  </select>

                  <button
                    id="sort-order-toggle"
                    onClick={toggleSortOrder}
                    className="cursor-pointer rounded-lg border border-slate-800/80 bg-slate-950/60 p-2 text-slate-400 hover:bg-slate-900 hover:text-slate-200 transition-colors"
                    title={sortOrder === "asc" ? "Sort Ascending" : "Sort Descending"}
                  >
                    <ArrowUpDown className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Tags Carousel */}
              {allTags.length > 0 && (
                <div className="border-t border-slate-800/40 pt-3 flex flex-col gap-2">
                  <span className="font-mono text-[10px] text-slate-500 tracking-wider">FILTER CATEGORIES</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      id="filter-tag-all"
                      onClick={() => setSelectedTag(null)}
                      className={`cursor-pointer rounded px-2.5 py-1 font-mono text-xs font-semibold border transition-all ${
                        selectedTag === null
                          ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/30 font-bold"
                          : "bg-transparent text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700"
                      }`}
                    >
                      ALL NOTES
                    </button>
                    {allTags.map((tag) => (
                      <button
                        key={tag}
                        id={`filter-tag-${tag}`}
                        onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
                        className={`cursor-pointer rounded px-2.5 py-1 font-mono text-xs border transition-all ${
                          selectedTag === tag
                            ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/30 font-bold"
                            : "bg-transparent text-slate-400 border-slate-800 hover:text-slate-200 hover:border-slate-700"
                        }`}
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Note Grid Vault Area */}
            {loading && notes.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20">
                <RefreshCw className="h-8 w-8 animate-spin text-indigo-500" />
                <p className="mt-4 font-mono text-xs text-slate-500">Retrieving secure note data...</p>
              </div>
            ) : filteredAndSortedNotes.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 p-16 text-center">
                <FolderMinus className="mx-auto h-12 w-12 text-slate-600" />
                <h3 className="mt-4 font-heading text-base font-semibold text-slate-400">
                  {notes.length === 0
                    ? "Your database is empty"
                    : "No matching notes found"}
                </h3>
                <p className="mt-2 font-sans text-xs text-slate-500 max-w-sm">
                  {notes.length === 0
                    ? "Use the form workspace on the left to write and post your first note to the backend storage database."
                    : "Review your search keywords or clear tag filters to discover existing entries."}
                </p>
                {notes.length > 0 && (
                  <button
                    onClick={() => {
                      setSearch("");
                      setSelectedTag(null);
                    }}
                    className="mt-4 rounded-lg bg-slate-800 px-4 py-2 font-mono text-xs text-slate-300 hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2" id="notes-bento-grid">
                <AnimatePresence mode="popLayout">
                  {filteredAndSortedNotes.map((note) => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      onEdit={(n) => {
                        setActiveNote(n);
                        // Optional scroll to top on mobile
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      onDelete={handleDeleteNote}
                      onTogglePin={handleTogglePin}
                    />
                  ))}
                </AnimatePresence>
              </div>
            )}

            {/* Active Edit state toolbar */}
            {activeNote && (
              <div className="flex items-center justify-between rounded-xl bg-indigo-500/5 border border-indigo-500/20 px-4 py-3">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-indigo-400 animate-pulse" />
                  <span className="font-heading text-xs font-semibold text-indigo-300">
                    Currently editing: <strong className="font-bold">"{activeNote.title}"</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveNote(null)}
                  className="font-mono text-[10px] text-slate-500 hover:text-slate-300 uppercase cursor-pointer"
                >
                  Exit Edit Mode
                </button>
              </div>
            )}

          </div>

        </div>
      </main>

    </div>
  );
}
