'use strict';

/**
 * @param {Egg.Application} app - egg application
 */
module.exports = app => {
  const { router, controller } = app;
  router.get('/', controller.home.index);
  // router.post('/chart2img/', controller.chart2img.chartToImage);
  router.post('/pageshot/', controller.pageshot.index);
  router.post('/screenshot/', controller.screenshot.index);
  router.post('/simpleshot/', controller.simpleshot.index);
  // router.post('/shot/', controller.shot.index);
};
