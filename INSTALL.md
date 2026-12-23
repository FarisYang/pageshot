# 截图图服务部署

### 打包镜像

```bash
docker build -t bkvision/pageshot .
或
make build
```


### 启动服务

```bash
mkdir pageshot
docker run -idt --name pageshot -p 5050:5050 --env-file .env -v ${PWD}/bkvision:/app/data bkvision/pageshot

或
make run
```

参数说明：

- `--env-file .env`: 从本地配置文件注入环境变量（不提交 `.env`）；`EGG_COOKIE_SECRET` 为启动必填项。

```shell script
PORT=5050
EGG_COOKIE_SECRET=<自行生成的随机密钥>
HAS_REDIS=false
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_DB=1
REDIS_PASSWORD=
```

- `-p 5050:5050`: 端口映射（宿主机：容器)，要求和`.env`文件中指定的`PORT`一致


### Makefile

- make build    : 打包镜像
- make stop_rm  : 停止容器并删除容器
- make stop_rmi : 停止容器并删除容器和镜像
- make logf     : 查看日志
- make start/stop/restart

### 其他问题

1. 因为chrome依赖问题，在paas上无法直接部署，所以需要将chrome（和）打包到仓库中，并依赖Aptfile的钩子实现chrome相关依赖库的安装

>npm install 报错信息： 
>ERROR: Failed to set up Chromium r961656! Set "PUPPETEER_SKIP_DOWNLOAD" env variable to skip download.
  ERROR: Failed to set up Chromium r961656! Set "PUPPETEER_SKIP_DOWNLOAD" env variable to skip download.
  TypeError: Cannot read property 'mkdir' of undefined
      at module.exports (/app/.heroku/node/lib/node_modules/puppeteer/node_modules/extract-zip/index.js:170:12)
  TypeError: Cannot read property 'mkdir' of undefined
      at module.exports (/app/.heroku/node/lib/node_modules/puppeteer/node_modules/extract-zip/index.js:170:12)
      at install (/app/.heroku/node/lib/node_modules/puppeteer/lib/cjs/puppeteer/node/BrowserFetcher.js:392:42)
      at BrowserFetcher.download (/app/.heroku/node/lib/node_modules/puppeteer/lib/cjs/puppeteer/node/BrowserFetcher.js:249:19)
      at install (/app/.heroku/node/lib/node_modules/puppeteer/lib/cjs/puppeteer/node/BrowserFetcher.js:392:42)
      at BrowserFetcher.download (/app/.heroku/node/lib/node_modules/puppeteer/lib/cjs/puppeteer/node/BrowserFetcher.js:249:19)
>



2. 镜像打包时，内置了以下环境变量：

```shell script
NODE_ENV=production
CHROME_BIN=/usr/bin/chromium-browser
PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser
```

3. `.fonts`目录提供了必要的字体文件，打包镜像时会被拷贝到指定路径下，以确保chrome正确地渲染页面
