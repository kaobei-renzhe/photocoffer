# Delta 规格 · theme-token（apply-grayscale-theme）

> 变更类型：**仅 MODIFIED**。本文件只描述本 change 引入的差异；完整当前事实见 `openspec/specs/theme-token/spec.md`（不得据本 delta 反推全量 token 表）。
> 状态：**已施工并归档**（2026-11-29）。所有变量值逐值照抄 `docs/_internal/plans/施工说明-纯灰阶默认外观.md`，落盘值经复查与表格一致。验收证据见同级 `../README.md`。
> ⛔ **禁止复活 G 案暖金 `#FDC75D`**：与当前事实一致，深色 / 浅色 / 高对比三套均不得出现 `#FDC75D` / `#FFC44D` / `#7A5200` / `#FFD97A` 等旧金色 accent；`skins.ts` swatches 同样适用。

---

## MODIFIED Requirements

### Requirement: accent 五变量改为中性灰阶（三套主题）

`src/renderer/src/styles.css` 中 `:root` + `[data-skin='night']`（深色）、`[data-theme='light']` + `[data-skin='paper']`（浅色）、`[data-skin='contrast']`（高对比）五套块的 `--accent` / `--accent-strong` / `--accent-soft` / `--accent-border` / `--accent-text` SHALL 从旧金值改为下列中性灰阶值；底色、布局、字号、间距 SHALL NOT 改变。

| 变量 | 深色（`:root` / night） | 浅色（light / paper） | 高对比（contrast） |
| --- | --- | --- | --- |
| `--accent` | `#FFFFFF` | `#1F1F1F` | `#FFFFFF` |
| `--accent-strong` | `#FFFFFF` | `#000000` | `#FFFFFF` |
| `--accent-soft` | `#333333` | `#EDEDEA` | `#2A2A2A` |
| `--accent-border` | `#4A4A4A` | `#B8B8B0` | `#555555` |
| `--accent-text` | `#FFFFFF` | `#1F1F1F` | `#FFFFFF` |

#### Scenario: 深色强调变白且无旧金残留

- **WHEN** 用户在深色模式（`:root` 或 `[data-skin='night']`）下查看任意强调 / 选中 / 按钮元素
- **THEN** 五变量分别等于 `#FFFFFF` / `#FFFFFF` / `#333333` / `#4A4A4A` / `#FFFFFF`，五个声明中不含 `#FDC75D` 等旧金值

#### Scenario: 浅色强调变深黑

- **WHEN** 用户在浅色模式（`[data-theme='light']` 或 `[data-skin='paper']`）下查看强调元素
- **THEN** 五变量分别等于 `#1F1F1F` / `#000000` / `#EDEDEA` / `#B8B8B0` / `#1F1F1F`，不再出现 `#FFC44D` / `#A66C00` / `#7A5200`

#### Scenario: 高对比皮肤灰阶化

- **WHEN** 用户启用 `[data-skin='contrast']` 高对比皮肤
- **THEN** 五变量分别等于 `#FFFFFF` / `#FFFFFF` / `#2A2A2A` / `#555555` / `#FFFFFF`，不再出现 `#FFD97A` / `#FFE7AC`

### Requirement: `--star` 与 `--success` 从 accent 解绑并单独赋值

`--star` / `--success` / `--success-soft` / `--success-border` SHALL NOT 继续写 `var(--accent)` / `var(--accent-strong)` / `var(--accent-soft)` / `var(--accent-border)`。三套主题 SHALL 分别取下列独立值，使星级与正文、留用绿与选中白可区分。

| 变量 | 深色（`:root` / night） | 浅色（light / paper） | 高对比（contrast） |
| --- | --- | --- | --- |
| `--star` | `#D8D8D8` | `#2A2A2A` | `#FFFFFF` |
| `--success` | `#6FBF73`（7.94:1） | `#2E7D32`（4.76:1） | `#7ED688` |
| `--success-soft` | `#24322A` | `#E4F0E6` | `#1E2E20` |
| `--success-border` | `#3A5540` | `#9CC9A2` | `#3E6B45` |

#### Scenario: 星级与正文可区分

- **WHEN** accent 在深色模式变为 `#FFFFFF`，用户查看评分星级
- **THEN** `--star` 为 `#D8D8D8`，比正文 `#F2F2F2` 稍暗，星级不与白字混为一体（star/bg 12.6:1；浅色 `--star` 为 `#2A2A2A`，13.32:1）

#### Scenario: 留用与选中不再混淆

- **WHEN** 同一张照片处于「选中」与「留用」两种状态
- **THEN** 选中态由灰阶 accent 指示（深白 / 浅黑），留用态由独立 `--success` 绿指示（深 `#6FBF73` / 浅 `#2E7D32` / 高对比 `#7ED688`），二者可一眼区分；`--success-soft` / `--success-border` 取上表独立值，不再随 accent 变白

### Requirement: 按钮文字色随 accent 反相

`.btn-primary` 的文字色 SHALL 随 accent 反相：深色 / 高对比为白底深字，浅色为黑底白字。按钮字与 accent 的对比度 SHALL 满足施工说明 §④ 基线：深色 17.79:1、浅色 16.48:1。hover / active / 焦点环等 accent 下游 token SHALL NOT 残留旧金。

#### Scenario: 浅色按钮不能深字压深底

- **WHEN** 浅色模式下 accent 变为 `#1F1F1F`，用户查看主按钮
- **THEN** 按钮文字为浅色（不是原 `#1E1B16` 深字），按钮字 / accent 对比度为 16.48:1，白字黑底可辨

#### Scenario: 下游 token 无旧金

- **WHEN** 主按钮进入 hover / 按下 / 键盘焦点态，或任意元素获得焦点环
- **THEN** 相关颜色为中性灰阶而非金色（`#FFDB92` / `#F5B02F` / `#FFE7AC` / `#E9B24D` / `#FDC75D` / `#A66C00` / `#FFD97A` 不再出现在 accent 下游声明中），且各状态仍可见

### Requirement: 皮肤预览 swatches 去掉旧金

`src/shared/skins.ts` 中四套 `SkinDefinition.swatches` 的第三格（强调色）SHALL 改为对应皮肤的 accent 值：`classic` / `night` 为 `#FFFFFF`，`paper` 为 `#1F1F1F`，`contrast` 为 `#FFFFFF`。第一格底色与第二格面板色 SHALL NOT 改变。

#### Scenario: 皮肤选择器预览呈灰阶

- **WHEN** 用户打开设置里的皮肤选择器
- **THEN** 四套皮肤的三色预览中强调色不再是 `#FDC75D` / `#7A5200` / `#FFD97A`，且与各皮肤落地后的 accent 一致；底色预览保持原样

---

## 未修改（显式声明）

- `--bg` / `--panel` / `--border` / `--text`、布局、字号、间距零改动（决策「底色不动」）。
- `--danger*` 保留红色，不做灰阶化（删除 / 错误必须一眼可辨）。
- 14 个分类色与照片主色标签完全不动（数据色，不是界面色）。
- 4 套皮肤结构（`classic` / `night` / `paper` / `contrast`）保留，不新增不删除。
- 不做「跟随照片取色」；不引入新依赖或联网路径（宪章 V）。
- 不触碰 `override` 三列、四态判定、`CURRENT_SCHEMA` 与迁移链（宪章 II / III）。
