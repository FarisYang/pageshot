优化思路

1. 优化chrome启动参数，关闭用不到的特性，提升服务性能，减少资源占用和依赖，通过对puppeteer的参数优化可以提升约30%的性能：

```
    // 每个chrome实例占用内存<50M
    // 参考：https://www.bannerbear.com/blog/ways-to-speed-up-puppeteer-screenshots/
    const minimalArgs = [
      '--autoplay-policy=user-gesture-required',
      '--disable-background-networking',
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-breakpad',
      '--disable-client-side-phishing-detection',
      '--disable-component-update',
      '--disable-default-apps',
      '--disable-dev-shm-usage',
      '--disable-domain-reliability',
      '--disable-extensions',
      '--disable-features=AudioServiceOutOfProcess',
      '--disable-hang-monitor',
      '--disable-ipc-flooding-protection',
      '--disable-notifications',
      '--disable-offer-store-unmasked-wallet-cards',
      '--disable-popup-blocking',
      '--disable-print-preview',
      '--disable-prompt-on-repost',
      '--disable-renderer-backgrounding',
      //禁用linux沙箱
      '--disable-setuid-sandbox',
      '--disable-speech-api',
      '--disable-sync',
      '--hide-scrollbars',
      '--ignore-gpu-blacklist',
      '--metrics-recording-only',
      '--mute-audio',
      '--no-default-browser-check',
       //跳过第一次执行任务
      '--no-first-run',
      '--no-pings',
      //禁用沙箱
      '--no-sandbox',
      // 关闭fork子进程能力
      '--no-zygote',
      //关闭gpu渲染加速
      '--disable-gpu',
      //在一个进程里面渲染
      '--single-process',
      '--password-store=basic',
      '--use-gl=swiftshader',
      '--use-mock-keychain',
    ];

    // 每个chrome实例占用内存>150M
    const minimalArgs1 = [
      '--disable-web-security',
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--single-process',
      // '--start-fullscreen',
      // '--start-maximized',
      '--no-first-run',
      '--no-zygote',
    ];
```

具体参数含义参考：https://peter.sh/experiments/chromium-command-line-switches/

2. 流程优化

优化前流程：

> app/controller/simpleshot.js
> 打开浏览器(100~200ms) -> 打开tab（60~100ms） -> 运行代码（加载url、截图） -> 关闭tab -> 返回数据 -> 关闭浏览器

耗时日志：
```shell script
puppeteer.launch 耗时: 140 ms
browser.newPage 耗时: 88 ms
page.setViewport 耗时: 1 ms
page.goto 耗时: 1308 ms   -- 取决于业务逻辑
page.waitFor 耗时: 8 ms   -- 取决于业务逻辑
page.close耗时: 2 ms
browser.close耗时: 27 ms
```

日志解读
```shell script
启动浏览器 140ms
打开tab页 88ms
加载URL 1326ms
关闭tab页 2ms
关闭浏览器 27ms
```

补充压测数据需自行在目标环境验证。

分析：重复开关浏览器的成本可以通过维护浏览器池来解决

> 服务启动时：初始化浏览器池，提前创建min个浏览器实例，并根据需要加载更多浏览器实例（最多打开max个），默认常驻2个，最多打开10个

后台服务启动时，使用链接池工具库 [generic-tool](https://github.com/coopernurse/node-pool) 初始化链接池（pipe/ws），
然后将puppeteer实例放入池中，通过浏览器池维护多个puppeteer实例，节省创建实例的开销，按需从从池中获取puppeteer实例，用完后放回池中。

> generic-pool负责维护puppeteer池，确保常驻少量实例（min），并按需创建更多实例（max）
> 为了防止资源长时间浪费，设置了每3min检查一次实例访问状态，若超过1h无访问，则自动销毁
> 为了防止实例变卡，增加了maxUse参数，控制每个实例的生命周期，超出使用次数后自动销毁重建
> min和max需要根据运行环境的cpu和内存资源来设定，目前设置为2~10

补充说明：
> 像我们自己打开chrome一样，tab页多必然会卡，所以必须有效控制tab页个数
> 一个Chrome实例启动时间长了难免会出现内存泄漏，页面奔溃等现象，所以定时重启chrome实例是有必要的
> 一个tab页阻塞或者内存泄露会导致整个浏览器阻塞并Crash。万全的解决办法是定期重启程序，当请求1000次或者内存超过限制后重启对应的进程
> Chrome实例连接时使用的Websocket，会存在 Websocket sticky session 问题，这个需要特别注意
> 尽量使用同一个浏览器实例，这样可以实现缓存共用
> 

```
/**
 utils/browser-pool.js
 * @param {Object} [options={}] 创建池的配置配置
 * @param {Number} [options.max=10] 最多产生多少个 puppeteer 实例 。如果你设置它，请确保 在引用关闭时调用清理池。 pool.drain().then(()=>pool.clear())
 * @param {Number} [options.min=1] 保证池中最少有多少个实例存活
 * @param {Number} [options.maxUses=2048] 每一个 实例 最大可重用次数，超过后将重启实例。0表示不检验
 * @param {Number} [options.testOnBorrow=true] 在将 实例 提供给用户之前，池应该验证这些实例。
 * @param {Boolean} [options.autostart=false] 是不是需要在 池 初始化时 初始化 实例
 * @param {Number} [options.idleTimeoutMillis=3600000] 如果一个实例 60分钟 都没访问就关掉他
 * @param {Number} [options.evictionRunIntervalMillis=180000] 每 3分钟 检查一次 实例的访问状态
 * @param {Object} [options.puppeteerArgs={}] puppeteer.launch 启动的参数
 * @param {Function} [options.validator=(instance)=>Promise.resolve(true))] 用户自定义校验 参数是 取到的一个实例
 * @param {Object} [options.otherConfig={}] 剩余的其他参数 // For all opts, see opts at https://github.com/coopernurse/node-pool#createpool
 * @return {Object} pool
 */
```

优化后流程：

> app/controller/screenshot.js
> 从池中获取puppeteer实例 -> 打开tab -> 运行代码（加载url、截图） -> 关闭tab -> 返回数据


池方案对eggjs启动要求：

> 需要手动指定 workers 数量为`1`，即： 
> egg-scripts start --daemon --workers=1 
> 否则不然会启动 pool.max * workers 数量的 Puppeteer 实例


当前方案，每一次请求过来只会利用一个浏览器tab，`QPS`直接受限于我们新建的`Puppeteer`实例（配置中的max属性），及单个任务的处理时间；如果希望
进一步提升`QPS`，可以考虑再实例池的基础上，增加tab池的支持。

实际上，即便通过tab池将单个实例的QPS提升到极致，受限于单实例资源限制，还是无法满足大规模使用场景的，于是就需要通过负载均衡来实现能力扩展：

> 多层次负载均衡：
1、服务器级别，用Nginx负载均衡，可以调整分配请求到服务器
2、进程级别，用pm2的cluster模式，开多进程来实现负载均衡
3、子进程级别：用连接池来管理Chrome实例，实现负载均衡
4、页面级别：一个Chrome提供多个Page作为池子，动态管理和调用


3. 截图输出优化

- 输出格式建议jpg，文件远远小于png
- 尽量减少io，截图文件可直接上传至云存储（比如cos）


4. 知识点总结

- Puppeteer 是什么
> Puppeteer 是 Node.js 工具引擎
  Puppeteer 提供了一系列 API，通过 Chrome DevTools Protocol 协议控制 Chromium/Chrome 浏览器的行为
  Puppeteer 默认情况下是以 headless 启动 Chrome 的，也可以通过参数控制启动有界面的 Chrome
  Puppeteer 默认绑定最新的 Chromium 版本，也可以自己设置不同版本的绑定
  Puppeteer 让我们不需要了解太多的底层 CDP 协议实现与浏览器的通信
>
- Chrome DevTool Protocol（CDP）
     CDP 基于 WebSocket，利用 WebSocket 实现与浏览器内核的快速数据通道



参考链接：
- https://github.com/puppeteer/puppeteer/blob/v13.4.0/docs/api.md#puppeteerlaunchoptions
- https://github.com/puppeteer/puppeteer/blob/main/docs/troubleshooting.md
- https://zhuanlan.zhihu.com/p/107800256
- https://www.cnblogs.com/cangqinglang/p/14588014.html
- https://www.bannerbear.com/blog/ways-to-speed-up-puppeteer-screenshots/
- https://docs.browserless.io/blog/2019/05/03/improving-puppeteer-performance.html
- https://blog.checklyhq.com/puppeteer-vs-selenium-vs-playwright-speed-comparison/#running-against-a-demo-website
- https://blog.checklyhq.com/puppeteer-vs-selenium-vs-playwright-speed-comparison/



