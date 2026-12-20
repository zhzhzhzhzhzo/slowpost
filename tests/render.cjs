// Run against the local Vite server in a fresh browser context. No user data is opened.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const url = process.env.MANDI_TEST_URL || 'http://localhost:5173';
const output = process.env.MANDI_SAMPLE_DIR;

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    const page = await browser.newPage({ locale: 'zh-CN' });
    const errors = [];
    page.on('pageerror', error => errors.push(error));
    await page.route('**/*', route => route.request().url().startsWith(url) ? route.continue() : route.abort());
    await page.goto(url);
    await page.locator('.contact-row').first().waitFor();
    await page.exposeFunction('checkPng', (name, encoded, height) => {
      const png = Buffer.from(encoded, 'base64');
      assert.equal(png.readUInt32BE(16), 880);
      assert.equal(png.readUInt32BE(20), height);
      assert.equal(png.subarray(-8,-4).toString(), 'IEND');
      if (output) fs.writeFileSync(path.join(output, name + '.png'), png);
    });
    const measurements = await page.evaluate(async () => {
      const { EXPORT_TEMPLATES, fontPresetsFor } = await import('/src/slots/slot03-exporter/templates.ts');
      const { preparePaper, prepareMedia, exportLongImagePng } = await import('/src/slots/slot03-exporter/index.ts');
      const { computeSliceStats, evaluateEasterEggs, buildCaption } = await import('/src/slots/slot04-copywriter/index.ts');
      const { openLibrary } = await import('/src/slots/slot02-storage/index.ts');
      const { library, db } = await openLibrary();
      db.close();
      const samples = library.messages.filter(m => m.contactId === library.contacts[0].id);
      const start = new Date(2026, 11, 20, 16, 12).getTime();
      const text = (str, i) => ({ kind: 'text', id: 't' + i, contactId: 'fixture', text: str, createdAt: start + i * 600000 });
      const image = (w, h) => {
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#d7c6a3'; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#345e54'; ctx.fillRect(0, h*.6, w, h*.4);
        return canvas.toDataURL();
      };
      const media = [image(140,600),image(620,150),image(340,340)].map((mediaDataUrl, i) =>
        ({ kind: 'image', createdAt: start + (i + 1) * 86400000, mediaDataUrl, id: 'p' + i, contactId: 'fixture' }));
      const paragraph = '一行中文和标点，「雨停了，去散步吧。」\n\nA café, e\u0301 and a family 👨‍👩‍👧‍👦. 🇨🇳 ' + 'abcdefgh'.repeat(12);
      const cases = {
        single: [text('我到楼下啦。', 0)],
        regular: samples.map((m, i) => ({...m, createdAt: start + i * 1080000})),
        mixed: [text(paragraph, 0), ...media, { ...text('', 439), kind: 'sticker', mediaDataUrl: library.stickers[0].dataUrl }],
        dense: Array.from({ length: 75 }, (_, i) => text((i + 1) + '  这是保留换行的第一个段落。\n还有第二行。', i)),
        letter: [text(('今天走路经过的花店还亮着灯。'.repeat(51) + '\n').repeat(2) + '最后一句。',0)],
      };
      const check = (pass, why) => { if (!pass) throw Error(why); };
      // Compare real pixels across the PNG encoder's cut and verify that the
      // chassis ends are identical across short, illustrated and dense layouts.
      const caps = new Map();
      const checkPager = (paper, name) => {
        check(paper.height % 2 === 0, name + ' LCD cell alignment');
        const canvas = document.createElement('canvas');
        // Match encodeBands and avoid changing raster backends between reads.
        const context = canvas.getContext('2d', { willReadFrequently: true });
        const pixels = (top, height) => {
          paper.draw(canvas, top, height);
          return context.getImageData(0, 0, canvas.width, canvas.height).data;
        };
        for (const [key, data] of [['top',pixels(0, 64)], ['bottom',pixels(paper.height - 96, 96)]]) {
          const expected = caps.get(key);
          if (!expected) caps.set(key, data);
          else check(data.every((n, i) => n === expected[i]), name + ' ' + key + ' stretched');
        }
        if (paper.height >= 1040) {
          const whole = pixels(1008, 32);
          const before = pixels(1008, 16), after = pixels(1024, 16);
          check(before.every((n,i) => n === whole[i]) && after.every((n,i) => n === whole[i + before.length]),
            name + ' visible canvas seam');
        }
      };
      const summary = [];
      const signal = new AbortController().signal;
      for (const [test, messages] of Object.entries(cases)) {
        const stats = computeSliceStats(messages);
        const stamps = evaluateEasterEggs(messages,stats);
        const photos = await prepareMedia(messages,signal);
        for (const tpl of EXPORT_TEMPLATES) {
          for (const face of fontPresetsFor(tpl.id)) {
            const name = [test, tpl.id, face.id].join('-');
            const contact = { ...library.contacts[0], name: test === 'mixed' ? '给那个总爱在下雨天出门散步的小孩' : '林屿' };
            const caption = test === 'single' ? '' : test === 'mixed' ? '一封有多段配文的长信。\n' + paragraph :
              buildCaption('general',stats,0);
            const paper = await preparePaper({ messages, stats, stamps, contact, templateId: tpl.id, fontId: face.id,
              caption, stampText: stamps[0]?.title || tpl.defaultStamp, senderName:'我', scene:'general', mode:'day', eventLabel:'' },photos,signal);
            check(paper.rows.length === messages.length,name + ' missing rows');
            check(paper.hits.some(h => h.field === 'caption') === !!caption,name + ' caption');
            for (const h of paper.hits) check(h.y >= 0 && h.y+h.h <= paper.height && h.x >= 0 && h.x+h.w <= 440, name + ' hit bounds');
            for (const r of paper.rows) {
              check(r.lines.join('') === (r.msg.text || '').replaceAll('\n',''),name + ' text lost');
              check(r.w <= paper.column + 1, name + ' line overflow');
              check(!r.lines.some(l=>l.startsWith('\u200d') || l.endsWith('\u200d') || l.startsWith('\u0301')),name + ' grapheme');
              check(r.h >= paper.pitch && (!r.pic || r.h >= r.ph),name + ' content clipped');
            }
            const selected = tpl.defaultFont === face.id;
            if (tpl.id === 'ticket' && selected) {
              check(face.label === '微软雅黑' && paper.family.startsWith('"Microsoft YaHei"'), name + ' typeface');
            }
            summary.push({ name, height: paper.height*2, selected });
            if (!selected) continue;
            if (tpl.id === 'pager') checkPager(paper, name);
            const blob = await exportLongImagePng(paper,()=>{});
            const encoded = await new Promise(resolve => {
              const f = new FileReader();
              f.onload = () => resolve(f.result.split(',')[1]);
              f.readAsDataURL(blob);
            });
            await window.checkPng(test + '-' + tpl.id,encoded,paper.height*2);
            if (paper.height < 14500) {
              const decoded = await createImageBitmap(blob);
              check(decoded.width === 880 && decoded.height === paper.height*2,name+' decode');
              decoded.close();
            }
          }
        }
      }
      return summary;
    });
    assert.deepEqual(errors,[]);
    console.log('layouts', measurements.length, 'decoded samples', measurements.filter(m=>m.selected).length);
    console.table(measurements.filter(m=>m.selected).map(({ name, height })=>({name,height})));
  } finally { await browser.close(); }
}
main().catch(err=>{console.error(err);process.exitCode=1});
