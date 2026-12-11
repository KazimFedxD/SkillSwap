import type {
  GenericResponse,
  ListingType,
  MatchMode,
  SkillCreateRequest,
  SkillFilterRequest,
  SkillResponse,
  UserNameResponse,
} from '../types/api';
import { isNotFoundError } from '../utils/errors';
import { apiClient, unwrapResponse } from './client';

export interface MarketplaceSearchParams {
  query?: string;
  categoryName?: string;
  minimumProficiency?: number;
  maximumProficiency?: number;
  listingType: ListingType | 'All';
  userEmail?: string;
}

export const skillsApi = {
  async listOffered(query?: string): Promise<SkillResponse[]> {
    try {
      return await unwrapResponse(
        apiClient.get<GenericResponse<SkillResponse[]>>('/api/Skill', {
          params: query?.trim() ? { query: query.trim() } : undefined,
        })
      );
    } catch (err) {
      if (isNotFoundError(err)) return [];
      throw err;
    }
  },

  async filter(query: string | undefined, filterReq: SkillFilterRequest): Promise<SkillResponse[]> {
    const body: SkillFilterRequest = {
      ...(filterReq.categoryName ? { categoryName: filterReq.categoryName } : {}),
      ...(filterReq.minimumProficiency !== undefined
        ? { minimumProficiency: filterReq.minimumProficiency }
        : {}),
      ...(filterReq.maximumProficiency !== undefined
        ? { maximumProficiency: filterReq.maximumProficiency }
        : {}),
      listingType: filterReq.listingType ?? 'Offered',
      ...(filterReq.userEmail?.trim() ? { userEmail: filterReq.userEmail.trim() } : {}),
    };

    try {
      return await unwrapResponse(
        apiClient.post<GenericResponse<SkillResponse[]>>('/api/Skill', body, {
          params: query?.trim() ? { query: query.trim() } : undefined,
        })
      );
    } catch (err) {
      // Backend returns 404 when zero skills match
      if (isNotFoundError(err)) return [];
      throw err;
    }
  },

  async searchMarketplace(params: MarketplaceSearchParams): Promise<SkillResponse[]> {
    const baseFilter: Omit<SkillFilterRequest, 'listingType'> = {
      categoryName: params.categoryName || undefined,
      minimumProficiency: params.minimumProficiency,
      maximumProficiency: params.maximumProficiency,
      userEmail: params.userEmail?.trim() || undefined,
    };

    if (params.listingType === 'All') {
      const [offered, wanted] = await Promise.all([
        this.filter(params.query, { ...baseFilter, listingType: 'Offered' }),
        this.filter(params.query, { ...baseFilter, listingType: 'Wanted' }),
      ]);

      const merged = new Map<number, SkillResponse>();
      for (const skill of [...offered, ...wanted]) {
        merged.set(skill.id, skill);
      }

      return Array.from(merged.values()).sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }

    return this.filter(params.query, {
      ...baseFilter,
      listingType: params.listingType,
    });
  },

  getById(id: number): Promise<SkillResponse> {
    return unwrapResponse(apiClient.get<GenericResponse<SkillResponse>>(`/api/Skill/${id}`));
  },

  create(req: SkillCreateRequest): Promise<SkillResponse> {
    return unwrapResponse(
      apiClient.post<GenericResponse<SkillResponse>>('/api/Skill/create', req)
    );
  },

  update(id: number, req: SkillCreateRequest): Promise<SkillResponse> {
    return unwrapResponse(
      apiClient.put<GenericResponse<SkillResponse>>(`/api/Skill/${id}`, req)
    );
  },

  remove(id: number): Promise<null> {
    return unwrapResponse(apiClient.delete<GenericResponse<null>>(`/api/Skill/${id}`));
  },

  async usersBySkill(
    skillNames: string[],
    matchMode: MatchMode,
    listingType: ListingType
  ): Promise<UserNameResponse[]> {
    const cleaned = skillNames.map((s) => s.trim()).filter(Boolean);
    if (cleaned.length === 0) return [];

    const search = new URLSearchParams();
    cleaned.forEach((name) => search.append('skillNames', name));
    search.set('matchMode', matchMode);
    search.set('listingType', listingType);

    try {
      return await unwrapResponse(
        apiClient.post<GenericResponse<UserNameResponse[]>>(
          `/api/Skill/users-by-skill?${search.toString()}`,
          null
        )
      );
    } catch (err) {
      if (isNotFoundError(err)) return [];
      throw err;
    }
  },
};
