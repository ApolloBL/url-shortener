import { randomBytes } from "node:crypto";

const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const DEFAULT_LENGTH = 7;


export function generateShortCode(length: number = DEFAULT_LENGTH): string {
  if (!Number.isInteger(length) || length <= 0) {
    throw new RangeError(`short code length must be a positive integer, got ${String(length)}`);
  }

  const mask = 63;
  const out: string[] = [];


  while (out.length < length) {
    const buf = randomBytes(length * 2);
    for (let i = 0; i < buf.length && out.length < length; i++) {
      const idx = buf[i]! & mask;
      if (idx < ALPHABET.length) {
        out.push(ALPHABET[idx]!);
      }
    }
  }

  return out.join("");
}

export const SHORT_CODE_PATTERN = /^[0-9A-Za-z]{4,16}$/;
