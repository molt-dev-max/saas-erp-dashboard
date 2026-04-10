import { Router } from 'express';
import pool from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/', authenticate, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    const { status, customer_id } = req.query;

    let query = `
      SELECT i.id, i.invoice_number, i.status, i.subtotal, i.tax, i.discount, i.total, i.due_date, i.created_at, i.updated_at,
             c.name as customer_name, c.email as customer_email,
             o.order_number
      FROM invoices i
      LEFT JOIN customers c ON i.customer_id = c.id
      LEFT JOIN orders o ON i.order_id = o.id
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 0;

    if (status) {
      paramCount++;
      query += ` AND i.status = $${paramCount}`;
      params.push(status);
    }

    if (customer_id) {
      paramCount++;
      query += ` AND i.customer_id = $${paramCount}`;
      params.push(customer_id);
    }

    query += ` ORDER BY i.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    const countQuery = `SELECT COUNT(*) FROM invoices i WHERE 1=1${status ? ` AND i.status = '${status}'` : ''}${customer_id ? ` AND i.customer_id = ${customer_id}` : ''}`;
    const countResult = await pool.query(countQuery);
    const total = parseInt(countResult.rows[0].count);

    res.json({
      invoices: result.rows,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch invoices' });
  }
});

router.get('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT i.*, c.name as customer_name, c.email as customer_email, c.phone as customer_phone, c.address as customer_address,
             o.order_number
      FROM invoices i
      LEFT JOIN customers c ON i.customer_id = c.id
      LEFT JOIN orders o ON i.order_id = o.id
      WHERE i.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch invoice' });
  }
});

router.post('/', authenticate, async (req, res) => {
  try {
    const { customer_id, order_id, subtotal, tax, discount, total, due_date } = req.body;

    if (!customer_id || !subtotal || !total) {
      return res.status(400).json({ error: 'Customer, subtotal, and total are required' });
    }

    const invoiceNumber = `INV-${Date.now()}`;

    const result = await pool.query(
      `INSERT INTO invoices (invoice_number, customer_id, order_id, subtotal, tax, discount, total, due_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [invoiceNumber, customer_id, order_id, subtotal, tax || 0, discount || 0, total, due_date]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create invoice' });
  }
});

router.put('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { customer_id, order_id, subtotal, tax, discount, total, due_date } = req.body;

    const result = await pool.query(
      `UPDATE invoices SET
        customer_id = COALESCE($1, customer_id),
        order_id = COALESCE($2, order_id),
        subtotal = COALESCE($3, subtotal),
        tax = COALESCE($4, tax),
        discount = COALESCE($5, discount),
        total = COALESCE($6, total),
        due_date = COALESCE($7, due_date),
        updated_at = CURRENT_TIMESTAMP
       WHERE id = $8 RETURNING *`,
      [customer_id, order_id, subtotal, tax, discount, total, due_date, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update invoice' });
  }
});

router.put('/:id/status', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['unpaid', 'partial', 'paid', 'overdue'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const result = await pool.query(
      'UPDATE invoices SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

router.delete('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query('DELETE FROM invoices WHERE id = $1', [id]);

    res.json({ message: 'Invoice deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to delete invoice' });
  }
});

export default router;
