const db = require('./db');

async function migrate() {
  console.log('Running migrations...');

  await db.query(`
    CREATE TABLE IF NOT EXISTS offers (
      id INT AUTO_INCREMENT PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      product_id INT DEFAULT NULL,
      offer_type ENUM('b1g1','percent_off','amount_off') NOT NULL,
      value DECIMAL(10,2) DEFAULT 0,
      description TEXT,
      start_date DATE NOT NULL,
      end_date DATE DEFAULT NULL,
      is_active TINYINT(1) DEFAULT 1,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_offer_prod FOREIGN KEY (product_id)
        REFERENCES products(id) ON DELETE CASCADE
    )
  `);
  console.log('✓ offers table ready');

  await db.query(`
    CREATE TABLE IF NOT EXISTS settings (
      \`key\` VARCHAR(100) PRIMARY KEY,
      \`value\` VARCHAR(255) NOT NULL
    )
  `);
  await db.query(`INSERT IGNORE INTO settings (\`key\`, \`value\`) VALUES ('tax_rate', '8')`);
  console.log('✓ settings table ready');

  console.log('All migrations complete!');
  process.exit(0);
}

migrate().catch(err => { console.error('Migration failed:', err.message); process.exit(1); });
