# Pétmongo

Pétmongo 是一个宠物友好资源与社区 App。宠物友好场所的信息常散落在社交帖子里。Pétmongo 将场所分类、位置、安全提示、推荐时段和验证状态放在同一张资源详情页，方便养宠人出门前参考。用户可以查找、收藏、提交资源，也可以分享图文和视频。

项目处于 **MVP 本地演示阶段**，使用 Codex 辅助开发。[查看项目进度](STATUS.md)

**作品集** · [全部项目](docs/portfolio.md) · [腹部 MRI → 合成 CT 技术案例](docs/portfolio.md#医疗影像项目) · [车载存储写入测试案例](docs/portfolio.md#车载存储写入测试工具)

## 界面导览

以下是本地 Web 版的真实运行截图。截图拍摄于本轮修改前，已裁去浏览器与桌面边缘，并遮盖账号信息。首页保留了当时的标签重复现象。

| 首页 · 按场所类型浏览 | 资源详情 · 出门前查看提示 | 发现 · 浏览与搜索社区帖子 |
| :---: | :---: | :---: |
| <img src="docs/screenshots/home.png" width="235" alt="资源首页，含类别筛选、收藏和验证状态"> | <img src="docs/screenshots/resource-detail.png" width="235" alt="五龙湖公园详情，含位置、安全提示和推荐时段"> | <img src="docs/screenshots/discover.png" width="235" alt="发现页，两列社区帖子和分类，账号已遮盖"> |

| 发布 · 发帖或提交资源 | 我的 · 查看帖子、提交与收藏 |
| :---: | :---: |
| <img src="docs/screenshots/publish.png" width="235" alt="发布页，含发帖与提交资源的切换"> | <img src="docs/screenshots/profile.png" width="235" alt="个人主页，含帖子、资源提交和收藏三个面板，账号已遮盖"> |

```mermaid
flowchart LR
    A["首页筛选场所"] --> B["详情查看位置、安全提示、推荐时段"]
    B --> C["登录后收藏"]
    D["登录后提交场所"] --> E["待审核资源"]
    F["发现社区帖子"] --> G["登录后发帖、评论与关注"]
```

## 本地运行

推荐 Node.js 20 和 Docker Desktop。在仓库根目录执行：

```bash
docker compose up -d --build
curl http://localhost:3000/api/health/db
```

首次使用新数据库卷时，PostgreSQL 自动按顺序导入 `schema.sql` 和 `seed.sql`。种子内容只用于演示。已有数据卷会保留现有数据，数据库说明见[初始化文档](docs/database/README.md)。

另开一个终端，在仓库根目录执行：

```bash
cd apps/mobile-v2
npm ci
npm run web
```

Web 默认访问 `http://localhost:3000`。本地演示可在应用里使用测试手机号和密码注册，再试发帖、提交和收藏。手机端使用 `npm run start`，并通过 `EXPO_PUBLIC_API_BASE_URL` 指向手机可访问的后端。默认 Compose 端口只绑定本机回环地址。

也可在本机运行 PostgreSQL。导入结构和种子后进入 `apps/backend`，复制 `.env.example` 为 `.env`，设置连接地址，再执行 `npm ci` 和 `npm run start:dev`。

| 配置 | 用途 |
| --- | --- |
| `DATABASE_URL` | 后端 PostgreSQL 连接。生产环境使用独立连接配置。 |
| `JWT_SECRET`、`JWT_EXPIRES_IN` | 签名密钥与有效期。本地密钥留空时会在启动时随机生成，重启后需重新登录。 |
| `CORS_ORIGINS` | 逗号分隔的后端跨域白名单。 |
| `EXPO_PUBLIC_API_BASE_URL` | 客户端访问的 API 地址。手机端可填写开发机的局域网地址。 |

## 技术栈

- `apps/mobile-v2` · Expo、React Native、TypeScript、React Navigation。当前客户端主线。
- `apps/backend` · NestJS、PostgreSQL、JWT、本地文件存储。
- `apps/mobile` · 旧版 Expo 客户端，保留用于历史参考。
- `docs/database` · 数据库结构、演示种子和历史迁移。
- `.github/workflows` · GitHub Actions，检查后端构建、测试、Docker 镜像和移动端类型。

## Codex 辅助开发实践

本轮维护根据真实截图定位了资源标签重复，也根据现有认证代码收紧了登录和公开账号资料。案例记录了改动、验证方法和限制。产品功能围绕资源与社区，Codex 用于开发过程。[阅读维护案例](docs/portfolio.md#codex-辅助开发案例)
