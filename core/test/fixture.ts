import { Blade } from '../src/index';

/** Deterministic pseudo-random byte generator (LCG). */
export function randomBytes(length: number, seed = 123456789): Uint8Array {
  const out = new Uint8Array(length);
  let s = seed >>> 0;
  for (let i = 0; i < length; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    out[i] = (s >>> 24) & 0xff;
  }
  return out;
}

function writeU32At(buf: Uint8Array, off: number, v: number) {
  buf[off] = v & 0xff;
  buf[off + 1] = (v >>> 8) & 0xff;
  buf[off + 2] = (v >>> 16) & 0xff;
  buf[off + 3] = (v >>> 24) & 0xff;
}

/**
 * Build a synthetic save buffer. Fills with pseudo-random bytes, then fixes up
 * regions where the original C# model cannot round-trip arbitrary garbage:
 * padded strings whose length byte would be out of range, boolean-typed fields
 * that are stored as 0/1, HanaCircuits reserved bits, and Tiger! Tiger! initials.
 */
export function makeSave(size: number, seed: number): Uint8Array {
  const buf = randomBytes(size, seed);
  buf.set([0x5b, 0xa1, 0x03, 0x00], 0); // magic

  for (let i = 0; i < 422; i++) {
    const base = 0x5a3c + i * Blade.SIZE;
    for (let j = 0; j < 6; j++) buf.fill(0, base + 0x70c + j * 0x14, base + 0x70c + (j + 1) * 0x14);
    for (let j = 0; j < 5; j++) buf.fill(0, base + 0x798 + j * 0x14, base + 0x798 + (j + 1) * 0x14);
    buf.fill(0, base + 0x7fc, base + 0x820);
    if (i === 0) {
      const s = 'Model_Test';
      for (let k = 0; k < s.length; k++) buf[base + 0x70c + k] = s.charCodeAt(k);
      buf[base + 0x70c + 0x14 - 4] = s.length;
    }
    writeU32At(buf, base + 0x898, (i * 7) % 65);
  }

  for (let s = 0; s < 5; s++) buf[0x10ad84 + 8 + s * 8 + 4 + 3] = 0;

  const norm16 = (off: number) => {
    buf[off] = buf[off] === 1 ? 1 : 0;
    buf[off + 1] = 0;
  };
  const norm8 = (off: number) => {
    buf[off] = buf[off] === 1 ? 1 : 0;
  };
  norm16(0x34); // TimeIsStopped
  norm8(0x10ae8d); // AegisIsMythra
  norm8(0x10ae90); // IsCollectFlagNewVersion
  norm8(0x10ae91); // IsEndGameSave
  for (let i = 0; i < 16; i++) {
    const base = 0x3c + i * 0x5a0;
    norm16(base + 0x20); // IsInParty
    for (let p = 0; p < 3; p++) norm16(base + 0x584 + p * 8 + 6); // Pouch.IsEnabled
  }
  for (let i = 0; i < 422; i++) {
    const base = 0x5a3c + i * Blade.SIZE;
    norm16(base + 0x0); // IsEnabled
    norm16(base + 0x66a);
    norm16(base + 0x66c);
    norm16(base + 0x672);
    norm16(base + 0x674);
    norm8(base + 0x847); // ReleaseLock
    norm8(base + 0x89e); // EnableEngageRex
    buf[base + 0x706] &= 0x3f; // HanaCircuits bits 0-5
    buf[base + 0x707] = 0; // HanaCircuits always writes 0 for byte 1
  }
  // Torna-only driver array (DriverIra shares the base Driver layout)
  for (let i = 0; i < 16; i++) {
    const base = 0x126d90 + i * 0xdac;
    norm16(base + 0x20);
    for (let p = 0; p < 3; p++) norm16(base + 0x584 + p * 8 + 6);
  }

  // Canonicalize NaN payloads: JS/C# float conversion cannot preserve arbitrary NaN bit patterns
  const sanitizeF32 = (off: number) => {
    const v =
      (buf[off] | (buf[off + 1] << 8) | (buf[off + 2] << 16) | (buf[off + 3] << 24)) >>> 0;
    if ((v & 0x7f800000) === 0x7f800000 && (v & 0x007fffff) !== 0) {
      writeU32At(buf, off, 0x7fc00000);
    }
  };
  sanitizeF32(0x20);
  sanitizeF32(0x24);
  sanitizeF32(0x28);
  sanitizeF32(0x30);
  for (let i = 0; i < 16; i++) {
    const base = 0x3c + i * 0x5a0;
    for (let p = 0; p < 3; p++) sanitizeF32(base + 0x584 + p * 8);
  }
  for (let i = 0; i < 48; i++) sanitizeF32(0x109800 + i * 4); // MapData Vec3Padded fields
  for (const off of [0x109b38, 0x10ad50, 0x10ad54, 0x10ad80, 0x10ae84, 0x10ae88]) sanitizeF32(off);
  for (let i = 0; i < 16; i++) {
    const base = 0x126d90 + i * 0xdac;
    for (let p = 0; p < 3; p++) sanitizeF32(base + 0x584 + p * 8);
  }
  return buf;
}

/** A zero-filled, valid-magic save of the given type. */
export function emptySave(size: number): Uint8Array {
  const buf = new Uint8Array(size);
  buf.set([0x5b, 0xa1, 0x03, 0x00], 0);
  return buf;
}
