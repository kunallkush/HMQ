import React, { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import * as XLSX from "xlsx";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  History,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import api from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { COMMON_UI } from "@/theme/tokens";
import { formatDateTimeDDMMMYYYY } from "@/utils/dateFormat";

export interface ImportErrorRow {
  row: number;
  code?: string;
  name?: string;
  category?: string;
  unit?: string;
  reason: string;
}

export interface ImportSummaryResult {
  importId?: string;
  filename?: string;
  totalRows: number;
  inserted: number;
  skipped: number;
  failed?: number;
  status?: string;
  errors: ImportErrorRow[];
}

interface CommonImportModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  importUrl: string;
  templateUrl?: string;
  historyUrl?: string;
  errorDownloadUrlBuilder?: (importId: string) => string;
  onSuccess?: (summary: ImportSummaryResult) => void;
}

export const CommonImportModal: React.FC<CommonImportModalProps> = ({
  open,
  onClose,
  title = "Import Excel / CSV",
  subtitle = "Preview rows, validate errors, and download an error sheet if any row fails.",
  importUrl,
  templateUrl,
  historyUrl,
  errorDownloadUrlBuilder,
  onSuccess,
}) => {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<"upload" | "history">("upload");
  const [file, setFile] = useState<File | null>(null);
  const [previewHeaders, setPreviewHeaders] = useState<string[]>([]);
  const [previewRows, setPreviewRows] = useState<Record<string, any>[]>([]);
  const [totalPreviewRows, setTotalPreviewRows] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<ImportSummaryResult | null>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const resetState = () => {
    setFile(null);
    setPreviewHeaders([]);
    setPreviewRows([]);
    setTotalPreviewRows(0);
    setResult(null);
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleClose = () => {
    if (uploading) return;
    resetState();
    onClose();
  };

  const handleFilePick = async (picked: File | undefined) => {
    if (!picked) return;
    setFile(picked);
    setResult(null);
    try {
      const data = await picked.arrayBuffer();
      const wb = XLSX.read(data, { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json<Record<string, any>>(ws, { defval: "" });
      const headers = rows.length ? Object.keys(rows[0]) : [];
      setPreviewHeaders(headers);
      setPreviewRows(rows.slice(0, 8));
      setTotalPreviewRows(rows.length);
    } catch {
      toast.error("Could not parse file preview. Ensure it is a valid .xlsx, .xls, or .csv.");
      setPreviewHeaders([]);
      setPreviewRows([]);
      setTotalPreviewRows(0);
    }
  };

  const handleDownloadTemplate = async () => {
    if (!templateUrl) return;
    try {
      const res = await api.get(templateUrl, { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a");
      a.href = url;
      a.download = "HMQ_Raw_Materials_Template.xlsx";
      a.click();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to download template");
    }
  };

  const handleDownloadErrorSheet = async (importId?: string) => {
    // If backend URL exists and importId is present, download server-generated xlsx
    if (importId && errorDownloadUrlBuilder) {
      try {
        const res = await api.get(errorDownloadUrlBuilder(importId), { responseType: "blob" });
        const url = window.URL.createObjectURL(new Blob([res.data]));
        const a = document.createElement("a");
        a.href = url;
        a.download = `HMQ_Import_Errors_${importId.slice(-6)}.xlsx`;
        a.click();
        window.URL.revokeObjectURL(url);
        return;
      } catch {
        // fallback to client-side sheet below
      }
    }

    if (!result?.errors?.length) return;
    const sheetRows = result.errors.map((e) => ({
      "Row No": e.row,
      "Material Code": e.code || "",
      "Material Name": e.name || "",
      Category: e.category || "",
      Unit: e.unit || "",
      "Error Reason": e.reason,
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(sheetRows);
    XLSX.utils.book_append_sheet(wb, ws, "Import Errors");
    XLSX.writeFile(wb, `HMQ_Import_Errors.xlsx`);
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await api.post(importUrl, fd);
      const summary: ImportSummaryResult = res.data?.data || {
        totalRows: 0,
        inserted: 0,
        skipped: 0,
        errors: [],
      };
      setResult(summary);
      if (summary.inserted > 0) {
        toast.success(`Imported ${summary.inserted} of ${summary.totalRows} rows`);
        onSuccess?.(summary);
      } else {
        toast.error("No rows imported. Please check the error table.");
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Import failed");
    } finally {
      setUploading(false);
    }
  };

  const loadHistory = async () => {
    if (!historyUrl) return;
    setLoadingHistory(true);
    try {
      const res = await api.get(historyUrl);
      setHistory(res.data?.data || []);
    } catch {
      toast.error("Failed to load import history");
    } finally {
      setLoadingHistory(false);
    }
  };

  const hasErrors = useMemo(() => Boolean(result?.errors?.length), [result]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-[3px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            className="relative z-10 w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-[var(--border-color)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-2xl bg-[#2563EB]/12 text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center">
                  <FileSpreadsheet size={20} />
                </div>
                <div>
                  <h3 className="font-heading text-base font-extrabold text-[var(--text-primary)] m-0">
                    {title}
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)] m-0 mt-0.5">{subtitle}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {templateUrl && (
                  <button
                    type="button"
                    onClick={handleDownloadTemplate}
                    className={COMMON_UI.pillBtnGhost}
                  >
                    <Download size={13} className="text-[#2563EB]" />
                    <span>Sample Template</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClose}
                  className="h-8 w-8 rounded-full hover:bg-[var(--bg-subtle)] flex items-center justify-center text-[var(--text-muted)] cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Tabs */}
            {historyUrl && (
              <div className="px-6 pt-3 flex items-center gap-2 border-b border-[var(--border-color)]">
                <button
                  type="button"
                  onClick={() => setTab("upload")}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                    tab === "upload"
                      ? "border-[#2563EB] text-[#1D4ED8] dark:text-[#60A5FA]"
                      : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Upload size={13} /> Upload &amp; Preview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab("history");
                    loadHistory();
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold border-b-2 transition-colors cursor-pointer ${
                    tab === "history"
                      ? "border-[#2563EB] text-[#1D4ED8] dark:text-[#60A5FA]"
                      : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <History size={13} /> Import History
                </button>
              </div>
            )}

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-[var(--bg-canvas)]/50">
              {tab === "upload" ? (
                <>
                  {/* Dropzone */}
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      handleFilePick(e.dataTransfer.files?.[0]);
                    }}
                    className="rounded-2xl border-2 border-dashed border-[var(--border-color)] hover:border-[#2563EB]/60 bg-[var(--bg-card)] p-6 text-center transition-colors"
                  >
                    <Upload size={26} className="mx-auto text-[#2563EB] mb-2" />
                    <div className="text-sm font-bold text-[var(--text-primary)]">
                      {file ? file.name : "Drag & drop your Excel/CSV file here"}
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-1 mb-3">
                      Supported: .xlsx, .xls, .csv {totalPreviewRows > 0 && `• ${totalPreviewRows} rows detected`}
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      <label className={COMMON_UI.pillBtnPrimary}>
                        <FileSpreadsheet size={14} />
                        <span>{file ? "Choose Different File" : "Browse File"}</span>
                        <input
                          ref={fileRef}
                          type="file"
                          accept=".xlsx,.xls,.csv"
                          className="hidden"
                          onChange={(e) => handleFilePick(e.target.files?.[0])}
                        />
                      </label>
                      {file && (
                        <button type="button" onClick={resetState} className={COMMON_UI.pillBtnGhost}>
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Preview Table before Upload */}
                  {!result && previewRows.length > 0 && (
                    <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
                      <div className="px-4 py-2.5 border-b border-[var(--border-color)] flex items-center justify-between bg-[var(--bg-subtle)]/60">
                        <span className="text-xs font-bold text-[var(--text-primary)]">
                          File Preview (Showing first {previewRows.length} of {totalPreviewRows} rows)
                        </span>
                      </div>
                      <div className="overflow-x-auto max-h-60">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="bg-[var(--grid-header)] sticky top-0">
                            <tr>
                              <th className="px-3 py-2 font-bold text-[10.5px] uppercase text-[var(--text-muted)]">#</th>
                              {previewHeaders.map((h) => (
                                <th key={h} className="px-3 py-2 font-bold text-[10.5px] uppercase whitespace-nowrap text-[#1E3A8A] dark:text-[#BFDBFE]">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--border-color)]">
                            {previewRows.map((row, idx) => (
                              <tr key={idx} className="hover:bg-[var(--bg-subtle)]/40">
                                <td className="px-3 py-2 font-mono text-[var(--text-muted)]">{idx + 2}</td>
                                {previewHeaders.map((h) => (
                                  <td key={h} className="px-3 py-2 whitespace-nowrap text-[var(--text-primary)]">
                                    {String(row[h] ?? "")}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Result Summary & Error Table */}
                  {result && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-3 gap-3">
                        <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] p-4">
                          <div className="text-[11px] font-bold uppercase text-[var(--text-muted)]">Total Rows</div>
                          <div className="text-2xl font-heading font-extrabold text-[var(--text-primary)] mt-1">
                            {result.totalRows}
                          </div>
                        </div>
                        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                          <div className="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 size={12} /> Inserted
                          </div>
                          <div className="text-2xl font-heading font-extrabold text-emerald-700 dark:text-emerald-300 mt-1">
                            {result.inserted}
                          </div>
                        </div>
                        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4">
                          <div className="text-[11px] font-bold uppercase text-rose-600 dark:text-rose-400 flex items-center gap-1">
                            <AlertTriangle size={12} /> Failed / Skipped
                          </div>
                          <div className="text-2xl font-heading font-extrabold text-rose-600 dark:text-rose-300 mt-1">
                            {result.skipped}
                          </div>
                        </div>
                      </div>

                      {hasErrors && (
                        <div className="rounded-2xl border border-rose-500/30 bg-[var(--bg-card)] overflow-hidden">
                          <div className="px-4 py-3 border-b border-[var(--border-color)] bg-rose-500/8 flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-rose-600 dark:text-rose-400">
                              Row-Wise Validation Errors ({result.errors.length})
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDownloadErrorSheet(result.importId)}
                              className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white px-3.5 py-1.5 text-xs font-bold cursor-pointer"
                            >
                              <Download size={13} /> Download Error Sheet (.xlsx)
                            </button>
                          </div>
                          <div className="overflow-x-auto max-h-56">
                            <table className="w-full text-left text-xs border-collapse">
                              <thead className="bg-[var(--bg-subtle)] sticky top-0">
                                <tr>
                                  <th className="px-3 py-2 font-bold">Row</th>
                                  <th className="px-3 py-2 font-bold">Code</th>
                                  <th className="px-3 py-2 font-bold">Name</th>
                                  <th className="px-3 py-2 font-bold">Reason</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[var(--border-color)]">
                                {result.errors.map((err, i) => (
                                  <tr key={i} className="hover:bg-rose-500/5">
                                    <td className="px-3 py-2 font-mono font-bold">#{err.row}</td>
                                    <td className="px-3 py-2 font-mono">{err.code || "—"}</td>
                                    <td className="px-3 py-2">{err.name || "—"}</td>
                                    <td className="px-3 py-2 text-rose-600 dark:text-rose-400 font-semibold">
                                      {err.reason}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] overflow-hidden">
                  {loadingHistory ? (
                    <div className="py-12 text-center text-xs text-[var(--text-muted)]">Loading import history...</div>
                  ) : history.length === 0 ? (
                    <div className="py-12 text-center text-xs text-[var(--text-muted)]">No imports recorded yet.</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-[var(--grid-header)]">
                          <tr>
                            <th className="px-3.5 py-2.5 font-bold">Date &amp; Time</th>
                            <th className="px-3.5 py-2.5 font-bold">File</th>
                            <th className="px-3.5 py-2.5 font-bold text-right">Total</th>
                            <th className="px-3.5 py-2.5 font-bold text-right">Inserted</th>
                            <th className="px-3.5 py-2.5 font-bold text-right">Failed</th>
                            <th className="px-3.5 py-2.5 font-bold text-right">Errors</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-color)]">
                          {history.map((h) => (
                            <tr key={h._id} className="hover:bg-[var(--bg-subtle)]/40">
                              <td className="px-3.5 py-2.5 whitespace-nowrap">
                                {formatDateTimeDDMMMYYYY(h.createdAt)}
                              </td>
                              <td className="px-3.5 py-2.5 font-semibold">{h.filename}</td>
                              <td className="px-3.5 py-2.5 text-right font-mono">{h.totalRows}</td>
                              <td className="px-3.5 py-2.5 text-right font-mono text-emerald-600 font-bold">
                                {h.insertedCount}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono text-rose-500 font-bold">
                                {h.failedCount ?? h.skippedCount ?? 0}
                              </td>
                              <td className="px-3.5 py-2.5 text-right">
                                {(h.failedCount ?? 0) > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => handleDownloadErrorSheet(h._id)}
                                    className="inline-flex items-center gap-1 rounded-full bg-rose-500/12 text-rose-600 px-2.5 py-1 text-[11px] font-bold hover:bg-rose-500/20 cursor-pointer"
                                  >
                                    <Download size={11} /> Error Sheet
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3.5 border-t border-[var(--border-color)] bg-[var(--bg-card)] flex items-center justify-end gap-2">
              <button type="button" onClick={handleClose} className={COMMON_UI.pillBtnGhost}>
                Close
              </button>
              {tab === "upload" && !result && (
                <button
                  type="button"
                  disabled={!file || uploading}
                  onClick={handleUpload}
                  className={COMMON_UI.pillBtnPrimary}
                >
                  {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                  <span>{uploading ? "Importing..." : `Import ${totalPreviewRows || ""} Rows`}</span>
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
