import React, { useState, useEffect, useRef } from 'react';
import { Users, Brain, Gamepad2, LayoutGrid, Menu, X, Info, User, Database, FolderDown, ArrowLeft, AlertTriangle, Save, FileText, Check, Home, ArrowRight, XCircle, Copy, Merge, RefreshCcw } from 'lucide-react';
import { Student, ReviewFilter, BatchAddState } from './types';
import { DEMO_STUDENTS } from './utils';
import { CustomStyles } from './components/CustomStyles';
import { MenuGridBtn } from './components/MenuGridBtn';
import { DashboardView } from './components/DashboardView';
import { ManageTabContainer } from './components/ManageView';
import { MemoryModeView, GamifiedQuizView } from './components/GameViews';
import { HomeView } from './components/HomeView';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [history, setHistory] = useState<string[]>(['home']); // History stack for back button
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [lastUpdatedDate, setLastUpdatedDate] = useState<string>('');
  const [showDesignerDetail, setShowDesignerDetail] = useState(false);
  
  // Manage Mode State (Lifted from ManageView)
  const [manageMode, setManageMode] = useState<'list' | 'add'>('list');
  
  // Smart Dirty Checking State
  const [lastSavedData, setLastSavedData] = useState<string>('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  
  // Import Confirmation State
  const [pendingImportData, setPendingImportData] = useState<Student[] | null>(null);
  const [pendingImportDate, setPendingImportDate] = useState<string>('');
  const [importMode, setImportMode] = useState<'overwrite' | 'merge'>('overwrite');
  const [duplicateStrategy, setDuplicateStrategy] = useState<'skip' | 'update'>('skip');
  
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>(null);
  
  const [toast, setToast] = useState<string | null>(null);
  const [isNavMenuOpen, setIsNavMenuOpen] = useState(false);
  
  const backupInputRef = useRef<HTMLInputElement>(null);

  const [batchAddState, setBatchAddState] = useState<BatchAddState>({
    sourceImage: null, 
    scale: 1, 
    selection: null, 
    pendingCropImage: null, 
    pendingNameImage: null, 
    mode: 'face', 
    manualName: '', 
    manualClassNum: '',
    step: 1,
    skipList: false
  });

  const updateBatchState = (newState: Partial<BatchAddState>) => {
    setBatchAddState(prev => ({ ...prev, ...newState }));
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  // Initial Load
  useEffect(() => {
    const saved = localStorage.getItem('student-memory-pro-data');
    const savedDate = localStorage.getItem('student-memory-pro-date');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setStudents(parsed);
        setLastSavedData(saved); // Establish baseline on load
        if (savedDate) setLastUpdatedDate(savedDate);
      } catch (e) {
        console.error("Failed to parse saved data", e);
        setStudents(DEMO_STUDENTS);
        setLastSavedData(JSON.stringify(DEMO_STUDENTS));
      }
    } else {
      setStudents(DEMO_STUDENTS);
      setLastSavedData(JSON.stringify(DEMO_STUDENTS));
      // Initial state is no backup
      setLastUpdatedDate('');
    }
    setIsLoaded(true);
  }, []);

  // Monitor changes and update LocalStorage + Dirty State
  useEffect(() => {
    if (isLoaded) {
      const currentDataStr = JSON.stringify(students);
      localStorage.setItem('student-memory-pro-data', currentDataStr);
      
      // Only mark as unsaved if it differs from the last "Backup" or "Restore" point
      if (currentDataStr !== lastSavedData) {
         setHasUnsavedChanges(true);
      } else {
         setHasUnsavedChanges(false);
      }
    }
  }, [students, isLoaded, lastSavedData]);

  // Protect against closing browser/reloading
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = ''; // Standard for most browsers to trigger the alert
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const updateStudentProgress = (id: string, isCorrect: boolean) => {
    setStudents(prev => prev.map(s => {
      if (s.id === id) {
        // Simple logic: Correct -> Box + 1, Wrong -> Box = 0
        const newCorrect = isCorrect ? (s.correct || 0) + 1 : (s.correct || 0);
        const newAttempts = (s.attempts || 0) + 1;
        let newBox = s.box;
        
        if (isCorrect) {
            newBox = Math.min(5, s.box + 1);
        } else {
            newBox = 0; // Reset on error for strict reinforcement
        }
        
        return { ...s, box: newBox, correct: newCorrect, attempts: newAttempts, lastReview: Date.now() };
      }
      return s;
    }));
  };

  const handleUpdateStudent = (id: string, updates: Partial<Student>) => {
      setStudents(prev => prev.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const handleStartReview = (mode: string, filterType: ReviewFilter) => {
      setReviewFilter(filterType);
      navigateTo(mode);
  };

  const navigateTo = (tab: string) => {
    setHistory(prev => [...prev, tab]);
    setActiveTab(tab);
    setIsNavMenuOpen(false);
  };

  const handleBack = () => {
    // 1. Handle Batch Add Workflow Back Navigation
    if (activeTab === 'manage' && manageMode === 'add') {
        const { step, sourceImage, pendingCropImage } = batchAddState;
        
        // If in Step 4 (Confirm/Name Match), go back to Step 3 (Face Crop)
        if (pendingCropImage) {
            updateBatchState({ pendingCropImage: null, pendingNameImage: null, selection: null, mode: 'face', step: 3 });
            return;
        }
        
        // If in Step 3 (Image Loaded/Crop), go back to Step 2 (Upload)
        // Note: BatchAddView treats Step 2 and 3 similarly (same view), but sourceImage distinguishes them.
        if (sourceImage) {
            updateBatchState({ sourceImage: null, selection: null, scale: 1, step: 2 });
            return;
        }

        // If in Step 2 (Upload View), go back to Step 1 (List Upload)
        if (step > 1) {
            updateBatchState({ step: 1, skipList: false });
            return;
        }

        // If in Step 1, go back to List Mode
        setManageMode('list');
        return;
    }

    // 2. Standard History Navigation
    if (history.length > 1) {
      const newHistory = [...history];
      newHistory.pop();
      const prevTab = newHistory[newHistory.length - 1];
      setHistory(newHistory);
      setActiveTab(prevTab);
    }
  };

  const handleExport = () => {
    const dataStr = JSON.stringify(students, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const today = new Date().toISOString().split('T')[0];
    const link = document.createElement('a');
    link.href = url;
    link.download = `memory-master-backup-${today}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    // Update baseline to current data
    setLastSavedData(JSON.stringify(students));
    setHasUnsavedChanges(false);
    
    // Export counts as a new version
    const versionDate = today.replace(/-/g, '');
    setLastUpdatedDate(versionDate);
    localStorage.setItem('student-memory-pro-date', versionDate);
    
    setIsNavMenuOpen(false); // Close menu after action
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Try to extract date from filename (YYYY-MM-DD or YYYYMMDD)
    const dateMatch = file.name.match(/(\d{4}-?\d{2}-?\d{2})/);
    const extractedDate = dateMatch ? dateMatch[0].replace(/-/g, '') : new Date().toISOString().split('T')[0].replace(/-/g, '');
    
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(evt.target?.result as string);
        if (Array.isArray(parsed)) {
            // Instead of setting immediately, set to pending for confirmation
            setPendingImportData(parsed);
            setPendingImportDate(extractedDate);
            setImportMode('overwrite'); // Default to overwrite
            setIsNavMenuOpen(false); // Close menu
        } else {
            showToast('檔案格式錯誤');
        }
      } catch (err) {
        console.error(err);
        showToast('無法讀取檔案');
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset input
  };
  
  const calculateDuplicateCount = () => {
      if (!pendingImportData) return 0;
      // Define duplicate as same ID or same Class+Number
      return pendingImportData.filter(newS => 
          students.some(currS => 
              currS.id === newS.id || (currS.class === newS.class && currS.number === newS.number)
          )
      ).length;
  };

  const executeRestore = () => {
      if (!pendingImportData) return;

      let finalStudents: Student[] = [];

      if (importMode === 'overwrite') {
          finalStudents = pendingImportData;
          showToast('資料還原成功！(完全覆蓋)');
      } else {
          // Merge Logic
          if (duplicateStrategy === 'skip') {
              // Keep all current, add new ones that don't conflict
              const currentIds = new Set(students.map(s => s.id));
              const currentClassNum = new Set(students.map(s => `${s.class}-${s.number}`));
              
              const nonConflicting = pendingImportData.filter(s => 
                  !currentIds.has(s.id) && !currentClassNum.has(`${s.class}-${s.number}`)
              );
              finalStudents = [...students, ...nonConflicting];
              showToast(`合併成功！已略過重複資料`);
          } else {
              // Update Duplicates: Replace conflicting current with new, keep non-conflicting current
              // 1. Create map of new data
              const newMapId = new Map(pendingImportData.map(s => [s.id, s]));
              const newMapClassNum = new Map(pendingImportData.map(s => [`${s.class}-${s.number}`, s]));
              
              // 2. Filter current students: Keep those NOT in new data
              const keptCurrent = students.filter(s => 
                  !newMapId.has(s.id) && !newMapClassNum.has(`${s.class}-${s.number}`)
              );
              
              // 3. Combine kept current + all new data
              finalStudents = [...keptCurrent, ...pendingImportData];
              showToast(`合併成功！已更新重複資料`);
          }
      }

      setStudents(finalStudents);
      const currentDataStr = JSON.stringify(finalStudents);
      setLastSavedData(currentDataStr);
      setHasUnsavedChanges(false);
      setPendingImportData(null);
      
      // Update the version date from the imported file
      setLastUpdatedDate(pendingImportDate);
      localStorage.setItem('student-memory-pro-date', pendingImportDate);
      
      // Post-restore check: If there are unassigned students (no photo), allow Batch Add to see them
      const hasUnassigned = finalStudents.some(s => !s.photo);
      if (hasUnassigned) {
          updateBatchState({ step: 2, skipList: false });
      }
      
      navigateTo('dashboard');
  };

  const cancelRestore = () => {
      setPendingImportData(null);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return <HomeView navigateTo={navigateTo} onExport={handleExport} onImport={handleImport} lastUpdatedDate={lastUpdatedDate} />;
      case 'dashboard':
        return <DashboardView students={students} onStartReview={handleStartReview} onUpdateStudent={handleUpdateStudent} />;
      case 'manage':
        return <ManageTabContainer 
            students={students} 
            setStudents={setStudents} 
            batchAddState={batchAddState} 
            updateBatchState={updateBatchState} 
            showToast={showToast} 
            manageMode={manageMode}
            setManageMode={setManageMode}
        />;
      case 'memory':
        return <MemoryModeView students={students} onUpdateProgress={updateStudentProgress} filter={reviewFilter} onToggleVip={(id) => handleUpdateStudent(id, { isVip: !students.find(s => s.id === id)?.isVip })} />;
      case 'quiz':
        return <GamifiedQuizView students={students} onUpdateProgress={updateStudentProgress} filter={reviewFilter} />;
      default:
        return <HomeView navigateTo={navigateTo} onExport={handleExport} onImport={handleImport} lastUpdatedDate={lastUpdatedDate} />;
    }
  };

  // Determine if back button should be shown
  const showBackButton = history.length > 1 || (activeTab === 'manage' && manageMode === 'add');
  const duplicateCount = calculateDuplicateCount();

  return (
    <div className="flex flex-col h-[100dvh] bg-slate-50 font-sans text-slate-900">
      <CustomStyles />
      
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[200] bg-slate-800 text-white px-6 py-3 rounded-full shadow-xl animate-in fade-in slide-in-from-top-4 font-bold text-base md:text-lg flex items-center gap-2">
          <Info className="w-6 h-6 text-indigo-400" /> {toast}
        </div>
      )}

      {/* Header */}
      <header className={`flex-shrink-0 p-4 text-white flex justify-between items-center transition-colors duration-300 ${hasUnsavedChanges ? 'bg-red-600' : 'bg-indigo-600'} shadow-md z-50 relative`}>
        <div className="flex items-center gap-3 flex-1 overflow-hidden">
          {showBackButton && (
             <button onClick={handleBack} className="p-2 hover:bg-white/20 rounded-full transition-colors flex-shrink-0">
                <ArrowLeft className="w-6 h-6 md:w-7 md:h-7" />
             </button>
          )}
          
          {hasUnsavedChanges ? (
              <button 
                onClick={handleExport} 
                className="flex items-center gap-2 font-bold text-base md:text-lg hover:bg-red-700/50 px-2 py-1 rounded-lg transition-colors text-left truncate w-full md:w-auto"
              >
                 <AlertTriangle className="w-6 h-6 animate-pulse flex-shrink-0" />
                 <span className="truncate">資料變更，離開前請點我備份</span>
              </button>
          ) : (
              <button 
                onClick={() => navigateTo('home')}
                className="text-xl md:text-2xl font-bold tracking-wide flex items-center gap-2 truncate hover:opacity-80 transition-opacity cursor-pointer text-left"
              >
                  <Brain className="w-6 h-6 md:w-7 md:h-7 flex-shrink-0" /> 
                  <span className="truncate">Memory Master Pro</span>
              </button>
          )}
        </div>
        
        <div className="flex items-center gap-3 flex-shrink-0 ml-2">
            <button 
                onClick={() => setIsNavMenuOpen(!isNavMenuOpen)} 
                className="flex items-center gap-2 px-3 py-2 bg-white/20 hover:bg-white/30 rounded-lg transition-colors font-bold text-sm"
            >
                {isNavMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                選單
            </button>
        </div>
      </header>

      {/* Navigation Menu (Overlay) - Updated Z-Index to 999 */}
      {isNavMenuOpen && (
        <div className="absolute top-[72px] right-0 md:right-4 w-full md:w-80 bg-slate-900/95 backdrop-blur-md text-white z-[999] p-4 shadow-xl border-b border-slate-700 md:rounded-b-xl animate-in slide-in-from-top-2 overflow-y-auto max-h-[calc(100vh-80px)]">
           <div className="flex flex-col gap-2">
               <button onClick={() => navigateTo('home')} className="flex items-center justify-between p-4 rounded-xl bg-slate-800 hover:bg-slate-700 transition-colors border border-slate-700/50 text-base">
                   <div className="flex items-center gap-3">
                       <Home className="w-5 h-5 text-indigo-400"/> 首頁
                   </div>
                   <span 
                       onClick={(e) => { e.stopPropagation(); setShowDesignerDetail(!showDesignerDetail); }}
                       className="text-[11px] font-bold bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full border border-slate-600 cursor-pointer whitespace-nowrap"
                   >
                       {showDesignerDetail ? '松山高中 王信斌老師' : '設計者'}
                   </span>
               </button>
               
               <div className="text-sm font-bold text-slate-400 px-2 mt-3 uppercase tracking-wider">主要功能</div>
               <button onClick={() => navigateTo('dashboard')} className="flex items-center gap-3 p-4 rounded-xl bg-slate-800 hover:bg-slate-700 transition-colors text-base"><LayoutGrid className="w-5 h-5 text-blue-400"/> 記憶概況</button>
               <button onClick={() => navigateTo('manage')} className="flex items-center gap-3 p-4 rounded-xl bg-slate-800 hover:bg-slate-700 transition-colors text-base"><Users className="w-5 h-5 text-emerald-400"/> 名單管理</button>
               <button onClick={() => navigateTo('memory')} className="flex items-center gap-3 p-4 rounded-xl bg-slate-800 hover:bg-slate-700 transition-colors text-base"><Brain className="w-5 h-5 text-indigo-400"/> 快速記憶</button>
               <button onClick={() => navigateTo('quiz')} className="flex items-center gap-3 p-4 rounded-xl bg-slate-800 hover:bg-slate-700 transition-colors text-base"><Gamepad2 className="w-5 h-5 text-orange-400"/> 挑戰測驗</button>
               
               <div className="text-sm font-bold text-slate-400 px-2 mt-5 uppercase tracking-wider">資料管理</div>
               <button onClick={handleExport} className="flex items-center justify-between p-4 rounded-xl bg-slate-800 hover:bg-slate-700 transition-colors text-base group">
                   <div className="flex items-center gap-3">
                       <Database className="w-5 h-5 text-amber-400"/> 匯出備份
                   </div>
               </button>
               <label className="flex items-center justify-between p-4 rounded-xl bg-slate-800 hover:bg-slate-700 transition-colors cursor-pointer text-base">
                   <div className="flex items-center gap-3">
                       <FolderDown className="w-5 h-5 text-teal-400"/> 還原備份
                   </div>
                   <span className="text-[11px] font-bold bg-slate-700 text-slate-300 px-2 py-0.5 rounded-full border border-slate-600">
                       目前版本: {lastUpdatedDate ? lastUpdatedDate : '無'}
                   </span>
                   <input type="file" accept=".json" className="hidden" onChange={handleImport} />
               </label>
           </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-hidden relative w-full max-w-7xl mx-auto shadow-2xl bg-slate-50 md:border-x border-slate-200">
        {renderContent()}
      </main>
      
      {/* Import Confirmation Modal */}
      {pendingImportData && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[150] flex items-center justify-center p-4 animate-in fade-in duration-200">
           <div className="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl scale-100 animate-in zoom-in-95 duration-200 relative border border-slate-200 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
                  <div className="bg-amber-100 p-2 rounded-full text-amber-600">
                      <AlertTriangle className="w-8 h-8" />
                  </div>
                  <div className="flex-1">
                      <h3 className="text-xl font-bold text-slate-900">確認還原備份？</h3>
                      <p className="text-slate-500 text-sm">請選擇還原方式以繼續。</p>
                  </div>
              </div>
              
              {/* Import Mode Selection */}
              <div className="flex gap-3 bg-slate-50 p-1.5 rounded-xl border border-slate-200">
                   <button 
                       onClick={() => setImportMode('overwrite')}
                       className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-2 ${importMode === 'overwrite' ? 'bg-white shadow-sm text-red-600 ring-1 ring-slate-200' : 'text-slate-500 hover:bg-white/50'}`}
                   >
                       <RefreshCcw className="w-4 h-4"/> 完全覆蓋
                   </button>
                   <button 
                       onClick={() => setImportMode('merge')}
                       className={`flex-1 py-2 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-2 ${importMode === 'merge' ? 'bg-white shadow-sm text-indigo-600 ring-1 ring-slate-200' : 'text-slate-500 hover:bg-white/50'}`}
                   >
                       <Merge className="w-4 h-4"/> 合併匯入
                   </button>
              </div>

              {/* Data Diff Stats */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                  <h4 className="text-sm font-bold text-slate-500 mb-3 uppercase tracking-wider text-center">資料差異比對</h4>
                  <div className="grid grid-cols-3 gap-2 text-center items-center">
                      <div className="font-bold text-slate-400 text-[13px]">項目</div>
                      <div className="font-bold text-indigo-600 bg-indigo-50 py-1 rounded text-sm">目前資料</div>
                      <div className="font-bold text-emerald-600 bg-emerald-50 py-1 rounded text-sm">備份檔案</div>
                      
                      <div className="text-slate-600 font-bold text-sm text-right pr-2">總人數</div>
                      <div className="text-lg font-bold text-slate-800">{students.length}</div>
                      <div className="text-lg font-bold text-slate-800 flex items-center justify-center gap-1">
                          {pendingImportData.length}
                          {pendingImportData.length !== students.length && (
                              <span className={`text-xs px-1.5 py-0.5 rounded-full ${pendingImportData.length > students.length ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                  {pendingImportData.length > students.length ? '+' : ''}{pendingImportData.length - students.length}
                              </span>
                          )}
                      </div>
                  </div>
              </div>

              {/* Merge Options (Only visible if Merge Mode + Duplicates exist) */}
              {importMode === 'merge' && duplicateCount > 0 && (
                   <div className="bg-orange-50 rounded-xl p-4 border border-orange-200 animate-in fade-in slide-in-from-top-2">
                       <h4 className="text-sm font-bold text-orange-800 mb-2 flex items-center gap-2">
                           <Info className="w-4 h-4"/> 檢測到 {duplicateCount} 筆重複資料
                       </h4>
                       <p className="text-[13px] text-orange-700 mb-3">重複定義：相同的 ID 或 相同的班級+座號</p>
                       <div className="space-y-2">
                           <label className="flex items-center gap-3 p-3 bg-white rounded-lg border border-orange-100 cursor-pointer hover:border-orange-300 transition-colors">
                               <input type="radio" name="dupStrategy" checked={duplicateStrategy === 'skip'} onChange={() => setDuplicateStrategy('skip')} className="w-4 h-4 text-orange-600" />
                               <div>
                                   <div className="font-bold text-slate-800 text-sm">跳過重複資料</div>
                                   <div className="text-[13px] text-slate-500">保留現有資料，僅新增不重複的學生</div>
                               </div>
                           </label>
                           <label className="flex items-center gap-3 p-3 bg-white rounded-lg border border-orange-100 cursor-pointer hover:border-orange-300 transition-colors">
                               <input type="radio" name="dupStrategy" checked={duplicateStrategy === 'update'} onChange={() => setDuplicateStrategy('update')} className="w-4 h-4 text-orange-600" />
                               <div>
                                   <div className="font-bold text-slate-800 text-sm">更新重複資料</div>
                                   <div className="text-[13px] text-slate-500">以備份檔案覆蓋重複的學生，並新增其他資料</div>
                               </div>
                           </label>
                       </div>
                   </div>
              )}
              
              {importMode === 'overwrite' && (
                  <div className="bg-red-50 text-red-600 text-[13px] p-3 rounded-xl border border-red-100 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0"/>
                      注意：此動作將清空所有現有資料，僅保留備份檔案內容。
                  </div>
              )}
              
              <div className="flex gap-3 mt-2">
                  <button onClick={cancelRestore} className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-bold transition-colors text-base flex items-center justify-center gap-2">
                      <XCircle className="w-5 h-5" /> 取消
                  </button>
                  <button onClick={executeRestore} className={`flex-1 py-3 text-white rounded-xl font-bold transition-colors text-base flex items-center justify-center gap-2 shadow-md ${importMode === 'overwrite' ? 'bg-red-600 hover:bg-red-700' : 'bg-indigo-600 hover:bg-indigo-700'}`}>
                      <Check className="w-5 h-5" /> {importMode === 'overwrite' ? '確認覆蓋還原' : '確認合併匯入'}
                  </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
}
