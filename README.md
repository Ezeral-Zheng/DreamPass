# DreamPass 梦渡

梦境社交 App 的全栈开发版本。当前包含社区、解梦、新建、消息、我的五个模块，以及本地 D1 持久化后端。

当前采用固定体验账号模式：不显示登录页，所有访客共用 `DEMO_USER_ID=1`，用户新建的梦境、点赞、收藏、评论和解梦记录都会写入本地数据库并在刷新后保留。业务表仍保留 `user_id`，未来可直接扩展真实账号体系。

## 后端开发

```bash
npm install
npm run db:migrate
npm run dev
npm run db:seed
```

核心 API：

- `POST /api/bootstrap`：初始化 Demo 用户、梦境、评论、互动和通知
- `GET|POST /api/dreams`：梦境列表与创建
- `GET|PATCH|DELETE /api/dreams/:id`：梦境详情与管理
- `POST /api/dreams/:id/interactions`：点赞 / 收藏切换
- `GET|POST /api/dreams/:id/comments`：评论
- `GET|POST /api/matches`：梦境匹配
- `GET|POST /api/messages`：消息与私信
- `POST /api/messages/:id/read`：标记已读
- `GET|POST /api/interpretations`：解梦报告
- `GET|POST /api/media-jobs`：图片 / 视频生成任务
- `GET /api/media-jobs/:id`：查询生成任务状态

图片、视频和 AI 解梦已抽象成可替换任务接口；当前默认实现是本地模拟任务，接入真实供应商时只需要替换任务 worker 和环境变量。

A full-stack DreamPass demo running on
[vinext](https://github.com/cloudflare/vinext), with Cloudflare D1 and Drizzle support.

## Prerequisites

- Node.js `>=22.13.0`

## Quick Start

```bash
npm install
npm run dev
npm run build
```

## Project Shape

- edit site code under `app/`
- `.openai/hosting.json` declares the `DB` binding used by the app
- `wrangler.jsonc` configures local D1 and the Drizzle migrations directory
- `db/schema.ts` contains the DreamPass domain model
- `drizzle/` contains generated D1 migrations
- `drizzle.config.ts` supports migration generation

## Workspace Auth Headers

Signed-in visitors receive both `oai-authenticated-user-id` and `oai-authenticated-user-email`. Private Sites require every visitor to sign in; public Sites may also have anonymous visitors, for whom neither header is present.

The user ID is stable for the same user on the same Site and different across Sites. Email and name are intended for display or contact purposes.

SIWC-authenticated workspace sites may also receive
`oai-authenticated-user-full-name` when the user's SIWC profile has a non-empty
`name` claim. The full-name value is percent-encoded UTF-8 and is accompanied by
`oai-authenticated-user-full-name-encoding: percent-encoded-utf-8`.

Treat the full name as optional and fall back to email when it is absent:

```tsx
import { headers } from "next/headers";

export default async function Home() {
  const requestHeaders = await headers();
  const userId = requestHeaders.get("oai-authenticated-user-id");
  const email = requestHeaders.get("oai-authenticated-user-email");
  const encodedFullName = requestHeaders.get("oai-authenticated-user-full-name");
  const fullName =
    encodedFullName &&
    requestHeaders.get("oai-authenticated-user-full-name-encoding") ===
      "percent-encoded-utf-8"
      ? decodeURIComponent(encodedFullName)
      : null;

  const displayName = fullName ?? email;
  // ...
}
```

## Optional Dispatch-Owned ChatGPT Sign-In

Import the ready-to-use helpers from `app/chatgpt-auth.ts` when the site needs
optional or required ChatGPT sign-in:

- Use `getChatGPTUser()` for optional signed-in UI.
- Use `requireChatGPTUser(returnTo)` for server-rendered pages that should send
  anonymous visitors through Sign in with ChatGPT.
- Use `chatGPTSignInPath(returnTo)` and `chatGPTSignOutPath(returnTo)` for
  browser links or actions.
- Pass a same-origin relative `returnTo` path for the destination after sign-in
  or sign-out. The helper validates and safely encodes it.
- Mark protected pages with `export const dynamic = "force-dynamic"` because
  they depend on per-request identity headers.

Dispatch owns `/signin-with-chatgpt`, `/signout-with-chatgpt`, `/callback`, the
OAuth cookies, and identity header injection. Do not implement app routes for
those reserved paths. Routes that do not import and call the helper remain
anonymous-compatible.

SIWC establishes identity only; it does not prove workspace membership. Use the
Sites hosting platform's access policy controls for workspace-wide restrictions,
or enforce explicit server-side membership or allowlist checks.

Use SIWC for account pages, user-specific dashboards, saved records, and write
actions tied to the current ChatGPT user. Leave public content anonymous.

## Useful Commands

- `npm run dev`: start local development
- `npm run build`: verify the vinext build output
- `npm test`: build the app and verify the rendered DreamPass shell
- `npm run db:generate`: generate Drizzle migrations after schema changes
- `npm run db:migrate`: apply migrations to the local D1 database
- `npm run db:seed`: seed the local database (requires the dev server)

## Learn More

- [vinext Documentation](https://github.com/cloudflare/vinext)
- [Drizzle D1 Guide](https://orm.drizzle.team/docs/get-started/d1-new)
