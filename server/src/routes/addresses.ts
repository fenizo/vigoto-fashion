import { Router, Request, Response } from 'express';
import { query } from '../db';
import { authenticate } from '../middleware/auth';

const router = Router();
router.use(authenticate);

// GET /api/addresses
router.get('/', async (req: Request, res: Response) => {
  try {
    const rows = await query(
      `SELECT * FROM addresses WHERE user_id=? ORDER BY is_default DESC, id DESC`,
      [req.user!.id]
    );
    res.json({ ok: true, data: rows });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// POST /api/addresses
router.post('/', async (req: Request, res: Response) => {
  const { name, phone, line1, line2, city, state, pincode, is_default } = req.body;
  if (!name || !phone || !line1 || !city || !state || !pincode) {
    return res.status(400).json({ ok: false, message: 'Missing required address fields' });
  }
  try {
    if (is_default) {
      await query(`UPDATE addresses SET is_default=0 WHERE user_id=?`, [req.user!.id]);
    }
    const result = await query(
      `INSERT INTO addresses (user_id, name, phone, line1, line2, city, state, pincode, is_default)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [req.user!.id, name, phone, line1, line2 || null, city, state, pincode, is_default ? 1 : 0]
    );
    res.json({ ok: true, data: { id: (result as any).insertId }, message: 'Address saved' });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// PUT /api/addresses/:id
router.put('/:id', async (req: Request, res: Response) => {
  const { name, phone, line1, line2, city, state, pincode, is_default } = req.body;
  try {
    if (is_default) {
      await query(`UPDATE addresses SET is_default=0 WHERE user_id=?`, [req.user!.id]);
    }
    await query(
      `UPDATE addresses SET name=?, phone=?, line1=?, line2=?, city=?, state=?, pincode=?, is_default=?
       WHERE id=? AND user_id=?`,
      [name, phone, line1, line2 || null, city, state, pincode, is_default ? 1 : 0,
       req.params.id, req.user!.id]
    );
    res.json({ ok: true, message: 'Address updated' });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// DELETE /api/addresses/:id
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await query(`DELETE FROM addresses WHERE id=? AND user_id=?`, [req.params.id, req.user!.id]);
    res.json({ ok: true, message: 'Address deleted' });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

export default router;
