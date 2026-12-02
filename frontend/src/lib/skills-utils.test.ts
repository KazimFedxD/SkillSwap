import {
  buildSkillFilterBody,
  filterAndDedupeSkills,
  hasAdvancedSkillFilters,
  isSkillOwner,
  listingTypeLabel,
  normalizeListingType,
  parseSkillTagInput,
  proficiencyTier,
  validateCategoryPayload,
  validateSkillPayload,
} from './skills-utils.ts';
import type { SkillItem } from './types.ts';

function expectEqual<T>(actual: T, expected: T, label: string): void {
  if (actual !== expected) {
    throw new Error(`${label}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

function expectDeepEqual(actual: unknown, expected: unknown, label: string): void {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) {
    throw new Error(`${label}: expected ${b}, got ${a}`);
  }
}

expectEqual(normalizeListingType(0), 0, 'normalize 0');
expectEqual(normalizeListingType('Offered'), 0, 'normalize Offered');
expectEqual(normalizeListingType(1), 1, 'normalize 1');
expectEqual(normalizeListingType('Wanted'), 1, 'normalize Wanted');
expectEqual(listingTypeLabel(0), 'Offered', 'label 0');
expectEqual(listingTypeLabel('Wanted'), 'Wanted', 'label Wanted');

expectEqual(proficiencyTier(1), 'Novice', 'tier 1');
expectEqual(proficiencyTier(2.5), 'Apprentice', 'tier 2.5');
expectEqual(proficiencyTier(3), 'Practitioner', 'tier 3');
expectEqual(proficiencyTier(4.5), 'Specialist', 'tier 4.5');
expectEqual(proficiencyTier(5), 'Master', 'tier 5');

expectEqual(isSkillOwner({ user: 'Kazim@SkillSwap.io' }, 'kazim@skillswap.io'), true, 'owner match');
expectEqual(isSkillOwner({ user: 'other@skillswap.io' }, 'kazim@skillswap.io'), false, 'owner mismatch');
expectEqual(isSkillOwner({ user: 'other@skillswap.io' }, null), false, 'owner null');

expectEqual(hasAdvancedSkillFilters({ query: 'react' }), false, 'query only');
expectEqual(hasAdvancedSkillFilters({ listingType: 0 }), false, 'offered default');
expectEqual(hasAdvancedSkillFilters({ listingType: 1 }), true, 'wanted filter');
expectEqual(hasAdvancedSkillFilters({ categoryName: 'Design' }), true, 'category filter');
expectEqual(hasAdvancedSkillFilters({ minimumProficiency: 3 }), true, 'min prof filter');

expectDeepEqual(
  buildSkillFilterBody({ categoryName: ' Design ', listingType: 1, minimumProficiency: 2.5 }),
  {
    categoryName: 'Design',
    minimumProficiency: 2.5,
    maximumProficiency: 5,
    listingType: 1,
    userEmail: '',
  },
  'filter body'
);

const sampleSkills: SkillItem[] = [
  {
    id: 1,
    name: 'ASP.NET Core APIs',
    description: 'Clean controllers and JWT auth',
    category: 'Programming',
    proficiencyLevel: 4.5,
    listingType: 0,
    user: 'alice@example.com',
    createdAt: '2026-12-01T10:00:00Z',
  },
  {
    id: 1,
    name: 'ASP.NET Core APIs',
    description: 'Clean controllers and JWT auth',
    category: 'Programming',
    proficiencyLevel: 4.5,
    listingType: 0,
    user: 'alice@example.com',
    createdAt: '2026-12-01T10:00:00Z',
  },
  {
    id: 2,
    name: 'Figma Prototyping',
    description: 'Interactive wireframes and tokens',
    category: 'Design',
    proficiencyLevel: 2.0,
    listingType: 1,
    user: 'bob@example.com',
    createdAt: '2026-12-02T10:00:00Z',
  },
];

expectEqual(filterAndDedupeSkills(sampleSkills).length, 2, 'dedupe count');
expectDeepEqual(
  filterAndDedupeSkills(sampleSkills, { listingType: 1 }).map((s) => s.id),
  [2],
  'filter wanted'
);
expectDeepEqual(
  filterAndDedupeSkills(sampleSkills, { categoryName: 'programming', minimumProficiency: 4 }).map(
    (s) => s.id
  ),
  [1],
  'filter category + proficiency'
);
expectDeepEqual(
  filterAndDedupeSkills(sampleSkills, { query: 'wireframes' }).map((s) => s.id),
  [2],
  'filter query'
);

expectEqual(
  validateSkillPayload({
    name: 'TypeScript',
    description: 'Strict typing',
    proficiencyLevel: 4,
    categoryName: 'Programming',
    listingType: 0,
  }),
  null,
  'valid skill'
);
expectEqual(
  validateSkillPayload({
    name: '   ',
    description: '',
    proficiencyLevel: 4,
    categoryName: 'Programming',
    listingType: 0,
  }) !== null,
  true,
  'blank skill name rejected'
);
expectEqual(
  validateSkillPayload({
    name: 'TypeScript',
    description: '',
    proficiencyLevel: 0.5,
    categoryName: 'Programming',
    listingType: 0,
  }) !== null,
  true,
  'low proficiency rejected'
);
expectEqual(
  validateSkillPayload({
    name: 'TypeScript',
    description: '',
    proficiencyLevel: 5.5,
    categoryName: 'Programming',
    listingType: 0,
  }) !== null,
  true,
  'high proficiency rejected'
);

expectEqual(
  validateCategoryPayload({ name: 'Media', description: 'Audio & video' }),
  null,
  'valid category'
);
expectEqual(
  validateCategoryPayload({ name: 'Media', description: '   ' }) !== null,
  true,
  'blank category description rejected'
);

expectDeepEqual(
  parseSkillTagInput('C#, react, c#,\n Figma , '),
  ['C#', 'react', 'Figma'],
  'tag parser'
);

console.log('PASS: skills-utils normalization, filtering, validation, and tag parsing checks');
