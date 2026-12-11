import type {
  CategoryCreateRequest,
  CategoryResponse,
  GenericResponse,
} from '../types/api';
import { isNotFoundError } from '../utils/errors';
import { apiClient, unwrapResponse } from './client';

export const categoriesApi = {
  async list(query?: string): Promise<CategoryResponse[]> {
    try {
      return await unwrapResponse(
        apiClient.get<GenericResponse<CategoryResponse[]>>('/api/Category', {
          params: query?.trim() ? { query: query.trim() } : undefined,
        })
      );
    } catch (err) {
      // Backend returns 404 when zero categories match
      if (isNotFoundError(err)) return [];
      throw err;
    }
  },

  getByIdOrName(idOrName: string | number): Promise<CategoryResponse> {
    return unwrapResponse(
      apiClient.get<GenericResponse<CategoryResponse>>(
        `/api/Category/${encodeURIComponent(String(idOrName))}`
      )
    );
  },

  create(req: CategoryCreateRequest): Promise<CategoryResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<CategoryResponse>>('/api/Category', req)
    );
  },

  update(id: number, req: CategoryCreateRequest): Promise<CategoryResponse> {
    return unwrapResponse(
      apiClient.put<GenericResponse<CategoryResponse>>(`/api/Category/${id}`, req)
    );
  },

  remove(id: number): Promise<null> {
    return unwrapResponse(apiClient.delete<GenericResponse<null>>(`/api/Category/${id}`));
  },
};
