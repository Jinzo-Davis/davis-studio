// Tạo mã khôi phục trên máy của chủ xưởng. Không gửi gì ra ngoài.
import { bamHex, hatTuMa, khoaTuHat, taoMa, thanh64 } from '../loi/khoa-sao-luu';
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
let ma = '', chung = '';
const maBao = [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, '0')).join('');
$('tao').onclick = async () => {
  if (ma && !confirm('Tạo mã khác? Mã đang hiện sẽ bỏ đi.')) return;
  try { const k = await taoMa(); ma = k.ma; chung = thanh64(k.chung); $('dau').textContent = (await bamHex(k.chung)).slice(0, 8).toUpperCase(); } catch { alert('Trình duyệt này quá cũ. Cập nhật Chrome rồi mở lại trang.'); return; }
  $('ma').textContent = ma; $('ngay').textContent = new Date().toLocaleDateString('vi-VN');
  for (const x of ['b2', 'b3']) $(x).hidden = false;
  $('b4').hidden = true;
};
$('in').onclick = () => print();
$('kiem').onclick = async () => {
  try {
    if (thanh64((await khoaTuHat(await hatTuMa($<HTMLInputElement>('nhap').value))).chung) !== chung) throw new Error('Đây là mã khác, không phải mã vừa tạo.');
    $('loi').textContent = ''; $('b1').hidden = $('b2').hidden = $('b3').hidden = true; $('b4').hidden = false; $<HTMLInputElement>('bao').value = maBao;
  } catch (e) { $('loi').textContent = (e as Error).message; }
};
$('tai').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ duAn: 'davis-studio', khoAnh: 'davis-studio.firebasestorage.app', khoaChung: chung, bao: 'https://davis-studio.vercel.app/api/sao-luu-bao', maBao }, null, 2)], { type: 'application/json' }));
  a.download = 'cau-hinh.json'; a.click();
};
$('chep').onclick = async () => { const o = $<HTMLInputElement>('bao'); o.select(); await navigator.clipboard.writeText(o.value).catch(() => document.execCommand('copy')); $('chep').textContent = 'Đã chép'; };
