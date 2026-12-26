// Thu ảnh cho vừa một tài liệu trên máy chủ. Chạy được cả trong luồng riêng.
export const GOC_TOI_DA = 900_000;
/** Mã hóa lại nên không còn thông tin nơi chụp trong ảnh. */
export async function nenGoc(f: Blob): Promise<Uint8Array<ArrayBuffer>> {
  const b = await createImageBitmap(f);
  try {
    for (const [canh, q] of [[2600, 0.88], [2600, 0.75], [2000, 0.75], [1500, 0.7], [1000, 0.6]]) {
      const k = Math.min(1, canh / Math.max(b.width, b.height)), c = new OffscreenCanvas(Math.max(1, Math.round(b.width * k)), Math.max(1, Math.round(b.height * k))), g = c.getContext('2d')!;
      g.imageSmoothingQuality = 'high';
      g.drawImage(b, 0, 0, c.width, c.height);
      let r = await c.convertToBlob({ type: 'image/webp', quality: q });
      if (r.type !== 'image/webp') { g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); r = await c.convertToBlob({ type: 'image/jpeg', quality: q }); } // Safari
      if (r.size <= GOC_TOI_DA) return new Uint8Array(await r.arrayBuffer());
    }
  } finally { b.close(); }
  throw new Error('Ảnh quá nặng để lưu theo file.');
}
