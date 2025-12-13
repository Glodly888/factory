
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Button, Input, Select, Card } from '../../components/UIComponents';
import { ChevronLeft, Save, Plus, Trash2, Box, Cpu } from 'lucide-react';
import { ProductTemplate, ProcessingItem, BOMItem } from '../../types';
import { DEFAULT_PROCESSING_OPTIONS } from '../../constants';

const ProductEditor: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products, inventory, addProduct, updateProduct } = useApp();
  
  const isEdit = id && id !== 'new';
  const existingProduct = products.find(p => p.id === id);

  const [activeTab, setActiveTab] = useState<'BASIC' | 'PROCESS' | 'BOM'>('BASIC');
  
  const [formData, setFormData] = useState<ProductTemplate>({
    id: `pt${Date.now()}`,
    model: '',
    width: 0,
    height: 0,
    depth: 0,
    material: '镀锌钢板',
    thickness: 1.0,
    processingItems: [
      { name: '外箱', quantity: 1 },
      { name: '内箱', quantity: 1 }
    ],
    bomItems: []
  });

  const handleFile = (file: File, field: 'blueprintUrl' | 'certificateUrl' | 'nameplateUrl' | 'manualUrl') => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setFormData(prev => ({ ...prev, [field]: result }));
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (isEdit && existingProduct) {
      setFormData(existingProduct);
    }
  }, [isEdit, existingProduct]);

  const handleSave = () => {
    if (!formData.model) {
      alert('请输入产品型号');
      return;
    }
    
    if (isEdit) {
      updateProduct(formData);
    } else {
      addProduct({ ...formData, id: `pt${Date.now()}` });
    }
    navigate('/admin/products');
  };

  const handleCancel = () => {
    navigate('/admin/products');
  };

  // Processing Items Handlers
  const addProcessingItem = (name: string) => {
    setFormData(prev => ({
      ...prev,
      processingItems: [...prev.processingItems, { name, quantity: 1 }]
    }));
  };

  const updateProcessingItem = (index: number, field: keyof ProcessingItem, value: any) => {
    const newItems = [...formData.processingItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setFormData(prev => ({ ...prev, processingItems: newItems }));
  };

  const removeProcessingItem = (index: number) => {
    setFormData(prev => ({
      ...prev,
      processingItems: prev.processingItems.filter((_, i) => i !== index)
    }));
  };

  // BOM Handlers
  const addBOMItem = () => {
    // Default to first item in inventory if available
    if (inventory.length > 0) {
      setFormData(prev => ({
        ...prev,
        bomItems: [...prev.bomItems, { itemId: inventory[0].id, quantity: 1 }]
      }));
    }
  };

  const updateBOMItem = (index: number, field: keyof BOMItem, value: any) => {
    const newItems = [...formData.bomItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setFormData(prev => ({ ...prev, bomItems: newItems }));
  };

  const removeBOMItem = (index: number) => {
    setFormData(prev => ({
      ...prev,
      bomItems: prev.bomItems.filter((_, i) => i !== index)
    }));
  };

  const Tabs = () => (
    <div className="flex border-b border-slate-200 bg-white">
      <button 
        onClick={() => setActiveTab('BASIC')}
        className={`flex-1 py-3 text-sm font-medium border-b-2 ${activeTab === 'BASIC' ? 'border-primary text-primary' : 'border-transparent text-slate-500'}`}
      >
        基本信息
      </button>
      <button 
        onClick={() => setActiveTab('PROCESS')}
        className={`flex-1 py-3 text-sm font-medium border-b-2 ${activeTab === 'PROCESS' ? 'border-primary text-primary' : 'border-transparent text-slate-500'}`}
      >
        加工项
      </button>
      <button 
        onClick={() => setActiveTab('BOM')}
        className={`flex-1 py-3 text-sm font-medium border-b-2 ${activeTab === 'BOM' ? 'border-primary text-primary' : 'border-transparent text-slate-500'}`}
      >
        采购项
      </button>
    </div>
  );

  return (
    <div className="pb-20 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="bg-white px-4 py-3 border-b flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <button onClick={handleCancel} className="p-1 flex items-center text-slate-600">
            <ChevronLeft className="mr-1" size={20} />
            <span className="text-sm font-medium">返回</span>
          </button>
          <h2 className="font-bold text-lg text-slate-800">{isEdit ? '编辑产品' : '新增产品'}</h2>
        </div>
        <Button size="sm" onClick={handleSave}>
          <Save size={16} className="mr-1" /> 保存
        </Button>
      </div>

      <Tabs />

      <div className="p-4">
        {activeTab === 'BASIC' && (
          <Card className="animate-fade-in space-y-4">
             <h3 className="font-bold text-slate-800">基本规格</h3>
             <Input 
                label="产品型号" 
                placeholder="例如: DBX504030-LS" 
                value={formData.model} 
                onChange={e => setFormData({...formData, model: e.target.value})}
             />
             <div className="grid grid-cols-3 gap-3">
                 <Input 
                    type="number" label="长 (mm)" 
                    value={formData.width} 
                    onChange={e => setFormData({...formData, width: Number(e.target.value)})} 
                 />
                 <Input 
                    type="number" label="宽 (mm)" 
                    value={formData.height} 
                    onChange={e => setFormData({...formData, height: Number(e.target.value)})} 
                 />
                 <Input 
                    type="number" label="深 (mm)" 
                    value={formData.depth} 
                    onChange={e => setFormData({...formData, depth: Number(e.target.value)})} 
                 />
             </div>
             
             <div className="grid grid-cols-2 gap-3">
                 <Input 
                    label="材质" 
                    value={formData.material} 
                    onChange={e => setFormData({...formData, material: e.target.value})} 
                    placeholder="例如: 镀锌钢板"
                 />
                 <Input 
                    type="number"
                    label="厚度 (mm)" 
                    value={formData.thickness} 
                    onChange={e => setFormData({...formData, thickness: Number(e.target.value)})} 
                 />
             </div>
             
              <div className="border-t pt-4">
                 <label className="block text-sm font-medium text-slate-700 mb-2">图纸上传</label>
                <div className="space-y-2">
                  <input
                    id="blueprintInput"
                    type="file"
                    accept="application/pdf,image/*"
                    className="hidden"
                    onChange={e => {
                      const f = e.target.files?.[0];
                      if (f) handleFile(f, 'blueprintUrl');
                    }}
                  />
                  <label htmlFor="blueprintInput" className="block">
                    <div className="border-2 border-dashed border-slate-300 rounded-lg h-32 flex flex-col items-center justify-center text-slate-400 bg-slate-50 cursor-pointer">
                      <span className="text-xs">点击上传 PDF 或图片</span>
                    </div>
                  </label>
                  {formData.blueprintUrl && (
                    <a href={formData.blueprintUrl} target="_blank" rel="noreferrer" className="text-xs text-primary">已选择，点击预览</a>
                  )}
                </div>
              </div>

              <div className="border-t pt-4 space-y-3">
                <label className="block text-sm font-medium text-slate-700">产品文档</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-2">
                    <span className="text-xs text-slate-600">合格证</span>
                    <input 
                      type="file" 
                      accept="application/pdf,image/*" 
                      onChange={e => {
                        const f = e.target.files?.[0];
                        if (f) handleFile(f, 'certificateUrl');
                      }}
                      className="block w-full text-xs"
                    />
                    {formData.certificateUrl && (
                      <a href={formData.certificateUrl} target="_blank" rel="noreferrer" className="text-xs text-primary">预览/下载</a>
                    )}
                  </div>
                  <div className="space-y-2">
                    <span className="text-xs text-slate-600">铭牌</span>
                    <input 
                      type="file" 
                      accept="application/pdf,image/*" 
                      onChange={e => {
                        const f = e.target.files?.[0];
                        if (f) handleFile(f, 'nameplateUrl');
                      }}
                      className="block w-full text-xs"
                    />
                    {formData.nameplateUrl && (
                      <a href={formData.nameplateUrl} target="_blank" rel="noreferrer" className="text-xs text-primary">预览/下载</a>
                    )}
                  </div>
                  <div className="space-y-2">
                    <span className="text-xs text-slate-600">说明书</span>
                    <input 
                      type="file" 
                      accept="application/pdf" 
                      onChange={e => {
                        const f = e.target.files?.[0];
                        if (f) handleFile(f, 'manualUrl');
                      }}
                      className="block w-full text-xs"
                    />
                    {formData.manualUrl && (
                      <a href={formData.manualUrl} target="_blank" rel="noreferrer" className="text-xs text-primary">预览/下载</a>
                    )}
                  </div>
                </div>
              </div>
          </Card>
        )}

        {activeTab === 'PROCESS' && (
          <div className="animate-fade-in space-y-4">
             <Card>
                <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
                    <Box size={18} className="text-primary"/> 加工项清单
                </h3>
                <p className="text-xs text-slate-500 mb-4">定义该箱体生产所需的钣金加工部件。</p>

                <div className="space-y-3">
                    {formData.processingItems.map((item, index) => (
                        <div key={index} className="flex gap-2 items-center">
                            <input 
                                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded text-sm"
                                value={item.name}
                                onChange={e => updateProcessingItem(index, 'name', e.target.value)}
                            />
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-slate-500">x</span>
                                <input 
                                    type="number"
                                    className="w-16 px-2 py-2 bg-slate-50 border border-slate-200 rounded text-sm text-center"
                                    value={item.quantity}
                                    onChange={e => updateProcessingItem(index, 'quantity', Number(e.target.value))}
                                />
                            </div>
                            <button onClick={() => removeProcessingItem(index)} className="p-2 text-red-400 hover:text-red-600">
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))}
                </div>

                <div className="mt-6 pt-4 border-t">
                    <label className="text-xs font-medium text-slate-500 block mb-2">快速添加常用项</label>
                    <div className="flex flex-wrap gap-2">
                        {DEFAULT_PROCESSING_OPTIONS.map(opt => (
                            <button 
                                key={opt}
                                onClick={() => addProcessingItem(opt)}
                                className="px-3 py-1 bg-slate-100 text-slate-600 text-xs rounded-full hover:bg-primary hover:text-white transition-colors"
                            >
                                + {opt}
                            </button>
                        ))}
                    </div>
                </div>
             </Card>
          </div>
        )}

        {activeTab === 'BOM' && (
           <div className="animate-fade-in space-y-4">
             <Card>
                <div className="flex justify-between items-center mb-4">
                    <h3 className="font-bold text-slate-800 flex items-center gap-2">
                        <Cpu size={18} className="text-primary"/> 采购项 (BOM)
                    </h3>
                    <Button size="sm" variant="outline" onClick={addBOMItem}>+ 添加项</Button>
                </div>
                <p className="text-xs text-slate-500 mb-4">定义该箱体标准配置所需的配件与设备（不涉及库存扣减，仅作为模板）。</p>

                <div className="space-y-3">
                    {formData.bomItems.map((item, index) => (
                        <div key={index} className="flex flex-col sm:flex-row gap-2 sm:items-center bg-slate-50 p-2 rounded-lg border border-slate-200">
                            <select 
                                className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded text-sm"
                                value={item.itemId}
                                onChange={e => updateBOMItem(index, 'itemId', e.target.value)}
                            >
                                {inventory.map(inv => (
                                    <option key={inv.id} value={inv.id}>{inv.name} ({inv.category === 'PARTS' ? '配件' : '设备'})</option>
                                ))}
                            </select>
                            
                            <div className="flex gap-2 items-center justify-between sm:justify-start">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-slate-500">数量</span>
                                    <input 
                                        type="number"
                                        className="w-20 px-2 py-2 bg-white border border-slate-200 rounded text-sm text-center"
                                        value={item.quantity}
                                        onChange={e => updateBOMItem(index, 'quantity', Number(e.target.value))}
                                    />
                                    <span className="text-xs text-slate-400">
                                        {inventory.find(i => i.id === item.itemId)?.unit}
                                    </span>
                                </div>
                                <button onClick={() => removeBOMItem(index)} className="p-2 text-red-400 hover:text-red-600">
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                    ))}
                    {formData.bomItems.length === 0 && (
                        <div className="text-center text-slate-400 py-4 text-sm">暂无采购配置</div>
                    )}
                </div>
             </Card>
          </div>
        )}

        {/* Bottom Actions */}
        <div className="mt-8 mb-4 flex gap-4">
            <Button variant="secondary" className="flex-1" onClick={handleCancel}>取消 / 返回</Button>
            <Button className="flex-1" onClick={handleSave}>保存</Button>
        </div>
      </div>
    </div>
  );
};

export default ProductEditor;
