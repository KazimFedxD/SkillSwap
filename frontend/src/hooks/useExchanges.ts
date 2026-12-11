import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { exchangesApi } from '../api/exchanges';
import type {
  CounterExchangeRequest,
  CreateExchangeRequest,
  ExchangeResponse,
  RefuteRequest,
} from '../types/api';
import { queryKeys } from './queryKeys';

export function useExchanges() {
  return useQuery({
    queryKey: queryKeys.exchanges.list,
    queryFn: exchangesApi.list,
  });
}

export function useExchangeDetail(exchangeId: number) {
  return useQuery({
    queryKey: queryKeys.exchanges.detail(exchangeId),
    queryFn: () => exchangesApi.getById(exchangeId),
    enabled: Number.isInteger(exchangeId) && exchangeId > 0,
    retry: false,
  });
}

function syncExchangeCache(
  queryClient: ReturnType<typeof useQueryClient>,
  updated: ExchangeResponse
) {
  queryClient.setQueryData(queryKeys.exchanges.detail(updated.id), updated);
  queryClient.invalidateQueries({ queryKey: queryKeys.exchanges.list });
}

export function useCreateExchange() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (req: CreateExchangeRequest) => exchangesApi.create(req),
    onSuccess: (created) => {
      syncExchangeCache(queryClient, created);
    },
  });
}

export function useCounterExchange(parentExchangeId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (req: CounterExchangeRequest) => exchangesApi.counter(parentExchangeId, req),
    onSuccess: (child) => {
      queryClient.setQueryData(queryKeys.exchanges.detail(child.id), child);
      queryClient.invalidateQueries({ queryKey: queryKeys.exchanges.detail(parentExchangeId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.exchanges.list });
    },
  });
}

export function useAcceptExchange(exchangeId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => exchangesApi.accept(exchangeId),
    onSuccess: (updated) => syncExchangeCache(queryClient, updated),
  });
}

export function useRejectExchange(exchangeId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => exchangesApi.reject(exchangeId),
    onSuccess: (updated) => syncExchangeCache(queryClient, updated),
  });
}

export function useCancelExchange(exchangeId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => exchangesApi.cancel(exchangeId),
    onSuccess: (updated) => syncExchangeCache(queryClient, updated),
  });
}

export function useToggleExchangeItem(exchangeId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ itemId, complete }: { itemId: number; complete: boolean }) =>
      complete
        ? exchangesApi.completeItem(exchangeId, itemId)
        : exchangesApi.uncompleteItem(exchangeId, itemId),
    onSuccess: (updated) => syncExchangeCache(queryClient, updated),
  });
}

export function useSubmitExchangeProof(exchangeId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (formData: FormData) => exchangesApi.submitProof(exchangeId, formData),
    onSuccess: (updated) => syncExchangeCache(queryClient, updated),
  });
}

export function useVerifyExchange(exchangeId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => exchangesApi.verify(exchangeId),
    onSuccess: (updated) => {
      syncExchangeCache(queryClient, updated);
      if (updated.exchangeStatus === 'Completed') {
        queryClient.invalidateQueries({ queryKey: queryKeys.users.me });
        queryClient.invalidateQueries({ queryKey: queryKeys.users.leaderboardAll });
        queryClient.invalidateQueries({ queryKey: queryKeys.reviews.exchange(updated.id) });
        queryClient.invalidateQueries({ queryKey: queryKeys.users.detail(updated.offerorId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.users.detail(updated.offereeId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.users.portfolio(updated.offerorId) });
        queryClient.invalidateQueries({ queryKey: queryKeys.users.portfolio(updated.offereeId) });
      }
    },
  });
}

export function useRefuteExchange(exchangeId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (req?: RefuteRequest) => exchangesApi.refute(exchangeId, req),
    onSuccess: (updated) => syncExchangeCache(queryClient, updated),
  });
}
