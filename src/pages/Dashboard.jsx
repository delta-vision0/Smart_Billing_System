import React, { useState, useEffect } from 'react';
import { Row, Col, Card, Statistic, Typography, Table, Tag, Button, Spin, message } from 'antd';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, AlertTriangle, Activity, TrendingDown, Receipt } from 'lucide-react';

const { Title, Text } = Typography;

const Dashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/dashboard');
      if (!res.ok) throw new Error();
      const result = await res.json();
      setData(result);
    } catch (err) {
      message.error('Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
        <Spin size="large" tip="Loading dashboard metrics..." />
      </div>
    );
  }

  return (
    <div>
      <Row gutter={[24, 24]}>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="card-hover-effect" style={{ borderRadius: 12 }}>
            <Statistic
              title={<span style={{ fontWeight: 500, color: '#64748b' }}>Total Revenue</span>}
              value={data.total_sales}
              precision={2}
              valueStyle={{ color: '#0f172a', fontWeight: 600 }}
              prefix={<span style={{ color: '#4f46e5', marginRight: 8, fontSize: 18 }}>₹</span>}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="card-hover-effect" style={{ borderRadius: 12 }}>
            <Statistic
              title={<span style={{ fontWeight: 500, color: '#64748b' }}>Top Selling</span>}
              value={data.top_products[0]?.name || 'N/A'}
              valueStyle={{ color: '#0f172a', fontWeight: 600, fontSize: 18 }}
              prefix={<TrendingUp size={20} color="#10b981" style={{ marginRight: 8 }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="card-hover-effect" style={{ borderRadius: 12 }}>
            <Statistic
              title={<span style={{ fontWeight: 500, color: '#64748b' }}>Low Stock Items</span>}
              value={data.low_stock_count}
              valueStyle={{ color: '#ef4444', fontWeight: 600 }}
              prefix={<AlertTriangle size={20} color="#ef4444" style={{ marginRight: 8 }} />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card bordered={false} className="card-hover-effect" style={{ borderRadius: 12 }}>
            <Statistic
              title={<span style={{ fontWeight: 500, color: '#64748b' }}>Top Customer Demand</span>}
              value={data.top_demand}
              valueStyle={{ color: '#0f172a', fontWeight: 600, fontSize: 18 }}
              prefix={<Activity size={20} color="#f59e0b" style={{ marginRight: 8 }} />}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
        <Col xs={24} lg={16}>
          <Card 
            title={<Title level={5} style={{ margin: 0 }}>Sales Overview (Last 7 Days)</Title>} 
            bordered={false}
            style={{ borderRadius: 12, height: '100%' }}
            extra={<Button size="small" icon={<Receipt size={14} />} onClick={fetchDashboardData}>Refresh</Button>}
          >
            <div style={{ height: 350, width: '100%' }}>
              <ResponsiveContainer>
                <LineChart data={data.weekly_sales} margin={{ top: 20, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b' }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b' }} dx={-10} />
                  <RechartsTooltip 
                    contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                    formatter={(val) => [`₹${parseFloat(val).toFixed(2)}`, 'Sales']}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="sales" 
                    stroke="#4f46e5" 
                    strokeWidth={3}
                    dot={{ r: 4, strokeWidth: 2 }}
                    activeDot={{ r: 6, strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card 
            title={<Title level={5} style={{ margin: 0 }}>🔥 Top Products</Title>} 
            bordered={false}
            style={{ borderRadius: 12, height: '100%', marginBottom: 24 }}
          >
            <div style={{ height: 300, width: '100%' }}>
              <ResponsiveContainer>
                <BarChart data={data.top_products} layout="vertical" margin={{ top: 0, right: 30, left: 20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                  <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: '#64748b' }} />
                  <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fill: '#64748b' }} width={80} />
                  <RechartsTooltip 
                    cursor={{ fill: '#f1f5f9' }}
                    contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Bar dataKey="sales" fill="#10b981" radius={[0, 4, 4, 0]} barSize={16} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
      </Row>

      <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
        <Col xs={24} lg={12}>
          <Card 
            title={<div style={{display: 'flex', alignItems: 'center', gap: 8}}><TrendingDown size={18} color="#ef4444"/> <Title level={5} style={{ margin: 0 }}>❌ Low Selling Products</Title></div>}
            bordered={false}
            style={{ borderRadius: 12 }}
          >
            <Table 
              dataSource={data.low_selling} 
              pagination={false} 
              size="small"
              columns={[
                { title: 'Product', dataIndex: 'name', key: 'name', render: t => <Text strong>{t}</Text> },
                { title: 'Sold', dataIndex: 'sales', key: 'sales', render: s => s || 0 },
                { title: 'In Stock', dataIndex: 'stock', key: 'stock' },
                { title: 'Status', dataIndex: 'status', key: 'status', render: s => <Tag color={s === 'Dead Stock' ? 'error' : 'warning'}>{s}</Tag> }
              ]}
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
           <Card 
            title={<div style={{display: 'flex', alignItems: 'center', gap: 8}}><AlertTriangle size={18} color="#f59e0b"/> <Title level={5} style={{ margin: 0 }}>⚠️ Low Stock Alerts</Title></div>}
            bordered={false}
            style={{ borderRadius: 12 }}
          >
            <Table 
              dataSource={data.low_stock_items} 
              pagination={false} 
              size="small"
              columns={[
                { title: 'Product', dataIndex: 'name', key: 'name', render: t => <Text strong>{t}</Text> },
                { title: 'Remaining', dataIndex: 'stock', key: 'stock', render: stock => <Text type="danger" strong>{stock} units</Text> },
                { title: 'Action', key: 'action', render: () => <Button type="link" size="small" href="/inventory">Restock</Button> }
              ]}
              locale={{ emptyText: 'All products are well-stocked!' }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;


