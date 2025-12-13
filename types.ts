
export enum Role {
  SALES = 'SALES',
  PRODUCTION = 'PRODUCTION',
  ADMIN = 'ADMIN'
}

export enum OrderStatus {
  DRAFT = '草稿',
  SUBMITTED = '待确认', // Pending Review
  PRODUCTION = '生产中',
  COMPLETED = '已完成',
  REJECTED = '已驳回'
}

export enum ProcessNodeStatus {
  PENDING = 'PENDING',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  SKIPPED = 'SKIPPED'
}

export enum ProcessNodeType {
  CONFIRM = 'CONFIRM',
  PROCESSING = 'PROCESSING',
  PROCUREMENT = 'PROCUREMENT',
  PAINTING = 'PAINTING',
  UV = 'UV',
  INSPECTION = 'INSPECTION',
  SHIPPING = 'SHIPPING'
}

export interface ProcessingItem {
  name: string;
  quantity: number;
}

export interface BOMItem {
  itemId: string; // References InventoryItem.id
  quantity: number;
}

export interface ProductTemplate {
  id: string;
  model: string;
  width: number;
  height: number;
  depth: number;
  material: string;
  thickness: number;
  blueprintUrl?: string; // URL or base64
  certificateUrl?: string;
  nameplateUrl?: string;
  manualUrl?: string;
  processingItems: ProcessingItem[];
  bomItems: BOMItem[];
}

// Deprecated in favor of ProductTemplate, but kept for backward compatibility if needed, 
// though we will migrate Order to use ProductTemplate snapshot.
export interface ProductConfig extends ProductTemplate {} 

export interface InventoryItem {
  id: string;
  name: string;
  category: 'PARTS' | 'EQUIPMENT' | 'MATERIAL';
  model?: string;
  stock: number;
  unit: string;
  price?: number; // 单价（用于计算采购金额）
}

export interface OrderItem {
  id: string;
  itemId: string;
  name: string;
  quantity: number;
  category: 'PARTS' | 'EQUIPMENT';
}

export interface ProcessLog {
  nodeType: ProcessNodeType;
  status: ProcessNodeStatus;
  startTime?: string;
  endTime?: string;
  operator?: string;
  notes?: string;
  attachments?: string[]; // URLs or base64
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  productConfig: ProductTemplate; // Snapshot of the product template at time of order
  quantity: number;
  amount: number;
  deliveryDate: string;
  status: OrderStatus;
  creatorId: string;
  createdAt: string;
  
  // Dynamic Configuration (Extra items added on top of BOM)
  items: OrderItem[]; 
  
  // Painting & UV
  color?: string; 
  paintingImage?: string; // URL or base64 for custom color reference
  uvStyle?: string; 
  uvDescription?: string; // Text description
  uvImage?: string; // URL or base64 for UV pattern reference
  
  // Production Flow
  processLogs: ProcessLog[];
  currentProcessNode: ProcessNodeType;
}

export interface User {
  id: string;
  name: string;
  role: Role;
}

export interface SystemLog {
  id: string;
  operatorId: string;
  operatorName: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'OTHER';
  targetType: 'PRODUCT' | 'INVENTORY' | 'ORDER' | 'SYSTEM';
  details: string;
  timestamp: string;
}

export enum VendorType {
  PROCESSING = 'PROCESSING'
}

export interface Vendor {
  id: string;
  name: string;
  type: VendorType;
  contact?: string;
  phone?: string;
}
