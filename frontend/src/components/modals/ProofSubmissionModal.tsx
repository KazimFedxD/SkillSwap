import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  Image as ImageIcon,
  Info,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { extractErrorMessage } from '../../utils/errors';
import { formatBytes } from '../../utils/format';
import {
  ALLOWED_PROOF_ACCEPT,
  MAX_PROOF_FILES,
  buildProofFormData,
  validateProofFiles,
  validateProofSubmission,
} from '../../utils/validation';
import { Button, Modal, Textarea } from '../ui';

export interface ProofSubmissionModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  isSubmitting: boolean;
  onSubmitProof: (formData: FormData) => Promise<void>;
}

export function ProofSubmissionModal({
  open,
  onClose,
  title = 'Submit Proof of Completion',
  subtitle = 'Upload image proof of your completed work for AI completeness evaluation (>= 50% required).',
  isSubmitting,
  onSubmitProof,
}: ProofSubmissionModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [files, setFiles] = useState<File[]>([]);
  const [note, setNote] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setFiles([]);
      setNote('');
      setErrorMessage(null);
      setDragActive(false);
    }
  }, [open]);

  const appendFiles = (incoming: FileList | File[]) => {
    setErrorMessage(null);
    const list = Array.from(incoming);
    const combined = [...files, ...list];
    const err = validateProofFiles(combined);
    if (err) {
      setErrorMessage(err);
      return;
    }
    setFiles(combined);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      appendFiles(e.dataTransfer.files);
    }
  };

  const removeFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setErrorMessage(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const validationError = validateProofSubmission(files);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    const formData = buildProofFormData(files, note);
    try {
      await onSubmitProof(formData);
      onClose();
    } catch (err) {
      // Keep modal OPEN with user's files/note intact so they can revise after AI < 50% rejection
      setErrorMessage(extractErrorMessage(err));
    }
  };

  return (
    <Modal
      open={open}
      onClose={isSubmitting ? () => undefined : onClose}
      title={title}
      description={subtitle}
      size="lg"
      closeOnBackdrop={!isSubmitting}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="proof-submission-form"
            variant="primary"
            size="sm"
            isLoading={isSubmitting}
          >
            Submit for AI Review
          </Button>
        </>
      }
    >
      <form id="proof-submission-form" onSubmit={handleSubmit} className="space-y-5">
        {/* Images-Only & In-Memory AI Grading Note */}
        <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3.5 py-3 text-xs text-indigo-900 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-200">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-indigo-600 dark:text-indigo-400" />
          <p className="leading-relaxed">
            <strong>Images only for now:</strong> We only support image uploads (JPG, PNG, or WebP)
            when submitting proof right now — PDFs and external links are not supported yet.
            Uploaded images are evaluated in memory by AI and are <strong>not stored on disk</strong>.
          </p>
        </div>

        {/* AI Rejection / Validation Error Banner */}
        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-3 text-xs text-rose-800 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-200"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
            <div className="space-y-1">
              <p className="font-semibold">Submission rejected — revise and resubmit</p>
              <p className="leading-relaxed">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Image Drag & Drop Zone */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
              Proof Images (Required)
            </span>
            <span className="font-mono text-[11px] tabular-nums text-ink-muted">
              {files.length} / {MAX_PROOF_FILES} images &middot; Max 10 MB each
            </span>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-7 text-center cursor-pointer transition-colors ${
              dragActive
                ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/15'
                : 'border-line bg-subtle/40 hover:border-indigo-300 hover:bg-subtle/70'
            }`}
          >
            <UploadCloud className="h-7 w-7 text-indigo-600 dark:text-indigo-400 mb-2" />
            <p className="text-sm font-semibold text-ink">
              Drop images here or click to browse
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Only JPG, PNG, or WebP images are supported for now &middot; Up to {MAX_PROOF_FILES} images, 10 MB each
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={ALLOWED_PROOF_ACCEPT}
              className="hidden"
              onChange={(e) => {
                if (e.target.files) appendFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </div>

          {files.length > 0 && (
            <ul className="space-y-1.5 pt-1">
              {files.map((file, idx) => (
                <li
                  key={`${file.name}-${idx}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <ImageIcon className="h-4 w-4 text-indigo-500 shrink-0" />
                    <span className="font-medium text-ink truncate">{file.name}</span>
                    <span className="font-mono text-[11px] tabular-nums text-ink-muted shrink-0">
                      ({formatBytes(file.size)})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    aria-label={`Remove ${file.name}`}
                    className="rounded p-1 text-ink-muted hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Optional Note */}
        <Textarea
          label="Delivery Note (Optional)"
          rows={3}
          placeholder="Summarize what you delivered or share extra context for verification..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </form>
    </Modal>
  );
}
