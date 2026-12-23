# BOXÉ WORLD

Cloudflare Workers 部署源文件（v4.1.0）。

## 文件
- `worker.js`：单文件 Worker，内含网页并提供 `/version.json`。
- `version.json`：版本信息。

## 部署注意
本仓库目前只完成源文件存放，**尚未部署到 Cloudflare**。
部署前请先确认原 Worker 的环境变量、绑定和额外 API 路由，并保留可回滚版本。
不要创建新的 Worker 或更改现有 workers.dev 域名。

## 验证状态
- `worker.js` 已通过 Node.js 语法检查。
- 尚未进行 Cloudflare 线上部署、手机实机测试或 Supabase 云端读写验证。
