
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { ChevronLeft, Box, Truck, CheckCircle, Camera, Palette, Cpu, Image as ImageIcon, XCircle, Play, Loader2, User, AlertCircle } from 'lucide-react';
import { Card, Button, Badge, Select } from '../components/UIComponents';
import { ProcessNodeType, ProcessNodeStatus, Role, OrderStatus, ProcessLog, VendorType } from '../types';

const OrderDetail: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { orders, currentUser, updateOrder, inventory, updateInventory, vendors, addVendor } = useApp();
  const API_BASE = (import.meta as any).env?.VITE_API_BASE || '';
  // Find order from context
  const order = orders.find(o => o.id === id);
  
  const [activeModal, setActiveModal] = useState<ProcessNodeType | null>(null);
  const [activeTab, setActiveTab] = useState<'PROGRESS' | 'DETAILS'>('PROGRESS');
  const [isProcessing, setIsProcessing] = useState(false);
  const [vendorName, setVendorName] = useState('');
  const [contractAmount, setContractAmount] = useState<number>(0);
  const [inspectorName, setInspectorName] = useState('');
  const [testReport, setTestReport] = useState('');
  const [certificateNo, setCertificateNo] = useState('');
  const [nameplateCode, setNameplateCode] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [viewLog, setViewLog] = useState<ProcessLog | null>(null);

  const receiveProcurement = async () => {
    const log = getCurrentLog(ProcessNodeType.PROCUREMENT);
    if (!log || !log.notes) return;
    try {
      const obj = JSON.parse(log.notes as string);
      const plan = (obj.purchasePlan || []) as Array<{ itemId: string; shortage: number; price?: number }>;
      plan.forEach(p => {
        if (p.shortage > 0) updateInventory(p.itemId, p.shortage);
      });
      const updatedNotes = JSON.stringify({ ...obj, receivedAt: new Date().toISOString(), receivedTotal: obj.purchaseTotal });
      const res = await fetch(`${API_BASE}/api/orders/${order.id}/advance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodeType: ProcessNodeType.PROCUREMENT, operator: currentUser?.name, notes: updatedNotes })
      });
      if (res.ok) {
        const serverOrder = await res.json();
        updateOrder(serverOrder);
      } else {
        alert('入库失败，请重试');
      }
    } catch {
      alert('入库失败，请稍后重试');
    }
  };

  // Force scroll to top when tab changes or order updates
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab]);

  if (!order) return <div className="p-10 text-center text-slate-500">工单不存在或已被删除</div>;

  const isProductionManager = currentUser?.role === Role.PRODUCTION || currentUser?.role === Role.ADMIN;
  const isSales = currentUser?.role === Role.SALES;

  // Timeline definition
  const timeline = [
    { type: ProcessNodeType.CONFIRM, label: '审核确认', icon: CheckCircle },
    { type: ProcessNodeType.PROCESSING, label: '加工生产', icon: Box },
    { type: ProcessNodeType.PROCUREMENT, label: '采购', icon: Truck },
    { type: ProcessNodeType.PAINTING, label: '喷涂', icon: Box },
    { type: ProcessNodeType.UV, label: 'UV 涂装', icon: Box },
    { type: ProcessNodeType.INSPECTION, label: '检验', icon: CheckCircle },
    { type: ProcessNodeType.SHIPPING, label: '运输交付', icon: Truck },
  ];

  const getCurrentLog = (type: ProcessNodeType) => order.processLogs.find(l => l.nodeType === type);

  const handleNodeAction = (type: ProcessNodeType) => {
    if (!isProductionManager) return;
    setActiveModal(type);
  };

  // ------------------------------------------------------------------
  // Action: Confirm a specific node (e.g., Finish Processing -> Start Procurement)
  // ------------------------------------------------------------------
  const confirmAction = async () => {
    if (!activeModal) return;
    setIsProcessing(true);
    let notes: string | undefined = undefined;
    try {
      if (activeModal === ProcessNodeType.PROCUREMENT) {
        const plan = (order.productConfig.bomItems || []).map(b => {
          const inv = inventory.find(i => i.id === b.itemId);
          const need = b.quantity * order.quantity;
          const stock = inv?.stock || 0;
          const shortage = Math.max(0, need - stock);
          return { itemId: b.itemId, name: inv?.name || b.itemId, need, stock, shortage };
        });
        plan.forEach(p => {
          const inv = inventory.find(i => i.id === p.itemId);
          if (inv) {
            const consume = Math.min(inv.stock, p.need);
            if (consume > 0) updateInventory(inv.id, -consume);
          }
        });
        const purchasePlan = plan.filter(p => p.shortage > 0).map(p => {
          const inv = inventory.find(i => i.id === p.itemId);
          const price = inv?.price || 0;
          const total = price * p.shortage;
          return { ...p, price, total };
        });
        const purchaseTotal = purchasePlan.reduce((sum, x) => sum + x.total, 0);
        notes = JSON.stringify({ purchasePlan, purchaseTotal });
      } else if (activeModal === ProcessNodeType.PROCESSING) {
        if (!vendorName || contractAmount < 0) {
          alert('请输入加工厂家与合同金额');
          setIsProcessing(false);
          return;
        }
        if (!vendors.find(v => v.name === vendorName)) {
          addVendor({ id: `v${Date.now()}`, name: vendorName, type: VendorType.PROCESSING });
        }
        notes = JSON.stringify({ vendorName, contractAmount });
      } else if (
        activeModal === ProcessNodeType.PAINTING ||
        activeModal === ProcessNodeType.UV ||
        activeModal === ProcessNodeType.SHIPPING
      ) {
        if (activeModal === ProcessNodeType.PAINTING) {
          if (!vendorName || contractAmount < 0) {
            alert('请输入喷涂厂家，价格可填 0 元');
            setIsProcessing(false);
            return;
          }
          if (!vendors.find(v => v.name === vendorName)) {
            addVendor({ id: `v${Date.now()}`, name: vendorName, type: VendorType.PROCESSING });
          }
          notes = JSON.stringify({ vendorName, contractAmount, color: order.color, paintingImage: order.paintingImage });
        } else {
          if (!vendorName || contractAmount < 0) {
            alert('请输入厂家与合同金额');
            setIsProcessing(false);
            return;
          }
          if (!vendors.find(v => v.name === vendorName)) {
            addVendor({ id: `v${Date.now()}`, name: vendorName, type: VendorType.PROCESSING });
          }
          notes = JSON.stringify({ vendorName, contractAmount });
        }
      } else if (activeModal === ProcessNodeType.INSPECTION) {
        if (!inspectorName) {
          alert('请输入检验人员姓名');
          setIsProcessing(false);
          return;
        }
        notes = JSON.stringify({
          inspectorName,
          testReport, // 可为空
          certificateNo,
          nameplateCode,
          manualUrl
        });
      }
      const res = await fetch(`${API_BASE}/api/orders/${order.id}/advance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodeType: activeModal, operator: currentUser?.name, notes })
      });
      if (res.ok) {
        const serverOrder = await res.json();
        const withNotes = {
          ...serverOrder,
          processLogs: serverOrder.processLogs.map((l: ProcessLog) => 
            l.nodeType === activeModal ? { ...l, notes: notes } : l
          )
        };
        updateOrder(withNotes as any);
      } else {
        const now = new Date().toISOString();
        const logs: ProcessLog[] = order.processLogs.map(l => ({ ...l }));
        const idx = logs.findIndex(l => l.nodeType === activeModal);
        if (idx >= 0) {
          logs[idx] = { ...logs[idx], status: ProcessNodeStatus.COMPLETED, endTime: now, operator: currentUser?.name, notes };
        } else {
          logs.push({ nodeType: activeModal, status: ProcessNodeStatus.COMPLETED, endTime: now, operator: currentUser?.name, notes });
        }
        const pos = timeline.findIndex(t => t.type === activeModal);
        const nextNode = pos >= 0 && pos < timeline.length - 1 ? timeline[pos + 1].type : undefined;
        if (nextNode) {
          const nextIdx = logs.findIndex(l => l.nodeType === nextNode);
          if (nextIdx >= 0) {
            if (logs[nextIdx].status !== ProcessNodeStatus.COMPLETED) logs[nextIdx] = { ...logs[nextIdx], status: ProcessNodeStatus.ACTIVE, startTime: now };
          } else {
            logs.push({ nodeType: nextNode, status: ProcessNodeStatus.ACTIVE, startTime: now });
          }
        }
        const newStatus = activeModal === ProcessNodeType.SHIPPING ? OrderStatus.COMPLETED : OrderStatus.PRODUCTION;
        updateOrder({ ...order, processLogs: logs, currentProcessNode: nextNode || order.currentProcessNode, status: newStatus } as any);
      }
    } catch {
      const now = new Date().toISOString();
      const logs: ProcessLog[] = order.processLogs.map(l => ({ ...l }));
      const idx = logs.findIndex(l => l.nodeType === activeModal);
      if (idx >= 0) {
        logs[idx] = { ...logs[idx], status: ProcessNodeStatus.COMPLETED, endTime: now, operator: currentUser?.name, notes };
      } else {
        logs.push({ nodeType: activeModal, status: ProcessNodeStatus.COMPLETED, endTime: now, operator: currentUser?.name, notes });
      }
      const pos = timeline.findIndex(t => t.type === activeModal);
      const nextNode = pos >= 0 && pos < timeline.length - 1 ? timeline[pos + 1].type : undefined;
      if (nextNode) {
        const nextIdx = logs.findIndex(l => l.nodeType === nextNode);
        if (nextIdx >= 0) {
          if (logs[nextIdx].status !== ProcessNodeStatus.COMPLETED) logs[nextIdx] = { ...logs[nextIdx], status: ProcessNodeStatus.ACTIVE, startTime: now };
        } else {
          logs.push({ nodeType: nextNode, status: ProcessNodeStatus.ACTIVE, startTime: now });
        }
      }
      const newStatus = activeModal === ProcessNodeType.SHIPPING ? OrderStatus.COMPLETED : OrderStatus.PRODUCTION;
      updateOrder({ ...order, processLogs: logs, currentProcessNode: nextNode || order.currentProcessNode, status: newStatus } as any);
    } finally {
      setIsProcessing(false);
      setActiveModal(null);
      setVendorName('');
      setContractAmount(0);
      setInspectorName('');
      setTestReport('');
      setCertificateNo('');
      setNameplateCode('');
      setManualUrl('');
    }
  };

  // ------------------------------------------------------------------
  // Action: Initial Review (Submit -> Production)
  // ------------------------------------------------------------------
  const handleReviewOrder = async (approved: boolean) => {
      if (!approved) {
          const reason = prompt("请输入驳回原因:");
          if (reason === null) return;
      }
      setIsProcessing(true);
      try {
        const res = await fetch(`${API_BASE}/api/orders/${order.id}/review`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ approved, operator: currentUser?.name })
        });
        if (res.ok) {
          const serverOrder = await res.json();
          updateOrder(serverOrder);
          setActiveTab('PROGRESS');
        } else if (res.status === 404) {
          const createRes = await fetch(`${API_BASE}/api/orders`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(order)
          });
          if (createRes.ok) {
            const retry = await fetch(`${API_BASE}/api/orders/${order.id}/review`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ approved, operator: currentUser?.name })
            });
            if (retry.ok) {
              const serverOrder = await retry.json();
              updateOrder(serverOrder);
              setActiveTab('PROGRESS');
            } else {
              const now = new Date().toISOString();
              let updatedLogs: ProcessLog[] = [...order.processLogs];
              const confirmIndex = updatedLogs.findIndex(l => l.nodeType === ProcessNodeType.CONFIRM);
              if (confirmIndex >= 0) {
                updatedLogs[confirmIndex] = { ...updatedLogs[confirmIndex], status: ProcessNodeStatus.COMPLETED, endTime: now, operator: currentUser?.name };
              } else {
                updatedLogs.unshift({ nodeType: ProcessNodeType.CONFIRM, status: ProcessNodeStatus.COMPLETED, endTime: now, operator: currentUser?.name });
              }
              const processingIndex = updatedLogs.findIndex(l => l.nodeType === ProcessNodeType.PROCESSING);
              if (processingIndex >= 0) {
                updatedLogs[processingIndex] = { ...updatedLogs[processingIndex], status: ProcessNodeStatus.ACTIVE, startTime: now };
              } else {
                updatedLogs.push({ nodeType: ProcessNodeType.PROCESSING, status: ProcessNodeStatus.ACTIVE, startTime: now });
              }
              updateOrder({ ...order, status: OrderStatus.PRODUCTION, processLogs: updatedLogs, currentProcessNode: ProcessNodeType.PROCESSING });
              setActiveTab('PROGRESS');
            }
          } else {
            const now = new Date().toISOString();
            let updatedLogs: ProcessLog[] = [...order.processLogs];
            const confirmIndex = updatedLogs.findIndex(l => l.nodeType === ProcessNodeType.CONFIRM);
            if (confirmIndex >= 0) {
              updatedLogs[confirmIndex] = { ...updatedLogs[confirmIndex], status: ProcessNodeStatus.COMPLETED, endTime: now, operator: currentUser?.name };
            } else {
              updatedLogs.unshift({ nodeType: ProcessNodeType.CONFIRM, status: ProcessNodeStatus.COMPLETED, endTime: now, operator: currentUser?.name });
            }
            const processingIndex = updatedLogs.findIndex(l => l.nodeType === ProcessNodeType.PROCESSING);
            if (processingIndex >= 0) {
              updatedLogs[processingIndex] = { ...updatedLogs[processingIndex], status: ProcessNodeStatus.ACTIVE, startTime: now };
            } else {
              updatedLogs.push({ nodeType: ProcessNodeType.PROCESSING, status: ProcessNodeStatus.ACTIVE, startTime: now });
            }
            updateOrder({ ...order, status: OrderStatus.PRODUCTION, processLogs: updatedLogs, currentProcessNode: ProcessNodeType.PROCESSING });
            setActiveTab('PROGRESS');
          }
        } else {
          const now = new Date().toISOString();
          let updatedLogs: ProcessLog[] = [...order.processLogs];
          const confirmIndex = updatedLogs.findIndex(l => l.nodeType === ProcessNodeType.CONFIRM);
          if (confirmIndex >= 0) {
            updatedLogs[confirmIndex] = { ...updatedLogs[confirmIndex], status: ProcessNodeStatus.COMPLETED, endTime: now, operator: currentUser?.name };
          } else {
            updatedLogs.unshift({ nodeType: ProcessNodeType.CONFIRM, status: ProcessNodeStatus.COMPLETED, endTime: now, operator: currentUser?.name });
          }
          const processingIndex = updatedLogs.findIndex(l => l.nodeType === ProcessNodeType.PROCESSING);
          if (processingIndex >= 0) {
            updatedLogs[processingIndex] = { ...updatedLogs[processingIndex], status: ProcessNodeStatus.ACTIVE, startTime: now };
          } else {
            updatedLogs.push({ nodeType: ProcessNodeType.PROCESSING, status: ProcessNodeStatus.ACTIVE, startTime: now });
          }
          updateOrder({ ...order, status: OrderStatus.PRODUCTION, processLogs: updatedLogs, currentProcessNode: ProcessNodeType.PROCESSING });
          setActiveTab('PROGRESS');
        }
      } catch {
        const now = new Date().toISOString();
        let updatedLogs: ProcessLog[] = [...order.processLogs];
        const confirmIndex = updatedLogs.findIndex(l => l.nodeType === ProcessNodeType.CONFIRM);
        if (confirmIndex >= 0) {
          updatedLogs[confirmIndex] = { ...updatedLogs[confirmIndex], status: ProcessNodeStatus.COMPLETED, endTime: now, operator: currentUser?.name };
        } else {
          updatedLogs.unshift({ nodeType: ProcessNodeType.CONFIRM, status: ProcessNodeStatus.COMPLETED, endTime: now, operator: currentUser?.name });
        }
        const processingIndex = updatedLogs.findIndex(l => l.nodeType === ProcessNodeType.PROCESSING);
        if (processingIndex >= 0) {
          updatedLogs[processingIndex] = { ...updatedLogs[processingIndex], status: ProcessNodeStatus.ACTIVE, startTime: now };
        } else {
          updatedLogs.push({ nodeType: ProcessNodeType.PROCESSING, status: ProcessNodeStatus.ACTIVE, startTime: now });
        }
        updateOrder({ ...order, status: OrderStatus.PRODUCTION, processLogs: updatedLogs, currentProcessNode: ProcessNodeType.PROCESSING });
        setActiveTab('PROGRESS');
      } finally {
        setIsProcessing(false);
      }
  };

  return (
    <div className="pb-32">
      {/* Header */}
      <div className="bg-primary text-white px-4 pt-4 pb-12 rounded-b-3xl shadow-md">
        <div className="flex items-center gap-3 mb-4">
          <button onClick={() => navigate(-1)} className="p-1 hover:bg-white/20 rounded-full transition-colors"><ChevronLeft /></button>
          <span className="font-medium text-lg">工单详情</span>
        </div>
        <div className="flex justify-between items-end">
          <div>
             <h1 className="text-2xl font-bold tracking-tight">{order.orderNumber}</h1>
             <p className="opacity-90 text-sm mt-1 flex items-center gap-1"><UserIcon className="w-3 h-3"/> {order.customerName}</p>
          </div>
          <Badge color={order.status === OrderStatus.COMPLETED ? 'green' : order.status === OrderStatus.PRODUCTION ? 'blue' : 'orange'} className="px-3 py-1 text-sm shadow-sm border-0">
              {order.status}
          </Badge>
        </div>
      </div>

      <div className="px-4 -mt-8 space-y-4">
        {/* Main Tabs */}
        <div className="bg-white rounded-xl shadow-lg shadow-slate-200/50 p-1 flex mb-2">
            <button 
                onClick={() => setActiveTab('PROGRESS')}
                className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-all ${activeTab === 'PROGRESS' ? 'bg-blue-50 text-primary shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}
            >
                生产进度
            </button>
            <button 
                onClick={() => setActiveTab('DETAILS')}
                className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-all ${activeTab === 'DETAILS' ? 'bg-blue-50 text-primary shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}
            >
                工单详情
            </button>
        </div>

        {activeTab === 'PROGRESS' && (
             <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-100 animate-slide-up">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="font-bold text-slate-800">当前阶段</h3>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium px-2 py-1 bg-slate-100 rounded text-slate-600">
                          {timeline.find(t => t.type === order.currentProcessNode)?.label || '已完成'}
                      </span>
                      {isProductionManager && order.status === OrderStatus.SUBMITTED && (
                        <Button size="sm" variant="primary" onClick={() => handleReviewOrder(true)} disabled={isProcessing}>
                          审核确认
                        </Button>
                      )}
                    </div>
                </div>
                
                <div className="relative border-l-2 border-slate-100 ml-3 space-y-8 pb-2">
                    {timeline.map((node, index) => {
                        const log = getCurrentLog(node.type);
                        const status = log?.status || ProcessNodeStatus.PENDING;
                        const isActive = status === ProcessNodeStatus.ACTIVE;
                        const isCompleted = status === ProcessNodeStatus.COMPLETED;

                        return (
                            <div key={node.type} className="relative pl-8 group">
                                {/* Vertical Line Cover for Active State */}
                                {index !== timeline.length - 1 && isCompleted && (
                                    <div className="absolute left-[-2px] top-4 w-0.5 h-full bg-green-500 -z-10" />
                                )}

                                {/* Dot */}
                                <div className={`absolute -left-[9px] top-0 w-4 h-4 rounded-full border-2 transition-all z-10 ${
                                    isCompleted ? 'border-green-500 bg-green-500 shadow-[0_0_0_4px_rgba(34,197,94,0.2)]' : 
                                    isActive ? 'border-primary bg-white animate-pulse shadow-[0_0_0_4px_rgba(42,101,204,0.2)]' : 'border-slate-300 bg-white'
                                }`}>
                                   {isCompleted && <CheckCircle size={12} className="text-white relative -top-0.5 -left-0.5" />}
                                </div>
                                
                                <div 
                                    onClick={() => {
                                      if (isActive && isProductionManager && node.type !== ProcessNodeType.CONFIRM) {
                                        handleNodeAction(node.type);
                                      } else if (isCompleted && isProductionManager) {
                                        setViewLog(log!);
                                      }
                                    }}
                                    className={`transition-all rounded-lg ${
                                        (isActive && isProductionManager && node.type !== ProcessNodeType.CONFIRM) || (isCompleted && isProductionManager)
                                        ? 'cursor-pointer' 
                                        : ''
                                    }`}
                                >
                                    <div className="flex justify-between items-center mb-1">
                                        <div className="flex items-center gap-2">
                                            <node.icon size={16} className={isActive ? 'text-primary' : isCompleted ? 'text-green-600' : 'text-slate-400'} />
                                            <span className={`font-medium text-sm ${isActive ? 'text-primary' : isCompleted ? 'text-slate-800' : 'text-slate-400'}`}>
                                                {node.label}
                                            </span>
                                        </div>
                                        {isCompleted && <span className="text-[10px] text-slate-400 font-mono">{log?.endTime ? new Date(log.endTime).toLocaleDateString() : ''}</span>}
                                    </div>
                                    
                                    {isActive && (
                                        <div className="mt-2">
                                            {isProductionManager && node.type !== ProcessNodeType.CONFIRM ? (
                                                <Button size="sm" variant="primary" className="w-full text-xs shadow-sm" onClick={() => handleNodeAction(node.type)}>
                                                    <Play size={12} className="mr-1"/> 确认完成本环节
                                                </Button>
                                            ) : (
                                                <div className="text-xs text-primary bg-blue-50 px-2 py-1.5 rounded border border-blue-100 flex items-center gap-2">
                                                    <Loader2 size={12} className="animate-spin" /> 进行中...
                                                </div>
                                            )}
                                        </div>
                                    )}
                                    {isActive && isProductionManager && node.type === ProcessNodeType.CONFIRM && (
                                        <div className="mt-2">
                                            <Button size="sm" variant="primary" className="w-full text-xs shadow-sm" onClick={() => handleReviewOrder(true)} disabled={isProcessing}>
                                                <Play size={12} className="mr-1"/> 审核确认
                                            </Button>
                                        </div>
                                    )}
                                    {isCompleted && log?.operator && (
                                        <div className="text-[10px] text-slate-400 mt-1 pl-6">
                                            操作人: {log.operator}
                                        </div>
                                    )}
                                    {isProductionManager && (isActive || isCompleted) && node.type === ProcessNodeType.PROCUREMENT && (
                                        (() => {
                                          let showReceive = false;
                                          try {
                                            const obj = log?.notes ? JSON.parse(log.notes as string) : null;
                                            if (obj && obj.purchasePlan && obj.purchasePlan.length > 0 && !obj.receivedAt) showReceive = true;
                                          } catch {}
                                          return showReceive ? (
                                            <div className="mt-2">
                                              <Button size="sm" variant="secondary" className="w-full text-xs shadow-sm" onClick={receiveProcurement} disabled={isProcessing}>
                                                入库并记录费用
                                              </Button>
                                            </div>
                                          ) : null;
                                        })()
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        )}

        {activeTab === 'DETAILS' && (
            <div className="space-y-4 animate-slide-up">
                 {/* Basic Info */}
                 <Card>
                    <h3 className="font-bold text-slate-800 mb-3 text-sm">基本信息</h3>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                            <span className="text-slate-400 block text-xs">产品型号</span>
                            <span className="font-medium">{order.productConfig.model}</span>
                        </div>
                         <div>
                            <span className="text-slate-400 block text-xs">订单数量</span>
                            <span className="font-medium">{order.quantity} 套</span>
                        </div>
                        <div>
                            <span className="text-slate-400 block text-xs">尺寸规格</span>
                            <span className="font-medium">{order.productConfig.width}x{order.productConfig.height}x{order.productConfig.depth}</span>
                        </div>
                        <div>
                            <span className="text-slate-400 block text-xs">交货日期</span>
                            <span className="font-medium">{order.deliveryDate}</span>
                        </div>
                    </div>
                 </Card>

                 {/* Processing Config */}
                 <Card>
                    <h3 className="font-bold text-slate-800 mb-3 text-sm flex items-center gap-2">
                        <Box size={16} className="text-primary"/> 加工配置清单
                    </h3>
                    <div className="bg-slate-50 rounded-lg p-2 space-y-2">
                        {order.productConfig.processingItems.map((item, idx) => (
                            <div key={idx} className="flex justify-between text-sm px-2">
                                <span className="text-slate-600">{item.name}</span>
                                <span className="font-medium">x {item.quantity}</span>
                            </div>
                        ))}
                    </div>
                 </Card>

                 {/* BOM / Accessories */}
                 <Card>
                    <h3 className="font-bold text-slate-800 mb-3 text-sm flex items-center gap-2">
                        <Cpu size={16} className="text-primary"/> 配件与设备 (单套)
                    </h3>
                    {order.items && order.items.length > 0 ? (
                        <div className="space-y-2">
                            {order.items.map((item) => (
                                <div key={item.id} className="flex justify-between text-sm border-b border-slate-50 pb-2 last:border-0 items-center">
                                    <div className="flex items-center gap-2">
                                        <Badge color={item.category === 'EQUIPMENT' ? 'orange' : 'blue'}>
                                            {item.category === 'EQUIPMENT' ? '设备' : '配件'}
                                        </Badge>
                                        <span className="text-slate-700">{item.name}</span>
                                    </div>
                                    <span className="font-medium">x {item.quantity}</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-xs text-slate-400 text-center py-2">无额外配件</div>
                    )}
                 </Card>

                  {/* Painting */}
                  <Card>
                    <h3 className="font-bold text-slate-800 mb-3 text-sm flex items-center gap-2">
                        <Palette size={16} className="text-primary"/> 涂装工艺
                    </h3>
                    <div className="space-y-4 text-sm">
                        <div className="flex justify-between items-center">
                            <span className="text-slate-600">喷涂颜色</span>
                            <div className="text-right">
                                <span className="font-medium block">{order.color || '-'}</span>
                                {order.paintingImage && (
                                    <a href={order.paintingImage} target="_blank" rel="noreferrer" className="text-xs text-primary flex items-center justify-end gap-1 mt-1">
                                        <ImageIcon size={10} /> 查看色卡
                                    </a>
                                )}
                            </div>
                        </div>
                         <div className="border-t border-slate-50 pt-2">
                            <div className="flex justify-between items-center mb-1">
                                <span className="text-slate-600">UV 样式</span>
                                <span className="font-medium">{order.uvStyle || '-'}</span>
                            </div>
                            {(order.uvDescription || order.uvImage) && (
                                <div className="bg-slate-50 p-3 rounded-lg mt-2 border border-slate-100">
                                    {order.uvDescription && <p className="text-xs text-slate-600 mb-2 italic">"{order.uvDescription}"</p>}
                                    {order.uvImage && (
                                         <a href={order.uvImage} target="_blank" rel="noreferrer" className="text-xs text-primary flex items-center gap-1 font-medium">
                                            <ImageIcon size={12} /> 查看UV参考图
                                        </a>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                 </Card>

                 {currentUser?.role === Role.ADMIN && (
                   <Card>
                     <h3 className="font-bold text-slate-800 mb-3 text-sm">费用明细（生产环节）</h3>
                     <div className="divide-y">
                       {order.processLogs.map((log, idx) => {
                         let label = timeline.find(t => t.type === log.nodeType)?.label;
                         let amount: number | null = null;
                         let vendor: string | null = null;
                         try {
                           if (log.notes) {
                             const obj = JSON.parse(log.notes as string);
                             if (log.nodeType === ProcessNodeType.PROCUREMENT) {
                               amount = (obj.receivedTotal ?? obj.purchaseTotal) ?? null;
                             } else {
                               amount = typeof obj.contractAmount === 'number' ? obj.contractAmount : null;
                               vendor = obj.vendorName ?? null;
                             }
                           }
                         } catch {}
                         if (amount == null) return null;
                         return (
                           <div key={idx} className="flex justify-between items-center py-2">
                             <div className="text-sm text-slate-700">
                               <div className="font-medium">{label}</div>
                               <div className="text-xs text-slate-500">{vendor || ''}</div>
                             </div>
                             <div className="text-right font-bold text-slate-800">¥{amount.toLocaleString()}</div>
                           </div>
                         );
                       })}
                       {order.processLogs.filter(l => {
                         try {
                           if (!l.notes) return false;
                           const obj = JSON.parse(l.notes as string);
                           if (l.nodeType === ProcessNodeType.PROCUREMENT) return obj.receivedTotal != null || obj.purchaseTotal != null;
                           return typeof obj.contractAmount === 'number';
                         } catch { return false; }
                       }).length === 0 && (
                         <div className="text-center py-8 text-xs text-slate-400">暂无费用记录</div>
                       )}
                     </div>
                     <div className="text-right mt-2 text-sm">
                       <span className="text-slate-600">项目费用合计</span>
                       <span className="ml-2 font-bold text-slate-800">¥{
                         (() => {
                           try {
                             const nums = order.processLogs.map(l => {
                               if (!l.notes) return 0;
                               const obj = JSON.parse(l.notes as string);
                               if (l.nodeType === ProcessNodeType.PROCUREMENT) {
                                 return Number(obj.receivedTotal ?? obj.purchaseTotal ?? 0);
                               }
                               return Number(obj.contractAmount ?? 0);
                             });
                             return nums.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0).toLocaleString();
                           } catch {
                             return '0';
                           }
                         })()
                       }</span>
                     </div>
                   </Card>
                 )}
            </div>
        )}
      </div>

      {/* Sales View Warning */}
      {isSales && order.status === OrderStatus.SUBMITTED && (
          <div className="fixed bottom-0 left-0 right-0 bg-orange-50 p-4 border-t border-orange-100 z-30 text-center">
             <div className="text-orange-800 flex items-center justify-center gap-2 text-sm font-medium">
                 <AlertCircle size={16} /> 等待生产经理审核确认
             </div>
          </div>
      )}

      {/* Production Manager Review Action Bar (Fixed Bottom) */}
      {isProductionManager && order.status === OrderStatus.SUBMITTED && (
          <div className="fixed bottom-0 left-0 right-0 bg-white p-4 border-t border-slate-200 z-50 flex gap-3 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)] safe-pb">
            <Button variant="danger" className="flex-1" onClick={() => handleReviewOrder(false)} disabled={isProcessing}>
               <XCircle size={18} className="mr-2"/> 驳回
            </Button>
            <Button className="flex-[2]" onClick={() => handleReviewOrder(true)} disabled={isProcessing}>
               {isProcessing ? <Loader2 size={18} className="animate-spin mr-2" /> : <Play size={18} className="mr-2"/>}
               确认审核 & 启动生产
            </Button>
          </div>
      )}

      {/* Node Action Modal */}
      {activeModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-4 backdrop-blur-[2px]" onClick={(e) => e.stopPropagation()}>
            <div className="bg-white w-full sm:w-96 rounded-2xl p-6 animate-slide-up shadow-2xl">
                <div className="flex items-center gap-3 mb-4 text-slate-800">
                    <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-primary">
                        <CheckCircle size={20} />
                    </div>
                    <div>
                        <h3 className="font-bold text-lg">确认完成节点</h3>
                        <p className="text-xs text-slate-500">{timeline.find(t => t.type === activeModal)?.label}</p>
                    </div>
                </div>
                
                {activeModal === ProcessNodeType.PROCUREMENT ? (
                  <div className="mb-6">
                    <div className="text-sm font-bold text-slate-800 mb-2">采购需求对比</div>
                    <div className="space-y-2">
                      {(order.productConfig.bomItems || []).map(b => {
                        const inv = inventory.find(i => i.id === b.itemId);
                        const need = b.quantity * order.quantity;
                        const stock = inv?.stock || 0;
                        const shortage = Math.max(0, need - stock);
                        return (
                          <div key={b.itemId} className="flex justify-between items-center bg-slate-50 p-2 rounded border border-slate-100">
                            <div className="text-sm text-slate-700">{inv?.name || b.itemId}</div>
                            <div className="text-xs text-slate-600 flex items-center gap-3">
                              <span>需求 {need}</span>
                              <span>库存 {stock}</span>
                              <span className={`${shortage>0?'text-red-600 font-medium':'text-green-600'}`}>{shortage>0?`缺 ${shortage}`:'足量'}</span>
                              {shortage>0 && <span className="text-slate-800">预计金额 ¥{((inv?.price||0)*shortage).toFixed(2)}</span>}
                            </div>
                          </div>
                        );
                      })}
                      <div className="text-right text-sm font-bold text-slate-800">
                        合计预计金额 ¥{
                          ((order.productConfig.bomItems||[]).reduce((sum,b)=>{const inv=inventory.find(i=>i.id===b.itemId);const need=b.quantity*order.quantity;const stock=inv?.stock||0;const shortage=Math.max(0,need-stock);return sum+(shortage*(inv?.price||0));},0)).toFixed(2)
                        }
                      </div>
                    </div>
                  </div>
                ) : (activeModal === ProcessNodeType.PROCESSING || activeModal === ProcessNodeType.PAINTING || activeModal === ProcessNodeType.UV || activeModal === ProcessNodeType.SHIPPING) ? (
                  <div className="mb-6 space-y-3">
                    <div className="text-sm font-bold text-slate-800">{activeModal === ProcessNodeType.PROCESSING ? '加工厂家与合同金额' : activeModal === ProcessNodeType.PAINTING ? '喷涂厂家与合同金额' : activeModal === ProcessNodeType.UV ? 'UV 厂家与合同金额' : '运输公司与合同金额'}</div>
                    <div className="space-y-2">
                      {activeModal === ProcessNodeType.PAINTING && (
                        <div className="bg-slate-50 p-2 rounded border border-slate-100 flex items-center justify-between">
                          <div className="text-xs text-slate-600">销售选择颜色</div>
                          <div className="flex items-center gap-2">
                            {order.paintingImage && (
                              <img src={order.paintingImage} alt="Color" className="h-8 w-8 rounded border border-slate-200 object-cover" />
                            )}
                            <span className="text-sm font-medium text-slate-800">{order.color || '-'}</span>
                          </div>
                        </div>
                      )}
                      {activeModal === ProcessNodeType.PROCESSING && (
                        <Select 
                          label="选择加工厂家"
                          value={vendorName}
                          onChange={e => setVendorName((e.target as HTMLSelectElement).value)}
                          options={[{ value: '', label: '请选择' }, ...((vendors || []).filter(v => v.type === 'PROCESSING').map(v => ({ value: v.name, label: v.name })))]}
                        />
                      )}
                      <input 
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm"
                        placeholder={activeModal === ProcessNodeType.PAINTING ? '请输入喷涂厂家名称' : '或手动输入厂家/机构名称'}
                        value={vendorName}
                        onChange={e => setVendorName(e.target.value)}
                      />
                      <input 
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm"
                        placeholder={activeModal === ProcessNodeType.PAINTING ? '请输入喷涂价格 (¥，可填 0)' : '请输入合同金额 (¥)'}
                        type="number"
                        value={contractAmount}
                        onChange={e => setContractAmount(Number(e.target.value))}
                      />
                    </div>
                  </div>
                ) : activeModal === ProcessNodeType.INSPECTION ? (
                  <div className="mb-6 space-y-3">
                    <div className="text-sm font-bold text-slate-800">检验信息</div>
                    <div className="space-y-2">
                      <input
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm"
                        placeholder="请输入检验人员姓名"
                        value={inspectorName}
                        onChange={e => setInspectorName(e.target.value)}
                      />
                      <textarea
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm h-24"
                        placeholder="出厂检测报告内容（可不填）"
                        value={testReport}
                        onChange={e => setTestReport(e.target.value)}
                      />
                      <input
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm"
                        placeholder="合格证编号（可不填）"
                        value={certificateNo}
                        onChange={e => setCertificateNo(e.target.value)}
                      />
                      <input
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm"
                        placeholder="铭牌编号（可不填）"
                        value={nameplateCode}
                        onChange={e => setNameplateCode(e.target.value)}
                      />
                      <input
                        className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm"
                        placeholder="说明书下载页（URL，可不填）"
                        value={manualUrl}
                        onChange={e => setManualUrl(e.target.value)}
                      />
                      <div className="mt-3 space-y-2">
                        <div className="text-xs font-bold text-slate-800">产品文档下载</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <a
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-primary text-center"
                            href={order.productConfig?.certificateUrl || ''}
                            target="_blank"
                            rel="noreferrer"
                          >{order.productConfig?.certificateUrl ? '下载合格证' : '无合格证'}</a>
                          <a
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-primary text-center"
                            href={order.productConfig?.nameplateUrl || ''}
                            target="_blank"
                            rel="noreferrer"
                          >{order.productConfig?.nameplateUrl ? '下载铭牌' : '无铭牌'}</a>
                          <a
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-primary text-center"
                            href={order.productConfig?.manualUrl || ''}
                            target="_blank"
                            rel="noreferrer"
                          >{order.productConfig?.manualUrl ? '下载说明书' : '无说明书'}</a>
                          <a
                            className="px-3 py-2 bg-slate-50 border border-slate-200 rounded text-xs text-primary text-center"
                            href={order.productConfig?.blueprintUrl || ''}
                            target="_blank"
                            rel="noreferrer"
                          >{order.productConfig?.blueprintUrl ? '查看图纸' : '无图纸'}</a>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-slate-600 mb-6 bg-slate-50 p-3 rounded-lg border border-slate-100">
                    确认当前工序已完成，可以流转至下一环节？
                  </p>
                )}

                {activeModal === ProcessNodeType.SHIPPING && (
                    <div className="mb-4">
                        <button className="w-full h-24 border-2 border-dashed border-slate-300 rounded-lg flex flex-col items-center justify-center text-slate-400 hover:border-primary hover:text-primary transition-colors bg-slate-50">
                            <Camera size={24} />
                            <span className="text-xs mt-1">上传回执单/现场照片</span>
                        </button>
                    </div>
                )}

                <div className="flex gap-3">
                    <Button variant="secondary" className="flex-1" onClick={() => setActiveModal(null)} disabled={isProcessing}>取消</Button>
                    <Button className="flex-1" onClick={confirmAction} disabled={isProcessing}>
                        {isProcessing ? <Loader2 size={18} className="animate-spin mr-2" /> : <CheckCircle size={18} className="mr-2" />}
                        {activeModal === ProcessNodeType.PROCUREMENT ? '生成采购订单并完成' : '确认完成'}
                    </Button>
                </div>
            </div>
        </div>
      )}

      {viewLog && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-4 backdrop-blur-[2px]" onClick={(e) => e.stopPropagation()}>
          <div className="bg-white w-full sm:w-96 rounded-2xl p-6 animate-slide-up shadow-2xl">
            <div className="flex items-center gap-3 mb-4 text-slate-800">
              <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-primary">
                <CheckCircle size={20} />
              </div>
              <div>
                <h3 className="font-bold text-lg">环节信息</h3>
                <p className="text-xs text-slate-500">{timeline.find(t => t.type === viewLog.nodeType)?.label}</p>
              </div>
            </div>
            <div className="space-y-3 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">操作人</span>
                <span className="font-medium">{viewLog.operator || '-'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">完成时间</span>
                <span className="font-medium">{viewLog.endTime ? new Date(viewLog.endTime).toLocaleString() : '-'}</span>
              </div>
            </div>
            {(() => {
              try {
                const obj = viewLog.notes ? JSON.parse(viewLog.notes as string) : null;
                if (viewLog.nodeType === ProcessNodeType.PROCUREMENT) {
                  const plan = (obj?.purchasePlan || []) as Array<{ name?: string; shortage?: number; price?: number; total?: number }>;
                  const total = Number(obj?.receivedTotal ?? obj?.purchaseTotal ?? 0);
                  return (
                    <div className="space-y-2 mb-4">
                      <div className="text-sm font-bold text-slate-800 mb-2">采购明细</div>
                      {plan.length > 0 ? plan.map((p, idx) => (
                        <div key={idx} className="flex justify-between items-center bg-slate-50 p-2 rounded border border-slate-100">
                          <div className="text-sm text-slate-700">{p.name || '-'}</div>
                          <div className="text-xs text-slate-600 flex items-center gap-3">
                            <span>缺口 {p.shortage ?? 0}</span>
                            <span>单价 ¥{(p.price ?? 0).toLocaleString()}</span>
                            <span className="text-slate-800">合计 ¥{(p.total ?? 0).toLocaleString()}</span>
                          </div>
                        </div>
                      )) : <div className="text-center text-xs text-slate-400 py-6">无采购明细</div>}
                      <div className="text-right text-sm font-bold text-slate-800">采购总额 ¥{total.toLocaleString()}</div>
                    </div>
                  );
                } else if (viewLog.nodeType === ProcessNodeType.INSPECTION) {
                  const inspector = obj?.inspectorName;
                  const report = obj?.testReport;
                  const cert = obj?.certificateNo;
                  const nameplate = obj?.nameplateCode;
                  const manual = obj?.manualUrl;
                  return (
                    <div className="space-y-3 mb-4">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">检验人员</span>
                        <span className="font-medium">{inspector || '-'}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">合格证</span>
                        <span className="font-medium">{cert || '-'}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">铭牌</span>
                        <span className="font-medium">{nameplate || '-'}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">说明书下载页</span>
                        <span className="font-medium break-all">{manual || '-'}</span>
                      </div>
                      <div className="text-sm">
                        <div className="text-slate-600 mb-1">出厂检测报告</div>
                        <div className="bg-slate-50 p-2 rounded border border-slate-100 text-slate-700 min-h-[40px]">
                          {report || '无检测内容'}
                        </div>
                      </div>
                    </div>
                  );
                } else {
                  const vendor = obj?.vendorName;
                  const amt = obj?.contractAmount;
                  return (
                    <div className="space-y-3 mb-4">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">厂家/机构</span>
                        <span className="font-medium">{vendor || '-'}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">合同金额</span>
                        <span className="font-bold text-slate-800">{typeof amt === 'number' ? `¥${amt.toLocaleString()}` : '-'}</span>
                      </div>
                    </div>
                  );
                }
              } catch {
                return <div className="text-center text-xs text-slate-400 py-6">无记录</div>;
              }
            })()}
            <div className="flex gap-3">
              <Button variant="secondary" className="flex-1" onClick={() => setViewLog(null)}>关闭</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Helper Icon for User
const UserIcon = ({className}: {className?: string}) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
)

export default OrderDetail;
