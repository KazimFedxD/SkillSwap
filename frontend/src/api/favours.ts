import type {
  CreateFavourDraftRequest,
  FavourResponse,
  GenericResponse,
  RefuteRequest,
  UpdateFavourDraftRequest,
} from '../types/api';
import { apiClient, unwrapResponse } from './client';

export const favoursApi = {
  list(): Promise<FavourResponse[]> {
    return unwrapResponse(apiClient.get<GenericResponse<FavourResponse[]>>('/api/Favour'));
  },

  getById(favourId: number): Promise<FavourResponse> {
    return unwrapResponse(
      apiClient.get<GenericResponse<FavourResponse>>(`/api/Favour/${favourId}`)
    );
  },

  createDraft(req: CreateFavourDraftRequest): Promise<FavourResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<FavourResponse>>('/api/Favour/create', req)
    );
  },

  updateDraft(favourId: number, req: UpdateFavourDraftRequest): Promise<FavourResponse> {
    return unwrapResponse(
      apiClient.put<GenericResponse<FavourResponse>>(`/api/Favour/${favourId}/draft`, req)
    );
  },

  submit(favourId: number): Promise<FavourResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<FavourResponse>>(`/api/Favour/${favourId}/submit`)
    );
  },

  cancel(favourId: number): Promise<FavourResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<FavourResponse>>(`/api/Favour/${favourId}/cancel`)
    );
  },

  accept(favourId: number): Promise<FavourResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<FavourResponse>>(`/api/Favour/${favourId}/accept`)
    );
  },

  reject(favourId: number): Promise<FavourResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<FavourResponse>>(`/api/Favour/${favourId}/reject`)
    );
  },

  completeItem(favourId: number, itemId: number): Promise<FavourResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<FavourResponse>>(
        `/api/Favour/${favourId}/items/${itemId}/complete`
      )
    );
  },

  uncompleteItem(favourId: number, itemId: number): Promise<FavourResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<FavourResponse>>(
        `/api/Favour/${favourId}/items/${itemId}/uncomplete`
      )
    );
  },

  submitProof(favourId: number, formData: FormData): Promise<FavourResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<FavourResponse>>(
        `/api/Favour/${favourId}/complete`,
        formData
      )
    );
  },

  verify(favourId: number): Promise<FavourResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<FavourResponse>>(`/api/Favour/${favourId}/verify`)
    );
  },

  refute(favourId: number, req?: RefuteRequest): Promise<FavourResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<FavourResponse>>(
        `/api/Favour/${favourId}/refute`,
        req ?? {}
      )
    );
  },
};
