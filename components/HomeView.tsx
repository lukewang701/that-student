import React, { useState } from 'react';
import { Brain, Users, LayoutGrid, Gamepad2, Database, FolderDown } from 'lucide-react';
import { MenuGridBtn } from './MenuGridBtn';

interface HomeViewProps {
  navigateTo: (tab: string) => void;
  onExport: () => void;
  onImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
  lastUpdatedDate?: string;
}

export const HomeView: React.FC<HomeViewProps> = ({ navigateTo, onExport, onImport, lastUpdatedDate }) => {
  return (
    <div className="h-full overflow-y-auto p-6 md:p-10 flex flex-col justify-center">
       <div className="max-w-5xl mx-auto space-y-8 md:space-y-10 w-full animate-in fade-in slide-in-from-bottom-4 duration-500">
          {/* Main Functions Row */}
          <div>
            <h2 className="text-2xl font-bold text-slate-700 mb-6 flex items-center gap-3">
              <Brain className="w-8 h-8 text-indigo-600" /> 主要功能
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <MenuGridBtn 
                    icon={Brain} 
                    label="記憶概況" 
                    desc="學習進度統計" 
                    active={false} 
                    onClick={() => navigateTo('dashboard')} 
                    color="text-blue-700 bg-blue-50 border-blue-100" 
                />
                <MenuGridBtn 
                    icon={Users} 
                    label="名單管理" 
                    desc="學生資料維護" 
                    active={false} 
                    onClick={() => navigateTo('manage')} 
                    color="text-emerald-700 bg-emerald-50 border-emerald-100" 
                />
                <MenuGridBtn 
                    icon={LayoutGrid} 
                    label="快速記憶" 
                    desc="翻牌配對練習" 
                    active={false} 
                    onClick={() => navigateTo('memory')} 
                    color="text-indigo-700 bg-indigo-50 border-indigo-100" 
                />
                <MenuGridBtn 
                    icon={Gamepad2} 
                    label="挑戰測驗" 
                    desc="限時答題競賽" 
                    active={false} 
                    onClick={() => navigateTo('quiz')} 
                    color="text-orange-700 bg-orange-50 border-orange-100" 
                />
            </div>
          </div>

          {/* Data Management Row */}
          <div>
            <h2 className="text-2xl font-bold text-slate-700 mb-6 flex items-center gap-3">
              <Database className="w-8 h-8 text-indigo-600" /> 資料管理
            </h2>
            {/* Adjusted grid-cols to match main functions for same size cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <button 
                    onClick={onExport}
                    className="flex flex-col items-center justify-center p-4 rounded-2xl border-2 border-slate-200 bg-white hover:border-indigo-200 hover:shadow-md hover:scale-[1.01] transition-all group h-32 md:h-40"
                >
                    <div className="bg-slate-50 text-slate-500 p-2.5 rounded-full mb-2 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                        <Database className="w-7 h-7" />
                    </div>
                    <span className="text-lg md:text-xl font-bold text-slate-700">匯出備份</span>
                </button>

                <label className="flex flex-col items-center justify-center p-4 rounded-2xl border-2 border-slate-200 bg-white hover:border-indigo-200 hover:shadow-md hover:scale-[1.01] transition-all group h-32 md:h-40 cursor-pointer relative overflow-hidden">
                    <div className="bg-slate-50 text-slate-500 p-2.5 rounded-full mb-2 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                        <FolderDown className="w-7 h-7" />
                    </div>
                    <span className="text-lg md:text-xl font-bold text-slate-700">還原備份</span>
                    <div className="absolute top-2 right-2 bg-indigo-100 text-indigo-700 text-[10px] md:text-xs font-bold px-2 py-0.5 rounded-full border border-indigo-200">
                        目前版本: {lastUpdatedDate ? lastUpdatedDate : '無'}
                    </div>
                    <input type="file" accept=".json" className="hidden" onChange={onImport} />
                </label>
            </div>
          </div>
       </div>
    </div>
  );
};