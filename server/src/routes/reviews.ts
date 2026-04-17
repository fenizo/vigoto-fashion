import { Router, Request, Response } from 'express';
import { query } from '../db';
import { authenticate } from '../middleware/auth';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = Router();

// ── Multer for review images ─────────────────────────────────────────────────
const uploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `review-${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only images allowed'));
  },
});

const getBaseUrl = (req: Request) => `${req.protocol}://${req.get('host')}`;

// ── GET /api/reviews/:productId — public ─────────────────────────────────────
router.get('/:productId', async (req: Request, res: Response) => {
  try {
    const productId = Number(req.params.productId);
    const reviews = await query(
      `SELECT r.id, r.rating, r.title, r.body, r.created_at,
              u.name AS user_name, u.id AS user_id
       FROM reviews r
       LEFT JOIN users u ON u.id = r.user_id
       WHERE r.product_id = ?
       ORDER BY r.created_at DESC`,
      [productId]
    );

    // Attach images for each review
    for (const rev of reviews) {
      const imgs = await query('SELECT url FROM review_images WHERE review_id = ? ORDER BY id', [rev.id]);
      rev.images = imgs.map((i: any) => i.url);
    }

    // Summary stats
    const stats = await query(
      `SELECT COUNT(*) as total,
              AVG(CAST(rating AS REAL)) as avg_rating,
              SUM(CASE WHEN rating=5 THEN 1 ELSE 0 END) as r5,
              SUM(CASE WHEN rating=4 THEN 1 ELSE 0 END) as r4,
              SUM(CASE WHEN rating=3 THEN 1 ELSE 0 END) as r3,
              SUM(CASE WHEN rating=2 THEN 1 ELSE 0 END) as r2,
              SUM(CASE WHEN rating=1 THEN 1 ELSE 0 END) as r1
       FROM reviews WHERE product_id = ?`,
      [productId]
    );

    res.json({ ok: true, data: { reviews, stats: stats[0] || {} } });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// ── POST /api/reviews — authenticated ────────────────────────────────────────
router.post('/', authenticate as any, upload.array('images', 5), async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const { product_id, rating, title, body } = req.body;

    if (!product_id || !rating) {
      return res.status(400).json({ ok: false, message: 'product_id and rating are required' });
    }

    const ratingNum = Math.min(5, Math.max(1, Number(rating)));

    // Insert review
    const result = await query(
      `INSERT INTO reviews (product_id, user_id, rating, title, body) VALUES (?, ?, ?, ?, ?)`,
      [Number(product_id), userId, ratingNum, title || null, body || null]
    );
    const reviewId = result.insertId;

    // Save uploaded images
    const files = (req.files as Express.Multer.File[]) || [];
    const baseUrl = getBaseUrl(req);
    for (const file of files) {
      const url = `${baseUrl}/uploads/${file.filename}`;
      await query('INSERT INTO review_images (review_id, url) VALUES (?, ?)', [reviewId, url]);
    }

    // Recalculate product rating
    const stats = await query(
      'SELECT COUNT(*) as cnt, AVG(CAST(rating AS REAL)) as avg FROM reviews WHERE product_id = ?',
      [Number(product_id)]
    );
    if (stats[0]) {
      await query(
        'UPDATE products SET rating = ?, reviews = ?, updated_at = datetime(\'now\') WHERE id = ?',
        [Math.round((stats[0].avg || 0) * 10) / 10, stats[0].cnt, Number(product_id)]
      );
    }

    // Return the created review with images
    const created = await query(
      `SELECT r.id, r.rating, r.title, r.body, r.created_at, u.name AS user_name
       FROM reviews r LEFT JOIN users u ON u.id = r.user_id WHERE r.id = ?`,
      [reviewId]
    );
    const imgRows = await query('SELECT url FROM review_images WHERE review_id = ?', [reviewId]);
    if (created[0]) created[0].images = imgRows.map((i: any) => i.url);

    res.json({ ok: true, data: created[0] });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

// ── DELETE /api/reviews/:id — own review or admin ────────────────────────────
router.delete('/:id', authenticate as any, async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const review = await query('SELECT * FROM reviews WHERE id = ?', [Number(req.params.id)]);
    if (!review.length) return res.status(404).json({ ok: false, message: 'Not found' });
    if (review[0].user_id !== user.id && user.role !== 'admin') {
      return res.status(403).json({ ok: false, message: 'Forbidden' });
    }
    await query('DELETE FROM reviews WHERE id = ?', [Number(req.params.id)]);
    res.json({ ok: true });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

export default router;
