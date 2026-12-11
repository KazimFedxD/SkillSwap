import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { reviewsApi } from '../api/reviews';
import type { CreateReviewRequest, ExchangeStatus, FavourStatus } from '../types/api';
import { queryKeys } from './queryKeys';

export function useUserReviews(userId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.reviews.user(userId ?? 0),
    queryFn: () => reviewsApi.listByUser(userId!),
    enabled: enabled && Boolean(userId && userId > 0),
  });
}

export function useExchangeReviews(
  exchangeId: number,
  status: ExchangeStatus | undefined
) {
  return useQuery({
    queryKey: queryKeys.reviews.exchange(exchangeId),
    queryFn: () => reviewsApi.listByExchange(exchangeId),
    // Backend returns 400 if exchange is not Completed
    enabled: Number.isInteger(exchangeId) && exchangeId > 0 && status === 'Completed',
  });
}

export function useFavourReviews(favourId: number, status: FavourStatus | undefined) {
  return useQuery({
    queryKey: queryKeys.reviews.favour(favourId),
    queryFn: () => reviewsApi.listByFavour(favourId),
    // Backend returns 400 if favour is not Completed
    enabled: Number.isInteger(favourId) && favourId > 0 && status === 'Completed',
  });
}

export function useCreateReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (req: CreateReviewRequest) => reviewsApi.create(req),
    onSuccess: (review) => {
      if (review.targetType === 'Exchange') {
        queryClient.invalidateQueries({ queryKey: queryKeys.reviews.exchange(review.targetId) });
      } else {
        queryClient.invalidateQueries({ queryKey: queryKeys.reviews.favour(review.targetId) });
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.reviews.user(review.revieweeId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.detail(review.revieweeId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.me });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.leaderboardAll });
    },
  });
}
