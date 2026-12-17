import { describe, expect, it } from 'vitest';

import { inviteLink, readInviteLink } from './inviteLink';

describe('invite links', () => {
  it('point at the entry screen with the group and the code', () => {
    expect(inviteLink('https://kwest.example', 'letni-tabor', 'K7M2P9QX')).toBe(
      'https://kwest.example/enter?group=letni-tabor&invite=K7M2P9QX',
    );
  });

  it('read back what they carry', () => {
    const link = new URL(inviteLink('http://localhost:5173', 'letni-tabor', 'K7M2P9QX'));
    expect(readInviteLink(link.search)).toEqual({ slug: 'letni-tabor', code: 'K7M2P9QX' });
  });

  it('need both the group and the code', () => {
    expect(readInviteLink('')).toBeNull();
    expect(readInviteLink('?group=letni-tabor')).toBeNull();
    expect(readInviteLink('?invite=K7M2P9QX')).toBeNull();
    expect(readInviteLink('?group=%20&invite=K7M2P9QX')).toBeNull();
  });
});
