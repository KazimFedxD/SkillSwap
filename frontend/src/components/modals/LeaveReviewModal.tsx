import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useCreateReview } from '../../hooks/useReviews';
import type { ReviewTargetType } from '../../types/api';
import { extractErrorMessage } from '../../utils/errors';
import { Button, Modal, RatingStars, Textarea } from '../ui';

export interface LeaveReviewModalProps {
  open: boolean;
  onClose: () => void;
  targetType: ReviewTargetType;
  targetId: number;
  partnerUsername: string;
}

export function LeaveReviewModal({
  open,
  onClose,
  targetType,
  targetId,
  partnerUsername,
}: LeaveReviewModalProps) {
  const createReview = useCreateReview();

  const [rating, setRating] = useState(5.0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setRating(5.0);
      setComment('');
      setError(null);
    }
  }, [open]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (rating < 1 || rating > 5) {
      setError('Rating must be between 1.0 and 5.0.');
      return;
    }
    if (comment.length > 1000) {
      setError('Comment must be 1,000 characters or fewer.');
      return;
    }

    try {
      await createReview.mutateAsync({
        targetType,
        targetId,
        rating,
        comment: comment.trim(),
      });
      toast.success(`Review published for @${partnerUsername}!`);
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  return (
    <Modal
      open={open}
      onClose={createReview.isPending ? () => undefined : onClose}
      title={`Review @${partnerUsername}`}
      description={`Rate your collaboration on ${targetType} #${targetId}. One review is permitted per participant.`}
      size="md"
      closeOnBackdrop={!createReview.isPending}
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose} disabled={createReview.isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="leave-review-form"
            variant="primary"
            size="sm"
            isLoading={createReview.isPending}
          >
            Publish Review
          </Button>
        </>
      }
    >
      <form id="leave-review-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <span className="block text-xs font-semibold uppercase tracking-wide text-ink-secondary">
            Overall Rating (1.0 – 5.0)
          </span>
          <RatingStars value={rating} size="lg" interactive onChange={setRating} />
        </div>

        <Textarea
          label="Review Comment"
          rows={4}
          maxLength={1000}
          showCount
          placeholder="Highlight communication, quality of deliverables, turnaround time, and professionalism..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </form>
    </Modal>
  );
}
