'use strict';
const puppeteer = require('puppeteer');

const { EventEmitter } = require('events');
EventEmitter.defaultMaxListeners = 30;

// 启动几个浏览器
const MAX_WSE = 9;
// 存储browserWSEndpoint列表
const WSE_LIST = [];

async function initBrowserPool() {
  for (let i = 0; i < MAX_WSE; i++) {
    const browser = await puppeteer.launch({
      headless: true,
      ignoreHTTPSErrors: true,
      // Connects to the browser over a pipe instead of a WebSocket
      pipe: false,
      timeout: 120000,
      args: [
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
      ],
    });
    WSE_LIST[i] = await browser.wsEndpoint();
  }
  console.log(WSE_LIST);
};


module.exports = {
  WSE_LIST,
  MAX_WSE,
  initBrowserPool,
};
