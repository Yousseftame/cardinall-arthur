import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';

export type ClubPrivilegeIcon =
  | 'crown'
  | 'shipping'
  | 'early'
  | 'limited'
  | 'samples'
  | 'personal'
  | 'star'
  | 'sparkles'
  | 'shield';

export interface ClubPrivilegeDetail {
  label: string;
  text: string;
}

export interface ClubPrivilegeItem {
  id: string;
  number: string;
  title: string;
  icon: ClubPrivilegeIcon | string;
  description: string;
  details: ClubPrivilegeDetail[];
  enabled: boolean;
}

export interface ClubAcquisitionCard {
  id: string;
  badge: string;
  tierLabel: string;
  title: string;
  price: string;
  priceNote: string;
  perks: string[];
  buttonText: string;
  actionType: 'modal' | 'link';
  actionLink: string;
  enabled: boolean;
}

export interface ClubSpecItem {
  label: string;
  value: string;
}

export interface ClubSettingsRecord {
  // Limited cards configuration (e.g. 50 cards)
  totalCards: number;
  remainingCards: number;
  badgeText: string;

  // Hero / Section Copy
  name: string;
  tagline: string;
  intro: string;
  scarcity: string;
  ctaButtonText: string;

  // Specs bar on ClubPage
  specs: ClubSpecItem[];

  // Privileges section
  privilegesBadge: string;
  privilegesTitle: string;
  privileges: ClubPrivilegeItem[];

  // Acquisition section
  acquisitionBadge: string;
  acquisitionTitle: string;
  acquisitionDescription: string;
  acquisitionCards: ClubAcquisitionCard[];

  updatedAt: string;
}

const SETTINGS_COLLECTION = 'settings';
const CLUB_SETTINGS_DOC = 'clubSettings';
const CLUB_SETTINGS_STORAGE_KEY = 'cardinall_club_settings';

export const DEFAULT_CLUB_SETTINGS: ClubSettingsRecord = {
  totalCards: 50,
  remainingCards: 50,
  badgeText: 'Limited to {count} membership cards',
  name: 'Cardinal Arthur Club',
  tagline: 'A Privilege Beyond Fragrance.',
  intro:
    'Limited to {count} membership cards only, Cardinal Arthur Club offers a more exclusive way to experience our world.',
  scarcity:
    'Once all {count} cards are issued, no additional cards will be made available.',
  ctaButtonText: 'Explore The Club',
  specs: [
    { label: 'Total Allocation', value: '{count} Cards Only' },
    { label: 'Availability', value: 'Once Issued, Closed' },
    { label: 'Privileges', value: 'Six Exclusive Benefits' },
    { label: 'Access', value: 'Members Only' },
  ],
  privilegesBadge: 'Membership Privileges',
  privilegesTitle: 'What Membership Unlocks',
  privileges: [
    {
      id: 'priv-01',
      number: '01',
      title: 'EXCLUSIVE MEMBERSHIP',
      icon: 'crown',
      description:
        'Receive your card free with your third order, or request it in advance for 1,000 EGP.',
      details: [],
      enabled: true,
    },
    {
      id: 'priv-02',
      number: '02',
      title: 'COMPLIMENTARY SHIPPING',
      icon: 'shipping',
      description: '',
      details: [
        {
          label: 'Advance membership',
          text: 'Free shipping on your first five orders after activation.',
        },
        {
          label: 'Membership with your third order',
          text: 'Free shipping on your next order only.',
        },
      ],
      enabled: true,
    },
    {
      id: 'priv-03',
      number: '03',
      title: 'EARLY ACCESS',
      icon: 'early',
      description: 'Discover new fragrance releases before the public.',
      details: [],
      enabled: true,
    },
    {
      id: 'priv-04',
      number: '04',
      title: 'LIMITED EDITIONS',
      icon: 'limited',
      description: 'Access selected exclusive fragrances.',
      details: [],
      enabled: true,
    },
    {
      id: 'priv-05',
      number: '05',
      title: 'COMPLIMENTARY SAMPLES',
      icon: 'samples',
      description:
        'Choose two free fragrance samples with your fourth order, after completing your first three purchases.',
      details: [],
      enabled: true,
    },
    {
      id: 'priv-06',
      number: '06',
      title: 'PERSONALIZED FRAGRANCE',
      icon: 'personal',
      description:
        'Explore the possibility of a fragrance tailored to your preferences, subject to availability.',
      details: [],
      enabled: true,
    },
  ],
  acquisitionBadge: 'Acquisition',
  acquisitionTitle: 'How To Secure Your Card',
  acquisitionDescription:
    'Receive your card free with your third order, or request it in advance for 1,000 EGP.',
  acquisitionCards: [
    {
      id: 'earned',
      badge: 'Earned',
      tierLabel: 'Tier 01-B',
      title: 'With Your Third Order',
      price: 'Complimentary',
      priceNote: 'Issued free with your third order',
      perks: [
        'Your card is issued free with your third order.',
        'Free shipping on your next order.',
        'Access to every membership privilege.',
      ],
      buttonText: 'Explore Fragrances',
      actionType: 'link',
      actionLink: '/marketplace',
      enabled: true,
    },
    {
      id: 'advance',
      badge: 'Advance',
      tierLabel: 'Tier 01-A',
      title: 'Request In Advance',
      price: '1,000 EGP',
      priceNote: 'One-time membership request',
      perks: [
        'Request your card before your third order.',
        'Free shipping on your first five orders after activation.',
        'Access to every membership privilege.',
      ],
      buttonText: 'Request Advance Card',
      actionType: 'modal',
      actionLink: '',
      enabled: true,
    },
  ],
  updatedAt: new Date(0).toISOString(),
};

/**
 * Formats club text templates:
 * 1. Replaces {count}, {remaining}, and {total}.
 * 2. Automatically updates any numbers in standard club phrases (e.g. "Limited to 50 membership cards" -> "Limited to 46 membership cards", "all 50 cards" -> "all 46 cards", "Only 50 cards" -> "Only 46 cards", "50 Cards Only" -> "46 Cards Only")
 *    so changing the card number in the admin stepper instantly updates every sentence on the site.
 */
export function formatClubTemplate(
  template: string,
  remaining: number,
  total: number
): string {
  if (!template) return '';
  const count = remaining !== undefined ? remaining : total;

  let formatted = template
    .replace(/\{remaining\}/gi, String(remaining))
    .replace(/\{total\}/gi, String(total))
    .replace(/\{count\}/gi, String(count));

  // "Limited to 50 membership cards" -> "Limited to X membership cards"
  formatted = formatted.replace(
    /\b(Limited to\s+)\d+(\s+membership cards)/gi,
    `$1${count}$2`
  );

  // "Limited to 50 cards" -> "Limited to X cards"
  formatted = formatted.replace(
    /\b(Limited to\s+)\d+(\s+cards\b)/gi,
    `$1${count}$2`
  );

  // "all 50 cards" -> "all X cards"
  formatted = formatted.replace(
    /\b(all\s+)\d+(\s+cards\b)/gi,
    `$1${count}$2`
  );

  // "Only 50 cards" -> "Only X cards"
  formatted = formatted.replace(
    /\b(Only\s+)\d+(\s+cards\b)/gi,
    `$1${count}$2`
  );

  // "50 Cards Only" or "50 cards only" -> "X Cards Only"
  formatted = formatted.replace(
    /\b\d+(\s+Cards Only\b)/gi,
    `${count}$1`
  );

  // "\d+ membership cards only" -> "X membership cards only"
  formatted = formatted.replace(
    /\b\d+(\s+membership cards only\b)/gi,
    `${count}$1`
  );

  return formatted;
}

function normalizePrivileges(raw: unknown): ClubPrivilegeItem[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_CLUB_SETTINGS.privileges.map((p) => ({
      ...p,
      details: p.details.map((d) => ({ ...d })),
    }));
  }

  return raw.map((item, idx) => {
    const obj = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
    const id = String(obj.id ?? `priv-${idx + 1}`);
    const number = String(obj.number ?? String(idx + 1).padStart(2, '0'));
    const title = String(obj.title ?? '').trim() || `Privilege ${number}`;
    const icon = typeof obj.icon === 'string' ? obj.icon : 'crown';
    const description = typeof obj.description === 'string' ? obj.description : '';
    const enabled = obj.enabled !== false;

    let details: ClubPrivilegeDetail[] = [];
    if (Array.isArray(obj.details)) {
      details = obj.details.map((d: unknown) => {
        const dObj = d && typeof d === 'object' ? (d as Record<string, unknown>) : {};
        return {
          label: String(dObj.label ?? '').trim(),
          text: String(dObj.text ?? '').trim(),
        };
      });
    }

    return {
      id,
      number,
      title,
      icon,
      description,
      details,
      enabled,
    };
  });
}

function normalizeAcquisitionCards(raw: unknown): ClubAcquisitionCard[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_CLUB_SETTINGS.acquisitionCards.map((c) => ({
      ...c,
      perks: [...c.perks],
    }));
  }

  return raw.map((item, idx) => {
    const obj = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
    const id = String(obj.id ?? (idx === 0 ? 'earned' : 'advance'));
    const badge = String(obj.badge ?? (idx === 0 ? 'Earned' : 'Advance'));
    const tierLabel = String(obj.tierLabel ?? (idx === 0 ? 'Tier 01-B' : 'Tier 01-A'));
    const title = String(obj.title ?? '');
    const price = String(obj.price ?? '');
    const priceNote = String(obj.priceNote ?? '');
    const buttonText = String(
      obj.buttonText ?? (id === 'advance' ? 'Request Advance Card' : 'Explore Fragrances')
    );
    const actionType: 'modal' | 'link' = obj.actionType === 'modal' ? 'modal' : 'link';
    const actionLink = typeof obj.actionLink === 'string' ? obj.actionLink : '/marketplace';
    const enabled = obj.enabled !== false;

    const perks = Array.isArray(obj.perks)
      ? obj.perks.map((p) => String(p ?? '').trim()).filter(Boolean)
      : [];

    return {
      id,
      badge,
      tierLabel,
      title,
      price,
      priceNote,
      perks,
      buttonText,
      actionType,
      actionLink,
      enabled,
    };
  });
}

function normalizeSpecs(raw: unknown): ClubSpecItem[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_CLUB_SETTINGS.specs.map((s) => ({ ...s }));
  }
  return raw.map((item) => {
    const obj = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
    return {
      label: String(obj.label ?? '').trim(),
      value: String(obj.value ?? '').trim(),
    };
  });
}

export function normalizeClubSettings(raw: unknown): ClubSettingsRecord {
  const base = DEFAULT_CLUB_SETTINGS;
  if (!raw || typeof raw !== 'object') {
    return {
      ...base,
      specs: base.specs.map((s) => ({ ...s })),
      privileges: base.privileges.map((p) => ({ ...p, details: p.details.map((d) => ({ ...d })) })),
      acquisitionCards: base.acquisitionCards.map((c) => ({ ...c, perks: [...c.perks] })),
    };
  }

  const obj = raw as Record<string, unknown>;

  const totalCards =
    typeof obj.totalCards === 'number' && !isNaN(obj.totalCards)
      ? Math.max(1, Math.round(obj.totalCards))
      : base.totalCards;

  const remainingCards =
    typeof obj.remainingCards === 'number' && !isNaN(obj.remainingCards)
      ? Math.max(0, Math.round(obj.remainingCards))
      : totalCards;

  const badgeText =
    typeof obj.badgeText === 'string' && obj.badgeText.trim()
      ? obj.badgeText.trim()
      : base.badgeText;

  const name =
    typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : base.name;
  const tagline =
    typeof obj.tagline === 'string' && obj.tagline.trim()
      ? obj.tagline.trim()
      : base.tagline;
  const intro =
    typeof obj.intro === 'string' && obj.intro.trim() ? obj.intro.trim() : base.intro;
  const scarcity =
    typeof obj.scarcity === 'string' && obj.scarcity.trim()
      ? obj.scarcity.trim()
      : base.scarcity;
  const ctaButtonText =
    typeof obj.ctaButtonText === 'string' && obj.ctaButtonText.trim()
      ? obj.ctaButtonText.trim()
      : base.ctaButtonText;

  const privilegesBadge =
    typeof obj.privilegesBadge === 'string' && obj.privilegesBadge.trim()
      ? obj.privilegesBadge.trim()
      : base.privilegesBadge;
  const privilegesTitle =
    typeof obj.privilegesTitle === 'string' && obj.privilegesTitle.trim()
      ? obj.privilegesTitle.trim()
      : base.privilegesTitle;

  const acquisitionBadge =
    typeof obj.acquisitionBadge === 'string' && obj.acquisitionBadge.trim()
      ? obj.acquisitionBadge.trim()
      : base.acquisitionBadge;
  const acquisitionTitle =
    typeof obj.acquisitionTitle === 'string' && obj.acquisitionTitle.trim()
      ? obj.acquisitionTitle.trim()
      : base.acquisitionTitle;
  const acquisitionDescription =
    typeof obj.acquisitionDescription === 'string' && obj.acquisitionDescription.trim()
      ? obj.acquisitionDescription.trim()
      : base.acquisitionDescription;

  return {
    totalCards,
    remainingCards,
    badgeText,
    name,
    tagline,
    intro,
    scarcity,
    ctaButtonText,
    specs: normalizeSpecs(obj.specs),
    privilegesBadge,
    privilegesTitle,
    privileges: normalizePrivileges(obj.privileges),
    acquisitionBadge,
    acquisitionTitle,
    acquisitionDescription,
    acquisitionCards: normalizeAcquisitionCards(obj.acquisitionCards),
    updatedAt:
      typeof obj.updatedAt === 'string' && obj.updatedAt
        ? obj.updatedAt
        : new Date().toISOString(),
  };
}

/**
 * Deeply removes all undefined values from an object or array so Firestore setDoc does not fail.
 */
function cleanFirestoreData<T>(val: T): T {
  if (val === null || val === undefined) {
    return null as unknown as T;
  }
  if (Array.isArray(val)) {
    return val.map((item) => cleanFirestoreData(item)) as unknown as T;
  }
  if (typeof val === 'object') {
    const cleaned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val)) {
      if (v !== undefined) {
        cleaned[k] = cleanFirestoreData(v);
      }
    }
    return cleaned as unknown as T;
  }
  return val;
}

export function getLocalClubSettings(): ClubSettingsRecord | null {
  try {
    const raw = localStorage.getItem(CLUB_SETTINGS_STORAGE_KEY);
    if (!raw) return null;
    return normalizeClubSettings(JSON.parse(raw));
  } catch (e) {
    console.warn('Could not read local Club settings store:', e);
    return null;
  }
}

function saveLocalClubSettings(record: ClubSettingsRecord) {
  try {
    localStorage.setItem(CLUB_SETTINGS_STORAGE_KEY, JSON.stringify(record));
    window.dispatchEvent(new Event('cardinall_club_settings_updated'));
  } catch (e) {
    console.warn('Could not save local Club settings store:', e);
  }
}

/**
 * Fetches Club settings.
 * Prefers Firestore `settings/clubSettings`, falls back to localStorage, then defaults.
 */
export async function getClubSettings(): Promise<ClubSettingsRecord> {
  const local = getLocalClubSettings();

  try {
    const docRef = doc(db, SETTINGS_COLLECTION, CLUB_SETTINGS_DOC);
    const snap = await getDoc(docRef);

    if (snap.exists()) {
      const remote = normalizeClubSettings(snap.data());
      saveLocalClubSettings(remote);
      return remote;
    }

    if (local) return local;
    return normalizeClubSettings(DEFAULT_CLUB_SETTINGS);
  } catch (error) {
    console.warn('Using local/default Club settings due to fetch error:', error);
    return local ?? normalizeClubSettings(DEFAULT_CLUB_SETTINGS);
  }
}

/**
 * Saves Club settings to Firestore + local cache.
 */
export async function updateClubSettings(
  input: Partial<ClubSettingsRecord>
): Promise<ClubSettingsRecord> {
  const current = await getClubSettings();
  const merged: ClubSettingsRecord = normalizeClubSettings({
    ...current,
    ...input,
    updatedAt: new Date().toISOString(),
  });

  saveLocalClubSettings(merged);

  try {
    const docRef = doc(db, SETTINGS_COLLECTION, CLUB_SETTINGS_DOC);
    const firestoreData = cleanFirestoreData({
      ...merged,
      _serverTimestamp: serverTimestamp(),
    });

    await setDoc(docRef, firestoreData, { merge: true });
  } catch (error) {
    console.error('Failed to update Club settings in Firestore:', error);
    throw error;
  }

  return merged;
}

/**
 * Safely decrements the remaining cards counter by 1 (minimum 0).
 * Can be called when someone purchases or receives a card.
 */
export async function decrementClubRemainingCards(): Promise<ClubSettingsRecord> {
  const current = await getClubSettings();
  const nextRemaining = Math.max(0, (current.remainingCards ?? current.totalCards) - 1);
  return updateClubSettings({
    remainingCards: nextRemaining,
  });
}
