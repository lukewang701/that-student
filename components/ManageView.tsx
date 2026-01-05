import React, { useState, useRef, useMemo } from 'react';
import { Users, Upload, Search, Heart, Camera, Trash2, Check, X, Edit2, Image as ImageIcon, AlertTriangle, LayoutGrid, List, Save, CheckSquare, Square, PenLine, Download } from 'lucide-react';
import { Student, BatchAddState } from '../types';
import { BatchAddView } from './BatchAddView';
import { compressImage } from '../utils';

interface ManageTabContainerProps {
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  batchAddState: BatchAddState;
  updateBatchState: (newState: Partial<BatchAddState>) => void;
  showToast: (msg: string) => void;
  manageMode: 'list' | 'add';
  setManageMode: (mode: 'list' | 'add') => void;
}

export const ManageTabContainer: React.FC<ManageTabContainerProps> = ({ 
  students, 
  setStudents, 
  batchAddState, 
  updateBatchState, 
  showToast,
  manageMode,
  setManageMode
}) => {
  return (
    <div className="h-full flex flex-col p-2 md:p-6 overflow-hidden">
      <div className="flex bg-white p-1.5 rounded-2xl shadow-sm border border-slate-200 mb-2 md:mb-4 flex-shrink-0">
        <button onClick={() => setManageMode('list')} className={`flex-1 py-3 rounded-xl text-base md:text-lg font-bold transition-all flex items-center justify-center gap-2 ${manageMode === 'list' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}>
          <Users className="w-5 h-5 md:w-6 md:h-6" /> 已建立名單
        </button>
        <button onClick={() => setManageMode('add')} className={`flex-1 py-3 rounded-xl text-base md:text-lg font-bold transition-all flex items-center justify-center gap-2 ${manageMode === 'add' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-100'}`}>
          <PenLine className="w-5 h-5 md:w-6 md:h-6" /> 新增名單
        </button>
      </div>
      <div className="flex-1 overflow-hidden relative rounded-2xl border border-slate-200 bg-white shadow-sm">
        {manageMode === 'list' ? <ExistingListView students={students} setStudents={setStudents} /> : <BatchAddView students={students} setStudents={setStudents} state={batchAddState} updateState={updateBatchState} showToast={showToast} />}
      </div>
    </div>
  );
};

const ExistingListView: React.FC<{ students: Student[], setStudents: React.Dispatch<React.SetStateAction<Student[]>> }> = ({ students, setStudents }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterVip, setFilterVip] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<Student>>({});
  
  // Selection State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  
  // Photo Upload States
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Delete Confirmation States
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  // Sorting and Filtering Logic
  const processedStudents = useMemo(() => {
    // 1. Filter
    const filtered = students.filter(s => {
      const cleanSearch = searchTerm.trim();
      
      // Construct 5-digit ID (Class + Padded Number)
      const seatStr = (s.number || '').toString().padStart(2, '0');
      const classSeatStr = `${s.class || ''}${seatStr}`;

      // Check if search term is in name OR in the constructed 5-digit ID
      const matchSearch = (s.name || '').includes(cleanSearch) || classSeatStr.includes(cleanSearch);

      const matchVip = filterVip ? s.isVip : true;
      return matchSearch && matchVip;
    });

    // 2. Sort (Class -> Number -> Name)
    return filtered.sort((a, b) => {
      const classA = a.class || '';
      const classB = b.class || '';
      if (classA !== classB) {
         return classA.localeCompare(classB, 'zh-TW', { numeric: true });
      }

      const numA = (a.number || '').toString().padStart(2, '0');
      const numB = (b.number || '').toString().padStart(2, '0');
      if (numA !== numB) {
         return numA.localeCompare(numB, 'zh-TW', { numeric: true });
      }

      return (a.name || '').localeCompare(b.name || '', 'zh-TW');
    });
  }, [students, searchTerm, filterVip]);

  const exportToCsv = () => {
    if (processedStudents.length === 0) return;
    
    // Header format same as batch add template
    const header = "\uFEFF屆,班級,座號,姓名,性別\n";
    const rows = processedStudents.map(s => {
      const genderStr = s.gender === 'F' ? '女' : '男';
      return `${s.year || ''},${s.class || ''},${s.number || ''},${s.name || ''},${genderStr}`;
    }).join('\n');
    
    const csvContent = header + rows;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    const today = new Date().toISOString().split('T')[0];
    link.download = `學生名單匯出_${today}.csv`;
    link.click();
  };

  const toggleVip = (id: string) => setStudents(prev => prev.map(s => s.id === id ? { ...s, isVip: !s.isVip } : s));
  
  const toggleGender = (id: string, current: 'M' | 'F' | undefined) => {
      setStudents(prev => prev.map(s => s.id === id ? { ...s, gender: current === 'F' ? 'M' : 'F' } : s));
  };

  const requestDelete = (id: string) => { setDeleteId(id); };

  const confirmDelete = () => {
    if (deleteId) {
      setStudents(prev => prev.filter(s => s.id !== deleteId));
      setDeleteId(null);
      setSelectedIds(prev => prev.filter(id => id !== deleteId));
    }
  };

  const confirmBulkDelete = () => {
      setStudents(prev => prev.filter(s => !selectedIds.includes(s.id)));
      setSelectedIds([]);
      setShowBulkDeleteConfirm(false);
  };
  
  const startEdit = (student: Student) => { setEditingId(student.id); setEditForm({ ...student }); };
  const saveEdit = () => { setStudents(prev => prev.map(s => s.id === editingId ? { ...s, ...editForm } : s)); setEditingId(null); };
  
  const handleAvatarClick = (e: React.MouseEvent | React.TouchEvent, student: Student) => {
    e.stopPropagation();
    setUploadingId(student.id);
    setShowPhotoModal(true);
  };

  const handlePhotoSelection = (type: 'camera' | 'gallery') => {
    setShowPhotoModal(false);
    if (type === 'camera') {
      cameraInputRef.current?.click();
    } else {
      galleryInputRef.current?.click();
    }
  };
  
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && uploadingId) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const result = reader.result as string;
        const compressed = await compressImage(result, 300, 0.7); 
        setStudents(prev => prev.map(s => s.id === uploadingId ? { ...s, photo: compressed } : s));
        setUploadingId(null);
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const toggleSelection = (id: string) => {
      setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };
  
  const toggleSelectAll = () => {
      if (selectedIds.length === processedStudents.length) {
          setSelectedIds([]);
      } else {
          setSelectedIds(processedStudents.map(s => s.id));
      }
  };

  const studentToDelete = deleteId ? students.find(s => s.id === deleteId) : null;
  const formatSeatNumber = (num: string) => num.toString().padStart(2, '0');

  return (
    <div className="h-full flex flex-col bg-white overflow-hidden relative">
      {/* Search Bar & Controls */}
      <div className="p-2 md:p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3 items-center bg-slate-50 flex-shrink-0">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
          <input type="text" placeholder="以姓名或班級座號五碼搜尋 (Ex: 20305)" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm placeholder-slate-500" />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
             {selectedIds.length > 0 && (
                 <button onClick={() => setShowBulkDeleteConfirm(true)} className="flex items-center gap-1 px-4 py-2 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700 transition-colors shadow-sm text-sm whitespace-nowrap">
                     <Trash2 className="w-4 h-4" /> 刪除 ({selectedIds.length})
                 </button>
             )}
             
             {/* New Download Button */}
             <button 
                onClick={exportToCsv} 
                disabled={processedStudents.length === 0}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition-colors shadow-sm text-sm whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
             >
                <Download className="w-4 h-4" /> 下載名單
             </button>

             <button onClick={() => setFilterVip(!filterVip)} className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors text-sm font-bold flex-1 sm:flex-initial justify-center ${filterVip ? 'bg-red-50 border-red-300 text-red-700' : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'}`}>
              <Heart className={`w-4 h-4 ${filterVip ? 'fill-red-600' : ''}`} /> VIP
            </button>
            <div className="flex bg-slate-200 rounded-lg p-1 border border-slate-300">
                <button onClick={() => setViewMode('grid')} className={`p-2 rounded-md transition-all ${viewMode === 'grid' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                    <LayoutGrid className="w-4 h-4" />
                </button>
                <button onClick={() => setViewMode('table')} className={`p-2 rounded-md transition-all ${viewMode === 'table' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                    <List className="w-4 h-4" />
                </button>
            </div>
        </div>
      </div>

      <input type="file" ref={galleryInputRef} accept="image/*" className="hidden" onChange={handleFileChange} />
      <input type="file" ref={cameraInputRef} accept="image/*" capture="user" className="hidden" onChange={handleFileChange} />
      
      <div className="flex-1 overflow-y-auto p-1 md:p-3 scroll-container bg-slate-50/50">
        {processedStudents.length === 0 ? (
          <div className="text-center py-10 text-slate-500 text-lg">沒有找到符合的學生資料</div>
        ) : (
          <>
            {viewMode === 'grid' ? (
                <div>
                    <div className="flex justify-between items-center mb-3 px-1">
                        <div className="text-slate-500 text-sm font-bold">{processedStudents.length} 位學生</div>
                        <button onClick={toggleSelectAll} className="text-indigo-600 text-sm font-bold flex items-center gap-1 hover:underline">
                            {selectedIds.length === processedStudents.length ? <><CheckSquare className="w-4 h-4"/> 取消全選</> : <><Square className="w-4 h-4"/> 全選</>}
                        </button>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 md:gap-4">
                        {processedStudents.map(student => {
                            const isSelected = selectedIds.includes(student.id);
                            return (
                                <div 
                                    key={student.id} 
                                    onClick={() => toggleSelection(student.id)}
                                    className={`relative p-3 md:p-4 rounded-xl border transition-all flex flex-col gap-3 cursor-pointer select-none
                                        ${isSelected ? 'ring-2 ring-indigo-500 bg-indigo-50 border-indigo-200' : ''}
                                        ${student.isVip ? 'border-red-200 bg-red-50/20' : 'border-slate-100 bg-white hover:border-indigo-100'}
                                    `}
                                >
                                    <div className="absolute top-2 right-2 z-20">
                                        {isSelected ? <CheckSquare className="w-5 h-5 text-indigo-600 fill-indigo-100" /> : <Square className="w-5 h-5 text-slate-300" />}
                                    </div>
                                    
                                    <button 
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); toggleVip(student.id); }} 
                                        className="absolute top-2 left-2 z-20 p-1.5 rounded-full bg-white/80 hover:bg-red-50 transition-colors shadow-sm backdrop-blur-sm"
                                    >
                                        <Heart className={`w-5 h-5 ${student.isVip ? 'fill-red-500 text-red-500' : 'text-slate-300'}`} />
                                    </button>

                                    <div className="flex flex-col items-center gap-2 mt-1">
                                        <div className="relative group cursor-pointer flex-shrink-0" onClick={(e) => handleAvatarClick(e, student)}>
                                            <img src={student.photo || 'https://via.placeholder.com/150?text=?'} alt={student.name} className="w-16 h-16 md:w-20 md:h-20 rounded-full object-cover bg-slate-200 shadow-sm border-2 border-white" />
                                            <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"><Camera className="w-6 h-6 text-white" /></div>
                                        </div>
                                        <div className="w-full text-center">
                                            {editingId === student.id ? (
                                                <div className="space-y-2 z-20 relative bg-white p-3 rounded shadow-lg border border-slate-200" onClick={(e) => e.stopPropagation()}>
                                                    <input className="w-full p-2 text-base font-bold text-center border rounded" value={editForm.name} onChange={(e) => setEditForm({...editForm, name: e.target.value})} placeholder="姓名" />
                                                    <div className="flex gap-1 justify-center">
                                                        <select className="p-2 border rounded text-sm w-full text-center" value={editForm.gender || 'M'} onChange={(e) => setEditForm({...editForm, gender: e.target.value as any})}>
                                                            <option value="M">男</option>
                                                            <option value="F">女</option>
                                                        </select>
                                                    </div>
                                                    <div className="flex justify-center w-full">
                                                        <input 
                                                            className="w-full p-2 text-lg font-bold text-center border rounded font-mono tracking-widest bg-yellow-50 focus:bg-white transition-colors"
                                                            value={`${editForm.class || ''}${editForm.number || ''}`}
                                                            onChange={(e) => {
                                                                const val = e.target.value;
                                                                if(val.length <= 5) setEditForm({...editForm, class: val.slice(0,3), number: val.slice(3)});
                                                            }}
                                                            placeholder="班級座號"
                                                            maxLength={5}
                                                        />
                                                    </div>
                                                    <div className="flex gap-2 justify-center">
                                                        <button onClick={saveEdit} className="bg-green-600 text-white p-2 rounded flex-1 flex justify-center"><Check className="w-5 h-5"/></button>
                                                        <button onClick={() => setEditingId(null)} className="bg-slate-200 text-slate-700 p-2 rounded flex-1 flex justify-center"><X className="w-5 h-5"/></button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="pointer-events-none">
                                                    <div className="flex items-center justify-center gap-1 mb-1">
                                                        <span className="font-bold text-slate-900 text-lg md:text-xl">{student.name}</span>
                                                        <button onClick={(e) => { e.stopPropagation(); startEdit(student); }} className="text-slate-300 hover:text-indigo-600 pointer-events-auto"><Edit2 className="w-4 h-4" /></button>
                                                    </div>
                                                    <p className="text-sm text-slate-600 font-bold leading-tight">{student.year ? `${student.year}屆` : ''}</p>
                                                    <p className="text-sm text-slate-600 font-bold mt-0.5">{student.class ? `${student.class}班` : ''} <span className="text-indigo-700">{formatSeatNumber(student.number)}號</span></p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : (
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                    <table className="w-full text-left table-fixed">
                        <thead className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 text-[13px] md:text-[14.5px]">
                            <tr>
                                <th className="p-0.5 md:p-3 text-center w-7 md:w-16">
                                    <span className="hidden md:inline">關注</span>
                                    <Heart className="w-3.5 h-3.5 md:hidden mx-auto" />
                                </th>
                                <th className="p-0.5 md:p-3 text-center w-9 md:w-20">照片</th>
                                <th className="p-0.5 md:p-3 w-10 md:w-20 text-center">
                                    <span>性別</span>
                                </th>
                                <th className="p-0.5 md:p-3 w-7 md:w-16 text-center">
                                    <span>屆</span>
                                </th>
                                <th className="p-0.5 md:p-3 w-20 md:w-28 text-center md:text-left">
                                    <span className="text-[12px] md:text-base">班級/座號</span>
                                </th>
                                <th className="p-0.5 md:p-3 text-left">姓名</th>
                                <th className="p-0.5 md:p-3 text-center w-12 md:w-24">
                                    <span className="hidden md:inline">操作</span>
                                    <span className="md:hidden">設定</span>
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-[14.5px]">
                            {processedStudents.map(student => (
                                <tr key={student.id} className={`hover:bg-slate-50 transition-colors ${student.isVip ? 'bg-red-50/30' : ''}`}>
                                     
                                     <td className="p-0.5 md:p-3 text-center">
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); toggleVip(student.id); }} 
                                            className={`p-1 md:p-1.5 rounded transition-colors ${student.isVip ? 'text-red-500 bg-red-50' : 'text-slate-300 hover:text-red-400 hover:bg-red-50'}`}
                                        >
                                            <Heart className={`w-4 h-4 md:w-5 md:h-5 ${student.isVip ? 'fill-current' : ''}`} />
                                        </button>
                                    </td>
                                    
                                    <td className="p-0.5 md:p-3 text-center">
                                        <div className="relative group inline-block cursor-pointer min-w-[2.25rem]" onClick={(e) => handleAvatarClick(e, student)}>
                                            <img src={student.photo || 'https://via.placeholder.com/150?text=?'} alt="avatar" className="w-8 h-8 md:w-10 md:h-10 rounded-full object-cover border border-slate-200 bg-slate-100 mx-auto" />
                                            <div className="absolute inset-0 bg-black/30 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Camera className="w-3 h-3 md:w-4 md:h-4 text-white" />
                                            </div>
                                        </div>
                                    </td>
                                    
                                    {editingId === student.id ? (
                                        <>
                                            <td className="p-0.5 md:p-3">
                                                <select className="w-full p-1 border rounded text-center text-sm" value={editForm.gender || 'M'} onChange={(e) => setEditForm({...editForm, gender: e.target.value as any})}>
                                                    <option value="M">男</option>
                                                    <option value="F">女</option>
                                                </select>
                                            </td>
                                            <td className="p-0.5 md:p-3">
                                                <input 
                                                    className="w-full p-1 border rounded text-center text-sm font-mono" 
                                                    value={editForm.year || ''} 
                                                    onChange={(e) => setEditForm({...editForm, year: e.target.value})}
                                                    placeholder="屆"
                                                />
                                            </td>
                                            <td className="p-0.5 md:p-3">
                                                <input 
                                                    className="w-full p-1 border rounded text-center font-mono tracking-tighter md:tracking-wide font-bold bg-yellow-50 focus:bg-white transition-colors text-sm" 
                                                    value={`${editForm.class || ''}${editForm.number || ''}`}
                                                    onChange={(e) => {
                                                        const val = e.target.value;
                                                        if(val.length <= 5) setEditForm({...editForm, class: val.slice(0,3), number: val.slice(3)});
                                                    }}
                                                    placeholder="10101"
                                                    maxLength={5}
                                                />
                                            </td>
                                            <td className="p-0.5 md:p-3">
                                                <input className="w-full p-1 border rounded font-bold text-sm" value={editForm.name} onChange={(e) => setEditForm({...editForm, name: e.target.value})} />
                                            </td>
                                            <td className="p-0.5 md:p-3 text-center">
                                                <div className="flex items-center justify-center gap-1">
                                                    <button onClick={saveEdit} className="p-1 bg-green-100 text-green-700 rounded hover:bg-green-200"><Check className="w-4 h-4" /></button>
                                                    <button onClick={() => setEditingId(null)} className="p-1 bg-slate-100 text-slate-600 rounded hover:bg-slate-200"><X className="w-4 h-4" /></button>
                                                </div>
                                            </td>
                                        </>
                                    ) : (
                                        <>
                                            <td className="p-0.5 md:p-3 text-center">
                                                <button 
                                                   onClick={(e) => { e.stopPropagation(); toggleGender(student.id, student.gender); }}
                                                   className={`w-full md:w-auto md:px-2 md:py-1 rounded-full text-[13px] md:text-[14.5px] font-bold transition-all flex items-center justify-center mx-auto ${student.gender === 'F' ? 'bg-pink-100 text-pink-700 hover:bg-pink-200' : 'bg-blue-100 text-blue-700 hover:bg-blue-200'}`}
                                                >
                                                    <span>{student.gender === 'F' ? '女' : '男'}</span>
                                                </button>
                                            </td>
                                            
                                            <td className="p-0.5 md:p-3 text-center font-medium text-slate-600 text-sm">
                                                {student.year}
                                            </td>
                                            
                                            <td className="p-0.5 md:p-3 text-center md:text-left font-medium text-slate-700 whitespace-nowrap">
                                                <div className="flex items-center justify-center md:justify-start gap-0.5">
                                                    <span className="text-[13px] md:text-[14.5px] text-slate-900 font-bold">{student.class}</span>
                                                    <span className="text-slate-400">/</span>
                                                    <span className="text-[13px] md:text-[14.5px] text-slate-900 font-bold">{formatSeatNumber(student.number)}</span>
                                                </div>
                                            </td>
                                            
                                            <td className="p-0.5 md:p-3 font-bold text-slate-900 whitespace-nowrap overflow-hidden text-ellipsis">
                                                {student.name}
                                            </td>
                                            
                                            <td className="p-0.5 md:p-3 text-center">
                                                <div className="flex items-center justify-center gap-1 md:gap-2">
                                                    <button onClick={() => startEdit(student)} className="p-1 md:p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"><Edit2 className="w-4 h-4 md:w-4 md:h-4" /></button>
                                                    <button onClick={() => requestDelete(student.id)} className="p-1 md:p-1.5 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded transition-colors"><Trash2 className="w-4 h-4 md:w-4 md:h-4" /></button>
                                                </div>
                                            </td>
                                        </>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
          </>
        )}
      </div>

      {showPhotoModal && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setShowPhotoModal(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl scale-100 animate-in zoom-in-95 duration-200 relative border border-slate-100" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-slate-800 mb-4 text-center">更換頭像</h3>
            <div className="flex flex-col gap-3">
              <button 
                onClick={() => handlePhotoSelection('camera')}
                className="flex items-center justify-center gap-3 w-full py-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl font-bold transition-colors border-2 border-indigo-100 text-base"
              >
                <Camera className="w-6 h-6" /> 拍攝照片
              </button>
              <button 
                onClick={() => handlePhotoSelection('gallery')}
                className="flex items-center justify-center gap-3 w-full py-3 bg-white hover:bg-slate-50 text-slate-700 rounded-xl font-bold transition-colors border-2 border-slate-200 text-base"
              >
                <ImageIcon className="w-6 h-6" /> 從相簿上傳
              </button>
              <button 
                onClick={() => setShowPhotoModal(false)}
                className="w-full py-2 mt-2 text-slate-400 hover:text-slate-600 font-bold text-base"
              >
                取消
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteId && studentToDelete && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setDeleteId(null)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl scale-100 animate-in zoom-in-95 duration-200 relative border border-slate-100 text-center" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto bg-red-100 w-16 h-16 rounded-full flex items-center justify-center mb-4 text-red-600">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">確定要刪除？</h3>
            <p className="text-slate-600 mb-6 text-base">
              您即將刪除 <span className="font-bold text-slate-900">{studentToDelete.name}</span> 的資料。<br/>
              <span className="text-red-500 text-[13px] md:text-sm font-bold">此動作無法復原。</span>
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setDeleteId(null)}
                className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors text-base"
              >
                取消
              </button>
              <button 
                onClick={confirmDelete}
                className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-colors flex items-center justify-center gap-2 text-base"
              >
                <Trash2 className="w-5 h-5" /> 刪除
              </button>
            </div>
          </div>
        </div>
      )}

      {showBulkDeleteConfirm && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={() => setShowBulkDeleteConfirm(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl scale-100 animate-in zoom-in-95 duration-200 relative border border-slate-100 text-center" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto bg-red-100 w-16 h-16 rounded-full flex items-center justify-center mb-4 text-red-600">
              <Trash2 className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">確定要刪除選取項目？</h3>
            <p className="text-slate-600 mb-6 text-base">
              您即將刪除 <span className="font-bold text-slate-900">{selectedIds.length}</span> 位學生資料。<br/>
              <span className="text-red-500 text-[13px] md:text-sm font-bold">此動作無法復原。</span>
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setShowBulkDeleteConfirm(false)}
                className="flex-1 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors text-base"
              >
                取消
              </button>
              <button 
                onClick={confirmBulkDelete}
                className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-colors flex items-center justify-center gap-2 text-base"
              >
                <Check className="w-5 h-5" /> 確認刪除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
