import { Router, Request, Response } from 'express';
import { query } from '../db';
import { authenticate } from '../middleware/auth';

const router = Router();
router.use(authenticate);

async function attachItems(orders: any[]): Promise<any[]> {
  return Promise.all(orders.map(async (o) => {
    const items = await query(
      `SELECT product_id as productId, name, image, price, size, qty FROM order_items WHERE order_id=?`,
      [o.id]
    );
    return { ...o, items: items || [] };
  }));
}

// GET /api/orders
router.get('/', async (req: Request, res: Response) => {
  try {
    const orders = await query(
      `SELECT * FROM orders WHERE user_id=? ORDER BY created_at DESC`,
      [req.user!.id]
    ) as any[];
    const parsed = await attachItems(orders);
    res.json({ ok: true, data: parsed });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// GET /api/orders/:id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const orders = await query(
      `SELECT * FROM orders WHERE id=? AND user_id=?`,
      [req.params.id, req.user!.id]
    ) as any[];
    if (!orders.length) return res.status(404).json({ ok: false, message: 'Order not found' });
    const [parsed] = await attachItems(orders);
    res.json({ ok: true, data: parsed });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// POST /api/orders — create order
router.post('/', async (req: Request, res: Response) => {
  const { items, address, coupon, subtotal, discount, delivery, total, paymentMethod, paymentId } = req.body;
  if (!items?.length || !address || !total) {
    return res.status(400).json({ ok: false, message: 'Missing required order fields' });
  }
  const orderId = 'VGT' + Date.now().toString().slice(-6);
  try {
    await query(
      `INSERT INTO orders (id,user_id,subtotal,discount,delivery_charge,total,coupon_code,coupon_discount,payment_method,payment_id,addr_name,addr_phone,addr_line1,addr_line2,addr_city,addr_state,addr_pincode)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [orderId, req.user!.id, subtotal, discount||0, delivery||0, total,
       coupon?.code||null, coupon?.discount||0,
       paymentMethod||'UPI', paymentId||null,
       address.name, address.phone, address.line1, address.line2||null,
       address.city, address.state, address.pincode]
    );

    for (const item of items) {
      await query(
        `INSERT INTO order_items (order_id,product_id,name,image,price,size,qty) VALUES (?,?,?,?,?,?,?)`,
        [orderId, item.productId, item.name, item.image||null, item.price, item.size, item.qty]
      );
      // GREATEST not available in SQLite — use CASE WHEN
      await query(
        `UPDATE products SET stock = CASE WHEN stock - ? < 0 THEN 0 ELSE stock - ? END, sold = sold + ? WHERE id=?`,
        [item.qty, item.qty, item.qty, item.productId]
      );
    }

    if (coupon?.code) {
      await query(`UPDATE coupons SET used_count = used_count + 1 WHERE code=?`, [coupon.code]);
    }

    await query(`DELETE FROM cart WHERE user_id=?`, [req.user!.id]);

    res.json({ ok: true, data: { id: orderId }, message: 'Order placed successfully' });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

export default router;
