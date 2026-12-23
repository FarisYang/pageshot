// import * as puppeteer from 'puppeteer'
// import { alarm } from './log'
const puppeteer = require('puppeteer');

// 使用的浏览器上下文个数
const browserContextLen = 3;
// 浏览器上下文
const browserContexts = new Array(browserContextLen);
// 每个浏览器的标签页限制个数
const pageMaxNum = 4;

// 单个浏览页的超时时间
const TimeOut = 30000;
// 单个页面的缓存时间
const LoadTimeOut = 24 * 3600 * 1000;
// 浏览器的重启间隔时间
const RestartTime = 12 * 3600 * 1000;

let pagePool; // 浏览器

// 选项卡类
function PageObj(page, num) {
  // 该选项卡是否是缓存选项卡
  let loaded = false;
  // 加载页面的最初时间
  let loadingStart = 0;
  // 该选项卡是由哪个ID的浏览器上下文创建的
  const fromContexts = num;
  // 该选项卡是否空闲
  let avaliable = true;
  // 该选项卡加载的url
  let url = '';
  // 对浏览器页面的设置
  let setting;

  this.loadURL = loadURL => {
    if (!loaded) {
      loadingStart = Number(new Date());
    }
    url = loadURL;
    avaliable = false;
  };

  this.destroyPage = async () => {
    if (page.close) {
      await page.close();
      loaded = false;
      avaliable = true;
    }
  };

  this.getPage = () => {
    return page || null;
  };

  this.setLoaded = loadFlag => {
    loaded = loadFlag;
  };

  this.isLoaded = () => {
    return loaded;
  };

  this.isAvaliable = () => {
    return avaliable;
  };

  this.setAvaliable = flag => {
    avaliable = flag;
  };

  this.setUrl = loadURL => {
    url = loadURL;
  };

  this.getUrl = () => {
    return url;
  };

  this.setSetting = set => {
    setting = JSON.parse(JSON.stringify(set));
  };

  this.getSetting = () => {
    return setting;
  };

  this.getLoadingStart = () => {
    return loadingStart;
  };

  this.getContextNum = () => {
    return fromContexts;
  };

}

// 选项卡实例管理工具
const pageMgr = (function() {
  let pages = [];
  return {
    pages,
    // 新增选项卡
    async addPage(page, contextNum) {
      const newPage = new PageObj(page, contextNum);
      pages.push(newPage);
      return newPage;
    },
    // 销毁所有页面
    async destroyAllPages() {
      const len = pages.length;
      for (let i = 0; i < len; ++i) {
        if (pages[i].destroyPage) {
          await pages[i].destroyPage();
          pages[i] = null;
        }
      }
      pages = [];
    },
    // 获取一个可用的浏览器选项卡
    async getAvailablePage(url) {
      const now = Number(new Date());
      // 将目前的页面按加载时间从早到晚排序
      pages.sort((a, b) => a.getLoadingStart() - b.getLoadingStart());

      // 首先找本身已经有缓存未过期页面的可用page，可以不用加载直接返回
      let pageFilter = pages.filter(page => {
        return page.getUrl() === url && page.isAvaliable() && now - page.getLoadingStart() < LoadTimeOut;
      });
      if (pageFilter.length) {
        pageFilter[0].setLoaded(true);
        return pageFilter[0];
      }
      // 然后找可用的page，需要加载后再返回
      pageFilter = pages.filter(page => {
        return page.isAvaliable();
      });
      if (pageFilter.length) {
        pageFilter[0].setLoaded(false);
        return pageFilter[0];
      }

      // 如果没有可用的page
      let tmppage = pages.shift();
      // 如果最早的页面加载的时间还未超过规定的超时时间，那么说明请求太过频繁，直接返回浏览器忙碌
      if (now - tmppage.getLoadingStart() < TimeOut * 2) {
        pages.unshift(tmppage);
        return null;
      }

      // 如果最早的page加载已经超过规定超时时间，将最早的page销毁掉，生成新的page返回
      const contextNum = tmppage.getContextNum();
      const newpage = await browserContexts[contextNum].newPage();
      const newpageObj = await pageMgr.addPage(newpage, contextNum);
      await tmppage.getPage().close();
      tmppage = null;
      return newpageObj;
    },
    // 重新生成一个标签
    rebuildPage: async pageObj => {
      const index = pageMgr.pages.indexOf(pageObj);
      if (index !== -1) {
        let tmppage = pageMgr.pages[index];
        pageMgr.pages.splice(index, -1);
        const contextNum = tmppage.getContextNum();
        const newpage = await browserContexts[contextNum].newPage();
        await pageMgr.addPage(newpage, contextNum);
        await tmppage.getPage().close();
        tmppage = null;
        return true;
      }
      return false;
    },
  };
})();


// 关闭浏览器（然后自动重启）
const closeBrowser = async () => {
  try {
    await pageMgr.destroyAllPages();
    console.log('closeBrowser');
    for (let i = 0; i < browserContextLen; i++) {
      if (browserContexts[i] && browserContexts[i].close) {
        await browserContexts[i].close();
      }
    }
    if (pagePool && pagePool.close) {
      await pagePool.close();
    }
  } catch (e) {
    // alarm('【closeBrowser error】' + e.toString())
  }
};

const restartBrowserMgr = (function() {
  let timer = null;
  const beginTimer = () => {
    console.log('【beginTimer log】create restart timer');
    timer = setTimeout(async () => {
      await closeBrowser();
    }, RestartTime);
  };
  const clearTimer = () => {
    console.log('【clearTimer log】clear restart timer');
    clearTimeout(timer);
  };
  return {
    beginTimer,
    clearTimer,
  };
})();

/**
 * 创建浏览器
 * @param {string[]} customArgs
 */
const createBrowser = async customArgs => {
  try {
    // browser
    customArgs = customArgs || [];
    const args = [
      '--disable-gpu',
      // '--no-sandbox',
      // '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-extensions',
      '--disable-web-security',
      // '--start-maximized',
      /* '--no-zygote'*/].concat(customArgs);

    // 设置chrome路径与其他选项 https://peter.sh/experiments/chromium-command-line-switches/
    // By default, Docker runs a container with a /dev/shm shared memory space 64MB.
    // This is typically too small for Chrome and will cause Chrome to crash when rendering large pages.
    const opts = process.env.SERVER_ENV === 'development' ?
      {
        args,
        headless: false,
        ignoreHTTPSErrors: true,
        timeout: 300000,
        dumpio: true,
      } :
      {
        // executablePath: '/usr/bin/google-chrome-stable',
        headless: false,
        ignoreHTTPSErrors: true,
        timeout: 300000,
        args,
        dumpio: true,
      };
    const browser = await puppeteer.launch(opts);
    restartBrowserMgr.clearTimer();
    restartBrowserMgr.beginTimer();
    return browser;
  } catch (e) {
    restartBrowserMgr.clearTimer();
    // alarm('【createBrowser error】' + e.toString())
  }
};

// 创建浏览器上下文
const initBrowserContexts = async () => {
  try {
    for (let i = 0; i < browserContextLen; i++) {
      browserContexts[i] = await pagePool.createIncognitoBrowserContext();
      // 预先生成browserContextLen个浏览器上下文，每个有pageMaxNum个标签页
      for (let j = 0; j < pageMaxNum; j++) {
        const page = await browserContexts[i].newPage();
        await pageMgr.addPage(page, i);
      }
    }
    console.log('initBrowserContexts');
  } catch (e) {
    // alarm('【initBrowserContexts error】' + e.toString())
  }
};

// 创建浏览器，重复使用一个浏览器
const initBrowser = async () => {
  console.log('initBrowser');
  try {
    pagePool = await createBrowser();
    // 创建浏览器上下文
    await initBrowserContexts();
    // 监听浏览器 crash 或者 disconnect
    pagePool.on('disconnected', async () => {
      // // alarm('【createBrowser log】' + 'create browser again')
      console.log('【createBrowser log】create browser again');
      await initBrowser();
    });
  } catch (e) {
    // alarm('【initBrowser error】' + e.toString())
  }
};

// 获取浏览器上下文数组
const getBrowserContext = i => {
  if (browserContexts && browserContexts[i]) {
    return browserContexts[i];
  }
  return null;
};

module.exports = {
  createBrowser,
  initBrowser,
  closeBrowser,
  browserContextLen,
  getBrowserContext,
  // isBrowserAvailable,
  // getAvailablePage,
  TimeOut,
  // rebuildPage,
  pageMgr,
};
