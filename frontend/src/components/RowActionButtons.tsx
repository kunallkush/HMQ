import React from "react";
import { SquarePen, Trash2 } from "lucide-react";

interface RowActionButtonsProps {
  onEdit?: () => void;
  onDelete?: () => void;
  canEdit?: boolean;
  canDelete?: boolean;
  editTitle?: string;
  deleteTitle?: string;
}

export const RowActionButtons: React.FC<RowActionButtonsProps> = ({
  onEdit,
  onDelete,
  canEdit = false,
  canDelete = false,
  editTitle = "Edit Record",
  deleteTitle = "Delete Record",
}) => {
  if (!canEdit && !canDelete) return null;

  return (
    <div className="inline-flex items-center gap-1.5">
      {canEdit && onEdit && (
        <button
          type="button"
          onClick={onEdit}
          title={editTitle}
          className="group inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#2563EB]/25 bg-[#EFF6FF] dark:bg-[#2563EB]/15 text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#2563EB] hover:border-[#2563EB] hover:text-white shadow-[0_2px_8px_-2px_rgba(37,99,235,0.2)] transition-all duration-150 active:scale-90 cursor-pointer"
        >
          <SquarePen size={14} strokeWidth={2.2} className="transition-transform group-hover:scale-105" />
        </button>
      )}

      {canDelete && onDelete && (
        <button
          type="button"
          onClick={onDelete}
          title={deleteTitle}
          className="group inline-flex h-8 w-8 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:border-rose-600 hover:text-white shadow-[0_2px_8px_-2px_rgba(225,29,72,0.18)] transition-all duration-150 active:scale-90 cursor-pointer"
        >
          <Trash2 size={14} strokeWidth={2.2} className="transition-transform group-hover:scale-105" />
        </button>
      )}
    </div>
  );
};
