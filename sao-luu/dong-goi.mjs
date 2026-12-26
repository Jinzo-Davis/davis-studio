// Đóng bộ sao lưu thành các file chạy riêng: node sao-luu/dong-goi.mjs [thư mục ra]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rolldown } from 'rolldown';
const O = fileURLToPath(new URL('.', import.meta.url)), RA = process.argv[2] ?? join(O, '../dist-sao-luu');
mkdirSync(RA, { recursive: true });
const dong = async (vao, platform) => { const b = await rolldown({ input: join(O, vao), platform }); return (await b.generate({ format: 'esm', codeSplitting: false, minify: platform === 'browser' })).output[0].code; };
for (const t of ['sao-luu', 'khoi-phuc']) writeFileSync(join(RA, `${t}.mjs`), await dong(`${t}.mjs`, 'node'));
const css = readFileSync(join(O, 'trang.css'), 'utf8');
for (const t of ['tao-khoa', 'mo-ban-sao']) { const ma = (await dong(`${t}.ts`, 'browser')).replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--'); writeFileSync(join(RA, `${t}.html`), readFileSync(join(O, `${t}.html`), 'utf8').replace('/*KIEU*/', () => css).replace('/*MA*/', () => ma)); }
