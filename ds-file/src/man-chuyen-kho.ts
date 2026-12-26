// Chuyển kho trên ổ NAS vào Kho thiết kế, từng dòng sản phẩm. Chỉ đọc NAS, không sửa hay xóa gì trên đó.
import { banDongBo, boDuoi, chonCap, cungFile, docDau, duoiCua, maSo, soKho, soTenTep, uocKho, uocTien, xet, type NguonNas, type SoKho, type TrongKho, type Viec } from '../../loi/chuyen-kho';
import { khungCua } from '../../loi/hinh-hoc';
import { docSvg, ghiSvg } from '../../loi/svg';
import { dayAnhCdr } from './anh-cdr';
import { $, bao, soVn, thoat } from './chung';
import { toi } from './dang-nhap';
import { dauMan } from './dau';
import * as mk from './man-kho';
import type { BanDoi } from './doi-tep';
import { taiDsAnh } from './may-chu-anh';
import * as kho from './may-chu-kho';
import { daHuy, khoDoc, khoGhi, taiXuong, xinQuyen } from './tep';

type Nas = NguonNas & { h: FileSystemFileHandle };
interface Dong { ten: string; tep: Nas[]; kem: { n: Nas; vi: Nas }[]; khac: Map<string, number>; loi: string[] }
type CheDo = 'kho' | 'dong';
/** Lần quét gần nhất, giữ lại khi qua màn khác rồi quay về. */
let quet: { goc: FileSystemDirectoryHandle; cheDo: CheDo; dong: Dong[]; co: Set<string>; luc: number } | null = null;
interface Loi { co: number; sua: number; chu: string }
let loiNho: Record<string, Loi> = {};

const SONG_SONG = 6, DUOI = ['cdr', 'svg', 'dxf'] as const;
const so = (n: number) => n.toLocaleString('vi-VN'), mb = (b: number) => (b >= 2 ** 30 ? `${soVn(b / 2 ** 30, 2)} GB` : `${soVn(b / 2 ** 20, b < 2 ** 20 * 10 ? 1 : 0)} MB`);
const duongTep = (n: NguonNas) => [...n.duong, n.ten].join('/');
const cho = (ms: number) => new Promise((x) => setTimeout(x, ms));
const khoNay = (): TrongKho[] => (mk.tep ?? []).map((t) => ({ ...t, goc: t.goc ?? '' }));

/** Làm từng cái một, vài luồng cùng lúc. */
async function chia<T>(ds: T[], luong: number, f: (x: T) => Promise<void>) { let i = 0; await Promise.all(Array.from({ length: Math.min(luong, ds.length) }, async () => { while (i < ds.length) await f(ds[i++]); })); }

async function quetDong(goc: FileSystemDirectoryHandle, ten: string, conMuc: boolean, dem: (n: number) => void, dung: () => boolean): Promise<Dong> {
  const tep: Nas[] = [], khac = new Map<string, number>(), loi: string[] = [], them = (k: string) => khac.set(k, (khac.get(k) ?? 0) + 1);
  const di = async (d: FileSystemDirectoryHandle, duong: string[]): Promise<void> => {
    const con: FileSystemDirectoryHandle[] = [], f: FileSystemFileHandle[] = [];
    try {
      for await (const h of d.values()) {
        if (dung()) return;
        if (/^([.@#~]|thumbs\.db$|desktop\.ini$)/i.test(h.name)) continue; // thư mục và file hệ thống
        if (h.kind === 'directory') { if (conMuc) con.push(h as FileSystemDirectoryHandle); } else if (/^backup_of_/i.test(h.name)) them('Backup_of_'); else if ((DUOI as readonly string[]).includes(duoiCua(h.name))) f.push(h as FileSystemFileHandle); else them(duoiCua(h.name) || 'không đuôi');
      }
    } catch (e) { loi.push(`${duong.join('/')}: ${(e as Error).message}`); }
    await chia(f, 12, async (h) => {
      if (dung()) return;
      try { const t = await h.getFile(); tep.push({ h, duong, ten: h.name, co: t.size, sua: t.lastModified, id: await maSo('tep', ...duong, boDuoi(h.name)) }); } catch (e) { loi.push(`${duong.join('/')}/${h.name}: ${(e as Error).message}`); }
      dem(1);
    });
    for (const c of con) await di(c, [...duong, c.name]);
  };
  await di(goc, [ten]);
  tep.sort((a, b) => duongTep(a).localeCompare(duongTep(b), 'vi', { numeric: true }));
  const { lay, kem } = chonCap(tep);
  return { ten, tep: lay, kem, khac, loi };
}

/** Thư mục trong kho ứng với đường dẫn trên NAS; chưa có thì null, hoặc tạo khi có `dich`. */
async function timMuc(duong: string[], nho: Map<string, string | null>, dich?: string): Promise<string | null> {
  const k = duong.join('\n'), co = nho.get(k);
  if (co || (co === null && !dich)) return co;
  const cha = duong.length > 1 ? await timMuc(duong.slice(0, -1), nho, dich) : null, id = await maSo('muc', ...duong), ten = duong[duong.length - 1].trim().slice(0, 100) || 'Không tên', m = mk.muc.find((x) => x.id === id && !x.xoa);
  let ra: string | null = m?.id ?? null;
  if (!ra) {
    const cung = (c: string) => mk.muc.find((x) => !x.xoa && x.cha === c && soTenTep(x.ten) === soTenTep(ten))?.id ?? null;
    if (duong.length > 1) ra = cha && cung(cha); else ra = dich ? cung(dich) : cung('mau') ?? cung('don');
  }
  if (!ra && dich) { await kho.ghiThuMuc(id, ten, cha ?? dich, false, toi!, 'Chuyển từ NAS'); ra = id; }
  nho.set(k, ra);
  return ra;
}

interface Muc { n: Nas; viec: Viec | 'loi'; voi?: TrongKho; chu: string }
async function doiChieu(d: Dong, s: SoKho): Promise<Muc[]> {
  const nho = new Map<string, string | null>();
  for (const n of d.tep) if (!nho.has(n.duong.join('\n'))) await timMuc(n.duong, nho);
  return Promise.all(d.tep.map(async (n): Promise<Muc> => {
    const r = xet(n, await timMuc(n.duong, nho), s, quet!.co), l = loiNho[n.id];
    if (r.viec === 'caHai' && s.theoMa.has(await maHai(n))) return { n, viec: 'xong', chu: '' };
    if ((r.viec === 'moi' || r.viec === 'nasSua' || r.viec === 'dongBo') && l && cungFile(l, n)) return { n, viec: 'loi', voi: r.voi, chu: l.chu };
    return { n, ...r, chu: '' };
  }));
}
/** Mã của bản thêm riêng khi cả hai bên đều đã sửa, gắn với lần sửa này trên NAS. */
const maHai = (n: Nas) => maSo('tep', ...n.duong, boDuoi(n.ten), `${n.co}:${Math.round(n.sua / 4000)}`);

/** Các file trong kho lấy từ file này trên NAS: nhiều trang là nhiều file. */
const cuaNas = (n: Nas, s: SoKho) => { const t = s.theoMa.get(n.id); return [...new Set([...(t ? [t] : []), ...(s.nguon.get(`${soTenTep(n.ten.slice(-200))}|${n.co}`) ?? [])])] as (TrongKho & { xem?: string })[]; };
/** Bản đang có trong kho dựng từ cùng file .cdr, nhưng font thêm sau có thể làm cả bản vẽ dời đi: đặt ảnh theo hình đầu tiên không phải chữ. */
function theoBanKho(b: BanDoi, svg: string) {
  const k = docSvg(svg), dau = (ds: BanDoi['hinh']) => { const h = ds.find((x) => x.dang.loai !== 'chu'); return h && khungCua([h]); }, a = dau(b.hinh), c = dau(k), dx = a && c ? c.x - a.x : 0, dy = a && c ? c.y - a.y : 0;
  return (b.anh ?? []).map((x) => ({ ...x, dat: { ...x.dat, x: x.dat.x + dx, y: x.dat.y + dy } }));
}

const TEN: Record<Muc['viec'] | 'kem', string> = { moi: 'Chưa chuyển', loi: 'Không đổi được', nasSua: 'Đã sửa trên NAS sau khi chuyển', caHai: 'Cả NAS và App đều đã sửa', chuyenCho: 'Trên NAS đã đổi tên hoặc chuyển thư mục', trung: 'Trong kho đã có file cùng tên', dongBo: 'Bản trùng do Synology Drive tự tạo', rac: 'Đã bỏ vào thùng rác trong App', kem: 'Có .cdr và .svg cùng tên, đã lấy file mới hơn', xong: 'Đã vào kho' };
const GIAI: Partial<Record<Muc['viec'], string>> = {
  loi: 'File vẫn nằm trên NAS. Mở bằng Corel, lưu lại rồi quét lại là App thử lại file đó.',
  nasSua: 'Trong App chưa ai sửa các file này. Cập nhật thì App giữ bản đang có làm bản trước.',
  caHai: 'App không tự ghi đè. Thêm thành file mới thì có cả hai để so.',
  dongBo: 'Có khi hai máy cùng sửa một file (tên có chữ Conflict). App không tự chuyển. Mở bằng Corel so với file chính, cần giữ thì bấm chuyển.',
  chuyenCho: 'File này đã có trong kho ở thư mục khác. Chỉ chuyển nếu cần thêm một file nữa.',
};
/** Mã của từng nét sinh ngẫu nhiên mỗi lần đọc file: đổi thành số thứ tự để so được. */
const boMa = (s: string) => { const m = new Map<string, number>(); return s.replace(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/g, (x) => { if (!m.has(x)) m.set(x, m.size); return `#${m.get(x)}`; }); };
const csv = (ten: string, dong: string[][]) => taiXuong(ten, '\ufeff' + dong.map((d) => d.map((s) => `"${(/^[=+\-@]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`).join(',')).join('\r\n'), 'csv');

export async function manChuyenKho(lai: () => void) {
  $('#app').innerHTML = `${dauMan('Chuyển từ thư mục', '', 'Kho thiết kế')}<div class="than"><main class="mo-file chuyen-kho"><div id="nd"><p class="mo">Đang tải danh sách trong kho…</p></div></main></div>`;
  const nd = $('#nd'), con = () => nd.isConnected;
  let ban = false, dung = false, dang: Dong | null = null, goc: FileSystemDirectoryHandle | null = null, cheDo: CheDo = 'kho', thu = '';
  const giu = (e: BeforeUnloadEvent) => { if (ban) e.preventDefault(); };
  $('#ve').onclick = () => { dung = true; if (dang && !ban) { dang = null; return void veBang(); } lai(); };
  const bam = (id: string, f: () => unknown) => document.getElementById(id)?.addEventListener('click', () => void f());
  const baoLoi = (e: unknown) => { const x = e as Error & { code?: string }; return x.code === 'permission-denied' ? 'Máy chủ chưa cho chuyển kho: cần dán quy tắc mới vào Firebase (xem docs/DS-FILE-THU-CHUYEN-KHO.md).' : x.code === 'resource-exhausted' ? 'Firebase báo đã hết mức miễn phí trong ngày. Mai bấm Chuyển để làm tiếp, hoặc bật gói trả theo dùng.' : x.message; };
  if (!window.showDirectoryPicker) { nd.innerHTML = '<div class="trong"><p>Trình duyệt này không đọc được cả thư mục. Dùng Chrome hoặc Edge trên máy tính.</p></div>'; return; }
  try {
    [loiNho] = await Promise.all([khoDoc<Record<string, Loi>>('chuyen:loi').then((x) => x ?? {}).catch(() => ({})), mk.lamMoi((n) => { if (con()) nd.innerHTML = `<p class="mo">Đang tải danh sách trong kho: ${so(n)} file…</p>`; })]);
    const n = await khoDoc<{ goc: FileSystemDirectoryHandle; cheDo: CheDo }>('chuyen:nas').catch(() => undefined);
    if (n) ({ goc, cheDo } = n);
  } catch (e) { if (con()) nd.innerHTML = `<p class="canh" role="alert">${thoat(baoLoi(e))}</p>`; return; }
  if (!con()) return;
  veBang();

  async function chonGoc() {
    try {
      const d = await window.showDirectoryPicker!({ id: 'nas', mode: 'read' });
      goc = d;
      let muc = 0, tep = 0;
      for await (const h of d.values()) { if (h.kind === 'directory') { if (!/^[.@#]/.test(h.name)) muc++; } else if ((DUOI as readonly string[]).includes(duoiCua(h.name))) tep++; }
      cheDo = muc && !tep ? 'kho' : 'dong';
      quet = null; thu = '';
      veBang();
    } catch (e) { if (!daHuy(e)) bao(`Không mở được thư mục: ${(e as Error).message}`); }
  }
  async function batQuet(): Promise<boolean> {
    if (!goc || ban) return false;
    if (!(await xinQuyen(goc, 'read').catch(() => false))) { bao('Chrome chưa được phép đọc thư mục này. Bấm lại rồi chọn Cho phép.'); return false; }
    await khoGhi('chuyen:nas', { goc, cheDo }).catch(() => {});
    ban = true; dung = false;
    let n = 0, luc = 0;
    const dem = (x: number) => { n += x; if (con() && performance.now() - luc > 200) { luc = performance.now(); $('#nd').innerHTML = `<h1>Đang quét ${thoat(goc!.name)}</h1><progress></progress><p role="status">Đã thấy ${so(n)} file bản vẽ. App chỉ đọc, không sửa gì.</p>`; } };
    dem(0);
    try {
      const dong: Dong[] = [], het = () => dung || !con();
      if (cheDo === 'dong') dong.push(await quetDong(goc, goc.name, true, dem, het));
      else {
        const con1: FileSystemDirectoryHandle[] = [];
        for await (const h of goc.values()) if (h.kind === 'directory' && !/^[.@#~]/.test(h.name)) con1.push(h as FileSystemDirectoryHandle);
        con1.sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true }));
        for (const c of con1) dong.push(await quetDong(c, c.name, true, dem, het));
        const le = await quetDong(goc, goc.name, false, dem, het);
        if (le.tep.length || le.khac.size || le.loi.length) dong.push(le);
      }
      if (het()) return false;
      await mk.lamMoi();
      quet = { goc, cheDo, dong, co: new Set(dong.flatMap((d) => d.tep.map((t) => t.id))), luc: Date.now() };
      thu = '';
      return true;
    } catch (e) { thu = `Chưa quét xong: ${baoLoi(e)}`; return false; } finally { ban = false; }
  }

  // ---- Bảng các dòng sản phẩm
  async function veBang() {
    dang = null;
    const dau = `<h1>Chuyển kho từ NAS</h1><p>Quét chỉ để đếm, chưa chuyển gì và không tốn tiền. App không sửa, không xóa gì trên NAS.</p>
<div class="hang-kho"><button class="nut${goc ? '' : ' chinh'}" id="chongoc">${goc ? 'Chọn thư mục khác' : 'Chọn thư mục trên NAS'}</button>${goc ? `<b>${thoat(goc.name)}</b>` : ''}</div>
${goc ? `<fieldset class="che-do"><legend>Thư mục này là</legend><label><input type="radio" name="cd" value="kho"${cheDo === 'kho' ? ' checked' : ''}>Cả kho, mỗi thư mục con là một dòng sản phẩm</label><label><input type="radio" name="cd" value="dong"${cheDo === 'dong' ? ' checked' : ''}>Một dòng sản phẩm</label></fieldset><div class="hang-kho"><button class="nut${quet ? '' : ' chinh'}" id="quet">${quet ? 'Quét lại' : 'Quét'}</button>${quet ? `<span class="mo">Quét lúc ${new Date(quet.luc).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</span>` : ''}</div>` : ''}${thu ? `<p class="canh" role="alert">${thoat(thu)}</p>` : ''}`;
    let bang = '';
    if (quet) {
      const s = soKho(khoNay()), hang = await Promise.all(quet.dong.map(async (d) => {
        const m = await doiChieu(d, s), dem = (k: string) => d.tep.filter((t) => duoiCua(t.ten) === k), co = (k: string) => dem(k).reduce((a, t) => a + t.co, 0), khac = [...d.khac].sort((a, b) => b[1] - a[1]);
        return { ten: d.ten, n: DUOI.map((k) => dem(k).length), byte: d.tep.reduce((a, t) => a + t.co, 0), uoc: uocKho({ cdr: co('cdr'), svg: co('svg'), dxf: co('dxf') }, d.tep.length), khac, chua: m.filter((x) => x.viec === 'moi').length, xong: m.filter((x) => x.viec === 'xong' || x.viec === 'nasSua' || x.viec === 'caHai').length, loi: d.loi.length };
      }));
      if (!con() || dang) return;
      const t = (f: (h: (typeof hang)[number]) => number) => hang.reduce((a, h) => a + f(h), 0), uoc = t((h) => h.uoc), khacTong = new Map<string, number>();
      for (const h of hang) for (const [k, v] of h.khac) khacTong.set(k, (khacTong.get(k) ?? 0) + v);
      const chuKhac = (k: [string, number][]) => k.slice(0, 4).map(([x, v]) => `${x === 'Backup_of_' ? x : `.${x}`.replace('.không đuôi', 'không đuôi')} ${so(v)}`).join(', ') + (k.length > 4 ? '…' : '');
      const o = (h: Omit<(typeof hang)[number], 'ten' | 'khac' | 'loi'>) => `${h.n.map((x) => `<td>${x ? so(x) : ''}</td>`).join('')}<td>${mb(h.byte)}</td><td>${mb(h.uoc)}</td><td>${so(h.xong)}</td><td>${so(h.chua)}</td>`;
      const tien = uocTien(uoc);
      bang = `<p class="tom"><b>Khi vào kho còn khoảng ${mb(uoc)}</b>, ${tien ? `tốn khoảng ${soVn(tien, 2)} USD mỗi tháng.` : 'nằm trong 1 GB miễn phí.'} Đây là ước tính theo 51 file ví da đã đổi.</p>
<table class="nv so"><thead><tr><th>Dòng sản phẩm</th><th>.cdr</th><th>.svg</th><th>.dxf</th><th>Trên NAS</th><th>Vào kho còn</th><th>Đã vào</th><th>Chưa chuyển</th><th>Loại khác, ở lại NAS</th><th></th></tr></thead><tbody>${hang.map((h, i) => `<tr><td><b>${thoat(h.ten)}</b>${quet!.cheDo === 'kho' && h.ten === quet!.goc.name && i === hang.length - 1 ? ' <span class="mo nho">file nằm ngoài các thư mục</span>' : ''}${h.loi ? `<br><span class="do nho">${h.loi} chỗ không đọc được</span>` : ''}</td>${o(h)}<td class="mo nho">${thoat(chuKhac(h.khac))}</td><td>${h.n.some(Boolean) || h.loi ? `<button class="nut" data-dong="${i}">Xem và chuyển</button>` : ''}</td></tr>`).join('')}</tbody><tfoot><tr><td><b>Cả thảy</b></td>${o({ n: DUOI.map((_, i) => t((h) => h.n[i])), byte: t((h) => h.byte), uoc, xong: t((h) => h.xong), chua: t((h) => h.chua) })}<td class="mo nho">${thoat(chuKhac([...khacTong].sort((a, b) => b[1] - a[1])))}</td><td><button class="nut" id="csvb">Tải bảng .csv</button></td></tr></tfoot></table>`;
      nd.innerHTML = dau + bang;
      bam('csvb', () => csv('quet-kho-nas.csv', [['Dòng sản phẩm', '.cdr', '.svg', '.dxf', 'Trên NAS (MB)', 'Ước vào kho (MB)', 'Đã vào', 'Chưa chuyển', 'Không đọc được', 'Loại khác'], ...hang.map((h) => [h.ten, ...h.n.map(String), (h.byte / 2 ** 20).toFixed(1), (h.uoc / 2 ** 20).toFixed(1), `${h.xong}`, `${h.chua}`, `${h.loi}`, h.khac.map(([k, v]) => `${k}: ${v}`).join('; ')])]));
      nd.querySelectorAll<HTMLElement>('[data-dong]').forEach((b) => { b.onclick = () => { thu = ''; void veDong(quet!.dong[+b.dataset.dong!]); }; });
    } else nd.innerHTML = dau;
    bam('chongoc', chonGoc);
    bam('quet', async () => { await batQuet(); if (con()) void veBang(); });
    nd.querySelectorAll<HTMLInputElement>('[name=cd]').forEach((i) => { i.onchange = () => { cheDo = i.value as CheDo; quet = null; thu = ''; void veBang(); }; });
  }

  // ---- Một dòng sản phẩm: đối soát, chuyển
  let dich = 'mau';
  async function veDong(d: Dong) {
    dang = d;
    const s = soKho(khoNay()), ds = await doiChieu(d, s), cay = mk.dungCay(), noi = await timMuc([d.ten], new Map());
    if (!con() || dang !== d) return;
    const loc = (v: Muc['viec']) => ds.filter((m) => m.viec === v), tong = d.tep.length + d.kem.length, vao = loc('xong').length + loc('nasSua').length + loc('caHai').length, loi = loc('loi').length, qua = loc('trung').length + loc('chuyenCho').length + loc('rac').length + loc('dongBo').length + d.kem.length, moi = loc('moi').length;
    const nut: Partial<Record<Muc['viec'], string>> = { nasSua: 'Cập nhật các file này', caHai: 'Thêm thành file mới', loi: 'Thử lại', chuyenCho: 'Vẫn chuyển các file này', dongBo: 'Vẫn chuyển các file này' };
    const o = (v: Muc['viec']) => { const x = loc(v); return !x.length ? '' : `<section class="nhom-ck"><div class="hang"><h2>${TEN[v]} (${so(x.length)})</h2>${nut[v] ? `<button class="nut" data-lam="${v}">${nut[v]}</button>` : ''}</div>${GIAI[v] ? `<p class="mo nho">${GIAI[v]}</p>` : ''}<ul class="kq-kho">${x.slice(0, 200).map((m) => `<li><b>${thoat(duongTep(m.n))}</b>${m.chu || (m.voi && v !== 'nasSua') ? `<span class="mo nho">${thoat(m.chu || `Trong kho: ${mk.chuDuong(cay, m.voi!.tm)} / ${m.voi!.ten}`)}</span>` : ''}</li>`).join('')}</ul>${x.length > 200 ? '<p class="mo nho">Chỉ hiện 200 file đầu, danh sách đủ nằm trong file .csv.</p>' : ''}</section>`; };
    const cua = new Map(mk.tep!.map((t) => [t.id, t])), xem = d.tep.filter((n) => { const t = cua.get(n.id); return t && !t.xoa && mk.boChu(t.xem); });
    const thieu = (daSua: boolean) => loc('xong').filter((m) => duoiCua(m.n.ten) === 'cdr' && cuaNas(m.n, s).some((t) => !t.xoa && mk.thieuAnh(t.xem ?? '') && (docDau(t.goc)?.ban !== t.ban) === daSua)), chuaAnh = thieu(false), suaRoi = thieu(true), dbVao = loc('xong').filter((m) => banDongBo(m.n.ten));
    nd.innerHTML = `<h1>${thoat(d.ten)}</h1>
<p class="tom doi-soat${moi || d.loi.length ? ' lech' : ''}" role="status"><b>${so(tong)} file trên NAS = ${so(vao)} đã vào kho + ${so(loi)} không đổi được + ${so(qua)} bỏ qua${moi ? ` + ${so(moi)} chưa chuyển` : ''}</b><br>${moi ? 'Chưa xong dòng này.' : d.loi.length ? 'Còn chỗ trên NAS chưa đọc được nên số này chưa chắc đủ.' : 'Khớp, không sót file nào.'}${xem.length ? ` ${so(xem.length)} file trong kho có dấu Cần xem lại.` : ''}</p>
${d.loi.length ? `<div class="canh"><p>${so(d.loi.length)} chỗ không đọc được. Kiểm tra kết nối NAS rồi quét lại.</p><ul>${d.loi.slice(0, 10).map((x) => `<li>${thoat(x)}</li>`).join('')}</ul></div>` : ''}${thu ? `<p class="canh" role="alert">${thoat(thu)}</p>` : ''}
<div class="hang-kho">${noi ? `<span>Nằm ở <b>${thoat(mk.chuDuong(cay, noi))}</b></span>` : `<label>Chuyển vào <select id="dich"><option value="mau"${dich === 'mau' ? ' selected' : ''}>Mẫu gốc</option><option value="don"${dich === 'don' ? ' selected' : ''}>Đơn cũ</option></select></label>`}</div>
<div class="hang-kho"><button class="nut chinh" id="chuyen1"${moi ? '' : ' disabled'}>${moi ? `Chuyển ${so(moi)} file` : 'Không còn file cần chuyển'}</button><button class="nut" id="quetl">Quét lại NAS</button>${loc('xong').length ? '<button class="nut" id="kiem">Kiểm ngẫu nhiên 20 file</button>' : ''}<button class="nut" id="csvd">Tải danh sách .csv</button></div><div id="kqk"></div>
${chuaAnh.length ? `<section class="nhom-ck"><div class="hang"><h2>Đã vào kho, còn thiếu ảnh (${so(chuaAnh.length)})</h2><button class="nut chinh" id="themanh">Lấy ảnh cho ${so(chuaAnh.length)} file</button></div><p class="mo nho">Ảnh chèn trong file .cdr được đặt lên bản vẽ đúng chỗ như trong Corel. Nét vẽ giữ nguyên, bấm lại không bị trùng ảnh.</p></section>` : ''}
${suaRoi.length ? `<p class="mo">${so(suaRoi.length)} file thiếu ảnh nhưng đã được sửa trong App nên App không tự đặt ảnh vào: ${suaRoi.slice(0, 5).map((m) => thoat(m.n.ten)).join(', ')}${suaRoi.length > 5 ? '…' : ''}.</p>` : ''}
${dbVao.length ? `<section class="nhom-ck"><h2>Bản trùng do Synology Drive tự tạo, đã vào kho (${so(dbVao.length)})</h2><p class="mo nho">So với file chính, không cần thì bỏ vào thùng rác trong Kho thiết kế.</p><ul class="kq-kho">${dbVao.slice(0, 200).map((m) => `<li><b>${thoat(duongTep(m.n))}</b></li>`).join('')}</ul></section>` : ''}
${(['nasSua', 'caHai', 'loi', 'chuyenCho', 'dongBo', 'trung', 'rac'] as Muc['viec'][]).map(o).join('')}`;
    const s1 = document.querySelector<HTMLSelectElement>('#dich');
    if (s1) s1.onchange = () => { dich = s1.value; };
    const noiVao = () => (noi ? mk.muc.find((m) => m.id === noi)?.cha ?? 'mau' : dich);
    bam('chuyen1', () => lamViec(d, loc('moi'), noiVao()));
    nd.querySelectorAll<HTMLElement>('[data-lam]').forEach((b) => { b.onclick = () => void lamViec(d, loc(b.dataset.lam as Viec), noiVao()); });
    bam('themanh', () => lamViec(d, chuaAnh, noiVao(), true));
    bam('quetl', async () => { const ten = d.ten; await batQuet(); if (!con()) return; const m = quet?.dong.find((x) => x.ten === ten); if (m) void veDong(m); else void veBang(); });
    bam('kiem', () => kiemMau(d, loc('xong')));
    bam('csvd', () => csv(`chuyen-kho-${d.ten}.csv`, [['File trên NAS', 'Kết quả', 'Ghi chú'], ...ds.map((m) => [duongTep(m.n), TEN[m.viec], m.chu || mk.boChu(cua.get(m.n.id)?.xem ?? '')]), ...d.kem.map((k) => [duongTep(k.n), TEN.kem, k.vi.ten]), ...d.loi.map((x) => [x, 'Không đọc được', ''])]));
  }

  /** Giữ màn hình sáng khi đang chạy. */
  async function giuSang(): Promise<() => void> {
    let khoa: { release(): Promise<void> } | null = null;
    const xin = async () => { if (document.visibilityState === 'visible') khoa = await (navigator as unknown as { wakeLock?: { request(k: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen').catch(() => null) ?? null; };
    document.addEventListener('visibilitychange', xin);
    await xin();
    return () => { document.removeEventListener('visibilitychange', xin); void khoa?.release().catch(() => {}); };
  }
  const MANG = /^(unavailable|deadline-exceeded|aborted|cancelled|internal|unknown|auth\/network-request-failed)$/;
  async function lamViec(d: Dong, ds: Muc[], noiVao: string, chiAnh = false) {
    if (ban || !ds.length) return;
    ban = true; dung = false; thu = '';
    addEventListener('beforeunload', giu);
    const t0 = Date.now();
    let xong = 0, vao = 0, hong = 0, soAnh = 0, dangLam = '', matMang = false, lucVe = 0;
    const ve = (ngay = false) => {
      if (!con() || (!ngay && Date.now() - lucVe < 250)) return;
      lucVe = Date.now();
      const phut = xong > 5 ? ((Date.now() - t0) / xong * (ds.length - xong)) / 60_000 : 0;
      nd.innerHTML = `<h1>${chiAnh ? 'Đang lấy ảnh cho' : 'Đang chuyển'} ${thoat(d.ten)}</h1><progress max="${ds.length}" value="${xong}"></progress><p role="status">${so(xong)}/${so(ds.length)} file${phut ? `, còn khoảng ${phut < 1 ? 'chưa tới 1 phút' : phut < 90 ? `${Math.ceil(phut)} phút` : `${soVn(phut / 60, 1)} giờ`}` : ''}. ${matMang ? '<b>Mất mạng, App đang tự thử lại.</b>' : thoat(dangLam)}</p><p class="mo">${chiAnh ? 'Đã xong' : 'Vào kho'}: ${so(vao)}. ${soAnh ? `Ảnh đã lấy: ${so(soAnh)}. ` : ''}Không đổi được: ${so(hong)}. Cứ để cửa sổ này mở. Lỡ tắt máy thì mở lại, quét lại là làm tiếp.</p><button class="nut" id="dung"${dung ? ' disabled' : ''}>${dung ? 'Đang dừng…' : 'Dừng'}</button>`;
      bam('dung', () => { dung = true; ve(true); });
    };
    ve(true);
    const thoiSang = await giuSang();
    /** Mạng chập chờn thì chờ rồi làm lại, tới khi được hoặc bấm Dừng. */
    const ben = async <T>(f: () => Promise<T>): Promise<T> => { for (let i = 0; ; i++) try { const r = await f(); matMang = false; return r; } catch (e) { if (!(MANG.test((e as { code?: string }).code ?? '') || /Kiểm tra mạng/.test((e as Error).message)) || dung || !con()) throw e; matMang = true; ve(true); await cho(Math.min(30_000, 1500 * 2 ** i)); } };
    try {
      const { docHetTep } = await import('./doi-tep');
      await ben(() => mk.lamMoi());
      const nho = new Map<string, string | null>(), trong = new Map((mk.tep ?? []).map((t) => [t.id, t])), tenCo = new Set((mk.tep ?? []).filter((t) => !t.xoa).map((t) => `${t.tm}/${soTenTep(t.ten)}`));
      ve(true);
      if (!chiAnh) for (const m of ds) { if (dung) break; await ben(() => timMuc(m.n.duong, nho, noiVao)); }
      const mot = async (m: Muc) => {
        if (dung || !con()) return;
        const { n } = m;
        dangLam = duongTep(n); ve();
        let f: File;
        try { f = await n.h.getFile(); await f.slice(0, 1).arrayBuffer(); } catch (e) {
          // File vừa bị xóa thì bỏ qua, còn mất cả ổ NAS thì dừng, không để mọi file thành lỗi.
          try { for await (const _ of quet!.goc.values()) break; } catch { throw new Error('Không đọc được ổ NAS nữa. Kiểm tra kết nối NAS rồi quét lại.'); }
          hong++; xong++; d.loi.push(`${duongTep(n)}: ${(e as Error).message}`); return;
        }
        const nas = { co: f.size, sua: f.lastModified }, tm = chiAnh ? '' : (await timMuc(n.duong, nho))!, goc = boDuoi(n.ten);
        try {
          const { ban: trang, nho: nhac } = await ben(() => docHetTep(f)), giuLai: string[] = [];
          if (trang.length > 1) nhac.add(`${trang.length} trang, mỗi trang một file`);
          const xem = mk.boChu([...nhac].join('; '));
          // Trang đầu ghi sau cùng: có trang đầu nghĩa là file này đã vào trọn vẹn.
          for (const b of [...trang].reverse()) {
            const hai = m.viec === 'caHai', id = hai ? (b.duoi ? await maSo('tep', ...n.duong, boDuoi(n.ten) + b.duoi, await maHai(n)) : await maHai(n)) : b.duoi ? await maSo('tep', ...n.duong, goc + b.duoi) : n.id;
            const t = trong.get(id), cu = docDau(t?.goc ?? ''), dauAnh = `${nas.co}:${Math.round(nas.sua / 4000)}`;
            if (chiAnh) {
              if (!t || t.xoa || !cu || !cungFile(cu, nas) || !mk.thieuAnh(t.xem)) continue;
              if (b.anh?.length) {
                if (cu.ban !== t.ban) continue; // đã sửa trong App
                const svg = await ben(() => kho.moTk(t, t.ban, toi!, 'Đặt ảnh trong file .cdr'));
                await ben(() => dayAnhCdr(id, t.ten, theoBanKho(b, svg), dauAnh, toi!));
                soAnh += b.anh.length;
              }
              await ben(() => kho.datXemTk(id, xem, toi!));
              continue;
            }
            let ten = (goc + b.duoi).slice(0, 190);
            if (t && !(cu && !t.xoa && !cungFile(cu, nas) && cu.ban === t.ban)) { if (cu && !cungFile(cu, nas)) giuLai.push(t.ten); continue; }
            if (hai) { const g = ten; for (let i = 2; tenCo.has(`${tm}/${soTenTep(ten)}`); i++) ten = `${g} (${i})`; tenCo.add(`${tm}/${soTenTep(ten)}`); }
            const coAnh = b.anh?.length ?? 0, nd1 = await mk.noiDung(b.hinh, b.giong ?? { d: [], n: [] });
            await ben<unknown>(() => (t ? kho.luuTk(id, t.ban, nd1, toi!, { ...nas, xem: mk.choLay(xem, coAnh) }) : kho.themTk({ id, ten, tm, xem: mk.choLay(xem, coAnh), nguon: n.ten.slice(-200), nas, ghi: kho.NK_NAS + duongTep(n) }, nd1, toi!)));
            if (coAnh || t) await ben(() => dayAnhCdr(id, ten, b.anh ?? [], dauAnh, toi!));
            if (coAnh) { await ben(() => kho.datXemTk(id, xem, toi!)); soAnh += coAnh; }
          }
          if (giuLai.length) thu = `Giữ nguyên ${giuLai.join(', ')} vì trong App đã sửa hoặc đã bỏ.`;
          if (!chiAnh) delete loiNho[n.id];
          vao++;
        } catch (e) {
          const c = (e as { code?: string }).code;
          if (c) throw e; // lỗi máy chủ: dừng cả đợt, không tính là file hỏng
          if (e instanceof kho.LechBan) thu = `"${goc}" vừa có người sửa trong App nên giữ nguyên.`;
          else if (chiAnh) { hong++; d.loi.push(`${duongTep(n)}: ${(e as Error).message}`); }
          else { hong++; loiNho[n.id] = { ...nas, chu: (e as Error).message }; }
        }
        xong++; ve();
        if (hong && xong % 50 === 0) await khoGhi('chuyen:loi', loiNho).catch(() => {});
      };
      let loi: unknown;
      await chia(ds, SONG_SONG, async (m) => { try { await mot(m); } catch (e) { loi ??= e; dung = true; } });
      if (loi) throw loi;
    } catch (e) { thu = `Đã dừng sau ${so(xong)}/${so(ds.length)} file. ${baoLoi(e)}`; }
    await khoGhi('chuyen:loi', loiNho).catch(() => {});
    // Đối soát theo danh sách trên máy chủ, không theo số đếm trong lúc chạy.
    try { await mk.lamMoi(); } catch (e) { thu ||= `Chưa đối soát được: ${baoLoi(e)}`; }
    thoiSang();
    removeEventListener('beforeunload', giu);
    ban = false;
    if (!con()) return bao(`Chuyển kho: đã làm ${so(xong)}/${so(ds.length)} file.`);
    bao(xong < ds.length ? `Đã dừng sau ${so(xong)}/${so(ds.length)} file. Bấm Chuyển để làm tiếp.` : `Đã xong ${so(ds.length)} file.`);
    void veDong(d);
  }

  /** Lấy ngẫu nhiên vài file, đọc lại từ NAS và từ kho rồi so từng nét. */
  async function kiemMau(d: Dong, ds: Muc[]) {
    if (ban) return;
    const co = ds.filter((m) => { const g = docDau(m.voi?.goc ?? ''); return g && g.ban === m.voi!.ban; }).map((m) => ({ m, r: Math.random() })).sort((a, b) => a.r - b.r).slice(0, 20), sai: string[] = [], o = $('#kqk');
    if (!co.length) return bao('Chưa có file nào để kiểm: các file đã vào kho đều đã được sửa trong App.');
    ban = true;
    let n = 0, loi = '';
    try {
      const { docHetTep } = await import('./doi-tep');
      for (const { m } of co) {
        if (!con() || dang !== d) return;
        o.innerHTML = `<progress max="${co.length}" value="${n}"></progress><p role="status">Đang kiểm ${n + 1}/${co.length}: ${thoat(duongTep(m.n))}</p>`;
        const id = m.voi!.id, b = (await docHetTep(await m.n.h.getFile())).ban[0], svg = await kho.moTk({ id: m.voi!.id, ten: m.voi!.ten }, m.voi!.ban, toi!, 'Kiểm sau khi chuyển');
        if (boMa(svg) !== boMa(ghiSvg(b.hinh, b.giong ?? { d: [], n: [] }))) sai.push(duongTep(m.n));
        else if (b.anh?.length) {
          const co = (await taiDsAnh({ c: 'dsTk', id }))?.anh ?? [], khop = theoBanKho(b, svg).every(({ dat: a }) => co.some((c) => Math.hypot(c.x - a.x, c.y - a.y, c.w - a.w, c.h - a.h) < 0.01));
          if (!khop) sai.push(`${duongTep(m.n)} (ảnh)`);
        }
        n++;
      }
    } catch (e) { loi = baoLoi(e); } finally { ban = false; }
    if (con() && dang === d) o.innerHTML = loi ? `<p class="canh" role="alert">Kiểm được ${n}/${co.length} file thì dừng. ${thoat(loi)}</p>` : sai.length ? `<div class="canh" role="alert"><p>${sai.length}/${n} file khác với bản trên NAS:</p><ul>${sai.map((x) => `<li>${thoat(x)}</li>`).join('')}</ul></div>` : `<p class="tom" role="status">Đã kiểm ${n} file, từng nét và từng ảnh giống hệt bản đọc từ NAS.</p>`;
  }
}
