import express from 'express';
import cors from 'cors';
import { INITIAL_ORDERS, PRODUCT_TEMPLATES, MOCK_INVENTORY, INITIAL_CUSTOMERS, MOCK_USERS } from '../constants';
import { initStorage, loadAll, saveOrders, saveCustomers, saveProducts, saveInventory, saveVendors } from './storage';
import { Order, OrderStatus, ProcessLog, ProcessNodeStatus, ProcessNodeType, ProductTemplate, InventoryItem, User, Vendor, VendorType } from '../types';

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

let orders: Order[] = JSON.parse(JSON.stringify(INITIAL_ORDERS));
let products: ProductTemplate[] = JSON.parse(JSON.stringify(PRODUCT_TEMPLATES));
let inventory: InventoryItem[] = JSON.parse(JSON.stringify(MOCK_INVENTORY));
let customers: string[] = JSON.parse(JSON.stringify(INITIAL_CUSTOMERS));
let users: User[] = JSON.parse(JSON.stringify(MOCK_USERS));
let vendors: Vendor[] = [];

const timeline: ProcessNodeType[] = [
  ProcessNodeType.CONFIRM,
  ProcessNodeType.PROCESSING,
  ProcessNodeType.PROCUREMENT,
  ProcessNodeType.PAINTING,
  ProcessNodeType.UV,
  ProcessNodeType.INSPECTION,
  ProcessNodeType.SHIPPING,
];

app.get('/api/health', (_, res) => {
  res.json({ ok: true });
});

app.get('/', (_, res) => {
  res.type('html').send(`<!doctype html><html><head><meta charset="utf-8"><title>API</title><style>body{font-family:system-ui;padding:20px}a{color:#2A65CC}</style></head><body><h1>API Server</h1><ul><li><a href="/api/health">/api/health</a></li><li><a href="/api/orders">/api/orders</a></li><li><a href="/api/products">/api/products</a></li><li><a href="/api/inventory">/api/inventory</a></li><li><a href="/api/customers">/api/customers</a></li></ul></body></html>`);
});

app.post('/api/auth/login', (req, res) => {
  const { userId } = req.body as { userId: string };
  const user = users.find(u => u.id === userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

app.get('/api/orders', (_, res) => {
  res.json(orders);
});

app.get('/api/orders/:id', (req, res) => {
  const order = orders.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

app.post('/api/orders', async (req, res) => {
  const body = req.body as Order;
  if (!body || !body.id) return res.status(400).json({ error: 'Invalid order payload' });
  const exists = orders.some(o => o.id === body.id);
  if (exists) return res.status(409).json({ error: 'Order exists' });
  if (!customers.includes(body.customerName)) customers.push(body.customerName);
  orders = [body, ...orders];
  try { await saveOrders(orders); await saveCustomers(customers); } catch {}
  res.status(201).json(body);
});

app.put('/api/orders/:id', async (req, res) => {
  const idx = orders.findIndex(o => o.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Order not found' });
  const updated = req.body as Order;
  orders[idx] = updated;
  try { await saveOrders(orders); } catch {}
  res.json(updated);
});

app.post('/api/orders/:id/review', async (req, res) => {
  const { approved, operator } = req.body as { approved: boolean; operator?: string };
  const idx = orders.findIndex(o => o.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Order not found' });
  const order = orders[idx];
  if (!approved) {
    order.status = OrderStatus.REJECTED;
    orders[idx] = order;
    try { await saveOrders(orders); } catch {}
    return res.json(order);
  }

  const now = new Date().toISOString();
  let logs: ProcessLog[] = [...order.processLogs];
  const confirmIdx = logs.findIndex(l => l.nodeType === ProcessNodeType.CONFIRM);
  if (confirmIdx >= 0) {
    logs[confirmIdx] = { ...logs[confirmIdx], status: ProcessNodeStatus.COMPLETED, endTime: now, operator };
  } else {
    logs.unshift({ nodeType: ProcessNodeType.CONFIRM, status: ProcessNodeStatus.COMPLETED, endTime: now, operator });
  }

  const procIdx = logs.findIndex(l => l.nodeType === ProcessNodeType.PROCESSING);
  if (procIdx >= 0) {
    logs[procIdx] = { ...logs[procIdx], status: ProcessNodeStatus.ACTIVE, startTime: now };
  } else {
    logs.push({ nodeType: ProcessNodeType.PROCESSING, status: ProcessNodeStatus.ACTIVE, startTime: now });
  }

  orders[idx] = { ...order, status: OrderStatus.PRODUCTION, currentProcessNode: ProcessNodeType.PROCESSING, processLogs: logs };
  try { await saveOrders(orders); } catch {}
  res.json(orders[idx]);
});

app.post('/api/orders/:id/advance', async (req, res) => {
  const { nodeType, operator, notes, attachments } = req.body as { nodeType: ProcessNodeType; operator?: string; notes?: string; attachments?: string[] };
  const idx = orders.findIndex(o => o.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Order not found' });
  const order = orders[idx];
  const now = new Date().toISOString();
  let logs: ProcessLog[] = order.processLogs.map(l => ({ ...l }));
  const currentIdx = logs.findIndex(l => l.nodeType === nodeType);
  if (currentIdx >= 0) {
    logs[currentIdx] = { ...logs[currentIdx], status: ProcessNodeStatus.COMPLETED, endTime: now, operator, notes: notes ?? logs[currentIdx].notes, attachments: attachments ?? logs[currentIdx].attachments };
  } else {
    logs.push({ nodeType, status: ProcessNodeStatus.COMPLETED, endTime: now, operator, notes, attachments });
  }
  const pos = timeline.indexOf(nodeType);
  let nextNode: ProcessNodeType | undefined = pos >= 0 && pos < timeline.length - 1 ? timeline[pos + 1] : undefined;
  if (nextNode) {
    const nextIdx = logs.findIndex(l => l.nodeType === nextNode);
    if (nextIdx >= 0) {
      if (logs[nextIdx].status !== ProcessNodeStatus.COMPLETED) logs[nextIdx] = { ...logs[nextIdx], status: ProcessNodeStatus.ACTIVE, startTime: now };
    } else {
      logs.push({ nodeType: nextNode, status: ProcessNodeStatus.ACTIVE, startTime: now });
    }
  }
  const newStatus = nodeType === ProcessNodeType.SHIPPING ? OrderStatus.COMPLETED : OrderStatus.PRODUCTION;
  orders[idx] = { ...order, processLogs: logs, currentProcessNode: nextNode || order.currentProcessNode, status: newStatus };
  try { await saveOrders(orders); } catch {}
  res.json(orders[idx]);
});

app.get('/api/products', (_, res) => {
  res.json(products);
});

app.post('/api/products', async (req, res) => {
  const body = req.body as ProductTemplate;
  if (!body || !body.id || !body.model) return res.status(400).json({ error: 'Invalid product payload' });
  const exists = products.some(p => p.id === body.id || p.model === body.model);
  if (exists) return res.status(409).json({ error: 'Product exists' });
  products = [body, ...products];
  try { await saveProducts(products); } catch {}
  res.status(201).json(body);
});

app.put('/api/products/:id', async (req, res) => {
  const idx = products.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found' });
  const updated = req.body as ProductTemplate;
  products[idx] = updated;
  try { await saveProducts(products); } catch {}
  res.json(updated);
});

app.delete('/api/products/:id', async (req, res) => {
  const idx = products.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Product not found' });
  const removed = products[idx];
  products = products.filter(p => p.id !== req.params.id);
  try { await saveProducts(products); } catch {}
  res.json({ ok: true, removed });
});

app.get('/api/inventory', (_, res) => {
  res.json(inventory);
});

app.put('/api/inventory/:id', async (req, res) => {
  const idx = inventory.findIndex(i => i.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Inventory item not found' });
  const { stock } = req.body as { stock: number };
  if (typeof stock !== 'number' || Number.isNaN(stock)) return res.status(400).json({ error: 'Invalid stock value' });
  inventory[idx] = { ...inventory[idx], stock };
  try { await saveInventory(inventory); } catch {}
  res.json(inventory[idx]);
});

app.get('/api/customers', (_, res) => {
  res.json(customers);
});

app.get('/api/vendors', (_, res) => {
  res.json(vendors);
});

app.post('/api/vendors', async (req, res) => {
  const body = req.body as Vendor;
  if (!body || !body.id || !body.name) return res.status(400).json({ error: 'Invalid vendor payload' });
  const exists = vendors.some(v => v.id === body.id || v.name === body.name);
  if (exists) return res.status(409).json({ error: 'Vendor exists' });
  vendors = [body, ...vendors];
  try { await saveVendors(vendors); } catch {}
  res.status(201).json(body);
});

app.put('/api/vendors/:id', async (req, res) => {
  const idx = vendors.findIndex(v => v.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Vendor not found' });
  const updated = req.body as Vendor;
  vendors[idx] = updated;
  try { await saveVendors(vendors); } catch {}
  res.json(updated);
});

app.delete('/api/vendors/:id', async (req, res) => {
  const idx = vendors.findIndex(v => v.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Vendor not found' });
  const removed = vendors[idx];
  vendors = vendors.filter(v => v.id !== req.params.id);
  try { await saveVendors(vendors); } catch {}
  res.json({ ok: true, removed });
});

const PORT = process.env.PORT ? Number(process.env.PORT) : 4000;

async function start() {
  try {
    await initStorage();
    const data = await loadAll();
    orders = data.orders;
    products = data.products;
    inventory = data.inventory;
    customers = data.customers;
    users = data.users;
    vendors = data.vendors;
  } catch {}

  app.listen(PORT, () => {
    console.log(`API server running on http://localhost:${PORT}`);
  });
}

start();
