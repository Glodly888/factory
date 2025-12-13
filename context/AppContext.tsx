
import React, { createContext, useContext, useState, useEffect } from 'react';
import { INITIAL_ORDERS, MOCK_INVENTORY, MOCK_USERS, PRODUCT_TEMPLATES, INITIAL_CUSTOMERS } from '../constants';
import { Order, User, InventoryItem, ProductTemplate, SystemLog, Vendor, VendorType } from '../types';

interface AppContextType {
  currentUser: User | null;
  login: (userId: string) => void;
  logout: () => void;
  orders: Order[];
  inventory: InventoryItem[];
  products: ProductTemplate[];
  customers: string[]; // Added customers list
  systemLogs: SystemLog[];
  addOrder: (order: Order) => void;
  updateOrder: (order: Order) => void;
  updateInventory: (id: string, change: number) => void;
  addInventoryItem: (item: InventoryItem) => void;
  editInventoryItem: (item: InventoryItem) => void;
  deleteInventoryItem: (id: string) => void;
  addProduct: (product: ProductTemplate) => void;
  updateProduct: (product: ProductTemplate) => void;
  deleteProduct: (id: string) => void;
  addCustomer: (name: string) => void; // Added addCustomer function
  vendors: Vendor[];
  addVendor: (vendor: Vendor) => void;
  updateVendor: (vendor: Vendor) => void;
  deleteVendor: (id: string) => void;
  users: User[];
  addUser: (user: User) => void;
  updateUser: (user: User) => void;
  deleteUser: (id: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const API_BASE = (import.meta as any).env?.VITE_API_BASE || '';
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const cached = localStorage.getItem('currentUser');
      return cached ? (JSON.parse(cached) as User) : null;
    } catch {
      return null;
    }
  });
  const persist = (key: string, value: unknown) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  };
  const loadCache = <T,>(key: string, fallback: T): T => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as T;
    } catch {}
    return fallback;
  };
  const [orders, setOrders] = useState<Order[]>(() => loadCache<Order[]>('orders', INITIAL_ORDERS));
  const [inventory, setInventory] = useState<InventoryItem[]>(() => loadCache<InventoryItem[]>('inventory', MOCK_INVENTORY));
  const [products, setProducts] = useState<ProductTemplate[]>(() => loadCache<ProductTemplate[]>('products', PRODUCT_TEMPLATES));
  const [customers, setCustomers] = useState<string[]>(() => loadCache<string[]>('customers', INITIAL_CUSTOMERS));
  const [vendors, setVendors] = useState<Vendor[]>(() => loadCache<Vendor[]>('vendors', []));
  const [users, setUsers] = useState<User[]>(() => loadCache<User[]>('users', MOCK_USERS));
  
  // Initialize with some mock logs
  const [systemLogs, setSystemLogs] = useState<SystemLog[]>([
    {
        id: 'log1',
        operatorId: 'u3',
        operatorName: '王五 (管理员)',
        action: 'UPDATE',
        targetType: 'SYSTEM',
        details: '初始化系统基础数据',
        timestamp: new Date(Date.now() - 86400000).toISOString()
    }
  ]);

  // Helper to add logs
  const logAction = (action: SystemLog['action'], targetType: SystemLog['targetType'], details: string) => {
    if (!currentUser) return;
    const newLog: SystemLog = {
      id: `log${Date.now()}`,
      operatorId: currentUser.id,
      operatorName: currentUser.name,
      action,
      targetType,
      details,
      timestamp: new Date().toISOString()
    };
    setSystemLogs(prev => [newLog, ...prev]);
  };

  const login = (userId: string) => {
    try {
      fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId })
      }).then(res => res.ok ? res.json() : null).then(data => {
        if (data) {
          setCurrentUser(data);
          try { localStorage.setItem('currentUser', JSON.stringify(data)); } catch {}
          return;
        }
        const user = MOCK_USERS.find(u => u.id === userId);
        if (user) {
          setCurrentUser(user);
          try { localStorage.setItem('currentUser', JSON.stringify(user)); } catch {}
        }
      }).catch(() => {
        const user = MOCK_USERS.find(u => u.id === userId);
        if (user) {
          setCurrentUser(user);
          try { localStorage.setItem('currentUser', JSON.stringify(user)); } catch {}
        }
      });
    } catch {
      const user = MOCK_USERS.find(u => u.id === userId);
      if (user) {
        setCurrentUser(user);
        try { localStorage.setItem('currentUser', JSON.stringify(user)); } catch {}
      }
    }
  };

  const logout = () => {
    setCurrentUser(null);
    try { localStorage.removeItem('currentUser'); } catch {}
  };

  const addOrder = (order: Order) => {
    setOrders(prev => {
      const next = [order, ...prev];
      persist('orders', next);
      return next;
    });
    logAction('CREATE', 'ORDER', `新建工单: ${order.orderNumber} (${order.customerName})`);
    try {
      fetch(`${API_BASE}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(order)
      }).then(res => res.ok ? res.json() : null).then(data => {
        if (data) {
          setOrders(prev => [data, ...prev.filter(o => o.id !== data.id)]);
        }
      }).catch(() => {});
    } catch {}
  };

  const updateOrder = (updatedOrder: Order) => {
    setOrders(prev => {
      const next = prev.map(o => o.id === updatedOrder.id ? updatedOrder : o);
      persist('orders', next);
      return next;
    });
    logAction('UPDATE', 'ORDER', `更新工单进度: ${updatedOrder.orderNumber} -> ${updatedOrder.status}`);
    try {
      fetch(`${API_BASE}/api/orders/${updatedOrder.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedOrder)
      }).catch(() => {});
    } catch {}
  };

  const updateInventory = (id: string, change: number) => {
    setInventory(prev => {
      const next = prev.map(item => item.id === id ? { ...item, stock: Math.max(0, item.stock + change) } : item);
      persist('inventory', next);
      return next;
    });
    try {
      const item = inventory.find(i => i.id === id);
      if (item) {
        const newStock = Math.max(0, item.stock + change);
        fetch(`${API_BASE}/api/inventory/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ stock: newStock })
        }).catch(() => {});
      }
    } catch {}
  };

  const addInventoryItem = (item: InventoryItem) => {
    setInventory(prev => {
      const next = [...prev, item];
      persist('inventory', next);
      return next;
    });
    const typeLabel = item.category === 'PARTS' ? '配件' : item.category === 'EQUIPMENT' ? '设备' : '材料';
    logAction('CREATE', 'INVENTORY', `新增${typeLabel}: ${item.name} (型号:${item.model || '-'})`);
  };

  const editInventoryItem = (updatedItem: InventoryItem) => {
    setInventory(prev => {
      const next = prev.map(item => item.id === updatedItem.id ? updatedItem : item);
      persist('inventory', next);
      return next;
    });
    logAction('UPDATE', 'INVENTORY', `编辑库存项: ${updatedItem.name}`);
  };

  const deleteInventoryItem = (id: string) => {
    const item = inventory.find(i => i.id === id);
    setInventory(prev => {
      const next = prev.filter(item => item.id !== id);
      persist('inventory', next);
      return next;
    });
    if (item) {
        logAction('DELETE', 'INVENTORY', `删除库存项: ${item.name}`);
    }
  };

  const addProduct = (product: ProductTemplate) => {
    setProducts(prev => {
      const next = [...prev, product];
      persist('products', next);
      return next;
    });
    logAction('CREATE', 'PRODUCT', `新增产品型号: ${product.model}`);
    try {
      fetch(`${API_BASE}/api/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(product)
      }).then(res => res.ok ? res.json() : null).then(data => {
        if (data) {
          setProducts(prev => [data, ...prev.filter(p => p.id !== data.id)]);
        }
      }).catch(() => {});
    } catch {}
  };

  const addVendor = (vendor: Vendor) => {
    setVendors(prev => {
      const next = [vendor, ...prev];
      persist('vendors', next);
      return next;
    });
    try {
      fetch(`${API_BASE}/api/vendors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(vendor)
      }).catch(() => {});
    } catch {}
  };

  const updateVendor = (vendor: Vendor) => {
    setVendors(prev => {
      const next = prev.map(v => v.id === vendor.id ? vendor : v);
      persist('vendors', next);
      return next;
    });
    try {
      fetch(`${API_BASE}/api/vendors/${vendor.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(vendor)
      }).catch(() => {});
    } catch {}
  };

  const deleteVendor = (id: string) => {
    setVendors(prev => {
      const next = prev.filter(v => v.id !== id);
      persist('vendors', next);
      return next;
    });
    try {
      fetch(`${API_BASE}/api/vendors/${id}`, { method: 'DELETE' }).catch(() => {});
    } catch {}
  };

  const addUser = (user: User) => {
    setUsers(prev => {
      const next = [...prev, user];
      persist('users', next);
      return next;
    });
    logAction('CREATE', 'SYSTEM', `添加用户: ${user.name} (${user.role})`);
    try {
      fetch(`${API_BASE}/api/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(user)
      }).then(res => res.ok ? res.json() : null).then(data => {
        if (data) {
          setUsers(prev => [data, ...prev.filter(u => u.id !== data.id)]);
        }
      }).catch(() => {});
    } catch {}
  };

  const updateUser = (updatedUser: User) => {
    setUsers(prev => {
      const next = prev.map(u => u.id === updatedUser.id ? updatedUser : u);
      persist('users', next);
      return next;
    });
    logAction('UPDATE', 'SYSTEM', `更新用户: ${updatedUser.name} (${updatedUser.role})`);
    try {
      fetch(`${API_BASE}/api/users/${updatedUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedUser)
      }).catch(() => {});
    } catch {}
  };

  const deleteUser = (id: string) => {
    const user = users.find(u => u.id === id);
    setUsers(prev => {
      const next = prev.filter(u => u.id !== id);
      persist('users', next);
      return next;
    });
    if (user) {
      logAction('DELETE', 'SYSTEM', `删除用户: ${user.name}`);
    }
    try {
      fetch(`${API_BASE}/api/users/${id}`, {
        method: 'DELETE'
      }).catch(() => {});
    } catch {}
  };

  const updateProduct = (updatedProduct: ProductTemplate) => {
    setProducts(prev => {
      const next = prev.map(p => p.id === updatedProduct.id ? updatedProduct : p);
      persist('products', next);
      return next;
    });
    logAction('UPDATE', 'PRODUCT', `编辑产品: ${updatedProduct.model}`);
    try {
      fetch(`${API_BASE}/api/products/${updatedProduct.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedProduct)
      }).catch(() => {});
    } catch {}
  };

  const deleteProduct = (id: string) => {
    const p = products.find(prod => prod.id === id);
    setProducts(prev => {
      const next = prev.filter(p => p.id !== id);
      persist('products', next);
      return next;
    });
    if (p) {
        logAction('DELETE', 'PRODUCT', `删除产品: ${p.model}`);
    }
    try {
      fetch(`${API_BASE}/api/products/${id}`, {
        method: 'DELETE'
      }).catch(() => {});
    } catch {}
  };

  const addCustomer = (name: string) => {
      if (!customers.includes(name)) {
          setCustomers(prev => {
            const next = [...prev, name];
            persist('customers', next);
            return next;
          });
          logAction('CREATE', 'SYSTEM', `自动入库新客户: ${name}`);
      }
  }

  useEffect(() => {
    try {
      const cached = localStorage.getItem('currentUser');
      if (cached) {
        const parsed = JSON.parse(cached) as User;
        if (parsed && parsed.id) setCurrentUser(parsed);
      }
    } catch {}
    const load = async () => {
      try {
        const [o, p, i, c, v] = await Promise.all([
          fetch(`${API_BASE}/api/orders`),
          fetch(`${API_BASE}/api/products`),
          fetch(`${API_BASE}/api/inventory`),
          fetch(`${API_BASE}/api/customers`),
          fetch(`${API_BASE}/api/vendors`)
        ]);
        if (o.ok) { const data = await o.json(); setOrders(data); persist('orders', data); }
        if (p.ok) { const data = await p.json(); setProducts(data); persist('products', data); }
        if (i.ok) { const data = await i.json(); setInventory(data); persist('inventory', data); }
        if (c.ok) { const data = await c.json(); setCustomers(data); persist('customers', data); }
        if (v.ok) { const data = await v.json(); setVendors(data); persist('vendors', data); }
      } catch {}
    };
    load();
  }, []);

  return (
    <AppContext.Provider value={{ 
      currentUser, 
      login, 
      logout, 
      orders, 
      inventory, 
      products,
      customers,
      systemLogs,
      addOrder, 
      updateOrder, 
      updateInventory,
      addInventoryItem,
      editInventoryItem,
      deleteInventoryItem,
      addProduct,
      updateProduct,
      deleteProduct,
      addCustomer,
      vendors,
      addVendor,
      updateVendor,
      deleteVendor,
      users,
      addUser,
      updateUser,
      deleteUser
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
