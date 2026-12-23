'use strict';

const Controller = require('egg').Controller;

class ScreenshotController extends Controller {
  async index() {
    const { ctx, app } = this;
    const body = ctx.request.body;
    const captureUrl = body.url;
    const waitTime = body.wait_time || 5000;
    const width = body.width || 1920;
    const height = body.height || 800;
    const clarity = body.clarity || 1;
    // jpeg, png or webp. Defaults to 'png'.
    const imageType = body.image_type || 'png';

    ctx.logger.info('puppeteer render, timeout: %d', waitTime);
    try {
      // 浏览器池
      // https://github.com/puppeteer/puppeteer/blob/v14.1.0/docs/api.md#pagescreenshotoptions
      const image = await ctx.service.screenshot.renderPage(captureUrl, width, height, clarity, {
        // quality: 100,
        // omitBackground: true,
        type: imageType,
        fullPage: true,
      });

      // 固定数量的浏览器，通过ws访问
      // const image = await ctx.service.screenshot1.renderPage(captureUrl, {
      //   fullPage: true,
      // });

      ctx.logger.info('puppeteer capture success');
      ctx.set('connection', 'keep-alive');
      ctx.set('content-type', `image/${imageType}`);
      // TODO: 建议直接上传到cos后返回cos地址
      ctx.body = image;

      // app.redis.set('egg', image);
    } catch (err) {
      ctx.logger.error('puppeteer render error: %s', err.name);
      ctx.body = {
        result: false,
        message: err.message,
      };
    }
  }
}

module.exports = ScreenshotController;

