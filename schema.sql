CREATE DATABASE IF NOT EXISTS smart_retail_db;
USE smart_retail_db;

CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    barcode VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(100),
    price DECIMAL(10, 2) NOT NULL,
    stock INT NOT NULL DEFAULT 0,
    status VARCHAR(50) DEFAULT 'In Stock'
);

CREATE TABLE IF NOT EXISTS sales (
    id INT AUTO_INCREMENT PRIMARY KEY,
    total_amount DECIMAL(10, 2) NOT NULL,
    tax_amount DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sale_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sale_id INT NOT NULL,
    product_id INT NOT NULL,
    quantity INT NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS demands (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    count INT DEFAULT 1,
    customer_note TEXT,
    last_requested DATE,
    status VARCHAR(50) DEFAULT 'Pending'
);

-- Insert some dummy data
INSERT IGNORE INTO products (barcode, name, category, price, stock, status) VALUES 
('890100100', 'Wireless Earbuds', 'Electronics', 129.99, 45, 'In Stock'),
('890100101', 'Smart Watch', 'Electronics', 199.50, 8, 'Low Stock'),
('890100102', 'Phone Case', 'Accessories', 19.99, 150, 'In Stock'),
('890100103', 'Power Bank', 'Accessories', 49.99, 30, 'In Stock'),
('890100104', 'Screen Protector', 'Accessories', 9.99, 200, 'In Stock'),
('890100105', 'USB-C Cable', 'Accessories', 14.99, 5, 'Low Stock'),
('890100106', 'Bluetooth Speaker', 'Electronics', 89.99, 0, 'Out of Stock');

INSERT IGNORE INTO demands (name, count, last_requested, status) VALUES 
('AirPods Pro Case', 15, '2026-04-18', 'Sourcing'),
('USB-C to HDMI Adapter', 8, '2026-04-17', 'Pending'),
('Laptop Stand', 5, '2026-04-15', 'Pending'),
('Ergonomic Mouse', 3, '2026-04-14', 'Pending');
