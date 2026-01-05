import React, { useState, useMemo } from 'react';
import { Timer, CheckCircle, RefreshCw, Heart, LayoutGrid, Gamepad2, ChevronRight, X, LucideIcon, Calendar, ArrowRightLeft, ListFilter, Trash2 } from 'lucide-react';
import { Student, ReviewFilter } from '../types';

interface DashboardViewProps {
  students: Student[];
  onStartReview: (mode: string, filterType: ReviewFilter) => void;
  onUpdateStudent?: (id: string, updates: Partial<Student>) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ students, onStartReview, onUpdateStudent }) => {
  // Updated Threshold to 5
  const MEMORIZED_THRESHOLD = 5;
  const memorizedCount = students.filter(s => s.box >= MEMORIZED_THRESHOLD).length;
  const toLearnCount = students.length - memorizedCount;
  const progress = students.length > 0 ? Math.round((memorizedCount / students.length) * 100) : 0;
  const vipCount = students.filter(s => s.isVip).length;
  
  const [modalConfig, setModalConfig] = useState<{ title: string; filterType: ReviewFilter } | null>(null);
  
  // New state for manual list management
  const [managingListType, setManagingListType] = useState<ReviewFilter>(null);

  const CardTitle: React.FC<{ icon: LucideIcon; color: string; text: string }> = ({ icon: Icon, color, text }) => (
    <div className={`text-base md:text-lg font-bold mb-2 md:mb-3 flex items-center justify-center gap-2 ${color}`}>
      <Icon className="w-5 h-5 md:w-6 md:h-6" /> {text}
    </div>
  );

  const handleCardClick = (title: string, filterType: ReviewFilter) => {
    setModalConfig({ title, filterType });
  };

  const startMode = (mode: string) => {
    if (modalConfig) {
      onStartReview(mode, modalConfig.filterType);
      setModalConfig(null);
    }
  };

  const openListManager = () => {
    if (modalConfig) {
        setManagingListType(modalConfig.filterType);
        setModalConfig(null);
    }
  };

  const handleStatusToggle = (student: Student) => {
      if (!onUpdateStudent) return;
      if (managingListType === 'memorized') {
          // Move to To Learn (box = 0)
          onUpdateStudent(student.id, { box: 0 });
      } else if (managingListType === 'to_learn') {
          // Move to Memorized (box = MEMORIZED_THRESHOLD)
          onUpdateStudent(student.id, { box: MEMORIZED_THRESHOLD });
      } else if (managingListType === 'vip') {
          // Remove from VIP
          onUpdateStudent(student.id, { isVip: false });
      }
  };

  // Calculate Memory History based on lastReview timestamp
  const historyData = useMemo(() => {
    const map = new Map<string, number>();
    students.forEach(s => {
        if (s.lastReview > 0) {
            // Create a date string Key (YYYY/MM/DD)
            const date = new Date(s.lastReview).toLocaleDateString('zh-TW', { year: 'numeric', month: '2-digit', day: '2-digit' });
            map.set(date, (map.get(date) || 0) + 1);
        }
    });
    // Convert to array and sort by date descending
    return Array.from(map.entries())
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [students]);
  
  const managingStudents = useMemo(() => {
      if (!managingListType) return [];
      return students.filter(s => {
          if (managingListType === 'memorized') return s.box >= MEMORIZED_THRESHOLD;
          if (managingListType === 'to_learn') return s.box < MEMORIZED_THRESHOLD;
          if (managingListType === 'vip') return s.isVip;
          return false;
      }).sort((a, b) => {
          const classA = a.class || '';
          const classB = b.class || '';
          if (classA !== classB) return classA.localeCompare(classB, 'zh-TW', { numeric: true });
          const numA = (a.number || '').toString().padStart(2, '0');
          const numB = (b.number || '').toString().padStart(2, '0');
          return numA.localeCompare(numB, 'zh-TW', { numeric: true });
      });
  }, [students, managingListType]);

  const formatSeatNumber = (num: string) => num.toString().padStart(2, '0');

  const getListTitle = () => {
      switch(managingListType) {
          case 'memorized': return '已記憶名單';
          case 'to_learn': return '待加強名單';
          case 'vip': return '重點學生名單';
          default: return '';
      }
  };

  const getListIcon = () => {
      switch(managingListType) {
          case 'memorized': return <CheckCircle className="w-6 h-6 text-green-600"/>;
          case 'to_learn': return <RefreshCw className="w-6 h-6 text-orange-600"/>;
          case 'vip': return <Heart className="w-6 h-6 text-red-600"/>;
          default: return null;
      }
  };

  const getListInstruction = () => {
      switch(managingListType) {
          case 'memorized': return '點擊按鈕可將學生移回「待加強」區';
          case 'to_learn': return '點擊按鈕可將學生移至「已記憶」區';
          case 'vip': return '點擊按鈕可將學生移出「重點學生」名單';
          default: return '';
      }
  };

  return (
    <div className="h-full flex flex-col p-3 md:p-6 overflow-y-auto">
      <div className="bg-white p-4 md:p-8 rounded-3xl shadow-sm border border-slate-200 flex-1 flex flex-col min-h-0">
        <div className="flex-shrink-0 mb-4 md:mb-6">
            <h2 className="text-2xl md:text-4xl font-bold mb-2 text-slate-900 text-center">記憶概況總覽</h2>
            <p className="text-center text-slate-500 text-sm md:text-lg">點擊卡片開始練習</p>
        </div>

        {/* Top Cards Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 flex-shrink-0">
          {/* Card 1: Total Progress */}
          <div
            onClick={() => handleCardClick('全體學生', null)}
            className="bg-blue-50 p-4 rounded-2xl flex flex-col border border-blue-200 cursor-pointer hover:shadow-lg transition-all hover:scale-[1.02] active:scale-95 justify-center items-center h-32 md:h-40"
          >
            <CardTitle icon={Timer} color="text-blue-700" text="總完成度" />
            <p className="text-3xl md:text-5xl font-bold text-blue-900 leading-none tracking-tight">
                {progress}<span className="text-lg md:text-2xl">%</span>
            </p>
          </div>

          {/* Card 2: Memorized */}
          <div
            onClick={() => handleCardClick('已記憶 (熟練)', 'memorized')}
            className="bg-green-50 p-4 rounded-2xl flex flex-col border border-green-200 cursor-pointer hover:shadow-lg transition-all hover:scale-[1.02] active:scale-95 justify-center items-center h-32 md:h-40"
          >
            <CardTitle icon={CheckCircle} color="text-green-700" text="已記憶 (Lv.5)" />
            <p className="text-3xl md:text-5xl font-bold text-green-900 leading-none tracking-tight">
                {memorizedCount} <span className="text-base md:text-xl font-normal text-green-700">人</span>
            </p>
          </div>

          {/* Card 3: To Learn */}
          <div
            onClick={() => handleCardClick('待加強學生', 'to_learn')}
            className="bg-orange-50 p-4 rounded-2xl flex flex-col border border-orange-200 cursor-pointer hover:shadow-lg transition-all hover:scale-[1.02] active:scale-95 justify-center items-center h-32 md:h-40"
          >
            <CardTitle icon={RefreshCw} color="text-orange-700" text="待加強" />
             <p className="text-3xl md:text-5xl font-bold text-orange-900 leading-none tracking-tight">
                  {toLearnCount} <span className="text-base md:text-xl font-normal text-orange-700">人</span>
             </p>
          </div>

          {/* Card 4: VIP */}
          <div
            onClick={() => handleCardClick('重點學生 (VIP)', 'vip')}
            className="bg-red-50 p-4 rounded-2xl flex flex-col border border-red-200 cursor-pointer hover:shadow-lg transition-all hover:scale-[1.02] active:scale-95 justify-center items-center h-32 md:h-40"
          >
            <CardTitle icon={Heart} color="text-red-600" text="重點學生" />
             <p className="text-3xl md:text-5xl font-bold text-red-700 leading-none tracking-tight">
                  {vipCount} <span className="text-base md:text-xl font-normal text-red-600">人</span>
             </p>
          </div>
        </div>

        {/* Memory History Timeline Section */}
        <div className="mt-8 flex-1 flex flex-col min-h-0">
             <div className="flex items-center gap-2 mb-4">
                <Calendar className="w-5 h-5 text-indigo-600" />
                <h3 className="text-lg font-bold text-slate-800">最近記憶紀錄</h3>
             </div>
             
             <div className="flex-1 overflow-x-auto overflow-y-hidden pb-4">
                 {historyData.length > 0 ? (
                     <div className="flex gap-4 h-full items-start">
                         {historyData.map((item, index) => (
                             <div key={item.date} className="flex-shrink-0 w-32 md:w-40 relative group">
                                 {/* Timeline Line */}
                                 <div className="absolute top-8 left-0 right-0 h-1 bg-slate-100 -z-10 group-first:left-1/2 group-last:right-1/2 rounded-full"></div>
                                 
                                 <div className="bg-white border-2 border-slate-100 rounded-2xl p-4 flex flex-col items-center justify-center hover:border-indigo-200 hover:shadow-md transition-all">
                                    <div className="w-3 h-3 rounded-full bg-indigo-200 mb-2 group-hover:bg-indigo-500 transition-colors"></div>
                                    <span className="text-sm text-slate-400 font-bold mb-1">{item.date}</span>
                                    <div className="text-2xl md:text-3xl font-bold text-slate-800">
                                        {item.count}<span className="text-sm text-slate-400 ml-1 font-normal">人</span>
                                    </div>
                                    <div className="text-sm text-slate-400 mt-1 bg-slate-50 px-2 py-0.5 rounded-full">完成複習</div>
                                 </div>
                             </div>
                         ))}
                     </div>
                 ) : (
                     <div className="flex flex-col items-center justify-center h-32 bg-slate-50 rounded-2xl border border-slate-100 text-slate-400">
                         <RefreshCw className="w-8 h-8 mb-2 opacity-20" />
                         <p className="text-sm md:text-base font-bold">尚無記憶紀錄，快開始練習吧！</p>
                     </div>
                 )}
             </div>
        </div>
      </div>

      {modalConfig && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl scale-100 animate-in zoom-in-95 duration-200 relative border border-slate-200">
            <button
              onClick={() => setModalConfig(null)}
              className="absolute top-4 right-4 p-2 bg-slate-100 rounded-full text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
            <h3 className="text-2xl font-bold text-slate-900 mb-2 text-center">練習範圍：{modalConfig.title}</h3>
            <p className="text-slate-600 text-center mb-6 text-base">請選擇您想要進行的模式</p>
            <div className="space-y-3">
              <button
                onClick={() => startMode('memory')}
                className="w-full bg-indigo-600 text-white p-4 rounded-xl font-bold text-lg shadow-lg hover:bg-indigo-700 hover:shadow-xl transition-all flex items-center justify-between group"
              >
                <span className="flex items-center gap-3"><LayoutGrid className="w-6 h-6" /> 快速記憶模式</span>
                <ChevronRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={() => startMode('quiz')}
                className="w-full bg-white border-2 border-indigo-600 text-indigo-700 p-4 rounded-xl font-bold text-lg hover:bg-indigo-50 transition-all flex items-center justify-between group"
              >
                <span className="flex items-center gap-3"><Gamepad2 className="w-6 h-6" /> 挑戰測驗模式</span>
                <ChevronRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
              </button>
              
              {/* Show "Manage List" for Memorized, To Learn, or VIP categories */}
              {(modalConfig.filterType === 'memorized' || modalConfig.filterType === 'to_learn' || modalConfig.filterType === 'vip') && (
                  <button
                    onClick={openListManager}
                    className="w-full mt-4 bg-slate-100 text-slate-700 p-3 rounded-xl font-bold text-base hover:bg-slate-200 transition-all flex items-center justify-center gap-2"
                  >
                    <ListFilter className="w-5 h-5" /> 檢視/調整此名單
                  </button>
              )}
            </div>
          </div>
        </div>
      )}
      
      {/* List Management Modal */}
      {managingListType && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl scale-100 animate-in zoom-in-95 duration-200 relative border border-slate-200 flex flex-col max-h-[85vh]">
              <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 rounded-t-2xl">
                  <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                      {getListIcon()}
                      {getListTitle()}
                  </h3>
                  <button
                    onClick={() => setManagingListType(null)}
                    className="p-2 bg-white rounded-full text-slate-500 hover:text-slate-800 hover:bg-slate-200 transition-colors border border-slate-200"
                  >
                    <X className="w-5 h-5" />
                  </button>
              </div>
              
              <div className="p-3 bg-yellow-50 text-yellow-800 text-sm md:text-base text-center font-bold border-b border-yellow-100">
                  {getListInstruction()}
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2 scroll-container">
                  {managingStudents.length > 0 ? (
                      managingStudents.map(student => (
                          <div key={student.id} className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-xl hover:shadow-sm transition-shadow">
                              <div className="flex items-center gap-3">
                                  <img src={student.photo || 'https://via.placeholder.com/150'} alt={student.name} className="w-10 h-10 rounded-full object-cover border border-slate-100 bg-slate-100" />
                                  <div>
                                      <div className="font-bold text-slate-800 text-base">{student.name}</div>
                                      <div className="text-sm text-slate-500 font-bold">{student.class}班 {formatSeatNumber(student.number)}號</div>
                                  </div>
                              </div>
                              <button 
                                onClick={() => handleStatusToggle(student)}
                                className={`px-3 py-1.5 rounded-lg text-sm font-bold flex items-center gap-1 transition-all 
                                    ${managingListType === 'memorized' 
                                        ? 'bg-orange-50 text-orange-600 hover:bg-orange-100 border border-orange-200' 
                                        : managingListType === 'to_learn'
                                            ? 'bg-green-50 text-green-600 hover:bg-green-100 border border-green-200'
                                            : 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200'}`}
                              >
                                  {managingListType === 'vip' ? (
                                      <>
                                        <Trash2 className="w-4 h-4" /> 移除 VIP
                                      </>
                                  ) : (
                                      <>
                                        <ArrowRightLeft className="w-4 h-4" />
                                        {managingListType === 'memorized' ? '移至待加強' : '移至已記憶'}
                                      </>
                                  )}
                              </button>
                          </div>
                      ))
                  ) : (
                      <div className="text-center py-10 text-slate-400 font-bold text-base">
                          此名單目前沒有學生
                      </div>
                  )}
              </div>
            </div>
          </div>
      )}
    </div>
  );
};