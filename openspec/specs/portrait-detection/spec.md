# 规格 · portrait-detection（人像检测与人工结论）

> 当前事实规格（初稿）。核心不变式：**人工结论永远优先于模型结论**。

---

## ① 当前事实

- 结果表 `person_flags(item_id, has_person, score, model, updated_at)`，加列 `override` / `override_at` / `override_model`（schema 5）。
  - `override`：`NULL` = 无人工结论，`1` = 确认人像，`0` = 不是人像。
  - `override_model`：当时下结论的模型标识，用于追溯。
- 四态 verdict + 双阈值：`0.5` / `0.80`，将 `score` 分为确定/疑似/排除等态（向下兼容旧状态文案）；阈值只影响**模型结论**。
- 读取口径：`COALESCE(override, has_person)` —— 人工结论 > 模型结论（`src/main/portrait.ts` 有等价 TS 实现）。
- 人像模型的获取方式：**本地导入**，不提供下载入口（宪章 V）。
- 降级查询走 `auto_tags(category)` 索引（schema 8）。

---

## ② 硬约束

1. `override` / `override_at` / `override_model` 三列**永久保留**，不进任何 upsert 的 SET 清单；模型升级、重检、缓存回填都不得抹掉人工结论。唯一例外是用户显式"清除人工标记"，且必须单独可追踪。
2. upsert 只允许在 `ON CONFLICT DO UPDATE SET` 中刷新模型结论列（`has_person` / `score` / `model` / `updated_at`）；`INSERT` 列清单可以包含三列以便保留。
3. 所有读取/筛选/统计路径统一使用 `COALESCE(override, has_person)`；不得出现直接读 `has_person` 当作最终结论的新分支。
4. 四态判定与 0.5 / 0.80 双阈值是既有事实，改动需给出与原状态的映射与回归断言。
5. 不得新增模型下载入口或联网依赖；离线状态下使用本地已导入模型。

---

## ③ 判定 / 验收

- [ ] 静态检查：任何 `UPDATE … SET` / `ON CONFLICT … DO UPDATE SET` 中不含三列（例外路径有单独测试）。
- [ ] 行为断言：写入人工结论 → 换模型重检 → 三列不变，读取仍返回人工结论。
- [ ] `COALESCE(override, has_person)` 覆盖所有结论消费点；无遗漏的直接读 `has_person`。
- [ ] 双阈值边界（<0.5 / =0.5 / 0.5~0.8 / >=0.8）各有断言，四态映射与旧行为一致。
- [ ] 断网后人像检测仍可用（本地已导入模型），无下载入口。
- [ ] `npm run typecheck` 与 `npm test` 全绿。
