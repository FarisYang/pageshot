/* eslint-disable */
'use strict';

const Controller = require('egg').Controller;
const { chromePath } = require('./chromepath');

class Chart2ImageController extends Controller {
  async chartToImage() {
    const { ctx } = this;
    const body = ctx.request.body;
    // 请求方直接给目标URL
    const url = body.url;
    let watiTime = body.wait_time;
    if (!watiTime) {
      watiTime = 500;
    }
    try {
      // 启动浏览器请求
      const img64 = await chromeSnatshot(url, watiTime);
      ctx.body = {
        image: img64,
        message: '获取图表成功',
        result: true,
      };
    } catch (e) {
      ctx.body = {
        image: '',
        message: '',
        result: false,
      };
    }
  }
}
async function chromeSnatshot(url, waitTime) {
  const puppeteer = require('puppeteer');
  const { PendingXHR } = require('pending-xhr-puppeteer');
  // puppeteer配置 参考
  // https://peter.sh/experiments/chromium-command-line-switches/
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_BIN || chromePath,
    headless: true,
    ignoreHTTPSErrors: true,
    // defaultViewport: { width: 1440, height: 1000 },
    args: [
    // `--window-size=1440,1000`,
    //   '--no-sandbox',
    //   '--disable-setuid-sandbox',
      // '--start-fullscreen',
      '--start-maximized',
    ],
  });
  const page = await browser.newPage();
  const pendingXHR = new PendingXHR(page);
  await page.goto(url);
  await page.setViewport({ width: 1440, height: 400 });
  await pendingXHR.waitForAllXhrFinished();
  await Promise.race([
    pendingXHR.waitForAllXhrFinished(),
    new Promise(resolve => {
      setTimeout(resolve, 200000);
    }),
  ]);

  console.log(pendingXHR.pendingXhrCount());
  // setTimeout(() => {
  // await page.screenshot({path: 'google.png', clip : {x:0, y:0, width:1440, height:documentSize.height}})
  // await autoScroll(page);
  const documentSize = await page.evaluate(() => {
    return {
      width: document.documentElement.clientWidth,
      height: document.body.clientHeight,
    };
  });
  console.log(documentSize.height);
  console.log('breforescreenapp');
  const app = await page.$('#app');
  console.log('screenapp');
  await page.waitFor(waitTime); // 500毫秒等待渲染
  // const img_b64 = await app.screenshot({fullPage: true, encoding: 'base64'})
  const img64 = await app.screenshot({ encoding: 'base64' });
  await browser.close();
  return img64;
}
module.exports = Chart2ImageController;
