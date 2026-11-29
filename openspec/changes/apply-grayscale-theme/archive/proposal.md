# Change 提案 · apply-grayscale-theme（默认外观纯灰阶落地）

> 状态：**待施工**。决策已定案（2026-11-23），代码尚未落地——这是补上事实与代码之间 gap 的第一个真正施工 change。
> 唯一事实来源：`docs/_internal/plans/施工说明-纯灰阶默认外观.md`（所有变量值逐值照抄该文件）。
> 格式参照：`openspec/changes/add-llm-result-cache/`（回溯样板，已归档）。建立日期：2026-11-29。

---

## ① Why（为什么改）

当前默认外观用金色（G 案暖金 `#FDC75D` 及其派生值）做强调色，存在三个已确认的问题：

1. **对比度不达标**：金色在浅色底上对比度仅 **1.47:1**，远低于可读阈值；强调/选中态在浅色模式下几乎看不见。
2. **深色下偏荧光**：深色主题强调色饱和度高达 **98%**，在长时间浏览照片的暗场界面里刺眼、干扰看图。
3. **三套色彩系统打架**：界面同时在用「中性灰 + 金色强调 + 照片本身杂色」三套色彩语言，界面色与照片色互相抢注意力。

2026-11-29 骨架验收确认：纯灰阶是**已定案决策**，但 `src/renderer/src/styles.css:29/190` 等处仍是 `#FDC75D`，`src/shared/skins.ts` 的 swatches 仍含旧金。本 change 把已定案事实落到代码，不重新讨论方案。

**决策链（2026-11-23）**：扫描色彩库 **127 张卡** → 先后走过「换色相」和「高饱和」两条弯路（均因上述对比度/刺眼问题被否）→ 定案**纯灰阶**：**照片是屏幕上唯一的彩色**，界面退为中性背景。

---

## ② What Changes（影响范围）

| 层 | 文件 | 改动 |
| --- | --- | --- |
| 样式 | `src/renderer/src/styles.css` | 五套主题块（`:root` / `[data-theme='light']` / `[data-skin='night']` / `[data-skin='paper']` / `[data-skin='contrast']`）的 accent 五变量改为中性灰阶；`--star` / `--success` / `--success-soft` / `--success-border` 从 `var(--accent*)` 解绑并单独赋值；按钮文字色随 accent 反相核对 |
| 共享常量 | `src/shared/skins.ts` | 四套皮肤的 `swatches` 第三格（强调色）去掉旧金，取各皮肤 accent 同值 |
| 测试/验证 | `src/styles.tokens.test.ts`、截图与对比度断言 | 该文件第 18 行断言旧金 `--accent: #FDC75D`（旧 G 案决策），须随本 change 更新为 `#FFFFFF`（详见 tasks T14）；其余断言不动，按 §④ 对比度基线核对并附三套截图 |

**影响能力域**：`theme-token`（主）；`brand-identity`（品牌标识色不再用金）、`workspace-ux`（选中/留用/星级等状态可辨性）为次要影响。其余 5 个能力域无涉。

**非目标（明确边界）**：

- 底色 / 布局 / 字号 / 间距全部不动：`--bg` / `--panel` / `--border` / `--text` 不改。
- `--danger*` 保留红色（删除、错误必须一眼可辨）。
- **14 个分类色与照片主色标签完全不动**（那是数据，不是界面）。
- 4 套皮肤结构（`classic` / `night` / `paper` / `contrast`）保留，不新增不删除。
- 不做「跟随照片取色」。
- **禁止复活 G 案暖金 `#FDC75D`**，旧金 `#FFC44D` / `#7A5200` / `#FFD97A` 等 accent 残留一并清除（与 `openspec/specs/theme-token/spec.md` 当前事实一致）。

---

## ③ Acceptance Criteria（验收标准 · 逐条照施工说明 §⑦，可判定）

1. 深色模式下所有强调/选中/按钮都是白或灰，**没有残留的金色**（含 `:root` 与 `[data-skin='night']` 两套块）。
2. 浅色模式下同样是黑白灰，**没有残留的金色**（含 `[data-theme='light']` 与 `[data-skin='paper']` 两套块）。
3. 高对比皮肤（`[data-skin='contrast']`）同样完成灰阶化。
4. 星级跟正文有区分（不是同一个白）：`--star` 深 `#D8D8D8` / 浅 `#2A2A2A` / 高对比 `#FFFFFF`，且已与 `var(--accent)` 解绑。
5. 「留用」标记是绿色（`--success` 深 `#6FBF73` / 浅 `#2E7D32` / 高对比 `#7ED688`），和「选中」的白色能区分。
6. 删除/错误提示仍是红色（`--danger*` 未改）。
7. 14 个分类色、照片主色标签完全没变。
8. 所有用 accent 做描边的地方都是 **1px**（没有因为变白而显得过粗）。
9. 侧栏选中行仍然能一眼看出（靠文字变白 13.58:1 指示，而非底色对比）。
10. `npm run typecheck` 通过。
11. `npm test` 全绿（**38 文件 / 240 测试**，当前基线；施工说明 §⑦ 记录的 37/231 为骨架建立前的旧基线，以 `AGENTS.md` 与 `openspec/changes/add-llm-result-cache/archive/README.md` 的当前基线为准），且无 failing test 被删除或跳过。

**附加可判定项**：`src/shared/skins.ts` 四套 swatches 不再含 `#FDC75D` / `#7A5200` / `#FFD97A`；`npm run check:contrast` 按施工说明 §④ 基线核对通过；附深色/浅色/高对比三张截图。

---

## ④ 与宪章的对应

| 宪章 | 对应 |
| --- | --- |
| I 边界透明 | 本 change 不触碰模型调用链，无涉（无静默替代风险） |
| II 用户数据不可被静默改写 | **不触碰**：不改 `override` 三列、不改任何 upsert SET 清单、不改四态判定 |
| III 迁移必须幂等且 +1 | **不触碰**：不改 `CURRENT_SCHEMA`、不改 `MIGRATION_STEPS`、无表/列变更 |
| IV 验证先于交付 | **主要对应**：typecheck + test 全绿，视觉改动附三套截图与 §④ 对比度断言，按 §⑤ 组件清单与 §⑦ 验收清单逐条核对 |
| V 本地优先、离线路线可用 | **主要对应**：纯 CSS 变量与本地常量替换，零新增依赖、零网络请求，离线界面外观完全一致 |

---

## ⑤ 施工与验收分工

- **施工方**：Trae。开工前必读本 change 的 `proposal.md` / `tasks.md`、`openspec/specs/theme-token/spec.md` 当前事实与 `docs/_internal/plans/施工说明-纯灰阶默认外观.md`。
- **验收方**：WorkBuddy。按 §③ 验收标准与 `tasks.md` 的完成判据逐条核对；通过后归档。
- **完成判据**：`npm run typecheck` 通过 + `npm test` 全绿（38 文件 / 240 测试）+ 施工说明 §⑤ 组件清单全勾 + §⑦ 验收清单全勾。
