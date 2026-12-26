// NAS báo kết quả sao lưu mỗi đêm. Chỉ nhận số lượng và lời báo, không nhận gì khác.
import { createHash, timingSafeEqual } from 'node:crypto';
import { FieldValue, Firestore } from '@google-cloud/firestore';

let db;
const bam = (s) => createHash('sha256').update(s).digest();
const so = (v, max = 1e12) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max ? v : 0);
const chu = (v, dai) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, dai) : '');

export default async function xuLy(req, res) {
  const tra = (tt, o) => { res.statusCode = tt; res.setHeader('content-type', 'application/json; charset=utf-8'); res.setHeader('cache-control', 'no-store'); res.end(JSON.stringify(o)); };
  try {
    const ma = process.env.SAO_LUU_MA ?? '';
    if (req.method !== 'POST' || !/^application\/json/i.test(req.headers['content-type'] ?? '')) return tra(405, { ghi: 'Yêu cầu không đúng.' });
    if (ma.length < 32) return tra(503, { ghi: 'Máy chủ chưa có SAO_LUU_MA.' });
    const the = /^Bearer (\S{1,200})$/.exec(String(req.headers.authorization ?? ''))?.[1] ?? '';
    if (!timingSafeEqual(bam(the), bam(ma))) return tra(401, { ghi: 'Sai mã.' });
    const b = req.body;
    if (!b || typeof b !== 'object' || typeof b.ok !== 'boolean') return tra(400, { ghi: 'Báo cáo không đúng.' });
    if (!db) { const k = JSON.parse(process.env.FIREBASE_KHOA ?? ''); db = new Firestore({ projectId: k.project_id, credentials: { client_email: k.client_email, private_key: k.private_key } }); }
    const luc = FieldValue.serverTimestamp();
    // Lỗi thì giữ nguyên số liệu của lần tốt gần nhất.
    await db.doc('dsSaoLuu/tinhHinh').set({ ...(b.ok ? { tot: luc, so: so(b.so), them: so(b.them), xoa: so(b.xoa), mb: so(b.mb), phut: so(b.phut), bo: chu(b.bo, 20) } : {}), loi: b.ok ? '' : chu(b.loi, 300) || 'Không rõ lỗi.', nhac: chu(b.nhac, 300), luc }, { merge: true });
    return tra(200, { ok: true });
  } catch (e) {
    console.error('sao-luu-bao:', e?.code ?? '', String(e?.message ?? e).slice(0, 200));
    return tra(500, { ghi: 'Chưa ghi được báo cáo.' });
  }
}
