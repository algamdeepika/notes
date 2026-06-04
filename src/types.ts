export interface Note {
  id: string;
  title: string;
  content: string;
  color: string; // e.g., 'slate', 'amber', 'rose', 'emerald', 'indigo', 'neutral'
  tags: string[];
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SortField = 'updatedAt' | 'title';
export type SortOrder = 'asc' | 'desc';

export interface NoteFilter {
  search: string;
  selectedTag: string | null;
  sortBy: SortField;
  sortOrder: SortOrder;
}
