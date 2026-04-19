# Pétmongo 数据库

本目录包含项目所需的 PostgreSQL 结构、种子数据与历史迁移脚本。

## 目录结构

```
docs/database/
├── README.md            # 本文件
├── schema.sql           # 主 schema（建表、索引、外键）
├── seed.sql             # 初始种子数据（分类、城市、示例资源等）
└── migrations/          # 历史一次性迁移脚本，按时间顺序保留
    ├── add_user_stats.sql
    ├── fix_encoding.sql
    ├── fix_encoding_grass.sql
    ├── insert_wulonghu.sql
    ├── update_discover_posts.sql
    ├── update_media_paths_wulonghu.sql
    ├── update_users.sql
    └── update_wulonghu_location.sql
```

## 初始化一个全新数据库

推荐使用项目根目录的 `docker-compose.yml`：

```powershell
docker compose up -d postgres

# 等容器 ready 后导入 schema + seed
docker cp docs/database/schema.sql petmongo-postgres:/tmp/schema.sql
docker cp docs/database/seed.sql   petmongo-postgres:/tmp/seed.sql

docker exec petmongo-postgres psql -U petmongo -d petmongo -f /tmp/schema.sql
docker exec petmongo-postgres psql -U petmongo -d petmongo -f /tmp/seed.sql
```

执行完毕后，`apps/backend` 里的 `.env` 使用：

```
DATABASE_URL=postgres://petmongo:petmongo_pwd@localhost:5432/petmongo
```

## 表结构概览

- `cities`、`categories`、`tags` 基础字典
- `users` 用户表（手机号/邮箱/昵称 + 宠物资料）
- `resources` 资源主表（草坪、咖啡馆、公园等）
- `resource_tags` 资源与标签关联
- `media_assets` 资源关联的图片/视频
- `submissions` 提交与审核记录
- `discover_posts` 社区帖子

## 约定

- 状态字段统一使用 `pending / approved / rejected` 轻量枚举
- 位置仅保留模糊提示 `location_hint`，不保存精确坐标
- 所有资源变更保留 `submissions` 作为审核链路
- 字段命名使用 `snake_case`，后端映射为 `camelCase` 返回给前端

## 迁移脚本说明

`migrations/` 里的脚本是历史遗留的一次性数据修复，已经被 `schema.sql` + `seed.sql` 的最新版本覆盖，仅作为变更追溯保留。**新建环境不需要执行它们**。
