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

// Mirrors backend/DTOs/SkillDTO.cs so Phase 1 Marketplace plugs straight in
export type ListingType = 0 | 1 | 'Offered' | 'Wanted';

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
