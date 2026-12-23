/* eslint valid-jsdoc: "off" */

'use strict';

const path = require('path');

/**
 * @param {Egg.EggAppInfo} appInfo app info
 */

module.exports = appInfo => {
  /**
   * built-in config
   * @type {Egg.EggAppConfig}
   **/
  const config = {};

  if (!process.env.EGG_COOKIE_SECRET) {
    throw new Error('EGG_COOKIE_SECRET must be set');
  }
  config.keys = process.env.EGG_COOKIE_SECRET;

  // add your middleware config here
  config.middleware = [];
  config.serverTimeout = 1000 * 60 * 2;
  config.cluster = {
    // workers: 1,
    listen: {
      port: process.env.PORT || 5000,
      hostname: '0.0.0.0',
    },
  };
  config.security = {
    csrf: {
      enable: false,
    },
  };
  config.serverTimeout = 10 * 60 * 1000;

  const logConfig = {
    logger: {
      dir: path.join(appInfo.baseDir, 'data', 'logs'),
      level: 'INFO',
      disableConsoleAfterReady: false,
    },
  };

  if (process.env.HAS_REDIS) {
    config.redis = {
      client: {
        host: process.env.REDIS_HOST,
        port: process.env.REDIS_PORT,
        db: process.env.REDIS_DB,
        password: process.env.REDIS_PASSWORD,
      },
    };
  }

  // add your user config here
  const userConfig = {
    // myAppName: 'egg',
  };

  return {
    ...config,
    ...userConfig,
    ...logConfig,
  };
};
