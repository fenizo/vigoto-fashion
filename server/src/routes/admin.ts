import { Router, Request, Response } from 'express';
import { query } from '../db';
import { requireAdmin } from '../middleware/auth';

const router = Router();
router.use(requireAdmin);

// ── Dashboard ─────────────────────────────────────────────────────────────────
router.get('/dashboard', async (req: Request, res: Response) => {
  try {
    const [totalOrders]   = await query(`SELECT COUNT(*) AS cnt FROM orders`) as any[];
    const [totalRevenue]  = await query(`SELECT COALESCE(SUM(total),0) AS rev FROM orders WHERE status != 'cancelled'`) as any[];
    const [totalUsers]    = await query(`SELECT COUNT(*) AS cnt FROM users WHERE role='user'`) as any[];
    const [totalProducts] = await query(`SELECT COUNT(*) AS cnt FROM products WHERE active=1`) as any[];

    // Last 7 days revenue — SQLite date math
    const revenueChart = await query(
      `SELECT date(created_at) AS date, COALESCE(SUM(total),0) AS revenue
       FROM orders WHERE status!='cancelled' AND created_at >= datetime('now','-7 days')
       GROUP BY date(created_at) ORDER BY date ASC`
    ) as any[];

    const topProducts = await query(
      `SELECT id, name, price, sold, stock FROM products ORDER BY sold DESC LIMIT 5`
    ) as any[];

    const recentOrders = await query(
      `SELECT o.id, o.total, o.status, o.created_at, u.name AS user_name, u.email
       FROM orders o LEFT JOIN users u ON o.user_id=u.id
       ORDER BY o.created_at DESC LIMIT 10`
    ) as any[];

    // Category revenue via order_items join
    const categoryRevenue = await query(
      `SELECT p.category, COALESCE(SUM(oi.price*oi.qty),0) AS revenue
       FROM order_items oi
       JOIN products p ON oi.product_id=p.id
       JOIN orders o ON oi.order_id=o.id
       WHERE o.status!='cancelled'
       GROUP BY p.category ORDER BY revenue DESC`
    ) as any[];

    res.json({
      ok: true,
      data: {
        stats: {
          totalOrders: totalOrders.cnt,
          totalRevenue: totalRevenue.rev,
          totalUsers: totalUsers.cnt,
          totalProducts: totalProducts.cnt
        },
        revenueChart, topProducts, recentOrders, categoryRevenue
      }
    });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// ── Products ──────────────────────────────────────────────────────────────────
router.get('/products', async (req: Request, res: Response) => {
  try {
    const products = await query(`SELECT * FROM products ORDER BY created_at DESC`) as any[];
    const enriched = await Promise.all(products.map(async (p: any) => {
      const images = await query(`SELECT url FROM product_images WHERE product_id=? ORDER BY sort_order`, [p.id]) as any[];
      const sizes  = await query(`SELECT size FROM product_sizes WHERE product_id=?`, [p.id]) as any[];
      return {
        ...p,
        featured: !!p.featured, is_new: !!p.is_new, active: !!p.active,
        image: images[0]?.url || null,
        images: images.map((r: any) => r.url),
        sizes: sizes.map((r: any) => r.size),
        tags: typeof p.tags === 'string' ? JSON.parse(p.tags || '[]') : [],
      };
    }));
    res.json({ ok: true, data: enriched });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

router.post('/products', async (req: Request, res: Response) => {
  const { name, category, subcategory, price, mrp, brand, description, tags, stock, featured, is_new, images, sizes, video_url } = req.body;
  if (!name || !category || !price || !mrp) return res.status(400).json({ ok: false, message: 'Missing required fields' });
  try {
    const result = await query(
      `INSERT INTO products (name,category,subcategory,price,mrp,brand,description,tags,stock,featured,is_new,video_url)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      [name, category, subcategory||null, price, mrp, brand||'Vigoto', description||null,
       JSON.stringify(tags||[]), stock||0, featured?1:0, is_new?1:0, video_url||null]
    );
    const productId = result.insertId;
    if (images?.length) {
      for (let i = 0; i < images.length; i++) await query(`INSERT INTO product_images (product_id,url,sort_order) VALUES (?,?,?)`, [productId, images[i], i]);
    }
    if (sizes?.length) {
      for (const size of sizes) await query(`INSERT INTO product_sizes (product_id,size) VALUES (?,?)`, [productId, size]);
    }
    res.json({ ok: true, data: { id: productId }, message: 'Product created' });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

router.put('/products/:id', async (req: Request, res: Response) => {
  const { name, category, subcategory, price, mrp, brand, description, tags, stock, featured, is_new, active, images, sizes, video_url } = req.body;
  try {
    await query(
      `UPDATE products SET name=?,category=?,subcategory=?,price=?,mrp=?,brand=?,description=?,tags=?,stock=?,featured=?,is_new=?,active=?,video_url=?,updated_at=NOW() WHERE id=?`,
      [name, category, subcategory||null, price, mrp, brand||'Vigoto', description||null,
       JSON.stringify(tags||[]), stock||0, featured?1:0, is_new?1:0, active!==false?1:0, video_url||null, req.params.id]
    );
    if (images !== undefined) {
      await query(`DELETE FROM product_images WHERE product_id=?`, [req.params.id]);
      for (let i = 0; i < images.length; i++) await query(`INSERT INTO product_images (product_id,url,sort_order) VALUES (?,?,?)`, [req.params.id, images[i], i]);
    }
    if (sizes !== undefined) {
      await query(`DELETE FROM product_sizes WHERE product_id=?`, [req.params.id]);
      for (const size of sizes) await query(`INSERT INTO product_sizes (product_id,size) VALUES (?,?)`, [req.params.id, size]);
    }
    res.json({ ok: true, message: 'Product updated' });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

router.delete('/products/:id', async (req: Request, res: Response) => {
  try {
    await query(`UPDATE products SET active=0 WHERE id=?`, [req.params.id]);
    res.json({ ok: true, message: 'Product deactivated' });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// ── Orders ────────────────────────────────────────────────────────────────────
router.get('/orders', async (req: Request, res: Response) => {
  const { status } = req.query;
  try {
    let sql = `SELECT o.*, u.name AS user_name, u.email AS user_email
               FROM orders o LEFT JOIN users u ON o.user_id=u.id`;
    const params: any[] = [];
    if (status) { sql += ` WHERE o.status=?`; params.push(status); }
    sql += ` ORDER BY o.created_at DESC`;
    const orders = await query(sql, params) as any[];
    const enriched = await Promise.all(orders.map(async (o: any) => {
      const items = await query(`SELECT product_id as productId,name,image,price,size,qty FROM order_items WHERE order_id=?`, [o.id]);
      return { ...o, items: items || [] };
    }));
    res.json({ ok: true, data: enriched });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

router.put('/orders/:id/status', async (req: Request, res: Response) => {
  const { status } = req.body;
  const valid = ['processing','shipped','delivered','cancelled'];
  if (!valid.includes(status)) return res.status(400).json({ ok: false, message: 'Invalid status' });
  try {
    let sql = `UPDATE orders SET status=?`;
    const params: any[] = [status];
    if (status === 'shipped')   { sql += `, shipped_at=NOW()`; }
    if (status === 'delivered') { sql += `, delivered_at=NOW()`; }
    if (status === 'cancelled') { sql += `, cancelled_at=NOW()`; }
    sql += ` WHERE id=?`;
    params.push(req.params.id);
    await query(sql, params);
    res.json({ ok: true, message: 'Order status updated' });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// ── Coupons ───────────────────────────────────────────────────────────────────
router.get('/coupons', async (_req, res) => {
  try {
    const coupons = await query(`SELECT * FROM coupons ORDER BY created_at DESC`);
    res.json({ ok: true, data: coupons });
  } catch (e: any) { res.status(500).json({ ok: false, message: e.message }); }
});

router.post('/coupons', async (req: Request, res: Response) => {
  const { code, type, value, min_order, max_discount, usage_limit, description, expires } = req.body;
  if (!code || !type || !value || !expires) return res.status(400).json({ ok: false, message: 'Missing required fields' });
  try {
    await query(
      `INSERT INTO coupons (code,type,value,min_order,max_discount,usage_limit,description,expires) VALUES (?,?,?,?,?,?,?,?)`,
      [code.toUpperCase(), type, value, min_order||0, max_discount||9999, usage_limit||100, description||null, expires]
    );
    res.json({ ok: true, message: 'Coupon created' });
  } catch (e: any) { res.status(500).json({ ok: false, message: e.message }); }
});

router.put('/coupons/:id', async (req: Request, res: Response) => {
  const { code, type, value, min_order, max_discount, usage_limit, description, expires, active } = req.body;
  try {
    await query(
      `UPDATE coupons SET code=?,type=?,value=?,min_order=?,max_discount=?,usage_limit=?,description=?,expires=?,active=? WHERE id=?`,
      [code?.toUpperCase(), type, value, min_order||0, max_discount||9999, usage_limit||100, description||null, expires, active?1:0, req.params.id]
    );
    res.json({ ok: true, message: 'Coupon updated' });
  } catch (e: any) { res.status(500).json({ ok: false, message: e.message }); }
});

router.delete('/coupons/:id', async (req: Request, res: Response) => {
  try {
    await query(`DELETE FROM coupons WHERE id=?`, [req.params.id]);
    res.json({ ok: true, message: 'Coupon deleted' });
  } catch (e: any) { res.status(500).json({ ok: false, message: e.message }); }
});

// ── Users ─────────────────────────────────────────────────────────────────────
router.get('/users', async (_req, res) => {
  try {
    const users = await query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.created_at,
        (SELECT COUNT(*) FROM orders o WHERE o.user_id=u.id AND o.status!='cancelled') AS order_count,
        (SELECT COALESCE(SUM(o.total),0) FROM orders o WHERE o.user_id=u.id AND o.status!='cancelled') AS total_spent,
        (SELECT o.status FROM orders o WHERE o.user_id=u.id ORDER BY o.created_at DESC LIMIT 1) AS last_order_status,
        (SELECT o.created_at FROM orders o WHERE o.user_id=u.id ORDER BY o.created_at DESC LIMIT 1) AS last_order_at
       FROM users u ORDER BY u.created_at DESC`
    );
    res.json({ ok: true, data: users });
  } catch (e: any) { res.status(500).json({ ok: false, message: e.message }); }
});

// GET /api/admin/users/:id — user detail with orders
router.get('/users/:id', async (req, res) => {
  try {
    const users = await query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, u.created_at FROM users u WHERE u.id=?`, [req.params.id]
    ) as any[];
    if (!users.length) return res.status(404).json({ ok: false, message: 'User not found' });
    const orders = await query(
      `SELECT id, total, status, created_at, coupon_code FROM orders WHERE user_id=? ORDER BY created_at DESC`, [req.params.id]
    ) as any[];
    const addresses = await query(`SELECT * FROM addresses WHERE user_id=?`, [req.params.id]) as any[];
    res.json({ ok: true, data: { ...users[0], orders, addresses } });
  } catch (e: any) { res.status(500).json({ ok: false, message: e.message }); }
});

export default router;
