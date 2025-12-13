
import { InventoryItem, Order, OrderStatus, ProcessNodeStatus, ProcessNodeType, ProductTemplate, Role, Vendor, VendorType } from './types';

export const MOCK_USERS = [
  { id: 'u1', name: '张三 (销售)', role: Role.SALES },
  { id: 'u2', name: '李四 (生产经理)', role: Role.PRODUCTION },
  { id: 'u3', name: '王五 (管理员)', role: Role.ADMIN },
];

export const MOCK_INVENTORY: InventoryItem[] = [
  // 配件 (Parts)
  { id: 'p1', name: '螺丝 M3', category: 'PARTS', stock: 1000, unit: '个', price: 0.2 },
  { id: 'p2', name: '螺丝 M5', category: 'PARTS', stock: 800, unit: '个', price: 0.3 },
  { id: 'p3', name: '螺丝 M6', category: 'PARTS', stock: 500, unit: '个', price: 0.4 },
  { id: 'p4', name: '线束', category: 'PARTS', stock: 100, unit: '套', price: 18 },
  { id: 'p5', name: '3*2接线座', category: 'PARTS', stock: 50, unit: '个', price: 6 },
  
  // 设备 (Equipment)
  { id: 'e1', name: '空开', category: 'EQUIPMENT', model: '63A', stock: 20, unit: '个', price: 120 },
  { id: 'e2', name: '防雷器', category: 'EQUIPMENT', model: '40kA', stock: 15, unit: '个', price: 150 },
  { id: 'e3', name: '嵌入式插座', category: 'EQUIPMENT', stock: 30, unit: '个', price: 35 },
  { id: 'e4', name: '模数插座', category: 'EQUIPMENT', stock: 30, unit: '个', price: 45 },
  { id: 'e5', name: '交换机8口千兆', category: 'EQUIPMENT', model: 'Ind-Switch-8G', stock: 10, unit: '台', price: 380 },
  { id: 'e6', name: '电源12V*8.5A', category: 'EQUIPMENT', model: '100W', stock: 25, unit: '台', price: 120 },
  { id: 'e7', name: '电子锁+蓝牙模块', category: 'EQUIPMENT', stock: 50, unit: '套', price: 88 },
];

export const PRODUCT_TEMPLATES: ProductTemplate[] = [
  { 
    id: 'pt1',
    model: 'DBX504030-LS', 
    width: 500, 
    height: 400, 
    depth: 300, 
    material: '镀锌钢板', 
    thickness: 1.2,
    processingItems: [
      { name: '外箱', quantity: 1 },
      { name: '内箱或前置面板', quantity: 1 },
      { name: '立柱', quantity: 2 },
      { name: '挂耳', quantity: 2 },
      { name: '隔板', quantity: 1 },
      { name: '背梁', quantity: 2 }, // 铝合金/镀锌
      { name: '接线端子', quantity: 1 },
      { name: '光纤支架', quantity: 1 },
    ],
    bomItems: [
      { itemId: 'p1', quantity: 4 }, // 螺丝3
      { itemId: 'p2', quantity: 4 }, // 螺丝5
      { itemId: 'p3', quantity: 10 }, // 螺丝6
      { itemId: 'p4', quantity: 1 }, // 线束
      { itemId: 'p5', quantity: 1 }, // 3*2接线座
      { itemId: 'e1', quantity: 1 }, // 空开 (采购项示例)
    ]
  },
  { 
    id: 'pt2',
    model: 'DBX605040-SS', 
    width: 600, 
    height: 500, 
    depth: 400, 
    material: '不锈钢', 
    thickness: 1.5,
    processingItems: [
      { name: '外箱', quantity: 1 },
      { name: '立柱', quantity: 4 },
      { name: '隔板', quantity: 2 },
    ],
    bomItems: [
      { itemId: 'p2', quantity: 8 },
      { itemId: 'e2', quantity: 1 }
    ]
  }
];

export const INITIAL_CUSTOMERS = [
    '科技创新有限公司',
    '城市轨道交通集团',
    '智慧城市集成商'
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'o1',
    orderNumber: 'GD202405001',
    customerName: '科技创新有限公司',
    productConfig: PRODUCT_TEMPLATES[0],
    quantity: 10,
    amount: 50000,
    deliveryDate: '2024-06-01',
    status: OrderStatus.PRODUCTION,
    creatorId: 'u1',
    createdAt: '2024-05-10T09:00:00Z',
    items: [
      { id: 'oi1', itemId: 'p1', name: '螺丝 M3', quantity: 40, category: 'PARTS' },
      { id: 'oi2', itemId: 'e1', name: '空开', quantity: 10, category: 'EQUIPMENT' }
    ],
    currentProcessNode: ProcessNodeType.PROCESSING,
    processLogs: [
      { nodeType: ProcessNodeType.CONFIRM, status: ProcessNodeStatus.COMPLETED, startTime: '2024-05-10T10:00:00Z', endTime: '2024-05-10T11:00:00Z', operator: '李四' },
      { nodeType: ProcessNodeType.PROCESSING, status: ProcessNodeStatus.ACTIVE, startTime: '2024-05-11T08:00:00Z' },
      { nodeType: ProcessNodeType.PROCUREMENT, status: ProcessNodeStatus.PENDING },
      { nodeType: ProcessNodeType.PAINTING, status: ProcessNodeStatus.PENDING },
      { nodeType: ProcessNodeType.UV, status: ProcessNodeStatus.PENDING },
      { nodeType: ProcessNodeType.INSPECTION, status: ProcessNodeStatus.PENDING },
      { nodeType: ProcessNodeType.SHIPPING, status: ProcessNodeStatus.PENDING },
    ],
    color: 'RAL 7035 (工业灰)',
    uvStyle: '标准亮光'
  }
];

export const UV_PATTERNS = [
  { id: 'uv1', name: '标准亮光', image: 'https://picsum.photos/100/100?random=1' },
  { id: 'uv2', name: '哑光磨砂', image: 'https://picsum.photos/100/100?random=2' },
  { id: 'uv3', name: '防滑纹理', image: 'https://picsum.photos/100/100?random=3' },
];

export const DEFAULT_PROCESSING_OPTIONS = [
  '外箱', '内箱', '前置面板', '立柱', '挂耳', '隔板', '背梁', '接线端子', '光纤支架', '盲板', '风扇位'
];

export const MOCK_VENDORS: Vendor[] = [
  { id: 'v1', name: '东昌钣金厂', type: VendorType.PROCESSING, contact: '刘工', phone: '13800000001' },
  { id: 'v2', name: '汇胜机加工', type: VendorType.PROCESSING, contact: '王工', phone: '13800000002' },
  { id: 'v3', name: '锐锋五金', type: VendorType.PROCESSING, contact: '赵工', phone: '13800000003' }
];
