import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Card, Button, Input, Select, Badge } from '../../components/UIComponents';
import { ChevronLeft, Users, Plus, Edit, Trash2, Save, Filter } from 'lucide-react';
import { User, Role } from '../../types';

const UserManagement: React.FC = () => {
  const navigate = useNavigate();
  const { users, addUser, updateUser, deleteUser } = useApp();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterRole, setFilterRole] = useState<'ALL' | Role>('ALL');

  const [form, setForm] = useState<{ name: string; role: Role }>({
    name: '',
    role: Role.SALES
  });

  const list = useMemo(() => {
    return users.filter(u => (filterRole === 'ALL' ? true : u.role === filterRole));
  }, [users, filterRole]);

  const startEdit = (user: User) => {
    setEditingId(user.id);
  };

  const saveEdit = (user: User) => {
    updateUser(user);
    setEditingId(null);
  };

  const addNew = () => {
    if (!form.name.trim()) {
      alert('请输入用户名称');
      return;
    }
    const newUser: User = { id: `u${Date.now()}`, name: form.name.trim(), role: form.role };
    addUser(newUser);
    setForm({ name: '', role: Role.SALES });
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const roleLabel = (role: Role) => {
    switch (role) {
      case Role.SALES: return '销售经理';
      case Role.PRODUCTION: return '生产经理';
      case Role.ADMIN: return '管理员';
      default: return '未知角色';
    }
  };

  return (
    <div className="pb-24 bg-slate-50 min-h-screen">
      <div className="bg-white px-4 py-3 border-b flex items-center justify-between sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <button onClick={() => navigate(-1)} className="p-1 flex items-center text-slate-600">
            <ChevronLeft className="mr-1" size={20} />
            <span className="text-sm font-medium">返回</span>
          </button>
          <h2 className="font-bold text-lg text-slate-800">人员管理</h2>
        </div>
      </div>

      <div className="p-4 space-y-4">
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <Users size={18} className="text-primary" />
            <h3 className="font-bold text-slate-800">新增用户</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="用户名称" value={form.name} onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))} />
            <Select 
              label="角色" 
              value={form.role} 
              onChange={e => setForm(prev => ({ ...prev, role: e.target.value as Role }))} 
              options={[
                { value: Role.SALES, label: '销售经理' },
                { value: Role.PRODUCTION, label: '生产经理' },
                { value: Role.ADMIN, label: '管理员' }
              ]} 
            />
            <div className="flex items-end">
              <Button size="sm" onClick={addNew}><Plus size={16} className="mr-1" /> 添加</Button>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Filter size={16} className="text-primary" />
              <span className="text-sm text-slate-700">筛选</span>
            </div>
            <div className="w-40">
              <select 
                className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-sm" 
                value={filterRole} 
                onChange={e => setFilterRole(e.target.value as any)}
              >
                <option value="ALL">全部角色</option>
                <option value={Role.SALES}>销售经理</option>
                <option value={Role.PRODUCTION}>生产经理</option>
                <option value={Role.ADMIN}>管理员</option>
              </select>
            </div>
          </div>

          {list.length === 0 ? (
            <div className="text-center text-slate-400 py-6 text-sm">暂无用户</div>
          ) : (
            <div className="space-y-2">
              {list.map(user => (
                <div key={user.id} className="flex flex-col sm:flex-row gap-2 sm:items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <div className="flex-1">
                    {editingId === user.id ? (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input 
                          className="px-3 py-2 bg-white border border-slate-300 rounded text-sm" 
                          value={user.name} 
                          onChange={e => updateUser({ ...user, name: e.target.value })} 
                        />
                        <select 
                          className="px-3 py-2 bg-white border border-slate-300 rounded text-sm" 
                          value={user.role} 
                          onChange={e => updateUser({ ...user, role: e.target.value as Role })} 
                        >
                          <option value={Role.SALES}>销售经理</option>
                          <option value={Role.PRODUCTION}>生产经理</option>
                          <option value={Role.ADMIN}>管理员</option>
                        </select>
                        <div className="flex gap-2">
                          <button 
                            className="px-3 py-2 bg-green-100 text-green-700 border border-green-300 rounded hover:bg-green-200 text-sm flex items-center"
                            onClick={() => saveEdit(user)}
                          >
                            <Save size={14} className="mr-1" /> 保存
                          </button>
                          <button 
                            className="px-3 py-2 bg-slate-100 text-slate-700 border border-slate-300 rounded hover:bg-slate-200 text-sm"
                            onClick={cancelEdit}
                          >
                            取消
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-4">
                        <div className="flex-1">
                          <div className="font-medium text-slate-800">{user.name}</div>
                        </div>
                        <Badge variant={user.role === Role.ADMIN ? 'danger' : user.role === Role.PRODUCTION ? 'warning' : 'success'}>
                          {roleLabel(user.role)}
                        </Badge>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {editingId !== user.id && (
                      <>
                        <button 
                          className="p-1.5 bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                          onClick={() => startEdit(user)}
                        >
                          <Edit size={16} />
                        </button>
                        <button 
                          className="p-1.5 bg-red-100 text-red-700 rounded hover:bg-red-200"
                          onClick={() => deleteUser(user.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </>
                    )}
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

export default UserManagement;
