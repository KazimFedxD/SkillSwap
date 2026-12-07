import {
  buildCounterDraftFromExchange,
  dateInputToIsoUtc,
  exchangeStatusMeta,
  extractPartnersFromSkills,
  getAvailableExchangeActions,
  getExchangeViewerRole,
  isMeaningfulDateIso,
  normalizeExchange,
  normalizeExchangeStatus,
  toDateInputValue,
  validateExchangeForm,
} from './exchanges-utils.ts';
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

// 1. Status normalization & metadata
expectEqual(normalizeExchangeStatus(0), 0, 'status 0');
expectEqual(normalizeExchangeStatus(2), 2, 'status 2');
expectEqual(normalizeExchangeStatus('Countered'), 1, 'status Countered');
expectEqual(normalizeExchangeStatus('cancelled'), 5, 'status cancelled spelling');
expectEqual(normalizeExchangeStatus('4'), 4, 'status numeric string');
expectEqual(exchangeStatusMeta('Accepted').label, 'Accepted', 'meta Accepted label');
expectEqual(exchangeStatusMeta(3).stampClass, 'stamp-terracotta', 'meta Rejected stamp');

// 2. Date helpers & C# DateTime.MinValue guard
expectEqual(isMeaningfulDateIso('0001-01-01T00:00:00'), false, 'minvalue rejected');
expectEqual(isMeaningfulDateIso('2026-12-20T00:00:00Z'), true, 'valid iso accepted');
expectEqual(toDateInputValue('2026-12-20T23:59:59Z'), '2026-12-20', 'date input slice');
expectEqual(dateInputToIsoUtc('2026-12-20'), '2026-12-20T23:59:59Z', 'date input to utc');

// 3. Exchange normalization & viewer role / action permissions
const normalized = normalizeExchange({
  id: 7,
  title: 'API Review for Design Kit',
  offerorId: 1,
  offereeId: 2,
  offerorEmail: 'alice@example.com',
  offereeEmail: 'bob@example.com',
  offeredItems: [
    {
      id: 1,
      title: 'ASP.NET Endpoint Audit',
      skillId: 11,
      skillName: 'C# APIs',
      providerId: 1,
      providerEmail: 'alice@example.com',
      note: '2 hours',
      points: 10,
      deadline: '2026-12-18T23:59:59Z',
      isCompleted: false,
    },
  ],
  requestedItems: [
    {
      id: 1,
      title: 'Landing Wireframes',
      skillId: 22,
      skillName: 'Figma',
      providerId: 2,
      providerEmail: 'bob@example.com',
      note: '3 screens',
      points: 10,
      deadline: '2026-12-22T23:59:59Z',
      isCompleted: false,
    },
  ],
  offerorDescription: 'Backend review',
  offereeDescription: 'UI deliverables',
  totalOfferedPoints: 15,
  totalRequestedPoints: 15,
  exchangeStatus: 0,
  counter: false,
  counterNumber: 0,
  parentExchangeId: 0,
  offerorAcceptance: true,
  offereeAcceptance: false,
  createdAt: '2026-12-07T10:00:00Z',
});

expectEqual(normalized.offerorUsername, 'alice', 'fallback offeror username');
expectEqual(normalized.offereeUsername, 'bob', 'fallback offeree username');
expectEqual(
  getExchangeViewerRole(normalized, { id: '1', email: 'alice@example.com' }),
  'offeror',
  'viewer role offeror by id'
);
expectEqual(
  getExchangeViewerRole(normalized, { id: '', email: 'BOB@example.com' }),
  'offeree',
  'viewer role offeree by email'
);

const offerorPerms = getAvailableExchangeActions(normalized, {
  id: '1',
  email: 'alice@example.com',
});
expectDeepEqual(
  offerorPerms,
  {
    role: 'offeror',
    canAccept: false,
    canReject: false,
    canCounter: false,
    canCancel: true,
    canComplete: false,
  },
  'offeror permissions on Offered'
);

const offereePerms = getAvailableExchangeActions(normalized, {
  id: '2',
  email: 'bob@example.com',
});
expectDeepEqual(
  offereePerms,
  {
    role: 'offeree',
    canAccept: true,
    canReject: true,
    canCounter: true,
    canCancel: false,
    canComplete: false,
  },
  'offeree permissions on Offered'
);

const acceptedPerms = getAvailableExchangeActions(
  { ...normalized, exchangeStatus: 2 },
  { id: '2', email: 'bob@example.com' }
);
expectEqual(acceptedPerms.canAccept, false, 'accepted cannot accept again');
expectEqual(acceptedPerms.canComplete, false, 'complete disabled per scope');

// 4. Counter-offer side swapping
const counterDraft = buildCounterDraftFromExchange(normalized);
expectEqual(counterDraft.offeredItems[0].skillId, 22, 'counter offered uses original requested skill');
expectEqual(counterDraft.requestedItems[0].skillId, 11, 'counter requested uses original offered skill');
expectEqual(counterDraft.offerorDescription, 'UI deliverables', 'counter swaps offeror description');
expectEqual(counterDraft.offereeDescription, 'Backend review', 'counter swaps offeree description');

// 5. Partner extraction from skills
const sampleSkills: SkillItem[] = [
  {
    id: 11,
    name: 'C# APIs',
    description: '',
    category: 'Programming',
    proficiencyLevel: 4,
    listingType: 0,
    userId: 1,
    username: 'Alice',
    user: 'alice@example.com',
    createdAt: '2026-12-01T00:00:00Z',
  },
  {
    id: 22,
    name: 'Figma',
    description: '',
    category: 'Design',
    proficiencyLevel: 4.5,
    listingType: 0,
    userId: 2,
    username: 'Bob',
    user: 'bob@example.com',
    createdAt: '2026-12-02T00:00:00Z',
  },
];

const partners = extractPartnersFromSkills(sampleSkills, {
  id: '1',
  email: 'alice@example.com',
});
expectEqual(partners.length, 1, 'excludes current user from partners');
expectEqual(partners[0].userId, 2, 'partner userId');
expectEqual(partners[0].username, 'Bob', 'partner username');

// 6. Form validation
expectEqual(
  validateExchangeForm({
    mode: 'create',
    title: 'API Swap',
    offerorId: 1,
    offereeId: 2,
    offeredItems: [
      { key: 'a', skillId: 11, title: 'Endpoint Audit', note: '', deadline: '2026-12-20' },
    ],
    requestedItems: [
      { key: 'b', skillId: 22, title: 'Figma Mockups', note: '', deadline: '2026-12-22' },
    ],
  }),
  null,
  'valid exchange form'
);

expectEqual(
  validateExchangeForm({
    mode: 'create',
    title: 'Self Swap',
    offerorId: 1,
    offereeId: 1,
    offeredItems: [
      { key: 'a', skillId: 11, title: 'Endpoint Audit', note: '', deadline: '2026-12-20' },
    ],
    requestedItems: [
      { key: 'b', skillId: 22, title: 'Figma Mockups', note: '', deadline: '2026-12-22' },
    ],
  }) !== null,
  true,
  'self swap rejected'
);

console.log('PASS: exchanges-utils status, permissions, counter-draft swap, partner discovery, and validation checks');
