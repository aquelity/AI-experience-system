// 软件代码按本目录 LICENSE 授权；只读检查 README 的本地品牌资源。
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

for (const [lang, file, name] of [
  ['zh-CN', 'README.zh-CN.md', 'AI 经验体系'],
  ['en-US', 'README.md', 'AI Experience System']
]) {
  test(`${lang}: README 系列 Banner、大标题与七枚徽章`, async () => {
    const doc = await fs.readFile(path.join(root, file), 'utf8');
    assert(doc.startsWith(`<p align="center"><img src="assets/series/banner.${lang}.png" width="960"`));
    assert(doc.includes(`<img src="assets/project-title.${lang}.svg" width="720" alt="${name}"`));
    assert(doc.includes(`<source media="(prefers-color-scheme: dark)" srcset="assets/project-title.${lang}.dark.svg">`));
    const banner = await fs.readFile(path.join(root, `assets/series/banner.${lang}.png`));
    assert.equal(banner.subarray(1, 4).toString(), 'PNG');
    assert.equal(banner.readUInt32BE(16), 2172);
    assert.equal(banner.readUInt32BE(20), 724);
    for (const suffix of ['', '.dark']) {
      const svg = await fs.readFile(path.join(root, `assets/project-title.${lang}${suffix}.svg`), 'utf8');
      assert(svg.includes(`<title id="title">${name}</title>`));
      assert(svg.includes(`font-size="${lang === 'zh-CN' ? 80 : 64}"`));
      assert(svg.includes(suffix ? '#F8FAFC' : '#101B32'));
      assert(!/<script|<foreignObject|<image|@import|url\(/i.test(svg));
    }
    const badges = doc.match(/<p align="center">\s*<img alt="Methodology 01"[\s\S]*?<\/p>/)?.[0];
    assert(badges);
    const images = [...badges.matchAll(/<img [^>]*src="([^"]+)"/g)].map(match => match[1]);
    assert.equal(images.length, 7);
    const order = ['badge/Methodology-01-', 'badge/Methodology%20Version-', 'npm/v/%40aquelity%2Fmethods?', 'badge/Methodology%20License-', 'badge/CLI%20License-', 'badge/Languages-', 'badge/Series-Harnessing%20AI-'];
    order.forEach((prefix, index) => assert(images[index].includes(prefix)));
    assert(!/Baseline|badge\/CLI-\d/.test(badges));
    assert(!/reddit/i.test(doc), 'Reddit 已按最新要求移除');
    assert(doc.includes('https://x.com/AquelityTech'));
    if (lang === 'zh-CN') {
      assert(doc.includes('assets/social/wechat-service-danbohu.jpg'));
      assert(doc.includes('assets/social/weibo-danbohu.png'));
    }
    for (const match of doc.matchAll(/\b(?:src|srcset|href)="([^"]+)"/g)) {
      const target = match[1];
      if (/^(https?:|mailto:|#)/i.test(target)) continue;
      await fs.access(path.join(root, decodeURIComponent(target.split('#')[0])));
    }
  });
}
