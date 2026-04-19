# Pétmongo 项目进度交接单

> 最后更新：2026-04-19
> 远程仓库：https://github.com/iimsunny/petmongo（Private）
> 本地路径：`c:\Users\Administrator\Desktop\petmongo`

---

## 1. 一句话结论

后端生产化 + 移动端 v2 核心 4 屏已完成，**下一步做 OSS 图片上传（D 阶段）**，然后就可以部署 demo。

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
| Home（首页 / 发现） | ✅ |
| Discover（2 列瀑布 + 筛选） | ✅ |
| Publish（双模发布 + 表单校验） | ✅ |
| Profile + Edit | ✅ |
| 资源详情 | ⚪ 未迁 |
| 收藏/评论 | ⚪ 未迁 |

---

## 3. 下一步（按顺序）

### D. 阿里云 OSS 图片上传（下次首选）
**为什么**：Publish 现在让用户手填封面 URL，体验断裂；头像/封面也没法传。

**需要你准备**：
1. 阿里云 RAM 子账号（**不要主账号**）
2. 只给这一个 Bucket 的 read/write 自定义策略
3. 提供给我：
   - `OSS_REGION`（如 `oss-cn-shanghai`）
   - `OSS_BUCKET`
   - `OSS_ACCESS_KEY_ID`
   - `OSS_ACCESS_KEY_SECRET`
   - `OSS_PUBLIC_HOST`（可选，CDN 域名）

**技术方案**：后端 STS 临时凭证 + 客户端直传 OSS + `expo-image-picker` 选图 + 上传成功后回填 URL 到表单。

### E. 资源详情页迁到 v2
### F. 收藏 / 评论 / 已发布列表
### G. 后端单测（auth / resources 关键路径）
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

## 5. 仓库 commit 简史（当前在 main）

```
0546b3d fix(backend,ci): resolve lint/build errors exposed by CI
4566fd3 chore: repo cleanup + restructure docs/database
ac196c7 feat(mobile-v2,backend): migrate Discover/Publish/Profile screens
ae3a4b3 feat(backend): production-grade auth + validation + health + throttling
2525241 init: monorepo scaffolding + mobile-v2 skeleton + docker infra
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
