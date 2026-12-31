import { AlertTriangle, DatabaseBackup, X } from 'lucide-react';
import type { CrimeRecord } from '../types/record';

interface DeleteConfirmModalProps {
  record: CrimeRecord | null;
  onCancel: () => void;
  onConfirm: (record: CrimeRecord) => void;
}

export function DeleteConfirmModal({ record, onCancel, onConfirm }: DeleteConfirmModalProps) {
  if (!record) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071930]/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={onCancel}
    >
      <div
        className="bg-white w-full max-w-md rounded-md border border-slate-300 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-5 sm:p-6 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-md bg-red-50 text-red-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 id="delete-modal-title" className="text-base font-semibold text-[#0B2545]">
              Delete Case Record?
            </h3>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              You are about to permanently remove <strong className="font-mono text-[#0F1E33]">Cr.No {record.crNo}</strong>{' '}
              ({record.accusedName}) from this browser&apos;s storage. This cannot be undone unless you have a JSON backup.
            </p>
          </div>
        </div>
        <div className="px-5 py-3.5 bg-[#F4F6F9] border-t border-slate-200 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(record)}
            className="px-4 py-2 text-sm font-semibold text-white bg-red-700 hover:bg-red-800 rounded cursor-pointer"
          >
            Delete Record
          </button>
        </div>
      </div>
    </div>
  );
}

interface RestoreConfirmModalProps {
  pendingRecords: CrimeRecord[] | null;
  currentCount: number;
  onCancel: () => void;
  onMerge: () => void;
  onReplace: () => void;
}

export function RestoreConfirmModal({
  pendingRecords,
  currentCount,
  onCancel,
  onMerge,
  onReplace,
}: RestoreConfirmModalProps) {
  if (!pendingRecords) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071930]/60 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="restore-modal-title"
      onClick={onCancel}
    >
      <div
        className="bg-white w-full max-w-md rounded-md border border-slate-300 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-[#0B2545] text-white border-b-2 border-[#D4AF37] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <DatabaseBackup className="w-4 h-4 text-[#D4AF37]" />
            <h3 id="restore-modal-title" className="text-base font-semibold">
              Restore JSON Backup
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close restore dialog"
            className="text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 text-sm text-slate-700 space-y-3">
          <p>
            Found <strong className="font-mono text-[#0B2545]">{pendingRecords.length}</strong> valid{' '}
            {pendingRecords.length === 1 ? 'record' : 'records'} in the backup file. You currently have{' '}
            <strong className="font-mono text-[#0B2545]">{currentCount}</strong> stored records.
          </p>
          <p className="text-xs text-slate-500">
            Choose <strong>Merge</strong> to add new records without removing existing ones (matching Cr.No records will be skipped), or <strong>Replace All</strong> to overwrite the current register.
          </p>
        </div>
        <div className="px-5 py-3.5 bg-[#F4F6F9] border-t border-slate-200 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onMerge}
            className="px-3.5 py-2 text-sm font-semibold text-[#0B2545] bg-[#D4AF37] hover:bg-[#E2BF4E] rounded cursor-pointer"
          >
            Merge Records
          </button>
          <button
            type="button"
            onClick={onReplace}
            className="px-3.5 py-2 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#13315C] rounded cursor-pointer"
          >
            Replace All
          </button>
        </div>
      </div>
    </div>
  );
}
