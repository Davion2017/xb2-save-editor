import {
  IXC2SaveObject,
  ItemHandle,
  ItemHandle16,
  ItemHandle32,
  HanaCircuits,
  PaddedString16,
  PaddedString32,
  ElapseTime,
  concatBytes,
  getByteSubArray,
  readI16,
  readU16,
  readU32,
  writeI16,
  writeU16,
  writeU32,
} from '../binary';

export class AchieveQuest implements IXC2SaveObject {
  static readonly SIZE = 0x1c;
  questID = 0;
  unk0x02: Uint8Array = new Uint8Array(2);
  count = 0;
  maxCount = 0;
  unk0x0C: Uint8Array = new Uint8Array(2);
  statsID = 0;
  taskType = 0;
  column = 0;
  row = 0;
  bladeID = 0;
  achievementID = 0;
  alignment = 0;

  constructor(data?: Uint8Array) {
    if (!data) return;
    this.questID = readU16(data, 0x0);
    this.unk0x02 = getByteSubArray(data, 0x2, 2);
    this.count = readU32(data, 0x4);
    this.maxCount = readU32(data, 0x8);
    this.unk0x0C = getByteSubArray(data, 0xc, 2);
    this.statsID = readU16(data, 0xe);
    this.taskType = readU16(data, 0x10);
    this.column = readU16(data, 0x12);
    this.row = readU16(data, 0x14);
    this.bladeID = readU16(data, 0x16);
    this.achievementID = readU16(data, 0x18);
    this.alignment = readU16(data, 0x1a);
  }

  toRawData(): Uint8Array {
    return concatBytes([
      writeU16(this.questID),
      this.unk0x02,
      writeU32(this.count),
      writeU32(this.maxCount),
      this.unk0x0C,
      writeU16(this.statsID),
      writeU16(this.taskType),
      writeU16(this.column),
      writeU16(this.row),
      writeU16(this.bladeID),
      writeU16(this.achievementID),
      writeU16(this.alignment),
    ]);
  }
}

export class AchieveInfo implements IXC2SaveObject {
  static readonly SIZE = 0x90;
  id = 0;
  alignment = 0;
  achieveQuests: AchieveQuest[] = [];

  constructor(data?: Uint8Array) {
    if (!data) return;
    this.id = readU16(data, 0);
    this.alignment = readU16(data, 2);
    this.achieveQuests = [];
    for (let i = 0; i < 5; i++)
      this.achieveQuests.push(
        new AchieveQuest(getByteSubArray(data, 4 + i * AchieveQuest.SIZE, AchieveQuest.SIZE)),
      );
  }

  toRawData(): Uint8Array {
    const chunks: Uint8Array[] = [writeU16(this.id), writeU16(this.alignment)];
    for (const q of this.achieveQuests) chunks.push(q.toRawData());
    return concatBytes(chunks);
  }
}

export class ArtsEnhance implements IXC2SaveObject {
  static readonly SIZE = 0xc;
  enhanceID = 0;
  recastRev = 0;
  itemID = 0;
  unk0x06: Uint8Array = new Uint8Array(2);
  unk0x08: Uint8Array = new Uint8Array(2);
  itemHandle: ItemHandle = new ItemHandle16(new Uint8Array(2));

  constructor(data?: Uint8Array) {
    if (!data) return;
    this.enhanceID = readU16(data, 0x0);
    this.recastRev = readU16(data, 0x2);
    this.itemID = readU16(data, 0x4);
    this.unk0x06 = getByteSubArray(data, 0x6, 2);
    this.unk0x08 = getByteSubArray(data, 0x8, 2);
    this.itemHandle = new ItemHandle16(getByteSubArray(data, 0xa, ItemHandle16.SIZE));
  }

  toRawData(): Uint8Array {
    return concatBytes([
      writeU16(this.enhanceID),
      writeU16(this.recastRev),
      writeU16(this.itemID),
      this.unk0x06,
      this.unk0x08,
      this.itemHandle.toRawData(),
    ]);
  }
}

export class BladeArt implements IXC2SaveObject {
  static readonly SIZE = 0xc;
  id = 0;
  recastRev = 0;
  unk0x04: Uint8Array = new Uint8Array(3);
  level = 0;
  maxLevel = 0;
  unk0x09: Uint8Array = new Uint8Array(3);

  constructor(data?: Uint8Array) {
    if (!data) return;
    this.id = readU16(data, 0x0);
    this.recastRev = readU16(data, 0x2);
    this.unk0x04 = getByteSubArray(data, 0x4, 3);
    this.level = data[0x7];
    this.maxLevel = data[0x8];
    this.unk0x09 = getByteSubArray(data, 0x9, 3);
  }

  toRawData(): Uint8Array {
    return concatBytes([
      writeU16(this.id),
      writeU16(this.recastRev),
      this.unk0x04,
      new Uint8Array([this.level, this.maxLevel]),
      this.unk0x09,
    ]);
  }
}

export class BladeSkill implements IXC2SaveObject {
  static readonly SIZE = 0x6;
  id = 0;
  unk0x02 = 0;
  level = 0;
  maxLevel = 0;
  unk0x05 = 0;

  constructor(data?: Uint8Array) {
    if (!data) return;
    this.id = readU16(data, 0);
    this.unk0x02 = data[2];
    this.level = data[3];
    this.maxLevel = data[4];
    this.unk0x05 = data[5];
  }

  toRawData(): Uint8Array {
    return concatBytes([writeU16(this.id), new Uint8Array([this.unk0x02, this.level, this.maxLevel, this.unk0x05])]);
  }
}

export class PoppiSwapData implements IXC2SaveObject {
  static readonly SIZE = 0x7c;
  roleCPU = 0;
  elementCore = 0;
  bArtsEnhance: ArtsEnhance[] = [];
  nArts: ArtsEnhance[] = [];
  skillRAMIDs: number[] = [0, 0, 0];
  skillUpgradeIDs: number[] = [0, 0, 0];
  roleCPUItemHandle: ItemHandle = new ItemHandle32(new Uint8Array(4));
  elementCoreItemHandle: ItemHandle = new ItemHandle32(new Uint8Array(4));
  skillRAMItemHandles: ItemHandle[] = [];
  skillUpgradeItemHandles: ItemHandle[] = [];
  powerCapacity = 0;
  openCircuits: HanaCircuits = new HanaCircuits(new Uint8Array(2));

  constructor(data?: Uint8Array) {
    if (!data) return;
    this.roleCPU = readU16(data, 0x0);
    this.elementCore = readU16(data, 0x2);
    this.bArtsEnhance = [];
    for (let i = 0; i < 3; i++)
      this.bArtsEnhance.push(
        new ArtsEnhance(getByteSubArray(data, 0x4 + i * ArtsEnhance.SIZE, ArtsEnhance.SIZE)),
      );
    this.nArts = [];
    for (let i = 0; i < 3; i++)
      this.nArts.push(
        new ArtsEnhance(getByteSubArray(data, 0x28 + i * ArtsEnhance.SIZE, ArtsEnhance.SIZE)),
      );
    this.skillRAMIDs = [readU16(data, 0x4c), readU16(data, 0x4e), readU16(data, 0x50)];
    this.skillUpgradeIDs = [readU16(data, 0x52), readU16(data, 0x54), readU16(data, 0x56)];
    this.roleCPUItemHandle = new ItemHandle32(getByteSubArray(data, 0x58, 4));
    this.elementCoreItemHandle = new ItemHandle32(getByteSubArray(data, 0x5c, 4));
    this.skillRAMItemHandles = [];
    for (let i = 0; i < 3; i++)
      this.skillRAMItemHandles.push(new ItemHandle32(getByteSubArray(data, 0x60 + i * 4, 4)));
    this.skillUpgradeItemHandles = [];
    for (let i = 0; i < 3; i++)
      this.skillUpgradeItemHandles.push(new ItemHandle32(getByteSubArray(data, 0x6c + i * 4, 4)));
    this.powerCapacity = readU16(data, 0x78);
    this.openCircuits = new HanaCircuits(getByteSubArray(data, 0x7a, HanaCircuits.SIZE));
  }

  toRawData(): Uint8Array {
    const chunks: Uint8Array[] = [writeU16(this.roleCPU), writeU16(this.elementCore)];
    for (const a of this.bArtsEnhance) chunks.push(a.toRawData());
    for (const a of this.nArts) chunks.push(a.toRawData());
    for (const v of this.skillRAMIDs) chunks.push(writeU16(v));
    for (const v of this.skillUpgradeIDs) chunks.push(writeU16(v));
    chunks.push(this.roleCPUItemHandle.toRawData(), this.elementCoreItemHandle.toRawData());
    for (const h of this.skillRAMItemHandles) chunks.push(h.toRawData());
    for (const h of this.skillUpgradeItemHandles) chunks.push(h.toRawData());
    chunks.push(writeU16(this.powerCapacity), this.openCircuits.toRawData());
    const out = concatBytes(chunks);
    if (out.length !== PoppiSwapData.SIZE)
      throw new Error(`Blade.Poppiswap: SIZE ALL WRONG!!! got ${out.length}`);
    return out;
  }
}

export class Blade implements IXC2SaveObject {
  static readonly SIZE = 0x8a4;
  static readonly AFF_CHART_SIZE = 0x5a0;

  isEnabled = false;
  creator = 0;
  setDriver = 0;
  id = 0;
  bornTime: ElapseTime = new ElapseTime();
  braveryPoints = 0;
  braveryLevel = 0;
  truthPoints = 0;
  truthLevel = 0;
  compassionPoints = 0;
  compassionLevel = 0;
  justicePoints = 0;
  justiceLevel = 0;
  unk0x002C: Uint8Array = new Uint8Array(8);
  trustPoints = 0;
  trustRank = 0;
  specials: BladeArt[] = [];
  arts: BladeArt[] = [];
  specialLv4ID = 0;
  specialLv4H = 0;
  unk0x0088: Uint8Array = new Uint8Array(8);
  specialLv4AltID = 0;
  specialLv4AltH = 0;
  unk0x0094: Uint8Array = new Uint8Array(8);
  battleSkills: BladeSkill[] = [];
  fieldSkills: BladeSkill[] = [];
  extraParts2: Uint8Array = new Uint8Array(4);
  bArtsAchieve: AchieveInfo[] = [];
  bSkillsAchievement: AchieveInfo[] = [];
  fSkillsAchievement: AchieveInfo[] = [];
  keyAchievement: AchieveInfo = new AchieveInfo();
  keyReleaseLevel = 0;
  favoriteCategory0 = 0;
  favoriteItem0 = 0;
  favoriteCategory0Unlocked = false;
  favoriteItem0Unlocked = false;
  favoriteCategory1 = 0;
  favoriteItem1 = 0;
  favoriteCategory1Unlocked = false;
  favoriteItem1Unlocked = false;
  unk0x0676: Uint8Array = new Uint8Array(2);
  auxCores: number[] = [0, 0, 0];
  unk0x067E: Uint8Array = new Uint8Array(2);
  auxCoreItemHandles: ItemHandle[] = [];
  poppiswap: PoppiSwapData = new PoppiSwapData();
  race = 0;
  gender = 0;
  still = 0;
  modelResourceName: PaddedString16 = new PaddedString16(new Uint8Array(PaddedString16.SIZE));
  model2Name: PaddedString16 = new PaddedString16(new Uint8Array(PaddedString16.SIZE));
  motionResourceName: PaddedString16 = new PaddedString16(new Uint8Array(PaddedString16.SIZE));
  motion2Name: PaddedString16 = new PaddedString16(new Uint8Array(PaddedString16.SIZE));
  addMotionName: PaddedString16 = new PaddedString16(new Uint8Array(PaddedString16.SIZE));
  voiceName: PaddedString16 = new PaddedString16(new Uint8Array(PaddedString16.SIZE));
  clipEvent: Uint8Array = new Uint8Array(0x14);
  comSE: PaddedString16 = new PaddedString16(new Uint8Array(PaddedString16.SIZE));
  effectResourceName: PaddedString16 = new PaddedString16(new Uint8Array(PaddedString16.SIZE));
  comVo: PaddedString16 = new PaddedString16(new Uint8Array(PaddedString16.SIZE));
  centerBone: PaddedString16 = new PaddedString16(new Uint8Array(PaddedString16.SIZE));
  camBone: PaddedString16 = new PaddedString16(new Uint8Array(PaddedString16.SIZE));
  seResourceName: PaddedString32 = new PaddedString32(new Uint8Array(PaddedString32.SIZE));
  bladeSize = 0;
  weaponType = 0;
  orbNum = 0;
  element = 0;
  personality = 0;
  extraParts = 0;
  eyeRot = 0;
  unk0x0827 = 0;
  coolTime = 0;
  condition = 0;
  defWeapon = 0;
  chestHeight = 0;
  landingHeight = 0;
  rareNameId = 0;
  commonNameId = 0;
  scale = 0;
  wpnScale = 0;
  offsetID = 0;
  collisionId = 0;
  physDef = 0;
  etherDef = 0;
  maxHPMod = 0;
  strengthMod = 0;
  etherMod = 0;
  dexterityMod = 0;
  agilityMod = 0;
  luckMod = 0;
  questRace = 0;
  releaseLock = false;
  footStep = 0;
  footStepEffect = 0;
  kizunaLinkSet = 0;
  normalTalk = 0;
  unk0x084E: Uint8Array = new Uint8Array(2);
  createEventID = 0;
  mountPoint = 0;
  mountObject = 0;
  name: Uint8Array = new Uint8Array(64);
  nameLength = 0;
  commonBladeIndex = 0;
  enableEngageRex = false;
  bladeReleaseStatus = 0;
  isUnselect = 0;
  affinityChartStatus = 0;
  unk0x08A2: Uint8Array = new Uint8Array(2);

  constructor(data?: Uint8Array) {
    if (!data) return;
    if (data.length !== Blade.SIZE)
      throw new Error(`IMPORT Blade: SIZE ALL WRONG!!! got ${data.length}`);
    this.isEnabled = readU16(data, 0x0) === 1;
    this.creator = readU16(data, 0x2);
    this.setDriver = readU16(data, 0x4);
    this.id = readU16(data, 0x6);
    this.bornTime = new ElapseTime(getByteSubArray(data, 0x8, 4));
    this.braveryPoints = readU32(data, 0xc);
    this.braveryLevel = readU32(data, 0x10);
    this.truthPoints = readU32(data, 0x14);
    this.truthLevel = readU32(data, 0x18);
    this.compassionPoints = readU32(data, 0x1c);
    this.compassionLevel = readU32(data, 0x20);
    this.justicePoints = readU32(data, 0x24);
    this.justiceLevel = readU32(data, 0x28);
    this.unk0x002C = getByteSubArray(data, 0x2c, 8);
    this.trustPoints = readU32(data, 0x34);
    this.trustRank = readU32(data, 0x38);
    this.specials = [];
    for (let i = 0; i < 3; i++)
      this.specials.push(new BladeArt(getByteSubArray(data, 0x3c + i * BladeArt.SIZE, BladeArt.SIZE)));
    this.arts = [];
    for (let i = 0; i < 3; i++)
      this.arts.push(new BladeArt(getByteSubArray(data, 0x60 + i * BladeArt.SIZE, BladeArt.SIZE)));
    this.specialLv4ID = readU16(data, 0x84);
    this.specialLv4H = readU16(data, 0x86);
    this.unk0x0088 = getByteSubArray(data, 0x88, 8);
    this.specialLv4AltID = readU16(data, 0x90);
    this.specialLv4AltH = readU16(data, 0x92);
    this.unk0x0094 = getByteSubArray(data, 0x94, 8);
    this.battleSkills = [];
    for (let i = 0; i < 3; i++)
      this.battleSkills.push(
        new BladeSkill(getByteSubArray(data, 0x9c + i * BladeSkill.SIZE, BladeSkill.SIZE)),
      );
    this.fieldSkills = [];
    for (let i = 0; i < 3; i++)
      this.fieldSkills.push(
        new BladeSkill(getByteSubArray(data, 0xae + i * BladeSkill.SIZE, BladeSkill.SIZE)),
      );
    this.extraParts2 = getByteSubArray(data, 0xc0, 4);
    this.bArtsAchieve = [];
    for (let i = 0; i < 3; i++)
      this.bArtsAchieve.push(
        new AchieveInfo(getByteSubArray(data, 0xc4 + i * AchieveInfo.SIZE, AchieveInfo.SIZE)),
      );
    this.bSkillsAchievement = [];
    for (let i = 0; i < 3; i++)
      this.bSkillsAchievement.push(
        new AchieveInfo(getByteSubArray(data, 0x274 + i * AchieveInfo.SIZE, AchieveInfo.SIZE)),
      );
    this.fSkillsAchievement = [];
    for (let i = 0; i < 3; i++)
      this.fSkillsAchievement.push(
        new AchieveInfo(getByteSubArray(data, 0x424 + i * AchieveInfo.SIZE, AchieveInfo.SIZE)),
      );
    this.keyAchievement = new AchieveInfo(getByteSubArray(data, 0x5d4, AchieveInfo.SIZE));
    this.keyReleaseLevel = readU16(data, 0x664);
    this.favoriteCategory0 = readU16(data, 0x666);
    this.favoriteItem0 = readU16(data, 0x668);
    this.favoriteCategory0Unlocked = readU16(data, 0x66a) === 1;
    this.favoriteItem0Unlocked = readU16(data, 0x66c) === 1;
    this.favoriteCategory1 = readU16(data, 0x66e);
    this.favoriteItem1 = readU16(data, 0x670);
    this.favoriteCategory1Unlocked = readU16(data, 0x672) === 1;
    this.favoriteItem1Unlocked = readU16(data, 0x674) === 1;
    this.unk0x0676 = getByteSubArray(data, 0x676, 2);
    this.auxCores = [readU16(data, 0x678), readU16(data, 0x67a), readU16(data, 0x67c)];
    this.unk0x067E = getByteSubArray(data, 0x67e, 2);
    this.auxCoreItemHandles = [];
    for (let i = 0; i < 3; i++)
      this.auxCoreItemHandles.push(new ItemHandle32(getByteSubArray(data, 0x680 + i * 4, 4)));
    this.poppiswap = new PoppiSwapData(getByteSubArray(data, 0x68c, PoppiSwapData.SIZE));
    this.race = data[0x708];
    this.gender = data[0x709];
    this.still = readU16(data, 0x70a);
    this.modelResourceName = new PaddedString16(getByteSubArray(data, 0x70c, PaddedString16.SIZE));
    this.model2Name = new PaddedString16(getByteSubArray(data, 0x720, PaddedString16.SIZE));
    this.motionResourceName = new PaddedString16(getByteSubArray(data, 0x734, PaddedString16.SIZE));
    this.motion2Name = new PaddedString16(getByteSubArray(data, 0x748, PaddedString16.SIZE));
    this.addMotionName = new PaddedString16(getByteSubArray(data, 0x75c, PaddedString16.SIZE));
    this.voiceName = new PaddedString16(getByteSubArray(data, 0x770, PaddedString16.SIZE));
    this.clipEvent = getByteSubArray(data, 0x784, 0x14);
    this.comSE = new PaddedString16(getByteSubArray(data, 0x798, PaddedString16.SIZE));
    this.effectResourceName = new PaddedString16(getByteSubArray(data, 0x7ac, PaddedString16.SIZE));
    this.comVo = new PaddedString16(getByteSubArray(data, 0x7c0, PaddedString16.SIZE));
    this.centerBone = new PaddedString16(getByteSubArray(data, 0x7d4, PaddedString16.SIZE));
    this.camBone = new PaddedString16(getByteSubArray(data, 0x7e8, PaddedString16.SIZE));
    this.seResourceName = new PaddedString32(getByteSubArray(data, 0x7fc, PaddedString32.SIZE));
    this.bladeSize = data[0x820];
    this.weaponType = data[0x821];
    this.orbNum = data[0x822];
    this.element = data[0x823];
    this.personality = data[0x824];
    this.extraParts = data[0x825];
    this.eyeRot = data[0x826];
    this.unk0x0827 = data[0x827];
    this.coolTime = readU16(data, 0x828);
    this.condition = readU16(data, 0x82a);
    this.defWeapon = readU16(data, 0x82c);
    this.chestHeight = readU16(data, 0x82e);
    this.landingHeight = readU16(data, 0x830);
    this.rareNameId = readU16(data, 0x832);
    this.commonNameId = readU16(data, 0x834);
    this.scale = readU16(data, 0x836);
    this.wpnScale = readU16(data, 0x838);
    this.offsetID = readU16(data, 0x83a);
    this.collisionId = readU16(data, 0x83c);
    this.physDef = data[0x83e];
    this.etherDef = data[0x83f];
    this.maxHPMod = data[0x840];
    this.strengthMod = data[0x841];
    this.etherMod = data[0x842];
    this.dexterityMod = data[0x843];
    this.agilityMod = data[0x844];
    this.luckMod = data[0x845];
    this.questRace = data[0x846];
    this.releaseLock = data[0x847] === 1;
    this.footStep = data[0x848];
    this.footStepEffect = data[0x849];
    this.kizunaLinkSet = readU16(data, 0x84a);
    this.normalTalk = readU16(data, 0x84c);
    this.unk0x084E = getByteSubArray(data, 0x84e, 2);
    this.createEventID = readU32(data, 0x850);
    this.mountPoint = readU16(data, 0x854);
    this.mountObject = readU16(data, 0x856);
    this.name = getByteSubArray(data, 0x858, 64);
    this.nameLength = readU32(data, 0x898);
    this.commonBladeIndex = readI16(data, 0x89c);
    this.enableEngageRex = data[0x89e] === 1;
    this.bladeReleaseStatus = data[0x89f];
    this.isUnselect = data[0x8a0];
    this.affinityChartStatus = data[0x8a1];
    this.unk0x08A2 = getByteSubArray(data, 0x8a2, 2);
  }

  toRawData(): Uint8Array {
    const chunks: Uint8Array[] = [
      writeU16(this.isEnabled ? 1 : 0),
      writeU16(this.creator),
      writeU16(this.setDriver),
      writeU16(this.id),
      this.bornTime.toRawData(),
      writeU32(this.braveryPoints),
      writeU32(this.braveryLevel),
      writeU32(this.truthPoints),
      writeU32(this.truthLevel),
      writeU32(this.compassionPoints),
      writeU32(this.compassionLevel),
      writeU32(this.justicePoints),
      writeU32(this.justiceLevel),
      this.unk0x002C,
      writeU32(this.trustPoints),
      writeU32(this.trustRank),
    ];
    for (const b of this.specials) chunks.push(b.toRawData());
    for (const b of this.arts) chunks.push(b.toRawData());
    chunks.push(
      writeU16(this.specialLv4ID),
      writeU16(this.specialLv4H),
      this.unk0x0088,
      writeU16(this.specialLv4AltID),
      writeU16(this.specialLv4AltH),
      this.unk0x0094,
    );
    for (const s of this.battleSkills) chunks.push(s.toRawData());
    for (const s of this.fieldSkills) chunks.push(s.toRawData());
    chunks.push(this.extraParts2);
    for (const a of this.bArtsAchieve) chunks.push(a.toRawData());
    for (const a of this.bSkillsAchievement) chunks.push(a.toRawData());
    for (const a of this.fSkillsAchievement) chunks.push(a.toRawData());
    chunks.push(
      this.keyAchievement.toRawData(),
      writeU16(this.keyReleaseLevel),
      writeU16(this.favoriteCategory0),
      writeU16(this.favoriteItem0),
      writeU16(this.favoriteCategory0Unlocked ? 1 : 0),
      writeU16(this.favoriteItem0Unlocked ? 1 : 0),
      writeU16(this.favoriteCategory1),
      writeU16(this.favoriteItem1),
      writeU16(this.favoriteCategory1Unlocked ? 1 : 0),
      writeU16(this.favoriteItem1Unlocked ? 1 : 0),
      this.unk0x0676,
      writeU16(this.auxCores[0]),
      writeU16(this.auxCores[1]),
      writeU16(this.auxCores[2]),
      this.unk0x067E,
    );
    for (const h of this.auxCoreItemHandles) chunks.push(h.toRawData());
    chunks.push(
      this.poppiswap.toRawData(),
      new Uint8Array([this.race, this.gender]),
      writeU16(this.still),
      this.modelResourceName.toRawData(),
      this.model2Name.toRawData(),
      this.motionResourceName.toRawData(),
      this.motion2Name.toRawData(),
      this.addMotionName.toRawData(),
      this.voiceName.toRawData(),
      this.clipEvent,
      this.comSE.toRawData(),
      this.effectResourceName.toRawData(),
      this.comVo.toRawData(),
      this.centerBone.toRawData(),
      this.camBone.toRawData(),
      this.seResourceName.toRawData(),
      new Uint8Array([
        this.bladeSize,
        this.weaponType,
        this.orbNum,
        this.element,
        this.personality,
        this.extraParts,
        this.eyeRot,
        this.unk0x0827,
      ]),
      writeU16(this.coolTime),
      writeU16(this.condition),
      writeU16(this.defWeapon),
      writeU16(this.chestHeight),
      writeU16(this.landingHeight),
      writeU16(this.rareNameId),
      writeU16(this.commonNameId),
      writeU16(this.scale),
      writeU16(this.wpnScale),
      writeU16(this.offsetID),
      writeU16(this.collisionId),
      new Uint8Array([
        this.physDef,
        this.etherDef,
        this.maxHPMod,
        this.strengthMod,
        this.etherMod,
        this.dexterityMod,
        this.agilityMod,
        this.luckMod,
        this.questRace,
        this.releaseLock ? 1 : 0,
        this.footStep,
        this.footStepEffect,
      ]),
      writeU16(this.kizunaLinkSet),
      writeU16(this.normalTalk),
      this.unk0x084E,
      writeU32(this.createEventID),
      writeU16(this.mountPoint),
      writeU16(this.mountObject),
      this.name,
      writeU32(this.nameLength),
      writeI16(this.commonBladeIndex),
      new Uint8Array([
        this.enableEngageRex ? 1 : 0,
        this.bladeReleaseStatus,
        this.isUnselect,
        this.affinityChartStatus,
      ]),
      this.unk0x08A2,
    );
    const out = concatBytes(chunks);
    if (out.length !== Blade.SIZE)
      throw new Error(`Blade: SIZE ALL WRONG!!! got ${out.length}`);
    return out;
  }

  exportAffinityChart(): Uint8Array {
    const chunks: Uint8Array[] = [];
    for (const a of this.bArtsAchieve) chunks.push(a.toRawData());
    for (const a of this.bSkillsAchievement) chunks.push(a.toRawData());
    for (const a of this.fSkillsAchievement) chunks.push(a.toRawData());
    chunks.push(this.keyAchievement.toRawData());
    const out = concatBytes(chunks);
    if (out.length !== Blade.AFF_CHART_SIZE)
      throw new Error(`EXPORT Blade Affinity Chart: SIZE ALL WRONG!!! got ${out.length}`);
    return out;
  }

  importAffinityChart(data: Uint8Array): void {
    if (data.length !== Blade.AFF_CHART_SIZE)
      throw new Error(`IMPORT Blade Affinity Chart: SIZE ALL WRONG!!! got ${data.length}`);
    this.bArtsAchieve = [];
    for (let i = 0; i < 3; i++)
      this.bArtsAchieve.push(new AchieveInfo(getByteSubArray(data, 0x0 + i * AchieveInfo.SIZE, AchieveInfo.SIZE)));
    this.bSkillsAchievement = [];
    for (let i = 0; i < 3; i++)
      this.bSkillsAchievement.push(
        new AchieveInfo(getByteSubArray(data, 0x90 * 3 + i * AchieveInfo.SIZE, AchieveInfo.SIZE)),
      );
    this.fSkillsAchievement = [];
    for (let i = 0; i < 3; i++)
      this.fSkillsAchievement.push(
        new AchieveInfo(getByteSubArray(data, 0x90 * 6 + i * AchieveInfo.SIZE, AchieveInfo.SIZE)),
      );
    this.keyAchievement = new AchieveInfo(getByteSubArray(data, 0x90 * 9, AchieveInfo.SIZE));
  }
}
