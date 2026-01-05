import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { Filter, ArrowLeft, ArrowRight, Heart, Timer, Star, CheckCircle, XCircle, Trophy, Gamepad2, ChevronRight, Eye, Play, Clock, ChevronDown, Check, Brain, Users, User, AlertCircle, RotateCcw } from 'lucide-react';
import { Student, ReviewFilter } from '../types';

interface GameViewProps {
  students: Student[];
  onUpdateProgress: (id: string, isCorrect: boolean) => void;
  filter: ReviewFilter;
  onToggleVip?: (id: string) => void;
}

// Multi-select Dropdown Component
const MultiSelectDropdown: React.FC<{
    options: string[];
    selected: string[];
    onChange: (selected: string[]) => void;
    label: string;
    valueMap?: Record<string, string>; // Optional mapping for display values
}> = ({ options, selected, onChange, label, valueMap }) => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    // Click outside to close
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const toggleOption = (option: string) => {
        if (selected.includes(option)) {
            onChange(selected.filter(item => item !== option));
        } else {
            onChange([...selected, option]);
        }
    };
    
    // Helper to get display label
    const getDisplay = (val: string) => valueMap ? valueMap[val] || val : val;

    return (
        <div className="relative flex-1 min-w-[30%] md:min-w-[120px]" ref={containerRef}>
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className="w-full p-2.5 rounded-lg border border-slate-300 bg-white flex items-center justify-between text-base font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
            >
                <span className="truncate text-slate-700 text-[13px] md:text-sm">
                    {selected.length === 0 ? label : `${selected.length} 項已選`}
                </span>
                <ChevronDown className="w-3 h-3 text-slate-500 ml-1 flex-shrink-0" />
            </button>

            {isOpen && (
                <div className="absolute top-full left-0 w-full min-w-[150px] mt-1 bg-white border border-slate-200 rounded-lg shadow-xl z-50 max-h-60 overflow-y-auto">
                    {options.length === 0 ? (
                        <div className="p-3 text-[13px] text-slate-400 text-center">無選項</div>
                    ) : (
                        options.map(option => (
                            <div 
                                key={option} 
                                onClick={() => toggleOption(option)}
                                className="flex items-center gap-2 p-2.5 hover:bg-indigo-50 cursor-pointer border-b border-slate-50 last:border-0"
                            >
                                <div className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 ${selected.includes(option) ? 'bg-indigo-600 border-indigo-600' : 'border-slate-300 bg-white'}`}>
                                    {selected.includes(option) && <Check className="w-3 h-3 text-white" />}
                                </div>
                                <span className="text-[13px] md:text-sm font-medium text-slate-700 truncate">{getDisplay(option)}</span>
                            </div>
                        ))
                    )}
                </div>
            )}
        </div>
    );
};

// Common Filter Component
const StudentFilter: React.FC<{ 
    students: Student[], 
    
    selectedYear: string,
    setSelectedYear: (y: string) => void,
    
    selectedClasses: string[],
    setSelectedClasses: (c: string[]) => void,

    selectedStatuses: string[],
    setSelectedStatuses: (s: string[]) => void
}> = ({ students, selectedYear, setSelectedYear, selectedClasses, setSelectedClasses, selectedStatuses, setSelectedStatuses }) => {
    const classes = useMemo(() => [...new Set(students.map(s => s.class).filter(c => c))].sort(), [students]);
    const years = useMemo(() => [...new Set(students.map(s => s.year).filter(y => y))].sort((a: string, b: string) => b.localeCompare(a)), [students]); // Sort years desc
    
    const statusOptions = ['to_learn', 'memorized', 'vip'];
    const statusMap: Record<string, string> = {
        'to_learn': '待加強',
        'memorized': '已熟練',
        'vip': '重點學生'
    };

    return (
        <div className="bg-white p-3 rounded-xl shadow-sm border border-slate-200 mb-4 flex flex-col gap-3 w-full max-w-2xl mx-auto">
             <div className="flex items-center gap-2 w-full">
                <div className="flex items-center gap-2 bg-slate-50 px-3 py-2.5 rounded-lg border border-slate-200 flex-shrink-0">
                    <Filter className="w-5 h-5 text-slate-500" />
                </div>
                
                {/* Filters - Forced to One Line with Flex-1 */}
                <div className="flex flex-1 gap-2 min-w-0">
                    {/* 1. Year (Single Select) */}
                    <select 
                        value={selectedYear} 
                        onChange={(e) => setSelectedYear(e.target.value)} 
                        className="flex-1 min-w-[25%] p-2.5 rounded-lg border border-slate-300 text-[13px] md:text-sm bg-white focus:ring-2 focus:ring-indigo-500 outline-none font-medium truncate"
                    >
                        <option value="all">全部屆數</option>
                        {years.map(y => <option key={y} value={y}>{y} 屆</option>)}
                    </select>

                    {/* 2. Class (Multi Select) */}
                    <MultiSelectDropdown 
                        label="全部班級" 
                        options={classes} 
                        selected={selectedClasses} 
                        onChange={setSelectedClasses}
                        valueMap={Object.fromEntries(classes.map(c => [c, `${c}班`]))}
                    />

                    {/* 3. Status (Multi Select) */}
                    <MultiSelectDropdown 
                        label="全部狀態" 
                        options={statusOptions} 
                        selected={selectedStatuses} 
                        onChange={setSelectedStatuses}
                        valueMap={statusMap}
                    />
                </div>
             </div>
             
             {/* Active Filter Chips */}
             {(selectedClasses.length > 0 || selectedStatuses.length > 0 || selectedYear !== 'all') && (
                 <div className="flex flex-wrap gap-2 px-1">
                     <span className="text-[13px] font-bold text-slate-400 py-1">篩選:</span>
                     
                     {selectedYear !== 'all' && (
                         <span className="text-[13px] font-bold bg-slate-100 text-slate-700 px-2 py-1 rounded-full flex items-center gap-1">
                             {selectedYear}屆 <button onClick={() => setSelectedYear('all')}><XCircle className="w-3 h-3 hover:text-slate-900"/></button>
                         </span>
                     )}

                     {selectedClasses.map(c => (
                         <span key={c} className="text-[13px] font-bold bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full flex items-center gap-1">
                             {c}班 <button onClick={() => setSelectedClasses(selectedClasses.filter(sc => sc !== c))}><XCircle className="w-3 h-3 hover:text-indigo-900"/></button>
                         </span>
                     ))}

                     {selectedStatuses.map(s => (
                         <span key={s} className="text-[13px] font-bold bg-amber-100 text-amber-700 px-2 py-1 rounded-full flex items-center gap-1">
                             {statusMap[s]} <button onClick={() => setSelectedStatuses(selectedStatuses.filter(ss => ss !== s))}><XCircle className="w-3 h-3 hover:text-amber-900"/></button>
                         </span>
                     ))}
                     
                     <button onClick={() => { setSelectedYear('all'); setSelectedClasses([]); setSelectedStatuses([]); }} className="text-[13px] text-slate-400 underline hover:text-slate-600">清除全部</button>
                 </div>
             )}
        </div>
    );
};

export const MemoryModeView: React.FC<GameViewProps> = ({ students, onUpdateProgress, filter, onToggleVip }) => {
  const [step, setStep] = useState<'setup' | 'playing'>('setup');
  const [mode, setMode] = useState<'flashcard' | 'matching'>('flashcard');
  
  // Filter States
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);

  // Initialize status filter if prop provided
  useEffect(() => { 
      if (filter && filter !== 'all') {
          setSelectedStatuses([filter]);
      }
  }, [filter]);
  
  // State for header controls
  const [rightControl, setRightControl] = useState<React.ReactNode>(null);
  const [centerControl, setCenterControl] = useState<React.ReactNode>(null);

  const filteredStudents = useMemo(() => students.filter(s => {
    // 1. Year Filter (Single)
    const matchYear = selectedYear === 'all' || s.year === selectedYear;
    
    // 2. Class Filter (Multi)
    const matchClass = selectedClasses.length === 0 || selectedClasses.includes(s.class);
    
    // 3. Status Filter (Multi)
    let matchStatus = true;
    if (selectedStatuses.length > 0) {
        matchStatus = selectedStatuses.some(status => {
            if (status === 'memorized') return s.box >= 5;
            if (status === 'to_learn') return s.box < 5;
            if (status === 'vip') return s.isVip;
            return false;
        });
    }
    
    return matchYear && matchClass && matchStatus;
  }), [students, selectedYear, selectedClasses, selectedStatuses]);

  if (step === 'setup') {
      return (
        <div className="h-full flex flex-col items-center justify-center p-4">
            <h2 className="text-3xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                <Brain className="w-8 h-8 text-indigo-600" />
                快速記憶設定
            </h2>
            
            <StudentFilter 
                students={students} 
                selectedYear={selectedYear} setSelectedYear={setSelectedYear}
                selectedClasses={selectedClasses} setSelectedClasses={setSelectedClasses}
                selectedStatuses={selectedStatuses} setSelectedStatuses={setSelectedStatuses}
            />
            
            <div className="text-sm text-indigo-600 font-bold mb-8 text-center bg-indigo-50 px-4 py-1.5 rounded-full border border-indigo-100">
                符合條件人數：{filteredStudents.length} 人
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 w-full max-w-lg">
                <button onClick={() => { setMode('flashcard'); setStep('playing'); }} className="p-6 bg-white border-2 border-indigo-100 rounded-2xl hover:border-indigo-500 hover:shadow-lg transition-all group text-left">
                    <div className="bg-indigo-100 w-12 h-12 rounded-full flex items-center justify-center mb-4 group-hover:bg-indigo-600 transition-colors">
                        <CheckCircle className="w-7 h-7 text-indigo-600 group-hover:text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800 mb-2">翻牌記憶</h3>
                    <p className="text-slate-500 text-sm">經典的單字卡模式，自我檢測</p>
                </button>

                <button onClick={() => { setMode('matching'); setStep('playing'); }} className="p-6 bg-white border-2 border-indigo-100 rounded-2xl hover:border-indigo-500 hover:shadow-lg transition-all group text-left">
                     <div className="bg-indigo-100 w-12 h-12 rounded-full flex items-center justify-center mb-4 group-hover:bg-indigo-600 transition-colors">
                        <Gamepad2 className="w-7 h-7 text-indigo-600 group-hover:text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800 mb-2">連連看配對</h3>
                    <p className="text-slate-500 text-sm">將照片與姓名進行配對消除</p>
                </button>
            </div>
        </div>
      );
  }

  return (
    <div className="h-full flex flex-col relative">
      {/* Header Controls Layer - Absolute to overlay appropriately */}
      <div className="absolute top-0 left-0 right-0 z-10 p-4 flex items-center justify-between pointer-events-none">
          {/* Left: Reselect Mode */}
          <div className="flex-1 flex justify-start pointer-events-auto">
              <button onClick={() => { setStep('setup'); setRightControl(null); setCenterControl(null); }} className="p-2.5 bg-slate-100 rounded-lg text-slate-600 hover:bg-slate-200 font-bold text-sm flex items-center gap-2 shadow-sm border border-slate-200">
                  <ArrowLeft className="w-4 h-4" /> 重選模式
              </button>
          </div>

          {/* Center: Mode Toggles */}
          <div className="flex-shrink-0 pointer-events-auto">
              {centerControl}
          </div>
          
          {/* Right: Dynamic Control Slot (e.g. Peek Answer) */}
          <div className="flex-1 flex justify-end pointer-events-auto">
              {rightControl}
          </div>
      </div>
      
      {/* Content Layer - pt-20 provides space for the header controls */}
      <div className="flex-1 flex items-center justify-center pt-20 pb-2 h-full overflow-hidden w-full">
        {mode === 'flashcard' ? 
            <SRSFlashcards students={filteredStudents} onUpdateProgress={onUpdateProgress} onToggleVip={onToggleVip} setRightControl={setRightControl} /> : 
            <MatchingGame students={filteredStudents} setRightControl={setRightControl} setCenterControl={setCenterControl} />
        }
      </div>
    </div>
  );
};

const SRSFlashcards: React.FC<{ students: Student[], onUpdateProgress: (id: string, isCorrect: boolean) => void, onToggleVip?: (id: string) => void, setRightControl: (node: React.ReactNode) => void }> = ({ students, onUpdateProgress, onToggleVip, setRightControl }) => {
  const [history, setHistory] = useState<Student[]>([]);
  const [current, setCurrent] = useState<Student | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);

  // Clear right control on mount
  useEffect(() => {
      setRightControl(null);
  }, []);

  const getWeightedRandomStudent = () => {
    const validStudents = students.filter(s => s.photo);
    if (validStudents.length === 0) return null;
    const weightedList: Student[] = [];
    validStudents.forEach(s => {
      let weight = Math.max(1, 10 - (s.box * 2));
      if (s.isVip) weight *= 3;
      for (let i = 0; i < weight; i++) weightedList.push(s);
    });
    let nextStudent = weightedList[Math.floor(Math.random() * weightedList.length)];
    if (validStudents.length > 1 && current && nextStudent.id === current.id) { return getWeightedRandomStudent(); }
    return nextStudent;
  };

  useEffect(() => { setCurrent(getWeightedRandomStudent()); }, [students]);
  const handleGrade = (known: boolean) => { if (current) { onUpdateProgress(current.id, known); } handleNavigate('next'); };
  const handleNavigate = (direction: 'next' | 'prev') => {
    setIsFlipped(false);
    setTimeout(() => {
      if (direction === 'prev') { if (history.length > 0) { const prevStudent = history[history.length - 1]; setHistory(prev => prev.slice(0, -1)); setCurrent(prevStudent); } }
      else { if (current) { setHistory(prev => [...prev, current]); } setCurrent(getWeightedRandomStudent()); }
    }, 200);
  };

  if (!current) return <div className="text-slate-500 font-bold text-lg text-center p-4">目前範圍內沒有可用的學生照片<br /><span className="text-sm text-slate-400">請調整篩選條件或新增照片</span></div>;

  return (
    <div className="w-full max-w-sm relative h-full flex flex-col justify-center">
      <button onClick={() => handleNavigate('prev')} disabled={history.length === 0} className="absolute left-[-80px] top-1/2 -translate-y-1/2 p-4 bg-white rounded-full shadow-lg text-slate-500 hover:text-indigo-600 disabled:opacity-30 disabled:cursor-not-allowed hidden md:block hover:scale-110 transition-transform"><ArrowLeft className="w-8 h-8" /></button>
      <button onClick={() => handleNavigate('next')} className="absolute right-[-80px] top-1/2 -translate-y-1/2 p-4 bg-white rounded-full shadow-lg text-slate-500 hover:text-indigo-600 hidden md:block hover:scale-110 transition-transform"><ArrowRight className="w-8 h-8" /></button>
      <div className="aspect-[3/3.5] perspective-1000 cursor-pointer group mb-6 w-full max-h-[60vh] md:max-h-none" onClick={() => setIsFlipped(!isFlipped)}>
        <div className={`relative w-full h-full transition-all duration-500 preserve-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
          <div className={`absolute w-full h-full backface-hidden bg-white rounded-[2rem] shadow-2xl border-4 flex flex-col items-center justify-center p-6 ${current.isVip ? 'border-red-200' : 'border-slate-100'}`}>
            <div className="w-full flex justify-between absolute top-6 px-6 items-center">
                <span className={`text-sm font-bold px-3 py-1.5 rounded-lg ${current.box === 0 ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>Lv.{current.box}</span>
                <button 
                  onClick={(e) => { 
                    e.stopPropagation(); 
                    if(onToggleVip) onToggleVip(current.id); 
                  }}
                  className="p-1 rounded-full hover:bg-red-50 transition-colors"
                >
                    <Heart className={`w-8 h-8 ${current.isVip ? 'fill-red-500 text-red-500' : 'text-slate-300'}`} />
                </button>
            </div>
            <img src={current.photo!} alt="Student" className="w-48 h-48 md:w-64 md:h-64 rounded-full object-cover shadow-lg mb-6 border-4 border-slate-50" /><span className="text-sm text-slate-400 font-bold animate-pulse">點擊翻面</span>
          </div>
          <div className="absolute w-full h-full backface-hidden bg-indigo-600 rounded-[2rem] shadow-2xl rotate-y-180 flex flex-col items-center justify-center p-6 text-white"><h2 className="text-4xl md:text-5xl font-bold mb-4 text-center">{current.name}</h2><p className="text-indigo-200 text-xl md:text-2xl font-bold">{current.class}班 {current.number.toString().padStart(2, '0')}號</p></div>
        </div>
      </div>
      <div className="flex md:hidden justify-between mb-4 px-4 text-slate-500 font-bold"><button onClick={() => handleNavigate('prev')} disabled={history.length === 0} className="flex items-center gap-2 disabled:opacity-30 p-2 text-base"><ArrowLeft className="w-5 h-5" /> 上一個</button><button onClick={() => handleNavigate('next')} className="flex items-center gap-2 p-2 text-base">下一個<ArrowRight className="w-5 h-5" /></button></div>
      <div className="flex gap-4"><button onClick={(e) => { e.stopPropagation(); handleGrade(false); }} className="flex-1 bg-red-100 text-red-700 py-4 rounded-2xl font-bold text-lg hover:bg-red-200 transition-all shadow-sm hover:shadow-md hover:scale-[1.02]">不認識 (Lv-1)</button><button onClick={(e) => { e.stopPropagation(); handleGrade(true); }} className="flex-1 bg-green-100 text-green-800 py-4 rounded-2xl font-bold text-lg hover:bg-green-200 transition-all shadow-sm hover:shadow-md hover:scale-[1.02]">認識 (Lv+1)</button></div>
    </div>
  );
};

const MatchingGame: React.FC<{ students: Student[], setRightControl: (node: React.ReactNode) => void, setCenterControl: (node: React.ReactNode) => void }> = ({ students, setRightControl, setCenterControl }) => {
  const [items, setItems] = useState<{ id: string, type: 'photo' | 'name', content: string | null, detail: string | null, key: string }[]>([]);
  const [selected, setSelected] = useState<any[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [peekId, setPeekId] = useState<string | null>(null);
  
  // Three-state gender mode: 'mixed' | 'female' | 'male'
  const [genderMode, setGenderMode] = useState<'mixed' | 'female' | 'male'>('mixed');

  const GAME_SIZE = 6;
  const validStudents = useMemo(() => students.filter(s => s.photo), [students]);
  
  // Revised Gender Basis: Consistent with List View (Any not 'F' is 'M')
  const males = useMemo(() => validStudents.filter(s => s.gender !== 'F'), [validStudents]);
  const females = useMemo(() => validStudents.filter(s => s.gender === 'F'), [validStudents]);
  
  const hasEnoughMales = males.length >= GAME_SIZE;
  const hasEnoughFemales = females.length >= GAME_SIZE;

  const initGame = useCallback(() => {
    let pool: Student[] = [];

    if (genderMode === 'female' && hasEnoughFemales) {
        pool = females;
    } else if (genderMode === 'male' && hasEnoughMales) {
        pool = males;
    } else {
        pool = validStudents;
    }

    if (pool.length < 2) {
        setItems([]);
        return;
    }

    const selectedStudents = [...pool].sort(() => 0.5 - Math.random()).slice(0, GAME_SIZE);
    
    const cards: any[] = [];
    selectedStudents.forEach(s => {
      cards.push({ id: s.id, type: 'photo', content: s.photo, detail: null, key: `${s.id}-photo` });
      cards.push({ id: s.id, type: 'name', content: s.name, detail: `${s.class}班 ${s.number.toString().padStart(2, '0')}號`, key: `${s.id}-name` });
    });
    setItems(cards.sort(() => 0.5 - Math.random()));
    setMatched([]);
    setSelected([]);
    setPeekId(null);
  }, [genderMode, hasEnoughFemales, hasEnoughMales, validStudents, females, males]);
  
  useEffect(() => {
    initGame();
  }, [genderMode, initGame, students]);

  // Toggle regardless of count (we handle the empty state UI instead)
  const toggleGenderMode = useCallback(() => {
      setGenderMode(prev => {
          if (prev === 'mixed') return 'female';
          if (prev === 'female') return 'male';
          return 'mixed';
      });
  }, []);

  const handlePeek = useCallback(() => {
      const unmatchedIds = items.filter(i => !matched.includes(i.id)).map(i => i.id);
      if (unmatchedIds.length === 0) return;
      const randomId = unmatchedIds[Math.floor(Math.random() * unmatchedIds.length)];
      setPeekId(randomId);
      setTimeout(() => setPeekId(null), 2000);
  }, [items, matched]);

  useEffect(() => {
      let label = "混合性別";
      let IconComp = Users;
      let btnColorClass = "bg-white text-slate-600 border-slate-300 hover:bg-slate-50";

      if (genderMode === 'female') {
          label = "全部女生";
          IconComp = User;
          btnColorClass = "bg-pink-600 text-white border-pink-700 shadow-pink-200/30";
      } else if (genderMode === 'male') {
          label = "全部男生";
          IconComp = User;
          btnColorClass = "bg-blue-600 text-white border-blue-700 shadow-blue-200/30";
      }

      setCenterControl(
          <button 
             onClick={toggleGenderMode}
             className={`flex items-center gap-2 px-3 md:px-4 py-2.5 rounded-lg text-sm font-bold border transition-all shadow-sm ${btnColorClass} pointer-events-auto`}
          >
              <IconComp className="w-4 h-4" />
              <span className="whitespace-nowrap">{label}</span>
          </button>
      );

      setRightControl(
         <button 
            onClick={handlePeek} 
            disabled={matched.length === items.length/2 || items.length === 0} 
            className="flex items-center gap-2 bg-yellow-100 text-yellow-800 p-2.5 rounded-lg text-sm font-bold border border-yellow-300 hover:bg-yellow-200 disabled:opacity-50 shadow-sm transition-colors pointer-events-auto"
         >
             <Eye className="w-4 h-4"/> 偷看
         </button>
      );
      
      return () => {
          setRightControl(null);
          setCenterControl(null);
      };
  }, [matched, items, genderMode, toggleGenderMode, handlePeek, setRightControl, setCenterControl]);
  
  const handleClick = (item: any) => {
    if (matched.includes(item.id) || selected.find(s => s.key === item.key)) return;
    const newSelected = [...selected, item];
    setSelected(newSelected);
    if (newSelected.length === 2) {
      if (newSelected[0].id === newSelected[1].id) { 
          setMatched([...matched, newSelected[0].id]); 
          setSelected([]);
          if (peekId === newSelected[0].id) setPeekId(null); 
      }
      else { setTimeout(() => setSelected([]), 1000); }
    }
  };

  // Condition check for showing Error/Empty State
  const currentPoolSize = genderMode === 'mixed' ? validStudents.length : (genderMode === 'male' ? males.length : females.length);
  const isInsufficient = currentPoolSize < GAME_SIZE;

  if (isInsufficient) {
      const genderLabel = genderMode === 'male' ? '男生' : (genderMode === 'female' ? '女生' : '有效照片');
      return (
          <div className="flex flex-col items-center justify-center p-8 bg-white/50 backdrop-blur rounded-3xl border-2 border-dashed border-slate-300 max-w-md mx-auto animate-in fade-in zoom-in-95">
              <div className="bg-amber-100 p-4 rounded-full mb-6">
                <AlertCircle className="w-12 h-12 text-amber-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">人數不足</h3>
              <p className="text-slate-600 text-center mb-8 leading-relaxed">
                目前篩選範圍內的 <span className="text-indigo-600 font-bold">{genderLabel}</span> 學生人數不足。<br/>
                ( 現有 <span className="text-amber-600 font-bold">{currentPoolSize}</span> 人，需至少 <span className="font-bold">6</span> 人 )
              </p>
              <div className="flex flex-col gap-3 w-full">
                <button 
                  onClick={() => setGenderMode('mixed')}
                  className="flex items-center justify-center gap-2 bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg"
                >
                    <Users className="w-5 h-5" /> 切換至混合性別
                </button>
                <p className="text-xs text-slate-400 text-center">或者您可以嘗試調整篩選條件 (如：屆數、班級)</p>
              </div>
          </div>
      );
  }

  if (items.length === 0) return <div className="text-slate-500 font-bold text-lg text-center p-4">載入遊戲中...</div>;
  
  return (
    <div className="w-full max-w-5xl h-full flex flex-col justify-center relative">
      <div className="grid grid-cols-3 md:grid-cols-6 grid-rows-4 md:grid-rows-2 gap-3 w-full h-full p-3">
        {items.map(item => {
          const isSelected = selected.find(s => s.key === item.key);
          const isMatched = matched.includes(item.id);
          const isWrong = isSelected && selected.length === 2 && selected[0].id !== selected[1].id;
          const isPeeking = peekId === item.id;
          const isBlurred = peekId && !isPeeking && !isMatched;

          return (
            <button 
                key={item.key} 
                onClick={() => handleClick(item)} 
                disabled={isMatched || !!peekId} 
                className={`w-full h-full rounded-2xl shadow-sm border-2 flex items-center justify-center p-1 md:p-3 transition-all duration-300 relative overflow-hidden flex-col
                    ${isMatched ? 'opacity-0 scale-50' : 'opacity-100'} 
                    ${isSelected ? (isWrong ? 'border-red-500 bg-red-50 animate-shake' : 'border-indigo-500 bg-indigo-50 scale-105') : 'border-slate-300 bg-white hover:border-indigo-300 hover:scale-105'}
                    ${isPeeking ? 'ring-4 ring-yellow-400 scale-105 z-10' : ''}
                    ${isBlurred ? 'blur-sm opacity-50' : ''}
                `}
            >
              {item.type === 'photo' ? (
                  <img src={item.content!} className="w-full h-full object-cover rounded-xl pointer-events-none" alt="card" />
              ) : (
                  <>
                      {isPeeking && item.detail && (
                          <div className="text-[13px] md:text-sm text-indigo-500 font-bold mb-1 opacity-100 transition-opacity animate-in fade-in zoom-in">
                              {item.detail}
                          </div>
                      )}
                      <span className="font-bold text-slate-800 pointer-events-none text-sm md:text-lg break-words text-center leading-tight px-1">
                          {item.content}
                      </span>
                  </>
              )}
            </button>
          );
        })}
      </div>

      {matched.length > 0 && matched.length === items.length / 2 && (
          <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-white/95 backdrop-blur-sm rounded-3xl animate-in zoom-in-95 duration-300">
              <div className="text-center animate-bounce-small">
                  <Trophy className="w-24 h-24 text-yellow-400 mx-auto mb-6 drop-shadow-md" />
                  <p className="text-3xl md:text-5xl font-bold text-indigo-700 mb-8">完成了！</p>
                  <button onClick={initGame} className="bg-indigo-600 text-white px-10 py-4 rounded-full font-bold text-xl shadow-xl hover:bg-indigo-700 hover:scale-105 transition-transform flex items-center gap-3 mx-auto">
                      <RotateCcw className="w-6 h-6" /> 再來一局
                  </button>
              </div>
          </div>
      )}
    </div>
  );
};

export const GamifiedQuizView: React.FC<GameViewProps> = ({ students, onUpdateProgress, filter }) => {
  const [gameState, setGameState] = useState<'menu' | 'playing' | 'result'>('menu');
  const [gameMode, setGameMode] = useState<'face-to-name' | 'name-to-face'>('face-to-name');
  const [selectedDuration, setSelectedDuration] = useState<30 | 60>(30);
  const [timeLeft, setTimeLeft] = useState(30);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [currentQ, setCurrentQ] = useState<{ correct: Student, options: Student[] } | null>(null);
  const [badges, setBadges] = useState<string[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<Student | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  
  // Filter States
  const [selectedYear, setSelectedYear] = useState('all');
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);

  // Initialize status filter if prop provided
  useEffect(() => { 
      if (filter && filter !== 'all') {
          setSelectedStatuses([filter]);
      }
  }, [filter]);

  const filteredStudents = useMemo(() => students.filter(s => {
    // 1. Year Filter (Single)
    const matchYear = selectedYear === 'all' || s.year === selectedYear;
    
    // 2. Class Filter (Multi)
    const matchClass = selectedClasses.length === 0 || selectedClasses.includes(s.class);
    
    // 3. Status Filter (Multi)
    let matchStatus = true;
    if (selectedStatuses.length > 0) {
        matchStatus = selectedStatuses.some(status => {
            if (status === 'memorized') return s.box >= 5;
            if (status === 'to_learn') return s.box < 5;
            if (status === 'vip') return s.isVip;
            return false;
        });
    }
    
    return matchYear && matchClass && matchStatus;
  }), [students, selectedYear, selectedClasses, selectedStatuses]);

  useEffect(() => { if (gameState === 'playing') { setGameState('menu'); } }, [selectedYear, selectedClasses, selectedStatuses]);
  useEffect(() => {
    let timer: any;
    if (gameState === 'playing' && timeLeft > 0 && !isAnswered) { timer = setInterval(() => setTimeLeft(t => t - 1), 1000); }
    else if (timeLeft === 0 && gameState === 'playing') { setGameState('result'); }
    return () => clearInterval(timer);
  }, [gameState, timeLeft, isAnswered]);

  const startGame = (mode: 'face-to-name' | 'name-to-face') => { setGameMode(mode); setScore(0); setStreak(0); setTimeLeft(selectedDuration); setBadges([]); setGameState('playing'); nextQuestion(); };
  
  const nextQuestion = () => {
    const valid = filteredStudents.filter(s => s.photo);
    if (valid.length < 4) return; 
    
    const correct = valid[Math.floor(Math.random() * valid.length)];
    const correctIsMale = correct.gender !== 'F';
    
    let distractors = valid.filter(s => s.id !== correct.id);
    // Use consistent gender basis
    const sameGender = distractors.filter(s => correctIsMale ? s.gender !== 'F' : s.gender === 'F');
    
    if (sameGender.length >= 3) {
        distractors = sameGender.sort(() => 0.5 - Math.random()).slice(0, 3);
    } else {
        const otherGender = distractors.filter(s => correctIsMale ? s.gender === 'F' : s.gender !== 'F');
        distractors = [...sameGender, ...otherGender].sort(() => 0.5 - Math.random()).slice(0, 3);
    }

    const options = [correct, ...distractors].sort(() => 0.5 - Math.random());
    setCurrentQ({ correct, options }); setSelectedAnswer(null); setIsAnswered(false);
  };

  const handleOptionClick = (student: Student) => {
    if (isAnswered || !currentQ) return;
    setSelectedAnswer(student); setIsAnswered(true);
    const isCorrect = student.id === currentQ.correct.id;
    setTimeout(() => {
      if (currentQ) onUpdateProgress(currentQ.correct.id, isCorrect);
      if (isCorrect) { setScore(s => s + 100 + (streak * 10)); setStreak(s => s + 1); if ((streak + 1) % 5 === 0) { setTimeLeft(t => t + 5); setBadges(prev => [...prev, 'time-bonus']); } nextQuestion(); }
      else { setStreak(0); setTimeLeft(t => Math.max(0, t - 3)); nextQuestion(); }
    }, 1000);
  };

  if (filteredStudents.filter(s => s.photo).length < 4) {
    return <div className="flex flex-col items-center justify-center h-full text-slate-500 font-bold text-lg w-full max-w-md mx-auto p-4">
      <StudentFilter 
         students={students} 
         selectedYear={selectedYear} setSelectedYear={setSelectedYear}
         selectedClasses={selectedClasses} setSelectedClasses={setSelectedClasses}
         selectedStatuses={selectedStatuses} setSelectedStatuses={setSelectedStatuses}
      />
      <div className="mt-10 flex flex-col items-center"><Gamepad2 className="w-16 h-16 mb-6 opacity-50" /><p className="text-center">此範圍內照片不足 (需至少 4 位)</p><p className="text-sm text-slate-400 mt-2">請調整上方篩選條件</p></div>
    </div>;
  }
  return (
    <div className="h-full flex flex-col items-center justify-center w-full relative">
      {gameState === 'menu' && (
        <div className="space-y-6 w-full max-w-2xl px-4 md:px-6">
          <div className="text-center mb-8 flex flex-col items-center justify-center">
             <div className="flex items-center gap-2 mb-2">
                 <Trophy className="w-8 h-8 text-yellow-400 drop-shadow-md" />
                 <h2 className="text-4xl font-bold text-slate-900">隨堂測驗挑戰</h2>
             </div>
             <p className="text-slate-600 text-lg">限時 {selectedDuration} 秒，答對加分！</p>
          </div>
          
          <div className="flex justify-center gap-6 mb-4">
                <button 
                    onClick={() => setSelectedDuration(30)}
                    className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold border-2 transition-all text-base ${selectedDuration === 30 ? 'bg-indigo-100 border-indigo-500 text-indigo-700 shadow-md transform scale-105' : 'bg-white border-slate-200 text-slate-400 hover:bg-slate-50'}`}
                >
                    <Clock className="w-5 h-5" /> 30 秒
                </button>
                <button 
                    onClick={() => setSelectedDuration(60)}
                    className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold border-2 transition-all text-base ${selectedDuration === 60 ? 'bg-indigo-100 border-indigo-500 text-indigo-700 shadow-md transform scale-105' : 'bg-white border-slate-200 text-slate-400 hover:bg-slate-50'}`}
                >
                    <Clock className="w-5 h-5" /> 60 秒
                </button>
          </div>
          
          <StudentFilter 
                students={students} 
                selectedYear={selectedYear} setSelectedYear={setSelectedYear}
                selectedClasses={selectedClasses} setSelectedClasses={setSelectedClasses}
                selectedStatuses={selectedStatuses} setSelectedStatuses={setSelectedStatuses}
            />
            
            <div className="text-sm text-indigo-600 font-bold mb-4 text-center bg-indigo-50 px-4 py-1.5 rounded-full border border-indigo-100">
                目前題庫：{filteredStudents.length} 人
            </div>

          <button onClick={() => startGame('face-to-name')} className="w-full bg-indigo-600 text-white p-5 rounded-2xl font-bold text-xl shadow-lg hover:bg-indigo-700 transition-all flex items-center justify-between group"><div className="text-left"><span className="block text-sm opacity-80 mb-1">經典模式</span><span className="text-2xl">看臉猜名字</span></div><ChevronRight className="w-8 h-8 group-hover:translate-x-2 transition-transform" /></button>
          <button onClick={() => startGame('name-to-face')} className="w-full bg-white border-2 border-indigo-600 text-indigo-700 p-5 rounded-2xl font-bold text-xl hover:bg-indigo-50 transition-all flex items-center justify-between group"><div className="text-left"><span className="block text-sm opacity-80 mb-1">反向模式</span><span className="text-2xl">看名字找人</span></div><ChevronRight className="w-8 h-8 group-hover:translate-x-2 transition-transform" /></button>
        </div>
      )}
      {gameState === 'playing' && currentQ && (
        <div className="w-full max-w-lg px-4 flex-1 flex flex-col justify-center pt-24">
            <div className="absolute top-0 left-0 right-0 z-10 p-6 flex justify-between items-start pointer-events-none">
                <button onClick={() => setGameState('menu')} className="pointer-events-auto p-3 bg-slate-100 rounded-lg text-slate-600 hover:bg-slate-200 font-bold text-base flex items-center gap-2 shadow-sm">
                    <ArrowLeft className="w-5 h-5" /> 放棄
                </button>
            </div>

          <div className="flex justify-between items-center mb-6"><div className="flex items-center gap-3 bg-slate-100 px-4 py-2 rounded-full border border-slate-200"><Timer className="w-5 h-5 text-slate-600" /><span className={`font-mono text-xl font-bold ${timeLeft < 10 ? 'text-red-500 animate-pulse' : 'text-slate-800'}`}>{timeLeft}s</span></div><div className="flex items-center gap-3">{streak > 2 && <span className="text-orange-500 font-bold text-lg animate-bounce"> {streak} 連對</span>}<span className="font-bold text-2xl text-indigo-700">{score} 分</span></div></div>
          <div className="bg-white rounded-[2rem] shadow-xl p-6 mb-6 min-h-[350px] flex flex-col items-center justify-center relative overflow-hidden border border-slate-100">
            {gameMode === 'face-to-name' ? <img src={currentQ.correct.photo!} className="w-56 h-56 rounded-full object-cover shadow-lg mb-6 border-4 border-white" alt="Question" /> : <div className="text-4xl font-bold text-slate-900 py-12">{currentQ.correct.name}</div>}
            <div className="grid grid-cols-2 gap-4 w-full mt-4">
              {currentQ.options.map(opt => {
                let btnClass = "p-4 rounded-xl border-2 transition-all font-bold text-slate-700 flex flex-col items-center relative overflow-hidden ";
                if (isAnswered) { if (opt.id === currentQ.correct.id) btnClass += "bg-green-100 border-green-500 text-green-800 scale-105 shadow-md z-10 "; else if (selectedAnswer?.id === opt.id) btnClass += "bg-red-100 border-red-500 text-red-800 opacity-60 "; else btnClass += "bg-slate-50 border-slate-100 opacity-40 "; } else { btnClass += "bg-white border-slate-200 hover:border-indigo-500 hover:bg-indigo-50 active:scale-95 shadow-sm "; }
                return (
                  <button key={opt.id} onClick={() => handleOptionClick(opt)} disabled={isAnswered} className={btnClass}>
                    {gameMode === 'face-to-name' ? <span className="text-lg md:text-xl">{opt.name}</span> : <img src={opt.photo!} className="w-20 h-20 rounded-full object-cover mb-1 border-2 border-slate-100" alt="Option" />}
                    {isAnswered && opt.id === currentQ.correct.id && <div className="absolute top-2 right-2 text-green-600 bg-white rounded-full p-1 shadow"><CheckCircle className="w-5 h-5" /></div>}
                    {isAnswered && selectedAnswer?.id === opt.id && opt.id !== currentQ.correct.id && <div className="absolute top-2 right-2 text-red-600 bg-white rounded-full p-1 shadow"><XCircle className="w-5 h-5" /></div>}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {gameState === 'result' && (
        <div className="text-center animate-in zoom-in duration-300">
          <Trophy className="w-32 h-32 text-yellow-400 mx-auto mb-6 drop-shadow-xl" />
          <h2 className="text-5xl font-bold text-slate-900 mb-4">{score} 分</h2>
          <p className="text-slate-600 text-xl mb-10">時間到！你的記憶力真不錯</p>
          <div className="flex gap-4 justify-center mb-12">
            {badges.includes('time-bonus') && <div className="bg-blue-100 text-blue-700 px-5 py-2.5 rounded-full text-base font-bold flex items-center gap-2 border border-blue-200"><Timer className="w-5 h-5" /> 時間掌控者</div>}
            {score > 500 && <div className="bg-yellow-100 text-yellow-700 px-5 py-2.5 rounded-full text-base font-bold flex items-center gap-2 border border-yellow-200"><Star className="w-5 h-5" /> 記憶大師</div>}
          </div>
          <button onClick={() => setGameState('menu')} className="bg-indigo-600 text-white px-10 py-4 rounded-full font-bold text-xl shadow-xl hover:bg-indigo-700 hover:scale-105 transition-transform">回到選單</button>
        </div>
      )}
    </div>
  );
};
