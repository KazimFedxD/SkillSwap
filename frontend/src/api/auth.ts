import type {
  GenericResponse,
  LoginRequest,
  RefreshTokenRequest,
  RegisterRequest,
  TokenResponse,
  UserResponse,
} from '../types/api';
import { apiClient, unwrapResponse } from './client';

export const authApi = {
  register(req: RegisterRequest): Promise<UserResponse> {
    return unwrapResponse(apiClient.post<GenericResponse<UserResponse>>('/api/Auth/register', req));
  },

  login(req: LoginRequest): Promise<TokenResponse> {
    return unwrapResponse(apiClient.post<GenericResponse<TokenResponse>>('/api/Auth/login', req));
  },

  refresh(req: RefreshTokenRequest): Promise<TokenResponse> {
    return unwrapResponse(apiClient.post<GenericResponse<TokenResponse>>('/api/Auth/refresh', req));
  },

  checkAuthorized(): Promise<string> {
    return unwrapResponse(apiClient.get<GenericResponse<string>>('/api/Auth/authorized'));
  },

  checkAdmin(): Promise<string | null> {
    return unwrapResponse(apiClient.get<GenericResponse<string | null>>('/api/Auth/admin'));
  },
};
