import { useEffect } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';

interface ConfirmDeleteModalProps {
  open: boolean;
  title: string;
  deleting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteModal({
  open,
  title,
  deleting = false,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, deleting, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={() => {
        if (!deleting) onCancel();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[#E6C5C1] bg-white p-6 shadow-xl dark:border-[#4D2A26] dark:bg-[#16211D]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FCECEB] text-[#B83B2E] dark:bg-[#311B18] dark:text-[#FF8A7A]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="confirm-delete-title"
                className="text-lg font-bold text-[#17211E] dark:text-[#EAF1ED]"
              >
                বিজ্ঞাপনটি মুছে ফেলবেন?
              </h2>
              <p className="mt-0.5 text-xs text-[#54635D] dark:text-[#98ABA4]">
                একবার মুছে ফেললে এটি আর ফিরিয়ে আনা যাবে না
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            aria-label="বন্ধ করুন"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DCE3DE] text-[#4E5C56] transition-colors hover:bg-[#F1F5F2] disabled:opacity-50 dark:border-[#293933] dark:text-[#A4B5AE] dark:hover:bg-[#1E2C27]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-[#EFE4E2] bg-[#FFF8F7] px-4 py-3 text-sm text-[#43514B] dark:border-[#3E2421] dark:bg-[#231513] dark:text-[#E5CBC7]">
          আপনি কি নিশ্চিতভাবে{' '}
          <strong className="font-semibold text-[#17211E] dark:text-[#FFF3F1]">
            “{title}”
          </strong>{' '}
          বিজ্ঞাপনটি স্থায়ীভাবে মুছে ফেলতে চান?
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="min-h-[42px] rounded-xl border border-[#D4DCD6] px-4 py-2 text-sm font-semibold text-[#17211E] transition-colors hover:bg-[#F1F5F2] disabled:opacity-50 whitespace-nowrap dark:border-[#2B3D36] dark:text-[#EAF1ED] dark:hover:bg-[#1E2C27]"
          >
            না, বাতিল
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#B83B2E] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#9C2F24] disabled:opacity-50 whitespace-nowrap dark:bg-[#E05A4B] dark:hover:bg-[#C94B3D]"
          >
            <Trash2 className="h-4 w-4" />
            {deleting ? 'মুছে ফেলা হচ্ছে...' : 'হ্যাঁ, মুছে ফেলুন'}
          </button>
        </div>
      </div>
    </div>
  );
}
