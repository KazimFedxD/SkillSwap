import type {
  GenericResponse,
  LeaderboardEntryResponse,
  MyProfileResponse,
  PortfolioItemResponse,
  PublicUserProfileResponse,
  UpdateProfileRequest,
} from '../types/api';
import { apiClient, unwrapResponse } from './client';

export interface LeaderboardQueryParams {
  category?: string;
  limit?: number;
}

export const usersApi = {
  getMe(): Promise<MyProfileResponse> {
    return unwrapResponse(apiClient.get<GenericResponse<MyProfileResponse>>('/api/User/me'));
  },

  updateMe(req: UpdateProfileRequest): Promise<MyProfileResponse> {
    return unwrapResponse(apiClient.put<GenericResponse<MyProfileResponse>>('/api/User/me', req));
  },

  getPublicProfile(userId: number): Promise<PublicUserProfileResponse> {
    return unwrapResponse(
      apiClient.get<GenericResponse<PublicUserProfileResponse>>(`/api/User/${userId}`)
    );
  },

  getPortfolio(userId: number): Promise<PortfolioItemResponse[]> {
    return unwrapResponse(
      apiClient.get<GenericResponse<PortfolioItemResponse[]>>(`/api/User/${userId}/portfolio`)
    );
  },

  getLeaderboard(params?: LeaderboardQueryParams): Promise<LeaderboardEntryResponse[]> {
    const query: Record<string, string | number> = {};
    if (params?.category?.trim()) query.category = params.category.trim();
    if (params?.limit !== undefined) query.limit = params.limit;

    return unwrapResponse(
      apiClient.get<GenericResponse<LeaderboardEntryResponse[]>>('/api/User/leaderboard', {
        params: query,
      })
    );
  },
};
