'use strict';

// const browser = require('./utils/browser');
const initBrowserPool = require('./utils/browser-pool').initBrowserPool;
// const initBrowserPool1 = require('./utils/browser-queue').initBrowserPool;

// function initSentry() {
//   if (process.env.SENTRY_DSN) {
//     const Sentry = require('@sentry/node');
//     Sentry.init({
//       dsn: process.env.SENTRY_DSN,
//     });
//   }
// }

// app.js or agent.js
class AppBootHook {
  constructor(app) {
    this.app = app;
  }

  configWillLoad() {
    // Ready to call configDidLoad,
    // Config, plugin files are referred,
    // this is the last chance to modify the config.
  }

  configDidLoad() {
    // Config, plugin files have been loaded.
  }

  async didLoad() {
    // All files have loaded, start plugin here.
    console.log('in didLoad');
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
      '--disable-speech-api',
      '--disable-sync',
      '--disable-web-security',
      '--hide-scrollbars',
      '--ignore-gpu-blacklist',
      '--metrics-recording-only',
      '--mute-audio',
      '--no-default-browser-check',
      '--no-first-run',
      '--no-pings',
      '--disable-gpu',
      '--password-store=basic',
      '--use-gl=swiftshader',
      '--use-mock-keychain',
      '--ignore-certificate-errors',
    ];

    const option = {
      min: 4,
      max: 10,
      maxUses: 1000,
      autostart: false,
      puppeteerArgs: {
        headless: true,
        ignoreHTTPSErrors: true,
        // 尝试开启缓存，截图报错：Navigation failed because browser has disconnected!
        // userDataDir: './run/cache',
        // pipe or websocket
        // pipe: true,
        // 可以在chrome的错误日志中看到错误信息
        dumpio: false,
        timeout: 120000,
        args: minimalArgs,
      },
    };

    // 通过环境变量注入chrome二进制路径
    if (process.env.CHROME_BIN) {
      option.puppeteerArgs.executablePath = process.env.CHROME_BIN;
    }

    // await initBrowserPool1();
    this.app.pool = initBrowserPool(option);
  }

  async willReady() {
    // All plugins have started, can do some thing before app ready
  }

  async didReady() {
    // Worker is ready, can do some things
    // don't need to block the app boot.
  }

  async serverDidReady() {
    // Server is listening.
  }

  async beforeClose() {
    // Do some thing before app close.
    if (this.app.pool.drain) {
      console.log('before close drain');
      await this.app.pool.drain().then(() => this.app.pool.clear());
    }
  }
}

module.exports = AppBootHook;

// module.exports = app => {
//   app.once('server', server => {
//     server.setTimeout(5 * 60 * 1000);
//     console.log(server);
//   });
//   // 必要，导入document为其他库提供支持
//   require('jsdom-global')();
//   require('reflect-metadata');
//   // browser.initBrowser();
//   app.pool = initPuppeteerPool();
//   initSentry();
// };
