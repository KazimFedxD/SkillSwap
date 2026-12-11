import type { MarketplaceSearchParams } from '../api/skills';
import type { LeaderboardQueryParams } from '../api/users';
import type { ListingType, MatchMode } from '../types/api';

export const queryKeys = {
  users: {
    all: ['users'] as const,
    me: ['users', 'me'] as const,
    detail: (userId: number) => ['users', 'detail', userId] as const,
    portfolio: (userId: number) => ['users', 'portfolio', userId] as const,
    leaderboardAll: ['users', 'leaderboard'] as const,
    leaderboard: (params?: LeaderboardQueryParams) =>
      ['users', 'leaderboard', params?.category ?? '', params?.limit ?? 20] as const,
  },
  categories: {
    all: ['categories'] as const,
    list: (query?: string) => ['categories', 'list', query ?? ''] as const,
    detail: (idOrName: string | number) => ['categories', 'detail', String(idOrName)] as const,
  },
  skills: {
    all: ['skills'] as const,
    marketplace: (params: MarketplaceSearchParams) => ['skills', 'marketplace', params] as const,
    detail: (skillId: number) => ['skills', 'detail', skillId] as const,
    usersBySkill: (skillNames: string[], matchMode: MatchMode, listingType: ListingType) =>
      ['skills', 'users-by-skill', skillNames, matchMode, listingType] as const,
  },
  exchanges: {
    all: ['exchanges'] as const,
    list: ['exchanges', 'list'] as const,
    detail: (exchangeId: number) => ['exchanges', 'detail', exchangeId] as const,
  },
  favours: {
    all: ['favours'] as const,
    list: ['favours', 'list'] as const,
    detail: (favourId: number) => ['favours', 'detail', favourId] as const,
  },
  reviews: {
    all: ['reviews'] as const,
    user: (userId: number) => ['reviews', 'user', userId] as const,
    exchange: (exchangeId: number) => ['reviews', 'exchange', exchangeId] as const,
    favour: (favourId: number) => ['reviews', 'favour', favourId] as const,
  },
};
