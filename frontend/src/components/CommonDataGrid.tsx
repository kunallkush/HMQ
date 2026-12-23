import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowDown, ArrowUp, ArrowUpDown, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight,
  Columns3, GripVertical, Pin, PinOff, RefreshCw, RotateCcw, Search,
} from "lucide-react";
import { COMMON_UI } from "@/theme/tokens";

export type PinSide = "left" | "right";

export interface GridColumn<T = any> {
  key: string;
  title: string;
  accessor?: (row: T, index: number) => any;
  render?: (row: T, index: number) => React.ReactNode;
  width?: number;
  align?: "left" | "center" | "right";
  pinned?: boolean | PinSide;
  locked?: boolean;
  defaultVisible?: boolean;
  sortable?: boolean;
}

export interface GridPaginationMeta {
  page: number;
  limit: number;
  total?: number;
  totalRecords?: number;
  totalPages: number;
}

interface GridPrefs {
  order: string[];
  hiddenKeys: string[];
  pinnedMap: Record<string, PinSide>;
  density: "compact" | "comfortable";
}

interface CommonDataGridProps<T extends Record<string, any>> {
  gridId: string;
  columns: GridColumn<T>[];
  data: T[];
  rowKey?: string;
  loading?: boolean;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  onRefresh?: () => void;
  toolbarExtras?: React.ReactNode;
  enableSelection?: boolean;
  onBulkDelete?: (selectedIds: string[]) => void;
  pagination?: {
    meta: GridPaginationMeta;
    onPageChange: (page: number) => void;
    onLimitChange?: (limit: number) => void;
    pageSizeOptions?: number[];
    showQuickJump?: boolean;
  };
  sort?: {
    sortBy: string;
    sortOrder: "asc" | "desc";
    onSortChange: (colKey: string) => void;
  };
  hidePagination?: boolean;
  tableHeight?: string;
}

export function CommonDataGrid<T extends Record<string, any>>({
  gridId,
  columns,
  data,
  rowKey = "_id",
  loading = false,
  searchValue = "",
  onSearchChange,
  searchPlaceholder = "Search records...",
  onRefresh,
  toolbarExtras,
  enableSelection = false,
  pagination,
  sort,
  hidePagination = false,
  tableHeight = "calc(100vh - 335px)",
}: CommonDataGridProps<T>) {
  const storageKey = `hmq_erp_grid_v3_${gridId}`;
  const defaultOrder = useMemo(() => columns.map((c) => c.key), [columns]);
  const defaultOrderSignature = defaultOrder.join("|");
  const defaultHidden = useMemo(
    () => columns.filter((c) => c.defaultVisible === false).map((c) => c.key),
    [columns]
  );

  const defaultPinnedMap = useMemo(() => {
    const map: Record<string, PinSide> = {};
    columns.forEach((c) => {
      if (c.pinned === "right") map[c.key] = "right";
      else if (c.pinned === true || c.pinned === "left") map[c.key] = "left";
    });
    return map;
  }, [columns]);

  const readPrefsFromStorage = useCallback(
    (key: string): GridPrefs => {
      try {
        const raw = localStorage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw);
          const savedOrder: string[] = Array.isArray(parsed.order) ? parsed.order : [];
          const cleanPinnedMap: Record<string, PinSide> = {};
          if (parsed.pinnedMap && typeof parsed.pinnedMap === "object") {
            Object.entries(parsed.pinnedMap).forEach(([k, side]) => {
              if (defaultOrder.includes(k) && (side === "left" || side === "right")) {
                cleanPinnedMap[k] = side;
              }
            });
          }
          if (defaultOrder.length === 0) {
            return {
              order: savedOrder,
              hiddenKeys: parsed.hiddenKeys || defaultHidden,
              pinnedMap: cleanPinnedMap,
              density: parsed.density === "compact" ? "compact" : "comfortable",
            };
          }
          const savedSet = new Set(savedOrder);
          return {
            order: [
              ...savedOrder.filter((k) => defaultOrder.includes(k)),
              ...defaultOrder.filter((k) => !savedSet.has(k)),
            ],
            hiddenKeys: Array.isArray(parsed.hiddenKeys)
              ? parsed.hiddenKeys.filter((k: string) => defaultOrder.includes(k))
              : defaultHidden,
            pinnedMap: cleanPinnedMap,
            density: parsed.density === "compact" ? "compact" : "comfortable",
          };
        }
      } catch {}
      return {
        order: defaultOrder,
        hiddenKeys: defaultHidden,
        pinnedMap: defaultPinnedMap,
        density: "comfortable",
      };
    },
    [defaultOrder, defaultHidden, defaultPinnedMap]
  );

  const [prefs, setPrefs] = useState<GridPrefs>(() => readPrefsFromStorage(storageKey));
  const loadedGridRef = useRef<string>(storageKey);

  useEffect(() => {
    const fresh = readPrefsFromStorage(storageKey);
    loadedGridRef.current = storageKey;
    setPrefs(fresh);
  }, [storageKey, defaultOrderSignature, readPrefsFromStorage]);

  useEffect(() => {
    if (loadedGridRef.current !== storageKey || columns.length === 0) return;
    localStorage.setItem(storageKey, JSON.stringify(prefs));
  }, [prefs, storageKey, columns.length]);

  const [popoverOpen, setPopoverOpen] = useState(false);
  const [colSearch, setColSearch] = useState("");
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [clientPage, setClientPage] = useState(1);
  const [clientLimit, setClientLimit] = useState(10);
  const [limitOpen, setLimitOpen] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchValue);

  useEffect(() => {
    setLocalSearch(searchValue);
  }, [searchValue]);

  useEffect(() => {
    if (!onSearchChange) return;
    if (localSearch === searchValue) return;
    const delay = localSearch.trim() === "" ? 0 : 400;
    const timer = setTimeout(() => {
      onSearchChange(localSearch);
    }, delay);
    return () => clearTimeout(timer);
  }, [localSearch, searchValue, onSearchChange]);

  const popoverRef = useRef<HTMLDivElement>(null);
  const limitDropdownRef = useRef<HTMLDivElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);

  const updateScrollEdges = useCallback(() => {
    const el = tableContainerRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    const hasHorizontalOverflow = scrollWidth > clientWidth + 2;
    setCanScrollLeft(hasHorizontalOverflow && scrollLeft > 2);
    setCanScrollRight(hasHorizontalOverflow && scrollLeft + clientWidth < scrollWidth - 2);
  }, []);

  useEffect(() => {
    const raf = requestAnimationFrame(updateScrollEdges);
    const el = tableContainerRef.current;
    if (!el) return () => cancelAnimationFrame(raf);
    const observer = new ResizeObserver(() => updateScrollEdges());
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, [updateScrollEdges, data, prefs.order, prefs.hiddenKeys, prefs.pinnedMap, loading]);

  const isServerPaginated = Boolean(pagination);
  const activePage = isServerPaginated ? pagination!.meta.page || 1 : clientPage;
  const activeLimit = isServerPaginated ? pagination!.meta.limit || 10 : clientLimit;
  const activeTotal = isServerPaginated
    ? pagination!.meta.totalRecords ?? pagination!.meta.total ?? data.length
    : data.length;
  const activeTotalPages = Math.max(
    1,
    isServerPaginated
      ? pagination!.meta.totalPages || Math.ceil(activeTotal / activeLimit) || 1
      : Math.ceil(activeTotal / activeLimit) || 1
  );
  const pageSizeOptions = pagination?.pageSizeOptions || [5, 10, 20, 50, 100];
  const showQuickJump = pagination?.showQuickJump ?? true;
  const [jumpInput, setJumpInput] = useState(String(activePage));

  useEffect(() => setJumpInput(String(activePage)), [activePage]);
  useEffect(() => {
    if (!isServerPaginated) setClientPage(1);
  }, [data.length, searchValue, isServerPaginated]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) setPopoverOpen(false);
      if (limitDropdownRef.current && !limitDropdownRef.current.contains(e.target as Node)) setLimitOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const prevPageRef = useRef<number>(activePage);
  const pageDirection = activePage >= prevPageRef.current ? 1 : -1;
  useEffect(() => {
    prevPageRef.current = activePage;
  }, [activePage]);

  const handlePageChange = (newPage: number) => {
    const clamped = Math.max(1, Math.min(activeTotalPages, newPage));
    if (isServerPaginated) pagination!.onPageChange(clamped);
    else setClientPage(clamped);
  };

  const handleLimitChange = (newLimit: number) => {
    if (isServerPaginated) pagination!.onLimitChange?.(newLimit);
    else {
      setClientLimit(newLimit);
      setClientPage(1);
    }
  };

  const reorderColumns = useCallback((fromKey: string, toKey: string) => {
    if (!fromKey || !toKey || fromKey === toKey) return;
    setPrefs((prev) => {
      const next = [...prev.order];
      const fromIdx = next.indexOf(fromKey);
      const toIdx = next.indexOf(toKey);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const [item] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, item);

      const targetPinSide = prev.pinnedMap[toKey];
      const nextPinnedMap = { ...prev.pinnedMap };
      if (targetPinSide) nextPinnedMap[fromKey] = targetPinSide;
      else delete nextPinnedMap[fromKey];

      return { ...prev, order: next, pinnedMap: nextPinnedMap };
    });
  }, []);

  const toggleVisibility = useCallback((key: string) => {
    setPrefs((prev) => ({
      ...prev,
      hiddenKeys: prev.hiddenKeys.includes(key)
        ? prev.hiddenKeys.filter((k) => k !== key)
        : [...prev.hiddenKeys, key],
    }));
  }, []);

  const setColumnPin = useCallback((key: string, side: PinSide | null) => {
    setPrefs((prev) => {
      const nextMap = { ...prev.pinnedMap };
      if (!side) delete nextMap[key];
      else nextMap[key] = side;
      return { ...prev, pinnedMap: nextMap };
    });
  }, []);

  const resetPrefs = useCallback(() => {
    setPrefs({
      order: defaultOrder,
      hiddenKeys: defaultHidden,
      pinnedMap: defaultPinnedMap,
      density: "comfortable",
    });
    localStorage.removeItem(storageKey);
  }, [defaultOrder, defaultHidden, defaultPinnedMap, storageKey]);

  const orderedColumns = useMemo(() => {
    const map = new Map(columns.map((c) => [c.key, c]));
    const ordered = prefs.order.map((k) => map.get(k)).filter(Boolean) as GridColumn<T>[];
    return ordered.length === 0 && columns.length > 0 ? columns : ordered;
  }, [columns, prefs.order]);

  const visibleColumns = useMemo(() => {
    const visible = orderedColumns.filter((c) => c.locked || !prefs.hiddenKeys.includes(c.key));
    const leftPinned = visible.filter((c) => prefs.pinnedMap[c.key] === "left");
    const unpinned = visible.filter((c) => !prefs.pinnedMap[c.key]);
    const rightPinned = visible.filter((c) => prefs.pinnedMap[c.key] === "right");
    return [...leftPinned, ...unpinned, ...rightPinned];
  }, [orderedColumns, prefs.hiddenKeys, prefs.pinnedMap]);

  const { leftOffsets, rightOffsets, lastLeftPinnedKey, firstRightPinnedKey } = useMemo(() => {
    const lOffsets: Record<string, number> = {};
    const rOffsets: Record<string, number> = {};
    let lastLeft: string | null = null;
    let firstRight: string | null = null;

    let currentLeft = enableSelection ? 44 : 0;
    for (const col of visibleColumns) {
      if (prefs.pinnedMap[col.key] === "left") {
        lOffsets[col.key] = currentLeft;
        currentLeft += col.width || 160;
        lastLeft = col.key;
      }
    }

    let currentRight = 0;
    for (let i = visibleColumns.length - 1; i >= 0; i--) {
      const col = visibleColumns[i];
      if (prefs.pinnedMap[col.key] === "right") {
        rOffsets[col.key] = currentRight;
        currentRight += col.width || 160;
        firstRight = col.key;
      }
    }

    return {
      leftOffsets: lOffsets,
      rightOffsets: rOffsets,
      lastLeftPinnedKey: lastLeft,
      firstRightPinnedKey: firstRight,
    };
  }, [visibleColumns, prefs.pinnedMap, enableSelection]);

  const paginatedRows = useMemo(() => {
    if (isServerPaginated || hidePagination) return data;
    const start = (activePage - 1) * activeLimit;
    return data.slice(start, start + activeLimit);
  }, [data, activePage, activeLimit, isServerPaginated, hidePagination]);

  const allCurrentSelected =
    paginatedRows.length > 0 && paginatedRows.every((r) => selectedIds.includes(String(r[rowKey])));
  const toggleSelectAll = () => {
    if (allCurrentSelected) {
      const currentSet = new Set(paginatedRows.map((r) => String(r[rowKey])));
      setSelectedIds((prev) => prev.filter((id) => !currentSet.has(id)));
    } else {
      setSelectedIds(Array.from(new Set([...selectedIds, ...paginatedRows.map((r) => String(r[rowKey]))])));
    }
  };
  const toggleRowSelect = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const getPageNumbers = (): (number | "...")[] => {
    if (activeTotalPages <= 7) return Array.from({ length: activeTotalPages }, (_, i) => i + 1);
    if (activePage <= 3) return [1, 2, 3, 4, "...", activeTotalPages];
    if (activePage >= activeTotalPages - 2)
      return [1, "...", activeTotalPages - 3, activeTotalPages - 2, activeTotalPages - 1, activeTotalPages];
    return [1, "...", activePage - 1, activePage, activePage + 1, "...", activeTotalPages];
  };

  const handleQuickJump = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(jumpInput);
    if (!Number.isNaN(target) && target >= 1 && target <= activeTotalPages && target !== activePage)
      handlePageChange(target);
    else setJumpInput(String(activePage));
  };

  const rowPadClass = prefs.density === "compact" ? "py-2.5" : "py-3.5";
  const iconBtnClass =
    "inline-flex items-center justify-center h-8 w-8 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[#2563EB]/50 hover:bg-[#2563EB]/10 hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] disabled:opacity-35 disabled:pointer-events-none transition-all cursor-pointer active:scale-95";
  const startRecord = activeTotal === 0 ? 0 : (activePage - 1) * activeLimit + 1;
  const endRecord = Math.min(activePage * activeLimit, activeTotal);
  const canChangeLimit = !isServerPaginated || Boolean(pagination?.onLimitChange);
  const totalPinnedCount = Object.keys(prefs.pinnedMap).length;

  const renderPinnedShadowOverlay = (colKey: string) => {
    if (colKey === lastLeftPinnedKey) {
      return (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-0 right-0 bottom-0 w-[1.5px] bg-[#2563EB]/35 ${
            canScrollLeft
              ? "after:content-[''] after:absolute after:top-0 after:bottom-0 after:left-full after:w-4 after:bg-gradient-to-r after:from-slate-900/18 dark:after:from-black/55 after:to-transparent"
              : ""
          }`}
        />
      );
    }
    if (colKey === firstRightPinnedKey) {
      return (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-0 left-0 bottom-0 w-[1.5px] bg-[#2563EB]/35 ${
            canScrollRight
              ? "before:content-[''] before:absolute before:top-0 before:bottom-0 before:right-full before:w-4 before:bg-gradient-to-l before:from-slate-900/18 dark:before:from-black/55 before:to-transparent"
              : ""
          }`}
        />
      );
    }
    return null;
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {onSearchChange && (
            <div className="relative w-72">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)]/80 focus:bg-[var(--bg-card)] pl-9 pr-4 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all"
              />
            </div>
          )}
          {toolbarExtras}
        </div>

        <div className="flex items-center gap-2">
          {onRefresh && (
            <button type="button" onClick={onRefresh} title="Refresh dataset" className={COMMON_UI.pillBtnGhost}>
              <RefreshCw size={14} className={loading ? "animate-spin text-[#2563EB]" : ""} />
            </button>
          )}
          <div className="relative" ref={popoverRef}>
            <button type="button" onClick={() => setPopoverOpen((o) => !o)} className={COMMON_UI.pillBtnGhost}>
              <Columns3 size={14} className="text-[#2563EB]" />
              <span>
                Columns ({visibleColumns.length}/{columns.length})
                {totalPinnedCount > 0 ? ` • ${totalPinnedCount} Pinned` : ""}
              </span>
            </button>
            <AnimatePresence>
              {popoverOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.97 }}
                  className="absolute right-0 mt-2 w-80 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-3.5 shadow-2xl z-40"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-[var(--text-primary)]">
                      Pin Left / Right & Reorder
                    </span>
                    <button
                      type="button"
                      onClick={resetPrefs}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                    >
                      <RotateCcw size={11} /> Reset
                    </button>
                  </div>
                  <input
                    type="text"
                    value={colSearch}
                    onChange={(e) => setColSearch(e.target.value)}
                    placeholder="Find column..."
                    className="w-full rounded-lg border border-[var(--border-color)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs mb-2 outline-none focus:border-[#2563EB]"
                  />
                  <div className="max-h-64 overflow-y-auto flex flex-col gap-1 pr-1">
                    {orderedColumns
                      .filter((c) => c.title.toLowerCase().includes(colSearch.toLowerCase()))
                      .map((col) => {
                        const isVis = col.locked || !prefs.hiddenKeys.includes(col.key);
                        const pinSide = prefs.pinnedMap[col.key];
                        return (
                          <div
                            key={col.key}
                            draggable
                            onDragStart={() => setDraggedKey(col.key)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                              if (draggedKey) reorderColumns(draggedKey, col.key);
                              setDraggedKey(null);
                            }}
                            className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-xl bg-[var(--bg-subtle)]/75 hover:bg-[var(--bg-subtle)] text-xs cursor-grab"
                          >
                            <label className="flex items-center gap-2 cursor-pointer select-none min-w-0 flex-1">
                              <GripVertical size={13} className="text-[var(--text-muted)] shrink-0" />
                              <input
                                type="checkbox"
                                checked={isVis}
                                disabled={col.locked}
                                onChange={() => toggleVisibility(col.key)}
                                className="accent-[#2563EB] rounded cursor-pointer shrink-0"
                              />
                              <span className="font-medium text-[var(--text-primary)] truncate">{col.title}</span>
                            </label>

                            <div className="inline-flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                title={pinSide === "left" ? "Unpin Left" : "Pin to Left"}
                                onClick={() => setColumnPin(col.key, pinSide === "left" ? null : "left")}
                                className={`p-1 rounded-lg transition-colors cursor-pointer ${
                                  pinSide === "left"
                                    ? "bg-[#2563EB] text-white"
                                    : "hover:bg-[var(--bg-card)] text-[var(--text-muted)]"
                                }`}
                              >
                                <Pin size={12} className="-rotate-45" />
                              </button>
                              <button
                                type="button"
                                title={pinSide === "right" ? "Unpin Right" : "Pin to Right"}
                                onClick={() => setColumnPin(col.key, pinSide === "right" ? null : "right")}
                                className={`p-1 rounded-lg transition-colors cursor-pointer ${
                                  pinSide === "right"
                                    ? "bg-[#2563EB] text-white"
                                    : "hover:bg-[var(--bg-card)] text-[var(--text-muted)]"
                                }`}
                              >
                                <Pin size={12} className="rotate-45" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div
        ref={tableContainerRef}
        onScroll={updateScrollEdges}
        style={{ height: tableHeight, minHeight: "340px" }}
        className="w-full overflow-auto rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-[0_2px_12px_-2px_rgba(37,99,235,0.06)] flex flex-col justify-between"
      >
        <table className="w-full border-separate border-spacing-0 text-left">
          <thead className="sticky top-0 z-20 bg-[var(--grid-header)]">
            <tr>
              {enableSelection && (
                <th className="sticky left-0 z-30 w-11 px-3.5 py-3.5 bg-[var(--grid-header)] border-b-2 border-b-[#2563EB]/25">
                  <input
                    type="checkbox"
                    checked={allCurrentSelected}
                    onChange={toggleSelectAll}
                    className="accent-[#2563EB] w-3.5 h-3.5 rounded cursor-pointer"
                  />
                </th>
              )}
              {visibleColumns.map((col) => {
                const pinSide = prefs.pinnedMap[col.key];
                const isPinnedLeft = pinSide === "left";
                const isPinnedRight = pinSide === "right";
                const isPinned = Boolean(pinSide);

                return (
                  <th
                    key={col.key}
                    draggable
                    onDragStart={() => setDraggedKey(col.key)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (draggedKey && draggedKey !== col.key) setOverKey(col.key);
                    }}
                    onDragLeave={() => {
                      if (overKey === col.key) setOverKey(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (draggedKey) reorderColumns(draggedKey, col.key);
                      setDraggedKey(null);
                      setOverKey(null);
                    }}
                    onDragEnd={() => {
                      setDraggedKey(null);
                      setOverKey(null);
                    }}
                    style={{
                      minWidth: col.width || 150,
                      left: isPinnedLeft ? leftOffsets[col.key] : undefined,
                      right: isPinnedRight ? rightOffsets[col.key] : undefined,
                    }}
                    className={`group relative px-3.5 py-3.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#1E3A8A] dark:text-[#BFDBFE] bg-[var(--grid-header)] border-b-2 border-b-[#2563EB]/25 select-none cursor-grab whitespace-nowrap transition-colors ${
                      isPinned ? "sticky z-30" : ""
                    } ${draggedKey === col.key ? "crm-th-dragging" : ""} ${
                      overKey === col.key ? "crm-th-over" : ""
                    }`}
                  >
                    <div
                      className={`inline-flex items-center gap-1.5 ${
                        col.align === "center"
                          ? "justify-center w-full"
                          : col.align === "right"
                            ? "justify-end w-full"
                            : ""
                      }`}
                    >
                      <GripVertical
                        size={12}
                        className="text-[#2563EB]/60 group-hover:text-[#2563EB] shrink-0 transition-colors"
                      />
                      {sort && col.sortable ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            sort.onSortChange(col.key);
                          }}
                          title={`Sort by ${col.title}`}
                          className="inline-flex items-center gap-1 hover:text-[#2563EB] cursor-pointer"
                        >
                          <span>{col.title}</span>
                          {sort.sortBy === col.key ? (
                            sort.sortOrder === "asc" ? (
                              <ArrowUp size={12} className="text-[#2563EB]" />
                            ) : (
                              <ArrowDown size={12} className="text-[#2563EB]" />
                            )
                          ) : (
                            <ArrowUpDown size={11} className="opacity-40 group-hover:opacity-90" />
                          )}
                        </button>
                      ) : (
                        <span>{col.title}</span>
                      )}

                      {/* Left / Right Pin Icons */}
                      <span className="inline-flex items-center gap-0.5 ml-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setColumnPin(col.key, pinSide === "left" ? null : "left");
                          }}
                          title={pinSide === "left" ? "Unpin Left" : "Pin Column Left"}
                          className={`p-1 rounded transition-all cursor-pointer ${
                            pinSide === "left"
                              ? "bg-[#2563EB] text-white opacity-100"
                              : "opacity-0 group-hover:opacity-100 hover:bg-[#2563EB]/15 text-[var(--text-muted)] hover:text-[#2563EB]"
                          }`}
                        >
                          <Pin size={12} className="-rotate-45" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setColumnPin(col.key, pinSide === "right" ? null : "right");
                          }}
                          title={pinSide === "right" ? "Unpin Right" : "Pin Column Right"}
                          className={`p-1 rounded transition-all cursor-pointer ${
                            pinSide === "right"
                              ? "bg-[#2563EB] text-white opacity-100"
                              : "opacity-0 group-hover:opacity-100 hover:bg-[#2563EB]/15 text-[var(--text-muted)] hover:text-[#2563EB]"
                          }`}
                        >
                          <Pin size={12} className="rotate-45" />
                        </button>
                        {isPinned && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setColumnPin(col.key, null);
                            }}
                            title="Unpin Column"
                            className="p-1 rounded text-rose-500 hover:bg-rose-500/15 transition-colors cursor-pointer"
                          >
                            <PinOff size={10} />
                          </button>
                        )}
                      </span>
                    </div>

                    {renderPinnedShadowOverlay(col.key)}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="text-[13px]">
            {loading ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <tr key={idx} className="animate-pulse">
                  {visibleColumns.map((col) => (
                    <td key={col.key} className="px-3.5 py-3.5 border-b border-[var(--border-color)]">
                      <div className="h-4 w-3/4 rounded-md bg-[var(--bg-subtle)]" />
                    </td>
                  ))}
                </tr>
              ))
            ) : paginatedRows.length === 0 ? (
              <tr>
                <td
                  colSpan={visibleColumns.length + (enableSelection ? 1 : 0)}
                  className="py-16 text-center text-sm text-[var(--text-muted)]"
                >
                  No matching records found.
                </td>
              </tr>
            ) : (
              paginatedRows.map((row, rowIdx) => {
                const id = String(row[rowKey] ?? rowIdx);
                const isSelected = selectedIds.includes(id);
                const isEven = rowIdx % 2 === 1;
                const serialNumber = (activePage - 1) * activeLimit + rowIdx + 1;
                const rowBgClass = isSelected
                  ? "bg-blue-50 dark:bg-blue-950/70"
                  : isEven
                    ? "bg-[#F8FAFC] dark:bg-[#151E2E]"
                    : "bg-[var(--bg-card)]";

                return (
                  <motion.tr
                    key={`${activePage}-${id}`}
                    initial={{ opacity: 0, x: pageDirection * 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      type: "spring",
                      stiffness: 380,
                      damping: 30,
                      delay: Math.min(rowIdx * 0.014, 0.16),
                    }}
                    className={`group transition-colors hover:bg-[var(--grid-hover)] ${rowBgClass}`}
                  >
                    {enableSelection && (
                      <td
                        className={`sticky left-0 z-10 px-3.5 ${rowPadClass} border-b border-[var(--border-color)] ${rowBgClass} group-hover:bg-[var(--grid-hover)]`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRowSelect(id)}
                          className="accent-[#2563EB] w-3.5 h-3.5 rounded cursor-pointer"
                        />
                      </td>
                    )}
                    {visibleColumns.map((col, colIdx) => {
                      const pinSide = prefs.pinnedMap[col.key];
                      const isPinnedLeft = pinSide === "left";
                      const isPinnedRight = pinSide === "right";
                      const cellContent = col.render
                        ? col.render(row, rowIdx)
                        : col.accessor
                          ? col.accessor(row, rowIdx)
                          : col.key === "srNo"
                            ? String(serialNumber).padStart(2, "0")
                            : row[col.key] ?? "—";
                      return (
                        <td
                          key={col.key}
                          style={{
                            left: isPinnedLeft ? leftOffsets[col.key] : undefined,
                            right: isPinnedRight ? rightOffsets[col.key] : undefined,
                          }}
                          className={`relative px-3.5 ${rowPadClass} border-b border-[var(--border-color)] text-[var(--text-primary)] ${
                            isPinnedLeft || isPinnedRight
                              ? `sticky z-10 ${rowBgClass} group-hover:bg-[var(--grid-hover)]`
                              : ""
                          } ${
                            col.align === "center"
                              ? "text-center"
                              : col.align === "right"
                                ? "text-right"
                                : ""
                          }`}
                        >
                          {colIdx === 0 && !enableSelection && (
                            <span className="pointer-events-none absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#2563EB] opacity-0 group-hover:opacity-100 transition-opacity duration-150" />
                          )}
                          {cellContent}
                          {renderPinnedShadowOverlay(col.key)}
                        </td>
                      );
                    })}
                  </motion.tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {!hidePagination && activeTotal > 0 && (
        <div className="flex flex-col lg:flex-row items-center justify-between gap-3.5 pt-3 border-t border-[var(--border-color)] shrink-0">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-xs">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-subtle)]/90 border border-[var(--border-color)] px-3.5 py-1.5 text-[var(--text-secondary)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
              <span>
                Showing <strong>{startRecord}–{endRecord}</strong> of <strong>{activeTotal}</strong>
              </span>
            </div>
            {canChangeLimit && (
              <div className="relative" ref={limitDropdownRef}>
                <button
                  type="button"
                  onClick={() => setLimitOpen((o) => !o)}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  <span className="text-[var(--text-muted)]">Rows:</span>
                  <span className="font-bold text-[#1D4ED8] dark:text-[#60A5FA]">{activeLimit}</span>
                  <ChevronDown size={13} />
                </button>
                {limitOpen && (
                  <div className="absolute bottom-full left-0 mb-2 w-36 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-1.5 shadow-xl z-40">
                    {pageSizeOptions.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => {
                          handleLimitChange(size);
                          setLimitOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                          size === activeLimit
                            ? "bg-[#2563EB]/15 text-[#1D4ED8] font-bold"
                            : "hover:bg-[var(--bg-subtle)]"
                        }`}
                      >
                        <span>{size} / page</span>
                        {size === activeLimit && <Check size={13} className="text-[#2563EB]" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <div className="inline-flex items-center gap-1">
              <button type="button" disabled={activePage <= 1} onClick={() => handlePageChange(1)} className={iconBtnClass}>
                <ChevronsLeft size={14} />
              </button>
              <button
                type="button"
                disabled={activePage <= 1}
                onClick={() => handlePageChange(activePage - 1)}
                className={iconBtnClass}
              >
                <ChevronLeft size={14} />
              </button>
              <div className="relative inline-flex items-center gap-1 rounded-full border border-[var(--border-color)] bg-[var(--bg-subtle)]/75 p-1 mx-0.5">
                {getPageNumbers().map((item, idx) =>
                  item === "..." ? (
                    <span key={`ellipsis-${idx}`} className="px-2 text-xs font-bold text-[var(--text-muted)]">
                      •••
                    </span>
                  ) : (
                    <button
                      key={item}
                      type="button"
                      onClick={() => handlePageChange(item)}
                      className={`relative h-7 min-w-[28px] px-2.5 rounded-full text-xs font-bold cursor-pointer ${
                        activePage === item ? "text-white bg-[#2563EB]" : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {item}
                    </button>
                  )
                )}
              </div>
              <button
                type="button"
                disabled={activePage >= activeTotalPages}
                onClick={() => handlePageChange(activePage + 1)}
                className={iconBtnClass}
              >
                <ChevronRight size={14} />
              </button>
              <button
                type="button"
                disabled={activePage >= activeTotalPages}
                onClick={() => handlePageChange(activeTotalPages)}
                className={iconBtnClass}
              >
                <ChevronsRight size={14} />
              </button>
            </div>
            {showQuickJump && activeTotalPages > 1 && (
              <form
                onSubmit={handleQuickJump}
                className="hidden sm:inline-flex items-center gap-1.5 pl-2 border-l border-[var(--border-color)] text-xs text-[var(--text-muted)]"
              >
                <span>Go to</span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={jumpInput}
                  onChange={(e) => setJumpInput(e.target.value.replace(/\D/g, ""))}
                  onBlur={handleQuickJump}
                  className="w-11 h-7 rounded-full border border-[var(--border-color)] bg-[var(--bg-card)] text-center text-xs font-bold"
                />
                <span>/ {activeTotalPages}</span>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}