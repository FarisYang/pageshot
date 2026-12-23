const VERSION_DIR = 'versions';
const VERSION_NO = 'v1';

const puppeteer = require('puppeteer');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/chromium-browser',
    ignoreHTTPSErrors: true,
    timeout: 60000,
    args: [
      '--disable-web-security',
      // '--no-sandbox',
      // '--disable-setuid-sandbox',
    ],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.setDefaultNavigationTimeout(0);
  await page.goto(
    'https://abc.com',
    {
      waitUntil: 'networkidle0',
    }
  );


  const charts = await page.$$eval('.chart-item > .chart-title', charts => {
    return charts.map(el => {
      return el.id;
    });
  });

  for (const chartID of charts) {
    const pageChart = await page.$(`#${chartID} + .chart-content`);
    await pageChart.screenshot({ path: `${VERSION_DIR}/${VERSION_NO}/${chartID}.png` });
  }

  await page.screenshot({ path: `${VERSION_DIR}/${VERSION_NO}/full.png`, fullPage: true });
  await browser.close();

})();
