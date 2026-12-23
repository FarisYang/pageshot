
const puppeteer = require('puppeteer');
(async () => {
  const browser = await puppeteer.launch({
    headless: true,
    args: [
      '--disable-dev-shm-usage',
      '--disable-setuid-sandbox',
      '--disable-infobars',
      '--disable-extensions',
      '--disable-gpu',
      '--mute-audio',
      '--disable-bundled-ppapi-flash',
      '--hide-scrollbars',
    ],
  });
  const page = await browser.newPage();
  await page.goto('https://www.baidu.com/');
  await page.screenshot({ path: 'example.png' });
  await browser.close();
})();
