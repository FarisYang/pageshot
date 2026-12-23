# 截图服务

基于egg开发框架搭建的截图服务.

启动前设置 `EGG_COOKIE_SECRET` 环境变量，并为每个部署环境生成独立的随机值；同一部署中的实例必须使用同一个值。旧部署需轮换原先的固定签名密钥。

公开仓库不包含实际 `.env`、PaaS 部署描述文件和专有字体；`app_desc.yaml` 由部署方单独提供。Docker 和 PaaS 默认安装 Noto CJK 字体，如需保持原有字体排版，须由部署方自行安装有授权的字体并进行截图回归。

### 本地开发

```bash
$ npm i
$ npm run dev
$ open http://localhost:5000/
```

默认监听 `5000` 端口，可通过 `PORT` 修改。

### 截图接口

`POST /screenshot/`，请求体为 JSON：

| 字段 | 说明 | 默认值 |
| --- | --- | --- |
| `url` | 要截图的完整页面地址 | 必填 |
| `width` | 视口宽度（像素） | `1920` |
| `height` | 视口高度（像素） | `800` |
| `clarity` | 设备像素比 | `1` |
| `image_type` | 图片类型：`png`、`jpeg` 或 `webp` | `png` |

```bash
curl -X POST http://localhost:5000/screenshot/ \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://example.com","width":1280,"height":720,"clarity":1,"image_type":"png"}' \
  -o screenshot.png
```

成功时返回图片二进制，`Content-Type` 为对应的 `image/png`、`image/jpeg` 或 `image/webp`；失败时返回包含 `result: false` 和 `message` 的 JSON（当前实现不另设 HTTP 错误状态码）。

`wait_time` 目前仅用于日志，不影响实际等待时间。页面导航最多等待 480 秒；之后待页面请求全部结束，再等待网络空闲 60 秒；截图前另等待 30 秒。如果页面持续有未完成的请求，网络空闲等待没有总时长上限。

### 部署

```bash

# 安装依赖
$ npm i

# 启动服务
$ EGG_SERVER_ENV=prod npm start

# 停止服务
$ npm stop

```

### 其他

- Use `npm run lint` to check code style.
- Use `npm test` to run unit test.
- Use `npm run autod` to auto detect dependencies upgrade, see [autod](https://www.npmjs.com/package/autod) for more detail.


[egg]: https://eggjs.org
