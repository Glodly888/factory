
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Card, Button } from '../../components/UIComponents';
import { ChevronLeft, Plus, Edit, Trash2, Search, Box } from 'lucide-react';

const ProductList: React.FC = () => {
  const { products, deleteProduct } = useApp();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const filteredProducts = products.filter(p => 
    p.model.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="pb-24 relative min-h-screen">
      {/* Header */}
      <div className="bg-white px-4 py-3 border-b flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <button onClick={() => navigate(-1)} className="p-1"><ChevronLeft /></button>
          <h2 className="font-bold text-lg">产品管理</h2>
        </div>
        <Button size="sm" onClick={() => navigate('/admin/products/new')}>
          <Plus size={16} className="mr-1" /> 新增
        </Button>
      </div>

      <div className="p-4 space-y-4">
        {/* Search */}
        <div className="relative">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
            <input 
                className="w-full pl-9 pr-4 py-2 bg-white rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-primary"
                placeholder="搜索产品型号..."
                value={search}
                onChange={e => setSearch(e.target.value)}
            />
        </div>

        {/* List */}
        <div className="space-y-3">
          {filteredProducts.length === 0 ? (
            <div className="text-center py-10 text-slate-400 flex flex-col items-center">
              <Box size={48} className="mb-2 opacity-20" />
              <p>暂无产品数据</p>
              <Button variant="outline" className="mt-4" onClick={() => navigate('/admin/products/new')}>
                <Plus size={16} className="mr-1" /> 立即新建
              </Button>
            </div>
          ) : (
            filteredProducts.map(product => (
              <Card key={product.id} className="relative overflow-hidden">
                <div className="flex justify-between items-start mb-2">
                  <div className="font-bold text-lg text-slate-800">{product.model}</div>
                  <div className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">
                    {product.material}
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-2 text-sm text-slate-600 mb-3">
                  <div>尺寸: {product.width}x{product.height}x{product.depth}</div>
                  <div>厚度: {product.thickness}mm</div>
                </div>

                <div className="flex gap-2 text-xs text-slate-500 border-t border-slate-100 pt-2 mb-3">
                    <span className="flex items-center gap-1"><Box size={12}/> {product.processingItems.length} 个加工项</span>
                    <span className="flex items-center gap-1"><Box size={12}/> {product.bomItems.length} 个采购项</span>
                </div>

                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="flex-1"
                    onClick={() => navigate(`/admin/products/${product.id}`)}
                  >
                    <Edit size={14} className="mr-1" /> 编辑
                  </Button>
                  <Button 
                    variant="danger" 
                    size="sm" 
                    className="flex-none px-3 bg-red-50 text-red-600 border border-red-100 hover:bg-red-100"
                    onClick={() => {
                      if(window.confirm('确定要删除该产品吗？')) deleteProduct(product.id);
                    }}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>

        {/* Floating Action Button for Mobile */}
        <button 
          onClick={() => navigate('/admin/products/new')}
          className="fixed bottom-24 right-6 w-14 h-14 bg-primary text-white rounded-full shadow-lg flex items-center justify-center hover:bg-primary-dark active:scale-95 transition-all z-20"
        >
          <Plus size={28} />
        </button>
      </div>
    </div>
  );
};

export default ProductList;
