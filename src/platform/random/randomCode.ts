import { CODE_ALPHABET } from '../../lib/codeAlphabet';

/**
 * A code of `length` characters from the unambiguous alphabet, drawn from the platform's secure
 * random source (a group code, an organizer invite). 256 is a multiple of the alphabet's 32
 * letters, so taking each byte modulo 32 favours none of them.
 */
export function randomCode(length: number): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join('');
}
