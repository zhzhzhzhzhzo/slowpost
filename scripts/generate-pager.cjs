// Dev-only. Generate the lossless casing once, never on a user's UI thread.
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

async function generate() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    const page = await browser.newPage();
    const url = process.env.MANDI_TEST_URL || 'http://localhost:5173';
    // Use the local Vite origin without opening the app or starting its database.
    await page.goto(new URL('/favicon.png', url).href);
    const data = await page.evaluate(async () => {
      const { mould } = await import('/scripts/pager-material.ts');
      return mould().toDataURL('image/png').split(',')[1];
    });
    const target = path.join(__dirname, '../src/slots/slot03-exporter/pager-shell.png');
    fs.writeFileSync(target, Buffer.from(data, 'base64'));
    console.log('Generated', target, fs.statSync(target).size, 'bytes');
  } finally {
    await browser.close();
  }
}
generate().catch(err => { console.error(err); process.exitCode = 1; });
