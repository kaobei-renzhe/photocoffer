# 施工单 · add-llm-result-cache

> ⚠️ **本 change 已于 2026-11-28 由 commit `1de3c24` 完成，此文件为回溯样板，不是待办任务。**
> 作用：示范 Trae 施工单的原子化写法——每项有明确文件、可判定完成条件、验收命令。新 change 照此格式写。

---

## ① 数据层

- [x] **T1 · schema 版本**：`src/main/db.ts` 将 `CURRENT_SCHEMA` 从 8 改为 9，注释追加"9 = LLM 结果缓存表（能力级结果缓存）"。完成条件：常量为 9，注释与版本链一致。
- [x] **T2 · migrationV9**：新增 `migrationV9`，以 `subStep('建 LLM 结果缓存表', …)` 建 `llm_cache` 表（8 列，主键 `cache_key`）与 `idx_llm_cache_capability` / `idx_llm_cache_last_hit`；全部 `IF NOT EXISTS`。完成条件：重复执行不报错。
- [x] **T3 · 注册迁移**：把 `{ version: 9, up: migrationV9 }` 追加到 `MIGRATION_STEPS`。完成条件：版本号连续 1…9，无缺口。
- [x] **T4 · 迁移断言**：`src/main/db.test.ts` 断言老库升级后 `llm_cache` 表存在、`CURRENT_SCHEMA` 为 9。完成条件：`npm test` 通过。

## ② 缓存核心

- [x] **T5 · 新建 cache.ts**：`src/main/llm/cache.ts` 实现 `isCacheable` / `makeCacheKey` / `readCache` / `writeCache` / `clearCache` / `cacheStats`。完成条件：导出齐全，类型通过。
- [x] **T6 · key 稳定性**：`canonicalize` 对象键排序、数组保序；`collectItemIds` 拍平嵌套去重；`fingerprintItems` 取 `file_mtime` 并排序；`CACHE_SCHEMA_VERSION = 1`。完成条件：键序不同等价输入 key 相同；改文件后 key 变化。
- [x] **T7 · 不可缓存能力**：`NON_CACHEABLE = new Set(['photo.socratic'])`；`photo.quality` / `photo.advice` / `photo.smartFilter` / `photo.autoTag` 可缓存。完成条件：socratic 不读不写。
- [x] **T8 · 命中与降级**：`readCache` 命中时 `hits + 1` / `last_hit_at = now`；读失败记 warn 并返回 null。完成条件：异常注入下主流程不失败。
- [x] **T9 · 写入与淘汰**：`writeCache` 用 `ON CONFLICT(cache_key) DO UPDATE` 刷新 payload 与 `hits = 0`；超 500 条按 `last_hit_at` 淘汰；写失败记 warn。完成条件：500 边界有断言。

## ③ 调用链接入

- [x] **T10 · runCapability 接入**：`src/main/llm/index.ts` 在能力可缓存且未 `force` 时先 `readCache`；命中直接返回，位于 `consumeQuota` / `noteLlmSuccess` / `noteLlmFailure` 之前；真正调用后才 `writeCache`。完成条件：静态检查命中路径无记账调用。
- [x] **T11 · force 参数**：`scorePhotos(itemIds, force = false)` → `runCapability('photo.quality', { itemIds }, { force })`；`force` 跳过读缓存但仍写回。完成条件：force 触发真实请求。
- [x] **T12 · 额度/熔断隔离**：命中分支不触碰额度与熔断；只有真实调用路径记账。完成条件：单测断言命中前后额度与熔断状态不变。

## ④ IPC 与界面

- [x] **T13 · 共享类型**：`src/shared/llm.ts` / `src/shared/types.ts` 增加 `CacheStats` 与 `llmCacheStats(): Promise<CacheStats>` / `llmCacheClear(capabilityId?: string): Promise<number>` 契约。
- [x] **T14 · preload 桥**：`src/preload/index.ts` 暴露 `llm:cache:stats` / `llm:cache:clear` 两个 `ipcRenderer.invoke` 通道。完成条件：渲染层可直接调用。
- [x] **T15 · 设置页**：`SettingsDialog.tsx` 展示"已缓存 N 条 · 命中 M 次""命中省下 M 次调用"与清理按钮。完成条件：统计与清理后数字刷新。

## ⑤ 验证与归档

- [x] **T16 · 单测**：补齐缓存命中/未命中、force、socratic 不缓存、额度与熔断不触发、统计与清理断言。
- [x] **T17 · 基线验证**：`npm run typecheck` 通过；`npm test` 全绿（38 文件 / 240 测试）。
- [x] **T18 · 提交与归档**：commit `1de3c24`；WorkBuddy 验证通过后直接归档（见 `archive/README.md`）。

---

## 施工边界（本 change 内不允许）

- 不改 `openspec/constitution.md`。
- 不改 `override` / `override_at` / `override_model` 三列的任何 SET 清单。
- 不改 `LEGACY_APP_DIRS` 历史项。
- 不引入本机失败自动切云端。
- 不改主题配色、快捷键、布局。
