export interface SaveTemplate {
  file: string;
  name: string;
  description: string;
}

export const SAVE_TEMPLATES: SaveTemplate[] = [
  {
    file: 'templates/bf2savefile-3.0.0.sav',
    name: '本体 3.0.0 存档（真实存档参考）',
    description: 'bf2savefile.sav · 本体 1.5.0+ 布局，未压缩，1,207,696 字节',
  },
  {
    file: 'templates/irasavefile-3.0.0.sav',
    name: '伊拉 3.0.0 存档（真实存档参考）',
    description: 'irasavefile.sav · 黄金之国伊拉，CMP 头 + zlib 压缩，62,924 字节',
  },
  {
    file: 'templates/sample-base.sav',
    name: '本体旧版示例（pre-1.5.0）',
    description: '合成示例存档，用于查看旧版 0x1176A0 布局',
  },
  {
    file: 'templates/sample-base150.sav',
    name: '本体 1.5.0+ 示例',
    description: '合成示例存档，1.5.0+ 0x126D90 布局',
  },
  {
    file: 'templates/sample-ira.sav',
    name: '伊拉示例',
    description: '合成示例存档，伊拉 0x137B10 布局（未压缩）',
  },
];
