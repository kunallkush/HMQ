import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Calendar, ChevronDown, ChevronLeft, ChevronRight, Sparkles, X } from "lucide-react";

export interface CommonDateInputProps {
    label?: string;
    required?: boolean;
    error?: string;
    helperText?: string;
    value: string; // YYYY-MM-DD or YYYY-MM
    onChange: (val: string) => void;
    onBlur?: () => void;
    placeholder?: string;
    type?: "date" | "datetime-local" | "month";
    min?: string;
    max?: string;
    clearable?: boolean;
    disabled?: boolean;
    showPresets?: boolean;
    size?: "sm" | "md";
    variant?: "rounded" | "pill";
    className?: string;
}

type ViewMode = "days" | "months" | "years";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parseYMD(str?: string): Date | null {
    if (!str) return null;
    const parts = str.slice(0, 10).split("-").map(Number);
    if (parts.length === 2 && !parts.some(isNaN)) {
        return new Date(parts[0], parts[1] - 1, 1);
    }
    if (parts.length === 3 && !parts.some(isNaN)) {
        return new Date(parts[0], parts[1] - 1, parts[2]);
    }
    return null;
}

function toYMD(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function toYM(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    return `${y}-${m}`;
}

function addDays(base: Date, days: number): Date {
    const d = new Date(base);
    d.setDate(d.getDate() + days);
    return d;
}

function formatDisplay(str: string, type: string): string {
    const d = parseYMD(str);
    if (!d) return str;
    if (type === "month") return `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    return `${String(d.getDate()).padStart(2, "0")} ${MONTHS_SHORT[d.getMonth()]} ${d.getFullYear()}`;
}

export const CommonDateInput: React.FC<CommonDateInputProps> = ({
    label,
    required,
    error,
    helperText,
    value,
    onChange,
    onBlur,
    placeholder = "Select date...",
    type = "date",
    min,
    max,
    clearable = true,
    disabled = false,
    showPresets = true,
    size = "md",
    variant = "rounded",
    className = "",
}) => {
    const id = useId();
    const containerRef = useRef<HTMLDivElement>(null);
    const [open, setOpen] = useState(false);
    const [openUpward, setOpenUpward] = useState(false);
    const [viewMode, setViewMode] = useState<ViewMode>(type === "month" ? "months" : "days");

    const selectedDate = useMemo(() => parseYMD(value), [value]);
    const today = useMemo(() => new Date(), []);
    const todayYMD = useMemo(() => toYMD(today), [today]);
    const todayYM = useMemo(() => toYM(today), [today]);

    const [viewDate, setViewDate] = useState<Date>(() => selectedDate || new Date());

    useEffect(() => {
        if (open) {
            setViewDate(parseYMD(value) || new Date());
            setViewMode(type === "month" ? "months" : "days");
            if (containerRef.current) {
                const rect = containerRef.current.getBoundingClientRect();
                const spaceBelow = window.innerHeight - rect.bottom;
                setOpenUpward(spaceBelow < 360 && rect.top > 360);
            }
        }
    }, [open, value, type]);

    useEffect(() => {
        const handleOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                if (open) {
                    setOpen(false);
                    onBlur?.();
                }
            }
        };
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === "Escape" && open) {
                setOpen(false);
                onBlur?.();
            }
        };
        document.addEventListener("mousedown", handleOutside);
        document.addEventListener("keydown", handleEsc);
        return () => {
            document.removeEventListener("mousedown", handleOutside);
            document.removeEventListener("keydown", handleEsc);
        };
    }, [open, onBlur]);

    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const yearRangeStart = Math.floor(year / 12) * 12;

    const calendarCells = useMemo(() => {
        const firstDayOfMonth = new Date(year, month, 1).getDay();
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const cells: Array<{ date: Date | null; ymd: string }> = [];

        for (let i = 0; i < firstDayOfMonth; i++) {
            cells.push({ date: null, ymd: `empty-${i}` });
        }
        for (let d = 1; d <= daysInMonth; d++) {
            const dt = new Date(year, month, d);
            cells.push({ date: dt, ymd: toYMD(dt) });
        }
        return cells;
    }, [year, month]);

    const isDateDisabled = (ymd: string) => {
        if (min && ymd < min.slice(0, 10)) return true;
        if (max && ymd > max.slice(0, 10)) return true;
        return false;
    };

    const isMonthDisabled = (y: number, m: number) => {
        const ym = `${y}-${String(m + 1).padStart(2, "0")}`;
        if (min && ym < min.slice(0, 7)) return true;
        if (max && ym > max.slice(0, 7)) return true;
        return false;
    };

    const presets = useMemo(() => {
        if (type === "month") return [];
        const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        return [
            { label: "Today", ymd: todayYMD },
            { label: "Tomorrow", ymd: toYMD(addDays(today, 1)) },
            { label: "+7 Days", ymd: toYMD(addDays(today, 7)) },
            { label: "+30 Days", ymd: toYMD(addDays(today, 30)) },
            { label: "Month End", ymd: toYMD(endOfMonth) },
        ];
    }, [today, todayYMD, type]);

    const handleSelectDay = (ymd: string) => {
        if (isDateDisabled(ymd)) return;
        onChange(ymd);
        setOpen(false);
    };

    const handleSelectMonth = (mIdx: number) => {
        if (isMonthDisabled(year, mIdx)) return;
        const next = new Date(year, mIdx, 1);
        setViewDate(next);
        if (type === "month") {
            onChange(toYM(next));
            setOpen(false);
        } else {
            setViewMode("days");
        }
    };

    const handleSelectYear = (y: number) => {
        setViewDate(new Date(y, month, 1));
        setViewMode("months");
    };

    const handlePrev = () => {
        if (viewMode === "days") setViewDate(new Date(year, month - 1, 1));
        else if (viewMode === "months") setViewDate(new Date(year - 1, month, 1));
        else setViewDate(new Date(year - 12, month, 1));
    };

    const handleNext = () => {
        if (viewMode === "days") setViewDate(new Date(year, month + 1, 1));
        else if (viewMode === "months") setViewDate(new Date(year + 1, month, 1));
        else setViewDate(new Date(year + 12, month, 1));
    };

    const sizeClasses =
        size === "sm" ? "h-9 px-3.5 text-xs" : "h-[42px] px-4 text-[13px]";
    const shapeClasses = variant === "pill" ? "rounded-full" : "rounded-2xl";
    const showPresetRail = showPresets && type !== "month";

    return (
        <div ref={containerRef} className={`relative w-full ${className}`}>
            {label && (
                <label
                    htmlFor={id}
                    className="block text-xs font-bold text-[var(--text-primary)] mb-1.5"
                >
                    {label} {required && <span className="text-rose-500">*</span>}
                </label>
            )}

            {/* Custom Trigger Button */}
            <div
                id={id}
                role="button"
                tabIndex={disabled ? -1 : 0}
                aria-expanded={open}
                aria-invalid={Boolean(error)}
                onClick={() => {
                    if (disabled) return;
                    setOpen((o) => !o);
                }}
                onKeyDown={(e) => {
                    if (disabled) return;
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setOpen((o) => !o);
                    }
                }}
                className={`group flex items-center justify-between gap-2.5 border transition-all select-none outline-none ${sizeClasses} ${shapeClasses} ${
                    disabled
                        ? "opacity-55 cursor-not-allowed bg-[var(--bg-subtle)] border-[var(--border-color)]"
                        : open
                            ? "cursor-pointer bg-[#FFFFFF] dark:bg-[#111827] border-[#2563EB] ring-2 ring-[#2563EB]/20 shadow-sm"
                            : error
                                ? "cursor-pointer bg-rose-50 dark:bg-rose-950/30 border-rose-500 ring-2 ring-rose-500/15"
                                : "cursor-pointer bg-[var(--bg-card)] border-[var(--border-color)] hover:border-[#2563EB]/60"
                }`}
            >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <Calendar
                        size={size === "sm" ? 13 : 15}
                        className={`shrink-0 transition-colors ${
                            error
                                ? "text-rose-500"
                                : value
                                    ? "text-[#2563EB] dark:text-[#60A5FA]"
                                    : "text-[var(--text-muted)] group-hover:text-[#2563EB]"
                        }`}
                    />
                    <span
                        className={`truncate ${
                            value
                                ? "font-semibold text-[var(--text-primary)]"
                                : "font-medium text-[var(--text-muted)]"
                        }`}
                    >
                        {value ? formatDisplay(value, type) : placeholder}
                    </span>
                </div>

                {clearable && value && !disabled && (
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onChange("");
                        }}
                        title="Clear date"
                        className="p-0.5 rounded-full text-[var(--text-muted)] hover:bg-rose-500/15 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
                    >
                        <X size={13} />
                    </button>
                )}
            </div>

            {/* Validation / Helper Text */}
            <AnimatePresence mode="wait">
                {error ? (
                    <motion.p
                        key="error"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.15 }}
                        className="mt-1.5 flex items-center gap-1 text-[11.5px] font-semibold text-rose-500 m-0"
                    >
                        <AlertCircle size={12} className="shrink-0" />
                        <span>{error}</span>
                    </motion.p>
                ) : helperText ? (
                    <p
                        key="helper"
                        className="mt-1 text-[11px] text-[var(--text-muted)] m-0"
                    >
                        {helperText}
                    </p>
                ) : null}
            </AnimatePresence>

            {/* SOLID HIGH-CONTRAST CALENDAR WITH PRESET RAIL */}
            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, y: openUpward ? 6 : -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: openUpward ? 4 : -4, scale: 0.98 }}
                        transition={{ duration: 0.15, ease: "easeOut" }}
                        className={`absolute left-0 z-50 flex rounded-2xl border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#111827] shadow-[0_22px_52px_-12px_rgba(15,23,42,0.3)] dark:shadow-[0_26px_60px_-10px_rgba(0,0,0,0.88)] overflow-hidden ${
                            openUpward ? "bottom-full mb-2" : "top-full mt-2"
                        }`}
                    >
                        {/* Left Quick Presets Rail */}
                        {showPresetRail && (
                            <div className="hidden sm:flex w-[112px] shrink-0 flex-col gap-1 p-2.5 border-r border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A]">
                                <div className="flex items-center gap-1 px-2 py-1 text-[9.5px] font-extrabold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                                    <Sparkles size={10} className="text-[#2563EB]" />
                                    <span>Quick</span>
                                </div>
                                {presets.map((p) => {
                                    const isActive = value && value.slice(0, 10) === p.ymd;
                                    const isDis = isDateDisabled(p.ymd);
                                    return (
                                        <button
                                            key={p.label}
                                            type="button"
                                            disabled={isDis}
                                            onClick={() => handleSelectDay(p.ymd)}
                                            className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors ${
                                                isDis
                                                    ? "opacity-35 cursor-not-allowed text-[#94A3B8]"
                                                    : "cursor-pointer"
                                            } ${
                                                isActive
                                                    ? "bg-[#2563EB] text-white font-bold"
                                                    : "text-[#334155] dark:text-[#CBD5E1] hover:bg-[#E2E8F0]/70 dark:hover:bg-[#1E293B]"
                                            }`}
                                        >
                                            {p.label}
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        {/* Main Calendar Panel */}
                        <div className="w-[292px] flex flex-col">
                            {/* Header with Month / Year Switchers */}
                            <div className="flex items-center justify-between px-3 py-2.5 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#FFFFFF] dark:bg-[#111827]">
                                <button
                                    type="button"
                                    onClick={handlePrev}
                                    className="h-7 w-7 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] hover:border-[#2563EB] flex items-center justify-center text-[#334155] dark:text-[#CBD5E1] cursor-pointer transition-colors"
                                >
                                    <ChevronLeft size={14} />
                                </button>

                                <div className="flex items-center gap-1">
                                    {viewMode === "days" && (
                                        <button
                                            type="button"
                                            onClick={() => setViewMode("months")}
                                            className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/40 text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#2563EB] cursor-pointer transition-colors"
                                        >
                                            <span>{MONTHS[month]}</span>
                                            <ChevronDown size={11} className="opacity-70" />
                                        </button>
                                    )}

                                    {viewMode === "years" ? (
                                        <span className="px-2 py-1 text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                                            {yearRangeStart} – {yearRangeStart + 11}
                                        </span>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => setViewMode("years")}
                                            className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/40 text-xs font-extrabold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#2563EB] cursor-pointer transition-colors"
                                        >
                                            <span>{year}</span>
                                            <ChevronDown size={11} className="opacity-70" />
                                        </button>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={handleNext}
                                    className="h-7 w-7 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] hover:border-[#2563EB] flex items-center justify-center text-[#334155] dark:text-[#CBD5E1] cursor-pointer transition-colors"
                                >
                                    <ChevronRight size={14} />
                                </button>
                            </div>

                            {/* Grid Body */}
                            <div className="p-3 bg-[#FFFFFF] dark:bg-[#111827]">
                                {viewMode === "days" && (
                                    <>
                                        <div className="grid grid-cols-7 gap-1 mb-1.5">
                                            {WEEKDAYS.map((w) => (
                                                <div
                                                    key={w}
                                                    className="text-center text-[10px] font-bold uppercase text-[#64748B] dark:text-[#94A3B8]"
                                                >
                                                    {w}
                                                </div>
                                            ))}
                                        </div>

                                        <div className="grid grid-cols-7 gap-1">
                                            {calendarCells.map((cell) => {
                                                if (!cell.date) {
                                                    return <div key={cell.ymd} className="h-8" />;
                                                }
                                                const isSelected = value && value.slice(0, 10) === cell.ymd;
                                                const isToday = cell.ymd === todayYMD;
                                                const isDis = isDateDisabled(cell.ymd);

                                                return (
                                                    <button
                                                        key={cell.ymd}
                                                        type="button"
                                                        disabled={isDis}
                                                        onClick={() => handleSelectDay(cell.ymd)}
                                                        className={`h-8 w-full rounded-xl text-xs font-semibold transition-all ${
                                                            isDis
                                                                ? "opacity-30 cursor-not-allowed text-[#94A3B8]"
                                                                : "cursor-pointer"
                                                        } ${
                                                            isSelected
                                                                ? "bg-[#2563EB] text-white font-bold shadow-[0_4px_12px_-3px_rgba(37,99,235,0.5)]"
                                                                : isToday
                                                                    ? "bg-[#EFF6FF] dark:bg-[#1E3A8A]/50 text-[#1D4ED8] dark:text-[#93C5FD] border border-[#93C5FD] dark:border-[#3B82F6]/40 font-bold"
                                                                    : "text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]"
                                                        }`}
                                                    >
                                                        {cell.date.getDate()}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </>
                                )}

                                {viewMode === "months" && (
                                    <div className="grid grid-cols-3 gap-2 py-1">
                                        {MONTHS_SHORT.map((mName, idx) => {
                                            const isSelected =
                                                selectedDate &&
                                                selectedDate.getFullYear() === year &&
                                                selectedDate.getMonth() === idx;
                                            const isCurrent =
                                                today.getFullYear() === year && today.getMonth() === idx;
                                            const isDis = isMonthDisabled(year, idx);

                                            return (
                                                <button
                                                    key={mName}
                                                    type="button"
                                                    disabled={isDis}
                                                    onClick={() => handleSelectMonth(idx)}
                                                    className={`h-10 rounded-xl text-xs font-bold transition-all ${
                                                        isDis
                                                            ? "opacity-30 cursor-not-allowed text-[#94A3B8]"
                                                            : "cursor-pointer"
                                                    } ${
                                                        isSelected
                                                            ? "bg-[#2563EB] text-white shadow-[0_4px_12px_-3px_rgba(37,99,235,0.5)]"
                                                            : isCurrent
                                                                ? "bg-[#EFF6FF] dark:bg-[#1E3A8A]/50 text-[#1D4ED8] dark:text-[#93C5FD] border border-[#93C5FD] dark:border-[#3B82F6]/40"
                                                                : "text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]"
                                                    }`}
                                                >
                                                    {mName}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}

                                {viewMode === "years" && (
                                    <div className="grid grid-cols-3 gap-2 py-1">
                                        {Array.from({ length: 12 }, (_, i) => yearRangeStart + i).map(
                                            (y) => {
                                                const isSelected = selectedDate && selectedDate.getFullYear() === y;
                                                const isCurrent = today.getFullYear() === y;

                                                return (
                                                    <button
                                                        key={y}
                                                        type="button"
                                                        onClick={() => handleSelectYear(y)}
                                                        className={`h-10 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                                            isSelected
                                                                ? "bg-[#2563EB] text-white shadow-[0_4px_12px_-3px_rgba(37,99,235,0.5)]"
                                                                : isCurrent
                                                                    ? "bg-[#EFF6FF] dark:bg-[#1E3A8A]/50 text-[#1D4ED8] dark:text-[#93C5FD] border border-[#93C5FD] dark:border-[#3B82F6]/40"
                                                                    : "text-[#334155] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B]"
                                                        }`}
                                                    >
                                                        {y}
                                                    </button>
                                                );
                                            }
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Footer */}
                            <div className="mt-auto flex items-center justify-between px-3 py-2 border-t border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A]">
                                <span className="text-[10.5px] font-medium text-[#64748B] dark:text-[#94A3B8] truncate">
                                    {selectedDate
                                        ? selectedDate.toLocaleDateString("en-IN", {
                                              weekday: "short",
                                              day: "2-digit",
                                              month: "short",
                                              year: "numeric",
                                          })
                                        : "No date selected"}
                                </span>

                                <div className="flex items-center gap-2.5 shrink-0">
                                    {viewMode !== "days" && type !== "month" && (
                                        <button
                                            type="button"
                                            onClick={() => setViewMode("days")}
                                            className="text-[11px] font-semibold text-[#2563EB] dark:text-[#60A5FA] hover:underline cursor-pointer"
                                        >
                                            Days
                                        </button>
                                    )}
                                    {value && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                onChange("");
                                                setOpen(false);
                                            }}
                                            className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
                                        >
                                            Clear
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};