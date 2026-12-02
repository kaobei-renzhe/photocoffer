# 归档说明 · add-diagnostic-export（诊断日志导出）

**归档日期**：2026-12-02
**施工方**：Trae（按 `tasks.md` T1–T7 施工，首轮提交后按验收意见修了 T6）
**验收方**：WorkBuddy（两轮只读复查 + 主人手工验收）
**归档决定**：验收 9 条全勾，隐私约束成立，基线守住，**本 change 归档**。

**规模**：中改动（§7 第 2 条）——只写 `tasks.md` + 验收清单，未写 `proposal.md` / specs delta。
**无 delta 可合入**：本 change 增加的是诊断导出工具，不改变任何能力域的当前事实规格，故不涉及 `specs/` 更新。

---

## 为什么做（背景）

小批量试用就绪度评估（2026-12-02）发现最 blocking 的工程问题：

- 日志写在 `userData/logs/photocoffer.log`，但 `ensureLogDir()` / `currentLogFile()` **全项目零调用**——用户拿不到也发不出日志
- 渲染侧 JS 异常只白屏，进程不崩 → 主进程 `crash.ts` 的进程级兜底不触发 → 开发者收不到现场

结论：**5-20 人试用等于闭眼迭代**。本 change 用约 2 小时补上这个出口。

---

## 验收证据

| 项 | 结果 |
| --- | --- |
| `npm run typecheck` | 通过（exit 0） |
| `npm test` | 全绿，**39 文件 / 242 测试**（基线 38/240 → 新增 `diagnostic.test.ts` 1 文件 2 测试，只增不减） |
| 三个 IPC 注册 | `ipc.ts:1373 diag:export` / `:1383 diag:openLogDir` / `:1390 diag:rendererError` |
| preload 暴露 + 类型声明 | `preload/index.ts:34-36` 语义化命名；`shared/types.ts:816,818,820` + `:313-326` 类型齐全 |
| 隐私：诊断包内容 | 实测 zip 仅 2 文件：`diagnostic.json` (286B) + `lunaris.log` (30KB)；**无** config.json / library.db / 照片 / API Key / 图库路径清单 |
| 隐私：脱敏 | 日志本体已经 `logger.redact()` 处理；`diagnostic.json` 的 userData/modelsDir 显式走 redact；rendererError 的 url/message 同样经 redact |
| 隐私：不联网 | `diagnostic.ts` grep `fetch\|http\|XMLHttpRequest\|WebSocket\|axios\|net\|request\|upload` **0 匹配**；三个 IPC 无任何上传行为 |
| 取消对话框 | `picked.canceled` → 返回 null，不建文件不报错 |
| 日志目录自动创建 | `ensureLogDir()` + `shell.openPath()`，含 error 检查 |
| 关于页 UI | 两个按钮 + 成功/失败反馈（主人截图确认） |
| 帮助页 FAQ | 新增"怎么把日志发给开发者"条目 |
| 交付提交 | `c0f5058 feat(diag): 新增诊断日志导出与渲染异常上报`，一个 change 一个提交 |

---

## 首轮验收发现的问题与处置

### T6 跨 realm 隐患（`preload/index.ts`）

**现象**：首轮实现用 `event.error instanceof Error` / `event.reason instanceof Error` 取 stack。
项目 `sandbox: true` → preload 运行在 isolated world → 该 world 的 `Error` 构造器与主世界不同 → `instanceof Error` **恒为 false**。

**后果**：日志里仍会出现 `[error] renderer:`，但 stack 永远是 undefined——正是本 change 要解决的"现场不足"问题被架空。

**处置**：Trae 第二轮改为 duck typing：

```js
const e = event.error
const stack = e && typeof e.stack === 'string' ? e.stack : undefined
```

`unhandledrejection` 同理，并顺手改进 message 提取（有 `e.message` 用它，没有才 `String(e)` + 中文前缀）。

**复核**：instanceof 全文件仅剩注释说明；链路追查确认 stack 经 `reportRendererIssue → IPC 二次校验 → log.error('renderer', msg, {stack,url}) → formatMeta(JSON.stringify) → redact` 最终落在日志行内，不是"传了被丢掉"。

### 手工验收证据缺失

首轮 `tasks.md` 9 条清单全未勾选。主人补做后提供两张截图：

1. 设置 → 关于页：「诊断日志」区块 + 两个按钮 + 隐私文案
2. `photocoffer-diagnostic.zip` 内容：2 文件，`diagnostic.json` + `lunaris.log`

清单第 7、9 条据此勾上。

---

## 一个有价值的观察

实测 zip 里日志文件名是 **`lunaris.log`**（旧目录名），不是 `photocoffer.log`。

这验证了 `logger.logFile()` 的兼容回退逻辑生效：

```ts
if (!existsSync(current) && existsSync(join(logDir(), 'lunaris.log'))) {
  return join(logDir(), 'lunaris.log')
}
```

导出抓到的是**真实在用的日志文件**，没有因为名字不同抓错或抓空。历史命名兼容链（project.md ① 的 `LEGACY_APP_DIRS`）在诊断链路上同样成立。

---

## 后续（不在本 change 范围）

- 小批量试用的另两项阻断（错误文案映射表、macOS dmg 发布）仍待处理，见 2026-12-02 就绪度评估。
- 本 change 只解决"看得见现场"；**收到日志后如何分析**是工作流问题，不属代码。
