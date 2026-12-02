export interface ApiError {
  type: string;
  message: string;
}

export interface ApiResponse<T> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T | null;
  errors: ApiError[];
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  role: 'Admin' | 'User' | string;
  exp?: number;
}

export interface StoredSession {
  email: string;
  accessToken: string;
  refreshToken: string;
}

export interface UserResponse {
  id: number;
  username: string;
  email: string;
}

export interface TokenResponse {
  email: string;
  accessToken: string;
  refreshToken: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

// Mirrors backend/DTOs/SkillDTO.cs, CategoryDTO.cs, and AuthDTOs.cs
export type ListingTypeCode = 0 | 1; // 0 = Offered, 1 = Wanted
export type ListingType = ListingTypeCode | 'Offered' | 'Wanted';
export type MatchMode = 0 | 1; // 0 = Any, 1 = All

export interface SkillItem {
  id: number;
  name: string;
  description: string;
  category: string;
  proficiencyLevel: number;
  listingType: ListingType;
  user: string;
  createdAt: string;
}

export interface SkillPayload {
  name: string;
  description: string;
  proficiencyLevel: number;
  categoryName: string;
  listingType: ListingTypeCode;
}

export interface SkillFilterParams {
  query?: string;
  categoryName?: string;
  minimumProficiency?: number;
  maximumProficiency?: number;
  listingType?: ListingTypeCode;
  userEmail?: string;
}

export interface CategoryItem {
  id: number;
  name: string;
  description: string;
  skillCount: number;
}

export interface CategoryPayload {
  name: string;
  description: string;
}

export interface UserNameItem {
  id: number;
  username: string;
}
