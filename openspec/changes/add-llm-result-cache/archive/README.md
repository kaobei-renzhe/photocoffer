# 归档说明 · add-llm-result-cache

**归档日期**：2026-11-29
**实现提交**：`1de3c24` — `feat(llm): 增加能力结果缓存并支持强制重新生成`（2026-11-28）
**归档决定**：直接归档，不再走 Trae 施工流程。

---

## 为什么直接归档

本 change 的实现、自测与提交在 SDD 骨架建立**之前**已经完成。2026-11-29 建立 `openspec/` 与 `AGENTS.md` 时，按"回溯缓存功能作为后续施工参照样板"的决策，把已落地功能反向整理成标准四件套，因此不存在待施工内容。

---

## 验收依据

| 项 | 结果 |
| --- | --- |
| `npm test` | 全绿，**38 文件 / 240 测试**（2026-11-29 复跑确认） |
| `CURRENT_SCHEMA` | 9，`migrationV9` 已注册，建表/索引幂等 |
| 缓存命中不扣额度 | 命中分支在 `consumeQuota` / `noteLlm*` 之前，单测覆盖 |
| `photo.socratic` 不缓存 | `NON_CACHEABLE` 集合覆盖，单测覆盖 |
| `force` 绕过 | `scorePhotos(itemIds, force)` 透传，单测覆盖 |
| IPC 与设置页 | `llm:cache:stats` / `llm:cache:clear` 与命中/清理展示已接通 |
| 宪章 I–V | 无冲突：未改边界、未碰 override 三列、迁移 +1、验证齐备、纯本地缓存 |

---

## 样板用途

后续 change 以本目录为参照：

1. `proposal.md` 写清 Why / 影响范围 / 可判定的验收条款。
2. `tasks.md` 按层拆成原子施工单，每项有文件、完成条件、验证命令。
3. `specs/<domain>/spec.md` 只写 ADDED / MODIFIED，用 `Scenario` 给出 WHEN / THEN。
4. 验证通过后把 change 移入 `archive/`，并写明归档理由与证据。

> 本目录保持原样作为历史样板，不要在后续施工中改动其内容。
