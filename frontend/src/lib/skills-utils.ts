import type {
  CategoryPayload,
  ListingType,
  ListingTypeCode,
  SkillFilterParams,
  SkillItem,
  SkillPayload,
} from './types.ts';

export function normalizeListingType(value: ListingType): ListingTypeCode {
  if (value === 1 || value === 'Wanted') return 1;
  return 0;
}

export function listingTypeLabel(value: ListingType): 'Offered' | 'Wanted' {
  return normalizeListingType(value) === 1 ? 'Wanted' : 'Offered';
}

export function proficiencyTier(level: number): string {
  if (level >= 4.75) return 'Master';
  if (level >= 3.75) return 'Specialist';
  if (level >= 2.75) return 'Practitioner';
  if (level >= 1.75) return 'Apprentice';
  return 'Novice';
}

export function isSkillOwner(skill: Pick<SkillItem, 'user'>, email?: string | null): boolean {
  if (!email || !skill.user) return false;
  return skill.user.trim().toLowerCase() === email.trim().toLowerCase();
}

export function hasAdvancedSkillFilters(filters?: SkillFilterParams): boolean {
  if (!filters) return false;
  return Boolean(
    filters.categoryName?.trim() ||
      filters.userEmail?.trim() ||
      (filters.minimumProficiency !== undefined && filters.minimumProficiency > 1) ||
      (filters.maximumProficiency !== undefined && filters.maximumProficiency < 5) ||
      filters.listingType === 1
  );
}

export function buildSkillFilterBody(filters: SkillFilterParams): Record<string, unknown> {
  return {
    categoryName: filters.categoryName?.trim() ?? '',
    minimumProficiency: filters.minimumProficiency ?? 0,
    maximumProficiency: filters.maximumProficiency ?? 5,
    listingType: filters.listingType ?? 0,
    userEmail: filters.userEmail?.trim() ?? '',
  };
}

export function filterAndDedupeSkills(
  skills: SkillItem[],
  filters?: SkillFilterParams
): SkillItem[] {
  const seen = new Set<number>();
  const unique: SkillItem[] = [];
  for (const skill of skills) {
    if (!seen.has(skill.id)) {
      seen.add(skill.id);
      unique.push(skill);
    }
  }

  if (!filters) return unique;

  const q = filters.query?.trim().toLowerCase() ?? '';
  const cat = filters.categoryName?.trim().toLowerCase() ?? '';
  const email = filters.userEmail?.trim().toLowerCase() ?? '';

  return unique.filter((s) => {
    if (
      filters.listingType !== undefined &&
      normalizeListingType(s.listingType) !== filters.listingType
    ) {
      return false;
    }
    if (cat && (s.category ?? '').trim().toLowerCase() !== cat) {
      return false;
    }
    if (email && (s.user ?? '').trim().toLowerCase() !== email) {
      return false;
    }
    if (
      filters.minimumProficiency !== undefined &&
      s.proficiencyLevel < filters.minimumProficiency
    ) {
      return false;
    }
    if (
      filters.maximumProficiency !== undefined &&
      s.proficiencyLevel > filters.maximumProficiency
    ) {
      return false;
    }
    if (q) {
      const hay = `${s.name} ${s.description} ${s.category} ${s.user}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

// Mirrors backend/Models/Skill.cs Skill.Validate()
export function validateSkillPayload(payload: SkillPayload): string | null {
  if (!payload.name.trim()) {
    return 'Skill name is required.';
  }
  if (!payload.categoryName.trim()) {
    return 'Please select a category.';
  }
  if (
    !Number.isFinite(payload.proficiencyLevel) ||
    payload.proficiencyLevel < 1 ||
    payload.proficiencyLevel > 5
  ) {
    return 'Proficiency level must be between 1.0 and 5.0.';
  }
  if (payload.listingType !== 0 && payload.listingType !== 1) {
    return 'Listing type must be Offered or Wanted.';
  }
  return null;
}

// Mirrors backend/Models/Category.cs Category.Validate()
export function validateCategoryPayload(payload: CategoryPayload): string | null {
  if (!payload.name.trim()) {
    return 'Category name is required.';
  }
  if (!payload.description.trim()) {
    return 'Category description is required.';
  }
  return null;
}

export function parseSkillTagInput(raw: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const part of raw.split(/[,\n]+/)) {
    const trimmed = part.trim();
    const key = trimmed.toLowerCase();
    if (trimmed && !seen.has(key)) {
      seen.add(key);
      tags.push(trimmed);
    }
  }
  return tags;
}
