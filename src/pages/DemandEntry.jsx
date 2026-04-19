import React, { useState } from 'react';
import { Row, Col, Card, Form, Input, Button, Table, Typography, Tag, message } from 'antd';
import { Send, ArrowUpRight } from 'lucide-react';

const { Title, Text } = Typography;

const initialDemands = [
  { id: '1', name: 'AirPods Pro Case', count: 15, lastRequested: '2026-04-18', status: 'Sourcing' },
  { id: '2', name: 'USB-C to HDMI Adapter', count: 8, lastRequested: '2026-04-17', status: 'Pending' },
  { id: '3', name: 'Laptop Stand', count: 5, lastRequested: '2026-04-15', status: 'Pending' },
  { id: '4', name: 'Ergonomic Mouse', count: 3, lastRequested: '2026-04-14', status: 'Pending' },
];

const DemandEntry = () => {
  const [form] = Form.useForm();
  const [demands, setDemands] = useState(initialDemands);

  const onFinish = (values) => {
    const existingIndex = demands.findIndex(d => d.name.toLowerCase() === values.productName.toLowerCase());
    
    if (existingIndex >= 0) {
      const newDemands = [...demands];
      newDemands[existingIndex].count += 1;
      newDemands[existingIndex].lastRequested = new Date().toISOString().split('T')[0];
      setDemands(newDemands);
      message.success(`Demand updated for $\{values.productName}`);
    } else {
      const newDemand = {
        id: Date.now().toString(),
        name: values.productName,
        count: 1,
        lastRequested: new Date().toISOString().split('T')[0],
        status: 'Pending'
      };
      setDemands([newDemand, ...demands]);
      message.success(`Demand recorded for $\{values.productName}`);
    }
    form.resetFields();
  };

  const columns = [
    {
      title: 'Product Name',
      dataIndex: 'name',
      key: 'name',
      render: (text) => <Text strong>{text}</Text>,
    },
    {
      title: 'Demand Count',
      dataIndex: 'count',
      key: 'count',
      render: (count) => (
        <Tag color={count > 10 ? 'red' : count > 5 ? 'orange' : 'blue'} style={{ borderRadius: 12, padding: '2px 10px' }}>
          {count} requests
        </Tag>
      ),
      sorter: (a, b) => a.count - b.count,
      defaultSortOrder: 'descend',
    },
    {
      title: 'Last Requested',
      dataIndex: 'lastRequested',
      key: 'lastRequested',
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={status === 'Sourcing' ? 'processing' : 'default'}>
          {status}
        </Tag>
      )
    }
  ];

  return (
    <Row gutter={[24, 24]}>
      <Col xs={24} md={8}>
        <Card bordered={false} style={{ borderRadius: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 24, gap: 12 }}>
            <div style={{ background: '#eef2ff', padding: 8, borderRadius: 8, display: 'flex' }}>
              <ArrowUpRight color="#4f46e5" size={24} />
            </div>
            <div>
              <Title level={4} style={{ margin: 0 }}>Record Unmet Demand</Title>
              <Text type="secondary">Product requested but out of stock</Text>
            </div>
          </div>

          <Form
            form={form}
            layout="vertical"
            onFinish={onFinish}
            autoComplete="off"
          >
            <Form.Item
              name="productName"
              label="Product Name"
              rules={[{ required: true, message: 'Please enter the product name!' }]}
            >
              <Input placeholder="e.g. Organic Almond Milk" size="large" />
            </Form.Item>

            <Form.Item
              name="customerNote"
              label="Customer Note / Preference (Optional)"
            >
              <Input.TextArea placeholder="Any specific brand or variant?" rows={3} />
            </Form.Item>

            <Form.Item style={{ marginBottom: 0 }}>
              <Button type="primary" htmlType="submit" size="large" block icon={<Send size={18} />}>
                Record Demand
              </Button>
            </Form.Item>
          </Form>
        </Card>
      </Col>

      <Col xs={24} md={16}>
        <Card bordered={false} style={{ borderRadius: 12, height: '100%' }}>
          <Title level={4} style={{ marginBottom: 24 }}>High Demand Products (Missing Inventory)</Title>
          <Table 
            columns={columns} 
            dataSource={demands} 
            rowKey="id"
            pagination={{ pageSize: 8 }}
          />
        </Card>
      </Col>
    </Row>
  );
};

export default DemandEntry;


