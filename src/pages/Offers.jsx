import React, { useState, useEffect } from 'react';
import {
  Card, Table, Button, Modal, Form, Input, Select, InputNumber,
  Radio, DatePicker, Tag, Space, Typography, Switch, message,
  Popconfirm, Tooltip, Badge, Row, Col, Statistic
} from 'antd';
import { Plus, Tag as TagIcon, Percent, Gift, Trash2, Edit, Zap, Clock } from 'lucide-react';
import dayjs from 'dayjs';

const { Title, Text } = Typography;
const { Option } = Select;

const OFFER_LABELS = {
  b1g1:       { label: 'Buy 1 Get 1 Free', color: 'purple', icon: <Gift size={12} /> },
  percent_off: { label: '% Discount',       color: 'blue',   icon: <Percent size={12} /> },
  amount_off:  { label: 'Flat Discount',    color: 'green',  icon: <TagIcon size={12} /> },
};

const API = 'http://localhost:5000';

const Offers = () => {
  const [offers, setOffers]       = useState([]);
  const [products, setProducts]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing]     = useState(null);
  const [form]                    = Form.useForm();
  const [offerType, setOfferType] = useState('percent_off');
  const [durationType, setDurationType] = useState('days');

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [o, p] = await Promise.all([
        fetch(`${API}/api/offers`).then(r => r.json()),
        fetch(`${API}/api/products`).then(r => r.json()),
      ]);
      setOffers(o);
      setProducts(p);
    } catch { message.error('Cannot reach backend.'); }
    finally { setLoading(false); }
  };

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({ start_date: dayjs(), duration_type: 'days', duration_value: 7 });
    setOfferType('percent_off');
    setDurationType('days');
    setModalOpen(true);
  };

  const openEdit = (record) => {
    setEditing(record);
    setOfferType(record.offer_type);
    setDurationType(record.end_date ? 'days' : 'manual');
    form.setFieldsValue({
      name: record.name,
      product_id: record.product_id,
      offer_type: record.offer_type,
      value: record.value,
      description: record.description,
      start_date: dayjs(record.start_date),
      duration_type: record.end_date ? 'days' : 'manual',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (values) => {
    const payload = {
      ...values,
      start_date: values.start_date.format('YYYY-MM-DD'),
      value: values.value || 0,
    };
    try {
      if (editing) {
        await fetch(`${API}/api/offers/${editing.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: payload.name, value: payload.value, description: payload.description }),
        });
        message.success('Offer updated!');
      } else {
        const res = await fetch(`${API}/api/offers`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error((await res.json()).error);
        message.success('Offer created!');
      }
      setModalOpen(false);
      fetchAll();
    } catch (e) { message.error(e.message || 'Failed to save offer.'); }
  };

  const toggleActive = async (id, current) => {
    await fetch(`${API}/api/offers/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_active: current ? 0 : 1 }),
    });
    fetchAll();
  };

  const deleteOffer = async (id) => {
    await fetch(`${API}/api/offers/${id}`, { method: 'DELETE' });
    message.success('Offer removed.');
    fetchAll();
  };

  const getStatus = (o) => {
    if (!o.is_active) return { label: 'Paused', color: 'default' };
    if (o.end_date && dayjs(o.end_date).isBefore(dayjs(), 'day')) return { label: 'Expired', color: 'error' };
    if (o.end_date && dayjs(o.end_date).diff(dayjs(), 'day') <= 3) return { label: 'Expiring Soon', color: 'warning' };
    return { label: 'Active', color: 'success' };
  };

  const activeCount  = offers.filter(o => getStatus(o).label === 'Active').length;
  const expiringCount = offers.filter(o => getStatus(o).label === 'Expiring Soon').length;

  const columns = [
    {
      title: 'Offer Name', dataIndex: 'name', key: 'name',
      render: (t, r) => (
        <div>
          <Text strong>{t}</Text>
          {r.description && <div><Text type="secondary" style={{ fontSize: 12 }}>{r.description}</Text></div>}
        </div>
      ),
    },
    {
      title: 'Product', dataIndex: 'product_name', key: 'product_name',
      render: (n) => n ? <Tag color="cyan">{n}</Tag> : <Tag>All Products</Tag>,
    },
    {
      title: 'Type', dataIndex: 'offer_type', key: 'offer_type',
      render: (t, r) => {
        const o = OFFER_LABELS[t];
        return (
          <Space>
            <Tag color={o.color} icon={o.icon}>{o.label}</Tag>
            {t !== 'b1g1' && <Text strong style={{ color: '#4f46e5' }}>{t === 'percent_off' ? `${r.value}%` : `₹${parseFloat(r.value).toFixed(2)}`} off</Text>}
          </Space>
        );
      },
    },
    {
      title: 'Duration', key: 'duration',
      render: (_, r) => (
        <div style={{ fontSize: 12 }}>
          <div>From: {dayjs(r.start_date).format('DD MMM YYYY')}</div>
          <div style={{ color: r.end_date && dayjs(r.end_date).diff(dayjs(), 'day') <= 3 ? '#f59e0b' : '#94a3b8' }}>
            {r.end_date ? `Until: ${dayjs(r.end_date).format('DD MMM YYYY')}` : 'Manual (no expiry)'}
          </div>
        </div>
      ),
    },
    {
      title: 'Status', key: 'status',
      render: (_, r) => {
        const s = getStatus(r);
        return <Badge status={s.color === 'success' ? 'success' : s.color === 'warning' ? 'warning' : s.color === 'error' ? 'error' : 'default'} text={s.label} />;
      },
    },
    {
      title: 'Active', key: 'toggle',
      render: (_, r) => (
        <Switch
          checked={!!r.is_active && getStatus(r).label !== 'Expired'}
          disabled={getStatus(r).label === 'Expired'}
          onChange={() => toggleActive(r.id, r.is_active)}
          size="small"
        />
      ),
    },
    {
      title: 'Actions', key: 'actions',
      render: (_, r) => (
        <Space>
          <Tooltip title="Edit"><Button size="small" icon={<Edit size={14} />} onClick={() => openEdit(r)} /></Tooltip>
          <Popconfirm title="Delete this offer?" onConfirm={() => deleteOffer(r.id)} okText="Yes" cancelText="No">
            <Button size="small" danger icon={<Trash2 size={14} />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      {/* Stats */}
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={12} sm={6}>
          <Card bordered={false} style={{ borderRadius: 12, background: 'linear-gradient(135deg,#4f46e5,#7c3aed)' }}>
            <Statistic title={<span style={{ color: 'rgba(255,255,255,.8)' }}>Total Offers</span>} value={offers.length} valueStyle={{ color: '#fff', fontWeight: 700 }} prefix={<TagIcon size={18} color="#fff" style={{ marginRight: 6 }} />} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card bordered={false} style={{ borderRadius: 12, background: 'linear-gradient(135deg,#059669,#10b981)' }}>
            <Statistic title={<span style={{ color: 'rgba(255,255,255,.8)' }}>Active Now</span>} value={activeCount} valueStyle={{ color: '#fff', fontWeight: 700 }} prefix={<Zap size={18} color="#fff" style={{ marginRight: 6 }} />} />
          </Card>
        </Col>
        {expiringCount > 0 && (
          <Col xs={12} sm={6}>
            <Card bordered={false} style={{ borderRadius: 12, background: 'linear-gradient(135deg,#d97706,#f59e0b)' }}>
              <Statistic title={<span style={{ color: 'rgba(255,255,255,.8)' }}>Expiring in 3 days</span>} value={expiringCount} valueStyle={{ color: '#fff', fontWeight: 700 }} prefix={<Clock size={18} color="#fff" style={{ marginRight: 6 }} />} />
            </Card>
          </Col>
        )}
      </Row>

      <Card bordered={false} style={{ borderRadius: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <Title level={4} style={{ margin: 0 }}>Offers & Promotions</Title>
          <Button type="primary" icon={<Plus size={16} />} onClick={openCreate} style={{ borderRadius: 8 }}>New Offer</Button>
        </div>

        <Table columns={columns} dataSource={offers} rowKey="id" loading={loading}
          locale={{ emptyText: 'No offers yet. Create one to start discounting!' }}
          pagination={{ pageSize: 10 }} />
      </Card>

      {/* Create / Edit Modal */}
      <Modal
        title={editing ? 'Edit Offer' : 'Create New Offer'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        footer={null}
        width={560}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit} style={{ marginTop: 16 }}>
          <Form.Item name="name" label="Offer Name" rules={[{ required: true }]}>
            <Input placeholder="e.g. B1G1 Ice Cream, Summer Sale 50% Off" />
          </Form.Item>

          {!editing && (
            <Form.Item name="product_id" label="Apply To Product" rules={[{ required: true, message: 'Select a product' }]}>
              <Select showSearch placeholder="Select product" optionFilterProp="children">
                {products.map(p => <Option key={p.id} value={p.id}>{p.name}</Option>)}
              </Select>
            </Form.Item>
          )}

          <Form.Item name="offer_type" label="Offer Type" rules={[{ required: true }]} initialValue="percent_off">
            <Radio.Group onChange={e => setOfferType(e.target.value)} buttonStyle="solid">
              <Radio.Button value="b1g1"><Gift size={14} style={{ marginRight: 4 }} />Buy 1 Get 1</Radio.Button>
              <Radio.Button value="percent_off"><Percent size={14} style={{ marginRight: 4 }} />% Off</Radio.Button>
              <Radio.Button value="amount_off"><TagIcon size={14} style={{ marginRight: 4 }} />Flat Amount Off</Radio.Button>
            </Radio.Group>
          </Form.Item>

          {offerType !== 'b1g1' && (
            <Form.Item name="value" label={offerType === 'percent_off' ? 'Discount %' : 'Discount Amount (₹)'} rules={[{ required: true }]}>
              <InputNumber min={0} max={offerType === 'percent_off' ? 100 : undefined} style={{ width: '100%' }}
                addonAfter={offerType === 'percent_off' ? '%' : '₹'}
                placeholder={offerType === 'percent_off' ? '50' : '10.00'} />
            </Form.Item>
          )}

          <Form.Item name="description" label="Description (optional)">
            <Input.TextArea rows={2} placeholder="e.g. Flat 50% off on all sugar products this week" />
          </Form.Item>

          {!editing && <>
            <Form.Item name="start_date" label="Start Date" rules={[{ required: true }]}>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>

            <Form.Item name="duration_type" label="How long should this offer last?" initialValue="days">
              <Radio.Group onChange={e => setDurationType(e.target.value)} buttonStyle="solid">
                <Radio.Button value="days">N Days</Radio.Button>
                <Radio.Button value="months">N Months</Radio.Button>
                <Radio.Button value="manual">Manual (I'll stop it)</Radio.Button>
              </Radio.Group>
            </Form.Item>

            {durationType !== 'manual' && (
              <Form.Item name="duration_value" label={durationType === 'days' ? 'Number of Days' : 'Number of Months'} rules={[{ required: true }]}>
                <InputNumber min={1} style={{ width: '100%' }} />
              </Form.Item>
            )}
          </>}

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="primary" htmlType="submit">Save Offer</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Offers;


