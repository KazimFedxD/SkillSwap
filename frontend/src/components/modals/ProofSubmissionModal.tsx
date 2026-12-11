import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  FileText,
  Image as ImageIcon,
  Info,
  Link as LinkIcon,
  Plus,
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
import { Button, Input, Modal, Textarea } from '../ui';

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
  subtitle = 'Upload visual proof or external work links for AI completeness evaluation (>= 50% required).',
  isSubmitting,
  onSubmitProof,
}: ProofSubmissionModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [files, setFiles] = useState<File[]>([]);
  const [links, setLinks] = useState<string[]>(['']);
  const [note, setNote] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setFiles([]);
      setLinks(['']);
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

  const updateLink = (idx: number, val: string) => {
    setLinks((prev) => prev.map((l, i) => (i === idx ? val : l)));
  };

  const addLinkRow = () => setLinks((prev) => [...prev, '']);

  const removeLinkRow = (idx: number) => {
    setLinks((prev) => (prev.length === 1 ? [''] : prev.filter((_, i) => i !== idx)));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const validationError = validateProofSubmission(files, links);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    const formData = buildProofFormData(files, links, note);
    try {
      await onSubmitProof(formData);
      onClose();
    } catch (err) {
      // Keep modal OPEN with user's links/files/note intact so they can revise after AI < 50% rejection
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
        {/* In-Memory AI Grading Info Callout */}
        <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-3.5 py-3 text-xs text-indigo-900 dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-200">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-indigo-600 dark:text-indigo-400" />
          <p className="leading-relaxed">
            <strong>In-memory AI evaluation:</strong> Uploaded images/PDFs are graded in memory by AI
            and are <strong>not stored on disk</strong>. Include public links (GitHub, Figma, Loom,
            live demo) if you want clickable references on your Verified Portfolio.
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

        {/* File Drag & Drop Zone */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
              Proof Files (Optional if adding links)
            </span>
            <span className="font-mono text-[11px] tabular-nums text-ink-muted">
              {files.length} / {MAX_PROOF_FILES} files &middot; Max 10 MB each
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
              Drop files here or click to browse
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Accepts JPG, PNG, WebP, or PDF &middot; Up to {MAX_PROOF_FILES} files, 10 MB each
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
              {files.map((file, idx) => {
                const isPdf = file.type === 'application/pdf';
                return (
                  <li
                    key={`${file.name}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-line bg-surface px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isPdf ? (
                        <FileText className="h-4 w-4 text-rose-500 shrink-0" />
                      ) : (
                        <ImageIcon className="h-4 w-4 text-indigo-500 shrink-0" />
                      )}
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
                );
              })}
            </ul>
          )}
        </div>

        {/* Dynamic External Proof URLs */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-ink-secondary">
              External Proof Links (Persisted to Verified Portfolio)
            </span>
            <Button
              type="button"
              size="xs"
              variant="ghost"
              leftIcon={<Plus className="h-3 w-3" />}
              onClick={addLinkRow}
            >
              Add URL
            </Button>
          </div>
          <div className="space-y-2">
            {links.map((link, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <div className="flex-1">
                  <Input
                    type="url"
                    placeholder="https://github.com/... or https://figma.com/file/..."
                    value={link}
                    onChange={(e) => updateLink(idx, e.target.value)}
                    leftIcon={<LinkIcon className="h-3.5 w-3.5" />}
                  />
                </div>
                {links.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeLinkRow(idx)}
                    aria-label="Remove proof link"
                    className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-line text-ink-muted hover:text-rose-600 hover:border-rose-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Optional Note */}
        <Textarea
          label="Delivery Note (Optional)"
          rows={3}
          placeholder="Summarize what you delivered, key links to inspect, or setup instructions for verification..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </form>
    </Modal>
  );
}
