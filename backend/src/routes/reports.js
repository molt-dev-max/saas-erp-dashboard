import { Router } from 'express';
import pool from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/revenue', authenticate, async (req, res) => {
  try {
    const { date_from, date_to } = req.query;

    let query = `
      SELECT DATE_TRUNC('month', o.created_at) as month,
             COALESCE(SUM(o.total_amount), 0) as revenue
      FROM orders o
      WHERE o.status != 'cancelled'
    `;
    const params = [];
    let paramCount = 0;

    if (date_from) {
      paramCount++;
      query += ` AND o.created_at >= $${paramCount}`;
      params.push(date_from);
    }

    if (date_to) {
      paramCount++;
      query += ` AND o.created_at <= $${paramCount}`;
      params.push(date_to);
    }

    query += ` GROUP BY DATE_TRUNC('month', o.created_at) ORDER BY month ASC`;

    const result = await pool.query(query, params);

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch revenue report' });
  }
});

router.get('/sales', authenticate, async (req, res) => {
  try {
    const { date_from, date_to } = req.query;

    let topProductsQuery = `
      SELECT p.id, p.name, p.sku,
             SUM(oi.quantity) as total_quantity,
             SUM(oi.subtotal) as total_sales
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.status != 'cancelled'
    `;
    const params = [];
    let paramCount = 0;

    if (date_from) {
      paramCount++;
      topProductsQuery += ` AND o.created_at >= $${paramCount}`;
      params.push(date_from);
    }

    if (date_to) {
      paramCount++;
      topProductsQuery += ` AND o.created_at <= $${paramCount}`;
      params.push(date_to);
    }

    topProductsQuery += ` GROUP BY p.id ORDER BY total_sales DESC LIMIT 10`;

    const topProducts = await pool.query(topProductsQuery, params);

    let topCustomersQuery = `
      SELECT c.id, c.name, c.email,
             COUNT(o.id) as total_orders,
             SUM(o.total_amount) as total_spent
      FROM customers c
      JOIN orders o ON c.id = o.customer_id
      WHERE o.status != 'cancelled'
    `;
    const custParams = [];
    let custParamCount = 0;

    if (date_from) {
      custParamCount++;
      topCustomersQuery += ` AND o.created_at >= $${custParamCount}`;
      custParams.push(date_from);
    }

    if (date_to) {
      custParamCount++;
      topCustomersQuery += ` AND o.created_at <= $${custParamCount}`;
      custParams.push(date_to);
    }

    topCustomersQuery += ` GROUP BY c.id ORDER BY total_spent DESC LIMIT 10`;

    const topCustomers = await pool.query(topCustomersQuery, custParams);

    res.json({
      top_products: topProducts.rows,
      top_customers: topCustomers.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch sales report' });
  }
});

router.get('/inventory', authenticate, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.id, p.name, p.sku, p.stock_quantity, p.price, p.cost,
             c.name as category_name
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      ORDER BY p.stock_quantity ASC
    `);

    const lowStock = result.rows.filter(p => p.stock_quantity < 10);
    const outOfStock = result.rows.filter(p => p.stock_quantity === 0);
    const inStock = result.rows.filter(p => p.stock_quantity >= 10);

    res.json({
      all_products: result.rows,
      low_stock: lowStock,
      out_of_stock: outOfStock,
      in_stock: inStock,
      summary: {
        total_products: result.rows.length,
        low_stock_count: lowStock.length,
        out_of_stock_count: outOfStock.length,
        in_stock_count: inStock.length,
        total_value: result.rows.reduce((sum, p) => sum + (parseFloat(p.price) * p.stock_quantity), 0),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch inventory report' });
  }
});

router.get('/profit-loss', authenticate, async (req, res) => {
  try {
    const { date_from, date_to } = req.query;

    let revenueQuery = `
      SELECT COALESCE(SUM(total_amount), 0) as total_revenue
      FROM orders
      WHERE status != 'cancelled'
    `;
    const revenueParams = [];
    let revenueParamCount = 0;

    if (date_from) {
      revenueParamCount++;
      revenueQuery += ` AND created_at >= $${revenueParamCount}`;
      revenueParams.push(date_from);
    }

    if (date_to) {
      revenueParamCount++;
      revenueQuery += ` AND created_at <= $${revenueParamCount}`;
      revenueParams.push(date_to);
    }

    const revenueResult = await pool.query(revenueQuery, revenueParams);

    let costQuery = `
      SELECT COALESCE(SUM(p.cost * oi.quantity), 0) as total_cost
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      JOIN orders o ON oi.order_id = o.id
      WHERE o.status != 'cancelled'
    `;
    const costParams = [];
    let costParamCount = 0;

    if (date_from) {
      costParamCount++;
      costQuery += ` AND o.created_at >= $${costParamCount}`;
      costParams.push(date_from);
    }

    if (date_to) {
      costParamCount++;
      costQuery += ` AND o.created_at <= $${costParamCount}`;
      costParams.push(date_to);
    }

    const costResult = await pool.query(costQuery, costParams);

    let invoiceQuery = `
      SELECT COALESCE(SUM(total), 0) as total_invoiced,
             COALESCE(SUM(CASE WHEN status = 'paid' THEN total ELSE 0 END), 0) as total_collected
      FROM invoices
      WHERE 1=1
    `;
    const invoiceParams = [];
    let invoiceParamCount = 0;

    if (date_from) {
      invoiceParamCount++;
      invoiceQuery += ` AND created_at >= $${invoiceParamCount}`;
      invoiceParams.push(date_from);
    }

    if (date_to) {
      invoiceParamCount++;
      invoiceQuery += ` AND created_at <= $${invoiceParamCount}`;
      invoiceParams.push(date_to);
    }

    const invoiceResult = await pool.query(invoiceQuery, invoiceParams);

    const revenue = parseFloat(revenueResult.rows[0].total_revenue);
    const cost = parseFloat(costResult.rows[0].total_cost);
    const profit = revenue - cost;
    const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

    res.json({
      total_revenue: revenue,
      total_cost: cost,
      gross_profit: profit,
      profit_margin: Math.round(margin * 100) / 100,
      total_invoiced: parseFloat(invoiceResult.rows[0].total_invoiced),
      total_collected: parseFloat(invoiceResult.rows[0].total_collected),
      outstanding: parseFloat(invoiceResult.rows[0].total_invoiced) - parseFloat(invoiceResult.rows[0].total_collected),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch profit/loss report' });
  }
});

export default router;
