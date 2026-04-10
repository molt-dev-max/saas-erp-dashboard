import { Router } from 'express';
import pool from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/stats', authenticate, async (req, res) => {
  try {
    const revenue = await pool.query(`
      SELECT COALESCE(SUM(total_amount), 0) as total_revenue
      FROM orders WHERE status != 'cancelled'
    `);

    const ordersToday = await pool.query(`
      SELECT COUNT(*) as count FROM orders
      WHERE DATE(created_at) = CURRENT_DATE
    `);

    const pendingInvoices = await pool.query(`
      SELECT COUNT(*) as count FROM invoices
      WHERE status IN ('unpaid', 'partial', 'overdue')
    `);

    const lowStock = await pool.query(`
      SELECT COUNT(*) as count FROM products
      WHERE stock_quantity < 10
    `);

    res.json({
      total_revenue: parseFloat(revenue.rows[0].total_revenue),
      orders_today: parseInt(ordersToday.rows[0].count),
      pending_invoices: parseInt(pendingInvoices.rows[0].count),
      low_stock_items: parseInt(lowStock.rows[0].count),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

router.get('/revenue-chart', authenticate, async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;

    const result = await pool.query(`
      SELECT DATE(created_at) as date, COALESCE(SUM(total_amount), 0) as revenue
      FROM orders
      WHERE created_at >= CURRENT_DATE - INTERVAL '${days} days'
        AND status != 'cancelled'
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `);

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch revenue chart' });
  }
});

router.get('/recent-orders', authenticate, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT o.id, o.order_number, o.status, o.total_amount, o.created_at,
             c.name as customer_name
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      ORDER BY o.created_at DESC
      LIMIT 10
    `);

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch recent orders' });
  }
});

export default router;
