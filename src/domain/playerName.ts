import type { Player } from './types';

// Base sensitivity: "adam", "Adam" and "Ádam" are one name, so two characters can't be told apart
// only by case or an accent.
const sameName = new Intl.Collator('cs', { sensitivity: 'base' });

/**
 * Whether another character in the group, approved or still waiting, already has this name
 * (spec 9.1). Surrounding spaces don't count. `exceptId` leaves out the character being renamed,
 * so keeping its own name, or changing only its case, is fine.
 */
export function isNameTaken(
  name: string,
  players: readonly Pick<Player, 'id' | 'name'>[],
  exceptId?: string,
): boolean {
  const wanted = name.trim();
  return players.some(
    (player) => player.id !== exceptId && sameName.compare(player.name.trim(), wanted) === 0,
  );
}
