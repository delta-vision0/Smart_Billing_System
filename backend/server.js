const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const db = require('./db');
const { generateBillPDF, BILLS_DIR } = require('./billGenerator');

const app = express();
app.use(cors());
app.use(express.json());

// Serve saved PDF bills as static files
app.use('/bills', express.static(BILLS_DIR));

// 1. Get all products (Inventory)
app.get('/api/products', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM products');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add new product
app.post('/api/products', async (req, res) => {
  const { barcode, name, category, price, stock } = req.body;
  try {
    await db.query(
      'INSERT INTO products (barcode, name, category, price, stock) VALUES (?, ?, ?, ?, ?)',
      [barcode, name, category, price, stock]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update product
app.put('/api/products/:id', async (req, res) => {
  const { barcode, name, category, price, stock } = req.body;
  try {
    await db.query(
      'UPDATE products SET barcode = ?, name = ?, category = ?, price = ?, stock = ? WHERE id = ?',
      [barcode, name, category, price, stock, req.params.id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete product
app.delete('/api/products/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Process sale (Billing)
app.post('/api/sales', async (req, res) => {
  const { items, total_amount, tax_amount } = req.body;
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    
    // Insert sale
    const [saleResult] = await connection.query(
      'INSERT INTO sales (total_amount, tax_amount) VALUES (?, ?)',
      [total_amount, tax_amount]
    );
    const saleId = saleResult.insertId;

    // Insert items & reduce stock
    for (let item of items) {
      await connection.query(
        'INSERT INTO sale_items (sale_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
        [saleId, item.id, item.quantity, item.price]
      );
      
      // Update stock
      await connection.query(
        'UPDATE products SET stock = GREATEST(stock - ?, 0) WHERE id = ?',
        [item.quantity, item.id]
      );
      
      // Update status dynamically based on new stock
      await connection.query(
        `UPDATE products 
         SET status = CASE 
           WHEN stock = 0 THEN 'Out of Stock' 
           WHEN stock < 10 THEN 'Low Stock' 
           ELSE 'In Stock' 
         END 
         WHERE id = ?`,
        [item.id]
      );
    }
    
    await connection.commit();

    // ── Auto-generate & save PDF receipt ────────────────────────
    // Fetch item details needed for the receipt
    const [saleItems] = await db.query(
      `SELECT si.quantity, si.price, p.name, p.barcode
       FROM sale_items si
       JOIN products p ON p.id = si.product_id
       WHERE si.sale_id = ?`,
      [saleId]
    );
    // Fire-and-forget — don't block the HTTP response
    generateBillPDF({
      id: saleId,
      created_at: new Date(),
      total_amount,
      tax_amount,
      items: saleItems,
    }).then((filePath) => {
      console.log(`[PDF] Bill #${saleId} saved → ${filePath}`);
    }).catch((err) => {
      console.error(`[PDF] Failed to save bill #${saleId}:`, err.message);
    });

    res.json({ success: true, saleId });
  } catch (err) {
    await connection.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    connection.release();
  }
});

// Get all past bills (sales history)
app.get('/api/sales', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT s.id, s.total_amount, s.tax_amount, s.created_at,
              COUNT(si.id) as item_count
       FROM sales s
       LEFT JOIN sale_items si ON si.sale_id = s.id
       GROUP BY s.id
       ORDER BY s.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get a single bill with its items
app.get('/api/sales/:id', async (req, res) => {
  try {
    const [sale] = await db.query('SELECT * FROM sales WHERE id = ?', [req.params.id]);
    if (!sale.length) return res.status(404).json({ error: 'Bill not found' });

    const [items] = await db.query(
      `SELECT si.quantity, si.price, p.name, p.barcode
       FROM sale_items si
       JOIN products p ON p.id = si.product_id
       WHERE si.sale_id = ?`,
      [req.params.id]
    );
    res.json({ ...sale[0], items });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Download saved PDF for a bill (or re-generate if missing)
app.get('/api/sales/:id/pdf', async (req, res) => {
  const id = req.params.id;
  const filePath = path.join(BILLS_DIR, `bill_${id}.pdf`);
  try {
    // Re-generate if file was somehow deleted
    if (!fs.existsSync(filePath)) {
      const [sale] = await db.query('SELECT * FROM sales WHERE id = ?', [id]);
      if (!sale.length) return res.status(404).json({ error: 'Bill not found' });
      const [items] = await db.query(
        `SELECT si.quantity, si.price, p.name, p.barcode
         FROM sale_items si JOIN products p ON p.id = si.product_id
         WHERE si.sale_id = ?`,
        [id]
      );
      await generateBillPDF({ ...sale[0], items });
    }
    res.download(filePath, `bill_${id}.pdf`);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ═══════════════════════════════════════════════════════
// OFFERS
// ═══════════════════════════════════════════════════════

// Get all offers (with product name)
app.get('/api/offers', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT o.*, p.name AS product_name
      FROM offers o
      LEFT JOIN products p ON p.id = o.product_id
      ORDER BY o.created_at DESC
    `);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Get only currently active offers
app.get('/api/offers/active', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT o.*, p.name AS product_name
      FROM offers o
      LEFT JOIN products p ON p.id = o.product_id
      WHERE o.is_active = 1
        AND (o.end_date IS NULL OR o.end_date >= CURDATE())
    `);
    res.json(rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Create offer
app.post('/api/offers', async (req, res) => {
  const { name, product_id, offer_type, value, description, start_date, duration_type, duration_value } = req.body;
  try {
    let end_date = null;
    if (duration_type === 'days') {
      const d = new Date(start_date);
      d.setDate(d.getDate() + parseInt(duration_value));
      end_date = d.toISOString().split('T')[0];
    } else if (duration_type === 'months') {
      const d = new Date(start_date);
      d.setMonth(d.getMonth() + parseInt(duration_value));
      end_date = d.toISOString().split('T')[0];
    }
    await db.query(
      'INSERT INTO offers (name, product_id, offer_type, value, description, start_date, end_date) VALUES (?,?,?,?,?,?,?)',
      [name, product_id || null, offer_type, value || 0, description || '', start_date, end_date]
    );
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Toggle active / update offer
app.put('/api/offers/:id', async (req, res) => {
  const fields = [];
  const vals = [];
  const allowed = ['is_active', 'end_date', 'name', 'value', 'description'];
  for (const k of allowed) {
    if (req.body[k] !== undefined) { fields.push(`${k} = ?`); vals.push(req.body[k]); }
  }
  if (!fields.length) return res.status(400).json({ error: 'Nothing to update' });
  vals.push(req.params.id);
  try {
    await db.query(`UPDATE offers SET ${fields.join(', ')} WHERE id = ?`, vals);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Delete offer
app.delete('/api/offers/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM offers WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// ═══════════════════════════════════════════════════════
// SETTINGS
// ═══════════════════════════════════════════════════════

app.get('/api/settings', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM settings');
    const out = {};
    rows.forEach(r => { out[r.key] = r.value; });
    res.json(out);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/settings/:key', async (req, res) => {
  try {
    await db.query(
      'INSERT INTO settings (`key`, `value`) VALUES (?, ?) ON DUPLICATE KEY UPDATE `value` = ?',
      [req.params.key, req.body.value, req.body.value]
    );
    res.json({ success: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// 3. Get demands

app.get('/api/demands', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM demands ORDER BY count DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add or update demand
app.post('/api/demands', async (req, res) => {
  const { name, customer_note } = req.body;
  try {
    const [existing] = await db.query('SELECT * FROM demands WHERE name = ?', [name]);
    
    if (existing.length > 0) {
      await db.query(
        'UPDATE demands SET count = count + 1, last_requested = CURDATE() WHERE name = ?',
        [name]
      );
    } else {
      await db.query(
        'INSERT INTO demands (name, count, customer_note, last_requested) VALUES (?, 1, ?, CURDATE())',
        [name, customer_note]
      );
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Get Dashboard data
app.get('/api/dashboard', async (req, res) => {
  try {
    const [salesRes] = await db.query('SELECT SUM(total_amount) as total_sales FROM sales');
    const [lowStockRes] = await db.query('SELECT COUNT(*) as low_stock_count FROM products WHERE stock < 10');
    const [lowStockItems] = await db.query('SELECT id AS `key`, name, stock, status FROM products WHERE stock < 10 ORDER BY stock ASC');
    const [topDemand] = await db.query('SELECT name FROM demands ORDER BY count DESC LIMIT 1');

    // Sales Overview (last 7 days)
    const [weeklySales] = await db.query(`
      SELECT 
        DATE_FORMAT(created_at, '%a') as name, 
        SUM(total_amount) as sales
      FROM sales
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      GROUP BY DATE(created_at), name
      ORDER BY DATE(created_at) ASC
    `);

    // Top Selling Products
    const [topProducts] = await db.query(`
      SELECT p.name, SUM(si.quantity) as sales
      FROM sale_items si
      JOIN products p ON p.id = si.product_id
      GROUP BY p.id
      ORDER BY sales DESC
      LIMIT 5
    `);

    // Low Selling Products (Dead Stock / Slow Moving)
    const [lowSelling] = await db.query(`
      SELECT p.id as \`key\`, p.name, SUM(si.quantity) as sales, p.stock,
             IF(SUM(si.quantity) < 5, 'Dead Stock', 'Slow Moving') as status
      FROM products p
      LEFT JOIN sale_items si ON si.product_id = p.id
      GROUP BY p.id
      ORDER BY sales ASC
      LIMIT 5
    `);

    res.json({
      total_sales: salesRes[0].total_sales || 0,
      low_stock_count: lowStockRes[0].low_stock_count,
      low_stock_items: lowStockItems,
      top_demand: topDemand[0] ? topDemand[0].name : 'None',
      top_products: topProducts,
      weekly_sales: weeklySales,
      low_selling: lowSelling
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
