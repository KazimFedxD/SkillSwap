import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle } from 'lucide-react';
import { extractErrorMessage } from '../../utils/errors';
import { Button, Modal, Textarea } from '../ui';

export interface RefuteModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  isSubmitting: boolean;
  onConfirmRefute: (reason: string) => Promise<void>;
}

export function RefuteModal({
  open,
  onClose,
  title = 'Refute Submission & Request Revisions',
  description = 'Explain specifically what is missing or needs revision. Your partner will see this feedback and be prompted to resubmit proof.',
  isSubmitting,
  onConfirmRefute,
}: RefuteModalProps) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setReason('');
      setError(null);
    }
  }, [open]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await onConfirmRefute(reason.trim());
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <Modal
      open={open}
      onClose={isSubmitting ? () => undefined : onClose}
      title={title}
      description={description}
      size="md"
      closeOnBackdrop={!isSubmitting}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="refute-form"
            variant="danger"
            size="sm"
            isLoading={isSubmitting}
          >
            Confirm Refutation
          </Button>
        </>
      }
    >
      <form id="refute-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <Textarea
          label="Refutation Feedback"
          rows={4}
          placeholder="e.g., Dark-mode SVG export is missing from the Figma link, and mobile breakpoint overflows on 375px."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          hint="Clear, actionable feedback helps your partner resolve issues quickly."
        />
      </form>
    </Modal>
  );
}
