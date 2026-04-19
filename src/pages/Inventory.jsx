import React, { useState, useEffect } from 'react';
import {
  Card, Table, Tag, Button, Input, Space, Typography,
  Badge, message, Modal, Form, InputNumber, Row, Col, Select
} from 'antd';
import { Plus, Search, Barcode } from 'lucide-react';

const { Title } = Typography;
const { Option } = Select;

const Inventory = () => {
  const [data, setData] = useState([]);
  const [initialData, setInitialData] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/products');
      if (!res.ok) throw new Error('Server error');
      const result = await res.json();
      setData(result);
      setInitialData(result);
    } catch (err) {
      message.error('Could not load products. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  const handleAddProduct = async (values) => {
    setSubmitting(true);
    try {
      const url = editingProduct 
        ? `http://localhost:5000/api/products/${editingProduct.id}`
        : 'http://localhost:5000/api/products';
      const method = editingProduct ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        message.success(`"${values.name}" ${editingProduct ? 'updated' : 'added'}!`);
        form.resetFields();
        setIsModalOpen(false);
        setEditingProduct(null);
        fetchProducts();
      } else {
        message.error(json.error || 'Failed to save product.');
      }
    } catch (err) {
      message.error('Cannot reach backend server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProduct = async (id) => {
    try {
      const res = await fetch(`http://localhost:5000/api/products/${id}`, { method: 'DELETE' });
      if (res.ok) {
        message.success('Product deleted.');
        fetchProducts();
      }
    } catch (err) {
      message.error('Failed to delete product.');
    }
  };

  const openEditModal = (record) => {
    setEditingProduct(record);
    form.setFieldsValue(record);
    setIsModalOpen(true);
  };

  const columns = [
    {
      title: 'Barcode',
      dataIndex: 'barcode',
      key: 'barcode',
      width: 160,
      render: (text) => (
        <Space size={6}>
          <Barcode size={15} color="#94a3b8" />
          <span style={{ fontFamily: 'monospace', color: '#64748b', fontSize: 13 }}>{text}</span>
        </Space>
      ),
    },
    {
      title: 'Product Name',
      dataIndex: 'name',
      key: 'name',
      render: (text) => <strong style={{ color: '#1e293b' }}>{text}</strong>,
    },
    {
      title: 'Category',
      dataIndex: 'category',
      key: 'category',
      render: (cat) => (
        <Tag color={cat === 'Electronics' ? 'blue' : cat === 'Accessories' ? 'purple' : 'cyan'}>
          {cat}
        </Tag>
      ),
    },
    {
      title: 'MRP',
      dataIndex: 'price',
      key: 'price',
      sorter: (a, b) => parseFloat(a.price) - parseFloat(b.price),
      render: (price) => `₹${parseFloat(price).toFixed(2)}`,
    },
    {
      title: 'Stock',
      dataIndex: 'stock',
      key: 'stock',
      sorter: (a, b) => a.stock - b.stock,
      render: (stock) => {
        const color = stock > 20 ? '#10b981' : stock > 0 ? '#f59e0b' : '#ef4444';
        return (
          <Space>
            <Badge color={color} />
            <span style={{ fontWeight: stock < 10 ? 700 : 400, color: stock < 10 ? '#ef4444' : '#1e293b' }}>
              {stock} units
            </span>
          </Space>
        );
      },
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (_, record) => {
        if (record.stock === 0) return <Tag color="error">Out of Stock</Tag>;
        if (record.stock < 10) return <Tag color="warning">Low Stock</Tag>;
        return <Tag color="success">In Stock</Tag>;
      },
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Button type="link" size="small" onClick={() => openEditModal(record)}>Edit</Button>
          <Button type="link" size="small" danger onClick={() => handleDeleteProduct(record.id)}>Delete</Button>
        </Space>
      ),
    },
  ];

  return (
    <>
      <Card bordered={false} style={{ borderRadius: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <Title level={4} style={{ margin: 0 }}>Inventory & Stock Management</Title>
          <Button
            type="primary"
            icon={<Plus size={16} />}
            style={{ borderRadius: 8, height: 40, paddingInline: 20 }}
            onClick={() => { setEditingProduct(null); form.resetFields(); setIsModalOpen(true); }}
          >
            Add Product
          </Button>
        </div>

        <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
          <Input
            placeholder="Search by name or barcode..."
            prefix={<Search size={15} color="#94a3b8" />}
            style={{ width: 320, borderRadius: 8 }}
            value={searchText}
            allowClear
            onChange={(e) => {
              const val = e.target.value.toLowerCase();
              setSearchText(e.target.value);
              setData(
                initialData.filter(
                  (item) =>
                    item.name.toLowerCase().includes(val) ||
                    (item.barcode && item.barcode.includes(val))
                )
              );
            }}
          />
          <Button onClick={fetchProducts}>Refresh</Button>
        </div>

        <Table
          columns={columns}
          dataSource={data}
          rowKey="id"
          loading={loading}
          pagination={{ pageSize: 10 }}
          rowClassName={(record) => (record.stock < 10 ? 'low-stock-row' : '')}
        />
      </Card>

      {/* ── Add Product Modal ── */}
      <Modal
        title={editingProduct ? "Edit Product" : "Add New Product"}
        open={isModalOpen}
        onCancel={() => { setIsModalOpen(false); form.resetFields(); setEditingProduct(null); }}
        footer={null}
        width={500}
        destroyOnClose
      >
        <Form form={form} layout="vertical" onFinish={handleAddProduct} style={{ marginTop: 16 }}>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="barcode"
                label="Barcode"
                rules={[{ required: true, message: 'Required' }]}
              >
                <Input placeholder="e.g. 890100108" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="category"
                label="Category"
                rules={[{ required: true, message: 'Required' }]}
              >
                <Select placeholder="Select category">
                  <Option value="Electronics">Electronics</Option>
                  <Option value="Accessories">Accessories</Option>
                  <Option value="Grocery">Grocery</Option>
                  <Option value="Other">Other</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="name"
            label="Product Name"
            rules={[{ required: true, message: 'Required' }]}
          >
            <Input placeholder="e.g. Bluetooth Headphones" />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="price"
                label="MRP (₹)"
                rules={[{ required: true, message: 'Required' }]}
              >
                <InputNumber style={{ width: '100%' }} min={0} step={0.01} precision={2} placeholder="0.00" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="stock"
                label="Initial Stock (units)"
                rules={[{ required: true, message: 'Required' }]}
              >
                <InputNumber style={{ width: '100%' }} min={0} placeholder="0" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => { setIsModalOpen(false); form.resetFields(); }}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={submitting}>
                Save Product
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default Inventory;


