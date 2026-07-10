import React, { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  Star, 
  Trash2, 
  Download, 
  FileText, 
  MoreVertical, 
  ChevronDown, 
  ChevronUp, 
  FolderOpen, 
  Upload,
  Pin,
  Copy,
  Edit,
  FolderOpen as OpenIcon,
  Download as DownloadIcon,
  X,
  FileSpreadsheet
} from 'lucide-react';
import { getReportFiles, deleteReportFiles, saveReportFiles, clearAllReportFiles } from '../utils/db';

export interface HistoryEntry {
  id: string; // Unique timestamp
  title: string;
  moduleNumber: string;
  descriptionSource: 'ai' | 'manual';
  date: string; // e.g. '09 Jul 2026'
  time: string; // e.g. '10:35 PM'
  timestamp: string; // ISO string
  hasPdf: boolean;
  hasDocx: boolean;
  isPinned: boolean;
  isFavorite: boolean;
}

interface ReportHistoryProps {
  historyList: HistoryEntry[];
  onHistoryUpdate: (newList: HistoryEntry[]) => void;
  onLoadReportData?: (title: string, moduleNumber: string, source: 'ai' | 'manual') => void;
}

const ReportHistory: React.FC<ReportHistoryProps> = ({
  historyList,
  onHistoryUpdate,
  onLoadReportData
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'pdf' | 'docx' | 'ai' | 'manual' | 'today' | 'week' | 'month'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'oldest' | 'favorites' | 'alphabetical'>('recent');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  
  // Custom dialog confirmations
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  // Thumbnails cache state
  const [thumbnails, setThumbnails] = useState<Record<string, string>>({});

  const menuRef = useRef<HTMLDivElement>(null);

  // Load thumbnails when historyList changes
  useEffect(() => {
    const loadThumbnails = async () => {
      const cache: Record<string, string> = {};
      for (const item of historyList) {
        try {
          const files = await getReportFiles(item.id);
          if (files?.thumbnail) {
            cache[item.id] = files.thumbnail;
          }
        } catch (err) {
          console.error('Failed to load thumbnail for', item.id, err);
        }
      }
      setThumbnails(cache);
    };
    loadThumbnails();
  }, [historyList]);

  // Click outside to close actions menu
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setActiveMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Format date checks for Today, Week, Month
  const isInDateRange = (timestampStr: string, range: 'today' | 'week' | 'month') => {
    const date = new Date(timestampStr);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (range === 'today') {
      return date.toDateString() === now.toDateString();
    }
    if (range === 'week') {
      return diffDays <= 7;
    }
    if (range === 'month') {
      return diffDays <= 30;
    }
    return true;
  };

  // Filter and sort history
  const filteredAndSortedList = useMemo(() => {
    let result = [...historyList];

    // Search query matching
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(item => 
        item.title.toLowerCase().includes(query) ||
        item.moduleNumber.toLowerCase().includes(query) ||
        item.date.toLowerCase().includes(query) ||
        (item.descriptionSource === 'ai' ? 'ai' : 'manual').includes(query)
      );
    }

    // Filter Chips
    if (activeFilter === 'pdf') {
      result = result.filter(item => item.hasPdf);
    } else if (activeFilter === 'docx') {
      result = result.filter(item => item.hasDocx);
    } else if (activeFilter === 'ai') {
      result = result.filter(item => item.descriptionSource === 'ai');
    } else if (activeFilter === 'manual') {
      result = result.filter(item => item.descriptionSource === 'manual');
    } else if (activeFilter === 'today') {
      result = result.filter(item => isInDateRange(item.timestamp, 'today'));
    } else if (activeFilter === 'week') {
      result = result.filter(item => isInDateRange(item.timestamp, 'week'));
    } else if (activeFilter === 'month') {
      result = result.filter(item => isInDateRange(item.timestamp, 'month'));
    }

    // Pinned items partition: Pinned first (sorted by timestamp desc)
    const pinned = result.filter(item => item.isPinned);
    const unpinned = result.filter(item => !item.isPinned);

    const sortFn = (a: HistoryEntry, b: HistoryEntry) => {
      if (sortBy === 'recent') {
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      }
      if (sortBy === 'oldest') {
        return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
      }
      if (sortBy === 'favorites') {
        if (a.isFavorite && !b.isFavorite) return -1;
        if (!a.isFavorite && b.isFavorite) return 1;
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      }
      if (sortBy === 'alphabetical') {
        return a.title.localeCompare(b.title);
      }
      return 0;
    };

    // Sort unpinned lists
    unpinned.sort(sortFn);
    // Sort pinned lists always by recent timestamp
    pinned.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return [...pinned, ...unpinned];
  }, [historyList, searchQuery, activeFilter, sortBy]);

  // Download trigger
  const handleDownloadFile = async (id: string, format: 'pdf' | 'docx', title: string) => {
    try {
      const files = await getReportFiles(id);
      if (!files) {
        alert('File not found in storage.');
        return;
      }
      const blob = format === 'pdf' ? files.pdfBlob : files.docxBlob;
      if (!blob) {
        alert(`No ${format.toUpperCase()} binary data saved for this entry.`);
        return;
      }
      
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${title.replace(/\s+/g, '_')}_Report.${format}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert('Failed to retrieve file from database.');
    }
  };

  // Open file in browser (PDF only)
  const handleOpenFile = async (id: string) => {
    try {
      const files = await getReportFiles(id);
      if (!files || !files.pdfBlob) {
        alert('PDF not found in storage.');
        return;
      }
      const url = URL.createObjectURL(files.pdfBlob);
      window.open(url, '_blank');
    } catch (err) {
      console.error(err);
    }
  };

  // Star & Pin triggers
  const handleToggleFavorite = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const updated = historyList.map(item => 
      item.id === id ? { ...item, isFavorite: !item.isFavorite } : item
    );
    onHistoryUpdate(updated);
  };

  const handleTogglePin = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const updated = historyList.map(item => 
      item.id === id ? { ...item, isPinned: !item.isPinned } : item
    );
    onHistoryUpdate(updated);
  };

  // Rename trigger
  const handleRename = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const item = historyList.find(h => h.id === id);
    if (item) {
      setRenameId(id);
      setRenameValue(item.title);
      setActiveMenuId(null);
    }
  };

  const submitRename = () => {
    if (!renameValue.trim() || !renameId) return;
    const updated = historyList.map(item => 
      item.id === renameId ? { ...item, title: renameValue.trim() } : item
    );
    onHistoryUpdate(updated);
    setRenameId(null);
  };

  // Duplicate trigger
  const handleDuplicate = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const item = historyList.find(h => h.id === id);
    if (!item) return;

    const newId = Date.now().toString();
    const dupEntry: HistoryEntry = {
      ...item,
      id: newId,
      title: `${item.title} (Copy)`,
      timestamp: new Date().toISOString(),
      isPinned: false,
      isFavorite: false
    };

    try {
      // Copy files in IndexedDB
      const files = await getReportFiles(id);
      if (files) {
        await saveReportFiles(newId, files.pdfBlob, files.docxBlob, files.thumbnail);
      }
      onHistoryUpdate([dupEntry, ...historyList]);
      setActiveMenuId(null);
    } catch (err) {
      console.error('Failed to duplicate:', err);
    }
  };

  // Delete trigger
  const handleDelete = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    try {
      await deleteReportFiles(id);
      const updated = historyList.filter(item => item.id !== id);
      onHistoryUpdate(updated);
      setActiveMenuId(null);
      if (expandedId === id) setExpandedId(null);
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  // Clear all
  const handleClearAll = async () => {
    try {
      await clearAllReportFiles();
      onHistoryUpdate([]);
      setShowClearConfirm(false);
      setExpandedId(null);
    } catch (err) {
      console.error(err);
    }
  };

  // Export JSON
  const handleExportJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(historyList, null, 2));
    const dlAnchorElem = document.createElement('a');
    dlAnchorElem.setAttribute("href", dataStr);
    dlAnchorElem.setAttribute("download", `SIMATS_Report_History_${new Date().toISOString().split('T')[0]}.json`);
    dlAnchorElem.click();
  };

  // Import JSON
  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          if (Array.isArray(parsed)) {
            // Merge with existing avoiding duplicates
            const existingIds = new Set(historyList.map(h => h.id));
            const newEntries = parsed.filter((item: any) => item && item.id && !existingIds.has(item.id)) as HistoryEntry[];
            onHistoryUpdate([...newEntries, ...historyList]);
            alert(`Imported ${newEntries.length} history records successfully.`);
          } else {
            alert('Invalid JSON schema.');
          }
        } catch (err) {
          alert('Failed to parse history JSON file.');
        }
      };
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-transparent">
      
      {/* Header controls & Export menu */}
      <div className="flex items-center justify-between px-2.5 pb-2">
        <span className="text-[10px] font-bold text-[#6B7280] dark:text-slate-500 uppercase tracking-widest">
          REPORT HISTORY
        </span>
        
        {/* Import/Export tiny triggers */}
        <div className="flex items-center gap-2">
          <label className="hover:text-[#5B5FEF] text-[10px] font-bold text-[#6B7280] cursor-pointer flex items-center gap-1 transition-colors">
            <Upload className="w-3 h-3" />
            Import
            <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
          </label>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <button 
            type="button" 
            onClick={handleExportJson}
            className="hover:text-[#5B5FEF] text-[10px] font-bold text-[#6B7280] cursor-pointer flex items-center gap-1 border-none bg-transparent transition-colors"
          >
            <Download className="w-3 h-3" />
            Export
          </button>
        </div>
      </div>

      {/* Search Input bar */}
      <div className="px-2 mb-2 relative">
        <input
          type="text"
          placeholder="Search Reports..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full h-8 pl-8 pr-3 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg outline-none text-slate-800 dark:text-slate-100 transition-all focus:border-[#5B5FEF] focus:ring-2 focus:ring-[#5B5FEF]/10 font-semibold"
        />
        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-4.5 top-1/2 -translate-y-1/2" />
        {searchQuery && (
          <button 
            onClick={() => setSearchQuery('')}
            className="absolute right-4.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 border-none bg-transparent cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Scrollable Filter Chips row */}
      <div className="flex items-center gap-1.5 px-2 pb-3.5 overflow-x-auto thin-scrollbar select-none flex-shrink-0">
        {(['all', 'pdf', 'docx', 'ai', 'manual', 'today', 'week', 'month'] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setActiveFilter(f)}
            className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap border ${
              activeFilter === f
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 border-slate-900 dark:border-white shadow-xs'
                : 'bg-white text-slate-500 hover:text-[#111827] dark:bg-slate-900 dark:text-slate-450 border-slate-200 dark:border-slate-800'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Favorites & Sorting select row */}
      <div className="flex justify-between items-center px-2 pb-2 select-none border-b border-slate-100 dark:border-slate-800/80 mb-2">
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="text-[10px] font-bold text-slate-400 dark:text-slate-500 bg-transparent border-none outline-none cursor-pointer hover:text-slate-700 dark:hover:text-slate-350"
        >
          <option value="recent">Recent First ▾</option>
          <option value="oldest">Oldest First ▾</option>
          <option value="favorites">Favorites ▾</option>
          <option value="alphabetical">A-Z Name ▾</option>
        </select>
        
        {/* Total indicator */}
        <span className="text-[9px] font-black text-slate-400 dark:text-slate-550 uppercase tracking-widest">
          {filteredAndSortedList.length} items
        </span>
      </div>

      {/* Card list timeline frame */}
      <div className="flex-1 overflow-y-auto thin-scrollbar pr-1 relative space-y-3 px-1 min-h-0">
        <AnimatePresence initial={false}>
          {filteredAndSortedList.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="py-12 px-4 text-center flex flex-col items-center justify-center"
            >
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-850 flex items-center justify-center mb-3">
                <FileText className="w-6 h-6 text-slate-400" />
              </div>
              <h4 className="text-[12px] font-black text-slate-700 dark:text-slate-300">
                No reports generated yet.
              </h4>
              <p className="text-[10px] text-slate-400 mt-1 leading-relaxed max-w-[160px] mx-auto">
                Generate your first report to see it here.
              </p>
            </motion.div>
          ) : (
            filteredAndSortedList.map((entry) => {
              const isExpanded = expandedId === entry.id;
              const hasThumbnail = !!thumbnails[entry.id];

              return (
                <motion.div
                  key={entry.id}
                  layoutId={`card-${entry.id}`}
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  onClick={() => setExpandedId(isExpanded ? null : entry.id)}
                  className={`saas-card relative p-3 rounded-2xl border bg-white dark:bg-[#121824] hover:-translate-y-[1.5px] hover:shadow-md cursor-pointer transition-all duration-200 select-none group border-slate-200/80 dark:border-slate-800 ${
                    isExpanded ? 'ring-1.5 ring-[#5B5FEF]/30 dark:ring-indigo-500/25 border-transparent' : ''
                  }`}
                >
                  
                  {/* Pin & Star top overlay triggers */}
                  <div className="absolute top-2.5 right-8 flex items-center gap-1.5 z-10">
                    <button
                      type="button"
                      onClick={(e) => handleTogglePin(entry.id, e)}
                      className={`p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border-none bg-transparent cursor-pointer ${
                        entry.isPinned ? 'text-[#5B5FEF]' : 'text-slate-350 dark:text-slate-650 opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <Pin className={`w-3.5 h-3.5 ${entry.isPinned ? 'fill-current' : ''}`} />
                    </button>
                    
                    <button
                      type="button"
                      onClick={(e) => handleToggleFavorite(entry.id, e)}
                      className={`p-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border-none bg-transparent cursor-pointer ${
                        entry.isFavorite ? 'text-amber-500' : 'text-slate-350 dark:text-slate-650 opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${entry.isFavorite ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {/* Actions Dropdown menu toggle */}
                  <div className="absolute top-2.5 right-2.5 z-10" ref={activeMenuId === entry.id ? menuRef : null}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveMenuId(activeMenuId === entry.id ? null : entry.id);
                      }}
                      className="w-5.5 h-5.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 flex items-center justify-center border-none bg-transparent cursor-pointer transition-colors"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    <AnimatePresence>
                      {activeMenuId === entry.id && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95, y: -4 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95, y: -4 }}
                          className="absolute right-0 mt-1 w-32 bg-white dark:bg-[#1f2937] border border-slate-200 dark:border-slate-700 shadow-lg rounded-lg py-1 text-left z-30"
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedId(entry.id);
                              setActiveMenuId(null);
                            }}
                            className="w-full text-left px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 border-none bg-transparent cursor-pointer"
                          >
                            <OpenIcon className="w-3.5 h-3.5 text-slate-400" />
                            Open
                          </button>
                          
                          {entry.hasPdf && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDownloadFile(entry.id, 'pdf', entry.title);
                                setActiveMenuId(null);
                              }}
                              className="w-full text-left px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 border-none bg-transparent cursor-pointer"
                            >
                              <DownloadIcon className="w-3.5 h-3.5 text-rose-500" />
                              Get PDF
                            </button>
                          )}

                          {entry.hasDocx && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDownloadFile(entry.id, 'docx', entry.title);
                                setActiveMenuId(null);
                              }}
                              className="w-full text-left px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 border-none bg-transparent cursor-pointer"
                            >
                              <DownloadIcon className="w-3.5 h-3.5 text-indigo-500" />
                              Get DOCX
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={(e) => handleRename(entry.id, e)}
                            className="w-full text-left px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 border-none bg-transparent cursor-pointer"
                          >
                            <Edit className="w-3.5 h-3.5 text-slate-400" />
                            Rename
                          </button>

                          <button
                            type="button"
                            onClick={(e) => handleDuplicate(entry.id, e)}
                            className="w-full text-left px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-1.5 border-none bg-transparent cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5 text-slate-400" />
                            Duplicate
                          </button>

                          <div className="h-px bg-slate-150 dark:bg-slate-700 my-1" />

                          <button
                            type="button"
                            onClick={(e) => handleDelete(entry.id, e)}
                            className="w-full text-left px-3 py-1.5 text-xs text-red-500 hover:bg-red-500/10 flex items-center gap-1.5 border-none bg-transparent cursor-pointer font-semibold"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Main header: icon, title, datetime */}
                  <div className="flex gap-3">
                    {/* Thumbnail Generation fallback to PDF/DOCX icon */}
                    <div className="w-10 h-13 rounded-md bg-slate-100 dark:bg-slate-850 flex items-center justify-center flex-shrink-0 border border-slate-200/50 dark:border-slate-800 shadow-xs overflow-hidden relative">
                      {hasThumbnail ? (
                        <img 
                          src={thumbnails[entry.id]} 
                          alt="preview" 
                          className="w-full h-full object-cover" 
                        />
                      ) : (
                        <FileText className={`w-5.5 h-5.5 ${entry.hasPdf ? 'text-rose-500' : 'text-indigo-500'}`} />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
                      <div>
                        <h4 className="text-[12px] font-black text-slate-800 dark:text-slate-250 truncate w-full pr-14 leading-tight">
                          {entry.title}
                        </h4>
                        
                        {/* Date Time rendering */}
                        <p className="text-[9px] text-[#6B7280] dark:text-slate-500 font-bold uppercase tracking-wider mt-1">
                          {entry.date} at {entry.time}
                        </p>
                      </div>

                      {/* Small badge list */}
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className="text-[9px] font-black text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-850 border border-slate-200/40 dark:border-slate-800/80 px-1.5 py-0.5 rounded uppercase">
                          {entry.moduleNumber}
                        </span>
                        
                        <span className={`text-[9px] font-black px-1.5 py-0.5 rounded uppercase border ${
                          entry.descriptionSource === 'ai'
                            ? 'bg-indigo-500/5 text-[#5B5FEF] border-indigo-500/10'
                            : 'bg-emerald-500/5 text-emerald-500 border-emerald-500/10'
                        }`}>
                          {entry.descriptionSource === 'ai' ? 'AI' : 'Manual'}
                        </span>

                        {entry.hasPdf && (
                          <span className="text-[8px] font-bold bg-rose-500/10 text-rose-500 px-1 py-0.2 rounded uppercase border border-rose-500/10">
                            PDF
                          </span>
                        )}

                        {entry.hasDocx && (
                          <span className="text-[8px] font-bold bg-indigo-500/10 text-indigo-500 px-1 py-0.2 rounded uppercase border border-indigo-500/10">
                            DOCX
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Expanded detail accordion drawer */}
                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0, marginTop: 0 }}
                        animate={{ height: 'auto', opacity: 1, marginTop: 12 }}
                        exit={{ height: 0, opacity: 0, marginTop: 0 }}
                        transition={{ duration: 0.2 }}
                        onClick={(e) => e.stopPropagation()}
                        className="overflow-hidden border-t border-slate-100 dark:border-slate-800 pt-3"
                      >
                        <div className="grid grid-cols-2 gap-x-2 gap-y-2 text-[10px] text-slate-500 dark:text-slate-400 bg-slate-50/50 dark:bg-slate-900/50 p-2.5 rounded-xl border border-slate-100 dark:border-slate-850">
                          <div>
                            <span className="font-bold text-slate-400">Method:</span>
                            <p className="font-bold text-slate-700 dark:text-slate-200 mt-0.5 capitalize">{entry.descriptionSource} Generation</p>
                          </div>
                          <div>
                            <span className="font-bold text-slate-400">Section:</span>
                            <p className="font-bold text-slate-700 dark:text-slate-200 mt-0.5">{entry.moduleNumber}</p>
                          </div>
                          <div className="col-span-2">
                            <span className="font-bold text-slate-400">Timestamp:</span>
                            <p className="font-bold text-slate-700 dark:text-slate-200 mt-0.5">{entry.date} at {entry.time}</p>
                          </div>
                        </div>

                        {/* Action buttons list */}
                        <div className="grid grid-cols-2 gap-2 mt-3">
                          {entry.hasPdf && (
                            <button
                              type="button"
                              onClick={() => handleOpenFile(entry.id)}
                              className="h-9 rounded-lg bg-slate-900 text-white dark:bg-white dark:text-slate-950 font-bold text-[11px] flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer border-none shadow-xs"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              Open PDF
                            </button>
                          )}
                          
                          {entry.hasDocx && (
                            <button
                              type="button"
                              onClick={() => handleDownloadFile(entry.id, 'docx', entry.title)}
                              className="h-9 rounded-lg border border-slate-250 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white font-bold text-[11px] flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                            >
                              <FileSpreadsheet className="w-3.5 h-3.5 text-indigo-500" />
                              Get DOCX
                            </button>
                          )}

                          {entry.hasPdf && (
                            <button
                              type="button"
                              onClick={() => handleDownloadFile(entry.id, 'pdf', entry.title)}
                              className="h-9 rounded-lg border border-slate-250 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-white font-bold text-[11px] flex items-center justify-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer col-span-2"
                            >
                              <Download className="w-3.5 h-3.5 text-rose-500" />
                              Download PDF Again
                            </button>
                          )}

                          {onLoadReportData && (
                            <button
                              type="button"
                              onClick={() => {
                                onLoadReportData(entry.title, entry.moduleNumber, entry.descriptionSource);
                                alert('Loaded settings and configs into current editor workflow.');
                              }}
                              className="h-9 rounded-lg border border-indigo-100 bg-indigo-500/5 hover:bg-indigo-500/10 text-[#5B5FEF] font-bold text-[11px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer col-span-2"
                            >
                              <FolderOpen className="w-3.5 h-3.5" />
                              Load to Active Editor
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDelete(entry.id)}
                            className="h-9 rounded-lg bg-red-500/10 text-red-500 font-bold text-[11px] flex items-center justify-center gap-1.5 hover:bg-red-500/15 transition-colors cursor-pointer col-span-2 border-none"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Delete History
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Downward/Upward chevron indicator in card footer */}
                  <div className="flex items-center justify-center text-slate-300 dark:text-slate-750 group-hover:text-slate-400 mt-2 transition-colors">
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>

                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      {/* Clear all triggers dialog */}
      <div className="pt-2 px-2 flex-shrink-0">
        <button
          type="button"
          onClick={() => setShowClearConfirm(true)}
          disabled={historyList.length === 0}
          className="w-full h-9 flex items-center justify-center gap-1.5 py-1 px-3 rounded-lg text-[#6B7280] hover:bg-red-500/10 hover:text-red-500 border border-[#E5E7EB] dark:border-slate-800 transition-colors text-[11px] font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear History
        </button>
      </div>

      {/* Inline confirmation alert portal triggers */}
      <AnimatePresence>
        {showClearConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs px-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 max-w-xs w-full text-center shadow-xl"
            >
              <h3 className="text-sm font-black text-slate-800 dark:text-slate-100 mb-2">
                Delete all generated report history?
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-4 leading-relaxed font-semibold">
                This action is irreversible. All cached PDFs, Word files, and history records will be cleared.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(false)}
                  className="flex-1 h-9 rounded-lg border border-slate-250 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="flex-1 h-9 rounded-lg bg-red-655 text-white dark:bg-red-600 font-bold text-xs cursor-pointer border-none"
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Inline Rename input prompt */}
      <AnimatePresence>
        {renameId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs px-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 max-w-xs w-full shadow-xl"
            >
              <h3 className="text-xs font-black text-slate-800 dark:text-slate-100 mb-2 uppercase tracking-widest text-center">
                Rename Report
              </h3>
              <input
                type="text"
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                className="w-full h-9 px-3 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg outline-none text-slate-800 dark:text-slate-100 transition-all focus:border-[#5B5FEF] font-bold mb-4"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRenameId(null)}
                  className="flex-1 h-9 rounded-lg border border-slate-250 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={submitRename}
                  className="flex-1 h-9 rounded-lg bg-gradient-to-r from-[#5B5FEF] to-[#EC4899] text-white font-bold text-xs cursor-pointer border-none"
                >
                  Rename
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ReportHistory;
export {};
