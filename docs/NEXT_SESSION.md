# 下次开工备忘

> 给人看的待办清单；新开对话时把本文件 + `STATUS.md` 一起丢给助手即可。

## 最近一次已推远程

- **分支**：`main`
- **提交**：`d1beb1a` — 发现帖（posts/comments/follows）、帖子详情（含视频 Web/原生 contain）、发帖/编辑、视频封面、`add_post_features` 迁移与 `schema.sql` 同步

## 建议优先顺序

1. **同步 `STATUS.md`**  
   - 表格里「评论 | 未做」已与现状不符，改为已完成或拆成「分页 / 失败提示」等子项。  
   - 在「commit 简史」里补一行 `d1beb1a`（可选）。

2. **生产库迁移**  
   - 新环境执行：`docs/database/migrations/add_post_features.sql`（或与你们迁移流程对齐）。

3. **部署（对应 STATUS §H）**  
   - 后端镜像 / `DATABASE_URL` / `JWT_SECRET` / `CORS_ORIGINS`  
   - 移动端 `EXPO_PUBLIC_API_BASE_URL` 指向生产 API

4. **测试与 CI**  
   - 为 `PATCH /api/posts/:id`（`posts.controller`）补 1～2 条 spec（成功 / 非作者 403）  
   - 本地：`apps/backend` 跑 `npm test`，`apps/mobile-v2` 跑 `npm run typecheck`

5. **真机回归（15 分钟）**  
   - 视频帖详情：全屏黑底、比例、评论抽屉、点赞  
   - 自己的帖：⋯ 菜单 → 再次编辑 → 保存；删除  
   - 发帖：图文 / 视频 + 封面首帧与自选帧

## 可选 / 中长期

- 分享、错误上报（Sentry）、访问日志（见 `STATUS.md` §6）  
- `expo-av` Video 已弃用提示 → 评估迁到 **`expo-video`**  
- 评论列表分页、发送失败重试文案

## 本地三命令（复制用）

```powershell
cd c:\Users\Administrator\Desktop\petmongo
docker compose up -d postgres
cd apps\backend; npm run start:dev
# 另开终端
cd c:\Users\Administrator\Desktop\petmongo\apps\mobile-v2; npm run start
```
