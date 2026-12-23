const Service = require('egg').Service;

async function waitForNetworkIdle(page, timeout, maxInflightRequests = 0) {
    page.on('request', onRequestStarted);
    page.on('requestfinished', onRequestFinished);
    page.on('requestfailed', onRequestFinished);

    let inflight = 0;
    let fulfill;
    let promise = new Promise(x => fulfill = x);
    let timeoutId = setTimeout(onTimeoutDone, timeout);
    return promise;

    function onTimeoutDone() {
      page.removeListener('request', onRequestStarted);
      page.removeListener('requestfinished', onRequestFinished);
      page.removeListener('requestfailed', onRequestFinished);
      fulfill();
    }

    function onRequestStarted() {
      ++inflight;
      if (inflight > maxInflightRequests)
        clearTimeout(timeoutId);
    }

    function onRequestFinished() {
      if (inflight === 0)
        return;
      --inflight;
      if (inflight === maxInflightRequests)
        timeoutId = setTimeout(onTimeoutDone, timeout);
    }
}

class ScreenshotService extends Service {
  async renderPage(url, width, height, clarity, imgOutOption, opt) {
    const { app, ctx } = this;
    return await app.pool.use(async instance => {
      // 1. 创建一个新窗口
      ctx.logger.info('puppeteer new page');
      const page = await instance.newPage();
      try {
        // 模拟环境变量指定的时区
        await page.emulateTimezone(process.env.TIMEZONE);
      } catch (error) {
      }
      // https://github.com/puppeteer/puppeteer/blob/v14.1.0/docs/api.md#pagesetviewportviewport
      await page.setViewport({
        width: width,
        height: height,
        deviceScaleFactor: clarity,
      });
      // 如果可以通过页面元素来判定页面ready，效率是最高的
      // await page.waitFor('img');
      // await page.waitFor(1000);

      // disable timeout
      await page.setDefaultNavigationTimeout(0);
      // 忽略 SSL 证书错误
      await page.setBypassCSP(true);
      // 设置 User-Agent
      await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36');
      ctx.logger.info('puppeteer before goto');

      // await page.goto(url, {
      //   waitUntil: 'networkidle0',
      //   // 480s
      //   timeout: 480000,
      // })
      await page.goto(url, {timeout: 480000, ignoreHTTPSErrors: true });
      await waitForNetworkIdle(page, 60000, 0);

      // 2. 截图参数，截图
      ctx.logger.info('puppeteer start screenshot');
      await page.waitForTimeout(30000);
      const image = await page.screenshot({ ...imgOutOption, clip: opt });
      ctx.logger.info('puppeteer close page');
      await page.close();
      return image;
    });
  }
}

module.exports = ScreenshotService;
