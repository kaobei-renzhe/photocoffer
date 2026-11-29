# Delta 规格 · llm-capability（add-llm-result-cache）

> 变更类型：ADDED / MODIFIED。仅描述本 change 引入的差异；完整当前事实见 `openspec/specs/llm-capability/spec.md`。
> 状态：已由 commit `1de3c24`（2026-11-28）实现并归档。

---

## ADDED Requirements

### Requirement: LLM 结果缓存表

系统 SHALL 在 SQLite 中提供 `llm_cache` 表，以能力级结果复用避免同一输入的重复模型调用。表结构包含 `cache_key`（主键）、`capability_id`、`model_id`、`item_ids`、`payload`、`created_at`、`last_hit_at`、`hits`；并建 `idx_llm_cache_capability` 与 `idx_llm_cache_last_hit` 索引。该变更 SHALL 使 `CURRENT_SCHEMA` 从 8 增至 9，并通过幂等的 `migrationV9` 落地。

#### Scenario: 老库升级建表幂等

- **WHEN** 一个 `user_version = 8` 的库启动并执行迁移
- **THEN** `llm_cache` 表与两个索引存在，`user_version` 为 9，重复执行迁移不报错也不丢数据

### Requirement: 缓存键由模型与图片指纹决定

系统 SHALL 用缓存版本号、能力 id、模型 id/model/baseUrl、规范化后的输入以及输入中照片的 `file_mtime` 指纹生成 sha256 缓存键。对象键顺序不同但语义相同的输入 SHALL 生成相同键；模型变化或照片文件被覆盖 SHALL 生成不同键。

#### Scenario: 等价输入命中同一条

- **WHEN** 同一能力、同一模型，以键序不同的等价 JSON 输入调用两次
- **THEN** 两次生成相同的 `cache_key`

#### Scenario: 换模型或覆盖图片失效

- **WHEN** 模型 id/model/baseUrl 任一变化，或输入照片的 `file_mtime` 变化
- **THEN** 新 `cache_key` 与上次的不同，不命中旧结果

### Requirement: 命中不记账

缓存命中 SHALL 只更新 `hits` 与 `last_hit_at` 并返回结果；SHALL NOT 调用 `consumeQuota`，SHALL NOT 调用 `noteLlmSuccess` 或 `noteLlmFailure`，因此不扣额度、不记调用、不影响熔断状态。

#### Scenario: 重复评分只记一次账

- **WHEN** 同一张照片连续评分两次，第二次命中缓存
- **THEN** 第二次无模型请求，额度与熔断状态与第一次调用后完全相同，`hits` 增加 1

### Requirement: 强制重新生成

系统 SHALL 支持 `force` 选项绕过读缓存，强制发起真实模型调用并把最新结果写回缓存；`scorePhotos(itemIds, force)` SHALL 把该选项透传到能力执行层。

#### Scenario: force 绕过缓存

- **WHEN** 已有缓存结果，调用方传入 `force = true`
- **THEN** 发起真实模型请求，缓存被刷新为最新结果

### Requirement: 不可缓存的能力

`photo.socratic` SHALL NOT 读缓存也 SHALL NOT 写缓存。`photo.quality` / `photo.advice` / `photo.smartFilter` / `photo.autoTag` 的成功结果可缓存。

#### Scenario: 对话式能力每次都真实调用

- **WHEN** 连续两次调用 `photo.socratic`
- **THEN** 两次都发起真实模型请求，`llm_cache` 中无该能力的条目

### Requirement: 容量与降级

缓存 SHALL 最多保留 500 条，超出时按 `last_hit_at` 淘汰最久未命中的条目；读写缓存失败 SHALL 记 warn 并按未命中处理，不得把已成功的模型结果变成异常。系统 SHALL 提供按能力或全量清理与统计入口。

#### Scenario: 超限淘汰

- **WHEN** 缓存已有 500 条，再写入一条新结果
- **THEN** 条目数仍为 500，`last_hit_at` 最久未命中的一条被移除

---

## MODIFIED Requirements

### Requirement: 能力执行流程（原：直接调用模型）

能力执行流程从「每次调用模型」修改为「缓存可命中则复用，未命中或 `force` 才调用模型并写回缓存」。命中分支 SHALL 位于额度扣减与熔断记账之前；真实调用路径的成功/失败记账行为保持不变。

#### Scenario: 首次调用与后续调用

- **WHEN** 首次调用某可缓存能力，随后以相同输入再次调用
- **THEN** 首次真实调用并写缓存，后续命中缓存直接返回；两次的模型返回内容一致

---

## 未修改（显式声明）

- 本机/云端边界与失败处理（宪章 I）不变。
- `override` / `override_at` / `override_model` 三列与四态判定不变（宪章 II）。
- `LEGACY_APP_DIRS` 历史项不变。
- 主题 token、快捷键、布局不变。
