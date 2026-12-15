import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { skillsApi, type MarketplaceSearchParams } from '../api/skills';
import type { ListingType, MatchMode, SkillCreateRequest } from '../types/api';
import { queryKeys } from './queryKeys';

export function useMarketplaceSkills(
  params: MarketplaceSearchParams,
  enabled = true,
  refetchInterval?: number
) {
  return useQuery({
    queryKey: queryKeys.skills.marketplace(params),
    queryFn: () => skillsApi.searchMarketplace(params),
    enabled,
    refetchInterval,
  });
}

export function useSkillDetail(skillId: number) {
  return useQuery({
    queryKey: queryKeys.skills.detail(skillId),
    queryFn: () => skillsApi.getById(skillId),
    enabled: Number.isInteger(skillId) && skillId > 0,
    retry: false,
  });
}

export function useUsersBySkill(
  skillNames: string[],
  matchMode: MatchMode,
  listingType: ListingType,
  enabled: boolean
) {
  return useQuery({
    queryKey: queryKeys.skills.usersBySkill(skillNames, matchMode, listingType),
    queryFn: () => skillsApi.usersBySkill(skillNames, matchMode, listingType),
    enabled: enabled && skillNames.length > 0,
  });
}

export function useCreateSkill() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (req: SkillCreateRequest) => skillsApi.create(req),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.me });
      queryClient.invalidateQueries({ queryKey: queryKeys.categories.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.skills.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.detail(created.userId) });
    },
  });
}

export function useUpdateSkill() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, req }: { id: number; req: SkillCreateRequest }) => skillsApi.update(id, req),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.skills.detail(updated.id), updated);
      queryClient.invalidateQueries({ queryKey: queryKeys.users.me });
      queryClient.invalidateQueries({ queryKey: queryKeys.categories.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.skills.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.detail(updated.userId) });
    },
  });
}

export function useDeleteSkill() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => skillsApi.remove(id),
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.skills.detail(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.me });
      queryClient.invalidateQueries({ queryKey: queryKeys.categories.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.skills.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
    },
  });
}
