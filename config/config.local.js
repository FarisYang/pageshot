/* eslint valid-jsdoc: "off" */

'use strict';

module.exports = () => {
  /**
   * built-in config
   * @type {Egg.EggAppConfig}
   **/
  const config = {};
  const userConfig = {
    taskQueue: 'pageshot_task_queue',
  };
  return {
    ...config,
    ...userConfig,
  };
};
