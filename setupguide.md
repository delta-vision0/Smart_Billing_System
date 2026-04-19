# 🏪 Smart Billing System - Setup Guide

This guide will help you get the **Smart Billing System** up and running on your new computer in just a few minutes.

---

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

1.  **Node.js** (v16 or higher) - [Download here](https://nodejs.org/)
2.  **MySQL Server** - [Download here](https://dev.mysql.com/downloads/installer/)

---

## 🛠️ Step 1: Database Setup

1.  Open your **MySQL Command Line Client** or **MySQL Workbench**.
2.  Log in and run the following command to create the database:
    ```sql
    CREATE DATABASE smart_retail_db;
    ```
3.  **Important**: If your MySQL password is NOT `manager`, update the credentials in `backend/db.js`:
    ```javascript
    // backend/db.js
    const pool = mysql.createPool({
      host: 'localhost',
      user: 'root',
      password: 'YOUR_PASSWORD_HERE', // Update this
      database: 'smart_retail_db',
      ...
    });
    ```

---

## 📦 Step 2: Install Dependencies

Open your terminal (CMD or PowerShell) in the project folder and run:

```bash
# Install all required packages
npm install
```

---

## 🚀 Step 3: Run the System

You need to start both the **Backend Server** and the **Frontend Interface**.

### 1. Initialize Tables (First time only)
Run this command once to create all the necessary tables (Products, Sales, Offers, etc.):
```bash
node backend/migrate.js
```

### 2. Start Backend Server
```bash
node backend/server.js
```
*(You should see: "Server running on port 5000")*

### 3. Start Frontend (Vite)
Open a **new terminal** and run:
```bash
npm run dev
```
*(You will see a link like `http://localhost:5173`. Open this in your browser!)*

---

## ✨ Key Features for New Users

*   **Inventory**: Add your products here first. Set the **MRP (inclusive of tax)**.
*   **Automatic Scanning**: In the Billing page, simply scan a barcode. It will automatically add the item to the cart—no need to press Enter!
*   **Offers & Promos**: Create B1G1 or percentage discounts that apply automatically during checkout.
*   **GST Billing**: Tax is calculated as an inclusive component of the MRP (Standard Indian Retail Model).
*   **Digital Receipts**: Every bill is saved as a PDF in the `/bills` folder automatically.

---

## 🆘 Troubleshooting

*   **"Unable to reach backend"**: Ensure you have started `node backend/server.js` in a separate terminal.
*   **Database connection fails**: Double-check your MySQL username/password in `backend/db.js`.
*   **Printer styling**: When printing, the system is optimized for **80mm Thermal Receipt Printers**.

---
*Created by Antigravity*
