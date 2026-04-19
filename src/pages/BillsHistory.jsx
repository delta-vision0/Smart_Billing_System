import React, { useState, useEffect, useRef } from 'react';
import {
  Card, Table, Typography, Tag, Button, Space, Modal,
  Spin, message, Divider, Input, Statistic, Row, Col
} from 'antd';
import { FileText, Printer, Search, RefreshCw, Receipt, Download } from 'lucide-react';

const { Title, Text } = Typography;

/* ─── Print style (same as Billing) ─────────────────────────────────────── */
const PRINT_STYLE = `
@media print {
  body * { visibility: hidden !important; }
  #printable-receipt, #printable-receipt * { visibility: visible !important; }
  #printable-receipt {
    position: fixed !important;
    inset: 0;
    width: 80mm;
    margin: 0 auto;
    font-family: 'Courier New', monospace;
    font-size: 12px;
    color: #000;
    background: #fff;
    padding: 12px;
    box-shadow: none !important;
  }
}`;

const BillsHistory = () => {
  const [bills, setBills] = useState([]);
  const [filteredBills, setFilteredBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBill, setSelectedBill] = useState(null);
  const [loadingBill, setLoadingBill] = useState(false);
  const [searchText, setSearchText] = useState('');

  /* inject print CSS once */
  useEffect(() => {
    if (!document.getElementById('receipt-print-style')) {
      const style = document.createElement('style');
      style.id = 'receipt-print-style';
      style.innerHTML = PRINT_STYLE;
      document.head.appendChild(style);
    }
  }, []);

  useEffect(() => { fetchBills(); }, []);

  const fetchBills = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/sales');
      if (!res.ok) throw new Error();
      const data = await res.json();
      setBills(data);
      setFilteredBills(data);
    } catch {
      message.error('Could not load bills. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  const openBill = async (id) => {
    setLoadingBill(true);
    try {
      const res = await fetch(`http://localhost:5000/api/sales/${id}`);
      if (!res.ok) throw new Error();
      setSelectedBill(await res.json());
    } catch {
      message.error('Could not load bill details.');
    } finally {
      setLoadingBill(false);
    }
  };

  const handleSearch = (val) => {
    setSearchText(val);
    const lower = val.toLowerCase();
    setFilteredBills(
      bills.filter(
        (b) =>
          String(b.id).includes(lower) ||
          new Date(b.created_at).toLocaleString('en-IN').toLowerCase().includes(lower)
      )
    );
  };

  const subtotalFromBill = (bill) =>
    bill.items.reduce((s, i) => s + parseFloat(i.price) * i.quantity, 0);

  const totalSales = bills.reduce((s, b) => s + parseFloat(b.total_amount || 0), 0);

  const columns = [
    {
      title: 'Bill #',
      dataIndex: 'id',
      key: 'id',
      width: 90,
      render: (id) => (
        <Tag color="blue" style={{ fontWeight: 700, fontSize: 13 }}>#{id}</Tag>
      ),
    },
    {
      title: 'Date & Time',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (dt) => {
        const d = new Date(dt);
        return (
          <div>
            <div style={{ fontWeight: 500 }}>{d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
            <div style={{ color: '#94a3b8', fontSize: 12 }}>{d.toLocaleTimeString('en-IN')}</div>
          </div>
        );
      },
    },
    {
      title: 'Items',
      dataIndex: 'item_count',
      key: 'item_count',
      width: 80,
      render: (n) => <Text>{n} item{n !== 1 ? 's' : ''}</Text>,
    },
    {
      render: (t) => <Text type="secondary">₹{parseFloat(t).toFixed(2)}</Text>,
    },
    {
      title: 'Total',
      dataIndex: 'total_amount',
      key: 'total_amount',
      render: (t) => <Text strong style={{ color: '#4f46e5', fontSize: 15 }}>₹{parseFloat(t).toFixed(2)}</Text>,
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, r) => (
        <Space>
          <Button
            type="primary"
            size="small"
            icon={<FileText size={14} />}
            onClick={() => openBill(r.id)}
            style={{ borderRadius: 6 }}
          >
            View
          </Button>
          <Button
            size="small"
            icon={<Download size={14} />}
            href={`http://localhost:5000/api/sales/${r.id}/pdf`}
            target="_blank"
            style={{ borderRadius: 6 }}
          >
            PDF
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      {/* ── Stats bar ── */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={12} sm={8} md={6}>
          <Card bordered={false} style={{ borderRadius: 12, background: 'linear-gradient(135deg,#4f46e5,#7c3aed)', color: '#fff' }}>
            <Statistic
              title={<span style={{ color: 'rgba(255,255,255,0.8)' }}>Total Bills</span>}
              value={bills.length}
              valueStyle={{ color: '#fff', fontWeight: 700 }}
              prefix={<Receipt size={20} color="#fff" style={{ marginRight: 6 }} />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={8} md={6}>
          <Card bordered={false} style={{ borderRadius: 12, background: 'linear-gradient(135deg,#059669,#10b981)', color: '#fff' }}>
            <Statistic
              title={<span style={{ color: 'rgba(255,255,255,0.8)' }}>Total Revenue</span>}
              value={totalSales.toFixed(2)}
              prefix={<span style={{ color: '#fff', marginRight: 4 }}>₹</span>}
              valueStyle={{ color: '#fff', fontWeight: 700 }}
            />
          </Card>
        </Col>
      </Row>

      {/* ── Table ── */}
      <Card bordered={false} style={{ borderRadius: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <Title level={4} style={{ margin: 0 }}>Bills History</Title>
          <Space>
            <Input
              placeholder="Search bill # or date..."
              prefix={<Search size={15} color="#94a3b8" />}
              style={{ width: 240, borderRadius: 8 }}
              value={searchText}
              allowClear
              onChange={(e) => handleSearch(e.target.value)}
            />
            <Button icon={<RefreshCw size={15} />} onClick={fetchBills}>Refresh</Button>
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={filteredBills}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 15, showSizeChanger: false }}
          locale={{ emptyText: 'No bills found. Complete a sale from the Billing page to see history here.' }}
        />
      </Card>

      {/* ── Bill Detail Modal ── */}
      <Modal
        title={
          selectedBill
            ? <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Printer size={18} color="#4f46e5" />
                <span>Bill #{selectedBill.id}</span>
              </div>
            : 'Loading...'
        }
        open={!!selectedBill || loadingBill}
        onCancel={() => setSelectedBill(null)}
        width={480}
        footer={
          selectedBill
            ? [
                <Button key="close" onClick={() => setSelectedBill(null)}>Close</Button>,
                <Button
                  key="download"
                  icon={<Download size={16} />}
                  href={`http://localhost:5000/api/sales/${selectedBill.id}/pdf`}
                  target="_blank"
                >
                  Download PDF
                </Button>,
                <Button key="print" type="primary" icon={<Printer size={16} />} onClick={() => window.print()}>
                  Print
                </Button>,
              ]
            : null
        }
        destroyOnClose
      >
        {loadingBill && !selectedBill ? (
          <div style={{ textAlign: 'center', padding: 40 }}><Spin size="large" /></div>
        ) : selectedBill ? (
          <div
            id="printable-receipt"
            style={{ fontFamily: "'Courier New', monospace", fontSize: 13, color: '#111', padding: '8px 4px', lineHeight: 1.6 }}
          >
            {/* Header */}
            <div style={{ textAlign: 'center', marginBottom: 8 }}>
              <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: 1 }}>🏪 Smart Retail</div>
              <div style={{ fontSize: 11, color: '#555' }}>123 Retail Avenue, City Center</div>
              <div style={{ fontSize: 11, color: '#555' }}>Tel: +91-9876543210</div>
            </div>

            <div style={{ borderTop: '1px dashed #999', borderBottom: '1px dashed #999', padding: '4px 0', margin: '8px 0', fontSize: 11 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Bill No: <strong>#{selectedBill.id}</strong></span>
                <span>{new Date(selectedBill.created_at).toLocaleDateString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Cashier: Admin</span>
                <span>{new Date(selectedBill.created_at).toLocaleTimeString('en-IN')}</span>
              </div>
            </div>

            {/* Items */}
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12, marginBottom: 4 }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #ccc' }}>
                  <th style={{ textAlign: 'left', paddingBottom: 4 }}>Item</th>
                  <th style={{ textAlign: 'center', paddingBottom: 4 }}>Qty</th>
                  <th style={{ textAlign: 'right', paddingBottom: 4 }}>Rate</th>
                  <th style={{ textAlign: 'right', paddingBottom: 4 }}>Amt</th>
                </tr>
              </thead>
              <tbody>
                {selectedBill.items.map((item, idx) => (
                  <tr key={idx} style={{ borderBottom: idx < selectedBill.items.length - 1 ? '1px dotted #ddd' : 'none' }}>
                    <td style={{ paddingTop: 4, paddingBottom: 4 }}>{item.name}</td>
                    <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                    <td style={{ textAlign: 'right' }}>₹{parseFloat(item.price).toFixed(2)}</td>
                    <td style={{ textAlign: 'right' }}>₹{(parseFloat(item.price) * item.quantity).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals */}
            <div style={{ borderTop: '1px dashed #999', paddingTop: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                <span>Subtotal (MRP)</span>
                <span>₹{subtotalFromBill(selectedBill).toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2, color: '#555', fontSize: 11 }}>
                <span>Incl. GST Component</span>
                <span>₹{parseFloat(selectedBill.tax_amount).toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 15, borderTop: '1px dashed #999', paddingTop: 6, marginTop: 4 }}>
                <span>TOTAL</span>
                <span>₹{parseFloat(selectedBill.total_amount).toFixed(2)}</span>
              </div>
            </div>

            {/* Footer */}
            <div style={{ textAlign: 'center', marginTop: 12, fontSize: 11, color: '#555' }}>
              <div>★ Thank you for shopping with us! ★</div>
              <div>All prices are MRP inclusive of all taxes.</div>
              <div style={{ marginTop: 4, fontWeight: 700, fontSize: 12 }}>*** SAVED DIGITALLY ***</div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
};

export default BillsHistory;


