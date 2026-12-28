# CO Review Sync Worker（Cloudflare Worker + D1）

面向 GitHub Pages 静态前端的多设备进度同步后端，架构参考 `nihongo-2327`：

- **24 位个人同步码（免注册一键建档）**：不收集姓名、学号、邮箱；D1 `profiles` 表仅保存个人同步码的 `SHA-256` 摘要。
- **乐观锁 + 字段级三方合并（3-Way Merge）**：前端修改后 ~550ms 自动推送；多设备并发修改不同题/不同任务时服务端返回 `409 Conflict` 与最新快照，前端自动三方合并后重推，不互相覆盖。
- **严格 CORS 白名单**：仅放行 `https://ethandong16.github.io` 与本地开发端口，所有 POST 请求均强制校验 `X-Study: 1` 与 `Content-Type: application/json`。
- **离线兜底**：断网时自动暂存在浏览器 `localStorage`，联网后自动补传；随时支持导出/导入 JSON 备份。

## 部署与维护

```sh
cd worker
npx wrangler d1 execute co-review-sync --remote --file=schema.sql --yes
npx wrangler deploy
```

## 本地联调

```sh
cd worker
npx wrangler d1 execute co-review-sync --local --file=schema.sql --yes
npx wrangler dev --port 8787 --local
```
