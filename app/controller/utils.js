// 选项卡实例管理工具

const LoadTimeOut = 10000;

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
        return page.getUrl() === url ? page.isAvaliable() : now - page.getLoadingStart() < LoadTimeOut;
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
