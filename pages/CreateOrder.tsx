
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ChevronLeft, ArrowRight, Minus, Plus, Box, CheckCircle, Camera, Upload, X, Info, Maximize2, RotateCcw, FileText, List, Home, Loader2 } from 'lucide-react';

import { Button, Input, Select, Card } from '../components/UIComponents';
import { UV_PATTERNS, DEFAULT_PROCESSING_OPTIONS } from '../constants';
import { OrderStatus, ProcessNodeType, ProcessNodeStatus, Order, ProcessingItem, OrderItem } from '../types';

const CreateOrder: React.FC = () => {
  const navigate = useNavigate();
  // Get dynamic data from Context
  const { addOrder, currentUser, products, inventory, customers, addCustomer, addInventoryItem } = useApp();
  const [step, setStep] = useState(0);

  const steps = ['基本信息', '产品配置', '配件/涂装', '确认完成'];

  // --- State ---
  
  // Submission State
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdOrderInfo, setCreatedOrderInfo] = useState<{id: string, number: string} | null>(null);

  // Step 1: Basic Info
  const [customerName, setCustomerName] = useState('');
  // Initialize with first product if available to avoid empty state mismatch
  const [selectedModelName, setSelectedModelName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [amount, setAmount] = useState(0);
  const [deliveryDate, setDeliveryDate] = useState(new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]);
  
  // Step 2: Custom Processing Config
  const [customProcessingItems, setCustomProcessingItems] = useState<ProcessingItem[]>([]);
  const [isAddingProcessItem, setIsAddingProcessItem] = useState(false);
  
  // Step 3: Parts & Equipment Selection (InventoryID -> Quantity)
  const [selectedParts, setSelectedParts] = useState<Record<string, number>>({});
  
  // Step 3: Painting & UV
  const [paintingColor, setPaintingColor] = useState('RAL 7035 (工业灰)');
  const [paintingImage, setPaintingImage] = useState<string | null>(null);
  const [uvStyle, setUvStyle] = useState(UV_PATTERNS[0].name);
  const [uvDescription, setUvDescription] = useState('');
  const [uvImage, setUvImage] = useState<string | null>(null);
  
  // Image Preview State
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  // 新增物料项相关状态
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [newItem, setNewItem] = useState({
    name: '',
    category: 'PARTS' as 'PARTS' | 'EQUIPMENT',
    price: 0
  });
  const [itemAdded, setItemAdded] = useState(false);

  // --- Effects ---

  // 1. Ensure selectedModelName is set when products are loaded
  useEffect(() => {
    if (products.length > 0 && !selectedModelName) {
        setSelectedModelName(products[0].model);
    }
  }, [products]);

  // 2. Load configuration when Model changes
  useEffect(() => {
    if (!selectedModelName) return;

    const template = products.find(p => p.model === selectedModelName);
    if (template) {
      // Load Processing Items (Deep copy)
      setCustomProcessingItems(template.processingItems.map(item => ({ ...item })));
      
      // Load Default BOM Parts
      const initialParts: Record<string, number> = {};
      template.bomItems.forEach(bom => {
          const exists = inventory.some(i => i.id === bom.itemId);
          if (exists) {
             initialParts[bom.itemId] = bom.quantity;
          }
      });
      setSelectedParts(initialParts);
    }
  }, [selectedModelName, products, inventory]);

  // Helper to get current model object safely
  const selectedModel = products.find(p => p.model === selectedModelName) || products[0];

  // --- Handlers ---

  const validateBasicInfo = () => {
      if (!customerName) {
          alert('请填写客户名称');
          return false;
      }
      if (!selectedModelName) {
          alert('请选择产品型号');
          return false;
      }
      return true;
  }

  const handleStepClick = (index: number) => {
      if (isSubmitting) return; // Prevent navigation during submission
      if (index > 0 && !validateBasicInfo()) {
          return;
      }
      setStep(index);
  };

  const handleNext = () => {
    if (step === 0 && !validateBasicInfo()) {
        return;
    }
    if (step < steps.length - 1) setStep(step + 1);
    else handleSubmit(OrderStatus.SUBMITTED);
  };

  const generateOrderNumber = () => {
      const now = new Date();
      const dateStr = now.getFullYear().toString() + 
                      (now.getMonth()+1).toString().padStart(2, '0') + 
                      now.getDate().toString().padStart(2, '0');
      // Use time to ensure uniqueness + random
      const random = Math.floor(Math.random() * 900) + 100;
      return `GD${dateStr}${random}`;
  };

  const handleSubmit = async (status: OrderStatus) => {
    if (!validateBasicInfo()) {
      setStep(0);
      return;
    }
    
    setIsSubmitting(true);

    try {
        // Simulate API network delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Auto-add Customer
        addCustomer(customerName);

        // 1. Convert selected parts map to OrderItem array
        const orderItems: OrderItem[] = Object.entries(selectedParts).map(([itemId, qty]) => {
          const invItem = inventory.find(i => i.id === itemId);
          return {
            id: `oi${Date.now()}_${itemId}`,
            itemId: itemId,
            name: invItem?.name || '未知配件',
            quantity: qty as number,
            category: (invItem?.category === 'EQUIPMENT' ? 'EQUIPMENT' : 'PARTS')
          };
        });

        // 2. Create Product Template Snapshot with CUSTOM processing items
        const productSnapshot = {
          ...selectedModel,
          processingItems: customProcessingItems // Use the modified list
        };

        // 3. Construct Order Object
        const newId = `o${Date.now()}`;
        const newOrderNumber = generateOrderNumber();

        const newOrder: Order = {
            id: newId,
            orderNumber: newOrderNumber,
            customerName: customerName,
            productConfig: productSnapshot,
            quantity: Number(quantity),
            amount: Number(amount),
            deliveryDate: deliveryDate,
            status: status,
            creatorId: currentUser?.id || 'unknown',
            createdAt: new Date().toISOString(),
            items: orderItems,
            currentProcessNode: ProcessNodeType.CONFIRM,
            processLogs: [
                { nodeType: ProcessNodeType.CONFIRM, status: ProcessNodeStatus.PENDING }
            ],
            color: paintingColor,
            paintingImage: paintingImage || undefined,
            uvStyle: uvStyle,
            uvDescription: uvDescription,
            uvImage: uvImage || undefined,
        };

        addOrder(newOrder);
        
        if (status === OrderStatus.DRAFT) {
            alert('草稿已保存');
            navigate('/orders');
        } else {
            setCreatedOrderInfo({ id: newId, number: newOrderNumber });
            setIsSubmitted(true);
        }
    } catch (error) {
        console.error("Failed to create order", error);
        alert("创建工单失败，请重试");
    } finally {
        setIsSubmitting(false);
    }
  };

  const updatePartQuantity = (itemId: string, delta: number) => {
    setSelectedParts(prev => {
        const currentQty = prev[itemId] || 0;
        const newQty = Math.max(0, currentQty + delta);
        
        const newMap = { ...prev };
        if (newQty === 0) {
            delete newMap[itemId];
        } else {
            newMap[itemId] = newQty;
        }
        return newMap;
    });
  };

  const updateProcessingItemQty = (index: number, delta: number) => {
    setCustomProcessingItems(prev => 
        prev.map((item, i) => 
            i === index ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item
        )
    );
  };

  const addProcessingItem = (name: string) => {
    setCustomProcessingItems(prev => {
        const existingIndex = prev.findIndex(p => p.name === name);
        if (existingIndex >= 0) {
            return prev.map((item, i) => i === existingIndex ? { ...item, quantity: item.quantity + 1 } : item);
        } else {
            return [...prev, { name, quantity: 1 }];
        }
    });
    setIsAddingProcessItem(false);
  };
  
  // 添加新物料项
   const addNewItem = () => {
     if (!newItem.name || newItem.price <= 0) return;
     
     const newInventoryItem = {
       id: Date.now().toString(), // 使用时间戳作为临时ID
       name: newItem.name,
       category: newItem.category,
       price: newItem.price,
       unit: '个',
       model: ''
     };
     
     try {
       addInventoryItem(newInventoryItem);
       // 重置表单
       setNewItem({ name: '', category: 'PARTS', price: 0 });
       setIsAddingItem(false);
       setItemAdded(true);
       // 3秒后隐藏成功提示
       setTimeout(() => setItemAdded(false), 3000);
     } catch (error) {
       console.error('添加失败:', error);
     }
   };

  const resetToDefaultConfig = () => {
    if (!selectedModel) return;
    if (window.confirm('确定要重置为标准配置吗？当前的所有修改将丢失。')) {
        setCustomProcessingItems(selectedModel.processingItems.map(item => ({ ...item })));
    }
  };

  const handleImageUpload = (setter: React.Dispatch<React.SetStateAction<string | null>>) => {
    const mockUrl = `https://picsum.photos/300/200?random=${Date.now()}`;
    setter(mockUrl);
  };

  if (!products.length) return <div className="p-10 text-center text-slate-500">系统暂无产品模版，请联系管理员添加。</div>;

  // --- Success View (Z-Index ensured to be on top) ---
  if (isSubmitted && createdOrderInfo) {
      return (
        <div className="fixed inset-0 bg-white z-[100] flex flex-col items-center justify-center p-6 text-center animate-fade-in">
            <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center mb-6 text-success animate-scale-in">
                <CheckCircle size={48} />
            </div>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">提交成功</h2>
            <p className="text-slate-500 mb-6">工单已创建，等待生产经理审核。</p>
            
            <div className="bg-slate-50 p-6 rounded-xl w-full max-w-xs mb-8 border border-slate-100">
                <p className="text-xs text-slate-400 uppercase tracking-wider mb-1">工单编号</p>
                <p className="text-2xl font-mono font-bold text-slate-800 tracking-wide">{createdOrderInfo.number}</p>
            </div>

            <div className="w-full max-w-xs space-y-3">
                <Button className="w-full" onClick={() => navigate(`/orders/${createdOrderInfo.id}`)}>
                    <FileText size={18} className="mr-2" /> 查看详情
                </Button>
                <Button variant="secondary" className="w-full" onClick={() => navigate('/', { replace: true })}>
                    <Home size={18} className="mr-2" /> 返回首页
                </Button>
                <Button variant="ghost" className="w-full text-slate-400" onClick={() => window.location.reload()}>
                    <RotateCcw size={16} className="mr-2" /> 继续新建
                </Button>
            </div>
        </div>
      );
  }

  return (
    <div className="pb-24">
      {/* Header */}
      <div className="bg-white px-4 py-3 border-b flex items-center justify-between sticky top-0 z-10">
        <button onClick={() => navigate(-1)} className="p-1 hover:bg-slate-100 rounded-full"><ChevronLeft /></button>
        <h2 className="font-bold text-lg">新建工单</h2>
        <button 
          onClick={() => handleSubmit(OrderStatus.DRAFT)}
          disabled={isSubmitting}
          className="text-sm text-slate-500 font-medium hover:text-primary disabled:opacity-50"
        >
          存草稿
        </button>
      </div>

      {/* Stepper */}
      <div className="flex justify-between px-8 py-4 bg-white mb-4 shadow-sm">
        {steps.map((label, i) => (
          <div 
             key={i} 
             onClick={() => handleStepClick(i)}
             className={`flex flex-col items-center group ${isSubmitting ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
          >
            <div className={`w-3 h-3 rounded-full mb-1 transition-colors group-hover:scale-110 ${i <= step ? 'bg-primary' : 'bg-slate-200 group-hover:bg-slate-300'}`} />
            <span className={`text-[10px] ${i <= step ? 'text-primary font-medium' : 'text-slate-400'}`}>{label}</span>
          </div>
        ))}
      </div>

      <div className="px-4 space-y-4">
        {/* Step 0: Basic Info */}
        {step === 0 && (
          <Card className="animate-fade-in space-y-4">
            <h3 className="font-bold text-slate-800">基本信息</h3>
            <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-1.5">客户名称</label>
                <div className="relative">
                     <input 
                        list="customer-list"
                        className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-primary"
                        placeholder="选择或输入新客户..."
                        value={customerName}
                        onChange={e => setCustomerName(e.target.value)}
                        disabled={isSubmitting}
                    />
                    <datalist id="customer-list">
                        {customers.map(c => <option key={c} value={c} />)}
                    </datalist>
                </div>
            </div>

            <Select 
              label="产品型号"
              options={products.map(p => ({ label: `${p.model}`, value: p.model }))}
              value={selectedModelName}
              onChange={e => setSelectedModelName(e.target.value)}
              disabled={isSubmitting}
            />
            {selectedModel && (
                <div className="bg-blue-50 p-3 rounded-lg flex items-center gap-3">
                   <div className="w-10 h-10 bg-white rounded border border-blue-100 flex items-center justify-center text-blue-300 shrink-0">
                      <Box size={20}/>
                   </div>
                   <div className="text-xs text-blue-700">
                      <div className="font-bold mb-0.5">{selectedModel.model}</div>
                      <div>规格: {selectedModel.width}*{selectedModel.height}*{selectedModel.depth} | {selectedModel.material}</div>
                   </div>
                </div>
            )}

            <div className="grid grid-cols-2 gap-4">
                <Input 
                    type="number"
                    label="订单数量 (套)"
                    value={quantity}
                    onChange={e => setQuantity(Number(e.target.value))}
                    disabled={isSubmitting}
                />
                <Input 
                    type="date"
                    label="交货日期"
                    value={deliveryDate}
                    onChange={e => setDeliveryDate(e.target.value)}
                    disabled={isSubmitting}
                />
            </div>
             <Input 
                    type="number"
                    label="合同金额 (¥)"
                    value={amount}
                    onChange={e => setAmount(Number(e.target.value))}
                    disabled={isSubmitting}
                />
          </Card>
        )}

        {/* Step 1: Processing Configuration */}
        {step === 1 && (
            <div className="animate-fade-in space-y-4">
              <Card>
                 <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-2">
                    <div>
                        <h3 className="font-bold text-slate-800">加工配置清单</h3>
                        <p className="text-[10px] text-slate-400 mt-0.5">单套设备箱的加工件数量</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button 
                            onClick={resetToDefaultConfig}
                            className="text-xs text-slate-400 hover:text-primary flex items-center gap-1"
                            title="重置为标准配置"
                            disabled={isSubmitting}
                        >
                            <RotateCcw size={12}/> 重置
                        </button>
                        <button onClick={() => setIsAddingProcessItem(!isAddingProcessItem)} className="text-primary text-sm flex items-center font-medium" disabled={isSubmitting}>
                            <Plus size={14} className="mr-1"/> 添加项
                        </button>
                    </div>
                 </div>
                 
                 {isAddingProcessItem && (
                     <div className="bg-slate-50 p-3 rounded-lg mb-3 animate-slide-up border border-slate-100">
                         <div className="flex flex-wrap gap-2">
                             {DEFAULT_PROCESSING_OPTIONS.map(opt => (
                                 <button 
                                    key={opt}
                                    onClick={() => addProcessingItem(opt)}
                                    className="px-2 py-1 bg-white border border-slate-200 rounded text-xs hover:border-primary hover:text-primary transition-colors"
                                 >
                                     {opt}
                                 </button>
                             ))}
                         </div>
                     </div>
                 )}

                 <div className="space-y-3">
                    {customProcessingItems.map((item, index) => (
                        <div key={index} className="flex justify-between items-center bg-slate-50 p-2.5 rounded-lg border border-transparent hover:border-slate-200 transition-colors">
                            <span className="text-sm font-medium text-slate-700">{item.name}</span>
                            <div className="flex items-center gap-3 bg-white rounded-lg border border-slate-200 px-1 py-0.5 shadow-sm">
                                <button 
                                  onClick={() => updateProcessingItemQty(index, -1)}
                                  className="w-7 h-7 rounded flex items-center justify-center text-slate-500 hover:bg-slate-50"
                                  disabled={isSubmitting}
                                >
                                    <Minus size={14} />
                                </button>
                                <span className={`w-8 text-center text-sm font-bold ${item.quantity === 0 ? 'text-slate-300' : 'text-slate-800'}`}>{item.quantity}</span>
                                <button 
                                  onClick={() => updateProcessingItemQty(index, 1)}
                                  className="w-7 h-7 rounded flex items-center justify-center text-primary hover:bg-blue-50"
                                  disabled={isSubmitting}
                                >
                                  <Plus size={14} />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
              </Card>
            </div>
        )}

        {/* Step 2: Parts & Painting */}
        {step === 2 && (
            <div className="animate-fade-in space-y-4">
              <Card>
                <h3 className="font-bold mb-4 text-slate-800">配件与设备 (单套)</h3>
                <div className="space-y-4">
                  {['PARTS', 'EQUIPMENT'].map(cat => {
                     const items = inventory.filter(i => i.category === cat);
                     if (items.length === 0) return null;
                     return (
                       <div key={cat}>
                          <h4 className="text-xs font-bold text-slate-400 uppercase mb-2">
                            {cat === 'PARTS' ? '基础配件 (螺丝/线束)' : '集成设备 (开关/防雷)'}
                          </h4>
                          <div className="space-y-2">
                            {items.map(part => {
                              const qty = selectedParts[part.id] || 0;
                              return (
                                <div key={part.id} className={`flex justify-between items-center p-3 rounded-lg transition-all border ${qty > 0 ? 'bg-blue-50 border-blue-200 shadow-sm' : 'bg-white border-slate-100'}`}>
                                   <div>
                                      <div className="text-sm font-medium text-slate-800">{part.name}</div>
                                      <div className="text-xs text-slate-400">{part.model || part.unit}</div>
                                   </div>
                                   <div className="flex items-center gap-2">
                                      {qty > 0 && (
                                        <>
                                          <button onClick={() => updatePartQuantity(part.id, -1)} disabled={isSubmitting} className="w-7 h-7 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-500"><Minus size={14}/></button>
                                          <span className="text-sm font-bold min-w-[24px] text-center text-primary">{qty}</span>
                                        </>
                                      )}
                                      <button onClick={() => updatePartQuantity(part.id, 1)} disabled={isSubmitting} className={`w-7 h-7 flex items-center justify-center rounded-full transition-colors ${qty > 0 ? 'bg-primary text-white shadow-md' : 'bg-slate-100 text-slate-400'}`}>
                                        <Plus size={14}/>
                                      </button>
                                   </div>
                                </div>
                              );
                            })}
                          </div>
                       </div>
                     )
                  })}
                </div>
              </Card>
              
              {/* 新增物料项表格 */}
              <Card>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-slate-800">新增物料项</h3>
                  <button 
                    onClick={() => setIsAddingItem(true)}
                    className="text-primary text-sm flex items-center font-medium"
                    disabled={isSubmitting}
                  >
                    <Plus size={14} className="mr-1"/>
                    添加物料项
                  </button>
                </div>
                
                {itemAdded && (
                  <div className="bg-green-50 border border-green-200 text-green-800 text-sm p-3 rounded-lg mb-3 animate-slide-up">
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd"></path>
                      </svg>
                      物料项添加成功！
                    </div>
                  </div>
                )}
                
                {isAddingItem && (
                  <div className="bg-slate-50 p-3 rounded-lg mb-3 animate-slide-up border border-slate-100">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">物料名称</label>
                        <Input 
                          type="text" 
                          value={newItem.name} 
                          onChange={e => setNewItem({...newItem, name: e.target.value})}
                          placeholder="输入物料名称"
                          disabled={isSubmitting}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">分类</label>
                        <Select 
                          options={[
                            { label: '配件', value: 'PARTS' },
                            { label: '设备', value: 'EQUIPMENT' }
                          ]}
                          value={newItem.category}
                          onChange={e => setNewItem({...newItem, category: e.target.value as 'PARTS' | 'EQUIPMENT'})}
                          disabled={isSubmitting}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1.5">单价</label>
                        <Input 
                          type="number" 
                          value={newItem.price} 
                          onChange={e => setNewItem({...newItem, price: parseFloat(e.target.value) || 0})}
                          placeholder="输入单价"
                          disabled={isSubmitting}
                        />
                      </div>
                      <div className="flex items-end gap-2">
                        <Button 
                          onClick={addNewItem}
                          disabled={isSubmitting || !newItem.name || !newItem.price}
                        >
                          保存
                        </Button>
                        <Button 
                          variant="secondary"
                          onClick={() => setIsAddingItem(false)}
                          disabled={isSubmitting}
                        >
                          取消
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </Card>

              <Card>
                <h3 className="font-bold mb-4 text-slate-800">涂装工艺</h3>
                <div className="mb-6 border-b border-slate-100 pb-4">
                   <label className="block text-sm font-medium text-slate-700 mb-2">喷涂颜色</label>
                   <Select 
                      options={[
                        { label: 'RAL 7035 (工业灰)', value: 'RAL 7035 (工业灰)' },
                        { label: 'RAL 9003 (信号白)', value: 'RAL 9003 (信号白)' },
                        { label: 'RAL 9005 (深黑)', value: 'RAL 9005 (深黑)' },
                        { label: '自定义颜色', value: '自定义' }
                      ]}
                      value={paintingColor}
                      onChange={e => setPaintingColor(e.target.value)}
                      disabled={isSubmitting}
                   />
                   {paintingColor === '自定义' && (
                     <Input placeholder="请输入色卡号或描述" className="mb-2" disabled={isSubmitting} />
                   )}
                   {!paintingImage ? (
                       <button onClick={() => handleImageUpload(setPaintingImage)} disabled={isSubmitting} className="w-full py-3 border border-dashed border-slate-300 rounded-lg flex items-center justify-center text-slate-500 gap-2 hover:bg-slate-50 disabled:opacity-50">
                           <Camera size={16} /> 上传色卡照片
                       </button>
                   ) : (
                       <div className="relative inline-block mt-2">
                           <img src={paintingImage} alt="Color Ref" className="h-24 w-24 object-cover rounded-lg border border-slate-200 shadow-sm" />
                           <button onClick={() => setPaintingImage(null)} disabled={isSubmitting} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow border border-white"><X size={12}/></button>
                       </div>
                   )}
                </div>

                <div>
                   <label className="block text-sm font-medium text-slate-700 mb-2">UV 样式</label>
                   <div className="grid grid-cols-3 gap-3 mb-4">
                      {UV_PATTERNS.map(uv => (
                          <div 
                              key={uv.id} 
                              onClick={() => !isSubmitting && setUvStyle(uv.name)}
                              className={`relative aspect-square rounded-xl overflow-hidden border-2 cursor-pointer transition-all ${
                                uvStyle === uv.name 
                                  ? 'border-primary ring-2 ring-primary/20 shadow-lg scale-[1.02]' 
                                  : 'border-slate-100'
                              } ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                          >
                              <img src={uv.image} alt={uv.name} className="w-full h-full object-cover" />
                              <div className="absolute inset-x-0 bottom-0 bg-black/60 p-1 flex items-center justify-center">
                                  <span className="text-white text-[10px] truncate">{uv.name}</span>
                              </div>
                          </div>
                      ))}
                  </div>
                  
                  <label className="block text-xs font-medium text-slate-500 mb-1">UV 备注 / 描述</label>
                  <textarea 
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm mb-2"
                    placeholder="请输入UV涂装的具体要求..."
                    rows={2}
                    value={uvDescription}
                    onChange={e => setUvDescription(e.target.value)}
                    disabled={isSubmitting}
                  />
                </div>
              </Card>
            </div>
        )}

        {/* Step 3: Confirmation - Enhanced View */}
        {step === 3 && (
            <div className="animate-fade-in space-y-4">
                <Card className="text-center py-6 border-blue-100 bg-blue-50/30">
                    <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3 text-primary animate-scale-in">
                        <FileText size={32} />
                    </div>
                    <h3 className="font-bold text-lg text-slate-800">确认工单详情</h3>
                    <p className="text-xs text-slate-500 mt-1">请核对以下信息，提交后将进入审核流程</p>
                </Card>

                <Card>
                    <div className="space-y-3 text-sm">
                        <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                            <span className="text-slate-500">客户名称</span>
                            <span className="font-bold text-slate-800">{customerName}</span>
                        </div>
                        <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                            <span className="text-slate-500">产品型号</span>
                            <span className="font-bold text-slate-800">{selectedModelName}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-4 pb-2 border-b border-slate-100">
                             <div>
                                <span className="text-xs text-slate-400 block">订单数量</span>
                                <span className="font-bold text-slate-800">{quantity} 套</span>
                             </div>
                             <div className="text-right">
                                <span className="text-xs text-slate-400 block">合同金额</span>
                                <span className="font-bold text-slate-800">¥{amount.toLocaleString()}</span>
                             </div>
                        </div>
                        <div>
                             <span className="text-xs text-slate-400 block mb-1">交货日期</span>
                             <span className="font-bold text-slate-800">{deliveryDate}</span>
                        </div>
                    </div>
                </Card>

                <Card>
                    <h4 className="font-bold text-sm text-slate-800 mb-3 flex items-center gap-2">
                        <List size={14} className="text-primary"/> 配置摘要
                    </h4>
                    <div className="bg-slate-50 rounded-lg p-3 space-y-2 text-xs">
                         <div className="flex justify-between">
                            <span className="text-slate-500">加工项</span>
                            <span className="text-slate-700">{customProcessingItems.reduce((acc, i) => acc + i.quantity, 0)} 个部件</span>
                         </div>
                         <div className="flex justify-between">
                            <span className="text-slate-500">配件/设备</span>
                            <span className="text-slate-700">{Object.keys(selectedParts).length} 项选配</span>
                         </div>
                         <div className="flex justify-between">
                            <span className="text-slate-500">喷涂颜色</span>
                            <span className="text-slate-700">{paintingColor}</span>
                         </div>
                         <div className="flex justify-between">
                            <span className="text-slate-500">UV 样式</span>
                            <span className="text-slate-700">{uvStyle}</span>
                         </div>
                         <div className="flex justify-between">
                            <span className="text-slate-500">UV 备注</span>
                            <span className="text-slate-700">{uvDescription || '-'}</span>
                         </div>
                         {paintingImage && (
                           <div className="flex items-center justify-between">
                             <span className="text-slate-500">喷涂参考图</span>
                             <img src={paintingImage} alt="Color Ref" className="h-10 w-10 rounded border border-slate-200 object-cover" />
                           </div>
                         )}
                    </div>
                </Card>

                <Button 
                  className="w-full"
                  onClick={() => {
                    if (window.confirm('确认信息准确，提交审核？')) {
                      handleSubmit(OrderStatus.SUBMITTED);
                    }
                  }}
                  disabled={isSubmitting}
                >
                  完成确认并提交审核
                </Button>
            </div>
        )}
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-white p-4 border-t flex gap-4 z-20 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
         {step > 0 && (
            <Button variant="secondary" className="flex-1" onClick={() => setStep(step - 1)} disabled={isSubmitting}>上一步</Button>
         )}
         <Button className="flex-1" onClick={handleNext} disabled={isSubmitting}>
            {isSubmitting ? (
                <>
                    <Loader2 size={18} className="mr-2 animate-spin" /> 提交中...
                </>
            ) : (
                <>
                    {step === 3 ? '确认提交工单' : '下一步'} 
                    {step !== 3 && <ArrowRight size={16} className="ml-2" />}
                </>
            )}
         </Button>
      </div>
      
      {/* Image Preview Modal */}
      {previewImage && (
        <div className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4" onClick={() => setPreviewImage(null)}>
            <button className="absolute top-4 right-4 text-white/80 p-2"><X size={24} /></button>
            <img src={previewImage} alt="Preview" className="max-w-full max-h-[85vh] rounded-lg shadow-2xl object-contain" />
        </div>
      )}
    </div>
  );
};

export default CreateOrder;
