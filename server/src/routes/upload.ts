import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { requireAdmin } from '../middleware/auth';

const router = Router();
router.use(requireAdmin);

// Ensure uploads directory exists
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const name = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;
    cb(null, name);
  },
});

const fileFilter = (_req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowed = /jpeg|jpg|png|webp|gif|mp4|mov|webm|avi/i;
  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
  const mime = file.mimetype;
  if (allowed.test(ext) && (mime.startsWith('image/') || mime.startsWith('video/'))) {
    cb(null, true);
  } else {
    cb(new Error('Only images (jpg, png, webp, gif) and videos (mp4, mov, webm) are allowed'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100 MB max
});

const getBaseUrl = (req: Request) => `${req.protocol}://${req.get('host')}`;

// POST /api/upload  — single file
router.post('/', upload.single('file'), (req: Request, res: Response) => {
  if (!req.file) return res.status(400).json({ ok: false, message: 'No file uploaded' });
  const url = `${getBaseUrl(req)}/uploads/${req.file.filename}`;
  const isVideo = req.file.mimetype.startsWith('video/');
  res.json({
    ok: true,
    data: { url, type: isVideo ? 'video' : 'image', filename: req.file.filename, size: req.file.size }
  });
});

// POST /api/upload/multiple — up to 10 images at once
router.post('/multiple', upload.array('files', 10), (req: Request, res: Response) => {
  const files = req.files as Express.Multer.File[];
  if (!files?.length) return res.status(400).json({ ok: false, message: 'No files uploaded' });
  const base = getBaseUrl(req);
  const urls = files.map(f => ({
    url: `${base}/uploads/${f.filename}`,
    type: f.mimetype.startsWith('video/') ? 'video' : 'image',
  }));
  res.json({ ok: true, data: urls });
});

// DELETE /api/upload/:filename
router.delete('/:filename', (req: Request, res: Response) => {
  const filePath = path.join(UPLOADS_DIR, req.params.filename);
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    res.json({ ok: true, message: 'File deleted' });
  } catch {
    res.status(500).json({ ok: false, message: 'Could not delete file' });
  }
});

export default router;
