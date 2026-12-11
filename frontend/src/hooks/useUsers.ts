import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usersApi, type LeaderboardQueryParams } from '../api/users';
import type { UpdateProfileRequest } from '../types/api';
import { queryKeys } from './queryKeys';

export function usePublicProfile(userId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.users.detail(userId ?? 0),
    queryFn: () => usersApi.getPublicProfile(userId!),
    enabled: enabled && Boolean(userId && userId > 0),
    retry: false,
  });
}

export function useUserPortfolio(userId: number | undefined, enabled = true) {
  return useQuery({
    queryKey: queryKeys.users.portfolio(userId ?? 0),
    queryFn: () => usersApi.getPortfolio(userId!),
    enabled: enabled && Boolean(userId && userId > 0),
  });
}

export function useLeaderboard(params?: LeaderboardQueryParams, enabled = true) {
  return useQuery({
    queryKey: queryKeys.users.leaderboard(params),
    queryFn: () => usersApi.getLeaderboard(params),
    enabled,
  });
}

export function useUpdateMyProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (req: UpdateProfileRequest) => usersApi.updateMe(req),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.users.me, updated);
      queryClient.invalidateQueries({ queryKey: queryKeys.users.detail(updated.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.leaderboardAll });
    },
  });
}
