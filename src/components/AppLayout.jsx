import React, { useState } from 'react';
import { Layout, Menu, Typography, Avatar, Dropdown, Space, Button } from 'antd';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Receipt, 
  PackageSearch, 
  MessageSquareWarning,
  User,
  LogOut,
  Bell,
  Store,
  History,
  Tag
} from 'lucide-react';

const { Header, Sider, Content } = Layout;
const { Title } = Typography;

const AppLayout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    {
      key: '/dashboard',
      icon: <LayoutDashboard size={18} />,
      label: 'Dashboard',
    },
    {
      key: '/billing',
      icon: <Receipt size={18} />,
      label: 'Billing',
    },
    {
      key: '/inventory',
      icon: <PackageSearch size={18} />,
      label: 'Inventory',
    },
    {
      key: '/demand',
      icon: <MessageSquareWarning size={18} />,
      label: 'Demand Entry',
    },
    {
      key: '/bills',
      icon: <History size={18} />,
      label: 'Bills History',
    },
    {
      key: '/offers',
      icon: <Tag size={18} />,
      label: 'Offers & Promos',
    },
  ];

  const userMenuItems = [
    {
      key: 'profile',
      icon: <User size={16} />,
      label: 'My Profile',
    },
    {
      key: 'logout',
      icon: <LogOut size={16} />,
      label: 'Logout',
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider 
        collapsible 
        collapsed={collapsed} 
        onCollapse={(value) => setCollapsed(value)}
        theme="light"
        width={240}
        style={{
          boxShadow: '2px 0 8px 0 rgba(29,35,41,.05)',
          zIndex: 10
        }}
      >
        <div style={{ 
          height: 64, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: collapsed ? 'center' : 'flex-start',
          padding: collapsed ? '0' : '0 24px',
          borderBottom: '1px solid #f0f0f0',
          overflow: 'hidden'
        }}>
          <Store color="#4f46e5" size={28} />
          {!collapsed && (
            <Title level={4} style={{ margin: '0 0 0 12px', color: '#4f46e5', whiteSpace: 'nowrap' }}>
              Smart Retail
            </Title>
          )}
        </div>
        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{ borderRight: 0, padding: '16px 8px' }}
        />
      </Sider>
      
      <Layout>
        <Header style={{ 
          background: '#fff', 
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxShadow: '0 1px 4px rgba(0,21,41,.08)',
          zIndex: 9
        }}>
          <div>
            <Title level={4} style={{ margin: 0, fontWeight: 600 }}>
              {menuItems.find(item => item.key === location.pathname)?.label || 'Smart Retail'}
            </Title>
          </div>
          <Space size="large">
            <Button type="text" icon={<Bell size={20} />} shape="circle" />
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <Space style={{ cursor: 'pointer' }}>
                <Avatar style={{ backgroundColor: '#4f46e5' }} icon={<User size={18} />} />
                <span style={{ fontWeight: 500 }}>Admin User</span>
              </Space>
            </Dropdown>
          </Space>
        </Header>
        
        <Content style={{ 
          margin: '24px 24px', 
          minHeight: 280,
          background: 'transparent'
        }}>
          <div className="page-container">
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
};

export default AppLayout;


