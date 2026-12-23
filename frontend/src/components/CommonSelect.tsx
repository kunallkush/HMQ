import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Check, ChevronDown, Loader2, Search, X } from "lucide-react";

export interface SelectOption<T = any> {
    label: string;
    value: string | number;
    subLabel?: string;
    badge?: string;
    icon?: React.ReactNode;
    disabled?: boolean;
    raw?: T;
}

interface CommonSelectBaseProps<T = any> {
    options: SelectOption<T>[];
    placeholder?: string;
    label?: string;
    required?: boolean;
    error?: string;
    helperText?: string;
    disabled?: boolean;
    loading?: boolean;
    searchable?: boolean;
    searchPlaceholder?: string;
    onSearchChange?: (query: string) => void;
    onBlur?: () => void;
    clearable?: boolean;
    icon?: React.ReactNode;
    size?: "sm" | "md";
    variant?: "rounded" | "pill";
    maxMenuHeight?: number;
    emptyText?: string;
    className?: string;
    renderOption?: (option: SelectOption<T>, isSelected: boolean) => React.ReactNode;
    renderValue?: (selected: SelectOption<T> | SelectOption<T>[]) => React.ReactNode;
}

interface SingleSelectProps<T = any> extends CommonSelectBaseProps<T> {
    multiple?: false;
    value: string | number | null | undefined;
    onChange: (value: any, option?: SelectOption<T>) => void;
}

interface MultiSelectProps<T = any> extends CommonSelectBaseProps<T> {
    multiple: true;
    value: Array<string | number>;
    onChange: (values: any[], selectedOptions: SelectOption<T>[]) => void;
    maxTagCount?: number;
}

export type CommonSelectProps<T = any> = SingleSelectProps<T> | MultiSelectProps<T>;

export function CommonSelect<T = any>(props: CommonSelectProps<T>) {
    const {
        options,
        placeholder = "Select an option...",
        label,
        required = false,
        error,
        helperText,
        disabled = false,
        loading = false,
        searchable = true,
        searchPlaceholder = "Search...",
        onSearchChange,
        onBlur,
        clearable = true,
        icon,
        size = "md",
        variant = "rounded",
        maxMenuHeight = 250,
        emptyText = "No matching options found",
        className = "",
        renderOption,
        renderValue,
    } = props;

    const isMultiple = props.multiple === true;
    const instanceId = useId();
    const containerRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [highlightedIdx, setHighlightedIdx] = useState(0);
    const [openUpward, setOpenUpward] = useState(false);

    useEffect(() => {
        const handleOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                if (open) {
                    setOpen(false);
                    onBlur?.();
                }
            }
        };
        document.addEventListener("mousedown", handleOutside);
        return () => document.removeEventListener("mousedown", handleOutside);
    }, [open, onBlur]);

    useEffect(() => {
        if (!open) {
            setQuery("");
            if (onSearchChange) onSearchChange("");
            return;
        }

        if (containerRef.current) {
            const rect = containerRef.current.getBoundingClientRect();
            const spaceBelow = window.innerHeight - rect.bottom;
            setOpenUpward(spaceBelow < maxMenuHeight + 60 && rect.top > maxMenuHeight);
        }

        if (searchable) {
            const t = setTimeout(() => searchInputRef.current?.focus(), 40);
            return () => clearTimeout(t);
        }
    }, [open, maxMenuHeight, searchable]);

    const filteredOptions = useMemo(() => {
        if (onSearchChange || !query.trim()) return options;
        const q = query.trim().toLowerCase();
        return options.filter(
            (opt) =>
                opt.label.toLowerCase().includes(q) ||
                String(opt.value).toLowerCase().includes(q) ||
                (opt.subLabel && opt.subLabel.toLowerCase().includes(q))
        );
    }, [options, query, onSearchChange]);

    useEffect(() => {
        setHighlightedIdx(0);
    }, [filteredOptions.length, open]);

    const selectedSingle = useMemo(() => {
        if (isMultiple) return undefined;
        return options.find((o) => String(o.value) === String(props.value ?? ""));
    }, [isMultiple, options, props.value]);

    const selectedMulti = useMemo(() => {
        if (!isMultiple) return [];
        const valSet = new Set((props.value || []).map(String));
        return options.filter((o) => valSet.has(String(o.value)));
    }, [isMultiple, options, props.value]);

    const isOptionSelected = (opt: SelectOption<T>) => {
        if (isMultiple) {
            return (props.value || []).some((v) => String(v) === String(opt.value));
        }
        return (
            props.value !== null &&
            props.value !== undefined &&
            String(props.value) === String(opt.value)
        );
    };

    const handleSelectOption = (opt: SelectOption<T>) => {
        if (opt.disabled) return;

        if (isMultiple) {
            const current = props.value || [];
            const exists = current.some((v) => String(v) === String(opt.value));
            const nextValues = exists
                ? current.filter((v) => String(v) !== String(opt.value))
                : [...current, opt.value];
            const nextOpts = options.filter((o) =>
                nextValues.some((v) => String(v) === String(o.value))
            );
            props.onChange(nextValues, nextOpts);
        } else {
            props.onChange(opt.value, opt);
            setOpen(false);
        }
    };

    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (isMultiple) {
            props.onChange([], []);
        } else {
            props.onChange("", undefined);
        }
    };

    const handleRemoveTag = (e: React.MouseEvent, valToRemove: string | number) => {
        e.stopPropagation();
        if (!isMultiple) return;
        const nextValues = (props.value || []).filter(
            (v) => String(v) !== String(valToRemove)
        );
        const nextOpts = options.filter((o) =>
            nextValues.some((v) => String(v) === String(o.value))
        );
        props.onChange(nextValues, nextOpts);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (disabled) return;

        if (!open) {
            if (["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) {
                e.preventDefault();
                setOpen(true);
            }
            return;
        }

        if (e.key === "Escape") {
            e.preventDefault();
            setOpen(false);
            onBlur?.();
        } else if (e.key === "ArrowDown") {
            e.preventDefault();
            setHighlightedIdx((prev) =>
                filteredOptions.length === 0 ? 0 : (prev + 1) % filteredOptions.length
            );
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHighlightedIdx((prev) =>
                filteredOptions.length === 0
                    ? 0
                    : (prev - 1 + filteredOptions.length) % filteredOptions.length
            );
        } else if (e.key === "Enter") {
            e.preventDefault();
            const target = filteredOptions[highlightedIdx];
            if (target) handleSelectOption(target);
        }
    };

    const hasSelection = isMultiple
        ? selectedMulti.length > 0
        : selectedSingle !== undefined;

    const sizeClasses =
        size === "sm"
            ? "min-h-[36px] px-3.5 py-1.5 text-xs"
            : "min-h-[42px] px-4 py-2 text-[13px]";

    const shapeClasses = variant === "pill" ? "rounded-full" : "rounded-2xl";
    const maxTagCount = isMultiple ? props.maxTagCount ?? 3 : 3;

    return (
        <div ref={containerRef} className={`relative w-full ${className}`}>
            {label && (
                <label className="block text-xs font-bold text-[var(--text-primary)] mb-1.5">
                    {label} {required && <span className="text-rose-500">*</span>}
                </label>
            )}

            {/* Trigger Control */}
            <div
                role="combobox"
                aria-expanded={open}
                aria-haspopup="listbox"
                aria-invalid={Boolean(error)}
                tabIndex={disabled ? -1 : 0}
                onKeyDown={handleKeyDown}
                onClick={() => {
                    if (disabled) return;
                    if (open) {
                        setOpen(false);
                        onBlur?.();
                    } else {
                        setOpen(true);
                    }
                }}
                className={`group flex items-center justify-between gap-2 border transition-all select-none outline-none ${sizeClasses} ${shapeClasses} ${disabled
                    ? "opacity-55 cursor-not-allowed bg-[var(--bg-subtle)] border-[var(--border-color)]"
                    : open
                        ? "cursor-pointer bg-[#FFFFFF] dark:bg-[#111827] border-[#2563EB] ring-2 ring-[#2563EB]/20 shadow-sm"
                        : error
                            ? "cursor-pointer bg-rose-50 dark:bg-rose-950/30 border-rose-500 ring-2 ring-rose-500/15"
                            : "cursor-pointer bg-[var(--bg-card)] hover:border-[#2563EB]/60 border-[var(--border-color)]"
                    }`}
            >
                <div className="flex items-center gap-2 flex-1 min-w-0 flex-wrap">
                    {icon && (
                        <span
                            className={`transition-colors shrink-0 ${error
                                ? "text-rose-500"
                                : "text-[var(--text-muted)] group-hover:text-[#2563EB]"
                                }`}
                        >
                            {icon}
                        </span>
                    )}

                    {!hasSelection ? (
                        <span className="truncate text-[var(--text-muted)] font-medium">
                            {placeholder}
                        </span>
                    ) : renderValue ? (
                        renderValue(isMultiple ? selectedMulti : selectedSingle!)
                    ) : isMultiple ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                            {selectedMulti.slice(0, maxTagCount).map((item) => (
                                <span
                                    key={item.value}
                                    className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] dark:bg-[#1E3A8A]/50 border border-[#BFDBFE] dark:border-[#3B82F6]/40 text-[#1D4ED8] dark:text-[#93C5FD] px-2.5 py-0.5 text-[11px] font-bold leading-tight"
                                >
                                    <span className="truncate max-w-[120px]">{item.label}</span>
                                    <button
                                        type="button"
                                        onClick={(e) => handleRemoveTag(e, item.value)}
                                        className="hover:text-rose-500 cursor-pointer"
                                    >
                                        <X size={11} />
                                    </button>
                                </span>
                            ))}
                            {selectedMulti.length > maxTagCount && (
                                <span className="rounded-full bg-[var(--bg-subtle)] border border-[var(--border-color)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--text-secondary)]">
                                    +{selectedMulti.length - maxTagCount}
                                </span>
                            )}
                        </div>
                    ) : (
                        <div className="flex items-center gap-2 min-w-0">
                            {selectedSingle?.icon && (
                                <span className="shrink-0">{selectedSingle.icon}</span>
                            )}
                            <span className="truncate font-semibold text-[var(--text-primary)]">
                                {selectedSingle?.label}
                            </span>
                            {selectedSingle?.badge && (
                                <span className="rounded-full bg-[#EFF6FF] dark:bg-[#1E3A8A]/50 border border-[#BFDBFE] dark:border-[#3B82F6]/30 px-2 py-0.5 text-[10px] font-bold text-[#1D4ED8] dark:text-[#93C5FD] shrink-0">
                                    {selectedSingle.badge}
                                </span>
                            )}
                        </div>
                    )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                    {loading && <Loader2 size={14} className="animate-spin text-[#2563EB]" />}

                    {clearable && hasSelection && !disabled && (
                        <button
                            type="button"
                            onClick={handleClear}
                            title="Clear selection"
                            className="p-0.5 rounded-full text-[var(--text-muted)] hover:bg-rose-500/15 hover:text-rose-600 transition-colors cursor-pointer"
                        >
                            <X size={13} />
                        </button>
                    )}

                    <ChevronDown
                        size={15}
                        className={`text-[var(--text-muted)] transition-transform duration-200 ${open ? "rotate-180 text-[#2563EB]" : ""
                            }`}
                    />
                </div>
            </div>

            {/* Animated Validation Error / Helper Text */}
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

            {/* SOLID HIGH-CONTRAST DROPDOWN MENU (Zero Bleed / Zero Blur) */}
            <AnimatePresence>
                {open && (
                    <motion.div
                        initial={{ opacity: 0, y: openUpward ? 5 : -5, scale: 0.99 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: openUpward ? 4 : -4, scale: 0.99 }}
                        transition={{ duration: 0.14, ease: "easeOut" }}
                        className={`absolute left-0 right-0 z-50 rounded-2xl border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#111827] shadow-[0_16px_38px_-8px_rgba(15,23,42,0.22)] dark:shadow-[0_20px_48px_-8px_rgba(0,0,0,0.85)] overflow-hidden ${openUpward ? "bottom-full mb-2" : "top-full mt-2"
                            }`}
                    >
                        {searchable && (
                            <div className="p-2 border-b border-[#E2E8F0] dark:border-[#1E293B] bg-[#F8FAFC] dark:bg-[#0F172A]">
                                <div className="relative">
                                    <Search
                                        size={13}
                                        className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]"
                                    />
                                    <input
                                        ref={searchInputRef}
                                        type="text"
                                        value={query}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            setQuery(val);
                                            onSearchChange?.(val);
                                        }}
                                        onClick={(e) => e.stopPropagation()}
                                        placeholder={searchPlaceholder}
                                        className="w-full rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#FFFFFF] dark:bg-[#1E293B] pl-8 pr-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[#94A3B8] outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 transition-all"
                                    />
                                </div>
                            </div>
                        )}

                        <div
                            role="listbox"
                            style={{ maxHeight: maxMenuHeight }}
                            className="overflow-y-auto p-1.5 flex flex-col gap-0.5 bg-[#FFFFFF] dark:bg-[#111827]"
                        >
                            {loading && filteredOptions.length === 0 ? (
                                <div className="py-8 flex items-center justify-center gap-2 text-xs text-[var(--text-muted)]">
                                    <Loader2 size={15} className="animate-spin text-[#2563EB]" />
                                    <span>Loading options...</span>
                                </div>
                            ) : filteredOptions.length === 0 ? (
                                <div className="py-7 text-center text-xs text-[var(--text-muted)]">
                                    {emptyText}
                                </div>
                            ) : (
                                filteredOptions.map((opt, idx) => {
                                    const selected = isOptionSelected(opt);
                                    const highlighted = idx === highlightedIdx;

                                    return (
                                        <button
                                            key={`${instanceId}-${opt.value}`}
                                            type="button"
                                            role="option"
                                            aria-selected={selected}
                                            disabled={opt.disabled}
                                            onMouseEnter={() => setHighlightedIdx(idx)}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleSelectOption(opt);
                                            }}
                                            className={`relative w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left text-xs transition-colors border-l-[3px] ${opt.disabled
                                                ? "opacity-40 cursor-not-allowed border-transparent"
                                                : "cursor-pointer"
                                                } ${selected
                                                    ? "bg-[#EFF6FF] dark:bg-[#1E3A8A]/45 border-[#2563EB] text-[#1D4ED8] dark:text-[#93C5FD] font-bold"
                                                    : highlighted
                                                        ? "bg-[#F1F5F9] dark:bg-[#1E293B] border-transparent text-[#0F172A] dark:text-[#F8FAFC] font-semibold"
                                                        : "bg-transparent border-transparent text-[#334155] dark:text-[#CBD5E1] font-medium"
                                                }`}
                                        >
                                            {renderOption ? (
                                                renderOption(opt, selected)
                                            ) : (
                                                <>
                                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                                        {opt.icon && (
                                                            <span className={`shrink-0 ${selected ? "text-[#2563EB] dark:text-[#60A5FA]" : "text-[#64748B]"}`}>
                                                                {opt.icon}
                                                            </span>
                                                        )}
                                                        <div className="min-w-0 flex-1">
                                                            <div className="truncate">{opt.label}</div>
                                                            {opt.subLabel && (
                                                                <div className={`truncate text-[10.5px] font-normal ${selected ? "text-[#2563EB]/80 dark:text-[#93C5FD]/80" : "text-[#64748B] dark:text-[#94A3B8]"}`}>
                                                                    {opt.subLabel}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-2 shrink-0">
                                                        {opt.badge && (
                                                            <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${selected ? "border-[#93C5FD] bg-[#DBEAFE] dark:bg-[#1D4ED8]/40 text-[#1D4ED8] dark:text-[#DBEAFE]" : "border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1]"}`}>
                                                                {opt.badge}
                                                            </span>
                                                        )}
                                                        {selected && (
                                                            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#2563EB] text-white shrink-0">
                                                                <Check size={10} strokeWidth={3} />
                                                            </span>
                                                        )}
                                                    </div>
                                                </>
                                            )}
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}