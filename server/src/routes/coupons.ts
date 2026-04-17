import { Router, Request, Response } from 'express';
import { query } from '../db';
import { authenticate } from '../middleware/auth';

const router = Router();

// POST /api/coupons/validate
router.post('/validate', authenticate, async (req: Request, res: Response) => {
  const { code, subtotal } = req.body;
  if (!code) return res.status(400).json({ ok: false, message: 'Coupon code required' });
  try {
    const rows = await query(
      `SELECT * FROM coupons WHERE code=? AND active=1 AND expires >= date('now') AND used_count < usage_limit`,
      [code.toUpperCase()]
    ) as any[];
    if (!rows.length) return res.status(404).json({ ok: false, message: 'Invalid or expired coupon' });

    const coupon = rows[0];
    if (subtotal < coupon.min_order) {
      return res.status(400).json({ ok: false, message: `Minimum order ₹${coupon.min_order} required` });
    }
    let discount = coupon.type === 'percent'
      ? Math.min((subtotal * coupon.value) / 100, coupon.max_discount)
      : Math.min(coupon.value, coupon.max_discount);
    discount = Math.round(discount);

    res.json({
      ok: true,
      data: { code: coupon.code, type: coupon.type, value: coupon.value, discount, description: coupon.description },
      message: `Coupon applied! You save ₹${discount}`
    });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

export default router;
