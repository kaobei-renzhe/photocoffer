# 项目上下文 · 存照（Photocoffer）

> 本文件是 SDD 工程的入口上下文。任何施工开始前先读本文件、`constitution.md` 与相关能力域 `specs/*/spec.md`。
> 建立日期：2026-11-29。

---

## ① 身份与技术栈

| 项 | 事实 |
| --- | --- |
| 产品名 | 存照（Photocoffer）——本地优先的图片素材库：照片、相机与文字都归在这里 |
| 版本 | 0.7.0（`package.json`） |
| 壳 | Electron 45 + electron-vite 6 + electron-builder 26 |
| 界面 | React 19 + TypeScript 7 + Tailwind CSS 4 |
| 数据 | SQLite（`better-sqlite3` 13），结构化版本 `CURRENT_SCHEMA = 9`（`src/main/db.ts`） |
| 检索 | FTS5 trigram 虚表 + 触发器；语义向量用本地 ONNX（CLIP） |
| 测试 | Vitest；基线 **38 文件 / 240 测试全绿**（2026-11-29 核实） |
| Node | `>=22`（见 `.nvmrc`） |

**品牌标识**

- 正式 appId：`com.silvermoon.cunzhao`（`package.json → build.appId`）
- 内部代号：`lunaris`（localStorage 键前缀、历史 userData 目录名均可见）
- Logo：三原色拍立得造型——品牌资产属 `brand-identity` 能力域，不得随 UI 配色改动漂移

**历史命名**：`砚白` / `片匣` / `月相` / `lunaris` / `月巢` / `moonnest` / `image-nest` 均为迁移链中的旧目录名，见 `LEGACY_APP_DIRS`。

---

## ② 三角色分工（SDD 闭环）

```
WorkBuddy 出规范  →  Trae 施工  →  WorkBuddy 验证
    openspec/          src/           typecheck / test / 截图
```

1. **WorkBuddy（规范方）**：维护 `openspec/` 与 `AGENTS.md`；写 change 四件套；基于事实给判定标准；不直接改 `src/`。
2. **Trae（施工方）**：读 `AGENTS.md` + 对应 change 的 `tasks.md` 施工；只改契约允许的文件；自测后交付。
3. **WorkBuddy（验证方）**：跑 `npm run typecheck`、`npm test`，比对 spec 的验收条款与截图/断言；通过后把 change 归档到 `archive/`。

> 手工跑通闭环阶段：**不建任何自动化任务**。归档由人确认后执行。

---

## ③ 目录约定

| 路径 | 用途 |
| --- | --- |
| `openspec/project.md` | 项目事实基线（本文件） |
| `openspec/constitution.md` | 5 条宪章，最高优先级，不可由 change 修改 |
| `openspec/specs/<能力域>/spec.md` | 当前事实规格；8 个能力域 |
| `openspec/changes/<change-id>/` | 单次变更四件套：`proposal.md` / `tasks.md` / `specs/…/spec.md` / `archive/` |
| `AGENTS.md` | 给 Trae 的施工合同（Identity / Commands / Testing / Project Structure / Code Style / Git Workflow + 三层边界） |
| `docs/_internal/plans/` | 历史施工说明（被 gitignore），是 spec 的事实来源之一，不当作规范本体 |
| `design/` | 视觉资产（被 gitignore），与 spec 冲突时以 spec 的决策为准 |

---

## ④ 当前事实速查（施工前必须复核）

- `CURRENT_SCHEMA = 9`：1 基础表 / 2 数据安全与配对 / 3 文件夹与批次 / 4 人像检测缓存 / 5 人工纠错 override 三列 / 6 AI 评分物化 / 7 分类类目跟图库 / 8 `auto_tags(category)` 索引 / 9 `llm_cache` 结果缓存。
- 默认外观已定案为**纯灰阶**（2026-11-23），G 案暖金 `#FDC75D` 已被取代；施工说明：`docs/_internal/plans/施工说明-纯灰阶默认外观.md`。任何配色改动前先读 `specs/theme-token/spec.md`。
- 人像模型的获取方式是**本地导入**，不提供下载入口。
- 更新源运行时由 `PHOTOCOFFER_UPDATE_URL` 覆盖（旧名 `LUNARIS_UPDATE_URL` 兼容）；未配置时自动更新为 disabled。

---

## ⑤ 基线验证命令

```
npm run typecheck
npm test
npm run dist          # Windows NSIS（package.json 现名，无 dist:win 别名）
npm run dist:mac      # macOS dmg，需真机验证
```
