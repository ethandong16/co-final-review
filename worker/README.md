# CO Review Sync Worker（Cloudflare Worker + D1）

面向 GitHub Pages 静态前端的**邀请制多人隔离**云端同步后端：

- **邀请制准入（12 位邀请码 / 邀请链接）**：开放注册已关闭；管理员可在网页内「云同步 → 邀请与成员管理」一键生成一次性或限次/限时邀请链接，支持查看使用情况与随时吊销。
- **24 位个人同步码（每人独立隔离）**：受邀同学兑换邀请码后生成专属 24 位个人同步码，D1 `profiles` 表仅保存 `SHA-256` 摘要；前端 `localStorage` 也按用户 ID 分命名空间存储，不同同学之间进度、错题本、模考记录完全隔离。
- **乐观锁 + 字段级三方合并（3-Way Merge）**：前端修改后 ~550ms 自动推送；同一用户的多设备并发修改不同题/不同任务时服务端返回 `409 Conflict` 与最新快照，前端自动三方合并后重推，不互相覆盖。
- **严格 CORS 白名单**：仅放行 `https://ethandong16.github.io` 与本地开发端口，所有 POST 请求均强制校验 `X-Study: 1` 与 `Content-Type: application/json`。
- **离线兜底**：断网时自动暂存在浏览器该用户的独立 `localStorage`，联网后自动补传；随时支持导出/导入 JSON 备份。

## 部署与维护

```sh
cd worker
# 全新部署：
npx wrangler d1 execute co-review-sync --remote --file=schema.sql --yes
# 从旧版升级：
npx wrangler d1 execute co-review-sync --remote --file=migrate_invites.sql --yes

npx wrangler deploy
```

## 本地联调

```sh
cd worker
npx wrangler d1 execute co-review-sync --local --file=schema.sql --yes
npx wrangler dev --port 8787 --local
```
