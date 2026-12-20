/**
 * Low level binary helpers mirroring the C# BitConverter / GetByteSubArray helpers
 * used by the original XC2SaveNETThingy core library. All multi-byte values are
 * little-endian, matching the x86/.NET runtime the original editor was built for.
 */

export interface IXC2SaveObject {
  toRawData(): Uint8Array;
}

export function getByteSubArray(data: Uint8Array, startLoc: number, length: number): Uint8Array {
  const value = new Uint8Array(length);
  for (let i = 0; i < value.length; i++) value[i] = data[startLoc + i] ?? 0;
  return value;
}

export function concatBytes(chunks: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}

export function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

const f32View = new DataView(new ArrayBuffer(4));
const f64View = new DataView(new ArrayBuffer(8));

export function readU8(d: Uint8Array, o = 0): number {
  return d[o];
}
export function readU16(d: Uint8Array, o = 0): number {
  return (d[o] | (d[o + 1] << 8)) >>> 0;
}
export function readI16(d: Uint8Array, o = 0): number {
  const v = readU16(d, o);
  return v & 0x8000 ? v - 0x10000 : v;
}
export function readU32(d: Uint8Array, o = 0): number {
  return (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
}
export function readI32(d: Uint8Array, o = 0): number {
  return d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24);
}
export function readU64(d: Uint8Array, o = 0): bigint {
  return BigInt(readU32(d, o)) | (BigInt(readU32(d, o + 4)) << 32n);
}
export function readF32(d: Uint8Array, o = 0): number {
  for (let i = 0; i < 4; i++) f32View.setUint8(i, d[o + i] ?? 0);
  return f32View.getFloat32(0, true);
}

export function writeU8(v: number): Uint8Array {
  return new Uint8Array([v & 0xff]);
}
export function writeU16(v: number): Uint8Array {
  return new Uint8Array([v & 0xff, (v >>> 8) & 0xff]);
}
export function writeI16(v: number): Uint8Array {
  return writeU16(v & 0xffff);
}
export function writeU32(v: number): Uint8Array {
  return new Uint8Array([v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff]);
}
export function writeU64(v: bigint): Uint8Array {
  return concatBytes([writeU32(Number(v & 0xffffffffn)), writeU32(Number((v >> 32n) & 0xffffffffn))]);
}
export function writeF32(v: number): Uint8Array {
  f32View.setFloat32(0, v, true);
  const out = new Uint8Array(4);
  for (let i = 0; i < 4; i++) out[i] = f32View.getUint8(i);
  return out;
}

/** Equivalent to Encoding.ASCII.GetBytes / GetString for the byte ranges used in saves. */
export function asciiToBytes(s: string): Uint8Array {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xff;
  return out;
}
export function asciiFromBytes(d: Uint8Array): string {
  let s = '';
  for (let i = 0; i < d.length; i++) s += String.fromCharCode(d[i]);
  return s;
}

export class PaddedString implements IXC2SaveObject {
  str: string;
  length: number;
  readonly size: number;
  /** Original raw bytes, preserved verbatim while the string is unmodified. */
  private raw: Uint8Array;
  private originalStr: string;

  constructor(data: Uint8Array, size: number) {
    this.size = size;
    this.raw = new Uint8Array(size);
    for (let i = 0; i < size; i++) this.raw[i] = data[i] ?? 0;
    this.length = this.raw[size - 4];
    this.str = '';
    for (let i = 0; i < this.length && i < size - 4; i++) this.str += String.fromCharCode(this.raw[i]);
    this.originalStr = this.str;
  }

  toRawData(): Uint8Array {
    // Real game saves contain leftover bytes after the string terminator. The
    // original editor always zeroed them; we keep them untouched unless the
    // string is actually edited.
    if (this.str === this.originalStr) return this.raw.slice();

    const bytes = new Uint8Array(this.size);
    this.length = this.str.length;
    for (let i = 0; i < bytes.length - 4; i++) {
      bytes[i] = i < this.length ? this.str.charCodeAt(i) & 0xff : 0;
    }
    bytes[bytes.length - 4] = this.length & 0xff;
    bytes[bytes.length - 3] = 0;
    bytes[bytes.length - 2] = 0;
    bytes[bytes.length - 1] = 0;
    this.raw = bytes.slice();
    this.originalStr = this.str;
    return bytes;
  }
}

export class PaddedString16 extends PaddedString {
  static readonly SIZE: number = 0x14;
  constructor(data: Uint8Array) {
    super(data, PaddedString16.SIZE);
  }
}

export class PaddedString32 extends PaddedString {
  static readonly SIZE = 0x24;
  constructor(data: Uint8Array) {
    super(data, PaddedString32.SIZE);
  }
}

export class Vec3 implements IXC2SaveObject {
  static readonly SIZE: number = 0xc;
  constructor(public x = 0, public y = 0, public z = 0) {}
  static fromBytes(data: Uint8Array): Vec3 {
    return new Vec3(readF32(data, 0), readF32(data, 4), readF32(data, 8));
  }
  toRawData(): Uint8Array {
    return concatBytes([writeF32(this.x), writeF32(this.y), writeF32(this.z)]);
  }
}

export class Vec3Padded extends Vec3 {
  static override readonly SIZE: number = 0x10;
  constructor(x = 0, y = 0, z = 0, public padding = 0) {
    super(x, y, z);
  }
  static override fromBytes(data: Uint8Array): Vec3Padded {
    return new Vec3Padded(readF32(data, 0), readF32(data, 4), readF32(data, 8), readF32(data, 12));
  }
  override toRawData(): Uint8Array {
    return concatBytes([super.toRawData(), writeF32(this.padding)]);
  }
}

export class RealTime implements IXC2SaveObject {
  static readonly SIZE = 0x8;
  year = 0;
  month = 0;
  unkB = 0;
  day = 0;
  hour = 0;
  minute = 0;
  second = 0;
  mSecond = 0;
  unkA = 0;

  constructor(data?: Uint8Array) {
    if (!data) return;
    const value = readU64(data, 0);
    const YEAR = 13n;
    const MONTH = 4n;
    const UNKB = 9n;
    const DAY = 5n;
    const HOUR = 5n;
    const MINUTE = 6n;
    const SECOND = 6n;
    const MSECOND = 10n;
    const UNKA = 6n;
    const MASK64 = (1n << 64n) - 1n;
    this.year = Number(value >> (64n - YEAR));
    this.month = Number(((value << YEAR) & MASK64) >> (64n - MONTH));
    this.unkB = Number(((value << (YEAR + MONTH)) & MASK64) >> (64n - UNKB));
    this.day = Number(((value << (YEAR + MONTH + UNKB)) & MASK64) >> (64n - DAY));
    this.hour = Number(((value << (YEAR + MONTH + UNKB + DAY)) & MASK64) >> (64n - HOUR));
    this.minute = Number(
      ((value << (YEAR + MONTH + UNKB + DAY + HOUR)) & MASK64) >> (64n - MINUTE),
    );
    this.second = Number(
      ((value << (YEAR + MONTH + UNKB + DAY + HOUR + MINUTE)) & MASK64) >> (64n - SECOND),
    );
    this.mSecond = Number(
      ((value << (YEAR + MONTH + UNKB + DAY + HOUR + MINUTE + SECOND)) & MASK64) >>
        (64n - MSECOND),
    );
    this.unkA = Number(
      ((value << (YEAR + MONTH + UNKB + DAY + HOUR + MINUTE + SECOND + MSECOND)) & MASK64) >>
        (64n - UNKA),
    );
  }

  toRawData(): Uint8Array {
    let v = 0n;
    v += BigInt(this.year & 0x1fff) << 51n;
    v += BigInt(this.month & 0xf) << 47n;
    v += BigInt(this.unkB & 0x1ff) << 38n;
    v += BigInt(this.day & 0x1f) << 33n;
    v += BigInt(this.hour & 0x1f) << 28n;
    v += BigInt(this.minute & 0x3f) << 22n;
    v += BigInt(this.second & 0x3f) << 16n;
    v += BigInt(this.mSecond & 0x3ff) << 6n;
    v += BigInt(this.unkA & 0x3f);
    return writeU64(v & 0xffffffffffffffffn);
  }

  toString(): string {
    const p = (n: number, w: number) => String(n).padStart(w, '0');
    return `${p(this.year, 4)}-${p(this.month, 2)}-${p(this.day, 2)} ${p(this.hour, 2)}:${p(
      this.minute,
      2,
    )}:${p(this.second, 2)}.${p(this.mSecond, 3)}`;
  }
}

export class GameTime implements IXC2SaveObject {
  static readonly SIZE = 0x4;
  seconds = 0;
  minutes = 0;
  hours = 0;
  days = 0;

  constructor(data?: Uint8Array) {
    if (!data) return;
    const value = readU32(data, 0);
    this.days = value >>> 17;
    this.hours = (value >>> 12) & 0x1f;
    this.minutes = (value >>> 6) & 0x3f;
    this.seconds = value & 0x3f;
  }

  toRawData(): Uint8Array {
    const result = ((this.days & 0x7fff) << 17) + ((this.hours & 0x1f) << 12) + ((this.minutes & 0x3f) << 6) + (this.seconds & 0x3f);
    return writeU32(result >>> 0);
  }
}

export class ElapseTime implements IXC2SaveObject {
  static readonly SIZE = 0x4;
  hours = 0;
  minutes = 0;
  seconds = 0;

  constructor(data?: Uint8Array) {
    if (!data) return;
    const value = readU32(data, 0);
    this.hours = value >>> 12;
    this.minutes = (value >>> 6) & 0x3f;
    this.seconds = value & 0x3f;
  }

  toRawData(): Uint8Array {
    const result = ((this.hours & 0xfffff) << 12) + ((this.minutes & 0x3f) << 6) + (this.seconds & 0x3f);
    return writeU32(result >>> 0);
  }

  toString(): string {
    return `${this.hours}:${String(this.minutes).padStart(2, '0')}:${String(this.seconds).padStart(2, '0')}`;
  }

  compareTo(other: ElapseTime): number {
    if (this.hours !== other.hours) return this.hours < other.hours ? -1 : 1;
    if (this.minutes !== other.minutes) return this.minutes < other.minutes ? -1 : 1;
    if (this.seconds !== other.seconds) return this.seconds < other.seconds ? -1 : 1;
    return 0;
  }
}

export class ItemHandle implements IXC2SaveObject {
  static readonly TYPE_BITS = 6;
  type: number;
  serial: number;
  readonly size: number;

  constructor(data: Uint8Array, size: number) {
    this.size = size;
    const value = size <= 2 ? readU16(data, 0) : readU32(data, 0);
    this.serial = value >>> ItemHandle.TYPE_BITS;
    this.type = value & ((1 << ItemHandle.TYPE_BITS) - 1);
  }

  toRawData(): Uint8Array {
    throw new Error('abstract');
  }
}

export class ItemHandle16 extends ItemHandle {
  static readonly SIZE = 0x2;
  constructor(data: Uint8Array) {
    super(data, ItemHandle16.SIZE);
  }
  toRawData(): Uint8Array {
    return writeU16((((this.serial << ItemHandle.TYPE_BITS) >>> 0) + this.type) & 0xffff);
  }
}

export class ItemHandle32 extends ItemHandle {
  static readonly SIZE = 0x4;
  constructor(data: Uint8Array) {
    super(data, ItemHandle32.SIZE);
  }
  toRawData(): Uint8Array {
    return writeU32((((this.serial << ItemHandle.TYPE_BITS) >>> 0) + this.type) >>> 0);
  }
}

export class HanaCircuits implements IXC2SaveObject {
  static readonly SIZE = 0x2;
  specials0Enabled = false;
  specials1Enabled = false;
  specials2Enabled = false;
  skill0Enabled = false;
  skill1Enabled = false;
  skill2Enabled = false;

  constructor(data: Uint8Array) {
    const d = data[0];
    this.specials0Enabled = (d & 1) === 1;
    this.specials1Enabled = ((d >> 1) & 1) === 1;
    this.specials2Enabled = ((d >> 2) & 1) === 1;
    this.skill0Enabled = ((d >> 3) & 1) === 1;
    this.skill1Enabled = ((d >> 4) & 1) === 1;
    this.skill2Enabled = ((d >> 5) & 1) === 1;
  }

  toRawData(): Uint8Array {
    let d = 0;
    if (this.specials0Enabled) d += 1;
    if (this.specials1Enabled) d += 1 << 1;
    if (this.specials2Enabled) d += 1 << 2;
    if (this.skill0Enabled) d += 1 << 3;
    if (this.skill1Enabled) d += 1 << 4;
    if (this.skill2Enabled) d += 1 << 5;
    return new Uint8Array([d, 0]);
  }
}
