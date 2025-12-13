import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Card, Button, Input, Select } from '../../components/UIComponents';
import { ChevronLeft, DollarSign, Filter, Download } from 'lucide-react';

const Expenses: React.FC = () => {
  const navigate = useNavigate();
  const { orders, inventory } = useApp();
  const [customer, setCustomer] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const rows = useMemo(() => {
    const list: Array<{ orderNumber: string; customerName: string; vendorName: string; amount: number; timestamp: string; node: string }> = [];
    orders.forEach(o => {
      o.processLogs.forEach(l => {
        if (l.notes) {
          try {
            const obj = JSON.parse(l.notes as string);
            if (l.nodeType === 'PROCUREMENT') {
              const amt = Number(obj.receivedTotal ?? obj.purchaseTotal ?? 0);
              if (amt > 0) list.push({ orderNumber: o.orderNumber, customerName: o.customerName, vendorName: '采购计划', amount: amt, timestamp: l.endTime || l.startTime || o.createdAt, node: l.nodeType });
            } else {
              const vendor = obj.vendorName;
              const amt = obj.contractAmount;
              if (vendor && typeof amt === 'number') {
                list.push({ orderNumber: o.orderNumber, customerName: o.customerName, vendorName: vendor, amount: amt, timestamp: l.endTime || l.startTime || o.createdAt, node: l.nodeType });
              }
            }
          } catch {}
        }
      });

      const hasProcurementNote = o.processLogs.some(l => l.nodeType === 'PROCUREMENT' && l.notes);
      if (!hasProcurementNote && o.productConfig?.bomItems && o.quantity) {
        const plan = o.productConfig.bomItems.map(b => {
          const inv = inventory.find(i => i.id === b.itemId);
          const need = b.quantity * o.quantity;
          const stock = inv?.stock || 0;
          const shortage = Math.max(0, need - stock);
          const price = inv?.price || 0;
          const total = price * shortage;
          return { total };
        });
        const purchaseTotal = plan.reduce((sum, x) => sum + x.total, 0);
        if (purchaseTotal > 0) {
          list.push({ orderNumber: o.orderNumber, customerName: o.customerName, vendorName: '采购计划（预计）', amount: purchaseTotal, timestamp: o.createdAt, node: 'PROCUREMENT' });
        }
      }
    });
    return list;
  }, [orders, inventory]);

  const filtered = useMemo(() => {
    return rows.filter(r => {
      if (customer && !r.customerName.includes(customer)) return false;
      if (dateFrom && new Date(r.timestamp) < new Date(dateFrom)) return false;
      if (dateTo && new Date(r.timestamp) > new Date(dateTo)) return false;
      return true;
    });
  }, [rows, customer, dateFrom, dateTo]);

  const total = useMemo(() => filtered.reduce((sum, r) => sum + r.amount, 0), [filtered]);

  const consolidated = useMemo(() => {
    const workingStock: Record<string, number> = {};
    inventory.forEach(i => { workingStock[i.id] = i.stock || 0; });

    const agg: Record<string, { itemId: string; name: string; unit?: string; price?: number; shortage: number } > = {};

    const pendingOrders = orders.filter(o => {
      const log = o.processLogs.find(l => l.nodeType === 'PROCUREMENT');
      return !log || log.status !== 'COMPLETED';
    });

    pendingOrders.forEach(o => {
      const procurementLog = o.processLogs.find(l => l.nodeType === 'PROCUREMENT');
      let plan: Array<{ itemId: string; name?: string; shortage: number; price?: number } > | null = null;
      if (procurementLog?.notes) {
        try {
          const obj = JSON.parse(procurementLog.notes as string);
          if (Array.isArray(obj.purchasePlan)) plan = obj.purchasePlan;
        } catch {}
      }

      if (plan) {
        plan.forEach(p => {
          const inv = inventory.find(i => i.id === p.itemId);
          const key = p.itemId;
          if (!agg[key]) agg[key] = { itemId: p.itemId, name: p.name || inv?.name || p.itemId, unit: inv?.unit, price: inv?.price, shortage: 0 };
          agg[key].shortage += Math.max(0, p.shortage || 0);
        });
      } else {
        (o.productConfig.bomItems || []).forEach(b => {
          const inv = inventory.find(i => i.id === b.itemId);
          const need = b.quantity * o.quantity;
          const available = workingStock[b.itemId] ?? 0;
          const consume = Math.min(available, need);
          const shortage = Math.max(0, need - available);
          workingStock[b.itemId] = available - consume;
          const key = b.itemId;
          if (!agg[key]) agg[key] = { itemId: b.itemId, name: inv?.name || b.itemId, unit: inv?.unit, price: inv?.price, shortage: 0 };
          agg[key].shortage += shortage;
        });
      }
    });

    const rows = Object.values(agg).filter(r => r.shortage > 0).map(r => ({
      ...r,
      amount: (r.price || 0) * r.shortage
    }));
    const total = rows.reduce((sum, x) => sum + x.amount, 0);
    return { rows, total };
  }, [orders, inventory]);

  const exportCSV = () => {
    const header = ['订单编号', '客户', '加工厂家', '合同金额', '时间'];
    const lines = [header.join(',')].concat(filtered.map(r => [r.orderNumber, r.customerName, r.vendorName, r.amount, new Date(r.timestamp).toLocaleString()].join(',')));
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `费用明细_${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportConsolidatedCSV = () => {
    const header = ['物料', '缺口数量', '单位', '单价(¥)', '合计(¥)'];
    const lines = [header.join(',')].concat(
      consolidated.rows.map(r => [
        r.name,
        r.shortage,
        r.unit || '',
        r.price ?? 0,
        r.amount
      ].join(','))
    );
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `缺料汇总采购单_${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="pb-24">
      <div className="bg-white px-4 py-3 border-b flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <button onClick={() => navigate(-1)} className="p-1"><ChevronLeft /></button>
          <h2 className="font-bold text-lg flex items-center gap-2 text-slate-800"><DollarSign className="text-primary" /> 费用管理</h2>
        </div>
        <Button size="sm" onClick={exportCSV}><Download size={16} className="mr-1" /> 导出 CSV</Button>
      </div>

      <div className="p-4 space-y-4">
        <Card>
          <div className="flex items-center gap-2 mb-3 text-slate-700"><Filter size={16} /> 筛选</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="客户" value={customer} onChange={e => setCustomer(e.target.value)} />
            <Input label="开始日期" type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
            <Input label="结束日期" type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
          </div>
        </Card>

        <Card>
          <div className="flex justify-between items-center mb-3">
            <span className="font-bold text-slate-800">费用列表（采购/加工/喷涂/UV/检验/运输）</span>
            <span className="text-sm text-slate-600">总计: <span className="font-bold text-slate-800">¥{total.toLocaleString()}</span></span>
          </div>
          <div className="divide-y">
            {filtered.map((r, idx) => (
              <div key={idx} className="flex justify-between items-center py-2">
                <div className="text-sm text-slate-700">
                  <div className="font-medium">{r.orderNumber}</div>
                  <div className="text-xs text-slate-500">{r.customerName}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-slate-700">{r.vendorName}</div>
                  <div className="text-sm font-bold text-slate-800">¥{r.amount.toLocaleString()}</div>
                  <div className="text-[10px] text-slate-400">{new Date(r.timestamp).toLocaleString()}</div>
                </div>
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="text-center py-10 text-slate-400 text-sm">暂无费用记录</div>
            )}
          </div>
        </Card>

        <Card>
          <div className="flex justify-between items-center mb-3">
            <span className="font-bold text-slate-800">采购计划费用（预计）</span>
          </div>
          <div className="divide-y">
            {orders.flatMap(o => o.processLogs.filter(l => l.nodeType === 'PROCUREMENT' && l.notes)).map((log, idx) => {
              let total: number | null = null;
              try {
                const obj = JSON.parse(log.notes as string);
                total = obj.purchaseTotal ?? null;
              } catch {}
              const order = orders.find(or => or.processLogs.includes(log));
              return (
                <div key={idx} className="flex justify-between items-center py-2">
                  <div className="text-sm text-slate-700">
                    <div className="font-medium">{order?.orderNumber}</div>
                    <div className="text-xs text-slate-500">{order?.customerName}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-slate-800">{total != null ? `¥${total.toLocaleString()}` : '-'}</div>
                    <div className="text-[10px] text-slate-400">{log.endTime ? new Date(log.endTime).toLocaleString() : ''}</div>
                  </div>
                </div>
              );
            })}
            {orders.flatMap(o => o.processLogs.filter(l => l.nodeType === 'PROCUREMENT' && l.notes)).length === 0 && (
              <div className="text-center py-10 text-slate-400 text-sm">暂无采购计划</div>
            )}
          </div>
        </Card>

        <Card>
          <div className="flex justify-between items-center mb-3">
            <span className="font-bold text-slate-800">缺料汇总采购单</span>
            <div className="flex items-center gap-3">
              <span className="text-sm text-slate-600">合计: <span className="font-bold text-slate-800">¥{consolidated.total.toLocaleString()}</span></span>
              <Button size="sm" variant="ghost" onClick={exportConsolidatedCSV}><Download size={16} className="mr-1" /> 导出采购单</Button>
            </div>
          </div>
          <div className="text-[12px] text-slate-500 mb-2">提示：库存未维护单价的物料，合计按 0 计。请在库存中补充 price。</div>
          <div className="divide-y">
            {consolidated.rows.map((row, idx) => (
              <div key={idx} className="grid grid-cols-5 gap-2 py-2 items-center text-sm">
                <div className="col-span-2 text-slate-700">{row.name}</div>
                <div className="text-slate-500">缺 {row.shortage}{row.unit || ''}</div>
                <div className="text-slate-500">单价 {row.price ? `¥${row.price}` : '-'}</div>
                <div className="text-right font-bold text-slate-800">¥{row.amount.toLocaleString()}</div>
              </div>
            ))}
            {consolidated.rows.length === 0 && (
              <div className="text-center py-10 text-slate-400 text-sm">暂无缺料</div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Expenses;
