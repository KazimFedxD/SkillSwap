import { normalizeListingType } from './skills-utils.ts';
import type {
  AuthUser,
  ExchangeDraftItem,
  ExchangeItemRequestPayload,
  ExchangeLineItem,
  ExchangePartnerOption,
  ExchangeRecord,
  ExchangeStatus,
  ExchangeStatusCode,
  ExchangeStatusLabel,
  SkillItem,
} from './types.ts';

export interface ExchangeStatusMeta {
  code: ExchangeStatusCode;
  label: ExchangeStatusLabel;
  stampClass: 'stamp-ochre' | 'stamp-ink' | 'stamp-forest' | 'stamp-terracotta';
  active: boolean;
}

const STATUS_META_MAP: Record<ExchangeStatusCode, ExchangeStatusMeta> = {
  0: { code: 0, label: 'Offered', stampClass: 'stamp-ochre', active: true },
  1: { code: 1, label: 'Countered', stampClass: 'stamp-ink', active: false },
  2: { code: 2, label: 'Accepted', stampClass: 'stamp-forest', active: true },
  3: { code: 3, label: 'Rejected', stampClass: 'stamp-terracotta', active: false },
  4: { code: 4, label: 'Completed', stampClass: 'stamp-forest', active: false },
  5: { code: 5, label: 'Canceled', stampClass: 'stamp-ink', active: false },
};

export function normalizeExchangeStatus(value: unknown): ExchangeStatusCode {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 5) {
    return value as ExchangeStatusCode;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim().toLowerCase();
    if (/^[0-5]$/.test(trimmed)) {
      return Number(trimmed) as ExchangeStatusCode;
    }
    switch (trimmed) {
      case 'offered':
        return 0;
      case 'countered':
        return 1;
      case 'accepted':
        return 2;
      case 'rejected':
        return 3;
      case 'completed':
        return 4;
      case 'canceled':
      case 'cancelled':
        return 5;
    }
  }

  return 0;
}

export function exchangeStatusMeta(value: ExchangeStatus): ExchangeStatusMeta {
  return STATUS_META_MAP[normalizeExchangeStatus(value)];
}

function usernameFromEmail(email: string, fallback = 'Member'): string {
  const local = email.trim().split('@')[0];
  return local || fallback;
}

export function isMeaningfulDateIso(iso?: string | null): boolean {
  if (!iso || typeof iso !== 'string') return false;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return false;
  // Guard against C# default DateTime.MinValue ("0001-01-01T00:00:00")
  return parsed.getUTCFullYear() > 1900;
}

export function defaultDeadlineInput(daysAhead = 7, baseDate = new Date()): string {
  const d = new Date(baseDate.getTime());
  d.setUTCDate(d.getUTCDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

export function toDateInputValue(iso?: string | null, fallbackDaysAhead = 7): string {
  if (!isMeaningfulDateIso(iso)) {
    return defaultDeadlineInput(fallbackDaysAhead);
  }
  return new Date(iso as string).toISOString().slice(0, 10);
}

export function dateInputToIsoUtc(dateInput: string): string {
  const trimmed = dateInput.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed}T23:59:59Z`;
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString();
  }
  return `${defaultDeadlineInput(7)}T23:59:59Z`;
}

export function normalizeExchangeLineItem(raw: unknown, index = 0): ExchangeLineItem {
  const rec = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const skillName = typeof rec.skillName === 'string' ? rec.skillName : '';
  const rawTitle = typeof rec.title === 'string' ? rec.title.trim() : '';

  return {
    id: typeof rec.id === 'number' ? rec.id : index + 1,
    title: rawTitle || skillName || `Deliverable #${index + 1}`,
    skillId: typeof rec.skillId === 'number' ? rec.skillId : 0,
    skillName: skillName || rawTitle || 'Skill Item',
    providerId: typeof rec.providerId === 'number' ? rec.providerId : 0,
    providerEmail: typeof rec.providerEmail === 'string' ? rec.providerEmail : '',
    note: typeof rec.note === 'string' ? rec.note : '',
    points: typeof rec.points === 'number' ? rec.points : 0,
    deadline: typeof rec.deadline === 'string' ? rec.deadline : '',
    isCompleted: Boolean(rec.isCompleted),
  };
}

export function normalizeExchange(raw: unknown): ExchangeRecord {
  const rec = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const id = typeof rec.id === 'number' ? rec.id : 0;
  const offerorEmail = typeof rec.offerorEmail === 'string' ? rec.offerorEmail : '';
  const offereeEmail = typeof rec.offereeEmail === 'string' ? rec.offereeEmail : '';
  const offerorUsername =
    typeof rec.offerorUsername === 'string' && rec.offerorUsername.trim()
      ? rec.offerorUsername.trim()
      : usernameFromEmail(offerorEmail, 'Offeror');
  const offereeUsername =
    typeof rec.offereeUsername === 'string' && rec.offereeUsername.trim()
      ? rec.offereeUsername.trim()
      : usernameFromEmail(offereeEmail, 'Offeree');

  const offeredRaw = Array.isArray(rec.offeredItems) ? rec.offeredItems : [];
  const requestedRaw = Array.isArray(rec.requestedItems) ? rec.requestedItems : [];

  const offeredItems = offeredRaw.map((item, idx) => normalizeExchangeLineItem(item, idx));
  const requestedItems = requestedRaw.map((item, idx) => normalizeExchangeLineItem(item, idx));

  const rawTitle = typeof rec.title === 'string' ? rec.title.trim() : '';
  const fallbackTitle =
    offeredItems[0] && requestedItems[0]
      ? `${offeredItems[0].skillName} ↔ ${requestedItems[0].skillName}`
      : `Exchange #${id || 'New'}`;

  const offerorDescription =
    typeof rec.offerorDescription === 'string'
      ? rec.offerorDescription
      : typeof rec.oferrorDescription === 'string'
        ? rec.oferrorDescription
        : '';

  return {
    id,
    title: rawTitle || fallbackTitle,
    offerorId: typeof rec.offerorId === 'number' ? rec.offerorId : 0,
    offereeId: typeof rec.offereeId === 'number' ? rec.offereeId : 0,
    offerorEmail,
    offereeEmail,
    offerorUsername,
    offereeUsername,
    offeredItems,
    requestedItems,
    offerorDescription,
    offereeDescription:
      typeof rec.offereeDescription === 'string' ? rec.offereeDescription : '',
    totalOfferedPoints:
      typeof rec.totalOfferedPoints === 'number' ? rec.totalOfferedPoints : 0,
    totalRequestedPoints:
      typeof rec.totalRequestedPoints === 'number' ? rec.totalRequestedPoints : 0,
    exchangeStatus: normalizeExchangeStatus(rec.exchangeStatus),
    counter: Boolean(rec.counter),
    counterNumber: typeof rec.counterNumber === 'number' ? rec.counterNumber : 0,
    parentExchangeId:
      typeof rec.parentExchangeId === 'number' ? rec.parentExchangeId : 0,
    offerorAcceptance: Boolean(rec.offerorAcceptance),
    offereeAcceptance: Boolean(rec.offereeAcceptance),
    createdAt: typeof rec.createdAt === 'string' ? rec.createdAt : '',
    updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : null,
  };
}

export type ExchangeViewerRole = 'offeror' | 'offeree' | 'viewer';

export function getExchangeViewerRole(
  exchange: Pick<
    ExchangeRecord,
    'offerorId' | 'offereeId' | 'offerorEmail' | 'offereeEmail'
  >,
  user?: Pick<AuthUser, 'id' | 'email'> | null
): ExchangeViewerRole {
  if (!user) return 'viewer';

  const numericUserId = Number(user.id);
  if (Number.isInteger(numericUserId) && numericUserId > 0) {
    if (exchange.offerorId > 0 && exchange.offerorId === numericUserId) {
      return 'offeror';
    }
    if (exchange.offereeId > 0 && exchange.offereeId === numericUserId) {
      return 'offeree';
    }
  }

  const normalizedEmail = user.email?.trim().toLowerCase();
  if (normalizedEmail) {
    if (exchange.offerorEmail.trim().toLowerCase() === normalizedEmail) {
      return 'offeror';
    }
    if (exchange.offereeEmail.trim().toLowerCase() === normalizedEmail) {
      return 'offeree';
    }
  }

  return 'viewer';
}

export interface ExchangeActionPermissions {
  role: ExchangeViewerRole;
  canAccept: boolean;
  canReject: boolean;
  canCounter: boolean;
  canCancel: boolean;
  canComplete: boolean;
}

// Mirrors backend/Services/ExchangeService.cs permission & status transition rules.
// CompleteExchange is intentionally disabled until implemented in backend.
export function getAvailableExchangeActions(
  exchange: Pick<
    ExchangeRecord,
    'exchangeStatus' | 'offerorId' | 'offereeId' | 'offerorEmail' | 'offereeEmail'
  >,
  user?: Pick<AuthUser, 'id' | 'email'> | null
): ExchangeActionPermissions {
  const role = getExchangeViewerRole(exchange, user);
  const status = normalizeExchangeStatus(exchange.exchangeStatus);

  if (status === 0 && role === 'offeree') {
    return {
      role,
      canAccept: true,
      canReject: true,
      canCounter: true,
      canCancel: false,
      canComplete: false,
    };
  }

  if (status === 0 && role === 'offeror') {
    return {
      role,
      canAccept: false,
      canReject: false,
      canCounter: false,
      canCancel: true,
      canComplete: false,
    };
  }

  return {
    role,
    canAccept: false,
    canReject: false,
    canCounter: false,
    canCancel: false,
    canComplete: false,
  };
}

function resolveSkillIdForLineItem(
  item: ExchangeLineItem,
  candidateSkills: SkillItem[]
): number {
  if (item.skillId > 0) return item.skillId;
  const byName = candidateSkills.find(
    (s) => s.name.trim().toLowerCase() === item.skillName.trim().toLowerCase()
  );
  return byName?.id ?? candidateSkills[0]?.id ?? 0;
}

// CounterExchange swaps Offeror <-> Offeree on the backend:
// What the original offeree gives ("offeredItems" in counter) comes from original.requestedItems,
// and what they ask in return ("requestedItems" in counter) comes from original.offeredItems.
export function buildCounterDraftFromExchange(
  exchange: ExchangeRecord,
  mySkills: SkillItem[] = [],
  partnerSkills: SkillItem[] = []
): {
  title: string;
  offeredItems: ExchangeDraftItem[];
  requestedItems: ExchangeDraftItem[];
  offerorDescription: string;
  offereeDescription: string;
} {
  const mappedOffered: ExchangeDraftItem[] = exchange.requestedItems.map((item, idx) => ({
    key: `counter-off-${idx}-${item.id}`,
    skillId: resolveSkillIdForLineItem(item, mySkills),
    title: item.title || item.skillName,
    note: item.note || '',
    deadline: toDateInputValue(item.deadline, 7),
  }));

  const mappedRequested: ExchangeDraftItem[] = exchange.offeredItems.map((item, idx) => ({
    key: `counter-req-${idx}-${item.id}`,
    skillId: resolveSkillIdForLineItem(item, partnerSkills),
    title: item.title || item.skillName,
    note: item.note || '',
    deadline: toDateInputValue(item.deadline, 7),
  }));

  return {
    title: exchange.title,
    offeredItems:
      mappedOffered.length > 0
        ? mappedOffered
        : [
            {
              key: 'counter-off-0',
              skillId: mySkills[0]?.id ?? 0,
              title: mySkills[0]?.name ?? '',
              note: '',
              deadline: defaultDeadlineInput(7),
            },
          ],
    requestedItems:
      mappedRequested.length > 0
        ? mappedRequested
        : [
            {
              key: 'counter-req-0',
              skillId: partnerSkills[0]?.id ?? 0,
              title: partnerSkills[0]?.name ?? '',
              note: '',
              deadline: defaultDeadlineInput(7),
            },
          ],
    offerorDescription: exchange.offereeDescription || '',
    offereeDescription: exchange.offerorDescription || '',
  };
}

export function extractPartnersFromSkills(
  skills: SkillItem[],
  currentUser?: Pick<AuthUser, 'id' | 'email'> | null
): ExchangePartnerOption[] {
  const myId = Number(currentUser?.id);
  const myEmail = currentUser?.email?.trim().toLowerCase() ?? '';
  const map = new Map<string, ExchangePartnerOption>();

  for (const skill of skills) {
    const ownerEmail = (skill.user ?? '').trim();
    const ownerEmailLower = ownerEmail.toLowerCase();
    const ownerId = typeof skill.userId === 'number' ? skill.userId : 0;

    if (Number.isInteger(myId) && myId > 0 && ownerId > 0 && ownerId === myId) {
      continue;
    }
    if (myEmail && ownerEmailLower && ownerEmailLower === myEmail) {
      continue;
    }
    if (ownerId <= 0 && !ownerEmailLower) {
      continue;
    }

    const key = ownerId > 0 ? `id:${ownerId}` : `email:${ownerEmailLower}`;
    let entry = map.get(key);
    if (!entry) {
      entry = {
        userId: ownerId,
        email: ownerEmail,
        username:
          skill.username?.trim() || usernameFromEmail(ownerEmail, `Member #${ownerId}`),
        offeredSkills: [],
        wantedSkills: [],
        allSkills: [],
      };
      map.set(key, entry);
    }

    if (!entry.allSkills.some((s) => s.id === skill.id)) {
      entry.allSkills.push(skill);
      if (normalizeListingType(skill.listingType) === 0) {
        entry.offeredSkills.push(skill);
      } else {
        entry.wantedSkills.push(skill);
      }
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    a.username.localeCompare(b.username, undefined, { sensitivity: 'base' })
  );
}

export function toExchangeItemRequestPayloads(
  items: ExchangeDraftItem[]
): ExchangeItemRequestPayload[] {
  return items.map((item) => ({
    title: item.title.trim(),
    skillId: Number(item.skillId),
    note: item.note.trim(),
    deadline: dateInputToIsoUtc(item.deadline),
  }));
}

export function validateExchangeForm(input: {
  mode: 'create' | 'counter';
  title: string;
  offerorId: number;
  offereeId: number;
  offeredItems: ExchangeDraftItem[];
  requestedItems: ExchangeDraftItem[];
}): string | null {
  if (!input.title.trim()) {
    return 'Please enter a title for this exchange.';
  }

  if (input.mode === 'create') {
    if (!Number.isInteger(input.offerorId) || input.offerorId <= 0) {
      return 'Your session is missing a valid numeric user ID. Please sign out and sign back in.';
    }
    if (!Number.isInteger(input.offereeId) || input.offereeId <= 0) {
      return 'Please select a swap partner with a valid member ID.';
    }
    if (input.offerorId === input.offereeId) {
      return 'You cannot propose an exchange with yourself.';
    }
  }

  if (input.offeredItems.length === 0) {
    return 'Add at least one skill deliverable that you are offering.';
  }
  if (input.requestedItems.length === 0) {
    return 'Add at least one skill deliverable that you are requesting.';
  }

  for (let i = 0; i < input.offeredItems.length; i++) {
    const item = input.offeredItems[i];
    if (!Number.isInteger(Number(item.skillId)) || Number(item.skillId) <= 0) {
      return `Select a skill for Offered Item #${i + 1}.`;
    }
    if (!item.title.trim()) {
      return `Enter a deliverable title for Offered Item #${i + 1}.`;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.deadline.trim())) {
      return `Choose a valid deadline date for Offered Item #${i + 1}.`;
    }
  }

  for (let i = 0; i < input.requestedItems.length; i++) {
    const item = input.requestedItems[i];
    if (!Number.isInteger(Number(item.skillId)) || Number(item.skillId) <= 0) {
      return `Select a skill for Requested Item #${i + 1}.`;
    }
    if (!item.title.trim()) {
      return `Enter a deliverable title for Requested Item #${i + 1}.`;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.deadline.trim())) {
      return `Choose a valid deadline date for Requested Item #${i + 1}.`;
    }
  }

  return null;
}
