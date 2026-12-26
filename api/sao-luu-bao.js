// NAS báo kết quả sao lưu mỗi đêm. Chỉ nhận số lượng và lời báo, không nhận gì khác.
import { createHash, timingSafeEqual } from 'node:crypto';
import { FieldValue, Firestore, Timestamp } from '@google-cloud/firestore';

let db;
const bam = (s) => createHash('sha256').update(s).digest();
const so = (v, max = 1e12) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max ? v : 0);
const chu = (v, dai) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, dai) : '');

const NGAY = 86_400_000, GIU = 7 * NGAY, GIO_TOI_DA = 9_000;
/** Dọn nội dung file cắt đã xong hoặc đã bị thay quá 7 ngày. Chỉ gọi khi NAS vừa sao lưu xong tới `moc`.
    Dòng lịch sử và ảnh nhỏ giữ lại. Không kịp thì đêm sau làm tiếp từ chỗ dừng. */
async function donKhoCat(moc, cu) {
  const nay = Date.now(), han = Timestamp.fromMillis(Math.min(moc, nay) - GIU), den = {}; let so = 0;
  for (const kho of ['hanoi', 'hcm', 'xuong']) {
    let sau = null, tu = cu?.[kho] instanceof Timestamp ? cu[kho] : Timestamp.fromMillis(0);
    lap: for (;;) {
      let q = db.collection(`dsKhoCat/${kho}/tep`).where('sua', '>=', tu).where('sua', '<', han).orderBy('sua').select('tt', 'sua', 'phan', 'don').limit(200);
      if (sau) q = q.startAfter(sau);
      const ds = (await q.get()).docs;
      for (const d of ds) {
        if (Date.now() - nay > GIO_TOI_DA) break lap;
        const phan = d.get('phan');
        if (['dacat', 'thay'].includes(d.get('tt')) && !d.get('don') && Number.isInteger(phan) && phan > 0 && phan <= 12) {
          const w = db.batch();
          // Ai vừa đổi file này thì cả lần ghi bị từ chối, file còn nguyên.
          w.update(d.ref, { don: FieldValue.serverTimestamp() }, { lastUpdateTime: d.updateTime });
          for (let i = 0; i < phan; i++) w.delete(d.ref.collection('phan').doc(String(i).padStart(2, '0')));
          try { await w.commit(); so++; } catch (e) { if (e?.code !== 9 && e?.code !== 5) throw e; }
        }
        den[kho] = d.get('sua');
      }
      if (ds.length < 200) break;
      sau = ds[ds.length - 1];
    }
  }
  return { so, den };
}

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
    const moc = Date.parse(chu(b.moc, 40));
    // Báo cáo đã ghi rồi: dọn hỏng thì chỉ ghi nhật ký máy chủ, đêm sau thử lại.
    if (b.ok && moc <= Date.now() + 300_000 && moc > Date.now() - 1.5 * NGAY) try {
      const t = db.doc('dsSaoLuu/tinhHinh'), { so: n, den } = await donKhoCat(moc, (await t.get()).get('donDen'));
      if (Object.keys(den).length) await t.set({ donDen: den, donSo: n, donLuc: FieldValue.serverTimestamp() }, { merge: true });
    } catch (e) { console.error('sao-luu-bao, dọn kho cắt:', e?.code ?? '', String(e?.message ?? e).slice(0, 200)); }
    return tra(200, { ok: true });
  } catch (e) {
    console.error('sao-luu-bao:', e?.code ?? '', String(e?.message ?? e).slice(0, 200));
    return tra(500, { ghi: 'Chưa ghi được báo cáo.' });
  }
}
