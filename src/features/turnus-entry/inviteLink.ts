/**
 * The link an organizer invite is shared as (spec 2): the entry screen with the group and the code,
 * which opens that group's join dialog with the code filled in. It lives with the entry screen,
 * which reads it on every start, so the organizer dialogs stay in their lazy chunks.
 */
export function inviteLink(origin: string, slug: string, code: string): string {
  const url = new URL('/enter', origin);
  url.searchParams.set('group', slug);
  url.searchParams.set('invite', code);
  return url.toString();
}

/** The group and code an invite link carries, or `null` for any other address. */
export function readInviteLink(search: string): { slug: string; code: string } | null {
  const params = new URLSearchParams(search);
  const slug = params.get('group')?.trim() ?? '';
  const code = params.get('invite')?.trim() ?? '';
  return slug !== '' && code !== '' ? { slug, code } : null;
}
