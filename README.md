# XC2 存档编辑器 — 网页版

[简体中文](README.md) | [English](README.en.md)

**XC2SaveNETThingy** 的浏览器移植版，支持《异度神剑 2》本体与《黄金之国伊拉》DLC 存档编辑。  
所有处理均在本地浏览器内完成，存档不会上传到任何服务器。

在线地址：<https://davion2017.github.io/xb2-save-editor/>

## 快速开始

```bash
npm install
npm run dev        # 启动 Vite 开发服务器
npm run build      # 类型检查 + 生产构建 -> apps/editor/dist
npm run preview    # 预览生产构建
```

`apps/editor/dist` 可部署到任意静态托管（GitHub Pages、Cloudflare Pages、Netlify 等）。
所有资源使用相对路径（`base: './'`），部署在子路径下也可正常运行。

## 功能特性

### 存档格式

- 本体 1.5.0 之前（`0x1176A0` 字节）
- 本体 1.5.0+（含 3.0.0，`0x126D90` 字节）
- 伊拉 ~ 黄金之国（`0x137B10` 字节）
- 支持压缩存档（16 字节 `CMP_HEADER` + zlib）与未压缩存档
- 默认导出未压缩存档（与原版编辑器一致），可勾选「压缩输出」
- 按类型自动使用 `bf2savefile.sav` / `irasavefile.sav` 文件名导出

### 默认存档模板

项目内置 5 个存档模板（`apps/editor/public/templates/`，构建时复制到 `dist/templates/`）：

| 文件 | 说明 |
|---|---|
| `bf2savefile-3.0.0.sav` | 真实本体 3.0.0 存档参考（1.5.0+ 布局，未压缩） |
| `irasavefile-3.0.0.sav` | 真实伊拉 3.0.0 存档参考（CMP 头 + zlib 压缩） |
| `sample-base.sav` | 合成示例：本体 1.5.0 之前布局 |
| `sample-base150.sav` | 合成示例：本体 1.5.0+ 布局 |
| `sample-ira.sav` | 合成示例：伊拉布局 |

可在首页「默认存档模板」卡片点击加载，或通过顶部「加载模板」下拉框随时切换。

### 编辑功能

界面采用紧凑居中布局，可搜索下拉框支持关键词筛选、滚动和自动上下展开。

- **杂项**：金钱、以太结晶、时间、任务、内容版本、队伍成员/队长（角色名下拉）、原始未知字段
- **角色**：
  - 基本信息、装备异刃（按名称搜索下拉，带稀有度后缀）、能力值、想法、成长
  - 技能、角色战技（仅显示当前角色可用战技，可按武器类型筛选和搜索）、武器、饰品与收纳包
  - 1.5.0+ 与伊拉扩展数据、未知原始字段
- **异刃**：
  - 主要、必杀技、战技、技能、Poppiswap、牵绊圆环、资源数据、其他、未知
  - 牵绊圆环显示节点名称、效果描述和获得条件，原始 ID 字段仍可编辑
  - 稀有度按 `xenoblade2-mirror`「异刃」页面分类标注：`（史诗）`、`（稀有）`、`（扩展票）`、`（伊拉）`、`（NS2）`、`（普通）`
  - 支持读取存档内 UTF-8 异刃名（伊拉剧情异刃可正确显示）
- **道具**：
  - 18 个道具箱与序列号
  - 道具名称支持可搜索下拉选择、按 ID/名称/序列号搜索、点击表头排序
  - 批量设置当前类型道具数量（可自定义，默认 1023）、添加道具、批量添加当前类型中缺失的道具（可自定义数量）
- **游戏标志**：1/2/4/8/16/32 位标志，中文名称、筛选与分页
- **地图、佣兵团、Tiger! Tiger!、事件**
- **原始数据**：十六进制查看器，支持按偏移跳转与分页

### 中文数据

- 界面为简体中文，顶部可切换数据语言：中文 / English（默认中文，缺失时回退英文）
- 全部主要数据表已 100% 汉化：道具、武器、武器类型、角色、稀有/普通异刃、必杀技、必杀技 Lv4、异刃武技、战斗技能、场景技能、角色战技、角色技能、喜好类别、游戏标志、属性
- 中文名称来源：
  - 官方中文 BDAT 数据表：`https://xenoblade.github.io/xb2_cn/bdat/`（`tools/import-cn-from-bdat.mjs`）
  - `xenoblade2.cn` 离线镜像补充（`tools/import-cn-from-mirror.mjs`）
- 运行 `npm run import-cn` 可重新生成 `XC2Data.db` 与 `core/src/data/tables.json`（导入脚本需要原版 XC2SaveNETThingy 的 `XC2Data.db` 和镜像目录位于本仓库同级目录）

## 目录结构

```
.
├─ core/                    # @xc2/core — 无框架依赖的 TS 存档核心库
│  ├─ src/binary.ts         # 小端读写、PaddedString、Vec3、RealTime、GameTime、ItemHandle 等
│  ├─ src/save/             # items / driver / blade / misc / xc2save（32 个存档对象 + zlib 层）
│  ├─ src/data/             # 生成的 tables.json + XC2Data 查询方法
│  └─ test/                 # Vitest 往返 / 编辑 / 数据测试
├─ apps/editor/             # React + Vite 界面
│  └─ public/templates/     # 默认存档模板
└─ tools/
   ├─ gen-data.mjs          # XC2Data.db -> tables.json
   ├─ import-cn-*.mjs       # 中文数据导入
   ├─ gen-affinity.mjs      # 从镜像生成牵绊圆环名称/描述数据
   ├─ make-fixtures.ts      # 生成测试用合成存档
   ├─ verify-real.ts        # 真实存档逐字节往返校验
   └─ e2e.ts                # 无头浏览器端到端测试（Playwright）
```

## 测试

```bash
npm test          # 核心单元测试：三种格式逐字节往返、压缩往返、编辑持久化、数据表
npm run e2e       # 生成测试存档，启动 vite preview，用无头 Chromium 验证
                  # 加载/编辑/下载/校验本体、压缩、1.5.0+、伊拉存档
npm run test:all  # 单元测试 + 生产构建 + 端到端测试
```

端到端测试默认从本地 Playwright 缓存查找 Chromium headless shell，可通过 `CHROMIUM_PATH` 指定其他路径。
设置 `REAL_SAVE_DIR=<目录>` 后，`npm run e2e` 还会在浏览器中加载并重新导出真实
`bf2savefile.sav` / `irasavefile.sav`，校验逐字节一致。

真实存档校验：

```bash
npx tsx tools/verify-real.ts /path/to/bf2savefile.sav /path/to/irasavefile.sav
```

## 移植说明

- 核心库保留原版固定偏移布局，并按原顺序序列化所有对象，未修改的字节可逐字节保留。
  单元测试对填充伪随机数据的合成存档断言 `serialize(deserialize(input))` 与输入逐字节相等
  （仅规范化原版编辑器本身按布尔值处理的字段和浮点 NaN 载荷）。
- 异刃资源名等 `PaddedString` 字段在未编辑时保留原始尾部垃圾字节；原 C# 编辑器每次保存都会将其清零。
- 已使用真实游戏 **3.0.0** 存档验证（本体 `0x126D90` 布局与伊拉压缩存档）：
  所有角色/异刃/道具 ID 均可解析，内容版本为 `[2, 5, 4, 2, 16]`，未修改存档导出逐字节一致。
- 压缩使用 `pako`（zlib）替代原版 `ZLIB.dll`，16 字节 `CMP_HEADER` 前缀保持不变。
- 修正了原版 C# 的两处截断问题：`Item.unk2` 写回第 31 位（原版写到第 30 位），
  `Blade.createEventID` / `Blade.nameLength` 保留完整 32 位。
- 纯前端实现，无服务器或原生依赖；`XC2Data.db` 已转换为 JSON 数据表。

## 部署

当前 `pages` 分支包含已构建的 GitHub Pages 部署文件（`index.html`、`assets/`、`templates/`、`.nojekyll`）。
在 GitHub 仓库 **Settings → Pages** 中选择 **Deploy from a branch**，分支选择 `pages`、目录选择 `/ (root)` 即可。
