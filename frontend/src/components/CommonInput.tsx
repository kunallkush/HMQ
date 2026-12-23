import React, { useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, Eye, EyeOff, X } from "lucide-react";

export interface CommonInputProps
    extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
    label?: string;
    error?: string;
    helperText?: string;
    leftIcon?: React.ReactNode;
    rightElement?: React.ReactNode;
    prefixText?: string;
    suffixText?: string;
    clearable?: boolean;
    onClear?: () => void;
    showCount?: boolean;
    size?: "sm" | "md";
    variant?: "rounded" | "pill";
    containerClassName?: string;
}

export const CommonInput = React.forwardRef<HTMLInputElement, CommonInputProps>(
    (
        {
            label,
            required,
            error,
            helperText,
            leftIcon,
            rightElement,
            prefixText,
            suffixText,
            clearable = false,
            onClear,
            showCount = false,
            size = "md",
            variant = "rounded",
            type = "text",
            value,
            maxLength,
            onChange,
            disabled,
            className = "",
            containerClassName = "",
            ...rest
        },
        ref
    ) => {
        const id = useId();
        const [showPassword, setShowPassword] = useState(false);

        const isPassword = type === "password";
        const resolvedType = isPassword ? (showPassword ? "text" : "password") : type;

        const strValue = value !== undefined && value !== null ? String(value) : "";
        const hasValue = strValue.length > 0;

        const sizeClasses =
            size === "sm" ? "h-9 px-3.5 text-xs" : "h-[42px] px-4 text-[13px]";
        const shapeClasses = variant === "pill" ? "rounded-full" : "rounded-2xl";

        const handleClear = () => {
            if (onClear) {
                onClear();
                return;
            }
            if (onChange) {
                const syntheticEvent = {
                    target: { value: "" },
                    currentTarget: { value: "" },
                } as React.ChangeEvent<HTMLInputElement>;
                onChange(syntheticEvent);
            }
        };

        return (
            <div className={`w-full ${containerClassName}`}>
                {(label || (showCount && maxLength)) && (
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                        {label ? (
                            <label
                                htmlFor={id}
                                className="block text-xs font-bold text-[var(--text-primary)]"
                            >
                                {label} {required && <span className="text-rose-500">*</span>}
                            </label>
                        ) : (
                            <span />
                        )}
                        {showCount && maxLength && (
                            <span
                                className={`text-[10.5px] font-semibold tabular-nums ${
                                    strValue.length >= maxLength
                                        ? "text-rose-500"
                                        : "text-[var(--text-muted)]"
                                }`}
                            >
                                {strValue.length}/{maxLength}
                            </span>
                        )}
                    </div>
                )}

                <div
                    className={`group flex items-center gap-2 border transition-all ${sizeClasses} ${shapeClasses} ${
                        disabled
                            ? "opacity-55 cursor-not-allowed bg-[var(--bg-subtle)] border-[var(--border-color)]"
                            : error
                                ? "bg-rose-50 dark:bg-rose-950/30 border-rose-500 ring-2 ring-rose-500/15"
                                : "bg-[var(--bg-card)] border-[var(--border-color)] hover:border-[#2563EB]/60 focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/20 focus-within:shadow-sm"
                    }`}
                >
                    {leftIcon && (
                        <span
                            className={`transition-colors shrink-0 ${
                                error
                                    ? "text-rose-500"
                                    : hasValue
                                        ? "text-[#2563EB] dark:text-[#60A5FA]"
                                        : "text-[var(--text-muted)] group-focus-within:text-[#2563EB]"
                            }`}
                        >
                            {leftIcon}
                        </span>
                    )}

                    {prefixText && (
                        <span className="text-[11px] font-extrabold text-[#475569] dark:text-[#94A3B8] border-r border-[var(--border-color)] pr-2.5 select-none shrink-0">
                            {prefixText}
                        </span>
                    )}

                    <input
                        ref={ref}
                        id={id}
                        type={resolvedType}
                        value={value}
                        maxLength={maxLength}
                        onChange={onChange}
                        disabled={disabled}
                        aria-invalid={Boolean(error)}
                        className={`w-full bg-transparent font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none disabled:cursor-not-allowed [color-scheme:light] dark:[color-scheme:dark] ${className}`}
                        {...rest}
                    />

                    {clearable && hasValue && !disabled && (
                        <button
                            type="button"
                            onClick={handleClear}
                            title="Clear"
                            className="p-0.5 rounded-full text-[var(--text-muted)] hover:bg-rose-500/15 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
                        >
                            <X size={13} />
                        </button>
                    )}

                    {isPassword && (
                        <button
                            type="button"
                            onClick={() => setShowPassword((s) => !s)}
                            tabIndex={-1}
                            title={showPassword ? "Hide password" : "Show password"}
                            className="p-1 rounded-lg text-[var(--text-muted)] hover:bg-[#EFF6FF] dark:hover:bg-[#1E3A8A]/40 hover:text-[#2563EB] transition-colors cursor-pointer shrink-0"
                        >
                            {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                    )}

                    {suffixText && (
                        <span className="text-[11px] font-extrabold text-[#475569] dark:text-[#94A3B8] pl-2.5 border-l border-[var(--border-color)] select-none shrink-0">
                            {suffixText}
                        </span>
                    )}

                    {rightElement && <div className="shrink-0">{rightElement}</div>}
                </div>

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
            </div>
        );
    }
);

CommonInput.displayName = "CommonInput";