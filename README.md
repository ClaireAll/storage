# Storage

主分支提供 Next.js 项目基础和空白首页，旧版业务功能保存在 `old-storage`。

## 本地开发

```bash
pnpm install --frozen-lockfile
pnpm dev
```

使用 `pnpm build` 构建生产版本，使用 `pnpm start` 运行。若在 `.env.local` 中配置 `PORT`，本地启动脚本会使用该端口。

## 部署与服务

Vercel 使用 Next.js 项目配置。生产环境变量在现有 Vercel 项目中管理，本地开发使用由 Git 忽略的 `.env.local`。

| 服务 | 环境变量 |
| --- | --- |
| Supabase | `NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`、`SUPABASE_SERVICE_ROLE_KEY` |
| Auth.js | `AUTH_SECRET` |
| 阿里云 OSS | `ALIYUN_OSS_ACCESS_KEY_ID`、`ALIYUN_OSS_ACCESS_KEY_SECRET`、`ALIYUN_OSS_BUCKET`、`ALIYUN_OSS_REGION`、`ALIYUN_OSS_PUBLIC_BASE_URL`，可选 `ALIYUN_OSS_ENDPOINT` |
| 阿里云百炼 | `DASHSCOPE_API_KEY`，可选 `DASHSCOPE_BASE_URL`、`WAN_IMAGE_MODEL` |

Supabase 迁移保存在 `supabase/migrations`。Next.js 构建与部署流程无需执行数据库迁移。
