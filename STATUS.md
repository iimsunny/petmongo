# Pétmongo 项目进度交接单

> 最后更新：2026-04-26
> 远程仓库：https://github.com/iimsunny/petmongo（Private）
> 本地路径：`c:\Users\Administrator\Desktop\petmongo`

---

## 1. 一句话结论

后端生产化 + 移动端 v2 主流程闭环 + 关键路径单测覆盖。**下一步进入部署上线（H）**。

---

## 2. 已完成里程碑

### C. 工程基础
- Monorepo：`apps/backend`（NestJS）/ `apps/mobile`（老 JS，参考用）/ `apps/mobile-v2`（新 TS，主力）
- `docker-compose.yml` 一键起本地 Postgres（端口 `5432`）
- `docs/database/` 结构：`schema.sql` + `seed.sql` + `migrations/`
- GitHub Actions CI：Backend lint+build / Mobile type-check / Docker smoke
- `.gitignore` 干净，垃圾产物全部排除

### A. 后端生产化（apps/backend）
- `ConfigModule` 统一环境变量
- `JwtAuthGuard` 全局守卫 + `@Public()` 旁路 + `@CurrentUser()` 注入
- DTO + `class-validator` 全局校验
- 全局异常过滤器（DB 错误脱敏）
- Helmet + CORS（`CORS_ORIGINS` env 可控）
- `@nestjs/throttler` 全局限流 + auth 端点收紧
- `/api/health` 和 `/api/health/db`
- 多阶段 Dockerfile，non-root 用户，healthcheck
- 密码 `pbkdf2 + timingSafeEqual`

### B. 移动端 v2（apps/mobile-v2）
| 屏 | 状态 |
|---|---|
| 登录/注册/一键登录 | ✅ |
| Home（首页 + 收藏心心） | ✅ |
| Discover（2 列瀑布 + 收藏心心） | ✅ |
| Publish（双模发布 + 图片选择上传） | ✅ |
| Profile + Edit（含头像/封面上传） | ✅ |
| 资源详情（相册 / 复制位置 / 收藏 / 提交者卡） | ✅ |
| Profile 三段：我的帖 / 我提交的 / 我的收藏 | ✅ |
| 评论 | ⚪ 未做 |

### D′. 本地图片上传（替代 OSS 一期）
- 后端：`POST /api/uploads/image`，本地落到 `public/media/<yyyy>/<mm>/<subdir>/<uuid>.<ext>`，`ServeStaticModule` 静态托管
- 抽象 `StorageProvider` 接口 + `LocalStorageProvider` 实现，未来切 OSS 只需替换 Provider，API 契约不变
- 前端 `ImagePickerField` 通用组件，平台兼容（web fetch blob / native FormData）

### E. 资源详情页（v2）
- 顶栏自定义返回 + 收藏按钮
- 相册（多图横滑）/ 单图 / 占位
- 位置提示（web 一键复制）/ 安全提示 / 推荐时段
- 提交者卡 + 待审核提示
- 下拉刷新

### G. 后端单元测试（关键路径）
- jest + `@nestjs/testing`，所有 spec 在 `apps/backend/src/**/*.spec.ts`
- 覆盖：`AuthController`（register / login / one-click，含密码哈希、错误情况）
- `ResourcesController`（list / detail / 创建：城市新建、分类不存在、必填校验）
- `FavoritesController`（添加 / 删除 / 列表，含参数校验）
- `MeController`（我的发布 / 我的提交，含状态过滤）
- 共 **29 个测试** 全绿；CI 中作为 backend job 的强校验步骤
- 全部用 mock `DatabaseService.query`，不依赖真实 PG（CI 也能跑）

### F. 我的发布 / 提交 / 收藏
- 数据库迁移：`discover_posts.author_id` + 新建 `favorites` 表（`(user_id, target_type, target_id)` 唯一）
- 后端：`/api/me/posts`、`/api/me/resources`、`/api/me/favorites`、`POST/DELETE /api/favorites`
- list / detail（resources、discover_posts）登录态下返回 `favorited` 字段
- `JwtAuthGuard` 在 `@Public` 路由下也尝试解析 token（成功附带 user，失败放行）
- 前端：`FavoriteButton` 共享组件 + 三个面板 tab + 卡片右上角心心
- 端到端 smoke 已验证（POST/DELETE 收藏、list/detail 的 `favorited` 字段、`/me/*` 三个接口均 OK）

---

## 3. 下一步（按顺序）

### H. 部署上线
- 服务器（轻量应用服务器 2c4g 起）
- 托管 Postgres（RDS / 自建）
- 域名 + HTTPS（Nginx + Let's Encrypt 或直接 Caddy）
- 部署脚本：`docker compose --profile prod up -d`
- 替换生产密钥：`JWT_SECRET`、DB 密码、OSS key

### I. 打包上架（App Store / 各安卓市场）

---

## 4. 下次如何快速接手

### 本地启动（3 条命令）

```powershell
cd c:\Users\Administrator\Desktop\petmongo

# 1) 起数据库
docker compose up -d postgres

# 2) 起后端
cd apps/backend
npm install
npm run start:dev
# → http://localhost:3000

# 3) 起 mobile-v2
cd ../mobile-v2
npm install
npm run start
# 按 w 开 Web；按 a 开 Android；用 Expo Go 扫码开实机
```

### 常见卡点速查

| 症状 | 原因 | 解决 |
|---|---|---|
| 后端 500 `ECONNREFUSED 127.0.0.1:5432` | Docker 没起 | `docker compose up -d postgres` |
| 后端 500 `password authentication failed` | `.env` 密码和 compose 不一致 | 检查 `apps/backend/.env` 的 `DATABASE_URL` |
| 后端 500 `relation "resources" does not exist` | 没导 schema | 看 `docs/database/README.md` 一节 |
| 端口冲突 5432 | 本机有 Windows 版 Postgres | compose 改 `-p 5433:5432` + 同步改 `.env` |
| Mobile 连不上后端 | IP 不对 | `apps/mobile-v2/.env.example` 参考，设 `EXPO_PUBLIC_API_BASE_URL` |

---

## 5. 仓库 commit 简史（按时间倒序，部分）

```
G        test(backend): unit tests for auth / resources / favorites / me
362679e  feat(me,favorites): my posts/resources/favorites + favorite buttons
7357fb6  feat(resources): full resource detail page in mobile-v2
596bdca  feat(uploads): local image upload with replaceable storage abstraction
0546b3d  fix(backend,ci): resolve lint/build errors exposed by CI
4566fd3  chore: repo cleanup + restructure docs/database
ac196c7  feat(mobile-v2,backend): migrate Discover/Publish/Profile screens
ae3a4b3  feat(backend): production-grade auth + validation + health + throttling
2525241  init: monorepo scaffolding + mobile-v2 skeleton + docker infra
```

---

## 6. 重要约束 & 安全 TODO（上线前必做）

- [ ] **换 JWT_SECRET**：`apps/backend/.env` 里 `JWT_SECRET` 现在是 `dev-only-change-me`
- [ ] **换 DB 密码**：`petmongo_pwd` 只适合 dev
- [ ] **OSS 用 RAM 子账号 + 最小权限**（D 阶段落地）
- [ ] **确认 GitHub 仓库隐私设置**：当前 Private ✅
- [ ] **确认没有 .env 被追踪**：`git ls-files | rg '\.env$'` 必须为空
- [ ] **加错误上报**（Sentry 或等价物）
- [ ] **加访问日志**（至少落到文件，后续接聚合）

---

## 7. 目录速查

```
petmongo/
├── .github/workflows/ci.yml         # CI 配置
├── apps/
│   ├── backend/                     # NestJS 主体
│   │   ├── src/
│   │   │   ├── auth/                # JWT 登录/注册/一键登录
│   │   │   ├── common/              # Guard / Filter / Decorator
│   │   │   ├── database/            # pg Pool 封装
│   │   │   ├── health/              # /api/health
│   │   │   └── [categories|cities|discover|resources|users]/
│   │   ├── .env.example
│   │   └── Dockerfile
│   ├── mobile/                      # 老 JS 版（参考用，别编辑）
│   └── mobile-v2/                   # ⭐ 主力 TS 版
│       └── src/
│           ├── api/                 # client + 各领域 API
│           ├── navigation/          # 路由
│           ├── screens/             # 屏（Home/Discover/Publish/Profile/…）
│           ├── store/               # Zustand（session/city）
│           ├── components/          # 复用组件
│           └── theme/               # 颜色/间距
├── docs/
│   ├── app_framework.md
│   └── database/
│       ├── README.md
│       ├── schema.sql               # ⭐ 主 schema
│       ├── seed.sql
│       └── migrations/              # 历史一次性 SQL
├── docker-compose.yml
├── README.md
└── STATUS.md                        # ← 你正在看这个
```

---

## 8. 未决策小事项（可改可不改）

- `apps/mobile`（老 JS 版）什么时候删？建议等 mobile-v2 完成资源详情页后一起清
- 是否把仓库改 Public 展示？默认 Private 更安全，等有 demo 截图时再议
- 是否接 Sentry？免费额度够用，推荐 H 阶段一起做
