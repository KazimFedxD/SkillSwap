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
  userId?: number;
  username?: string;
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

// Mirrors backend/Models/Exchange.cs Status enum & backend/DTOs/ExchangeDTO.cs
// 0 = Offered, 1 = Countered, 2 = Accepted, 3 = Rejected, 4 = Completed, 5 = Canceled
export type ExchangeStatusCode = 0 | 1 | 2 | 3 | 4 | 5;
export type ExchangeStatusLabel =
  | 'Offered'
  | 'Countered'
  | 'Accepted'
  | 'Rejected'
  | 'Completed'
  | 'Canceled';
export type ExchangeStatus = ExchangeStatusCode | ExchangeStatusLabel | string;

export interface ExchangeItemRequestPayload {
  title: string;
  skillId: number;
  note: string;
  deadline: string;
}

export interface CreateExchangePayload {
  title: string;
  offerorId: number;
  offereeId: number;
  offeredItems: ExchangeItemRequestPayload[];
  requestedItems: ExchangeItemRequestPayload[];
  offerorDescription: string;
  offereeDescription: string;
}

export interface CounterExchangePayload {
  parentExchangeId: number;
  title: string;
  offeredItems: ExchangeItemRequestPayload[];
  requestedItems: ExchangeItemRequestPayload[];
  offerorDescription: string;
  offereeDescription: string;
}

export interface ExchangeLineItem {
  id: number;
  title: string;
  skillId: number;
  skillName: string;
  providerId: number;
  providerEmail: string;
  note: string;
  points: number;
  deadline: string;
  isCompleted: boolean;
}

export interface ExchangeRecord {
  id: number;
  title: string;
  offerorId: number;
  offereeId: number;
  offerorEmail: string;
  offereeEmail: string;
  offerorUsername: string;
  offereeUsername: string;
  offeredItems: ExchangeLineItem[];
  requestedItems: ExchangeLineItem[];
  offerorDescription: string;
  offereeDescription: string;
  totalOfferedPoints: number;
  totalRequestedPoints: number;
  exchangeStatus: ExchangeStatusCode;
  counter: boolean;
  counterNumber: number;
  parentExchangeId: number;
  offerorAcceptance: boolean;
  offereeAcceptance: boolean;
  createdAt: string;
  updatedAt: string | null;
}

export interface ExchangeDraftItem {
  key: string;
  skillId: number;
  title: string;
  note: string;
  deadline: string;
}

export interface ExchangePartnerOption {
  userId: number;
  email: string;
  username: string;
  offeredSkills: SkillItem[];
  wantedSkills: SkillItem[];
  allSkills: SkillItem[];
}
