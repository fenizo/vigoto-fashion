import { Router, Request, Response } from 'express';
import { query } from '../db';

const router = Router();

// GET /api/products
router.get('/', async (req: Request, res: Response) => {
  try {
    const { cat, sub, featured, is_new, q, sort } = req.query as Record<string, string>;
    let sql = `SELECT * FROM products WHERE active = 1`;
    const params: any[] = [];

    if (cat)               { sql += ` AND category = ?`;    params.push(cat); }
    if (sub)               { sql += ` AND subcategory = ?`; params.push(sub); }
    if (featured === 'true') sql += ` AND featured = 1`;
    if (is_new === 'true')   sql += ` AND is_new = 1`;
    if (q) { sql += ` AND (name LIKE ? OR description LIKE ?)`; params.push(`%${q}%`, `%${q}%`); }

    if (sort === 'price_asc')   sql += ` ORDER BY price ASC`;
    else if (sort === 'price_desc') sql += ` ORDER BY price DESC`;
    else if (sort === 'rating')     sql += ` ORDER BY rating DESC`;
    else if (sort === 'new')        sql += ` ORDER BY is_new DESC, created_at DESC`;
    else                            sql += ` ORDER BY sold DESC`;

    const products = await query(sql, params) as any[];

    const withImages = await Promise.all(products.map(async (p: any) => {
      const imgs = await query(`SELECT url FROM product_images WHERE product_id=? ORDER BY sort_order LIMIT 1`, [p.id]) as any[];
      return { ...p, image: imgs[0]?.url || null, featured: !!p.featured, is_new: !!p.is_new, active: !!p.active };
    }));

    res.json({ ok: true, data: withImages });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// GET /api/products/featured
router.get('/featured', async (req: Request, res: Response) => {
  try {
    const products = await query(`SELECT * FROM products WHERE active=1 AND featured=1 ORDER BY sold DESC`) as any[];
    const withImages = await Promise.all(products.map(async (p: any) => {
      const imgs = await query(`SELECT url FROM product_images WHERE product_id=? ORDER BY sort_order LIMIT 1`, [p.id]) as any[];
      return { ...p, image: imgs[0]?.url || null, featured: !!p.featured, is_new: !!p.is_new };
    }));
    res.json({ ok: true, data: withImages });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// GET /api/products/:id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const rows = await query(`SELECT * FROM products WHERE id=? AND active=1`, [req.params.id]) as any[];
    if (!rows.length) return res.status(404).json({ ok: false, message: 'Product not found' });

    const p = rows[0];
    const images = await query(`SELECT url FROM product_images WHERE product_id=? ORDER BY sort_order`, [p.id]) as any[];
    const sizes  = await query(`SELECT size FROM product_sizes WHERE product_id=?`, [p.id]) as any[];

    res.json({
      ok: true,
      data: {
        ...p,
        featured: !!p.featured, is_new: !!p.is_new, active: !!p.active,
        image:  images[0]?.url || null,
        images: images.map((r: any) => r.url),
        sizes:  sizes.map((r: any) => r.size),
        tags:   typeof p.tags === 'string' ? JSON.parse(p.tags || '[]') : (p.tags || []),
      }
    });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

export default router;
