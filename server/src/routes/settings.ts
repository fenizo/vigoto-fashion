import { Router, Request, Response } from 'express';
import { query } from '../db';
import { requireAdmin } from '../middleware/auth';

const router = Router();

// GET /api/settings — public (all settings as object)
router.get('/', async (_req, res) => {
  try {
    const rows = await query(`SELECT \`key\`, value FROM settings`) as any[];
    const obj: Record<string, string> = {};
    rows.forEach((r: any) => { obj[r.key] = r.value; });
    res.json({ ok: true, data: obj });
  } catch (e: any) { res.status(500).json({ ok: false, message: e.message }); }
});

// PUT /api/settings — admin only, bulk update
router.put('/', requireAdmin, async (req: Request, res: Response) => {
  const updates = req.body as Record<string, string>;
  try {
    for (const [key, value] of Object.entries(updates)) {
      await query(
        `INSERT INTO settings (\`key\`, value, updated_at) VALUES (?, ?, NOW())
         ON DUPLICATE KEY UPDATE value=VALUES(value), updated_at=NOW()`,
        [key, value]
      );
    }
    res.json({ ok: true, message: 'Settings saved' });
  } catch (e: any) {
    res.status(500).json({ ok: false, message: e.message });
  }
});

export default router;
