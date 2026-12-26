// Việc nhỏ dùng chung cho bản sao lưu, chạy giống nhau trên Node và trình duyệt.
type B = Uint8Array<ArrayBuffer>;
export const noi = (...ds: Uint8Array[]): B => { const r = new Uint8Array(ds.reduce((a, x) => a + x.length, 0)); let o = 0; for (const x of ds) { r.set(x, o); o += x.length; } return r; };
export const thanh64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
export const tu64 = (s: string): B => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const bamHex = async (b: Uint8Array) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b as B))].map((x) => x.toString(16).padStart(2, '0')).join('');
const quaDong = async (b: Uint8Array, s: GenericTransformStream): Promise<B> => new Uint8Array(await new Response(new Blob([b as B]).stream().pipeThrough(s as ReadableWritablePair<B, B>)).arrayBuffer());
export const nen = (b: Uint8Array) => quaDong(b, new CompressionStream('gzip'));
export const moNen = (b: Uint8Array) => quaDong(b, new DecompressionStream('gzip'));
