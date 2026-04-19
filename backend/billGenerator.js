const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const BILLS_DIR = path.join(__dirname, '..', 'bills');

// Ensure the bills/ folder exists
if (!fs.existsSync(BILLS_DIR)) {
  fs.mkdirSync(BILLS_DIR, { recursive: true });
}

/**
 * Generate a PDF receipt and save it to bills/bill_<id>.pdf
 * @param {object} saleData  - { id, created_at, total_amount, tax_amount, items[] }
 * @returns {string}         - Absolute path to the saved PDF
 */
function generateBillPDF(saleData) {
  return new Promise((resolve, reject) => {
    const { id, created_at, total_amount, tax_amount, items } = saleData;

    const filePath = path.join(BILLS_DIR, `bill_${id}.pdf`);
    const doc = new PDFDocument({
      size: [226, 800],   // ~80mm wide thermal roll
      margins: { top: 20, bottom: 20, left: 16, right: 16 },
      autoFirstPage: true,
    });

    const writeStream = fs.createWriteStream(filePath);
    doc.pipe(writeStream);

    const W = 194; // usable width (226 - 16*2)
    const date = new Date(created_at || Date.now());
    const dateStr = date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const timeStr = date.toLocaleTimeString('en-IN');

    // ── Header ──────────────────────────────────────────────────
    doc.font('Helvetica-Bold').fontSize(14).text('Smart Retail', { align: 'center' });
    doc.font('Helvetica').fontSize(7).text('123 Retail Avenue, City Center', { align: 'center' });
    doc.fontSize(7).text('Tel: +91-9876543210', { align: 'center' });

    dashedLine(doc, W);

    // ── Bill Info ────────────────────────────────────────────────
    doc.font('Helvetica').fontSize(8);
    twoCol(doc, W, `Bill No: #${id}`, dateStr);
    twoCol(doc, W, 'Cashier: Admin', timeStr);

    dashedLine(doc, W);

    // ── Column Headers ───────────────────────────────────────────
    doc.font('Helvetica-Bold').fontSize(8);
    doc.text('Item', doc.page.margins.left, doc.y, { continued: true, width: W * 0.44 });
    doc.text('Qty', { continued: true, width: W * 0.12, align: 'center' });
    doc.text('Rate', { continued: true, width: W * 0.2, align: 'right' });
    doc.text('Amt', { width: W * 0.24, align: 'right' });

    solidLine(doc, W);

    // ── Items ────────────────────────────────────────────────────
    doc.font('Helvetica').fontSize(8);
    const subtotal = items.reduce((s, i) => s + parseFloat(i.price) * i.quantity, 0);

    for (const item of items) {
      const amt = (parseFloat(item.price) * item.quantity).toFixed(2);
      const rate = parseFloat(item.price).toFixed(2);

      // name may wrap; measure height needed
      const nameHeight = doc.heightOfString(item.name, { width: W * 0.44 });
      const rowHeight = Math.max(nameHeight, 10) + 4;
      const rowY = doc.y;

      doc.text(item.name, doc.page.margins.left, rowY, { width: W * 0.44 });
      doc.text(String(item.quantity), doc.page.margins.left + W * 0.44, rowY, { width: W * 0.12, align: 'center' });
      doc.text(`Rs.${rate}`, doc.page.margins.left + W * 0.56, rowY, { width: W * 0.2, align: 'right' });
      doc.text(`Rs.${amt}`, doc.page.margins.left + W * 0.76, rowY, { width: W * 0.24, align: 'right' });

      doc.y = rowY + rowHeight;
    }

    dashedLine(doc, W);

    // ── Totals ───────────────────────────────────────────────────
    doc.font('Helvetica').fontSize(8);
    twoCol(doc, W, 'Subtotal (MRP)', `Rs.${subtotal.toFixed(2)}`);
    twoCol(doc, W, 'Incl. GST', `Rs.${parseFloat(tax_amount).toFixed(2)}`);

    solidLine(doc, W);

    doc.font('Helvetica-Bold').fontSize(10);
    twoCol(doc, W, 'TOTAL', `Rs.${parseFloat(total_amount).toFixed(2)}`);

    dashedLine(doc, W);

    // ── Footer ───────────────────────────────────────────────────
    doc.font('Helvetica').fontSize(7).text('Thank you for shopping with us!', { align: 'center' });
    doc.text('All prices are MRP inclusive of all taxes.', { align: 'center' });
    doc.moveDown(0.5);
    doc.font('Helvetica-Bold').fontSize(7).text('*** SAVED DIGITALLY ***', { align: 'center' });
    doc.moveDown(0.3);
    doc.font('Helvetica').fontSize(6).text(`Saved: bills/bill_${id}.pdf`, { align: 'center', color: '#888' });

    doc.end();

    writeStream.on('finish', () => resolve(filePath));
    writeStream.on('error', reject);
  });
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function dashedLine(doc, W) {
  doc.moveDown(0.3);
  doc.font('Helvetica').fontSize(7).text('- '.repeat(38), doc.page.margins.left, doc.y, { width: W });
  doc.moveDown(0.1);
}

function solidLine(doc, W) {
  doc.moveDown(0.3);
  const y = doc.y;
  doc.moveTo(doc.page.margins.left, y).lineTo(doc.page.margins.left + W, y).stroke();
  doc.moveDown(0.4);
}

function twoCol(doc, W, left, right) {
  const y = doc.y;
  doc.text(left, doc.page.margins.left, y, { continued: false, width: W * 0.6 });
  doc.text(right, doc.page.margins.left + W * 0.6, y, { width: W * 0.4, align: 'right' });
  doc.y = y + 14;
}

module.exports = { generateBillPDF, BILLS_DIR };
