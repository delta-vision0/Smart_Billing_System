import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ConfigProvider
        theme={{
          token: {
            colorPrimary: '#4f46e5', // Indigo 600
            borderRadius: 8,
            fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
            colorBgContainer: '#ffffff',
            colorBgLayout: '#f5f7fa',
          },
          components: {
            Layout: {
              siderBg: '#ffffff',
              headerBg: '#ffffff',
              headerPadding: '0 24px',
            },
            Card: {
              boxShadowTertiary: '0 4px 12px rgba(0,0,0,0.05)',
            },
            Table: {
              headerBg: '#f8fafc',
              headerColor: '#475569',
              borderRadius: 8,
            }
          }
        }}
      >
        <App />
      </ConfigProvider>
    </BrowserRouter>
  </React.StrictMode>,
);


