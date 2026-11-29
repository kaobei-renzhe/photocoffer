# 规格 · data-schema（数据结构与迁移）

> 当前事实规格（初稿）。任何 schema 改动需 Ask first，并遵守宪章 III。

---

## ① 当前事实

- `CURRENT_SCHEMA = 9`（`src/main/db.ts`），存于 SQLite `PRAGMA user_version`。
- 版本链：
  - 1 基础表与索引（含 FTS5 trigram 虚表与触发器）
  - 2 数据安全、配对/连拍/堆叠、语义索引、自动分类与 AI 评分
  - 3 文件夹层级与后续批次
  - 4 人像检测缓存 `person_flags`
  - 5 人像人工纠错：`override` / `override_at` / `override_model` 三列
  - 6 AI 评分物化到 `items.ai_score`
  - 7 分类类目 `tag_categories` 跟图库走，种入默认 14 类
  - 8 `auto_tags(category)` 索引，服务人像降级查询
  - 9 `llm_cache` 结果缓存表 + `idx_llm_cache_capability` / `idx_llm_cache_last_hit`
- 迁移入口：`MIGRATION_STEPS`，逐步执行；建表/建索引用 `IF NOT EXISTS`，加列经 `ensureColumn`。
- 历史目录迁移链：`LEGACY_APP_DIRS = ['砚白', '片匣', '月相', 'lunaris', '月巢', 'moonnest', 'image-nest']`（`src/main/index.ts`）。**历史项不可增删改**。
- 人像模型查找另有目录别名：`['lunaris', 'image-nest', 'moonnest', '月巢']`（`src/main/clip/models.ts`），属同一历史链，同样不可改。

---

## ② 硬约束

1. 加表或加列 → `CURRENT_SCHEMA` **恰好 +1**，并新增 `migrationVn` 到 `MIGRATION_STEPS`，版本号连续无缺口。
2. 每个迁移步骤必须幂等：老库可从任意版本启动并收敛；重复执行不报错、不丢数据。
3. `override` / `override_at` / `override_model` 三列**永久保留**，不进任何 upsert 的 SET 清单（用户显式清除标记是唯一例外，且必须可追踪）。见宪章 II 与 `portrait-detection` 域。
4. `LEGACY_APP_DIRS` 的历史项不可改；只能追加全新版本目录名，且必须 Ask first。
5. FTS 触发器只监听检索列（`name` / `note` / `url`）；改评分、旗标、`ai_score` 不得触发索引重建。
6. 不改变既有列语义：`mtime` 存拍摄时间、`file_mtime` 存文件修改时间（用于缓存指纹与"刷新图库"识别覆盖）。

---

## ③ 判定 / 验收

- [ ] diff 中 `CURRENT_SCHEMA` 增量恰为 1，`MIGRATION_STEPS` 只新增一步且版本号连续。
- [ ] 空库新建与 `user_version = 0` 老库升级两条路径均通过；重复迁移幂等。
- [ ] 不存在裸 `ALTER TABLE ADD COLUMN` 或裸 `CREATE TABLE` / `CREATE INDEX`。
- [ ] 人工结论写入后跑迁移与模型重检，三列值保持不变。
- [ ] `npm run typecheck` 与 `npm test` 全绿（基线 38 文件 / 240 测试）。
