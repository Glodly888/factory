
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Card, Badge, Button, Input, Select } from '../components/UIComponents';
import { Package, AlertTriangle, Search, Plus, Edit, Trash2, X, Filter, ChevronLeft } from 'lucide-react';
import { InventoryItem } from '../types';

const Inventory: React.FC = () => {
  const navigate = useNavigate();
  const { inventory, addInventoryItem, editInventoryItem, deleteInventoryItem } = useApp();
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [formData, setFormData] = useState<Partial<InventoryItem>>({
    name: '',
    category: 'PARTS',
    model: '',
    stock: 0,
    unit: '个'
  });

  const categoryMap: Record<string, string> = {
    'PARTS': '配件',
    'EQUIPMENT': '设备',
    'MATERIAL': '材料'
  };

  // Filter Logic
  const filteredInventory = inventory.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase()) || 
                          (item.model || '').toLowerCase().includes(search.toLowerCase());
    const matchesCategory = filterCategory === 'ALL' || item.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const getStockStatus = (item: InventoryItem) => {
    if (item.stock < 10) return 'low';
    return 'ok';
  };

  // Handlers
  const handleOpenAdd = () => {
    setEditingItem(null);
    setFormData({
      name: '',
      category: 'PARTS',
      model: '',
      stock: 0,
      unit: '个'
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: InventoryItem) => {
    setEditingItem(item);
    setFormData({ ...item });
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('确定要删除该库存项吗？此操作无法撤销。')) {
      deleteInventoryItem(id);
    }
  };

  const handleSave = () => {
    if (!formData.name) {
      alert('请输入名称');
      return;
    }

    if (editingItem) {
      // Edit
      editInventoryItem({
        ...editingItem,
        ...formData as InventoryItem
      });
    } else {
      // Add
      const newItem: InventoryItem = {
        id: `inv${Date.now()}`,
        name: formData.name!,
        category: formData.category as any,
        model: formData.model,
        stock: Number(formData.stock),
        unit: formData.unit || '个'
      };
      addInventoryItem(newItem);
    }
    setIsModalOpen(false);
  };

  return (
    <div className="pb-24">
      {/* Header */}
      <div className="bg-white px-4 py-3 border-b flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2">
            <button onClick={() => navigate('/')} className="p-1 hover:bg-slate-100 rounded-full">
                <ChevronLeft className="text-slate-600" />
            </button>
            <h2 className="text-lg font-bold flex items-center gap-2 text-slate-800">
            <Package className="text-primary" /> 库存管理
            </h2>
        </div>
        <Button size="sm" onClick={handleOpenAdd}>
          <Plus size={16} className="mr-1" /> 新增项
        </Button>
      </div>

      <div className="p-4 space-y-4">
        {/* Search & Filter */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
            <input 
                className="w-full pl-9 pr-4 py-2 bg-white rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-primary"
                placeholder="搜索名称或型号..."
                value={search}
                onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="relative">
             <select 
                className="appearance-none h-full pl-3 pr-8 bg-white border border-slate-200 rounded-lg text-sm text-slate-600 focus:outline-none"
                value={filterCategory}
                onChange={e => setFilterCategory(e.target.value)}
             >
                <option value="ALL">全部分类</option>
                <option value="PARTS">配件</option>
                <option value="EQUIPMENT">设备</option>
             </select>
             <Filter size={14} className="absolute right-2 top-3 text-slate-400 pointer-events-none" />
          </div>
        </div>

        {/* List */}
        <div className="space-y-3">
          {filteredInventory.length === 0 ? (
             <div className="text-center py-10 text-slate-400">未找到相关库存项</div>
          ) : (
            filteredInventory.map(item => {
                const status = getStockStatus(item);
                return (
                    <Card key={item.id} className="relative group">
                        <div className="flex justify-between items-start mb-2">
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="font-bold text-slate-800">{item.name}</span>
                                    <Badge color={item.category === 'PARTS' ? 'blue' : 'orange'}>
                                        {categoryMap[item.category] || item.category}
                                    </Badge>
                                </div>
                                <div className="text-xs text-slate-500">
                                    型号: {item.model || 'N/A'}
                                </div>
                            </div>
                            <div className="text-right">
                                <div className={`font-bold text-lg ${status === 'low' ? 'text-red-500' : 'text-slate-700'}`}>
                                    {item.stock} <span className="text-xs font-normal text-slate-400">{item.unit}</span>
                                </div>
                                {status === 'low' && (
                                    <div className="text-[10px] text-red-500 flex items-center justify-end gap-1">
                                        <AlertTriangle size={10} /> 库存不足
                                    </div>
                                )}
                            </div>
                        </div>
                        
                        {/* Actions (always visible on mobile-ish layouts for better UX, or just buttons) */}
                        <div className="flex justify-end gap-2 mt-3 pt-3 border-t border-slate-100">
                             <Button variant="ghost" size="sm" className="h-8 px-2 text-slate-500" onClick={() => handleOpenEdit(item)}>
                                <Edit size={14} className="mr-1" /> 编辑
                             </Button>
                             <Button variant="ghost" size="sm" className="h-8 px-2 text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => handleDelete(item.id)}>
                                <Trash2 size={14} className="mr-1" /> 删除
                             </Button>
                        </div>
                    </Card>
                )
            })
          )}
        </div>
      </div>

      {/* Edit/Add Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white w-full max-w-sm rounded-2xl p-6 animate-scale-in shadow-xl">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="font-bold text-lg">{editingItem ? '编辑库存项' : '新增库存项'}</h3>
                    <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                        <X size={24} />
                    </button>
                </div>
                
                <div className="space-y-4">
                    <Input 
                        label="名称" 
                        placeholder="请输入物品名称"
                        value={formData.name}
                        onChange={e => setFormData({...formData, name: e.target.value})}
                    />
                    <div className="grid grid-cols-2 gap-4">
                        <Select 
                            label="分类"
                            options={[
                                { label: '配件', value: 'PARTS' },
                                { label: '设备', value: 'EQUIPMENT' },
                                { label: '材料', value: 'MATERIAL' }
                            ]}
                            value={formData.category}
                            onChange={e => setFormData({...formData, category: e.target.value as any})}
                        />
                         <Input 
                            label="单位" 
                            placeholder="如: 个、套"
                            value={formData.unit}
                            onChange={e => setFormData({...formData, unit: e.target.value})}
                        />
                    </div>
                    <Input 
                        label="型号规格" 
                        placeholder="请输入型号或规格参数"
                        value={formData.model}
                        onChange={e => setFormData({...formData, model: e.target.value})}
                    />
                    <Input 
                        type="number"
                        label="当前库存" 
                        value={formData.stock}
                        onChange={e => setFormData({...formData, stock: Number(e.target.value)})}
                    />
                    
                    <div className="pt-2 flex gap-3">
                        <Button variant="secondary" className="flex-1" onClick={() => setIsModalOpen(false)}>取消</Button>
                        <Button className="flex-1" onClick={handleSave}>保存</Button>
                    </div>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
