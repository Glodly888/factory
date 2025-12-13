
import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'; // 若仍报错，请先执行：npm install react-router-dom @types/react-router-dom
import { AppProvider, useApp } from './context/AppContext';
import Layout from './components/Layout';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import CreateOrder from './pages/CreateOrder';
import OrderList from './pages/OrderList';
import OrderDetail from './pages/OrderDetail';
import Inventory from './pages/Inventory';
import ProductList from './pages/Admin/ProductList';
import ProductEditor from './pages/Admin/ProductEditor';
import SystemLogs from './pages/Admin/SystemLogs';
import Expenses from './pages/Admin/Expenses';
import VendorList from './pages/Admin/VendorList';
import UserManagement from './pages/Admin/UserManagement';
import { Role } from './types';

// Protected Route Wrapper
const ProtectedRoute: React.FC<{ children: React.ReactNode; requiredRole?: Role }> = ({ children, requiredRole }) => {
  const { currentUser } = useApp();
  if (!currentUser) return <Navigate to="/login" replace />;
  if (requiredRole && currentUser.role !== requiredRole && currentUser.role !== Role.ADMIN) {
     // Simple redirect if role doesn't match, though real app might show 403
     return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
      <Route path="/create-order" element={<ProtectedRoute requiredRole={Role.SALES}><CreateOrder /></ProtectedRoute>} />
      <Route path="/orders" element={<ProtectedRoute><OrderList /></ProtectedRoute>} />
      <Route path="/orders/:id" element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />
      <Route path="/inventory" element={<ProtectedRoute><Inventory /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><div className="p-10 text-center">个人中心功能开发中</div></ProtectedRoute>} />
      
      {/* Admin Routes */}
      <Route path="/admin/products" element={<ProtectedRoute requiredRole={Role.ADMIN}><ProductList /></ProtectedRoute>} />
      <Route path="/admin/products/:id" element={<ProtectedRoute requiredRole={Role.ADMIN}><ProductEditor /></ProtectedRoute>} />
      <Route path="/admin/vendors" element={<ProtectedRoute requiredRole={Role.ADMIN}><VendorList /></ProtectedRoute>} />
      <Route path="/admin/logs" element={<ProtectedRoute requiredRole={Role.ADMIN}><SystemLogs /></ProtectedRoute>} />
      <Route path="/admin/expenses" element={<ProtectedRoute requiredRole={Role.ADMIN}><Expenses /></ProtectedRoute>} />
      <Route path="/admin/users" element={<ProtectedRoute requiredRole={Role.ADMIN}><UserManagement /></ProtectedRoute>} />
    </Routes>
  );
}

const App: React.FC = () => {
  return (
    <AppProvider>
      <HashRouter>
        <Layout>
          <AppRoutes />
        </Layout>
      </HashRouter>
    </AppProvider>
  );
};

export default App;
