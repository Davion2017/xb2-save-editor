import {
  IXC2SaveObject,
  Vec3Padded,
  GameTime,
  concatBytes,
  getByteSubArray,
  readU16,
  readU32,
  writeU16,
  writeU32,
  asciiFromBytes,
  asciiToBytes,
} from '../binary';

export class Event implements IXC2SaveObject {
  static readonly SIZE = 0x64;
  static readonly COUNT = 500;
  eventID = 0;
  creator = 0;
  playBladeID = 0;
  voiceID = 0;
  attribute = 0;
  extraParts = 0;
  unk0x0C: Uint8Array = new Uint8Array(2);
  weapons: number[] = new Array(10).fill(0);
  unk0x22: Uint8Array = new Uint8Array(0xc);
  bladeIDs: number[] = new Array(10).fill(0);
  unk0x42: Uint8Array = new Uint8Array(0xa);
  time: GameTime = new GameTime();
  currentMapWeatherID = 0;
  currentWeatherType = 0;
  unk0x54: Uint8Array = new Uint8Array(0x10);

  constructor(data?: Uint8Array) {
    if (!data) return;
    this.eventID = readU16(data, 0x0);
    this.creator = readU16(data, 0x2);
    this.playBladeID = readU16(data, 0x4);
    this.voiceID = readU16(data, 0x6);
    this.attribute = readU16(data, 0x8);
    this.extraParts = readU16(data, 0xa);
    this.unk0x0C = getByteSubArray(data, 0xc, 2);
    this.weapons = [];
    for (let i = 0; i < 10; i++) this.weapons.push(readU16(data, 0xe + i * 2));
    this.unk0x22 = getByteSubArray(data, 0x22, 0xc);
    this.bladeIDs = [];
    for (let i = 0; i < 10; i++) this.bladeIDs.push(readU16(data, 0x2e + i * 2));
    this.unk0x42 = getByteSubArray(data, 0x42, 0xa);
    this.time = new GameTime(getByteSubArray(data, 0x4c, 4));
    this.currentMapWeatherID = readU16(data, 0x50);
    this.currentWeatherType = readU16(data, 0x52);
    this.unk0x54 = getByteSubArray(data, 0x54, 0x10);
  }

  toRawData(): Uint8Array {
    const chunks: Uint8Array[] = [
      writeU16(this.eventID),
      writeU16(this.creator),
      writeU16(this.playBladeID),
      writeU16(this.voiceID),
      writeU16(this.attribute),
      writeU16(this.extraParts),
      this.unk0x0C,
    ];
    for (const w of this.weapons) chunks.push(writeU16(w));
    chunks.push(this.unk0x22);
    for (const b of this.bladeIDs) chunks.push(writeU16(b));
    chunks.push(
      this.unk0x42,
      this.time.toRawData(),
      writeU16(this.currentMapWeatherID),
      writeU16(this.currentWeatherType),
      this.unk0x54,
    );
    const out = concatBytes(chunks);
    if (out.length !== Event.SIZE) throw new Error(`Event: SIZE ALL WRONG!!! got ${out.length}`);
    return out;
  }
}

export class FlagData implements IXC2SaveObject {
  static readonly FLAGS_1BIT_COUNT = 65536;
  static readonly FLAGS_2BIT_COUNT = 65536;
  static readonly FLAGS_4BIT_COUNT = 8192;
  static readonly FLAGS_8BIT_COUNT = 8192;
  static readonly FLAGS_16BIT_COUNT = 3072;
  static readonly FLAGS_32BIT_COUNT = 3336;

  static readonly FLAGS_1BIT_BYTES = 0x2000;
  static readonly FLAGS_2BIT_BYTES = 0x4000;
  static readonly FLAGS_4BIT_BYTES = 0x1000;
  static readonly FLAGS_8BIT_BYTES = 0x2000;
  static readonly FLAGS_16BIT_BYTES = 0x1800;
  static readonly FLAGS_32BIT_BYTES = 0x3420;

  flags1Bit: Uint8Array = new Uint8Array(FlagData.FLAGS_1BIT_COUNT);
  flags2Bit: Uint8Array = new Uint8Array(FlagData.FLAGS_2BIT_COUNT);
  flags4Bit: Uint8Array = new Uint8Array(FlagData.FLAGS_4BIT_COUNT);
  flags8Bit: Uint8Array = new Uint8Array(FlagData.FLAGS_8BIT_COUNT);
  flags16Bit: Uint16Array = new Uint16Array(FlagData.FLAGS_16BIT_COUNT);
  flags32Bit: Uint32Array = new Uint32Array(FlagData.FLAGS_32BIT_COUNT);

  constructor(data?: Uint8Array) {
    if (!data) return;
    const d1 = getByteSubArray(data, 0x0, FlagData.FLAGS_1BIT_BYTES);
    for (let i = 0; i < FlagData.FLAGS_1BIT_COUNT; i++)
      this.flags1Bit[i] = (d1[i >> 3] >> (i & 7)) & 1;
    const d2 = getByteSubArray(data, 0x2000, FlagData.FLAGS_2BIT_BYTES);
    for (let i = 0; i < FlagData.FLAGS_2BIT_COUNT; i++)
      this.flags2Bit[i] = (d2[i >> 2] >> ((i & 3) * 2)) & 3;
    const d4 = getByteSubArray(data, 0x6000, FlagData.FLAGS_4BIT_BYTES);
    for (let i = 0; i < FlagData.FLAGS_4BIT_COUNT; i++)
      this.flags4Bit[i] = (d4[i >> 1] >> ((i & 1) * 4)) & 0xf;
    const d8 = getByteSubArray(data, 0x7000, FlagData.FLAGS_8BIT_BYTES);
    for (let i = 0; i < FlagData.FLAGS_8BIT_COUNT; i++) this.flags8Bit[i] = d8[i];
    const d16 = getByteSubArray(data, 0x9000, FlagData.FLAGS_16BIT_BYTES);
    for (let i = 0; i < FlagData.FLAGS_16BIT_COUNT; i++) this.flags16Bit[i] = readU16(d16, i * 2);
    const d32 = getByteSubArray(data, 0xa800, FlagData.FLAGS_32BIT_BYTES);
    for (let i = 0; i < FlagData.FLAGS_32BIT_COUNT; i++) this.flags32Bit[i] = readU32(d32, i * 4);
  }

  toRawData(): Uint8Array {
    const out = new Uint8Array(0xdc20);
    const o1 = 0x0;
    for (let i = 0; i < FlagData.FLAGS_1BIT_BYTES; i++) {
      let b = 0;
      for (let j = 0; j < 8; j++) if (this.flags1Bit[i * 8 + j]) b |= 1 << j;
      out[o1 + i] = b;
    }
    const o2 = 0x2000;
    for (let i = 0; i < FlagData.FLAGS_2BIT_BYTES; i++) {
      out[o2 + i] =
        ((this.flags2Bit[i * 4 + 3] & 3) << 6) |
        ((this.flags2Bit[i * 4 + 2] & 3) << 4) |
        ((this.flags2Bit[i * 4 + 1] & 3) << 2) |
        (this.flags2Bit[i * 4] & 3);
    }
    const o4 = 0x6000;
    for (let i = 0; i < FlagData.FLAGS_4BIT_BYTES; i++) {
      out[o4 + i] = ((this.flags4Bit[i * 2 + 1] & 0xf) << 4) | (this.flags4Bit[i * 2] & 0xf);
    }
    out.set(this.flags8Bit.subarray(0, FlagData.FLAGS_8BIT_BYTES), 0x7000);
    for (let i = 0; i < FlagData.FLAGS_16BIT_COUNT; i++) {
      const o = 0x9000 + i * 2;
      out[o] = this.flags16Bit[i] & 0xff;
      out[o + 1] = (this.flags16Bit[i] >>> 8) & 0xff;
    }
    for (let i = 0; i < FlagData.FLAGS_32BIT_COUNT; i++) {
      const o = 0xa800 + i * 4;
      const v = this.flags32Bit[i];
      out[o] = v & 0xff;
      out[o + 1] = (v >>> 8) & 0xff;
      out[o + 2] = (v >>> 16) & 0xff;
      out[o + 3] = (v >>> 24) & 0xff;
    }
    return out;
  }
}

export class MapData implements IXC2SaveObject {
  static readonly SIZE = 0xc4;
  driverPositions: Vec3Padded[] = [];
  bladePositions: Vec3Padded[] = [];
  driverRotations: Vec3Padded[] = [];
  bladeRotations: Vec3Padded[] = [];
  mapJumpID = 0;

  constructor(data?: Uint8Array) {
    if (!data) return;
    this.driverPositions = [];
    for (let i = 0; i < 3; i++)
      this.driverPositions.push(Vec3Padded.fromBytes(getByteSubArray(data, i * Vec3Padded.SIZE, Vec3Padded.SIZE)));
    this.bladePositions = [];
    for (let i = 0; i < 3; i++)
      this.bladePositions.push(
        Vec3Padded.fromBytes(getByteSubArray(data, 0x30 + i * Vec3Padded.SIZE, Vec3Padded.SIZE)),
      );
    this.driverRotations = [];
    for (let i = 0; i < 3; i++)
      this.driverRotations.push(
        Vec3Padded.fromBytes(getByteSubArray(data, 0x60 + i * Vec3Padded.SIZE, Vec3Padded.SIZE)),
      );
    this.bladeRotations = [];
    for (let i = 0; i < 3; i++)
      this.bladeRotations.push(
        Vec3Padded.fromBytes(getByteSubArray(data, 0x90 + i * Vec3Padded.SIZE, Vec3Padded.SIZE)),
      );
    this.mapJumpID = readU32(data, 0xc0);
  }

  toRawData(): Uint8Array {
    const chunks: Uint8Array[] = [];
    for (const v of this.driverPositions) chunks.push(v.toRawData());
    for (const v of this.bladePositions) chunks.push(v.toRawData());
    for (const v of this.driverRotations) chunks.push(v.toRawData());
    for (const v of this.bladeRotations) chunks.push(v.toRawData());
    chunks.push(writeU32(this.mapJumpID));
    const out = concatBytes(chunks);
    if (out.length !== MapData.SIZE) throw new Error(`MapData: SIZE ALL WRONG!!! got ${out.length}`);
    return out;
  }
}

export class MercGroup implements IXC2SaveObject {
  static readonly SIZE = 0x28;
  teamMemberIDs: number[] = new Array(6).fill(0);
  unk0x0C: Uint8Array = new Uint8Array(4);
  teamID = 0;
  missionID = 0;
  unk0x18: Uint8Array = new Uint8Array(4);
  missionTime = 0;
  missionTimeOriginal = 0;
  unk0x24: Uint8Array = new Uint8Array(4);

  constructor(data?: Uint8Array) {
    if (!data) return;
    this.teamMemberIDs = [];
    for (let i = 0; i < 6; i++) this.teamMemberIDs.push(readU16(data, i * 2));
    this.unk0x0C = getByteSubArray(data, 0xc, 4);
    this.teamID = readU32(data, 0x10);
    this.missionID = readU32(data, 0x14);
    this.unk0x18 = getByteSubArray(data, 0x18, 4);
    this.missionTime = readU32(data, 0x1c);
    this.missionTimeOriginal = readU32(data, 0x20);
    this.unk0x24 = getByteSubArray(data, 0x24, 4);
  }

  toRawData(): Uint8Array {
    const chunks: Uint8Array[] = [];
    for (const m of this.teamMemberIDs) chunks.push(writeU16(m));
    chunks.push(
      this.unk0x0C,
      writeU32(this.teamID),
      writeU32(this.missionID),
      this.unk0x18,
      writeU32(this.missionTime),
      writeU32(this.missionTimeOriginal),
      this.unk0x24,
    );
    const out = concatBytes(chunks);
    if (out.length !== MercGroup.SIZE) throw new Error(`MercGroup: SIZE ALL WRONG!!! got ${out.length}`);
    return out;
  }
}

export class MercGroupPreset implements IXC2SaveObject {
  static readonly SIZE = 0xc;
  static readonly COUNT = 8;
  members: number[] = new Array(6).fill(0);

  constructor(data?: Uint8Array) {
    if (!data) return;
    this.members = [];
    for (let i = 0; i < 6; i++) this.members.push(readU16(data, i * 2));
  }

  toRawData(): Uint8Array {
    const chunks: Uint8Array[] = [];
    for (const m of this.members) chunks.push(writeU16(m));
    const out = concatBytes(chunks);
    if (out.length !== MercGroupPreset.SIZE)
      throw new Error(`MercGroupPreset: SIZE ALL WRONG!!! got ${out.length}`);
    return out;
  }
}

export class PartyMember implements IXC2SaveObject {
  static readonly SIZE = 0x6;
  driverId = 0;
  unk0x02: Uint8Array = new Uint8Array(4);

  constructor(data?: Uint8Array) {
    if (!data) return;
    this.driverId = readU16(data, 0);
    this.unk0x02 = getByteSubArray(data, 2, 4);
  }

  toRawData(): Uint8Array {
    return concatBytes([writeU16(this.driverId), this.unk0x02]);
  }
}

export class XC2Party implements IXC2SaveObject {
  static readonly SIZE = 0x54;
  static readonly MEMBERS_COUNT = 10;
  members: PartyMember[] = [];
  unk0x3C: Uint8Array = new Uint8Array(4);
  leader = 0;
  unk0x44: Uint8Array = new Uint8Array(8);
  partyGauge = 0;
  unk0x4E: Uint8Array = new Uint8Array(6);

  constructor(data?: Uint8Array) {
    if (!data) return;
    this.members = [];
    for (let i = 0; i < 10; i++)
      this.members.push(
        new PartyMember(getByteSubArray(data, i * PartyMember.SIZE, PartyMember.SIZE)),
      );
    this.unk0x3C = getByteSubArray(data, 0x3c, 4);
    this.leader = readU32(data, 0x40);
    this.unk0x44 = getByteSubArray(data, 0x44, 8);
    this.partyGauge = readU16(data, 0x4c);
    this.unk0x4E = getByteSubArray(data, 0x4e, 6);
  }

  toRawData(): Uint8Array {
    const chunks: Uint8Array[] = [];
    for (const m of this.members) chunks.push(m.toRawData());
    chunks.push(
      this.unk0x3C,
      writeU32(this.leader),
      this.unk0x44,
      writeU16(this.partyGauge),
      this.unk0x4E,
    );
    const out = concatBytes(chunks);
    if (out.length !== XC2Party.SIZE) throw new Error(`XC2Party: SIZE ALL WRONG!!! got ${out.length}`);
    return out;
  }
}

export class TaskAchieve implements IXC2SaveObject {
  static readonly SIZE = 0xc;
  static readonly COUNT = 128;
  unk: Uint8Array;

  constructor(data?: Uint8Array) {
    this.unk = data ? getByteSubArray(data, 0, TaskAchieve.SIZE) : new Uint8Array(TaskAchieve.SIZE);
  }

  toRawData(): Uint8Array {
    if (this.unk.length !== TaskAchieve.SIZE)
      throw new Error(`TaskAchieve: SIZE ALL WRONG!!! got ${this.unk.length}`);
    return this.unk;
  }
}

export class TigerTigerData implements IXC2SaveObject {
  static readonly SIZE = 0x100;
  unk0x00: Uint8Array = new Uint8Array(8);
  stage1HighScore = 0;
  stage1ScoreIsEasyMode = false;
  stage1HighScoreInitials = '';
  stage2HighScore = 0;
  stage2ScoreIsEasyMode = false;
  stage2HighScoreInitials = '';
  stage3HighScore = 0;
  stage3ScoreIsEasyMode = false;
  stage3HighScoreInitials = '';
  stage4HighScore = 0;
  stage4ScoreIsEasyMode = false;
  stage4HighScoreInitials = '';
  stage5HighScore = 0;
  stage5ScoreIsEasyMode = false;
  stage5HighScoreInitials = '';
  unk0x30: Uint8Array = new Uint8Array(0xd0);

  constructor(data?: Uint8Array) {
    if (!data) return;
    this.unk0x00 = getByteSubArray(data, 0, 8);
    for (let s = 0; s < 5; s++) {
      const base = 8 + s * 8;
      const v = readU32(data, base);
      const score = v & 0x7fffffff;
      const easy = v >>> 31 === 1;
      const initials = asciiFromBytes(getByteSubArray(data, base + 4, 3));
      const idx = s + 1;
      (this as unknown as Record<string, unknown>)[`stage${idx}HighScore`] = score;
      (this as unknown as Record<string, unknown>)[`stage${idx}ScoreIsEasyMode`] = easy;
      (this as unknown as Record<string, unknown>)[`stage${idx}HighScoreInitials`] = initials;
    }
    this.unk0x30 = getByteSubArray(data, 0x30, 0xd0);
  }

  toRawData(): Uint8Array {
    const chunks: Uint8Array[] = [this.unk0x00];
    for (let s = 0; s < 5; s++) {
      const idx = s + 1;
      const score = (this as unknown as Record<string, number>)[`stage${idx}HighScore`] ?? 0;
      const easy = (this as unknown as Record<string, boolean>)[`stage${idx}ScoreIsEasyMode`];
      const initials = (this as unknown as Record<string, string>)[`stage${idx}HighScoreInitials`] ?? '';
      const v = (((easy ? 1 : 0) << 31) + score) >>> 0;
      const ib = new Uint8Array(4);
      const raw = asciiToBytes(initials);
      for (let i = 0; i < 3 && i < raw.length; i++) ib[i] = raw[i];
      chunks.push(writeU32(v), ib);
    }
    chunks.push(this.unk0x30);
    const out = concatBytes(chunks);
    if (out.length !== TigerTigerData.SIZE)
      throw new Error(`TigerTiger: SIZE ALL WRONG!!! got ${out.length}`);
    return out;
  }
}

export class WeatherInfo implements IXC2SaveObject {
  static readonly SIZE = 0x20;
  static readonly COUNT = 64;
  name = '';
  unk0x04: Uint8Array = new Uint8Array(0x1c);

  constructor(data?: Uint8Array) {
    if (!data) return;
    this.name = asciiFromBytes(getByteSubArray(data, 0x0, 4));
    this.unk0x04 = getByteSubArray(data, 0x4, 0x1c);
  }

  toRawData(): Uint8Array {
    const out = concatBytes([asciiToBytes(this.name), this.unk0x04]);
    if (out.length !== WeatherInfo.SIZE)
      throw new Error(`Weather: SIZE ALL WRONG!!! got ${out.length}`);
    return out;
  }
}
