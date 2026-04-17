import { Router, Request, Response } from 'express';
import { query } from '../db';
import { requireAdmin } from '../middleware/auth';

const router = Router();

// GET /api/banners — public
router.get('/', async (_req, res) => {
  try {
    const rows = await query(`SELECT * FROM banners WHERE active=1 ORDER BY sort_order ASC`);
    res.json({ ok: true, data: rows });
  } catch (e: any) { res.status(500).json({ ok: false, message: e.message }); }
});

// ── Admin CRUD ──────────────────────────────────────────────────────────────
router.use(requireAdmin);

router.get('/admin', async (_req, res) => {
  try {
    const rows = await query(`SELECT * FROM banners ORDER BY sort_order ASC`);
    res.json({ ok: true, data: rows });
  } catch (e: any) { res.status(500).json({ ok: false, message: e.message }); }
});

router.post('/admin', async (req: Request, res: Response) => {
  const { title, subtitle, cta_text, cta_url, image_url, bg_color, sort_order } = req.body;
  if (!title) return res.status(400).json({ ok: false, message: 'Title required' });
  try {
    await query(
      `INSERT INTO banners (title,subtitle,cta_text,cta_url,image_url,bg_color,sort_order) VALUES (?,?,?,?,?,?,?)`,
      [title, subtitle || '', cta_text || 'Shop Now', cta_url || '/products', image_url || '', bg_color || 'from-pink-50 to-rose-100', sort_order || 0]
    );
    res.json({ ok: true, message: 'Banner created' });
  } catch (e: any) { res.status(500).json({ ok: false, message: e.message }); }
});

router.put('/admin/:id', async (req: Request, res: Response) => {
  const { title, subtitle, cta_text, cta_url, image_url, bg_color, sort_order, active } = req.body;
  try {
    await query(
      `UPDATE banners SET title=?,subtitle=?,cta_text=?,cta_url=?,image_url=?,bg_color=?,sort_order=?,active=? WHERE id=?`,
      [title, subtitle, cta_text, cta_url, image_url, bg_color, sort_order || 0, active ? 1 : 0, req.params.id]
    );
    res.json({ ok: true, message: 'Banner updated' });
  } catch (e: any) { res.status(500).json({ ok: false, message: e.message }); }
});

router.delete('/admin/:id', async (req: Request, res: Response) => {
  try {
    await query(`DELETE FROM banners WHERE id=?`, [req.params.id]);
    res.json({ ok: true, message: 'Banner deleted' });
  } catch (e: any) { res.status(500).json({ ok: false, message: e.message }); }
});

export default router;
