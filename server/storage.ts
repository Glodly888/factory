import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { INITIAL_ORDERS, PRODUCT_TEMPLATES, MOCK_INVENTORY, INITIAL_CUSTOMERS, MOCK_USERS, MOCK_VENDORS } from '../constants';
import { Order, ProductTemplate, InventoryItem, User, Vendor } from '../types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.resolve(__dirname, 'data');
const files = {
  orders: path.join(dataDir, 'orders.json'),
  products: path.join(dataDir, 'products.json'),
  inventory: path.join(dataDir, 'inventory.json'),
  customers: path.join(dataDir, 'customers.json'),
  users: path.join(dataDir, 'users.json'),
  vendors: path.join(dataDir, 'vendors.json'),
};

async function ensureDir() {
  try {
    await fs.mkdir(dataDir, { recursive: true });
  } catch {}
}

async function atomicWrite(file: string, data: unknown) {
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf-8');
  await fs.rename(tmp, file);
}

async function loadJSON<T>(file: string, fallback: T): Promise<T> {
  try {
    const buf = await fs.readFile(file, 'utf-8');
    return JSON.parse(buf) as T;
  } catch {
    await atomicWrite(file, fallback);
    return fallback;
  }
}

export async function initStorage() {
  await ensureDir();
}

export async function loadAll() {
  await ensureDir();
  const [orders, products, inventory, customers, users, vendors] = await Promise.all([
    loadJSON<Order[]>(files.orders, INITIAL_ORDERS),
    loadJSON<ProductTemplate[]>(files.products, PRODUCT_TEMPLATES),
    loadJSON<InventoryItem[]>(files.inventory, MOCK_INVENTORY),
    loadJSON<string[]>(files.customers, INITIAL_CUSTOMERS),
    loadJSON<User[]>(files.users, MOCK_USERS),
    loadJSON<Vendor[]>(files.vendors, MOCK_VENDORS),
  ]);
  return { orders, products, inventory, customers, users, vendors };
}

export async function saveOrders(orders: Order[]) {
  await atomicWrite(files.orders, orders);
}

export async function saveProducts(products: ProductTemplate[]) {
  await atomicWrite(files.products, products);
}

export async function saveInventory(inventory: InventoryItem[]) {
  await atomicWrite(files.inventory, inventory);
}

export async function saveCustomers(customers: string[]) {
  await atomicWrite(files.customers, customers);
}

export async function saveVendors(vendors: Vendor[]) {
  await atomicWrite(files.vendors, vendors);
}
