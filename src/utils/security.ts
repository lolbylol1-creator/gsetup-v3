import { sha256Hex } from "./sha256";

const HASH_PREFIX = "gsetup-auth-v1:";

/** Хеш пароля/контрольного кода. В localStorage и бандле хранятся только хеши. */
export function hashSecret(value: string): string {
  return sha256Hex(HASH_PREFIX + value);
}

const PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
const DIGITS = "0123456789";

function randomChars(length: number, alphabet: string): string {
  const values = new Uint32Array(length);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(values);
    return Array.from(values, (value) => alphabet[value % alphabet.length]).join("");
  }
  return Array.from({ length }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
}

export function generatePassword(length = 14): string {
  return randomChars(length, PASSWORD_ALPHABET);
}

export function generateRecoveryCode(): string {
  return `GSETUP-${randomChars(4, DIGITS)}-${randomChars(4, DIGITS)}`;
}
