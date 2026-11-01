/**
 * Cardinal Arthur Club — default static content and types.
 * Serves as fallback and type references; dynamic content is fetched from clubSettings.service.ts.
 */

import {
  DEFAULT_CLUB_SETTINGS,
  type ClubPrivilegeIcon,
  type ClubPrivilegeItem,
  type ClubAcquisitionCard,
} from '../services/clubSettings.service';

export const CLUB_TOTAL_CARDS = DEFAULT_CLUB_SETTINGS.totalCards;

export const CLUB_COPY = {
  name: DEFAULT_CLUB_SETTINGS.name,
  tagline: DEFAULT_CLUB_SETTINGS.tagline,
  intro: DEFAULT_CLUB_SETTINGS.intro,
  scarcity: DEFAULT_CLUB_SETTINGS.scarcity,
  mottoLead: 'Not for everyone.',
  mottoTail: 'Made for you.',
  closing: 'Only 50 cards. An unforgettable privilege.',
  signature: 'Some Presences Are Never Forgotten.',
} as const;

export type { ClubPrivilegeIcon };

export type ClubPrivilege = ClubPrivilegeItem;

export const CLUB_PRIVILEGES: ClubPrivilege[] = DEFAULT_CLUB_SETTINGS.privileges;

export type ClubJoinPath = ClubAcquisitionCard;

export const CLUB_JOIN_PATHS: ClubJoinPath[] = DEFAULT_CLUB_SETTINGS.acquisitionCards;
