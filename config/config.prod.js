/* eslint valid-jsdoc: "off" */

'use strict';

module.exports = () => {
  /**
   * built-in config
   * @type {Egg.EggAppConfig}
   **/
  const config = {};
  const userConfig = {
    taskQueue: `${process.env.MODULE_NAME || 'pageshot'}_${process.env.BKPAAS_ENVIRONMENT}_task_queue`,
  };
  return {
    ...config,
    ...userConfig,
  };
};
