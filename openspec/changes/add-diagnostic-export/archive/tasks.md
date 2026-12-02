# 施工单 · add-diagnostic-export（诊断日志导出）

> 规模判定：**中改动**（§7 第 2 条：单能力域 + 明确验收）。只写 `tasks.md` + 验收清单，不写 `proposal.md`。
> 为什么做：小批量试用时开发者拿不到用户现场——日志写在磁盘上但没有出口，渲染异常不触发进程级 crash 兜底，等于闭眼迭代。这是就绪度评估里最 blocking 的一项（约 2h）。
> 目标：用户能在设置页一键导出一份脱敏的诊断包，开发者拿到后能看懂发生了什么。

## 现状基线（已核实，别重复调研）

- `src/main/logger.ts` 已有完整日志落盘：`userData/logs/photocoffer.log`，5MB×4 轮转，`redact()` 脱敏 home 路径，meta 截断 1000 字符，写失败吞异常。
- `logger.ts:99 ensureLogDir()` 与 `logger.ts:110 currentLogFile()` **全项目零调用**——现成的函数直接用。
- `src/main/ipc.ts:1380 settings:export` 是现成的 `showSaveDialog` 模式，照抄。
- `src/main/zip.ts:42 ZipWriter` 有 `addFile(name, Buffer, compress)` / `finish()`，`backup.ts` 已在用，直接复用。
- `src/main/ipc.ts:1361 app:info` 已返回 `{ version, userData, modelsDir }`，诊断包直接引用，不要另造版本字段。
- `src/preload/index.ts` 是 contextBridge 模式，`appInfo`/`exportSettings` 已在桥上。
- `src/renderer/src/components/SettingsDialog.tsx` 有 5 个 tab（`appearance|llm|semantic|storage|about`），**关于页**已有「打开数据目录」「配置导出/导入」，诊断导出放这里最自然。
- `src/renderer/src/components/HelpDialog.tsx` 有「常见问题」section，可加一条"出问题怎么把日志发给开发者"。

---

## 施工任务

### T1 主进程：新增 `diag:export` IPC

**文件**：`src/main/ipc.ts`

- 新增 `ipcMain.handle('diag:export', async () => {...})`，照抄 `settings:export` 的 dialog 模式：
  - `dialog.showSaveDialog({ title: '导出诊断日志', defaultPath: join(app.getPath('documents'), 'photocoffer-diagnostic.zip'), filters: [{ name: 'ZIP', extensions: ['zip'] }] })`
  - `canceled` 或无 `filePath` → 返回 `null`，不报错
- 用 `ZipWriter` 打包以下内容：
  - `currentLogFile()` 指向的当前日志（若文件不存在，跳过而不是失败）
  - 轮转文件 `.1`–`.4`（存在的才加）
  - `diagnostic.json`：`app:info` 的字段 + `{ exportedAt: ISO 时间, platform: process.platform, arch: process.arch, electron: process.versions.electron, node: process.versions.node }`
- **隐私**：日志本体已由 `logger.redact()` 脱敏，不要在 zip 里额外塞 config.json / library.db / API Key / 图库路径清单。
- 写入失败 → `notify` 或 throw 让 UI 显示错误，不要静默吞掉（这是用户主动点的操作）。
- 完成条件：调用后生成 zip，内含日志与 diagnostic.json；取消对话框不产生文件。

### T2 主进程：新增 `diag:openLogDir` IPC

**文件**：`src/main/ipc.ts`

- `ipcMain.handle('diag:openLogDir', async () => { const dir = await ensureLogDir(); await shell.openPath(dir) })`
- 完成条件：目录不存在时能自动创建再打开（`ensureLogDir` 已实现）。

### T3 preload 桥：暴露两个方法

**文件**：`src/preload/index.ts`

- 按现有模式加：
  - `exportDiagnostic: () => ipcRenderer.invoke('diag:export')`
  - `openLogDir: () => ipcRenderer.invoke('diag:openLogDir')`
  - `onRendererError` 用的单向发送（如 `reportRendererError: (payload) => ipcRenderer.invoke('diag:rendererError', payload)`）
- **类型声明在 `src/shared/types.ts:789` 的 `window.api` 接口**（不是 preload 的 `.d.ts`，preload 目录只有 `index.ts`）。照 `exportSettings: () => Promise<SettingsExportResult | null>` 的样子补 3 个方法的签名，保证 TS 严格模式下可用。
- **重要**：不要给方法起 `diag:` 之类与 IPC channel 同名的别名，沿用语义化命名（与 `exportSettings` 一致）。

### T4 UI：关于页加「导出诊断日志」入口

**文件**：`src/renderer/src/components/SettingsDialog.tsx`

- 在关于页（tab=`about`）的「打开数据目录」附近加两个按钮：
  - 「导出诊断日志」→ 调 `window.api.exportDiagnostic()`（或实际桥名），返回路径后用现有 `setTransferMsg` 显示"已导出到 …"
  - 「打开日志目录」→ 调 `window.api.openLogDir()`
- 文案要说清用途："出问题时把这份压缩包发给开发者，里面是脱敏的运行日志"。
- 失败时显示错误信息（复用关于页现有的错误提示样式），不要只 console.error。
- 完成条件：两个按钮可点、有反馈、失败可见。

### T5 UI：帮助页 FAQ 加一条

**文件**：`src/renderer/src/components/HelpDialog.tsx`

- 在 `FAQS` 数组加一条：问题"出问题了怎么把日志发给开发者？"，答案指向设置 → 关于 → 导出诊断日志，并说明日志已脱敏。
- 完成条件：帮助页能看到这条 FAQ。

### T6 渲染侧兜底：窗口错误写回主进程日志

**文件**：`src/preload/index.ts`（或新建轻量 hook，按现有结构选更自然的一处）

- 用 `window.addEventListener('error', ...)` 与 `window.addEventListener('unhandledrejection', ...)` 捕获渲染侧异常，经 IPC 写回主进程 `log.error('renderer', ...)`。
- 新增一个单向 IPC（如 `diag:rendererError`），**只写日志、不弹窗、不改 UI**，避免与现有错误提示重复。
- 记录内容：message / stack 前 1000 字符 / 当前 URL（本地 file:// URL 不含敏感信息）；沿用 logger 的脱敏。
- 完成条件：手动触发一个渲染异常，`photocoffer.log` 里出现 `[error] renderer:` 记录。

### T7 测试与验证

- 新增 `src/main/diagnostic.test.ts`（或并入已有 IPC 测试文件）：
  - 用临时目录造一个假日志文件 + 两个轮转文件，调导出函数（抽取成可测的纯函数更稳，但不要为此大改架构）
  - 断言：zip 内含预期条目、diagnostic.json 字段齐全、无 config.json / library.db
  - 断言：日志文件不存在时不抛错
- `npm run typecheck` 通过
- `npm test` 全绿，**38 文件 / 240 测试基线只增不减**
- 手工验收：启动 app → 设置 → 关于 → 点「导出诊断日志」→ 选路径 → 打开 zip 确认内容 → 点「打开日志目录」确认能打开

---

## 验收清单（交付时逐条打勾）

- [x] `diag:export` / `diag:openLogDir` / `diag:rendererError` 三个 IPC 已注册，preload 已暴露对应方法，类型声明完整
- [x] 导出 zip 含当前日志 + 轮转日志 + `diagnostic.json`；无 config.json / library.db / API Key
- [x] 取消保存对话框不产生文件、不报错
- [x] 日志目录不存在时 `diag:openLogDir` 能自动创建再打开
- [x] 关于页两个按钮可点、成功有路径反馈、失败有可见错误
- [x] 帮助页 FAQ 有"怎么把日志发给开发者"条目
- [x] 渲染侧异常写回 `[error] renderer:` 日志（链路复核通过；isolated world 跨 realm 隐患已修）
- [x] `npm run typecheck` 通过；`npm test` 全绿（39 文件 / 242 测试）
- [x] 手工验收：截图确认 UI 入口与 zip 内容（2 文件：diagnostic.json + lunaris.log，无敏感文件）

## 边界（硬约束）

- **不改** `openspec/constitution.md`、不改 `src/main/db.ts` 的 schema/`CURRENT_SCHEMA`、不改 IPC 既有签名（只新增 channel）。
- **不改**配色、不动 `AGENTS.md`。
- 诊断包**不含**任何用户照片、图库路径清单、API Key、config.json、library.db。
- 日志导出是用户主动动作，**不自动上传、不联网**（宪章 V）。
- 任何一步失败都不要静默吞掉影响主流程；导出失败要明确告诉用户。
