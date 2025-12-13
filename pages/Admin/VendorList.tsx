import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Card, Button, Input, Select, Badge } from '../../components/UIComponents';
import { ChevronLeft, Factory, Plus, Edit, Trash2, Save, Filter } from 'lucide-react';
import { Vendor, VendorType } from '../../types';

const VendorList: React.FC = () => {
  const navigate = useNavigate();
  const { vendors, addVendor, updateVendor, deleteVendor } = useApp();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'ALL' | VendorType>('ALL');

  const [form, setForm] = useState<{ name: string; type: VendorType; contact?: string; phone?: string }>({
    name: '',
    type: VendorType.PROCESSING,
    contact: '',
    phone: ''
  });

  const list = useMemo(() => {
    return vendors.filter(v => (filterType === 'ALL' ? true : v.type === filterType));
  }, [vendors, filterType]);

  const startEdit = (v: Vendor) => {
    setEditingId(v.id);
  };

  const saveEdit = (v: Vendor) => {
    updateVendor(v);
    setEditingId(null);
  };

  const addNew = () => {
    if (!form.name.trim()) {
      alert('请输入厂家名称');
      return;
    }
    const vendor: Vendor = { id: `v${Date.now()}`, name: form.name.trim(), type: form.type, contact: form.contact?.trim() || undefined, phone: form.phone?.trim() || undefined };
    addVendor(vendor);
    setForm({ name: '', type: VendorType.PROCESSING, contact: '', phone: '' });
  };

  return (
    <div className="pb-24 bg-slate-50 min-h-screen">
      <div className="bg-white px-4 py-3 border-b flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <button onClick={() => navigate(-1)} className="p-1 flex items-center text-slate-600">
            <ChevronLeft className="mr-1" size={20} />
            <span className="text-sm font-medium">返回</span>
          </button>
          <h2 className="font-bold text-lg text-slate-800">厂商管理</h2>
        </div>
      </div>

      <div className="p-4 space-y-4">
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <Factory size={18} className="text-primary" />
            <h3 className="font-bold text-slate-800">新增厂商</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <Input label="名称" value={form.name} onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))} />
            <Select label="类型" value={form.type} onChange={e => setForm(prev => ({ ...prev, type: e.target.value as VendorType }))} options={[{ value: VendorType.PROCESSING, label: '加工厂家' }]} />
            <Input label="联系人" value={form.contact} onChange={e => setForm(prev => ({ ...prev, contact: e.target.value }))} />
            <Input label="电话" value={form.phone} onChange={e => setForm(prev => ({ ...prev, phone: e.target.value }))} />
          </div>
          <div className="mt-3">
            <Button size="sm" onClick={addNew}><Plus size={16} className="mr-1" /> 添加</Button>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Filter size={16} className="text-primary" />
              <span className="text-sm text-slate-700">筛选</span>
            </div>
            <div className="w-40">
              <select className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm" value={filterType} onChange={e => setFilterType(e.target.value as any)}>
                <option value="ALL">全部</option>
                <option value={VendorType.PROCESSING}>加工厂家</option>
              </select>
            </div>
          </div>

          {list.length === 0 ? (
            <div className="text-center text-slate-400 py-6 text-sm">暂无厂商</div>
          ) : (
            <div className="space-y-2">
              {list.map(v => (
                <div key={v.id} className="flex flex-col sm:flex-row gap-2 sm:items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <div className="flex-1">
                    {editingId === v.id ? (
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                        <input className="px-3 py-2 bg-white border border-slate-300 rounded text-sm" value={v.name} onChange={e => updateVendor({ ...v, name: e.target.value })} />
                        <select className="px-3 py-2 bg-white border border-slate-300 rounded text-sm" value={v.type} onChange={e => updateVendor({ ...v, type: e.target.value as VendorType })}>
                          <option value={VendorType.PROCESSING}>加工厂家</option>
                        </select>
                        <input className="px-3 py-2 bg-white border border-slate-300 rounded text-sm" value={v.contact || ''} onChange={e => updateVendor({ ...v, contact: e.target.value })} placeholder="联系人" />
                        <input className="px-3 py-2 bg-white border border-slate-300 rounded text-sm" value={v.phone || ''} onChange={e => updateVendor({ ...v, phone: e.target.value })} placeholder="电话" />
                      </div>
                    ) : (
                      <div className="flex items-center gap-3">
                        <span className="font-medium text-slate-800">{v.name}</span>
                        <Badge color="blue" className="text-[10px]">{v.type === VendorType.PROCESSING ? '加工厂家' : v.type}</Badge>
                        <span className="text-xs text-slate-500">{v.contact || '-'}</span>
                        <span className="text-xs text-slate-500">{v.phone || '-'}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {editingId === v.id ? (
                      <Button size="sm" variant="secondary" onClick={() => saveEdit(v)}><Save size={14} className="mr-1" /> 保存</Button>
                    ) : (
                      <Button size="sm" variant="outline" onClick={() => startEdit(v)}><Edit size={14} className="mr-1" /> 编辑</Button>
                    )}
                    <Button size="sm" variant="danger" onClick={() => deleteVendor(v.id)}><Trash2 size={14} className="mr-1" /> 删除</Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default VendorList;
