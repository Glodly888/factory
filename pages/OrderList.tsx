
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Card, Badge, Input } from '../components/UIComponents';
import { ChevronRight, Search, Filter } from 'lucide-react';
import { OrderStatus } from '../types';

const OrderList: React.FC = () => {
  const { orders } = useApp();
  const navigate = useNavigate();
  const [filter, setFilter] = useState('全部');
  const [search, setSearch] = useState('');

  const filteredOrders = orders.filter(o => {
    const matchesStatus = filter === '全部' || o.status === filter;
    const matchesSearch = o.orderNumber.toLowerCase().includes(search.toLowerCase()) || o.customerName.toLowerCase().includes(search.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const getStatusColor = (status: OrderStatus) => {
    switch (status) {
      case OrderStatus.PRODUCTION: return 'blue';
      case OrderStatus.COMPLETED: return 'green';
      case OrderStatus.DRAFT: return 'gray';
      case OrderStatus.SUBMITTED: return 'orange';
      default: return 'gray';
    }
  };

  const filters = ['全部', OrderStatus.SUBMITTED, OrderStatus.PRODUCTION, OrderStatus.COMPLETED];

  return (
    <div className="p-4">
      <div className="flex gap-2 mb-4">
        <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
            <input 
                className="w-full pl-9 pr-4 py-2 bg-white rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-primary"
                placeholder="搜索工单..."
                value={search}
                onChange={e => setSearch(e.target.value)}
            />
        </div>
        <button className="p-2 bg-white rounded-lg border border-slate-200 text-slate-600">
            <Filter size={20} />
        </button>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar">
        {filters.map(f => (
            <button 
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                    filter === f ? 'bg-primary text-white' : 'bg-white text-slate-600 border border-slate-200'
                }`}
            >
                {f}
            </button>
        ))}
      </div>

      <div className="space-y-3">
        {filteredOrders.length === 0 ? (
            <div className="text-center py-10 text-slate-400">
                <p>暂无工单</p>
            </div>
        ) : (
            filteredOrders.map(order => (
                <Card key={order.id} onClick={() => navigate(`/orders/${order.id}`)} className="active:scale-[0.99] transition-transform">
                    <div className="flex justify-between items-start mb-3">
                        <div>
                            <span className="font-bold text-slate-800 block">{order.orderNumber}</span>
                            <span className="text-xs text-slate-500">{new Date(order.createdAt).toLocaleDateString()}</span>
                        </div>
                        <Badge color={getStatusColor(order.status)}>{order.status}</Badge>
                    </div>
                    
                    <div className="border-t border-slate-100 my-2 pt-2">
                        <div className="flex justify-between text-sm mb-1">
                            <span className="text-slate-500">客户</span>
                            <span className="font-medium">{order.customerName}</span>
                        </div>
                        <div className="flex justify-between text-sm mb-1">
                            <span className="text-slate-500">型号</span>
                            <span className="font-medium">{order.productConfig.model}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span className="text-slate-500">进度</span>
                            <span className="text-primary font-medium text-xs">{order.currentProcessNode}</span>
                        </div>
                    </div>
                </Card>
            ))
        )}
      </div>
    </div>
  );
};

export default OrderList;
