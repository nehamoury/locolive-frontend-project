import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}

/**
 * Confirmation dialog for sensitive admin actions.
 *
 * When requireReason is set the confirm button stays disabled until a reason is
 * entered; the backend rejects a missing reason too, so this is convenience
 * rather than the actual guard.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  requireReason = false,
  reasonLabel = 'Reason',
  reasonPlaceholder = 'Explain why this action is being taken…',
  busy = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (open) setReason('');
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onCancel();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  const reasonMissing = requireReason && reason.trim().length < 3;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (busy || reasonMissing) return;
    onConfirm(reason.trim());
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60" onClick={() => !busy && onCancel()} aria-hidden="true" />

      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative w-full max-w-md bg-[var(--admin-card)] border border-[var(--admin-border)] rounded-xl shadow-2xl p-5"
      >
        <h2 className="text-base font-semibold text-[var(--admin-text)]">{title}</h2>
        {description && <p className="mt-1 text-[13px] text-[var(--admin-muted)]">{description}</p>}

        {requireReason && (
          <div className="mt-4">
            <label htmlFor="confirm-reason" className="block text-xs font-medium text-[var(--admin-muted)] mb-1.5">
              {reasonLabel} <span className="text-[#FF5A65]">*</span>
            </label>
            <textarea
              id="confirm-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              maxLength={500}
              placeholder={reasonPlaceholder}
              autoFocus
              className="w-full bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-md px-3 py-2 text-[13px] text-[var(--admin-text)] placeholder-[var(--admin-muted)] focus:outline-none focus:border-[#CB3CFF] resize-none"
            />
            <p className="mt-1 text-[11px] text-[var(--admin-muted)]">
              {reason.trim().length}/500 — stored in the moderation audit log.
            </p>
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="px-3.5 py-2 rounded-md text-[13px] font-medium text-[var(--admin-muted)] bg-[var(--admin-elevated)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-border)] transition-colors disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="submit"
            disabled={busy || reasonMissing}
            className={`px-3.5 py-2 rounded-md text-[13px] font-semibold text-[var(--admin-text)] transition-colors disabled:opacity-50 ${
              danger ? 'bg-[#FF5A65] hover:bg-[#e04b56]' : 'bg-[#CB3CFF] hover:bg-[#b332e0]'
            }`}
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ConfirmDialog;
