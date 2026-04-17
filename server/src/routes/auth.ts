import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import https from 'https';
import { query } from '../db';
import { authenticate } from '../middleware/auth';

const router = Router();

// Register
router.post(
  '/register',
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
    body('phone').optional().isMobilePhone('any').withMessage('Valid phone is required'),
  ],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ ok: false, message: 'Validation failed', errors: errors.array() });
      }

      const { name, email, password, phone } = req.body;

      // Check if user exists
      const existingUser = await query('SELECT id FROM users WHERE email = ?', [email]);
      if (Array.isArray(existingUser) && existingUser.length > 0) {
        return res.status(400).json({ ok: false, message: 'User already exists' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Insert user
      const result = await query(
        'INSERT INTO users (name, email, password, phone, role) VALUES (?, ?, ?, ?, ?)',
        [name, email, hashedPassword, phone || null, 'user']
        // created_at uses DEFAULT datetime('now') from schema
      );

      const userId = (result as any).insertId;

      // Create JWT
      const token = jwt.sign(
        { id: userId, email, role: 'user' },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: '7d' }
      );

      return res.status(201).json({
        ok: true,
        data: {
          user: { id: userId, name, email, phone, role: 'user' },
          token,
        },
      });
    } catch (error) {
      console.error('Register error:', error);
      return res.status(500).json({ ok: false, message: 'Internal server error' });
    }
  }
);

// Login
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ ok: false, message: 'Validation failed', errors: errors.array() });
      }

      const { email, password } = req.body;

      // Find user
      const users = await query('SELECT id, name, email, password, phone, role FROM users WHERE email = ?', [email]);
      const user = (Array.isArray(users) ? users[0] : null) as any;

      if (!user) {
        return res.status(401).json({ ok: false, message: 'Invalid email or password' });
      }

      // Verify password
      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        return res.status(401).json({ ok: false, message: 'Invalid email or password' });
      }

      // Create JWT
      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role },
        process.env.JWT_SECRET || 'secret',
        { expiresIn: '7d' }
      );

      return res.json({
        ok: true,
        data: {
          user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role },
          token,
        },
      });
    } catch (error) {
      console.error('Login error:', error);
      return res.status(500).json({ ok: false, message: 'Internal server error' });
    }
  }
);

// Get current user
router.get('/me', authenticate, async (req: Request, res: Response) => {
  try {
    const user = await query('SELECT id, name, email, phone, role FROM users WHERE id = ?', [req.user?.id]);
    const userData = (Array.isArray(user) ? user[0] : null) as any;

    if (!userData) {
      return res.status(404).json({ ok: false, message: 'User not found' });
    }

    return res.json({ ok: true, data: userData });
  } catch (error) {
    console.error('Get user error:', error);
    return res.status(500).json({ ok: false, message: 'Internal server error' });
  }
});

// Google OAuth — verify access token, find or create user
router.post('/google', async (req: Request, res: Response) => {
  try {
    const { accessToken } = req.body;
    if (!accessToken) return res.status(400).json({ ok: false, message: 'Access token required' });

    // Fetch user info from Google
    const googleUser = await new Promise<any>((resolve, reject) => {
      https.get(
        `https://www.googleapis.com/oauth2/v3/userinfo?access_token=${accessToken}`,
        (r) => {
          let data = '';
          r.on('data', (chunk) => (data += chunk));
          r.on('end', () => {
            try { resolve(JSON.parse(data)); } catch { reject(new Error('Invalid Google response')); }
          });
        }
      ).on('error', reject);
    });

    if (!googleUser.email) {
      return res.status(400).json({ ok: false, message: 'Could not get email from Google' });
    }

    const { email, name, sub: googleId } = googleUser;

    // Find existing user
    const existing = await query('SELECT id, name, email, phone, role FROM users WHERE email = ?', [email]);
    let user = Array.isArray(existing) ? existing[0] : null;

    if (!user) {
      // Create new user (no password for Google users)
      const hashedPwd = await bcrypt.hash(googleId + process.env.JWT_SECRET, 10);
      const result = await query(
        'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
        [name || email.split('@')[0], email, hashedPwd, 'user']
      );
      const newUsers = await query('SELECT id, name, email, phone, role FROM users WHERE id = ?', [(result as any).insertId]);
      user = Array.isArray(newUsers) ? newUsers[0] : null;
    }

    if (!user) return res.status(500).json({ ok: false, message: 'Failed to create user' });

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '7d' }
    );

    return res.json({ ok: true, data: { user, token } });
  } catch (error) {
    console.error('Google auth error:', error);
    return res.status(500).json({ ok: false, message: 'Google authentication failed' });
  }
});

export default router;
