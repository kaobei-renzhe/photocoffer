# 施工单 · apply-grayscale-theme（默认外观纯灰阶落地）

> **施工方：Trae；验收方：WorkBuddy。**
> **完成判据：`npm run typecheck` 通过 + `npm test` 全绿（38 文件 / 240 测试）+ 施工说明 §⑤ 组件清单全勾 + §⑦ 验收清单全勾。**
> 本 change **待施工**，以下所有项均为 `[ ]` 未勾选；勾选与归档由 WorkBuddy 验证后执行。
> 变量值唯一来源：`docs/_internal/plans/施工说明-纯灰阶默认外观.md`；当前事实：`openspec/specs/theme-token/spec.md`。开工前先读这两份与 `proposal.md`。
> 行号为骨架建立时（2026-11-29）核实，以实际文件内容为准；**只改下列文件，不改 `openspec/`、`docs/`、`AGENTS.md`、不改布局字号间距**。

---

## ① 深色 accent 五变量（`:root` + `[data-skin='night']`）

- [ ] **T1 · `:root` accent 五变量**：`src/renderer/src/styles.css`（约 29–35 行）按施工说明 §② 深色表逐值替换：`--accent: #FFFFFF`、`--accent-strong: #FFFFFF`、`--accent-soft: #333333`、`--accent-border: #4A4A4A`、`--accent-text: #FFFFFF`。完成条件：五值与表逐字一致，`#FDC75D` / `#FFDB92` 等旧金不出现在这五行。验收命令：`git diff -- src/renderer/src/styles.css` + `grep -n "accent" src/renderer/src/styles.css`。
- [ ] **T2 · night 皮肤 accent 五变量**：`src/renderer/src/styles.css` 的 `[data-skin='night']` 块（约 190–196 行）逐值写同一组深色灰阶：`#FFFFFF` / `#FFFFFF` / `#333333` / `#4A4A4A` / `#FFFFFF`。完成条件：与 T1 五值完全一致，night 块无旧金残留。验收命令：`grep -n -A 40 "data-skin='night'" src/renderer/src/styles.css`。

## ② 浅色 accent 五变量（`[data-theme='light']` + `[data-skin='paper']`）

- [ ] **T3 · light accent 五变量**：`src/renderer/src/styles.css`（约 127–133 行）按 §② 浅色表逐值替换：`--accent: #1F1F1F`、`--accent-strong: #000000`、`--accent-soft: #EDEDEA`、`--accent-border: #B8B8B0`、`--accent-text: #1F1F1F`。完成条件：五值逐字一致（浅底强调 = 深黑，不再是 `#FFC44D` / `#A66C00`）。验收命令：`grep -n "data-theme='light'" src/renderer/src/styles.css`。
- [ ] **T4 · paper 皮肤 accent 五变量**：`src/renderer/src/styles.css` 的 `[data-skin='paper']` 块（约 249–255 行）逐值写同一组浅色灰阶：`#1F1F1F` / `#000000` / `#EDEDEA` / `#B8B8B0` / `#1F1F1F`。完成条件：与 T3 五值完全一致，paper 块无旧金残留。验收命令：`grep -n -A 40 "data-skin='paper'" src/renderer/src/styles.css`。

## ③ 高对比 accent 五变量

- [ ] **T5 · contrast 皮肤 accent 五变量**：`src/renderer/src/styles.css` 的 `[data-skin='contrast']` 块（约 308–314 行）按 §② 高对比表逐值替换：`--accent: #FFFFFF`、`--accent-strong: #FFFFFF`、`--accent-soft: #2A2A2A`、`--accent-border: #555555`、`--accent-text: #FFFFFF`。完成条件：五值逐字一致，`#FFD97A` / `#FFE7AC` 旧金不在 accent 行。验收命令：`grep -n -A 40 "data-skin='contrast'" src/renderer/src/styles.css`。

## ④ `--star` / `--success` 从 accent 解绑（深 / 浅 / 高对比各一套）

> 现状：五套块均写 `--star: var(--accent)`、`--success: var(--accent)`（light/paper 为 `var(--accent-strong)`），`--success-soft/border` 绑定 `var(--accent-soft/border)`。accent 变白后星级与白字、留用与选中都会失去区分，**必须解绑并单独赋值**（施工说明 §③）。

- [ ] **T6 · 深色解绑（`:root` + night，约 37–40 / 198–201 行）**：改为 `--star: #D8D8D8`、`--success: #6FBF73`（7.94:1）、`--success-soft: #24322A`、`--success-border: #3A5540`。完成条件：两套深色块四值一致，无 `var(--accent*)` 形式的 star/success。验收命令：`grep -n -E "(--star|--success)" src/renderer/src/styles.css`。
- [ ] **T7 · 浅色解绑（light + paper，约 135–138 / 257–260 行）**：改为 `--star: #2A2A2A`、`--success: #2E7D32`（4.76:1）、`--success-soft: #E4F0E6`、`--success-border: #9CC9A2`。完成条件：两套浅色块四值一致，无 `var(--accent*)` 形式的 star/success。验收命令：同 T6。
- [ ] **T8 · 高对比解绑（contrast，约 316–319 行）**：改为 `--star: #FFFFFF`、`--success: #7ED688`、`--success-soft: #1E2E20`、`--success-border: #3E6B45`。完成条件：四值逐字一致。验收命令：同 T6。

## ⑤ 按钮文字色检查（`.btn-primary` 是否写死）

- [ ] **T9 · 按钮文字色随 accent 反相**：检查 `src/renderer/src/styles.css` 约 484–496 行的 `.btn-primary` 规则及各主题块的 `--on-accent` / `--btn-primary-text`（约 34 / 132 / 195 / 254 / 313 行，规则目前为 `color: var(--on-accent)`，未写死在规则里）。完成条件：**深色/高对比白底深字**（保持可读深值）、**浅色两套黑底白字**（`#1E1B16` 深字压在 `#1F1F1F` 上不可见，必须改为浅色值，建议 `#FFFFFF`）；满足施工说明 §④ 基线「按钮字 / accent：深 17.79:1、浅 16.48:1」；全仓搜索 `.btn-primary` 的 TSX 用法确认无组件内写死文字色覆盖。验收命令：`grep -rn "btn-primary" src/renderer/src --include="*.tsx" | head -40` + `npm run check:contrast`。
- [ ] **T10 · 残留旧金下游 token 审计**：施工说明未给出替代值的相邻 token 必须逐项处理并在交付说明中列出最终取值：`--accent-2`（深 `#FFDB92` / 浅 `#F5B02F` / 高对比 `#FFE7AC`，按钮 hover）、`--focus-ring`（深 `#FDC75D` / 浅 `#A66C00` / 高对比 `#FFD97A`）、`--btn-primary-active`（五套块均写死 `#E9B24D`，按钮按下态）。完成条件：三者在五套块中都不再是金色，改用与 §② 同套中性灰阶（不得引入新色相）；hover / active / 焦点态在对应主题下仍可见；`grep -iE "FDC75D|FFC44D|FFD97A|7A5200|F5B02F|FFDB92|FFE7AC|E9B24D|A66C00|6B5629|50442D|FFD87E|FFE3A3" src/renderer/src/styles.css` 无 accent 相关命中。验收命令：同上的 grep + 三套主题 hover/active/焦点截图各一张。

## ⑥ 组件清单逐项核对 + 皮肤预览 + 基线验证

- [ ] **T11 · 皮肤预览 swatches 去旧金**：`src/shared/skins.ts`（约 15–48 行）四套 `swatches` 的第三格是「强调色」（见该文件 11 行注释），去掉旧金并取各皮肤 accent 同值：`classic` / `night` 由 `#FDC75D` → `#FFFFFF`，`paper` 由 `#7A5200` → `#1F1F1F`，`contrast` 由 `#FFD97A` → `#FFFFFF`；第一格底色与第二格面板色**不动**（决策是底色不动）。完成条件：四套 swatches 无旧金，皮肤选择器预览呈灰阶。验收命令：`grep -n "swatches" src/shared/skins.ts`。
- [ ] **T12 · §⑤ 组件清单逐项核对**（施工说明 §⑤ 九项，逐条给结论 + 截图路径）：侧栏选中行（深灰底 + 白字仍醒目）；工具栏筛选 chip（选中态 accent-soft + accent-border）；卡片选中描边（1px 白线，不得变 2px）；进度条 / 滑块（白填充在深底可见）；星级（浅灰下五星/三星可区分）；留用标记（success 绿，与选中白不混淆）；AI 评分按钮（白底深字，与照片对比不过强）；帮助/设置弹层强调文字（accent-text 变白）；图表类数据线（如有，变白后仍可辨）。完成条件：九项全勾，每项有深色/浅色对应截图或明确说明「本项目无此组件」。验收命令：人工核对 + 截图归档路径写入交付说明。
- [ ] **T13 · §⑦ 验收清单与对比度断言**：按 `proposal.md` §③ 的 11 条逐条核对；用施工说明 §④ 表格逐项断言（accent/bg 深 17.79:1 浅 15.29:1；accent/panel 深 17.22:1 浅 16.22:1；accent-text/accent-soft 深 13.58:1；按钮字/accent 深 17.79:1 浅 16.48:1；star/bg 深 12.6:1 浅 13.32:1；success/bg 深 7.94:1 浅 4.76:1；danger/bg 深 5.69:1 浅 5.17:1 不变）。完成条件：`accent-soft` 与 `panel` 差值约 1.27:1 属预期，选中态靠文字变白指示而非底色；附深色/浅色/高对比三张截图。验收命令：`npm run check:contrast`。
- [ ] **T14 · 更新 token 守卫测试（旧决策断言）**：`src/styles.tokens.test.ts` 第 16–21 行的「G-neutral 定稿 token 存在」用例第 18 行断言 `--accent: #FDC75D`——这是 2026-11-23 已被纯灰阶正式取代的旧 G 案决策，accent 改灰阶后该断言**必然失败**。完成条件：第 18 行改为 `--accent: #FFFFFF`（与施工说明 §② 深色表一致），第 19 行 `--on-accent: #141414` 若随 T9 按钮文字色调整，则同步更新为新值；用例名改为「纯灰阶定稿 token 存在」；其余 4 个用例（`--bg`、`--lb-faint`、三条阴影、danger）断言**保持不变**，测试总数仍为 240（只改断言值，不删不跳）。验收命令：`npm test -- src/styles.tokens.test.ts`。**说明**：这不违反 AGENTS.md「禁止篡改 failing test」——该用例编码的是已被决策取代的旧色值，更新为已定案新值是本 change 的明确施工项，须在交付说明中写明变更理由。
- [ ] **T15 · 基线验证**：`npm run typecheck` 通过；`npm test` 全绿（**38 文件 / 240 测试**，只增不减）；`git diff --stat` 确认改动仅在 `src/renderer/src/styles.css`、`src/shared/skins.ts` 与 `src/styles.tokens.test.ts`（T14 的断言更新），`openspec/`、`docs/`、`AGENTS.md` 零改动。完成条件：三条命令全绿且 diff 范围符合边界。验收命令：`npm run typecheck && npm test && git diff --stat`。

---

## 施工边界（本 change 内不允许）

- 不改 `--bg` / `--panel` / `--border` / `--text`；不改布局、字号、间距。
- 不给 `--danger*` 做灰阶化；不改 14 个分类色与照片主色标签。
- 不新增或删除 skin（保留 `classic` / `night` / `paper` / `contrast` 四套结构）。
- 不做「跟随照片取色」；不复活 G 案暖金 `#FDC75D` 及任何旧金 accent。
- 不改 `openspec/constitution.md`、不改 `openspec/specs/` 当前事实、不改 `AGENTS.md`、不改 `docs/`。
- 不自行归档：由 WorkBuddy 验证通过后归档（本 change 当前**无 archive 目录**）。
