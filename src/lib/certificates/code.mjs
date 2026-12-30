import { randomInt } from "node:crypto";

// No 0/O or 1/I, so a code can be read off a printed certificate.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const CODE_RE = /^CSS-\d{4}-[A-HJ-NP-Z2-9]{8}$/;

export function generateCode(year) {
    let suffix = "";
    for (let i = 0; i < 8; i++) suffix += ALPHABET[randomInt(ALPHABET.length)];
    return `CSS-${year}-${suffix}`;
}
