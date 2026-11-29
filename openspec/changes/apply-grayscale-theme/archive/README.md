# 归档说明 · apply-grayscale-theme

**归档日期**：2026-11-29
**施工方**：Trae（按 `tasks.md` T1–T15 一次完成）
**验收方**：WorkBuddy（只读复查）
**归档决定**：验收全勾，delta 已合入 `openspec/specs/theme-token/spec.md` 当前事实，本 change 归档。

---

## 验收证据

| 项 | 结果 |
| --- | --- |
| `npm run typecheck` | 通过 |
| `npm test` | 全绿，**38 文件 / 240 测试**（基线守住，总数未变） |
| 三套 accent 五变量 | 与 spec 表格逐值一致，一个不差 |
| `--star` / `--success` 解绑 | 深/浅/高对比各一套独立值，无 `var(--accent*)` 残留 |
| 全仓旧金 hex | **0 处**（`FDC75D`/`FFC44D`/`FFD97A`/`7A5200`/`A66C00`/`FFDB92`/`F5B02F`/`E9B24D`/`FFE7AC`） |
| G 案相关描述文字 | **0 处** |
| 浅色按钮文字 | `--on-accent` 浅色两套 `#1E1B16` → `#FFFFFF`，对比 16.48:1 |
| 界面截图 | `.cache/grayscale-{dark,light,contrast}.png`（从实际 `styles.css` 抽变量渲染） |

---

## 三个施工风险的处置（均已提前授权，Trae 未卡住）

### ① 守卫测试旧决策断言（`src/styles.tokens.test.ts:18`）

原用例断言 `--accent: #FDC75D`，accent 转灰阶后必然失败，而 AGENTS.md 禁止篡改 failing test。
T14 明确授权：只改用例名与第 18 行断言值 → `#FFFFFF`，第 19 行 `--on-accent` 随按钮色同步，
**其余 4 个用例与测试总数 240 不变**。属决策变更，非篡改测试。

### ② 施工说明未给值的下游旧金 token

`--accent-2`（按钮 hover）、`--focus-ring`、`--btn-primary-active` 原施工说明只说“无残留金色”未给替代值。
T10 要求按各主题 `accent-soft` / `accent` 取灰阶，Trae 最终取值：

| 主题 | `--accent-2` | `--focus-ring` | `--btn-primary-active` |
| --- | --- | --- | --- |
| 深色 | `#E0E0E0` | `#FFFFFF` | `#C8C8C8` |
| 浅色 | `#3A3A3A` | `#000000` | `#0A0A0A` |

**未新开色相**，符合"不要回到换色相弯路"的决策。

### ③ 浅色按钮深字压深底

`.btn-primary` 用 `var(--on-accent)`，浅色两套原为 `#1E1B16`，accent 改 `#1F1F1F` 后不可见。
T9 要求翻白字，Trae 已执行（见上表截图：浅色按钮为黑底白字）。

---

## 清单外的一处必要连带

`src/shared/skins.test.ts` 不在 `tasks.md` 中，但 T11 改了 `skins.ts` 的 swatches，
对应断言若不同步必然失败。Trae 同步了断言值（`#FDC75D` → `#FFFFFF`、`#7A5200` → `#1F1F1F`），
未删测试、总数不变。**判定为必要连带，不算越界。**

---

## SDD 落地判据

> Trae 一次施工后 typecheck / test 全绿、验收清单逐条打勾、WorkBuddy 不需要在聊天里反复解释同一条约束。

本次三条全满足，**返工率 0%**。三个可能触发 Ask first 的风险点均提前写入 `tasks.md`，施工未中断。

---

## 归档后状态

- delta 已合入当前事实：`openspec/specs/theme-token/spec.md`（施工前即为纯灰阶，归档时补充施工完成记录）
- 本目录保持原样作为历史记录，不再修改
- 下一个 change 以 `add-llm-result-cache`（回溯样板）与本目录为格式参照
