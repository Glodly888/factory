
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { MOCK_USERS } from '../constants';
import { Button, Input, Card } from '../components/UIComponents';
import { Briefcase, Settings, Users, Factory } from 'lucide-react';

const Login: React.FC = () => {
  const { login } = useApp();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showRoles, setShowRoles] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (username && password) {
      setShowRoles(true);
    }
  };

  const selectRole = (userId: string) => {
    login(userId);
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-8">
          <div className="bg-primary p-4 rounded-2xl shadow-lg">
             <Factory className="text-white w-10 h-10" />
          </div>
        </div>
        <h1 className="text-2xl font-bold text-center text-slate-800 mb-2">FactoryFlow</h1>
        <p className="text-center text-slate-500 mb-8">设备箱工单管理系统</p>

        <Card className="mb-6">
          <form onSubmit={handleLogin}>
            <Input 
              label="用户名" 
              placeholder="请输入用户名" 
              value={username} 
              onChange={e => setUsername(e.target.value)} 
            />
            <Input 
              label="密码" 
              type="password" 
              placeholder="请输入密码" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
            />
            <div className="flex justify-between items-center mb-6">
              <label className="flex items-center text-sm text-slate-600">
                <input type="checkbox" className="mr-2 rounded border-slate-300" />
                记住密码
              </label>
              <a href="#" className="text-sm text-primary font-medium">忘记密码?</a>
            </div>
            <Button type="submit" size="lg">登 录</Button>
          </form>
        </Card>

        {showRoles && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 transition-all">
            <div className="bg-white w-full sm:w-96 rounded-t-2xl sm:rounded-2xl p-6 animate-slide-up">
              <h3 className="text-lg font-bold mb-4 text-center">选择角色 (演示)</h3>
              <div className="grid grid-cols-3 gap-4">
                {MOCK_USERS.map((user) => (
                  <button
                    key={user.id}
                    onClick={() => selectRole(user.id)}
                    className="flex flex-col items-center p-3 rounded-xl border border-slate-200 hover:border-primary hover:bg-blue-50 transition-all"
                  >
                    <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-2 text-primary">
                      {user.role === 'SALES' && <Users size={20} />}
                      {user.role === 'PRODUCTION' && <Factory size={20} />}
                      {user.role === 'ADMIN' && <Settings size={20} />}
                    </div>
                    <span className="text-xs font-medium text-center text-slate-700">{user.name.split(' ')[0]}</span>
                    <span className="text-[10px] text-slate-400">{user.role}</span>
                  </button>
                ))}
              </div>
              <Button variant="ghost" className="w-full mt-4" onClick={() => setShowRoles(false)}>取消</Button>
            </div>
          </div>
        )}

        {/* 快速角色登录（非弹窗） */}
        <Card>
          <h3 className="text-sm font-bold mb-3 text-slate-800 text-center">快速选择角色登录</h3>
          <div className="grid grid-cols-3 gap-3">
            <button onClick={() => selectRole('u1')} className="flex flex-col items-center p-3 rounded-xl border border-slate-200 hover:border-primary hover:bg-blue-50 transition-all">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mb-2 text-primary">
                <Users size={18} />
              </div>
              <span className="text-xs font-medium text-center text-slate-700">销售</span>
            </button>
            <button onClick={() => selectRole('u2')} className="flex flex-col items-center p-3 rounded-xl border border-slate-200 hover:border-primary hover:bg-blue-50 transition-all">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mb-2 text-primary">
                <Factory size={18} />
              </div>
              <span className="text-xs font-medium text-center text-slate-700">生产经理</span>
            </button>
            <button onClick={() => selectRole('u3')} className="flex flex-col items-center p-3 rounded-xl border border-slate-200 hover:border-primary hover:bg-blue-50 transition-all">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mb-2 text-primary">
                <Settings size={18} />
              </div>
              <span className="text-xs font-medium text-center text-slate-700">管理员</span>
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Login;
