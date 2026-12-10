import type { DocumentData } from 'firebase/firestore';
import { z } from 'zod';

import type { GroupMembership, OrganizerInvite } from '../../domain/organizers';

import { parseDoc, zTimestampMillis } from './shared';

/**
 * A device's membership as organizers and the owner read it (spec 2): the role, the generation it
 * joined in, and when. Docs from before generations or join times were stored read as generation 0
 * with no join time.
 */
export const membershipSchema = z.object({
  id: z.string().min(1),
  role: z.enum(['player', 'admin']),
  epoch: z.number().int().nonnegative().default(0),
  joinedAt: zTimestampMillis.nullable().default(null),
});

export function parseGroupMembership(id: string, data: DocumentData): GroupMembership | null {
  const parsed = parseDoc(membershipSchema, 'member', id, data);
  if (parsed === null) return null;
  return { uid: parsed.id, role: parsed.role, epoch: parsed.epoch, joinedAt: parsed.joinedAt };
}

/** A one-time organizer invite, keyed by its code. */
export const organizerInviteSchema = z.object({
  id: z.string().min(1),
  createdAt: zTimestampMillis,
  expiresAt: zTimestampMillis,
  createdBy: z.string(),
});

export function parseOrganizerInvite(id: string, data: DocumentData): OrganizerInvite | null {
  const parsed = parseDoc(organizerInviteSchema, 'organizerInvite', id, data);
  if (parsed === null) return null;
  return {
    code: parsed.id,
    createdAt: parsed.createdAt,
    expiresAt: parsed.expiresAt,
    createdBy: parsed.createdBy,
  };
}
