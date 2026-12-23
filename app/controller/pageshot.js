'use strict';

const { pageMgr, TimeOut } = require('../../utils/page-pool');
const Controller = require('egg').Controller;

class ScreenshotController extends Controller {
  async index() {
    const { ctx, app } = this;
    const body = ctx.request.body;
    const captureUrl = body.url;
    const isMobile = body.is_mobile;
    const waitTime = body.wait_time || 5000;

    ctx.logger.info('puppeteer open, timeout: %d', waitTime);

    try {
      const pageObj = await pageMgr.getAvailablePage(captureUrl);
      if (!pageObj) {
        ctx.body = '浏览器正在忙碌，请稍后重试';
        return;
      }

      const page = pageObj.getPage();
      pageObj.loadURL(captureUrl);
      pageObj.setAvaliable(false);
      await page.setViewport({ width: 1440, height: 800 });
      // Configure the navigation timeout global
      await page.setDefaultNavigationTimeout(0);

      // 判断能否使用缓存
      const setting = {
        waitUntil: 'networkidle0',
        // 需设置timeout属性，否则会有页面一直不加载完成，无法进入下一步并关闭页面的情况
        timeout: TimeOut,
      };

      let imageBuffer;
      if (pageObj.isLoaded()) {
        // 如果可以使用缓存，直接取快照
        // if (pdf === '1') {
        //   buffer = await page.pdf(Object.assign({
        //     printBackground: true
        //   }, pdfSetting))
        // } else {
        //   buffer = await page.screenshot(settings || {})
        // }
        // // 上传到cdn，返回路径；或者直接返回图片
        // if (cdn == '1') {
        //   await uploadFile(ctx, new Date().getTime().toString() + (pdf === '1' ? '.pdf' : '.jpg'), buffer)
        // } else {
        //   ctx.set('connection', 'keep-alive')
        //   ctx.type = (pdf === '1' ? '.pdf' : '.jpeg')
        //   response(ctx, buffer)
        // }
        imageBuffer = page.screenshot(setting || {});
        ctx.logger.info('puppeteer capture cached page success');
        ctx.set('connection', 'keep-alive');
        ctx.set('content-type', 'image/png');
        ctx.body = imageBuffer;

        // 将可用性恢复
        pageObj.setAvaliable(true);
        return;
      }

      // 直接加载并截屏
      if (isMobile === '1') {
        await page.emulate({
          viewport: {
            width: 375,
            height: 667,
            isMobile: true,
          },
          userAgent: isMobile ? '"Mozilla/5.0 (iPhone; CPU iPhone OS 9_1 like Mac OS X) AppleWebKit/601.1.46 (KHTML, like Gecko) Version/9.0 Mobile/13B143 Safari/601.1"' : '',
        });
      }

      try {
        ctx.logger.info('puppeteer before goto');
        await page.goto(captureUrl, setting);
      } catch (err) {
        ctx.logger.info('puppeteer goto error: %s', err.name);
        pageObj.setAvaliable(true);
        pageObj.setUrl('');
        ctx.body = {
          result: false,
          message: err.message,
        };
        return;
      }

      ctx.logger.info('puppeteer before capture');
      // await page.screenshot({path: '/app/tests.png', fullPage: true})
      imageBuffer = await page.screenshot({
        // path: '',
        fullPage: true,
      });
      pageObj.setAvaliable(true);

      ctx.logger.info('puppeteer capture success');
      ctx.set('connection', 'keep-alive');
      ctx.set('content-type', 'image/png');
      ctx.body = imageBuffer;
      // app.redis.set('egg', image);

    } catch (err) {
      ctx.logger.error('puppeteer capture error: %s', err.name);
      ctx.body = {
        result: false,
        message: err.message,
      };
    }
  }
}

module.exports = ScreenshotController;

