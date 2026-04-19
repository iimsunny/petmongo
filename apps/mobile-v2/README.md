# Pétmongo Mobile v2

全新主线版本。相比 `apps/mobile`（存量）的变化：

- TypeScript 全面替换 JS
- React Navigation（Stack + BottomTab）替换巨型 `App.js` switch
- API / 状态 / 组件 / 屏幕 分层拆分
- `zustand` 管理登录态与城市选择
- `expo-secure-store` 持久化登录凭证
- `app.config.ts` 提供正式的 `bundleIdentifier` / `package` / 权限声明
- Web 默认走 `http://localhost:3000`；可通过 `EXPO_PUBLIC_API_BASE_URL` 覆盖

## 开始

```bash
cd apps/mobile-v2
npm install
cp .env.example .env      # 可选
npm run start             # 按 w 打开 Web，或扫码 Expo Go
```

## 结构

```
apps/mobile-v2/
├── App.tsx                # 根：SafeArea + Navigation
├── app.config.ts          # Expo config (bundleId / 权限)
├── index.ts               # registerRootComponent
├── src/
│   ├── api/               # client + resourceApi / discoverApi / authApi / usersApi
│   ├── components/        # ResourceCard / CategoryChip / ScreenHeader
│   ├── navigation/        # RootNavigator + TabNavigator + types
│   ├── screens/           # Home / Discover / Publish / Profile / Auth / ResourceDetail
│   ├── store/             # sessionStore / cityStore
│   ├── theme/             # colors / spacing
│   └── types/             # 共享业务类型
```

## 从旧版迁移对照

| 旧 (`apps/mobile`) | 新 (`apps/mobile-v2`) |
|---|---|
| `App.js` 全屏状态机 | `navigation/RootNavigator` + 独立 screens |
| `src/api/*.js` | `src/api/*.ts`（类型安全） |
| `src/components/ResourceCard.js` | `src/components/ResourceCard.tsx` |
| `src/theme/colors.js` | `src/theme/colors.ts`（`as const`） |
| `app.json`（默认脚手架） | `app.config.ts`（正式 bundleId + 权限） |

## 待补屏幕

- 发现页（社区内容、搜索、筛选）：`DiscoverScreen.tsx` 目前是占位
- 发布页（资源提交 / 发帖 / 草坪提交）：`PublishScreen.tsx` 目前是占位
- 我的资料编辑页 / 宠物档案页
- 隐私政策 / 用户协议 / 账号注销

按屏从 `apps/mobile/App.js` 逐个搬过来即可；API 层已对齐。
