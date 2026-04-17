import { Router, Request, Response } from 'express';
import { query } from '../db';
import { authenticate } from '../middleware/auth';

const router = Router();
router.use(authenticate);

// GET /api/wishlist — returns array of product IDs
router.get('/', async (req: Request, res: Response) => {
  try {
    const rows = await query('SELECT product_id FROM wishlist WHERE user_id = ?', [req.user!.id]);
    const ids = (rows as any[]).map((r: any) => r.product_id);
    res.json({ ok: true, data: ids });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// POST /api/wishlist/:productId — toggle add/remove
router.post('/:productId', async (req: Request, res: Response) => {
  const productId = parseInt(req.params.productId);
  try {
    const existing = await query(
      'SELECT 1 FROM wishlist WHERE user_id = ? AND product_id = ?',
      [req.user!.id, productId]
    );
    if ((existing as any[]).length > 0) {
      await query('DELETE FROM wishlist WHERE user_id = ? AND product_id = ?', [req.user!.id, productId]);
      res.json({ ok: true, data: { added: false }, message: 'Removed from wishlist' });
    } else {
      await query('INSERT INTO wishlist (user_id, product_id) VALUES (?, ?)', [req.user!.id, productId]);
      res.json({ ok: true, data: { added: true }, message: 'Added to wishlist' });
    }
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

export default router;
