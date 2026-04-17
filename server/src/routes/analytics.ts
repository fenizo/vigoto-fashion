import { Router, Request, Response } from 'express';
import { query } from '../db';
import { requireAdmin, authenticate } from '../middleware/auth';

const router = Router();

const getIp = (req: Request): string => {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) return (Array.isArray(forwarded) ? forwarded[0] : forwarded).split(',')[0].trim();
  return req.socket?.remoteAddress || req.ip || 'unknown';
};

// POST /api/analytics/event — track a page/event (public, optional auth)
router.post('/event', authenticate, async (req: Request, res: Response) => {
  const { sessionId, eventType, page, productId, duration, referrer } = req.body;
  if (!sessionId || !eventType) return res.status(400).json({ ok: false, message: 'sessionId and eventType required' });

  const ip = getIp(req);
  const ua = req.headers['user-agent'] || '';
  const userId = (req as any).userId || null;

  try {
    // Upsert session
    const existing = await query(`SELECT id FROM analytics_sessions WHERE id=?`, [sessionId]) as any[];
    if (existing.length) {
      await query(`UPDATE analytics_sessions SET last_seen_at=NOW(), user_id=COALESCE(?,user_id) WHERE id=?`, [userId, sessionId]);
    } else {
      await query(`INSERT INTO analytics_sessions (id,user_id,ip,user_agent,referrer) VALUES (?,?,?,?,?)`,
        [sessionId, userId, ip, ua, referrer || '']);
    }
    // Insert event
    await query(
      `INSERT INTO analytics_events (session_id,user_id,event_type,page,product_id,duration,ip,referrer,user_agent) VALUES (?,?,?,?,?,?,?,?,?)`,
      [sessionId, userId, eventType, page || '', productId || null, duration || 0, ip, referrer || '', ua]
    );
    res.json({ ok: true });
  } catch (e: any) { res.status(500).json({ ok: false, message: e.message }); }
});

// GET /api/analytics/dashboard — admin analytics data
router.get('/dashboard', requireAdmin, async (_req, res) => {
  try {
    // Overview counts
    const [totalVisits] = await query(`SELECT COUNT(*) as cnt FROM analytics_events WHERE event_type='pageview'`) as any[];
    const [uniqueVisitors] = await query(`SELECT COUNT(DISTINCT ip) as cnt FROM analytics_sessions`) as any[];
    const [todayVisits] = await query(`SELECT COUNT(*) as cnt FROM analytics_events WHERE event_type='pageview' AND date(created_at)=date('now')`) as any[];

    // Top pages
    const topPages = await query(
      `SELECT page, COUNT(*) as visits, AVG(duration) as avg_duration
       FROM analytics_events WHERE event_type='pageview' AND page!=''
       GROUP BY page ORDER BY visits DESC LIMIT 15`
    ) as any[];

    // Checkout funnel
    const [productViews] = await query(`SELECT COUNT(DISTINCT session_id) as cnt FROM analytics_events WHERE event_type='pageview' AND page LIKE '/product/%'`) as any[];
    const [cartAdds] = await query(`SELECT COUNT(DISTINCT session_id) as cnt FROM analytics_events WHERE event_type='cart_add'`) as any[];
    const [checkouts] = await query(`SELECT COUNT(DISTINCT session_id) as cnt FROM analytics_events WHERE event_type='checkout_start'`) as any[];
    const [payments] = await query(`SELECT COUNT(DISTINCT session_id) as cnt FROM analytics_events WHERE event_type='payment_view'`) as any[];
    const [purchases] = await query(`SELECT COUNT(DISTINCT session_id) as cnt FROM analytics_events WHERE event_type='purchase'`) as any[];

    // Payment page visitors with details
    const paymentVisitors = await query(
      `SELECT DISTINCT s.ip, s.referrer, s.created_at, s.user_id, u.name as user_name, u.email as user_email,
        (SELECT COUNT(*) FROM analytics_events e2 WHERE e2.session_id=s.id) as page_count,
        (SELECT page FROM analytics_events e3 WHERE e3.session_id=s.id ORDER BY e3.created_at DESC LIMIT 1) as last_page
       FROM analytics_sessions s
       LEFT JOIN users u ON s.user_id=u.id
       WHERE s.id IN (SELECT session_id FROM analytics_events WHERE event_type='payment_view')
       ORDER BY s.created_at DESC LIMIT 50`
    ) as any[];

    // Last 7 days traffic
    const dailyTraffic = await query(
      `SELECT date(created_at) as date, COUNT(*) as visits
       FROM analytics_events WHERE event_type='pageview' AND created_at>=datetime('now','-7 days')
       GROUP BY date(created_at) ORDER BY date ASC`
    ) as any[];

    // Referrers
    const topReferrers = await query(
      `SELECT referrer, COUNT(*) as cnt FROM analytics_sessions
       WHERE referrer!='' AND referrer IS NOT NULL
       GROUP BY referrer ORDER BY cnt DESC LIMIT 10`
    ) as any[];

    // Recent visitors
    const recentVisitors = await query(
      `SELECT s.id, s.ip, s.referrer, s.created_at, s.last_seen_at,
        s.user_id, u.name as user_name, u.email as user_email,
        (SELECT COUNT(*) FROM analytics_events e WHERE e.session_id=s.id AND e.event_type='pageview') as page_views,
        (SELECT GROUP_CONCAT(DISTINCT e.page) FROM analytics_events e WHERE e.session_id=s.id AND e.event_type='pageview' LIMIT 5) as pages_visited
       FROM analytics_sessions s LEFT JOIN users u ON s.user_id=u.id
       ORDER BY s.last_seen_at DESC LIMIT 30`
    ) as any[];

    res.json({
      ok: true,
      data: {
        overview: {
          totalVisits: totalVisits.cnt,
          uniqueVisitors: uniqueVisitors.cnt,
          todayVisits: todayVisits.cnt,
        },
        funnel: {
          productViews: productViews.cnt,
          cartAdds: cartAdds.cnt,
          checkouts: checkouts.cnt,
          payments: payments.cnt,
          purchases: purchases.cnt,
        },
        topPages, dailyTraffic, topReferrers, recentVisitors, paymentVisitors
      }
    });
  } catch (e: any) { res.status(500).json({ ok: false, message: e.message }); }
});

export default router;
