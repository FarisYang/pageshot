'use strict';
const puppeteer = require('puppeteer');
const genericPool = require('generic-pool');

const { EventEmitter } = require('events');
EventEmitter.defaultMaxListeners = 30;

/**
 * 初始化一个 Puppeteer 池
 * @param {Object} [options={}] 创建池的配置配置
 * @param {Number} [options.max=10] 最多产生多少个 puppeteer 实例 。如果你设置它，请确保 在引用关闭时调用清理池。 pool.drain().then(()=>pool.clear())
 * @param {Number} [options.min=1] 保证池中最少有多少个实例存活
 * @param {Number} [options.maxUses=2048] 每一个 实例 最大可重用次数，超过后将重启实例。0表示不检验
 * @param {Number} [options.testOnBorrow=true] 在将 实例 提供给用户之前，池应该验证这些实例。
 * @param {Boolean} [options.autostart=false] 是不是需要在 池 初始化时 初始化 实例
 * @param {Number} [options.idleTimeoutMillis=3600000] 如果一个实例 60分钟 都没访问就关掉他
 * @param {Number} [options.evictionRunIntervalMillis=180000] 每 3分钟 检查一次 实例的访问状态
 * @param {Object} [options.puppeteerArgs={}] puppeteer.launch 启动的参数
 * @param {Function} [options.validator=(instance)=>Promise.resolve(true))] 用户自定义校验 参数是 取到的一个实例
 * @param {Object} [options.otherConfig={}] 剩余的其他参数 // For all opts, see opts at https://github.com/coopernurse/node-pool#createpool
 * @return {Object} pool
 */
const initBrowserPool = (options = {}) => {
  const {
    max = 10,
    min = 4,
    maxUses = 1000,
    testOnBorrow = true,
    autostart = false,
    idleTimeoutMillis = 3600000,
    evictionRunIntervalMillis = 180000,
    puppeteerArgs = {},
    validator = () => Promise.resolve(true),
    ...otherConfig
  } = options;

  const factory = {
    // 创建实例时的方法，告诉连接池创建什么内容，内容自定义，这里是创建Chrome实例
    create: () => {
      console.log('poll.create browser');
      return puppeteer.launch(puppeteerArgs).then(instance => {
        // 创建一个 puppeteer 实例 ，并且初始化使用次数为 0
        instance.useCount = 0;
        // TODO: 监听 chrome crash or disconnect，重新打开浏览器
        instance.on('disconnected', async () => {
          console.log('browser disconnected error');
          // await instance.close();
        });
        console.log('poll.return browser');
        return instance;
      }).catch(async err => {
        await new Promise(resolve => setTimeout(resolve, 1000));
        throw err;
      });

    },
    // 销毁实例时的方法，实例会进行动态回收或者卡死回收，会触发这个方法，内容自定义，这里是关闭Chrome实例
    destroy: instance => {
      console.log('poll.destroy browser');
      instance.close();
    },
    // 校验规则，在从连接池里取实例时，进行一次校验，校验通过了则继续使用，没通过则触发destroy，销毁实
    validate: instance => {
      // 执行一次自定义校验，并且校验校验 实例已使用次数。 当 返回 reject 时 表示实例不可用
      console.log('poll.maxUses:' + maxUses + ' poll.useCount:' + instance.useCount);
      return validator(instance).then(
        valid => Promise.resolve(valid && instance.isConnected() && (maxUses <= 0 || instance.useCount < maxUses))
      );
    },
  };

  const config = {
    max,
    min,
    testOnBorrow,
    autostart,
    idleTimeoutMillis,
    evictionRunIntervalMillis,
    ...otherConfig,
  };

  const pool = genericPool.createPool(factory, config);
  pool.on('factoryCreateError', function(err) {
    console.error('factoryCreateError', err);
  });
  pool.on('factoryDestroyError', function(err) {
    console.log('factoryDestroyError', err);
  });
  const genericAcquire = pool.acquire.bind(pool);

  // 重写了原有池的消费实例的方法。添加一个实例使用次数的增加
  pool.acquire = () =>
    genericAcquire().then(instance => {
      instance.useCount += 1;
      return instance;
    });

  pool.use = fn => {
    let resource;
    return pool
      .acquire()
      .then(r => {
        resource = r;
        return resource;
      })
      .then(fn)
      .then(
        result => {
          // 不管业务方使用实例成功与后都表示一下实例消费完成
          pool.release(resource);
          return result;
        },
        err => {
          pool.release(resource);
          throw err;
        }
      );
  };

  return pool;
};


module.exports = {
  initBrowserPool,
};
