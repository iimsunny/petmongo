# Pétmongo

宠物友好资源信息型 App。Monorepo 结构，当前包含：

```
petmongo/
├── apps/
│   ├── backend/     # NestJS + PostgreSQL API
│   ├── mobile/      # Expo 旧版（存量，后续归档）
│   └── mobile-v2/   # Expo + TypeScript + React Navigation（新主线）
├── docs/
│   ├── database/    # schema.sql / seed.sql / migrations
│   └── app_framework.md
├── docker-compose.yml
└── .github/workflows/ci.yml
```

## 快速开始（本地开发）

### 方式 A：Docker（推荐）
需要预装 Docker Desktop。

```bash
docker compose up -d
# 首次启动后导入 schema
docker compose exec postgres psql -U petmongo -d petmongo -f /docker-entrypoint-initdb.d/schema.sql
docker compose exec postgres psql -U petmongo -d petmongo -f /docker-entrypoint-initdb.d/seed.sql
```

后端会在 http://localhost:3000 可用。

### 方式 B：本机 Node + 本机 Postgres
1) 启动 Postgres，创建库 `petmongo`。
2) 后端：
```powershell
cd apps/backend
copy .env.example .env     # 首次
npm install
npm run start:dev
```
3) 移动端（新版）：
```powershell
cd apps/mobile-v2
npm install
npm run start              # 按 w 打开 Web，或手机扫码 Expo Go
```

## 环境变量

后端：复制 `apps/backend/.env.example` → `apps/backend/.env` 后填写。  
移动端：`EXPO_PUBLIC_API_BASE_URL` 指定后端地址（默认 Web 用 `http://localhost:3000`，手机用局域网 IP）。

## CI

GitHub Actions 在 push / PR 时会跑：后端 lint + build + test，Docker 镜像 smoke build，移动端 type-check。

## 上线前清单

见 `docs/launch-checklist.md`（待补）。当前待办的大项：
- [ ] JWT / ValidationPipe / Throttler / 全局异常过滤器
- [ ] 阿里云 OSS 上传接口 + 短信验证码
- [ ] 管理后台（审核队列、资源管理）
- [ ] 隐私政策 / 账号注销 / 合规页面
- [ ] 生产 HTTPS 部署 + 监控告警
