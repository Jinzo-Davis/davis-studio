// Khóa bản sao lưu. NAS chỉ có khóa công khai để khóa lại; mở ra cần mã khôi phục anh giữ trên giấy.
// Chạy giống nhau trên Node và trình duyệt: X25519 dùng một lần, HKDF-SHA256, AES-256-GCM.

type B = Uint8Array<ArrayBuffer>;
const S = () => crypto.subtle, utf8 = (s: string) => new TextEncoder().encode(s) as B;
const CHU = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // bỏ I, L, O, U cho khỏi đọc nhầm
const loi = (s: string) => Object.assign(new Error(s), { name: 'DS' });
export const noi = (...ds: Uint8Array[]): B => { const r = new Uint8Array(ds.reduce((a, x) => a + x.length, 0)); let o = 0; for (const x of ds) { r.set(x, o); o += x.length; } return r; };
export const thanh64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
export const tu64 = (s: string): B => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const bamHex = async (b: Uint8Array) => [...new Uint8Array(await S().digest('SHA-256', b as B))].map((x) => x.toString(16).padStart(2, '0')).join('');

/** 32 byte thành 52 chữ, thêm 4 chữ kiểm tra, chia nhóm 4. */
export async function maTuHat(hat: Uint8Array): Promise<string> {
  let n = 0n, s = '';
  for (const x of hat) n = (n << 8n) | BigInt(x);
  for (let i = 0; i < 52; i++) { s = CHU[Number(n & 31n)] + s; n >>= 5n; }
  return (s + (await kiemMa(hat))).match(/.{4}/g)!.join('-');
}
async function kiemMa(hat: Uint8Array) { const b = new Uint8Array(await S().digest('SHA-256', noi(utf8('ma khoi phuc'), hat))), n = (b[0] << 16) | (b[1] << 8) | b[2]; return [15, 10, 5, 0].map((d) => CHU[(n >> d) & 31]).join(''); }
export async function hatTuMa(ma: string): Promise<B> {
  const s = ma.toUpperCase().replace(/[\s-]+/g, '').replace(/[IL]/g, '1').replace(/O/g, '0');
  if (s.length !== 56) throw loi(`Mã khôi phục có 56 ký tự, anh mới nhập ${s.length}.`);
  let n = 0n;
  for (const c of s.slice(0, 52)) { const i = CHU.indexOf(c); if (i < 0) throw loi(`Mã khôi phục không có ký tự "${c}".`); n = (n << 5n) | BigInt(i); }
  const hat = new Uint8Array(32);
  if (n >> 256n) throw loi('Mã khôi phục gõ sai ở nhóm đầu tiên.');
  for (let i = 31; i >= 0; i--) { hat[i] = Number(n & 255n); n >>= 8n; }
  if ((await kiemMa(hat)) !== s.slice(52)) throw loi('Mã khôi phục gõ sai một chỗ nào đó. So lại từng nhóm với bản in.');
  return hat;
}

const DAU_P8 = Uint8Array.from([0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x6e, 0x04, 0x22, 0x04, 0x20]);
export interface KhoaMo { rieng: CryptoKey; chung: B }
export async function khoaTuHat(hat: Uint8Array): Promise<KhoaMo> {
  const rieng = await S().importKey('pkcs8', noi(DAU_P8, hat), 'X25519', true, ['deriveBits']), x = (await S().exportKey('jwk', rieng)).x!;
  return { rieng, chung: tu64(x.replace(/-/g, '+').replace(/_/g, '/')) };
}
export const taoMa = async () => { const hat = crypto.getRandomValues(new Uint8Array(32)); return { ma: await maTuHat(hat), chung: (await khoaTuHat(hat)).chung }; };

const CHUNG = (b: Uint8Array) => S().importKey('raw', b as B, 'X25519', true, []);
async function khoaAes(rieng: CryptoKey, kia: CryptoKey, tam: Uint8Array, chung: Uint8Array) {
  const z = await S().importKey('raw', await S().deriveBits({ name: 'X25519', public: kia }, rieng, 256), 'HKDF', false, ['deriveKey']);
  return S().deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: noi(tam, chung), info: utf8('DS File sao luu 1') }, z, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const DAU = utf8('DSSL1\n');
/** `ten` là chỗ của gói: đổi tên hay tráo gói thì mở không được. */
export async function khoaGoi(chung: Uint8Array, b: Uint8Array, ten: string): Promise<B> {
  const t = (await S().generateKey('X25519', true, ['deriveBits'])) as CryptoKeyPair, tam = new Uint8Array(await S().exportKey('raw', t.publicKey)), iv = crypto.getRandomValues(new Uint8Array(12));
  return noi(DAU, tam, iv, new Uint8Array(await S().encrypt({ name: 'AES-GCM', iv, additionalData: utf8(ten) }, await khoaAes(t.privateKey, await CHUNG(chung), tam, chung), b as B)));
}
export async function moGoi(k: KhoaMo, b: Uint8Array, ten: string): Promise<B> {
  if (b.length < 66 || !DAU.every((x, i) => b[i] === x)) throw loi(`Gói ${ten} không đúng định dạng hoặc bị hỏng.`);
  const tam = b.slice(6, 38), iv = b.slice(38, 50);
  try { return new Uint8Array(await S().decrypt({ name: 'AES-GCM', iv, additionalData: utf8(ten) }, await khoaAes(k.rieng, await CHUNG(tam), tam, k.chung), b.slice(50))); } catch { throw loi(`Không mở được gói ${ten}: mã khôi phục không phải của bản sao này, hoặc gói bị hỏng.`); }
}
const quaDong = async (b: Uint8Array, s: GenericTransformStream): Promise<B> => new Uint8Array(await new Response(new Blob([b as B]).stream().pipeThrough(s as ReadableWritablePair<B, B>)).arrayBuffer());
export const nen = (b: Uint8Array) => quaDong(b, new CompressionStream('gzip'));
export const moNen = (b: Uint8Array) => quaDong(b, new DecompressionStream('gzip'));
/** Dấu của một đường dẫn trong sổ trên NAS, không để lộ mã đơn. */
export const bamDuong = async (muoi: string, duong: string) => (await bamHex(utf8(`${muoi}\n${duong}`))).slice(0, 32);
