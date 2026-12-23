const puppeteer = require('puppeteer');
const Service = require('egg').Service;
const WSE_LIST = require('../../utils/browser-queue').WSE_LIST;
const MAX_WSE = require('../../utils/browser-queue').MAX_WSE;

class ScreenshotService extends Service {
  async renderPage(url, imgOutOption, opt) {
    const { ctx, app } = this;
    const tmp = Math.floor(Math.random() * MAX_WSE);
    const browserWSEndpoint = WSE_LIST[tmp];
    const instance = await puppeteer.connect({ browserWSEndpoint });
    // 1. 创建一个新窗口
    const page = await instance.newPage();
    await page.setViewport({ width: 1440, height: 800 });
    // Configure the navigation timeout global
    await page.setDefaultNavigationTimeout(0);
    ctx.logger.info('puppeteer before goto');

    await page.goto(url, {
      // waitUntil: 'networkidle0',
      waitUntil: 'networkidle2',
      timeout: 120000,
    });
    // 2. 截图参数，截图
    const image = await page.screenshot({ ...imgOutOption, clip: opt });
    await page.close();
    return image;
  }
}

module.exports = ScreenshotService;
