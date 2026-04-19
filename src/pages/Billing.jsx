import React, { useState, useEffect, useRef } from 'react';
import {
  Row, Col, Card, AutoComplete, Input, Table, Button,
  Typography, Space, Divider, message, Modal, Tag, Spin,
  InputNumber, Tooltip, Popover
} from 'antd';
import { Search, Plus, Trash2, CreditCard, ScanLine, Printer, Percent, Tag as TagIcon } from 'lucide-react';

const { Title, Text } = Typography;
const API = 'http://localhost:5000';

const PRINT_STYLE = `
@media print {
  body * { visibility: hidden !important; }
  #printable-receipt, #printable-receipt * { visibility: visible !important; }
  #printable-receipt {
    position: fixed !important; inset: 0; width: 80mm; margin: 0 auto;
    font-family: 'Courier New', monospace; font-size: 12px;
    color: #000; background: #fff; padding: 12px; box-shadow: none !important;
  }
}`;

/* ── Offer calculation helpers ─────────────────────────── */
function applyOffer(item, activeOffers) {
  const offer = activeOffers.find(o => String(o.product_id) === String(item.id));
  const original = parseFloat(item.price) * item.quantity;
  if (!offer) return { ...item, original, effectiveTotal: original, savings: 0, offer: null };
  let effectiveTotal = original;
  if (offer.offer_type === 'b1g1')        effectiveTotal = Math.ceil(item.quantity / 2) * parseFloat(item.price);
  if (offer.offer_type === 'percent_off') effectiveTotal = original * (1 - offer.value / 100);
  if (offer.offer_type === 'amount_off')  effectiveTotal = Math.max(0, original - parseFloat(offer.value));
  return { ...item, original, effectiveTotal, savings: original - effectiveTotal, offer };
}

const Billing = () => {
  const [productDatabase, setProductDatabase] = useState([]);
  const [activeOffers, setActiveOffers]       = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [searchValue, setSearchValue]         = useState('');
  const [suggestions, setSuggestions]         = useState([]);
  const [cart, setCart]                       = useState([]);
  const [taxRate, setTaxRate]                 = useState(18);  // GST — inclusive in MRP
  const [cartDiscount, setCartDiscount]       = useState({ type: 'percent', value: 0 });
  const [discountPopover, setDiscountPopover] = useState(false);
  const [isReceiptModalVisible, setIsReceiptModalVisible] = useState(false);
  const [savingSale, setSavingSale]           = useState(false);
  const [savedBillId, setSavedBillId]         = useState(null);
  const [saleTimestamp, setSaleTimestamp]     = useState(null);
  const inputRef         = useRef(null);
  const justSelectedRef  = useRef(false);
  const dropdownOpenRef  = useRef(false);

  useEffect(() => {
    if (!document.getElementById('receipt-print-style')) {
      const s = document.createElement('style');
      s.id = 'receipt-print-style'; s.innerHTML = PRINT_STYLE;
      document.head.appendChild(s);
    }
  }, []);

  useEffect(() => { fetchAll(); }, []);
  useEffect(() => { setTimeout(() => inputRef.current?.focus(), 100); }, []);

  const fetchAll = async () => {
    setLoadingProducts(true);
    try {
      const [prod, offers, settings] = await Promise.all([
        fetch(`${API}/api/products`).then(r => r.json()),
        fetch(`${API}/api/offers/active`).then(r => r.json()),
        fetch(`${API}/api/settings`).then(r => r.json()),
      ]);
      setProductDatabase(prod);
      setActiveOffers(offers);
      if (settings.tax_rate) setTaxRate(parseFloat(settings.tax_rate));
    } catch { message.error('Could not load data. Is the backend running?'); }
    finally { setLoadingProducts(false); }
  };

  /* ── Autocomplete ── */
  const handleSearchChange = (value) => {
    setSearchValue(value);
    if (!value.trim()) { setSuggestions([]); return; }
    const lower = value.toLowerCase();

    // AUTOMATIC SCANNER DETECTION:
    const exactMatch = productDatabase.find(p => p.barcode === value.trim());
    if (exactMatch && value.trim().length >= 3) { // Ensure it's a real barcode, not just a single character match
      addToCart(exactMatch);
      setSearchValue('');
      setSuggestions([]);
      setTimeout(() => inputRef.current?.focus(), 50);
      return;
    }

    const matches = productDatabase.filter(p =>
      p.name.toLowerCase().includes(lower) || (p.barcode && p.barcode.toLowerCase().includes(lower))
    );
    setSuggestions(matches.map(p => {
      const offer = activeOffers.find(o => String(o.product_id) === String(p.id));
      return {
        value: p.name,
        label: (
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>
              <strong>{p.name}</strong>
              <span style={{ color: '#94a3b8', fontSize: 12, marginLeft: 8 }}>#{p.barcode}</span>
              {offer && <Tag color="gold" style={{ marginLeft: 6, fontSize: 10 }}>🏷 {offer.name}</Tag>}
            </span>
            <span style={{ color: '#4f46e5', fontWeight: 600 }}>
              $\{parseFloat(p.price).toFixed(2)}
              <Tag color={p.stock > 10 ? 'success' : p.stock > 0 ? 'warning' : 'error'} style={{ marginLeft: 8, fontSize: 11 }}>
                {p.stock} left
              </Tag>
            </span>
          </div>
        ),
        product: p,
      };
    }));
  };

  const handleSelect = (value, option) => {
    justSelectedRef.current = true;
    setTimeout(() => { justSelectedRef.current = false; }, 150);
    if (option?.product) {
      addToCart(option.product);
      setSearchValue(''); setSuggestions([]);
      setTimeout(() => inputRef.current?.focus(), 10);
      return;
    }
    handleScan(value);
  };

  const handleScan = (value) => {
    if (justSelectedRef.current || dropdownOpenRef.current) return;
    if (!value.trim()) return;
    const lower = value.trim().toLowerCase();
    const product =
      productDatabase.find(p => p.barcode === value.trim() || String(p.id) === value.trim()) ||
      productDatabase.find(p => p.name.toLowerCase() === lower) ||
      productDatabase.find(p => p.name.toLowerCase().includes(lower));
    if (product) {
      addToCart(product);
      setSearchValue(''); setSuggestions([]);
      setTimeout(() => inputRef.current?.focus(), 10);
    } else {
      message.error('Product not found! Try selecting from the dropdown suggestions.');
    }
  };

  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(i => i.id === product.id);
      if (existing) return prev.map(i => i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      return [...prev, { ...product, quantity: 1 }];
    });
    message.success(`${product.name} added to cart`);
  };

  const removeFromCart = (id) => setCart(prev => prev.filter(i => i.id !== id));
  const updateQuantity = (id, qty) => {
    if (qty < 1) return;
    setCart(prev => prev.map(i => i.id === id ? { ...i, quantity: qty } : i));
  };

  /* ── Enriched cart (with offer discounts applied) ── */
  const enrichedCart = cart.map(item => applyOffer(item, activeOffers));

  /* ── Totals (MRP-inclusive: tax is NOT added on top) ── */
  const itemsOriginal   = enrichedCart.reduce((s, i) => s + i.original, 0);
  const offerSavings    = enrichedCart.reduce((s, i) => s + i.savings, 0);
  const afterOffers     = itemsOriginal - offerSavings;
  const cartDiscountAmt = cartDiscount.value > 0
    ? cartDiscount.type === 'percent'
      ? afterOffers * (cartDiscount.value / 100)
      : Math.min(cartDiscount.value, afterOffers)
    : 0;
  const grandTotal  = afterOffers - cartDiscountAmt;           // MRP already includes GST
  const taxAmt      = grandTotal * taxRate / (100 + taxRate);  // GST component within MRP (informational)
  const totalSavings = offerSavings + cartDiscountAmt;

  /* ── Save sale ── */
  const generateReceipt = async () => {
    setSavingSale(true);
    try {
      const res = await fetch(`${API}/api/sales`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: enrichedCart.map(i => ({ id: i.id, quantity: i.quantity, price: (i.effectiveTotal / i.quantity) })),
          total_amount: grandTotal,
          tax_amount: taxAmt,
        }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setSavedBillId(data.saleId);
      setSaleTimestamp(new Date());
      setIsReceiptModalVisible(true);
      fetchAll();
    } catch { message.error('Could not save sale. Please try again.'); }
    finally { setSavingSale(false); }
  };

  const closeAndClear = () => {
    setIsReceiptModalVisible(false);
    setCart([]); setSavedBillId(null); setSaleTimestamp(null);
    setCartDiscount({ type: 'percent', value: 0 });
    setTimeout(() => inputRef.current?.focus(), 200);
  };

  /* ── Cart table columns ── */
  const columns = [
    {
      title: 'Product', dataIndex: 'name', key: 'name',
      render: (t, r) => {
        const enriched = enrichedCart.find(i => i.id === r.id);
        return (
          <div>
            <Text strong>{t}</Text>
            {enriched?.offer && <Tag color="gold" style={{ display: 'block', marginTop: 2, fontSize: 10 }}>🏷 {enriched.offer.name}</Tag>}
          </div>
        );
      },
    },
    { title: 'Barcode', dataIndex: 'barcode', key: 'barcode', render: t => <Text type="secondary">{t}</Text> },
    { title: 'MRP', dataIndex: 'price', key: 'price', render: p => `₹${parseFloat(p).toFixed(2)}` },
    {
      title: 'Qty', key: 'quantity',
      render: (_, r) => (
        <Space>
          <Button size="small" onClick={() => updateQuantity(r.id, r.quantity - 1)}>-</Button>
          <Text style={{ width: 20, textAlign: 'center', display: 'inline-block' }}>{r.quantity}</Text>
          <Button size="small" onClick={() => updateQuantity(r.id, r.quantity + 1)}>+</Button>
        </Space>
      ),
    },
    {
      title: 'Total', key: 'total',
      render: (_, r) => {
        const enriched = enrichedCart.find(i => i.id === r.id);
        return (
          <div>
            {enriched?.savings > 0 && (
            <Text delete type="secondary" style={{ fontSize: 11, display: 'block' }}>₹{enriched.original.toFixed(2)}</Text>
            )}
            <Text strong style={{ color: '#4f46e5' }}>₹{enriched?.effectiveTotal.toFixed(2)}</Text>
            {enriched?.savings > 0 && <Text type="success" style={{ fontSize: 11, display: 'block' }}>-₹{enriched.savings.toFixed(2)} saved</Text>}
          </div>
        );
      },
    },
    {
      title: '', key: 'action',
      render: (_, r) => <Button type="text" danger icon={<Trash2 size={18} />} onClick={() => removeFromCart(r.id)} />,
    },
  ];

  /* ── Discount popover form ── */
  const discountContent = (
    <div style={{ width: 240 }}>
      <Text strong>Cart Discount</Text>
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <Button size="small" type={cartDiscount.type === 'percent' ? 'primary' : 'default'} onClick={() => setCartDiscount(d => ({ ...d, type: 'percent' }))}>%</Button>
        <Button size="small" type={cartDiscount.type === 'amount' ? 'primary' : 'default'} onClick={() => setCartDiscount(d => ({ ...d, type: 'amount' }))}>₹</Button>
        <InputNumber
          size="small" min={0} value={cartDiscount.value} style={{ flex: 1 }}
          addonAfter={cartDiscount.type === 'percent' ? '%' : '₹'}
          onChange={v => setCartDiscount(d => ({ ...d, value: v || 0 }))}
        />
      </div>
      <Button size="small" block style={{ marginTop: 8 }} onClick={() => { setCartDiscount({ type: 'percent', value: 0 }); setDiscountPopover(false); }}>Remove Discount</Button>
    </div>
  );

  return (
    <div>
      <Row gutter={[24, 24]}>
        {/* ── Left: POS ── */}
        <Col xs={24} lg={16}>
          <Card bordered={false} style={{ borderRadius: 12, minHeight: 'calc(100vh - 120px)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <Title level={4} style={{ margin: 0 }}>Point of Sale (Billing)</Title>
              <Space>
                {loadingProducts && <Spin size="small" />}
                {activeOffers.length > 0 && <Tag color="gold">🏷 {activeOffers.length} offer{activeOffers.length > 1 ? 's' : ''} active</Tag>}
                <Tag color="blue" icon={<ScanLine size={14} />}>Ready to Scan</Tag>
              </Space>
            </div>

            <AutoComplete
              style={{ width: '100%', marginBottom: 24 }}
              options={suggestions} value={searchValue}
              onChange={handleSearchChange} onSelect={handleSelect}
              onDropdownVisibleChange={open => { dropdownOpenRef.current = open; }}
              dropdownMatchSelectWidth
              notFoundContent={searchValue.trim() ? <span style={{ color: '#94a3b8', padding: '4px 12px', display: 'block' }}>No matching products</span> : null}
            >
              <Input
                ref={inputRef} size="large"
                placeholder="Scan barcode or type product name to search..."
                prefix={<ScanLine size={18} color="#94a3b8" style={{ marginRight: 8 }} />}
                suffix={<Button type="primary" icon={<Search size={16} />} onClick={() => handleScan(searchValue)} style={{ marginRight: -7 }}>Search / Scan</Button>}
                onPressEnter={() => handleScan(searchValue)}
                allowClear
              />
            </AutoComplete>

            <Table columns={columns} dataSource={cart} rowKey="id" pagination={false}
              locale={{ emptyText: 'Cart is empty. Scan barcodes or search to add products.' }}
            />
          </Card>
        </Col>

        {/* ── Right: Summary ── */}
        <Col xs={24} lg={8}>
          <Card bordered={false} style={{ borderRadius: 12, background: '#fafafa' }}>
            <Title level={4}>Order Summary</Title>
            <Divider style={{ margin: '16px 0' }} />

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text type="secondary">Items Subtotal</Text>
              <Text strong>₹{itemsOriginal.toFixed(2)}</Text>
            </div>

            {offerSavings > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text style={{ color: '#10b981' }}>🏷 Offer Savings</Text>
                <Text strong style={{ color: '#10b981' }}>-₹{offerSavings.toFixed(2)}</Text>
              </div>
            )}

            {cartDiscountAmt > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <Text style={{ color: '#10b981' }}>🎟 Cart Discount {cartDiscount.type === 'percent' ? `(${cartDiscount.value}%)` : ''}</Text>
                <Text strong style={{ color: '#10b981' }}>-₹{cartDiscountAmt.toFixed(2)}</Text>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <Text type="secondary">Incl. GST</Text>
              <Space>
                <InputNumber
                  size="small" min={0} max={100} value={taxRate}
                  formatter={v => `${v}%`} parser={v => v.replace('%', '')}
                  onChange={v => setTaxRate(v || 0)}
                  style={{ width: 70 }}
                />
                <Text type="secondary" style={{ fontSize: 12 }}>₹{taxAmt.toFixed(2)} incl.</Text>
              </Space>
            </div>

            <Divider style={{ margin: '12px 0' }} />

            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 20, alignItems: 'center' }}>
              <Text strong style={{ fontSize: 18 }}>Total</Text>
              <div style={{ textAlign: 'right' }}>
                <Title level={3} style={{ margin: 0, color: '#4f46e5' }}>₹{grandTotal.toFixed(2)}</Title>
                {totalSavings > 0 && <Text type="success" style={{ fontSize: 12 }}>You save ₹{totalSavings.toFixed(2)}</Text>}
              </div>
            </div>

            <Popover content={discountContent} title={null} open={discountPopover} onOpenChange={setDiscountPopover} trigger="click" placement="topLeft">
              <Button block icon={<Percent size={15} />} style={{ marginBottom: 10, borderRadius: 8, borderStyle: cartDiscountAmt > 0 ? 'solid' : 'dashed', color: cartDiscountAmt > 0 ? '#10b981' : undefined, borderColor: cartDiscountAmt > 0 ? '#10b981' : undefined }}>
                {cartDiscountAmt > 0 ? `Discount Applied: -₹${cartDiscountAmt.toFixed(2)}` : 'Add Cart Discount'}
              </Button>
            </Popover>

            <Button type="primary" size="large" block icon={<CreditCard size={18} />}
              style={{ marginBottom: 12, height: 48, borderRadius: 8 }}
              disabled={cart.length === 0} loading={savingSale} onClick={generateReceipt}>
              Generate Bill & Preview
            </Button>
            <Button block danger size="large" style={{ borderRadius: 8 }} disabled={cart.length === 0}
              onClick={() => { setCart([]); setCartDiscount({ type: 'percent', value: 0 }); }}>
              Clear Cart
            </Button>
          </Card>

          <Card bordered={false} style={{ borderRadius: 12, marginTop: 24 }}>
            <Title level={5}>Quick Add</Title>
            {loadingProducts ? <Spin size="small" /> : (
              <Space wrap>
                {productDatabase.slice(0, 3).map(p => (
                  <Button key={p.id} onClick={() => addToCart(p)} size="small" icon={<Plus size={14} />}>{p.name}</Button>
                ))}
              </Space>
            )}
          </Card>
        </Col>
      </Row>

      {/* ── Receipt Modal ── */}
      <Modal
        title={<div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Printer size={18} color="#4f46e5" /><span>Bill Preview — #{savedBillId}</span></div>}
        open={isReceiptModalVisible} onCancel={closeAndClear} width={480} destroyOnClose={false}
        footer={[
          <Button key="close" onClick={closeAndClear}>Close & New Bill</Button>,
          <Button key="print" type="primary" icon={<Printer size={16} />} onClick={() => window.print()}>Print / Save as PDF</Button>,
        ]}
      >
        <div id="printable-receipt" style={{ fontFamily: "'Courier New', monospace", fontSize: 13, color: '#111', padding: '8px 4px', lineHeight: 1.6 }}>
          <div style={{ textAlign: 'center', marginBottom: 8 }}>
            <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: 1 }}>🏪 Smart Retail</div>
            <div style={{ fontSize: 11, color: '#555' }}>123 Retail Avenue, City Center</div>
            <div style={{ fontSize: 11, color: '#555' }}>Tel: +91-9876543210</div>
          </div>
          <div style={{ borderTop: '1px dashed #999', borderBottom: '1px dashed #999', padding: '4px 0', margin: '8px 0', fontSize: 11 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Bill No: <strong>#{savedBillId}</strong></span>
              <span>{saleTimestamp?.toLocaleDateString('en-IN')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Cashier: Admin</span><span>{saleTimestamp?.toLocaleTimeString('en-IN')}</span>
            </div>
          </div>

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
              {enrichedCart.map((item, idx) => (
                <tr key={item.id} style={{ borderBottom: idx < enrichedCart.length - 1 ? '1px dotted #ddd' : 'none' }}>
                  <td style={{ paddingTop: 4, paddingBottom: 2 }}>
                    {item.name}
                    {item.offer && <div style={{ fontSize: 10, color: '#888' }}>({item.offer.name})</div>}
                  </td>
                  <td style={{ textAlign: 'center' }}>{item.quantity}</td>
                  <td style={{ textAlign: 'right' }}>₹{parseFloat(item.price).toFixed(2)}</td>
                  <td style={{ textAlign: 'right' }}>
                    {item.savings > 0 && <div style={{ textDecoration: 'line-through', color: '#aaa', fontSize: 10 }}>₹{item.original.toFixed(2)}</div>}
                    ₹{item.effectiveTotal.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div style={{ borderTop: '1px dashed #999', paddingTop: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}><span>Subtotal (MRP)</span><span>₹{itemsOriginal.toFixed(2)}</span></div>
            {offerSavings > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2, color: '#059669' }}><span>Offer Savings</span><span>-₹{offerSavings.toFixed(2)}</span></div>}
            {cartDiscountAmt > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2, color: '#059669' }}><span>Cart Discount</span><span>-₹{cartDiscountAmt.toFixed(2)}</span></div>}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2, color: '#555', fontSize: 11 }}><span>Incl. GST @ {taxRate}%</span><span>₹{taxAmt.toFixed(2)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 15, borderTop: '1px dashed #999', paddingTop: 6, marginTop: 4 }}>
              <span>TOTAL</span><span>₹{grandTotal.toFixed(2)}</span>
            </div>
            {totalSavings > 0 && <div style={{ textAlign: 'center', color: '#059669', marginTop: 4, fontSize: 12 }}>You saved ₹{totalSavings.toFixed(2)}!</div>}
          </div>

          <div style={{ textAlign: 'center', marginTop: 12, fontSize: 11, color: '#555' }}>
            <div>★ Thank you for shopping with us! ★</div>
            <div>All prices are MRP inclusive of all taxes.</div>
            <div style={{ marginTop: 4, fontWeight: 700, fontSize: 12 }}>*** SAVED DIGITALLY ***</div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Billing;


