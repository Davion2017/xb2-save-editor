import pako from 'pako';
import {
  IXC2SaveObject,
  RealTime,
  Vec3,
  GameTime,
  ElapseTime,
  concatBytes,
  getByteSubArray,
  readF32,
  readU16,
  readU32,
  readU64,
  writeF32,
  writeU16,
  writeU32,
  writeU64,
  bytesEqual,
} from '../binary';
import { Driver, Driver150Ext, DriverIra, DriverIraExt } from './driver';
import { Blade } from './blade';
import { ItemBox } from './items';
import {
  Event,
  FlagData,
  MapData,
  MercGroup,
  MercGroupPreset,
  XC2Party,
  TaskAchieve,
  TigerTigerData,
  WeatherInfo,
} from './misc';

const CMP_HEADER = new Uint8Array([
  0x7e, 0xc0, 0xe2, 0xc9, 0x45, 0x98, 0xce, 0x03, 0xa7, 0x98, 0xf1, 0x33, 0x6a, 0xe7, 0x25, 0x80,
]);

export class XC2Save implements IXC2SaveObject {
  static readonly SIZE: number = 0x1176a0;
  static readonly CORRECT_MAGIC = new Uint8Array([0x5b, 0xa1, 0x03, 0x00]);
  static readonly COMMON_BLADE_IDS_COUNT = 192;
  static readonly QUEST_ID_COUNT = 256;
  static readonly CONTENT_VERSION_COUNT = 5;

  magic: Uint8Array = new Uint8Array(4);
  unk0x000004: Uint8Array = new Uint8Array(4);
  timeSaved: RealTime = new RealTime();
  money = 0;
  lastVisitedLandmarkMapJumpId = 0;
  unk0x000018: Uint8Array = new Uint8Array(8);
  lastVisitedLandmarkMapPosition: Vec3 = new Vec3();
  unk0x00002C: Uint8Array = new Uint8Array(4);
  landmarkRotY = 0;
  timeIsStopped = false;
  chapterSaveScenarioFlag = 0;
  chapterSaveEventId = 0;
  unk0x00003A: Uint8Array = new Uint8Array(2);
  drivers: Driver[] = [];
  blades: Blade[] = [];
  party: XC2Party = new XC2Party();
  itemBox: ItemBox = new ItemBox();
  flags: FlagData = new FlagData();
  scenarioQuest = 0;
  currentQuest = 0;
  unk0x1097FC: Uint8Array = new Uint8Array(4);
  map: MapData = new MapData();
  unk0x1098C4: Uint8Array = new Uint8Array(12);
  currentInGameTime: GameTime = new GameTime();
  playTime: ElapseTime = new ElapseTime();
  mercGroup1: MercGroup = new MercGroup();
  mercGroup2: MercGroup = new MercGroup();
  mercGroup3: MercGroup = new MercGroup();
  mercGroupCount = 0n;
  mercGroupPresets: MercGroupPreset[] = [];
  commonBladeIDs: number[] = [];
  playerCameraDistance = 0;
  gameClearCount = 0;
  achievementTasks: TaskAchieve[] = [];
  achievementTasksCount = 0n;
  questIDs: number[] = [];
  questCount = 0;
  weather: WeatherInfo[] = [];
  etherCrystals = 0;
  moveDistance = 0;
  moveDistanceB = 0;
  assurePoint = 0;
  assureCount = 0;
  rareBladeAppearType = 0;
  unk0x10AD62: Uint8Array = new Uint8Array(2);
  coinCount = 0;
  savedEnemyHp: number[] = [0, 0, 0];
  unk0x10AD74: Uint8Array = new Uint8Array(4);
  time2: RealTime = new RealTime();
  cameraHeight = 0;
  tigerTiger: TigerTigerData = new TigerTigerData();
  cameraYaw = 0;
  cameraPitch = 0;
  cameraFreeMode = 0;
  aegisIsMythra = false;
  autoEventAfterLoad = 0;
  isCollectFlagNewVersion = false;
  isEndGameSave = false;
  cameraSide = 0;
  unk0x10AE93 = 0;
  events: Event[] = [];
  eventsCount = 0;
  unk0x1171E8: Uint8Array = new Uint8Array(404);
  contentVersions: number[] = [];
  unk0x117390: Uint8Array = new Uint8Array(784);

  constructor(data?: Uint8Array) {
    if (!data) return;
    this.magic = getByteSubArray(data, 0x0, 4);
    this.unk0x000004 = getByteSubArray(data, 0x4, 4);
    this.timeSaved = new RealTime(getByteSubArray(data, 0x8, RealTime.SIZE));
    this.money = readU32(data, 0x10);
    this.lastVisitedLandmarkMapJumpId = readU32(data, 0x14);
    this.unk0x000018 = getByteSubArray(data, 0x18, 8);
    this.lastVisitedLandmarkMapPosition = Vec3.fromBytes(getByteSubArray(data, 0x20, Vec3.SIZE));
    this.unk0x00002C = getByteSubArray(data, 0x2c, 4);
    this.landmarkRotY = readF32(data, 0x30);
    this.timeIsStopped = readU16(data, 0x34) === 1;
    this.chapterSaveScenarioFlag = readU16(data, 0x36);
    this.chapterSaveEventId = readU16(data, 0x38);
    this.unk0x00003A = getByteSubArray(data, 0x3a, 2);

    this.drivers = [];
    for (let i = 0; i < 16; i++)
      this.drivers.push(
        new Driver(getByteSubArray(data, 0x3c + i * Driver.SIZE, Driver.SIZE)),
      );

    this.blades = [];
    for (let i = 0; i < 422; i++)
      this.blades.push(
        new Blade(getByteSubArray(data, 0x5a3c + i * Blade.SIZE, Blade.SIZE)),
      );

    this.party = new XC2Party(getByteSubArray(data, 0xe9894, XC2Party.SIZE));
    this.itemBox = new ItemBox(getByteSubArray(data, 0xe98e8, ItemBox.SIZE));
    this.flags = new FlagData(getByteSubArray(data, 0xfbbd4, 0xdc20));
    this.scenarioQuest = readU32(data, 0x1097f4);
    this.currentQuest = readU32(data, 0x1097f8);
    this.unk0x1097FC = getByteSubArray(data, 0x1097fc, 4);
    this.map = new MapData(getByteSubArray(data, 0x109800, MapData.SIZE));
    this.unk0x1098C4 = getByteSubArray(data, 0x1098c4, 12);
    this.currentInGameTime = new GameTime(getByteSubArray(data, 0x1098d0, GameTime.SIZE));
    this.playTime = new ElapseTime(getByteSubArray(data, 0x1098d4, ElapseTime.SIZE));
    this.mercGroup1 = new MercGroup(getByteSubArray(data, 0x1098d8, MercGroup.SIZE));
    this.mercGroup2 = new MercGroup(getByteSubArray(data, 0x109900, MercGroup.SIZE));
    this.mercGroup3 = new MercGroup(getByteSubArray(data, 0x109928, MercGroup.SIZE));
    this.mercGroupCount = readU64(data, 0x109950);
    this.mercGroupPresets = [];
    for (let i = 0; i < 8; i++)
      this.mercGroupPresets.push(
        new MercGroupPreset(
          getByteSubArray(data, 0x109958 + i * MercGroupPreset.SIZE, MercGroupPreset.SIZE),
        ),
      );
    this.commonBladeIDs = [];
    for (let i = 0; i < XC2Save.COMMON_BLADE_IDS_COUNT; i++)
      this.commonBladeIDs.push(readU16(data, 0x1099b8 + i * 2));
    this.playerCameraDistance = readF32(data, 0x109b38);
    this.gameClearCount = readU32(data, 0x109b3c);
    this.achievementTasks = [];
    for (let i = 0; i < 128; i++)
      this.achievementTasks.push(
        new TaskAchieve(
          getByteSubArray(data, 0x109b40 + i * TaskAchieve.SIZE, TaskAchieve.SIZE),
        ),
      );
    this.achievementTasksCount = readU64(data, 0x10a140);
    this.questIDs = [];
    for (let i = 0; i < XC2Save.QUEST_ID_COUNT; i++)
      this.questIDs.push(readU32(data, 0x10a148 + i * 4));
    this.questCount = readU32(data, 0x10a548);
    this.weather = [];
    for (let i = 0; i < 64; i++)
      this.weather.push(
        new WeatherInfo(getByteSubArray(data, 0x10a54c + i * WeatherInfo.SIZE, WeatherInfo.SIZE)),
      );
    this.etherCrystals = readU32(data, 0x10ad4c);
    this.moveDistance = readF32(data, 0x10ad50);
    this.moveDistanceB = readF32(data, 0x10ad54);
    this.assurePoint = readU32(data, 0x10ad58);
    this.assureCount = readU32(data, 0x10ad5c);
    this.rareBladeAppearType = readU16(data, 0x10ad60);
    this.unk0x10AD62 = getByteSubArray(data, 0x10ad62, 2);
    this.coinCount = readU32(data, 0x10ad64);
    this.savedEnemyHp = [];
    for (let i = 0; i < 3; i++) this.savedEnemyHp.push(readU32(data, 0x10ad68 + i * 4));
    this.unk0x10AD74 = getByteSubArray(data, 0x10ad74, 4);
    this.time2 = new RealTime(getByteSubArray(data, 0x10ad78, RealTime.SIZE));
    this.cameraHeight = readF32(data, 0x10ad80);
    this.tigerTiger = new TigerTigerData(
      getByteSubArray(data, 0x10ad84, TigerTigerData.SIZE),
    );
    this.cameraYaw = readF32(data, 0x10ae84);
    this.cameraPitch = readF32(data, 0x10ae88);
    this.cameraFreeMode = data[0x10ae8c];
    this.aegisIsMythra = data[0x10ae8d] === 1;
    this.autoEventAfterLoad = readU16(data, 0x10ae8e);
    this.isCollectFlagNewVersion = data[0x10ae90] === 1;
    this.isEndGameSave = data[0x10ae91] === 1;
    this.cameraSide = data[0x10ae92];
    this.unk0x10AE93 = data[0x10ae93];
    this.events = [];
    for (let i = 0; i < 500; i++)
      this.events.push(new Event(getByteSubArray(data, 0x10ae94 + i * Event.SIZE, Event.SIZE)));
    this.eventsCount = readU32(data, 0x1171e4);
    this.unk0x1171E8 = getByteSubArray(data, 0x1171e8, 404);
    this.contentVersions = [];
    for (let i = 0; i < XC2Save.CONTENT_VERSION_COUNT; i++)
      this.contentVersions.push(readU32(data, 0x11737c + i * 4));
    this.unk0x117390 = getByteSubArray(data, 0x117390, 784);
  }

  toRawData(): Uint8Array {
    const chunks: Uint8Array[] = [
      this.magic,
      this.unk0x000004,
      this.timeSaved.toRawData(),
      writeU32(this.money),
      writeU32(this.lastVisitedLandmarkMapJumpId),
      this.unk0x000018,
      this.lastVisitedLandmarkMapPosition.toRawData(),
      this.unk0x00002C,
      writeF32(this.landmarkRotY),
      writeU16(this.timeIsStopped ? 1 : 0),
      writeU16(this.chapterSaveScenarioFlag),
      writeU16(this.chapterSaveEventId),
      this.unk0x00003A,
    ];
    for (const d of this.drivers) chunks.push(d.toRawData());
    for (const b of this.blades) chunks.push(b.toRawData());
    chunks.push(
      this.party.toRawData(),
      this.itemBox.toRawData(),
      this.flags.toRawData(),
      writeU32(this.scenarioQuest),
      writeU32(this.currentQuest),
      this.unk0x1097FC,
      this.map.toRawData(),
      this.unk0x1098C4,
      this.currentInGameTime.toRawData(),
      this.playTime.toRawData(),
      this.mercGroup1.toRawData(),
      this.mercGroup2.toRawData(),
      this.mercGroup3.toRawData(),
      writeU64(this.mercGroupCount),
    );
    for (const p of this.mercGroupPresets) chunks.push(p.toRawData());
    for (const id of this.commonBladeIDs) chunks.push(writeU16(id));
    chunks.push(writeF32(this.playerCameraDistance), writeU32(this.gameClearCount));
    for (const t of this.achievementTasks) chunks.push(t.toRawData());
    chunks.push(writeU64(this.achievementTasksCount));
    for (const q of this.questIDs) chunks.push(writeU32(q));
    chunks.push(writeU32(this.questCount));
    for (const w of this.weather) chunks.push(w.toRawData());
    chunks.push(
      writeU32(this.etherCrystals),
      writeF32(this.moveDistance),
      writeF32(this.moveDistanceB),
      writeU32(this.assurePoint),
      writeU32(this.assureCount),
      writeU16(this.rareBladeAppearType),
      this.unk0x10AD62,
      writeU32(this.coinCount),
    );
    for (const h of this.savedEnemyHp) chunks.push(writeU32(h));
    chunks.push(
      this.unk0x10AD74,
      this.time2.toRawData(),
      writeF32(this.cameraHeight),
      this.tigerTiger.toRawData(),
      writeF32(this.cameraYaw),
      writeF32(this.cameraPitch),
      new Uint8Array([
        this.cameraFreeMode,
        this.aegisIsMythra ? 1 : 0,
      ]),
      writeU16(this.autoEventAfterLoad),
      new Uint8Array([
        this.isCollectFlagNewVersion ? 1 : 0,
        this.isEndGameSave ? 1 : 0,
        this.cameraSide,
        this.unk0x10AE93,
      ]),
    );
    for (const e of this.events) chunks.push(e.toRawData());
    chunks.push(writeU32(this.eventsCount), this.unk0x1171E8);
    for (const v of this.contentVersions) chunks.push(writeU32(v));
    chunks.push(this.unk0x117390);
    const out = concatBytes(chunks);
    if (out.length !== XC2Save.SIZE)
      throw new Error(`XC2Save: SIZE ALL WRONG!!! expected ${XC2Save.SIZE} got ${out.length}`);
    return out;
  }
}

export class XC2Save150 extends XC2Save {
  static override readonly SIZE: number = 0x126d90;
  static readonly DRIVER150EXTS_COUNT = 16;
  driver150Exts: Driver150Ext[] = [];
  unk0x11A8DC: Uint8Array = new Uint8Array(0xc4b4);

  constructor(data?: Uint8Array) {
    super(data);
    if (!data) return;
    this.driver150Exts = [];
    for (let i = 0; i < 16; i++) {
      const ext = new Driver150Ext(
        getByteSubArray(data, 0x11769c + i * Driver150Ext.SIZE, Driver150Ext.SIZE),
      );
      this.driver150Exts.push(ext);
      this.drivers[i].weapons.push(...ext.weapons150);
      this.drivers[i].driverArtLevels.push(...ext.driverArtLevels150);
    }
    this.unk0x11A8DC = getByteSubArray(data, 0x11a8dc, 0xc4b4);
  }

  override toRawData(): Uint8Array {
    const base = this.toBaseRawData();
    // Mirrors C#: result.RemoveRange(0x11769C, 4)
    const trimmed = concatBytes([base.subarray(0, 0x11769c), base.subarray(0x1176a0)]);
    for (let i = 0; i < this.drivers.length; i++) {
      this.driver150Exts[i].weapons150 = this.drivers[i].weapons.slice(
        Driver.WEAPONS_COUNT,
        Driver.WEAPONS_COUNT + Driver150Ext.WEAPONS_COUNT,
      );
      this.driver150Exts[i].driverArtLevels150 = this.drivers[i].driverArtLevels.slice(
        Driver.DRIVER_ARTS_COUNT,
        Driver.DRIVER_ARTS_COUNT + Driver150Ext.DRIVER_ARTS_COUNT,
      );
    }
    const chunks: Uint8Array[] = [trimmed];
    for (const ext of this.driver150Exts) chunks.push(ext.toRawData());
    chunks.push(this.unk0x11A8DC);
    const out = concatBytes(chunks);
    if (out.length !== XC2Save150.SIZE)
      throw new Error(`XC2Save150: SIZE ALL WRONG!!! got ${out.length}`);
    return out;
  }

  /** Calls XC2Save.prototype.toRawData without dynamic dispatch to this class. */
  protected toBaseRawData(): Uint8Array {
    return XC2Save.prototype.toRawData.call(this);
  }
}

export class XC2SaveIra extends XC2Save150 {
  static override readonly SIZE: number = 0x137b10;
  driversIra: DriverIra[] = [];
  driverIraExts: DriverIraExt[] = [];
  unk0x137A90: Uint8Array = new Uint8Array(0x80);

  constructor(data?: Uint8Array) {
    super(data);
    if (!data) return;
    this.driversIra = [];
    for (let i = 0; i < 16; i++)
      this.driversIra.push(
        new DriverIra(getByteSubArray(data, 0x126d90 + i * DriverIra.SIZE, DriverIra.SIZE)),
      );
    this.driverIraExts = [];
    for (let i = 0; i < this.driver150Exts.length; i++) {
      const ext = new DriverIraExt(
        getByteSubArray(data, 0x134850 + i * DriverIraExt.SIZE, DriverIraExt.SIZE),
      );
      this.driverIraExts.push(ext);
      this.driversIra[i].weapons.push(...ext.weaponsIra);
      this.driversIra[i].driverArtLevels.push(...ext.driverArtLevelsIra);
    }
    this.unk0x137A90 = getByteSubArray(data, 0x137a90, 0x80);
  }

  override toRawData(): Uint8Array {
    const base = this.to150RawData();
    const chunks: Uint8Array[] = [base];
    for (const d of this.driversIra) chunks.push(d.toRawData());
    for (let i = 0; i < this.driversIra.length; i++) {
      this.driverIraExts[i].weaponsIra = this.driversIra[i].weapons.slice(
        Driver.WEAPONS_COUNT,
        Driver.WEAPONS_COUNT + DriverIraExt.WEAPONS_COUNT,
      );
      this.driverIraExts[i].driverArtLevelsIra = this.driversIra[i].driverArtLevels.slice(
        Driver.DRIVER_ARTS_COUNT,
        Driver.DRIVER_ARTS_COUNT + DriverIraExt.DRIVER_ARTS_COUNT,
      );
    }
    for (const ext of this.driverIraExts) chunks.push(ext.toRawData());
    chunks.push(this.unk0x137A90);
    return concatBytes(chunks);
  }

  protected to150RawData(): Uint8Array {
    return XC2Save150.prototype.toRawData.call(this);
  }
}

export class XC2SaveSerialization {
  static deserialize(data: Uint8Array): XC2Save {
    if (bytesEqual(getByteSubArray(data, 0, CMP_HEADER.length), CMP_HEADER)) {
      data = XC2SaveSerialization.decompress(data);
    }
    const magic = getByteSubArray(data, 0, 4);
    if (!bytesEqual(magic, XC2Save.CORRECT_MAGIC)) {
      const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).toUpperCase().padStart(2, '0')).join('');
      throw new Error(
        '错误：给定数据的 Magic 值不正确！\n\n' +
          `期望的 Magic 值：${hex(XC2Save.CORRECT_MAGIC)}\n` +
          `实际的 Magic 值：${hex(magic)}\n\n` +
          '这很可能不是有效的《异度神剑 2》存档文件！',
      );
    }
    switch (data.length) {
      case XC2Save.SIZE:
        return new XC2Save(data);
      case XC2Save150.SIZE:
        return new XC2Save150(data);
      case XC2SaveIra.SIZE:
        return new XC2SaveIra(data);
      default:
        throw new Error(
          '给定存档数据的大小不正确！\n\n' +
            '期望大小：\n' +
            `0x${XC2Save.SIZE.toString(16).toUpperCase()}（旧版本体存档）\n` +
            `0x${XC2Save150.SIZE.toString(16).toUpperCase()}（1.5.0+ 本体存档）\n` +
            `0x${XC2SaveIra.SIZE.toString(16).toUpperCase()}（伊拉 DLC 存档）\n\n` +
            `实际大小：0x${data.length.toString(16).toUpperCase()}`,
        );
    }
  }

  static serialize(save: XC2Save, compress = false): Uint8Array {
    const raw = save.toRawData();
    if (compress) return XC2SaveSerialization.compress(raw);
    return raw;
  }

  static isCompressed(data: Uint8Array): boolean {
    return data.length >= CMP_HEADER.length && bytesEqual(data.subarray(0, CMP_HEADER.length), CMP_HEADER);
  }

  static decompress(data: Uint8Array): Uint8Array {
    return pako.inflate(data.subarray(CMP_HEADER.length));
  }

  static compress(data: Uint8Array): Uint8Array {
    return concatBytes([CMP_HEADER, pako.deflate(data)]);
  }
}

export function isXC2Save150(save: XC2Save): save is XC2Save150 {
  return save instanceof XC2Save150;
}
export function isXC2SaveIra(save: XC2Save): save is XC2SaveIra {
  return save instanceof XC2SaveIra;
}
