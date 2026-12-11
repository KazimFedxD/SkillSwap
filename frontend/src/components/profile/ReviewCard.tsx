import { Link } from 'react-router-dom';
import { ArrowLeftRight, HandCoins } from 'lucide-react';
import type { ReviewResponse } from '../../types/api';
import { formatDate } from '../../utils/format';
import { Avatar, Badge, Card, RatingStars } from '../ui';

export function ReviewCard({ review }: { review: ReviewResponse }) {
  return (
    <Card padding="md" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to={`/users/${review.reviewerId}`}
          className="inline-flex items-center gap-2.5 group min-w-0"
        >
          <Avatar name={review.reviewerUsername} size="sm" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate">
              @{review.reviewerUsername}
            </p>
            <p className="text-[11px] text-ink-muted">{formatDate(review.createdAt)}</p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <Badge
            variant={review.targetType === 'Exchange' ? 'indigo' : 'amber'}
            icon={
              review.targetType === 'Exchange' ? (
                <ArrowLeftRight className="h-3 w-3" />
              ) : (
                <HandCoins className="h-3 w-3" />
              )
            }
          >
            {review.targetType} #{review.targetId}
          </Badge>
          <RatingStars value={review.rating} size="sm" showValue />
        </div>
      </div>

      <p className="text-sm text-ink-secondary leading-relaxed whitespace-pre-wrap">
        {review.comment || 'No written comment provided.'}
      </p>
    </Card>
  );
}
