import { Router, Request, Response } from 'express';
import { query } from '../db';
import { authenticate } from '../middleware/auth';

const router = Router();
router.use(authenticate);

// GET /api/cart
router.get('/', async (req: Request, res: Response) => {
  try {
    const rows = await query(
      `SELECT c.id, c.product_id, c.size, c.qty,
              p.name, p.price, p.mrp, p.stock
       FROM cart c
       JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ?`,
      [req.user!.id]
    ) as any[];

    const withImages = await Promise.all(rows.map(async (item: any) => {
      const imgs = await query(`SELECT url FROM product_images WHERE product_id=? ORDER BY sort_order LIMIT 1`, [item.product_id]) as any[];
      return { ...item, image: imgs[0]?.url || null };
    }));

    res.json({ ok: true, data: withImages });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// POST /api/cart — add item (upsert)
router.post('/', async (req: Request, res: Response) => {
  const { productId, size, qty = 1 } = req.body;
  if (!productId || !size) return res.status(400).json({ ok: false, message: 'productId and size required' });
  try {
    // Check existing
    const existing = await query(
      `SELECT id, qty FROM cart WHERE user_id=? AND product_id=? AND size=?`,
      [req.user!.id, productId, size]
    ) as any[];

    if (existing.length) {
      await query(`UPDATE cart SET qty=? WHERE id=?`, [existing[0].qty + qty, existing[0].id]);
    } else {
      await query(
        `INSERT INTO cart (user_id, product_id, size, qty) VALUES (?,?,?,?)`,
        [req.user!.id, productId, size, qty]
      );
    }
    res.json({ ok: true, message: 'Cart updated' });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// PUT /api/cart/:id — update qty
router.put('/:id', async (req: Request, res: Response) => {
  const { qty } = req.body;
  if (!qty || qty < 1) return res.status(400).json({ ok: false, message: 'Invalid qty' });
  try {
    await query(`UPDATE cart SET qty=? WHERE id=? AND user_id=?`, [qty, req.params.id, req.user!.id]);
    res.json({ ok: true, message: 'Qty updated' });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// DELETE /api/cart/:id — remove single item
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await query(`DELETE FROM cart WHERE id=? AND user_id=?`, [req.params.id, req.user!.id]);
    res.json({ ok: true, message: 'Removed from cart' });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// DELETE /api/cart — clear all
router.delete('/', async (req: Request, res: Response) => {
  try {
    await query(`DELETE FROM cart WHERE user_id=?`, [req.user!.id]);
    res.json({ ok: true, message: 'Cart cleared' });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

export default router;
