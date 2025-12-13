
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Card, Badge, Input, Button } from '../../components/UIComponents';
import { ChevronLeft, Search, Clock, User, Activity, DollarSign, Box } from 'lucide-react';

const SystemLogs: React.FC = () => {
  const navigate = useNavigate();
  const { systemLogs, orders } = useApp();
  const [search, setSearch] = useState('');

  const filteredLogs = systemLogs.filter(log => 
    log.details.toLowerCase().includes(search.toLowerCase()) ||
    log.operatorName.toLowerCase().includes(search.toLowerCase())
  );

  const getActionColor = (action: string) => {
    switch (action) {
      case 'CREATE': return 'green';
      case 'UPDATE': return 'blue';
      case 'DELETE': return 'red';
      default: return 'gray';
    }
  };

  return (
    <div className="pb-20">
      {/* Header */}
      <div className="bg-white px-4 py-3 border-b flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2">
            <button onClick={() => navigate(-1)} className="p-1 hover:bg-slate-100 rounded-full">
                <ChevronLeft className="text-slate-600" />
            </button>
            <h2 className="text-lg font-bold flex items-center gap-2 text-slate-800">
                <Activity className="text-primary" /> 操作日志
            </h2>
        </div>
        <Button size="sm" onClick={() => navigate('/admin/expenses')}>费用管理</Button>
      </div>

      <div className="p-4 space-y-4">
        {/* Search */}
        <div className="relative">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
            <input 
                className="w-full pl-9 pr-4 py-2 bg-white rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-primary"
                placeholder="搜索操作人或内容..."
                value={search}
                onChange={e => setSearch(e.target.value)}
            />
        </div>

        {/* 费用明细 */}
        <Card className="space-y-2">
          <div className="flex items-center gap-2 mb-1">
            <DollarSign size={16} className="text-primary" />
            <span className="font-bold text-slate-800 text-sm">项目花费明细（加工环节）</span>
          </div>
          <div className="space-y-2">
            {orders.flatMap(o => o.processLogs.filter(l => l.nodeType === 'PROCESSING' && l.notes)).map((log, idx) => {
              let vendor = '';
              let amount: number | null = null;
              try {
                const obj = JSON.parse(log.notes as string);
                vendor = obj.vendorName || '';
                amount = obj.contractAmount ?? null;
              } catch {}
              const order = orders.find(or => or.processLogs.includes(log));
              return (
                <div key={idx} className="flex justify-between items-center text-sm bg-slate-50 p-2 rounded border border-slate-100">
                  <div className="flex items-center gap-2 text-slate-700">
                    <Box size={14} className="text-slate-400" />
                    <span>{order?.orderNumber}</span>
                    <span className="text-slate-400">/ 加工厂家: {vendor || '-'}</span>
                  </div>
                  <div className="text-slate-800 font-bold">{amount != null ? `¥${amount.toLocaleString()}` : '-'}</div>
                </div>
              );
            })}
            {orders.flatMap(o => o.processLogs.filter(l => l.nodeType === 'PROCESSING' && l.notes)).length === 0 && (
              <div className="text-xs text-slate-400">暂无记录</div>
            )}
          </div>
        </Card>

        {/* 操作日志列表 */}
        <div className="space-y-3">
            {filteredLogs.map(log => (
                <Card key={log.id} className="flex flex-col gap-2">
                    <div className="flex justify-between items-start">
                        <div className="flex items-center gap-2">
                            <Badge color={getActionColor(log.action)}>{log.action}</Badge>
                            <span className="font-bold text-slate-800 text-sm">{log.targetType}</span>
                        </div>
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                            <Clock size={12} />
                            {new Date(log.timestamp).toLocaleString()}
                        </span>
                    </div>
                    
                    <p className="text-sm text-slate-700 font-medium">
                        {log.details}
                    </p>

                    <div className="flex items-center gap-1 text-xs text-slate-500 border-t border-slate-50 pt-2 mt-1">
                        <User size={12} />
                        操作人: <span className="text-slate-700">{log.operatorName}</span>
                    </div>
                </Card>
            ))}
            
            {filteredLogs.length === 0 && (
                <div className="text-center py-10 text-slate-400">
                    无相关日志记录
                </div>
            )}
        </div>
        
        <div className="text-center text-xs text-slate-400 mt-6">
            日志保留周期: 6个月
        </div>
      </div>
    </div>
  );
};

export default SystemLogs;
