import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { favoursApi } from '../api/favours';
import type {
  CreateFavourDraftRequest,
  FavourResponse,
  RefuteRequest,
  UpdateFavourDraftRequest,
} from '../types/api';
import { queryKeys } from './queryKeys';

export function useFavours() {
  return useQuery({
    queryKey: queryKeys.favours.list,
    queryFn: favoursApi.list,
  });
}

export function useFavourDetail(favourId: number) {
  return useQuery({
    queryKey: queryKeys.favours.detail(favourId),
    queryFn: () => favoursApi.getById(favourId),
    enabled: Number.isInteger(favourId) && favourId > 0,
    retry: false,
  });
}

function syncFavourCache(queryClient: ReturnType<typeof useQueryClient>, updated: FavourResponse) {
  queryClient.setQueryData(queryKeys.favours.detail(updated.id), updated);
  queryClient.invalidateQueries({ queryKey: queryKeys.favours.list });
}

export function useCreateFavourDraft() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (req: CreateFavourDraftRequest) => favoursApi.createDraft(req),
    onSuccess: (created) => syncFavourCache(queryClient, created),
  });
}

export function useUpdateFavourDraft(favourId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (req: UpdateFavourDraftRequest) => favoursApi.updateDraft(favourId, req),
    onSuccess: (updated) => syncFavourCache(queryClient, updated),
  });
}

export function useSubmitFavour(favourId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => favoursApi.submit(favourId),
    onSuccess: (updated) => {
      syncFavourCache(queryClient, updated);
      // Escrow deducted from Requester's FavourPoints wallet
      queryClient.invalidateQueries({ queryKey: queryKeys.users.me });
    },
  });
}

export function useCancelFavour(favourId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => favoursApi.cancel(favourId),
    onSuccess: (updated) => {
      syncFavourCache(queryClient, updated);
      // Escrow refunded if it was in Requested status
      queryClient.invalidateQueries({ queryKey: queryKeys.users.me });
    },
  });
}

export function useAcceptFavour(favourId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => favoursApi.accept(favourId),
    onSuccess: (updated) => syncFavourCache(queryClient, updated),
  });
}

export function useRejectFavour(favourId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => favoursApi.reject(favourId),
    onSuccess: (updated) => {
      syncFavourCache(queryClient, updated);
      queryClient.invalidateQueries({ queryKey: queryKeys.users.me });
    },
  });
}

export function useToggleFavourItem(favourId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, complete }: { itemId: number; complete: boolean }) =>
      complete
        ? favoursApi.completeItem(favourId, itemId)
        : favoursApi.uncompleteItem(favourId, itemId),
    onSuccess: (updated) => syncFavourCache(queryClient, updated),
  });
}

export function useSubmitFavourProof(favourId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (formData: FormData) => favoursApi.submitProof(favourId, formData),
    onSuccess: (updated) => syncFavourCache(queryClient, updated),
  });
}

export function useVerifyFavour(favourId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => favoursApi.verify(favourId),
    onSuccess: (updated) => {
      syncFavourCache(queryClient, updated);
      queryClient.invalidateQueries({ queryKey: queryKeys.users.me });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.leaderboardAll });
      queryClient.invalidateQueries({ queryKey: queryKeys.reviews.favour(updated.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.detail(updated.providerId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.portfolio(updated.providerId) });
    },
  });
}

export function useRefuteFavour(favourId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (req?: RefuteRequest) => favoursApi.refute(favourId, req),
    onSuccess: (updated) => syncFavourCache(queryClient, updated),
  });
}
