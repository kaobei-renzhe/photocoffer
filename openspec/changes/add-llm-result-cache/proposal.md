# Change 提案 · add-llm-result-cache（LLM 能力结果缓存）

> 状态：**回溯样板 · 已归档**。本 change 已于 **2026-11-28** 由 commit `1de3c24` 完成（`feat(llm): 增加能力结果缓存并支持强制重新生成`）。
> 本目录不是待施工任务，而是后续 Trae 施工参照的标准四件套样板。建立日期：2026-11-29。

---

## ① Why（为什么改）

同一张照片反复跑同一能力（如 AI 评分）会重复请求模型、重复消耗额度；尤其"设置 → 重算评分"或误触重复点击时，用户为同一份输入付了多次钱。原实现没有任何结果复用机制，且模型失败/成功记账与额度扣减耦合在真实调用路径上。

需要一个**能力级结果缓存**：输入相同（含模型指纹与照片文件指纹）就复用结果，让重复调用不再产生真实模型请求；同时提供 `force` 让用户能强制重新生成，并提供统计与清理入口。

**核心不变式**：缓存只省钱，不改变本机/云端边界、不扣额度、不记调用、不影响熔断、不覆盖人工结论。

---

## ② What Changes（影响范围）

| 层 | 文件 | 改动 |
| --- | --- | --- |
| DB | `src/main/db.ts` | `CURRENT_SCHEMA` 8 → 9；新增 `migrationV9` 建 `llm_cache` 表与两个索引；注册到 `MIGRATION_STEPS` |
| 主进程 | `src/main/llm/cache.ts`（新增） | key 生成（sha256）、规范化输入、照片 `file_mtime` 指纹、读/写/统计/清理，读写失败降级为 warn |
| 主进程 | `src/main/llm/index.ts` | `runCapability` 接入缓存命中与 `force` 绕过；命中分支置于额度/熔断记账之前；`scorePhotos(itemIds, force)` |
| 共享类型 | `src/shared/llm.ts` / `src/shared/types.ts` | `CacheStats` 类型；`llmCacheStats` / `llmCacheClear` IPC 契约 |
| 桥接 | `src/preload/index.ts` | `llm:cache:stats` / `llm:cache:clear` 两个 IPC 通道 |
| 渲染 | `src/renderer/src/components/SettingsDialog.tsx` | 展示"已缓存 N 条 · 命中 M 次 / 命中省下 M 次调用"与清理入口 |
| 测试 | 相关 `*.test.ts` | schema 迁移、缓存读写/淘汰/统计、`force` 绕过、额度与熔断不触发、socratic 不缓存 |

**非目标（不改）**：本机/云端自动切换、额度规则本身、`override` 三列与四态判定、`LEGACY_APP_DIRS`、主题配色、快捷键与布局。

---

## ③ Acceptance Criteria（验收标准 · 11 条）

1. `CURRENT_SCHEMA = 9`，`MIGRATION_STEPS` 新增 `migrationV9`，建表与索引均 `IF NOT EXISTS`；空库与老库升级两条路径均通过且重复执行幂等。
2. `llm_cache` 表包含 `cache_key` / `capability_id` / `model_id` / `item_ids` / `payload` / `created_at` / `last_hit_at` / `hits`，并有 `idx_llm_cache_capability` 与 `idx_llm_cache_last_hit` 两个索引。
3. 缓存 key 由缓存版本号、能力 id、模型 id/model/baseUrl、规范化输入、照片 `file_mtime` 指纹拼成并 sha256；键序不同的等价输入命中同一条；换模型或覆盖照片文件后不命中旧结果。
4. 命中时 `hits + 1`、`last_hit_at` 刷新；重复同一请求不再产生真实模型调用。
5. **命中不调用 `consumeQuota`** —— 不扣额度、不扣次数。
6. **命中不调用 `noteLlmSuccess` / `noteLlmFailure`** —— 不记调用、不改变熔断状态。
7. `photo.socratic` 不读不写缓存（对话式能力每次输入不同）；其余 `photo.quality` / `photo.advice` / `photo.smartFilter` / `photo.autoTag` 可缓存。
8. `force = true` 绕过缓存强制重新生成，并把最新结果写回缓存；`scorePhotos(itemIds, force)` 行为一致。
9. 缓存上限 500 条，超限按 `last_hit_at` 淘汰最久未命中条目；覆盖写刷新 `last_hit_at` 不会误淘汰活跃条目。
10. 提供统计与清理：`llmCacheStats` / `llmCacheClear`（可按 capability_id 清理或全清），设置页可见命中与缓存条数；读/写缓存失败降级为 warn，主流程不受影响。
11. `npm run typecheck` 通过；`npm test` 全绿（38 文件 / 240 测试）；无 failing test 被删除或跳过。

---

## ④ 与宪章的对应

- I 边界透明：缓存不改变执行方，命中结果仍可追溯到原模型 id。
- II 用户数据：缓存只存模型输出，不写 `override` 三列。
- III 迁移：+1 且幂等，见验收 1。
- IV 验证：见验收 11。
- V 本地优先：缓存是本地表，离线可用，不引入联网路径。
