
import React from 'react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { Card } from '../components/UIComponents';
import { OrderStatus, Role } from '../types';
import { PlusCircle, FileText, Search, Package, Clock, AlertCircle, CheckCircle, Settings, Layers, Activity, Users } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const Dashboard: React.FC = () => {
  const { currentUser, orders } = useApp();
  const navigate = useNavigate();

  const stats = {
    pending: orders.filter(o => o.status === OrderStatus.SUBMITTED).length,
    active: orders.filter(o => o.status === OrderStatus.PRODUCTION).length,
    completed: orders.filter(o => o.status === OrderStatus.COMPLETED).length,
    total: orders.length
  };

  const data = [
    { name: '待处理', value: stats.pending, color: '#FF9F40' },
    { name: '生产中', value: stats.active, color: '#2A65CC' },
    { name: '已完成', value: stats.completed, color: '#00B42A' },
  ];

  return (
    <div className="p-4 space-y-6">
      {/* Quick Status Cards */}
      <div className="flex overflow-x-auto space-x-3 pb-2 no-scrollbar">
        <StatusCard title="待处理" count={stats.pending} color="bg-orange-100 text-orange-700" icon={Clock} />
        <StatusCard title="生产中" count={stats.active} color="bg-blue-100 text-blue-700" icon={Search} />
        <StatusCard title="已完成" count={stats.completed} color="bg-green-100 text-green-700" icon={CheckCircle} />
      </div>

      {/* Chart Section */}
      <Card>
        <h3 className="text-sm font-semibold text-slate-700 mb-4">工单概览</h3>
        <div className="h-40 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ left: -20 }}>
              <XAxis type="number" hide />
              <YAxis dataKey="name" type="category" width={70} tick={{fontSize: 12}} />
              <Tooltip cursor={{fill: 'transparent'}} />
              <Bar dataKey="value" barSize={20} radius={[0, 4, 4, 0]}>
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Role Actions */}
      <div>
        <h3 className="text-sm font-bold text-slate-800 mb-3">快捷操作</h3>
        <div className="grid grid-cols-4 gap-4">
          {currentUser?.role === Role.SALES && (
            <ActionBtn icon={PlusCircle} label="新建工单" onClick={() => navigate('/create-order')} />
          )}
          {currentUser?.role === Role.ADMIN && (
             <ActionBtn icon={Settings} label="产品管理" onClick={() => navigate('/admin/products')} />
          )}
           {currentUser?.role === Role.ADMIN && (
             <ActionBtn icon={Layers} label="配件管理" onClick={() => navigate('/inventory')} />
          )}
           {currentUser?.role === Role.ADMIN && (
             <ActionBtn icon={Activity} label="操作日志" onClick={() => navigate('/admin/logs')} />
          )}
           {currentUser?.role === Role.ADMIN && (
             <ActionBtn icon={Users} label="人员管理" onClick={() => navigate('/admin/users')} />
          )}
          <ActionBtn icon={FileText} label="文档资料" onClick={() => {}} />
          <ActionBtn icon={Package} label="库存查询" onClick={() => navigate('/inventory')} />
        </div>
      </div>

      {/* Recent Orders */}
      <div>
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-sm font-bold text-slate-800">最近工单</h3>
          <button onClick={() => navigate('/orders')} className="text-xs text-primary font-medium">查看全部</button>
        </div>
        <div className="space-y-3">
            {orders.slice(0, 3).map(order => (
                <Card key={order.id} onClick={() => navigate(`/orders/${order.id}`)} className="active:scale-[0.98] transition-transform">
                    <div className="flex justify-between items-start mb-2">
                        <span className="font-bold text-slate-800">{order.orderNumber}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                            order.status === OrderStatus.PRODUCTION ? 'bg-blue-100 text-blue-700' :
                            order.status === OrderStatus.COMPLETED ? 'bg-green-100 text-green-700' :
                            'bg-gray-100 text-gray-700'
                        }`}>{order.status}</span>
                    </div>
                    <div className="text-sm text-slate-600 mb-1">{order.customerName}</div>
                    <div className="flex justify-between text-xs text-slate-400">
                        <span>{order.productConfig.model}</span>
                        <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                    </div>
                </Card>
            ))}
        </div>
      </div>
    </div>
  );
};

const StatusCard = ({ title, count, color, icon: Icon }: any) => (
  <div className={`min-w-[120px] p-4 rounded-xl flex flex-col justify-between h-24 ${color}`}>
    <div className="flex justify-between items-start">
        <span className="font-medium text-sm">{title}</span>
        <Icon size={16} className="opacity-70"/>
    </div>
    <span className="text-2xl font-bold">{count}</span>
  </div>
);

const ActionBtn = ({ icon: Icon, label, onClick }: any) => (
  <button onClick={onClick} className="flex flex-col items-center gap-2">
    <div className="w-12 h-12 bg-white border border-slate-100 rounded-2xl shadow-sm flex items-center justify-center text-primary active:bg-slate-50">
      <Icon size={24} />
    </div>
    <span className="text-xs font-medium text-slate-600 text-center leading-tight">{label}</span>
  </button>
);

export default Dashboard;
