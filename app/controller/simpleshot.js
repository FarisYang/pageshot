'use strict';

const Controller = require('egg').Controller;
const puppeteer = require('puppeteer');
const { chromePath } = require('./chromepath');

class ScreenshotController extends Controller {
  async index() {
    const { ctx } = this;
    const body = ctx.request.body;
    const captureUrl = body.url;
    const waitTime = body.wait_time || 5000;

    ctx.logger.info('puppeteer open, timeout: %d', waitTime);
    const browser = await puppeteer.launch({
      executablePath: process.env.CHROME_BIN || chromePath,
      headless: true,
      ignoreHTTPSErrors: true,
      timeout: 300000,
      args: [
        '--disable-web-security',
        // '--no-sandbox',
        // '--disable-setuid-sandbox',
        '--start-fullscreen',
        '--start-maximized',
      ],
    });

    try {
      const page = await browser.newPage();
      await page.setViewport({ width: 1440, height: 800 });
      // Configure the navigation timeout global
      await page.setDefaultNavigationTimeout(0);

      ctx.logger.info('puppeteer before goto');
      await page.goto(captureUrl, {
        waitUntil: 'networkidle0',
        timeout: 300000,
      });

      ctx.logger.info('puppeteer before capture');
      // await page.screenshot({path: '/app/tests.png', fullPage: true})
      const image = await page.screenshot({
        // path: '',
        fullPage: true,
      });

      ctx.logger.info('puppeteer capture success');
      ctx.set('content-type', 'image/png');
      ctx.body = image;

      // app.redis.set('egg', image);

    } catch (err) {
      ctx.logger.error('puppeteer capture error: %s', err.name);
      ctx.body = {
        result: false,
        message: err.message,
      };
    } finally {
      ctx.logger.info('puppeteer close browser');
      try {
        await browser.close();
      } catch (err) {
        ctx.logger.error('puppeteer close browser error: %s', err.name);
      }
    }
  }
}

module.exports = ScreenshotController;

