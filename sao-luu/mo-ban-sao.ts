// Mở bản sao lưu ngay trên máy: chọn đêm, tìm file, tải về. Không cần app hay Firebase.
import { banVeNen, cacDem, dungDem, ghepPhan, gio, kemAnh, moKho, n, s, STUDIO, type DocTep, type Muc, type TaiLieu } from '../loi/bo-sao-luu';
import { tu64 } from '../loi/goi-sao-luu';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const khongDau = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
const LOAI = { kho: 'Kho thiết kế', don: 'Đơn khách', demo: 'Thư viện demo', cat: 'File cắt', font: 'Font', studio: 'Davis Studio' };
type Loai = keyof typeof LOAI;
type Ra = { ten: string; b: BlobPart; nhac?: string };
interface Dong { loai: Loai; ten: string; phu: string; luc: number; tim: string; lay: () => Promise<Ra>; /** Nội dung đã dọn khỏi app trước đêm này. */ don?: boolean; /** Bản có cả ảnh trên bản vẽ, để xem. */ anh?: () => Promise<Ra> }
let tep = new Map<string, File>(), ds = new Map<string, Muc>(), dong: Dong[] = [], loc: Dong[] = [], hien = 0;
const baoLoi = (e: unknown) => { $('loi').textContent = e ? (e as Error).message : ''; };
const tenTep = (x: string) => x.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').trim().replace(/^\.+|\.+$/g, '') || 'khong-ten';
const docTep: DocTep = async (d) => { const f = tep.get(d); return f ? new Uint8Array(await f.arrayBuffer()) : null; };

$<HTMLInputElement>('tm').onchange = () => {
  baoLoi(null); $('b3').hidden = true; tep = new Map();
  for (const f of $<HTMLInputElement>('tm').files!) { const m = /(?:^|\/)(bo-\d{4}-\d{2}\/[^/]+)$/.exec(f.webkitRelativePath || f.name); if (m) tep.set(m[1], f); }
  const dem = cacDem([...tep.keys()]);
  $('b2').hidden = !dem.length;
  if (!dem.length) { baoLoi(new Error('Thư mục này không có bản sao nào đã xong. Chọn đúng thư mục DS-File-sao-luu.')); return; }
  $('dem').replaceChildren(...dem.map((d) => new Option(new Date(d.luc).toLocaleString('vi-VN', { dateStyle: 'full', timeStyle: 'short' }), `${d.bo}/${d.tep}`)));
};
$('mo').onclick = async () => {
  baoLoi(null); $('b3').hidden = true; const nut = $<HTMLButtonElement>('mo'); nut.disabled = true;
  try {
    const [bo, t] = $<HTMLSelectElement>('dem').value.split('/');
    const r = await dungDem(docTep, bo, t, cacDem([...tep.keys()]).filter((d) => d.bo === bo).map((d) => d.tep), (x, y) => { $('tin').textContent = `Đang mở mục lục ${x}/${y}…`; });
    ds = r.ds; const mo = moKho(docTep, bo, r.goi);
    dung(async (d) => { const m = ds.get(d); return m ? mo(m) : null; });
    $('b3').hidden = false; $('tin').textContent = `Bản sao có ${ds.size.toLocaleString('vi-VN')} mục, đã đọc đủ.`; veLoc();
  } catch (e) { $('tin').textContent = ''; baoLoi(e); } finally { nut.disabled = false; }
};

function dung(doc: (d: string) => Promise<TaiLieu | null>) {
  const f = (d: string) => ds.get(d)?.m, them = (loai: Loai, ten: string, phu: string, luc: number, lay: Dong['lay'], anh?: Dong['anh']) => { dong.push({ loai, ten, phu, luc, tim: khongDau(`${ten} ${phu}`), lay, anh }); };
  /** File vẽ: bản gốc nguyên vẹn, và bản kèm ảnh nếu có ảnh. */
  const themVe = (loai: Loai, ten: string, phu: string, luc: number, cha: string, svg: () => Promise<string>) => { const a = ds.get(`${cha}/anhNen/ds`), co = a && (!a.m || !!a.m.goc?.arrayValue?.values?.length); them(loai, ten, phu, luc, async () => ({ ten: `${tenTep(ten)}.svg`, b: await svg() }), co ? async () => kem(cha, `${ten} (kèm ảnh)`, await svg()) : undefined); };
  const kem = async (cha: string, ten: string, svg: string): Promise<Ra> => { const r = await kemAnh(doc, cha, svg); return { ten: `${tenTep(ten)}.svg`, b: r.svg, ...(r.thieu ? { nhac: `${ten}: ${r.thieu} ảnh trên bản vẽ không có trong bản sao.` } : {}) }; };
  const thuMuc = (id: string) => { const ra: string[] = [], qua = new Set<string>(); for (let x = id; x && !qua.has(x); ) { qua.add(x); if (x === 'mau' || x === 'don') { ra.unshift(x === 'mau' ? 'Mẫu gốc' : 'Đơn cũ'); break; } const m = f(`dsThuMuc/${x}`); if (!m) break; ra.unshift(s(m, 'ten')); x = s(m, 'cha'); } return ra.join(' / '); };
  dong = [];
  for (const m of ds.values()) {
    const p = m.duong.split('/'), d = m.m;
    if (m.duong.startsWith(STUDIO)) { const ten = m.duong.slice(STUDIO.length); them('studio', ten, 'Ảnh', Math.floor(Number(m.sua) / 1000), async () => ({ ten: tenTep(ten), b: tu64((await doc(m.duong))!.b!) })); continue; }
    if (p[0] === 'davisStudio' && p.length === 2) { them('studio', `${p[1]} (dữ liệu trang)`, 'Dữ liệu', Date.parse(m.sua), async () => ({ ten: `${tenTep(p[1])}.json`, b: JSON.stringify((await doc(m.duong))!.f, null, 1) })); continue; }
    if (!d) continue;
    if (p[0] === 'dsTk' && p.length === 2) {
      if (s(d, 'xoa') === 'han') continue;
      const ban = (b: string, duoi: string, luc: number, phu: string) => { const v = f(`${m.duong}/ban/${b}`); if (v) themVe('kho', s(d, 'ten') + duoi, phu, luc || gio(v, 'luc'), m.duong, async () => new TextDecoder().decode(await ghepPhan(doc, `${m.duong}/ban/${b}`, n(v, 'phan'), true))); };
      const noi = [thuMuc(s(d, 'tm')), s(d, 'xoa') === 'rac' && 'trong thùng rác', s(d, 'tenSua')].filter(Boolean).join(' · ');
      ban(s(d, 'ban'), '', gio(d, 'suaLuc'), noi);
      if (s(d, 'truoc')) ban(s(d, 'truoc'), ' (bản trước)', 0, noi);
    } else if (p[0] === 'dsDon' && p.length === 2) {
      const phu = [s(d, 'khach'), s(d, 'tenGiao'), s(d, 'mauDa')].filter(Boolean).join(' · ');
      for (const [phan, chu] of [['demo', 'demo'], ['cat', 'file cắt']]) if (ds.has(`${m.duong}/noiDung/${phan}`)) themVe('don', `${p[1]} ${chu}`, phu, gio(f(`${m.duong}/noiDung/${phan}`), 'luc') || gio(d, 'luc'), m.duong, () => banVeNen(doc, `${m.duong}/noiDung/${phan}`));
    } else if (p[0] === 'dsDemo' && p.length === 2) themVe('demo', [s(d, 'ma'), s(d, 'ten')].filter(Boolean).join(' '), s(d, 'tenSua'), gio(d, 'luc'), m.duong, () => banVeNen(doc, `${m.duong}/noiDung/svg`));
    else if (p[0] === 'dsKhoCat' && p.length === 4 && gio(d, 'don')) { them('cat', `${s(d, 'ma')} ${s(d, 'ten')}`.trim(), `Kho ${p[1]} · đã dọn khỏi app`, gio(d, 'luc'), async () => { throw new Error(`File cắt này đã dọn khỏi app ngày ${new Date(gio(d, 'don')).toLocaleDateString('vi-VN')}. Chọn bản sao của đêm trước ngày đó để lấy.`); }); dong[dong.length - 1].don = true; }
    else if (p[0] === 'dsKhoCat' && p.length === 4) them('cat', `${s(d, 'ma')} ${s(d, 'ten')}`.trim(), `Kho ${p[1]} · ${s(d, 'tenGui')}`, gio(d, 'luc'), async () => ({ ten: `${tenTep(`${s(d, 'ma')} ${s(d, 'ten')}`)}.${tenTep(s(d, 'duoi'))}`, b: (await ghepPhan(doc, m.duong, n(d, 'phan'), true)) as Uint8Array<ArrayBuffer> }));
    else if (p[0] === 'dsFont' && p.length === 2) them('font', [s(d, 'ho'), d.dam?.booleanValue && 'đậm', d.nghieng?.booleanValue && 'nghiêng'].filter(Boolean).join(' '), s(d, 'tenCua'), gio(d, 'luc'), async () => { const b = (await ghepPhan(doc, m.duong, n(d, 'phan'), false)) as Uint8Array<ArrayBuffer>; return { ten: `${tenTep(s(d, 'ho'))}.${b[0] === 0x4f ? 'otf' : 'ttf'}`, b }; });
  }
  const so = new Intl.Collator('vi', { numeric: true }); dong.sort((a, b) => so.compare(a.ten, b.ten));
  $('loai').replaceChildren(...(Object.keys(LOAI) as Loai[]).map((l) => new Option(`${LOAI[l]} (${dong.filter((d) => d.loai === l).length})`, l)));
}
const o = (chu: string, phu = '') => { const td = document.createElement('td'); td.append(chu); if (phu) { const x = document.createElement('small'); x.textContent = phu; td.append(x); } return td; };
function veThem() {
  for (const d of loc.slice(hien, (hien += 200))) {
    const tr = document.createElement('tr'), c = document.createElement('td');
    for (const [chu, lay] of [['Tải về', d.lay], ['Kèm ảnh', d.anh]] as const) if (lay) c.append(nutTai(chu, lay), ' ');
    tr.append(o(d.ten, d.phu), o(d.luc ? new Date(d.luc).toLocaleString('vi-VN') : ''), c);
    $('ds').append(tr);
  }
}
function nutTai(chu: string, lay: () => Promise<Ra>) {
  const b = document.createElement('button'); b.textContent = chu;
  b.onclick = async () => { baoLoi(null); b.disabled = true; try { const r = await lay(), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([r.b])); a.download = r.ten; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60_000); if (r.nhac) baoLoi(new Error(r.nhac)); } catch (e) { baoLoi(e); } finally { b.disabled = false; } };
  return b;
}
function veLoc() {
  const l = $<HTMLSelectElement>('loai').value, q = khongDau($<HTMLInputElement>('tim').value).split(/\s+/).filter(Boolean);
  loc = dong.filter((d) => d.loai === l && q.every((x) => d.tim.includes(x))); hien = 0; $('ds').replaceChildren(); veThem();
  $('dem2').textContent = `${loc.length.toLocaleString('vi-VN')} file`; $<HTMLButtonElement>('het').disabled = !loc.length;
}
$('loai').onchange = veLoc; $('tim').oninput = veLoc;
addEventListener('scroll', () => { if (hien < loc.length && innerHeight + scrollY > document.body.scrollHeight - 800) veThem(); });
/** Tải cả danh sách vào một thư mục anh chọn. */
$('het').onclick = async () => {
  baoLoi(null);
  const chon = (window as unknown as { showDirectoryPicker?: (o: object) => Promise<FileSystemDirectoryHandle> }).showDirectoryPicker, nut = $<HTMLButtonElement>('het');
  if (!chon) { baoLoi(new Error('Mở trang này bằng Chrome hoặc Edge trên máy tính để tải cả danh sách.')); return; }
  let tm: FileSystemDirectoryHandle;
  try { tm = await chon({ mode: 'readwrite' }); } catch { return; }
  const lay = loc.filter((d) => !d.don), co = new Set<string>(), hong: string[] = []; let xong = 0; nut.disabled = true;
  for (const d of lay) for (const f of [d.lay, d.anh]) if (f) {
    try {
      const r = await f(); if (r.nhac) hong.push(r.nhac);
      let ten = r.ten; for (let i = 2; co.has(ten.toLowerCase()) || (await tm.getFileHandle(ten).then(() => true, () => false)); i++) ten = r.ten.replace(/(\.[^.]*)?$/, ` (${i})$1`);
      co.add(ten.toLowerCase()); const w = await (await tm.getFileHandle(ten, { create: true })).createWritable(); await w.write(r.b as FileSystemWriteChunkType); await w.close(); if (f === d.lay) xong++;
    } catch (e) { hong.push(`${d.ten}: ${(e as Error).message}`); }
    $('tin').textContent = `Đã tải ${xong}/${lay.length}`;
  }
  nut.disabled = false; if (hong.length) baoLoi(new Error(`${hong.length} file có vấn đề: ${hong.slice(0, 5).join('; ')}`));
};
