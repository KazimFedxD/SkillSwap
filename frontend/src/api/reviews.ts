import type { CreateReviewRequest, GenericResponse, ReviewResponse } from '../types/api';
import { apiClient, unwrapResponse } from './client';

export const reviewsApi = {
  create(req: CreateReviewRequest): Promise<ReviewResponse> {
    return unwrapResponse(apiClient.post<GenericResponse<ReviewResponse>>('/api/Review', req));
  },

  listByUser(userId: number): Promise<ReviewResponse[]> {
    return unwrapResponse(
      apiClient.get<GenericResponse<ReviewResponse[]>>(`/api/Review/user/${userId}`)
    );
  },

  listByExchange(exchangeId: number): Promise<ReviewResponse[]> {
    return unwrapResponse(
      apiClient.get<GenericResponse<ReviewResponse[]>>(`/api/Review/exchange/${exchangeId}`)
    );
  },

  listByFavour(favourId: number): Promise<ReviewResponse[]> {
    return unwrapResponse(
      apiClient.get<GenericResponse<ReviewResponse[]>>(`/api/Review/favour/${favourId}`)
    );
  },
};
