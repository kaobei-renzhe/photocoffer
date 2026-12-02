# 施工单 · add-error-hints（错误文案说人话）

> 规模判定：**中改动**（§7 第 2 条：单能力域 + 明确验收）。只写 `tasks.md` + 验收清单，不写 `proposal.md`。
> 为什么做：小批量试用就绪度评估发现，导入失败与模型下载失败直接把 `error.message` 甩给用户，最典型的 HEIC 报错只说"系统缺少 HEVC 图像扩展"却不告诉用户去哪装。看不懂→不会救→归因为"软件不行"。约半天修。
> 目标：高频错误给出"人话 + 下一步"，降低试用用户的自救门槛。

## 现状基线（已核实，别重复调研）

- `src/renderer/src/lib/llmHint.ts` 是现成模式：`HINTS` 映射表 + `llmHint(code, message)` 返回人话，找不到就返回原 message。**照这个模式做，不要另造架构**。
- `notify` 是纯文本 toast（`App.tsx:233`：`setToast({ text })`），**不支持多行/链接/按钮**。所以"下一步"必须是一句能塞进 toast 的短句。
- 三个透传点（已逐一核实）：
  - `src/renderer/src/hooks/useImport.ts:109-113` — 导入失败，已有 `.replace()` 剥 IPC 前缀（这段清洗逻辑要保留），然后 `notify(\`导入失败：${text}\`)`
  - `src/renderer/src/App.tsx:1400` — `notify(\`模型下载失败：${(error as Error).message}\`)`
  - `src/renderer/src/App.tsx:1420` — `notify(\`识图失败：${(error as Error).message}\`)`
- 主进程 HEIC 报错文案：`src/main/importer.ts:436` — `throw new Error('无法解码 HEIC（系统缺少 HEVC 图像扩展）')`
- 其他高频透传（顺手覆盖，同一次改）：`App.tsx` 共 11 处 notify 透传，逐一核实如下——
  - 撤销失败:296、网址导入失败:608、粘贴失败:659、评分失败:957、堆叠失败:1042、备份失败:1357、恢复失败:1376、导出失败:1388、找相似失败:1477（9 处裸 `(error as Error).message`）
  - 模型下载失败:1400、识图失败:1420（2 处主透传，见 T3）
  - 另有一处特殊：`App.tsx:1842` 已自己做了 `.replace(/^Error invoking remote method .../, '')` 清洗（不是裸透传），也统一改用 `explainError`

---

## 施工任务

### T1 新建错误映射表 `src/renderer/src/lib/errorHint.ts`

照 `llmHint.ts` 的结构写，导出一个函数：

```ts
/** 原始错误 → 用户能看懂的话 + 下一步（一句话，塞得进 toast） */
export function friendlyError(raw: string): string
```

映射规则（**按关键词匹配，不要精确全等**——主进程文案可能带路径/前缀）：

| 匹配关键词（大小写不敏感） | 返回的人话 |
| --- | --- |
| `HEIC` / `HEIF` / `HEVC` | `HEIC 需要系统解码器：Windows 设置 → 应用 → 可选功能 → 安装「HEIF 图像扩展」` |
| `ENOSPC` / `空间不足` / `no space` | `磁盘空间不够，清理后再试` |
| `EACCES` / `permission denied` / `拒绝访问` | `没有权限访问这个位置，换个目录或检查文件占用` |
| `ECONNRESET` / `ETIMEDOUT` / `ENOTFOUND` / `网络` / `network` | `连不上服务，检查网络或代理后重试` |
| `模型下载` / `下载失败` / `download` | `模型下载失败，检查网络后重试；也可换镜像源` |
| `取消` / `cancelled` / `abort` | 保持原文（用户主动取消不算错误） |
| 其他 | 返回清洗后的原文（不吞信息） |

**硬约束**：
- 函数必须幂等：传进来的已经是人话时不能再套一层前缀
- 不做精确字符串全等匹配，所有规则用 `raw.toLowerCase().includes(keyword)`
- 不返回 HTML / 链接标记（toast 是纯文本）
- 保留原始错误信息的可追溯性：如果匹配不到，原样返回

### T2 建一个统一的错误清洗工具

在 `src/renderer/src/lib/errorHint.ts` 里同时导出：

```ts
/** 从 unknown 错误里取出干净的文本：剥 IPC 前缀 + 剥 Error: 前缀 */
export function errorText(error: unknown): string
```

把 `useImport.ts:110-111` 那两段 `.replace(/^Error invoking remote method '[^']+':\s*/, '')` 和 `.replace(/^Error:\s*/, '')` 抽到这里，**行为保持不变**（其他调用点之前没清洗，现在统一清洗是改进）。

提供组合函数给调用点用：

```ts
/** 一步到位：unknown 错误 → 可直接 notify 的人话 */
export function explainError(error: unknown): string  // = friendlyError(errorText(error))
```

### T3 改三个主透传点

**文件**：`src/renderer/src/hooks/useImport.ts`、`src/renderer/src/App.tsx`

- `useImport.ts:109-113`：把现有的两段 replace 删掉，改成 `notify(\`导入失败：${explainError(error)}\`)`（清洗逻辑已在 `errorText` 里）
- `App.tsx:1400`：`notify(\`模型下载失败：${explainError(error)}\`)`
- `App.tsx:1420`：`notify(\`识图失败：${explainError(error)}\`)`

**注意**：前缀（"导入失败："等）保留，方便用户知道是哪一步出的问题；`explainError` 只负责冒号后面的部分。

### T4 顺手改其余透传点

**文件**：`src/renderer/src/App.tsx`

把其余 `(error as Error).message` 的 notify 统一改成 `explainError(error)`，共 **10 处**（改前核实，行号可能漂移）：

- 撤销失败、网址导入失败、粘贴失败、评分失败、堆叠失败、备份失败、恢复失败、导出失败、找相似失败（9 处裸透传）
- `App.tsx:1842` 那处已自带 `.replace()` 清洗，也改成 `explainError(error)`——清洗逻辑会被 `errorText` 统一接管，行为不变

**不改**非 notify 场景的错误处理（比如 console.error、throw、状态设置），只改用户可见的 toast。

### T5 测试

新建 `src/renderer/src/lib/errorHint.test.ts`：

- `friendlyError('Error invoking remote method ...: 无法解码 HEIC（系统缺少 HEVC 图像扩展）')` → 返回含"HEIF 图像扩展"的人话
- `friendlyError('ENOSPC: no space left')` → 返回"磁盘空间不够"
- `friendlyError('某个没见过的错误')` → 原样返回
- `friendlyError(已经是 './设置/...' 的人话)` → 不重复套话
- `errorText(new Error("Error invoking remote method 'x': Error: boom"))` → `'boom'`
- `explainError(...)` 组合正确

跑 `npm run typecheck` + `npm test`，基线 **39 文件 / 242 测试只增不减**。

---

## 验收清单

- [x] `src/renderer/src/lib/errorHint.ts` 存在，导出 `friendlyError` / `errorText` / `explainError`
- [x] HEIC 报错映射为含"设置 → 应用 → 可选功能 → HEIF 图像扩展"的短句
- [x] 空间不足 / 权限 / 网络 / 下载失败各有对应人话；未知错误原样返回
- [x] 匹配用 `includes` 关键词，不做精确全等
- [x] 三个主透传点（导入/模型下载/识图）已改用 `explainError`，前缀保留
- [x] 其余 10 个 notify 透传点（9 处裸 `error.message` + 1 处自带 replace）统一改用 `explainError`；第二轮补修了首轮漏列的 4 处，穷举 grep（含变量中转变体）0 命中
- [x] `console.error` / `throw` / 状态设置等非 toast 场景未被改动
- [x] `errorHint.test.ts` 覆盖映射与清洗 + download 幂等断言，`npm test` 全绿（40 文件 / 251 测试）
- [x] `npm run typecheck` 通过
- [x] 手工验收：以 `importer.ts:436` 原始 throw 文案做单测断言（施工单允许的替代方式），实测 HEIC → "去哪装扩展"人话

## 边界（硬约束）

- **不改**主进程的错误文案（保持 `importer.ts` 等 throw 原文，便于日志追溯）；只改渲染层展示。
- **不改** `llmHint.ts`（LLM 错误已有自己的映射，不在本 change 范围）。
- **不改** notify/toast 组件（纯文本约束，别加 HTML/按钮）。
- **不改**配色、schema、IPC 签名、AGENTS.md、constitution.md。
- 映射表只做"翻译"，不吞错误：未知错误必须原样显示，不能变成笼统的"出错了"。
