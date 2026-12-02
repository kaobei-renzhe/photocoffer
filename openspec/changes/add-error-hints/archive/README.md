# 归档说明 · add-error-hints（错误文案说人话）

**归档日期**：2026-12-02
**施工方**：Trae（按 `tasks.md` T1–T5 施工，首轮验收后补修了 2 个缺陷）
**验收方**：WorkBuddy（两轮只读复查）
**归档决定**：验收 10 条全勾，基线守住，**本 change 归档**。

**规模**：中改动（§7 第 2 条）——只写 `tasks.md` + 验收清单，未写 `proposal.md`。
**无 delta 可合入**：本 change 只改错误展示文案，不改变任何能力域的当前事实规格。

---

## 为什么做（背景）

小批量试用就绪度评估（2026-12-02）发现，导入失败与模型下载失败直接把 `error.message` 甩给用户：

- 最典型的 HEIC 报错（`importer.ts:436`）：`无法解码 HEIC（系统缺少 HEVC 图像扩展）` —— 不说去哪装
- 用户看不懂 → 不会救 → 归因为"软件不行"

约半天修复。目标是让高频错误给出"人话 + 下一步"，降低试用用户的自救门槛。

---

## 验收证据

| 项 | 结果 |
| --- | --- |
| `npm run typecheck` | 通过（exit 0） |
| `npm test` | 全绿，**40 文件 / 251 测试**（基线 39/242 → +1 文件 +9 测试，只增不减） |
| 映射表 `errorHint.ts` | 导出 `friendlyError` / `errorText` / `explainError`；`includes` 关键词匹配；未知错误原样返回 |
| HEIC 映射 | 实测原文 → `HEIC 需要系统解码器：Windows 设置 → 应用 → 可选功能 → 安装「HEIF 图像扩展」` |
| 其他映射 | 空间不足 / 权限 / 网络 / 下载失败各有对应人话；取消保持原文 |
| 清洗等价性 | `errorText` 两条 replace 正则与原 `useImport.ts:110-111` 逐字符一致，行为不变 |
| 透传点覆盖 | 17 处错误 notify 全走 `explainError`；穷举 grep（含 `text`/`msg` 变量中转变体）**0 命中** |
| 前缀保留 | "导入失败：""模型下载失败：""识图失败："均保留，`explainError` 只处理冒号后 |
| 不越界 | 主进程 throw 原文（`importer.ts:436`）、`llmHint.ts`、toast 组件、console.error/throw、schema/配色/IPC/AGENTS.md/constitution.md 均未改 |
| 交付提交 | `da9b809 fix(error-hints): 补齐漏改的错误透传并修正下载映射幂等` |

---

## 两轮验收发现的问题与处置

### ① 首轮：漏改 4 处 notify（施工单枚举不全）

施工单"现状基线"自称已核实全量，实际漏列了 4 处；Trae 严格按列举清单施工，未列举的没改：

| 位置 | 问题 |
| --- | --- |
| `useImport.ts:163` 重试失败 | 裸 `(error as Error).message` 透传（最严重） |
| `useImport.ts:193-196` 刷新失败 | 自带两段 replace，未走 `explainError` → 不翻译 |
| `App.tsx:1507-1510` 存草稿失败 | 同上 |
| `App.tsx:1526-1529` 加入选片失败 | 同上 |

**处置**：第二轮统一改用 `explainError(error)`，前缀保留；穷举扫描所有 notify 调用（含变量中转变体）确认 0 残留。

**教训**：施工单说"全量核实"就必须真的 grep 穷举——当时只搜了内联形式，漏了先存 `text` 变量再 notify 的变体。已记入项目记忆。

### ② 首轮：download 人话不幂等（测试没抓到）

```
friendlyError('模型下载失败：404')           → "模型下载失败，检查网络后重试；也可换镜像源"
再传一次上面的人话                            → "连不上服务，检查网络或代理后重试"
```

根因：`network` 规则（关键词含"网络"）排在 `download` 之前，而 download 人话本身含"网络"二字，二次调用被 network 抢先命中。副作用：同时含"下载失败+网络"的错误也只显示 network 话术，丢失"换镜像源"提示。

**处置**：把 download 规则移到 network 之前；补幂等断言：

```ts
expect(friendlyError(friendlyError('模型下载失败：404'))).toBe(friendlyError('模型下载失败：404'))
```

实测 `friendlyError('模型下载失败：网络超时 ECONNRESET')` 现在返回 download 人话，含"换镜像源"。

---

## 非阻断观察（留作后续）

`App.tsx` 另有 7 处 notify 用 `errorText(error)`（打标签失败、拖入失败、文件夹操作、设置封面、切换图库等）：只剥 IPC 前缀、不做人话映射。不在本 change 枚举范围，也不是裸透传，**不算本轮缺陷**。若追求"所有用户可见错误都讲人话"，可作独立小改动跟进。

---

## 后续（不在本 change 范围）

- 小批量试用就绪度的最后一个阻断：macOS dmg 发布（CI 加 gh-release 步骤）。
- 本 change 只解决"错误看得懂"；诊断日志导出见 `add-diagnostic-export` 归档说明。
