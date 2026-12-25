// Ảnh thành nét khắc: cắt ảnh, bỏ chỗ thừa, tách thành nét rồi đưa vào bản vẽ.
import { dauMan } from './dau';
import { khungCua, khungDuong, mtXoay, nhanDuong, chuoiD, type Diem, type Khung } from '../../loi/hinh-hoc';
import { toCo, type AnhTho, type KetQuaNet, type TuyChonNet } from '../../loi/tach-net';
import { bv, them } from './ban-ve';
import { $, bao, docSo, soVn } from './chung';
import type { AnhNen } from './kho-anh';

/** Ảnh lớn hơn thì thu lại cho nhẹ; đủ nét cho khổ khắc của xưởng. */
const CANH = 2400, HOAN_TAC = 20;
type Viec = 'cat' | 'mau' | 'bo' | 'giu';
interface Phien {
  ten: string; w: number; h: number; data: Uint8ClampedArray<ArrayBuffer>;
  /** Độ giữ lại từng điểm ảnh, 0 là đã bỏ. */
  lop: Uint8Array; cu: Uint8Array[]; cat: Khung;
  mau: [number, number, number] | null; so: { dam: number; min: number; day: number; bo: number; rong: number }; co: number; mm: number;
  /** Ảnh đang nằm trên bản vẽ: nét đặt đúng chỗ và cỡ của nó, tới khi người dùng tự nhập cỡ khác. */
  cho?: Pick<AnhNen, 'x' | 'y' | 'w' | 'h' | 'quay'>;
}
const SO0 = { dam: 50, min: 30, day: 0, bo: 10, rong: 40 };
/** Giữ ảnh đang làm để quay lại bản vẽ rồi vào tiếp không mất. */
let phien: Phien | null = null;

export async function docAnh(t: Blob, ten: string): Promise<Phien> {
  const b = await createImageBitmap(t).catch(() => { throw new Error('Không đọc được ảnh này. Dùng ảnh JPG, PNG hoặc WebP; ảnh HEIC của iPhone thì đổi sang JPG trước.'); });
  const k = Math.min(1, CANH / Math.max(b.width, b.height)), w = Math.max(1, Math.round(b.width * k)), h = Math.max(1, Math.round(b.height * k)), c = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!;
  c.imageSmoothingQuality = 'high';
  c.drawImage(b, 0, 0, w, h);
  b.close();
  const data = c.getImageData(0, 0, w, h).data, lop = new Uint8Array(w * h);
  for (let i = 0; i < lop.length; i++) { lop[i] = data[i * 4 + 3]; data[i * 4 + 3] = 255; }
  return { ten, w, h, data, lop, cu: [], cat: { x: 0, y: 0, w, h }, mau: null, so: { ...SO0 }, co: 4, mm: 60 };
}
export const laAnh = (f: File) => /^image\/(?!svg)/.test(f.type) || /\.(jpe?g|png|webp|bmp|gif)$/i.test(f.name);
export const tepAnh = (ds: Iterable<File>) => [...ds].find(laAnh);

export async function manAnhNet(veLai: () => void, vao?: { anh: Blob; ten: string; cho?: AnhNen }) {
  if (vao) {
    try { const m = await docAnh(vao.anh, vao.ten); phien = { ...m, cho: vao.cho }; } catch (e) { bao((e as Error).message); }
  }
  const go = new AbortController(), nghe = { signal: go.signal };
  let net: Worker | null = null;
  const roi = () => { go.abort(); net?.terminate(); };
  $('#app').innerHTML = `${dauMan('Ảnh thành nét khắc', '<button id="khac">Chọn ảnh khác</button>', 'Quay lại', '<span class="nho" id="tena"></span>')}<div class="than" id="than"></div><input type="file" id="tepa" accept="image/*" hidden>`;
  $('#ve').onclick = () => { roi(); veLai(); };
  const chon = $<HTMLInputElement>('#tepa');
  $('#khac').onclick = () => chon.click();
  const nhan = async (f?: File) => {
    if (!f) return bao('Chỉ nhận ảnh JPG, PNG hoặc WebP.');
    try { phien = await docAnh(f, f.name || 'Ảnh đã dán'); if (!go.signal.aborted) dung(); } catch (e) { bao((e as Error).message); }
  };
  let dung = () => {};
  chon.onchange = () => { if (chon.files?.[0]) void nhan(tepAnh(chon.files)); chon.value = ''; };
  const app = $('#app');
  app.addEventListener('drop', (e) => { if (!e.dataTransfer?.types.includes('Files')) return; e.preventDefault(); void nhan(tepAnh(e.dataTransfer.files)); }, nghe);
  addEventListener('paste', (e) => { const f = e.clipboardData?.files; if (f?.length && !$<HTMLDialogElement>('#hoi').open) { e.preventDefault(); void nhan(tepAnh(f)); } }, nghe);

  dung = () => {
    net?.terminate(); net = null;
    $('#khac').hidden = !phien;
    $('#tena').textContent = phien?.ten ?? '';
    if (!phien) {
      $('#than').innerHTML = `<main class="mo-file"><div class="tha"><h1>Đưa ảnh vào đây</h1><p>Kéo thả ảnh, dán bằng Ctrl+V, hoặc bấm nút bên dưới.</p><button class="nut chinh" id="chona">Chọn ảnh trong máy</button><p class="mo">Hợp với logo, hình mảng và bản vẽ phác nét đen. Ảnh chụp thì cần có bản vẽ phác trước.</p></div></main>`;
      $('#chona').onclick = () => chon.click();
      return;
    }
    const f = phien;
    const thanh = (id: keyof typeof SO0, ten: string, tu: number, den: number) => `<label class="keo"><span>${ten}<output id="o-${id}"></output></span><input type="range" id="s-${id}" min="${tu}" max="${den}" value="${f.so[id]}"></label>`;
    $('#than').innerHTML = `<main class="anh-net"><section><h2>Ảnh <span class="mo nho" id="nhacv"></span></h2><div class="khung-anh" id="ka"><canvas id="cv"></canvas><i id="kc" hidden></i><i id="cocon" hidden></i></div></section><section><h2>Nét khắc <span class="mo nho" id="ttn"></span></h2><div class="khung-anh" id="kn"><svg id="sv" role="img" aria-label="Nét khắc" preserveAspectRatio="none"></svg></div></section></main>
<aside class="cot"><section><h2>1. Chọn phần ảnh</h2><div class="nhom2"><button class="nut" data-viec="cat">Kéo khung cắt</button><button class="nut" id="hetanh">Lấy cả ảnh</button></div><div class="nhom2"><button class="nut" data-viec="bo">Bỏ chỗ này</button><button class="nut" data-viec="giu">Giữ chỗ này</button></div><label class="keo"><span>Cỡ cọ</span><input type="range" id="coco" min="1" max="20" step="0.5" value="${f.co}"></label><button class="nut" id="hta">Hoàn tác cọ</button></section>
<section><h2>2. Chỉnh nét</h2><div class="nhom2"><button class="nut" id="ntoi">Lấy nét tối</button><button class="nut" data-viec="mau"><i class="o-mau" id="omau" hidden></i><span id="tmau">Lấy theo màu</span></button></div><div id="hrong">${thanh('rong', 'Lấy cả màu gần giống', 0, 100)}</div>${thanh('dam', 'Độ đậm', 0, 100)}${thanh('min', 'Độ mịn', 0, 100)}${thanh('day', 'Độ dày nét', -50, 50)}${thanh('bo', 'Bỏ chấm vụn', 0, 100)}<button class="nut" id="lai0">Chỉnh về ban đầu</button></section>
<section class="day-cot"><h2>3. Cỡ khắc</h2><div class="o3"><label class="o">Rộng (mm)<input type="text" inputmode="decimal" id="mmr"></label><label class="o">Cao (mm)<input type="text" inputmode="decimal" id="mmc"></label><button class="nut chinh" id="dua" disabled>Đưa vào bản vẽ</button></div></section></aside>`;

    const cv = $<HTMLCanvasElement>('#cv'), c = cv.getContext('2d')!, sv = $<SVGSVGElement>('#sv'), ka = $('#ka'), kn = $('#kn');
    cv.width = f.w; cv.height = f.h;
    let viec: Viec | null = null, nhin = { k: 1, x: 0, y: 0 }, kq: KetQuaNet | null = null, bien: Khung | null = null;
    const dai = Math.max(f.w, f.h), banKinh = () => (f.co / 100) * dai / 2;

    /** Chỗ đã bỏ vẫn hiện mờ để còn tô "Giữ chỗ này". */
    const veAnh = (v: Khung = { x: 0, y: 0, w: f.w, h: f.h }) => {
      if (!v.w || !v.h) return;
      const m = c.createImageData(v.w, v.h), d = m.data;
      for (let y = 0, o = 0; y < v.h; y++) for (let x = 0; x < v.w; x++, o += 4) { const i = (y + v.y) * f.w + x + v.x, a = 0.15 + (0.85 * f.lop[i]) / 255; for (let q = 0; q < 3; q++) d[o + q] = 255 - (255 - f.data[i * 4 + q]) * a; d[o + 3] = 255; }
      c.putImageData(m, v.x, v.y);
    };
    const dat = () => {
      const { k, x, y } = nhin, q = f.cat;
      Object.assign(cv.style, { left: `${x}px`, top: `${y}px`, width: `${f.w * k}px`, height: `${f.h * k}px`, clipPath: viec === 'cat' ? 'none' : `inset(${(q.y / f.h) * 100}% ${(1 - (q.x + q.w) / f.w) * 100}% ${(1 - (q.y + q.h) / f.h) * 100}% ${(q.x / f.w) * 100}%)` });
      Object.assign(sv.style, { left: `${x + q.x * k}px`, top: `${y + q.y * k}px`, width: `${q.w * k}px`, height: `${q.h * k}px` });
      const kc = $('#kc');
      kc.hidden = viec !== 'cat';
      Object.assign(kc.style, { left: `${x + q.x * k}px`, top: `${y + q.y * k}px`, width: `${q.w * k}px`, height: `${q.h * k}px` });
    };
    const vua = () => { const q = viec === 'cat' ? { x: 0, y: 0, w: f.w, h: f.h } : f.cat, W = ka.clientWidth, H = ka.clientHeight, k = Math.min((W - 24) / q.w, (H - 24) / q.h); nhin = { k, x: (W - q.w * k) / 2 - q.x * k, y: (H - q.h * k) / 2 - q.y * k }; dat(); };
    const phan = (): AnhTho & { data: Uint8ClampedArray<ArrayBuffer> } => {
      const { x, y, w, h } = f.cat, data = new Uint8ClampedArray(w * h * 4);
      for (let j = 0; j < h; j++) { const o = (y + j) * f.w + x; data.set(f.data.subarray(o * 4, (o + w) * 4), j * w * 4); for (let i = 0; i < w; i++) data[(j * w + i) * 4 + 3] = f.lop[o + i]; }
      return { w, h, data };
    };

    // ---- Tách nét: luôn làm bản mới nhất, bỏ qua các bản ở giữa khi đang kéo thanh.
    let ban = false, cho = false, hen = 0;
    const tinh = () => { clearTimeout(hen); hen = window.setTimeout(chay, 60); };
    const chay = () => {
      if (go.signal.aborted || phien !== f) return;
      if (ban) { cho = true; return; }
      ban = true;
      $('#ttn').textContent = 'Đang tách nét…';
      if (!net) {
        net = new Worker(new URL('./net-worker.ts', import.meta.url), { type: 'module' });
        net.onerror = () => nhanNet({ loi: 'worker' });
        net.onmessage = (e: MessageEvent<{ kq?: KetQuaNet; loi?: string }>) => nhanNet(e.data);
      }
      const canh = Math.max(f.cat.w, f.cat.h), s = f.so, chonNet: TuyChonNet = { lay: f.mau ? { kieu: 'mau', mau: f.mau, rong: s.rong / 100 } : { kieu: 'toi' }, dam: s.dam / 100, min: s.min / 100, day: (s.day / 50) * canh * 0.004, bo: ((s.bo / 100) * canh * 0.03) ** 2 };
      const anh = phan();
      net.postMessage({ anh, chon: chonNet }, [anh.data.buffer]);
    };
    const nhanNet = (d: { kq?: KetQuaNet; loi?: string }) => {
      if (go.signal.aborted || phien !== f) return;
      ban = false;
      if (cho) { cho = false; return chay(); }
      kq = d.kq ?? null;
      bien = kq && khungDuong(kq.duong);
      if (f.cho && bien) f.mm = (f.cho.w / f.w) * bien.w;
      $('#ttn').textContent = d.loi ? 'Chưa tách được. Tải lại trang rồi thử lại.' : kq!.duong.length ? `${kq!.duong.length} đường, ${kq!.soDiem} điểm` : 'Chưa thấy nét nào. Tăng độ đậm hoặc chọn màu khác.';
      sv.setAttribute('viewBox', `0 0 ${f.cat.w} ${f.cat.h}`);
      sv.innerHTML = kq ? `<path fill="#1b1e21" fill-rule="evenodd" d="${chuoiD(kq.duong)}"/>` : '';
      $<HTMLButtonElement>('#dua').disabled = !bien;
      datMm();
      dat();
    };
    const oR = $<HTMLInputElement>('#mmr'), oC = $<HTMLInputElement>('#mmc');
    const datMm = () => { oR.value = soVn(f.mm); oC.value = bien ? soVn((f.mm * bien.h) / bien.w) : ''; };
    const doiMm = (o: HTMLInputElement, ra: (v: number) => number) => { o.onchange = () => { const v = docSo(o.value), r = ra(v); if (bien && v >= 1 && r >= 1 && r <= 1500 && (r * bien.h) / bien.w <= 1500) { if (Math.abs(r - f.mm) > 0.006) f.cho = undefined; f.mm = r; } else bao('Kích thước từ 1 đến 1500 mm.'); datMm(); }; };
    doiMm(oR, (v) => v);
    doiMm(oC, (v) => (bien ? (v * bien.w) / bien.h : 0));

    // ---- Nút
    const capNhat = () => {
      document.querySelectorAll<HTMLElement>('[data-viec]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.viec === 'mau' ? viec === 'mau' || !!f.mau : b.dataset.viec === viec)));
      $('#ntoi').setAttribute('aria-pressed', String(!f.mau && viec !== 'mau'));
      const o = $('#omau');
      o.hidden = !f.mau;
      if (f.mau) o.style.background = `rgb(${f.mau.join()})`;
      $('#hrong').hidden = !f.mau;
      for (const id of Object.keys(SO0) as (keyof typeof SO0)[]) { $<HTMLInputElement>(`#s-${id}`).value = String(f.so[id]); $(`#o-${id}`).textContent = String(f.so[id]); }
      $<HTMLButtonElement>('#hta').disabled = !f.cu.length;
      $<HTMLButtonElement>('#hetanh').disabled = f.cat.w === f.w && f.cat.h === f.h;
      $('#nhacv').textContent = viec === 'cat' ? 'Kéo một khung quanh phần cần lấy' : viec === 'mau' ? 'Bấm vào màu cần khắc trên ảnh' : viec === 'bo' ? 'Tô lên chỗ cần bỏ' : viec === 'giu' ? 'Tô lên chỗ cần giữ lại' : 'Lăn chuột: phóng to. Kéo: di chuyển';
      ka.dataset.viec = viec ?? '';
      if (viec !== 'bo' && viec !== 'giu') $('#cocon').hidden = true;
      dat();
    };
    document.querySelectorAll<HTMLElement>('[data-viec]').forEach((b) => { b.onclick = () => { const truoc = viec; viec = viec === b.dataset.viec ? null : (b.dataset.viec as Viec); if (truoc === 'cat' || viec === 'cat') vua(); capNhat(); }; });
    $('#ntoi').onclick = () => { f.mau = null; if (viec === 'mau') viec = null; capNhat(); tinh(); };
    $('#hetanh').onclick = () => { f.cat = { x: 0, y: 0, w: f.w, h: f.h }; viec = null; vua(); capNhat(); tinh(); };
    $('#lai0').onclick = () => { f.so = { ...SO0 }; capNhat(); tinh(); };
    for (const id of Object.keys(SO0) as (keyof typeof SO0)[]) $<HTMLInputElement>(`#s-${id}`).oninput = (e) => { f.so[id] = +(e.target as HTMLInputElement).value; $(`#o-${id}`).textContent = String(f.so[id]); tinh(); };
    $<HTMLInputElement>('#coco').oninput = (e) => { f.co = +(e.target as HTMLInputElement).value; };
    const nho = () => { f.cu.push(f.lop.slice()); if (f.cu.length > HOAN_TAC) f.cu.shift(); };
    const lui = () => { const l = f.cu.pop(); if (!l) return; f.lop = l; veAnh(); capNhat(); tinh(); };
    $('#hta').onclick = lui;
    addEventListener('keydown', (e) => {
      if (phien !== f || !cv.isConnected || $<HTMLDialogElement>('#hoi').open || (e.target as Element).matches?.('input[type=text]')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); lui(); } else if (e.key === 'Escape' && viec) { const c0 = viec === 'cat'; viec = null; if (c0) vua(); capNhat(); }
    }, nghe);
    $('#dua').onclick = () => {
      if (!kq || !bien || ban) return bao('Đang tách nét, chờ một chút.');
      const c = f.cho, k = c ? c.w / f.w : f.mm / bien.w, co = khungCua(bv.hinh.filter((h) => !h.an)), x = co ? co.x + co.w + 10 : 10, y = co ? co.y : 10, d = c ? nhanDuong(nhanDuong(kq.duong, [k, 0, 0, k, c.x + f.cat.x * k, c.y + f.cat.y * k]), mtXoay(c.quay, { x: c.x + c.w / 2, y: c.y + c.h / 2 })) : nhanDuong(kq.duong, [k, 0, 0, k, x - bien.x * k, y - bien.y * k]);
      roi();
      veLai();
      them('Nét từ ảnh', { loai: 'duong', duong: d }, 'xanh', 'xanh');
      bao(c ? 'Đã đặt nét khắc đúng chỗ của ảnh. Vướng mắt thì ẩn ảnh trong danh sách Đối tượng.' : `Đã đưa vào bản vẽ, rộng ${soVn(f.mm)} mm.`);
    };

    // ---- Chuột
    const diem = (e: PointerEvent | WheelEvent, k: HTMLElement): Diem => { const r = k.getBoundingClientRect(); return { x: (e.clientX - r.left - nhin.x) / nhin.k, y: (e.clientY - r.top - nhin.y) / nhin.k }; };
    for (const k of [ka, kn]) {
      k.addEventListener('wheel', (e) => { e.preventDefault(); const p = diem(e, k), r = k.getBoundingClientRect(), z = Math.min(40, Math.max(0.05, nhin.k * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015)))); nhin = { k: z, x: e.clientX - r.left - p.x * z, y: e.clientY - r.top - p.y * z }; dat(); co2(e); }, { passive: false });
      k.addEventListener('dblclick', () => { if (!viec) vua(); });
    }
    const cc = $('#cocon'), co2 = (e: MouseEvent) => { const t = viec === 'bo' || viec === 'giu', r = ka.getBoundingClientRect(), R = banKinh() * nhin.k; cc.hidden = !t; if (t) Object.assign(cc.style, { left: `${e.clientX - r.left - R}px`, top: `${e.clientY - r.top - R}px`, width: `${2 * R}px`, height: `${2 * R}px` }); };
    ka.addEventListener('pointermove', co2);
    ka.addEventListener('pointerleave', () => { cc.hidden = true; });
    const bam = (k: HTMLElement) => (e: PointerEvent) => {
      if (e.button > 1) return;
      e.preventDefault();
      const dau = diem(e, k), v = k === ka && e.button === 0 ? viec : null, n0 = { ...nhin }, cat0 = f.cat;
      const trong = (p: Diem) => ({ x: Math.min(f.w, Math.max(0, p.x)), y: Math.min(f.h, Math.max(0, p.y)) });
      let truoc = dau;
      if (v === 'mau') {
        const p = trong(dau), i = (Math.min(f.h - 1, p.y | 0) * f.w + Math.min(f.w - 1, p.x | 0)) * 4;
        f.mau = [f.data[i], f.data[i + 1], f.data[i + 2]]; viec = null;
        capNhat(); tinh();
        return;
      }
      k.setPointerCapture(e.pointerId);
      const co = (p: Diem) => { veAnh(toCo(f.lop, f.w, f.h, truoc, p, banKinh(), v === 'giu')); truoc = p; };
      if (v === 'bo' || v === 'giu') { nho(); co(dau); }
      const dong = (q: PointerEvent) => {
        const p = diem(q, k);
        if (v === 'bo' || v === 'giu') for (const m of q.getCoalescedEvents?.() ?? [q]) co(diem(m, k));
        else if (v === 'cat') { const a = trong(dau), b = trong(p); f.cat = { x: Math.round(Math.min(a.x, b.x)), y: Math.round(Math.min(a.y, b.y)), w: Math.max(1, Math.round(Math.abs(a.x - b.x))), h: Math.max(1, Math.round(Math.abs(a.y - b.y))) }; dat(); }
        else { nhin = { ...n0, x: n0.x + q.clientX - e.clientX, y: n0.y + q.clientY - e.clientY }; dat(); }
      };
      const xong = () => {
        k.removeEventListener('pointermove', dong); k.removeEventListener('pointerup', xong); k.removeEventListener('pointercancel', xong);
        if (v === 'cat') { if (f.cat.w < 16 || f.cat.h < 16) f.cat = cat0; else { f.cat.w = Math.min(f.cat.w, f.w - f.cat.x); f.cat.h = Math.min(f.cat.h, f.h - f.cat.y); viec = null; } vua(); }
        if (v) { capNhat(); tinh(); }
      };
      k.addEventListener('pointermove', dong); k.addEventListener('pointerup', xong); k.addEventListener('pointercancel', xong);
    };
    ka.onpointerdown = bam(ka);
    kn.onpointerdown = bam(kn);
    addEventListener('resize', () => { if (cv.isConnected) vua(); }, nghe);
    veAnh();
    vua();
    capNhat();
    chay();
  };
  dung();
}
