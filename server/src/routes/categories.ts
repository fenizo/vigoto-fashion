import { Router, Request, Response } from 'express';
import { query } from '../db';
import { requireAdmin } from '../middleware/auth';

const router = Router();

// GET /api/categories — public, active only
router.get('/', async (_req, res) => {
  try {
    const rows = await query(`SELECT * FROM categories WHERE active=1 ORDER BY sort_order ASC, name ASC`);
    res.json({ ok: true, data: rows });
  } catch (e: any) { res.status(500).json({ ok: false, message: e.message }); }
});

// ── Admin CRUD ──────────────────────────────────────────────────────────────
router.use(requireAdmin);

router.get('/admin', async (_req, res) => {
  try {
    const rows = await query(`SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category=c.name AND p.active=1) as product_count FROM categories c ORDER BY sort_order ASC, name ASC`);
    res.json({ ok: true, data: rows });
  } catch (e: any) { res.status(500).json({ ok: false, message: e.message }); }
});

router.post('/admin', async (req: Request, res: Response) => {
  const { name, icon, color, sort_order } = req.body;
  if (!name) return res.status(400).json({ ok: false, message: 'Name required' });
  try {
    await query(`INSERT INTO categories (name,icon,color,sort_order) VALUES (?,?,?,?)`,
      [name, icon || '🛍️', color || 'from-gray-100 to-gray-50', sort_order || 0]);
    res.json({ ok: true, message: 'Category created' });
  } catch (e: any) { res.status(500).json({ ok: false, message: e.message }); }
});

router.put('/admin/:id', async (req: Request, res: Response) => {
  const { name, icon, color, sort_order, active } = req.body;
  try {
    await query(`UPDATE categories SET name=?,icon=?,color=?,sort_order=?,active=? WHERE id=?`,
      [name, icon, color, sort_order || 0, active ? 1 : 0, req.params.id]);
    res.json({ ok: true, message: 'Category updated' });
  } catch (e: any) { res.status(500).json({ ok: false, message: e.message }); }
});

router.delete('/admin/:id', async (req: Request, res: Response) => {
  try {
    await query(`DELETE FROM categories WHERE id=?`, [req.params.id]);
    res.json({ ok: true, message: 'Category deleted' });
  } catch (e: any) { res.status(500).json({ ok: false, message: e.message }); }
});

export default router;
