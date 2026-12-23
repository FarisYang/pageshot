'use strict';

const os = require('os');
const type = os.type();
const path = require('path');
const chromePathMap = {
  Linux: path.resolve('lib', 'chrome', 'linux-737027', 'chrome-linux', 'chrome'),
  Windows_NT: path.resolve('lib', 'chrome', 'win64-737027', 'chrome-win', 'chrome.exe'),
};
exports.chromePath = chromePathMap[type];
