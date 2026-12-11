import type {
  CounterExchangeRequest,
  CreateExchangeRequest,
  ExchangeResponse,
  GenericResponse,
  RefuteRequest,
} from '../types/api';
import { apiClient, unwrapResponse } from './client';

export const exchangesApi = {
  list(): Promise<ExchangeResponse[]> {
    return unwrapResponse(apiClient.get<GenericResponse<ExchangeResponse[]>>('/api/Exchange'));
  },

  getById(exchangeId: number): Promise<ExchangeResponse> {
    return unwrapResponse(
      apiClient.get<GenericResponse<ExchangeResponse>>(`/api/Exchange/${exchangeId}`)
    );
  },

  create(req: CreateExchangeRequest): Promise<ExchangeResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<ExchangeResponse>>('/api/Exchange/create', req)
    );
  },

  counter(exchangeId: number, req: CounterExchangeRequest): Promise<ExchangeResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<ExchangeResponse>>(`/api/Exchange/${exchangeId}/counter`, {
        ...req,
        parentExchangeId: exchangeId,
      })
    );
  },

  accept(exchangeId: number): Promise<ExchangeResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<ExchangeResponse>>(`/api/Exchange/${exchangeId}/accept`)
    );
  },

  reject(exchangeId: number): Promise<ExchangeResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<ExchangeResponse>>(`/api/Exchange/${exchangeId}/reject`)
    );
  },

  cancel(exchangeId: number): Promise<ExchangeResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<ExchangeResponse>>(`/api/Exchange/${exchangeId}/cancel`)
    );
  },

  completeItem(exchangeId: number, exchangeItemId: number): Promise<ExchangeResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<ExchangeResponse>>(
        `/api/Exchange/${exchangeId}/items/${exchangeItemId}/complete`
      )
    );
  },

  uncompleteItem(exchangeId: number, exchangeItemId: number): Promise<ExchangeResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<ExchangeResponse>>(
        `/api/Exchange/${exchangeId}/items/${exchangeItemId}/uncomplete`
      )
    );
  },

  submitProof(exchangeId: number, formData: FormData): Promise<ExchangeResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<ExchangeResponse>>(
        `/api/Exchange/${exchangeId}/complete`,
        formData
      )
    );
  },

  verify(exchangeId: number): Promise<ExchangeResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<ExchangeResponse>>(`/api/Exchange/${exchangeId}/verify`)
    );
  },

  refute(exchangeId: number, req?: RefuteRequest): Promise<ExchangeResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<ExchangeResponse>>(
        `/api/Exchange/${exchangeId}/refute`,
        req ?? {}
      )
    );
  },
};
