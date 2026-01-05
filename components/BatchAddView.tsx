import React, { useState, useRef, useEffect } from 'react';
import { Info, Check, CheckCircle, ScanText, Trash2, Upload, Crop, RefreshCw, FileText, ImageIcon, Lightbulb, Users, Download, FileSpreadsheet, ChevronRight, RotateCcw, X, Edit, ArrowRight, ArrowDown, ArrowUp, ChevronUp, ChevronDown } from 'lucide-react';
import { Student, BatchAddState } from '../types';
import { loadPdfJs, loadTesseractJs } from '../utils';

interface BatchAddViewProps {
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  state: BatchAddState;
  updateState: (newState: Partial<BatchAddState>) => void;
  showToast: (msg: string) => void;
}

export const BatchAddView: React.FC<BatchAddViewProps> = ({ students, setStudents, state, updateState, showToast }) => {
  const { sourceImage, selection, pendingCropImage, pendingNameImage, mode, manualName, manualClassNum, scale, tool, step, skipList } = state;

  useEffect(() => {
    if (!tool) updateState({ tool: 'pan' });
    if (!step) updateState({ step: 1 });
  }, []);

  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [isOcrProcessing, setIsOcrProcessing] = useState(false);
  
  // State for Smart Guide Bar position
  const [guidePos, setGuidePos] = useState<'top' | 'bottom'>('top');

  // State for Mobile List Drawer (Expanded/Collapsed)
  const [isListExpanded, setIsListExpanded] = useState(false);
  
  const imageRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [pinchDist, setPinchDist] = useState(0);

  const downloadTemplate = () => {
    const csvContent = "\uFEFF屆,班級,座號,姓名,性別\n36,101,01,王小明,男\n36,101,02,李小華,女";
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "學生名單範本.csv";
    link.click();
  };

  const handleCSVImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const text = evt.target?.result as string;
        const lines = text.split(/\r\n|\n|\r/);
        const newStudents: Student[] = [];

        for (let i = 0; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;
          const cols = line.split(',');
          if (cols[0].includes('屆') || cols[0].includes('學年度') || cols[1]?.includes('班級')) continue;
          
          let year = '', cls = '', num = '', name = '', gender: 'M'|'F'|undefined = undefined;
          
          // CSV Format: Year, Class, Num, Name, Gender
          if (cols.length >= 4) { 
             [year, cls, num, name] = cols; 
             if (cols[4]) {
                 const gStr = cols[4].trim();
                 if (['F', '女', 'female'].includes(gStr)) gender = 'F';
                 else if (['M', '男', 'male'].includes(gStr)) gender = 'M';
                 else gender = 'M'; // Default to Male if unspecified or unknown
             }
          }
          else if (cols.length === 3) { [cls, num, name] = cols; year = '36'; }

          if (name && name.trim()) {
            newStudents.push({
              id: Date.now() + i + Math.random().toString(),
              year: year?.trim() || '',
              name: name.trim(),
              class: cls?.trim() || '',
              number: num?.trim() || '',
              gender: gender,
              photo: null, box: 0, correct: 0, attempts: 0, isVip: false, lastReview: 0
            });
          }
        }
        if (newStudents.length > 0) {
          setStudents(prev => [...prev, ...newStudents]);
          showToast(`成功匯入 ${newStudents.length} 筆學生資料！`);
          // Ensure we show the list panel (skipList: false)
          updateState({ 
              step: step === 1 ? 2 : step, 
              skipList: false 
          });
          // Ensure drawer is collapsed initially on mobile to show image
          setIsListExpanded(false);
        } else {
          showToast('未偵測到有效資料，請確認 CSV 格式');
        }
      } catch (err) {
        console.error(err);
        showToast('檔案讀取失敗');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSkipList = () => {
      updateState({ step: 2, skipList: true });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type === 'application/pdf') {
      setIsLoadingPdf(true);
      try {
        const pdfjs: any = await loadPdfJs();
        const fileURL = URL.createObjectURL(file);
        const loadingTask = pdfjs.getDocument(fileURL);
        const pdf = await loadingTask.promise;
        const page = await pdf.getPage(1);
        const scale = 2.0;
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        await page.render({ canvasContext: context, viewport: viewport }).promise;

        updateState({
          sourceImage: canvas.toDataURL('image/jpeg', 0.8),
          selection: null, pendingCropImage: null, pendingNameImage: null, mode: 'face', manualName: '', manualClassNum: '', scale: 1,
          step: 3
        });
      } catch (error) {
        console.error('PDF Load Error:', error);
        showToast('PDF 載入失敗');
      } finally { setIsLoadingPdf(false); }
    } else if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        updateState({
          sourceImage: evt.target?.result as string,
          selection: null, pendingCropImage: null, pendingNameImage: null, mode: 'face', manualName: '', manualClassNum: '', scale: 1,
          step: 3
        });
      };
      reader.readAsDataURL(file);
    } else { showToast('僅支援圖片或 PDF'); }
    e.target.value = '';
  };

  const getCoords = (e: any) => {
    if (!imageRef.current) return { x: 0, y: 0 };
    const rect = imageRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    const x = Math.max(0, Math.min(100, (clientX - rect.left) / rect.width * 100));
    const y = Math.max(0, Math.min(100, (clientY - rect.top) / rect.height * 100));
    return { x, y };
  };

  const handleMouseDown = (e: any) => {
    if (!imageRef.current) return;
    if (pendingCropImage && mode !== 'name') return;
    setIsDrawing(true);
    const coords = getCoords(e);
    setStartPos(coords);
    updateState({ selection: { x: coords.x, y: coords.y, w: 0, h: 0 } });
  };

  const handleMouseMove = (e: any) => {
    if (!isDrawing) return;
    if (e.target === imageRef.current || imageRef.current?.contains(e.target)) { e.preventDefault(); }
    const coords = getCoords(e);
    updateState({ selection: {
      x: Math.min(startPos.x, coords.x),
      y: Math.min(startPos.y, coords.y),
      w: Math.abs(coords.x - startPos.x),
      h: Math.abs(coords.y - startPos.y)
    }});
  };

  const handleMouseUp = () => setIsDrawing(false);

  const handleTouchStart = (e: any) => {
    if (e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].pageX - e.touches[1].pageX,
        e.touches[0].pageY - e.touches[1].pageY
      );
      setPinchDist(dist);
    } else if (e.touches.length === 1) {
      handleMouseDown(e);
    }
  };

  const handleTouchMove = (e: any) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const dist = Math.hypot(
        e.touches[0].pageX - e.touches[1].pageX,
        e.touches[0].pageY - e.touches[1].pageY
      );
      if (pinchDist > 0) {
        const delta = dist - pinchDist;
        const newScale = Math.min(Math.max(1, scale + delta * 0.01), 5);
        updateState({ scale: newScale });
        setPinchDist(dist);
      }
    } else if (e.touches.length === 1) {
      handleMouseMove(e);
    }
  };

  const handleTouchEnd = (e: any) => { setPinchDist(0); handleMouseUp(); };
  const handleWheel = (e: any) => { if (e.ctrlKey) e.preventDefault(); };

  const performOcr = async (blobUrl: string) => {
    setIsOcrProcessing(true);
    try {
      const Tesseract: any = await loadTesseractJs();
      if (Tesseract) {
        const worker = await Tesseract.createWorker('chi_tra');
        const { data: { text } } = await worker.recognize(blobUrl);
        await worker.terminate();
        const cleanText = text.replace(/\s+/g, '').replace(/[^\u4e00-\u9fa5a-zA-Z]/g, '');
        if (cleanText) updateState({ manualName: cleanText });
      } else {
        setTimeout(() => { updateState({ manualName: "王小明" }); }, 500);
      }
    } catch (e) {
      console.error("OCR Error", e);
    } finally { setIsOcrProcessing(false); }
  };

  const confirmCrop = () => {
    if (!sourceImage || !selection || !imageRef.current) return;
    const canvas = document.createElement('canvas');
    const img = new Image();
    img.src = sourceImage;
    img.onload = () => {
      const realX = (selection.x / 100) * img.width;
      const realY = (selection.y / 100) * img.height;
      const realW = (selection.w / 100) * img.width;
      const realH = (selection.h / 100) * img.height;
      if (realW < 5 || realH < 5) return;
      canvas.width = realW;
      canvas.height = realH;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, realX, realY, realW, realH, 0, 0, realW, realH);
      const croppedDataUrl = canvas.toDataURL('image/jpeg', 0.9);

      if (mode === 'face') {
        updateState({ pendingCropImage: croppedDataUrl, mode: 'name', selection: null, step: 4 });
      } else {
        updateState({ pendingNameImage: croppedDataUrl, mode: 'face', selection: null });
        performOcr(croppedDataUrl);
      }
    };
  };

  const retryNameCrop = () => {
    updateState({ 
      pendingNameImage: null, 
      manualName: '', 
      mode: 'name', 
      selection: null 
    });
  };

  const assignToStudent = (studentId: string) => {
    if (!pendingCropImage) return;
    setStudents(prev => prev.map(s => s.id === studentId ? { ...s, photo: pendingCropImage } : s));
    resetAfterAssign();
    // Auto collapse on mobile after matching
    setIsListExpanded(false);
  };

  const assignManual = () => {
    if (!manualName.trim() || !pendingCropImage) return;
    
    // Parse Class and Number from manualClassNum (5 digits e.g., 10101)
    let cls = '';
    let num = '';
    if (manualClassNum && manualClassNum.length === 5) {
        cls = manualClassNum.substring(0, 3);
        num = manualClassNum.substring(3, 5);
    }

    const newStudent: Student = {
      id: Date.now().toString(),
      year: '', 
      class: cls, 
      number: num,
      name: manualName.trim(),
      gender: 'M', // Added: Default to Male (Consistent with loose filtering logic)
      photo: pendingCropImage,
      box: 0, correct: 0, attempts: 0, isVip: false, lastReview: 0
    };
    setStudents(prev => [...prev, newStudent]);
    resetAfterAssign();
  };

  const resetAll = () => {
    if (window.confirm("確定要重新開始嗎？將回到步驟 1。")) {
       updateState({ 
           selection: null, 
           pendingCropImage: null, 
           pendingNameImage: null, 
           mode: 'face', 
           manualName: '', 
           manualClassNum: '', 
           tool: 'pan',
           sourceImage: null,
           step: 1,
           skipList: false
       });
    }
  };

  const resetAfterAssign = () => {
    updateState({ selection: null, pendingCropImage: null, pendingNameImage: null, mode: 'face', manualName: '', manualClassNum: '', tool: 'pan', step: 3 });
  };
  
  const deleteUnassignedStudent = (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      setStudents(prev => prev.filter(s => s.id !== id));
  };
  
  const clearAllUnassigned = (e: React.MouseEvent) => {
      e.stopPropagation(); // Prevent drawer toggle
      if (window.confirm("確定要清空所有待配對名單嗎？此動作無法復原。")) {
          setStudents(prev => prev.filter(s => s.photo !== null));
      }
  };

  const unassignedStudents = students.filter(s => !s.photo);
  const step4Text = skipList ? '步驟 4：請圈選或輸入姓名' : (unassignedStudents.length > 0 ? '步驟 4：圈選姓名 或 點選待配對名單' : '步驟 4：請編輯或圈選姓名進行辨識');

  // Helper logic for bottom guide position
  const getBottomGuideClass = () => {
      if (skipList) return 'bottom-4';
      return 'bottom-[80px] lg:bottom-4';
  };

  // STEP 1 VIEW: List Upload or Skip
  if (step === 1) {
      return (
          <div className="h-full flex flex-col items-center justify-start md:justify-center p-4 md:p-6 bg-slate-50 overflow-y-auto">
              <div className="w-full max-w-2xl mt-4 md:mt-0">
                  <h2 className="text-xl md:text-2xl font-bold text-slate-800 mb-6 flex items-center gap-3">
                      <span className="bg-indigo-600 text-white w-8 h-8 rounded-full flex items-center justify-center text-lg flex-shrink-0">1</span>
                      上傳學生名單
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                      {/* Option A: Upload CSV */}
                      <div className="bg-white p-5 md:p-6 rounded-2xl border-2 border-indigo-100 hover:border-indigo-500 hover:shadow-xl transition-all flex flex-col items-center text-center group">
                          <div className="bg-indigo-50 p-4 rounded-full mb-4 group-hover:bg-indigo-100 transition-colors">
                              <FileSpreadsheet className="w-8 h-8 md:w-10 md:h-10 text-indigo-600" />
                          </div>
                          <h3 className="text-lg md:text-xl font-bold text-slate-900 mb-2">匯入 CSV 名單</h3>
                          <p className="text-slate-500 mb-6 text-sm">推薦！預先匯入名單，後續配對更快速。</p>
                          
                          <div className="flex gap-2 w-full">
                              <button onClick={downloadTemplate} className="flex-1 py-2 px-3 bg-slate-100 text-slate-600 rounded-lg text-sm font-bold hover:bg-slate-200">
                                  <Download className="w-4 h-4 inline mr-1"/> 下載範本
                              </button>
                              <label className="flex-1 py-2 px-3 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 cursor-pointer flex items-center justify-center gap-1 shadow-md">
                                  <Upload className="w-4 h-4"/> 匯入檔案
                                  <input type="file" accept=".csv" onChange={handleCSVImport} className="hidden" />
                              </label>
                          </div>
                      </div>

                      {/* Option B: Manual */}
                      <div className="bg-white p-5 md:p-6 rounded-2xl border-2 border-slate-200 hover:border-slate-400 hover:shadow-xl transition-all flex flex-col items-center text-center group">
                          <div className="bg-slate-50 p-4 rounded-full mb-4 group-hover:bg-slate-100 transition-colors">
                              <Edit className="w-8 h-8 md:w-10 md:h-10 text-slate-500" />
                          </div>
                          <h3 className="text-lg md:text-xl font-bold text-slate-900 mb-2">手動編輯 (不上傳)</h3>
                          <p className="text-slate-500 mb-6 text-sm">直接進入照片上傳，每一位學生需手動輸入姓名。</p>
                          <button onClick={handleSkipList} className="w-full py-2.5 bg-white border-2 border-slate-300 text-slate-600 rounded-lg font-bold hover:bg-slate-50 flex items-center justify-center gap-2 text-sm">
                              跳過此步驟 <ArrowRight className="w-4 h-4"/>
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      );
  }

  // MAIN VIEW (Step 2, 3, 4)
  return (
    <div className="flex flex-col lg:flex-row gap-4 h-full relative overflow-hidden">
      {/* Left: Image Processing */}
      <div className={`flex-1 bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col overflow-hidden min-h-[500px] lg:min-h-0 relative ${skipList ? 'w-full' : 'pb-[60px] lg:pb-0'}`}>
        
        {/* Floating Smart Guide Bar */}
        {pendingCropImage ? (
          // STEP 4: Match / Name
          <div className={`absolute left-4 right-4 z-40 bg-indigo-50/95 backdrop-blur-md border border-indigo-200 rounded-xl shadow-lg p-3 text-base flex flex-col md:flex-row items-center justify-between gap-3 transition-all duration-300 ease-in-out ${guidePos === 'top' ? 'top-4' : getBottomGuideClass()}`}>
            <div className="flex items-center gap-4 w-full md:w-auto">
              <div className="relative flex-shrink-0">
                <img src={pendingCropImage} className="w-12 h-12 rounded-full border-2 border-indigo-500 bg-white" alt="crop" />
                <div className="absolute -bottom-1 -right-1 bg-green-500 text-white rounded-full p-0.5 border border-white"><Check className="w-3 h-3"/></div>
              </div>
              <div className="flex-1 min-w-0">
                <span className="font-bold text-indigo-900 block text-lg flex items-center gap-2 break-words leading-tight">
                  {pendingNameImage ? (
                    <><CheckCircle className="w-5 h-5 flex-shrink-0"/> <span className="truncate">確認配對資料</span></>
                  ) : (
                    <><ScanText className="w-5 h-5 flex-shrink-0"/> <span className="break-words">{step4Text}</span></>
                  )}
                </span>
                {/* Progress Bar for OCR */}
                {isOcrProcessing && (
                    <div className="w-full h-1.5 bg-slate-100 rounded-full mt-1 overflow-hidden relative">
                         <div className="absolute top-0 left-0 h-full bg-indigo-500 rounded-full animate-[progress_1.5s_ease-in-out_infinite] w-1/3"></div>
                    </div>
                )}
              </div>
              {pendingNameImage && !isOcrProcessing && (
                  <div className="relative group cursor-pointer flex-shrink-0 hidden sm:block" onClick={retryNameCrop} title="點擊重新圈選姓名">
                     <img src={pendingNameImage} className="h-10 border border-indigo-200 rounded ml-2" alt="name" />
                     <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors flex items-center justify-center rounded text-white">
                         <RotateCcw className="w-4 h-4 opacity-0 group-hover:opacity-100" />
                     </div>
                  </div>
              )}
            </div>
            
            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2 w-full md:w-auto">
              {!pendingNameImage && !isOcrProcessing && (
                <button onClick={() => updateState({ mode: 'name', tool: 'draw' })} className={`md:flex-shrink-0 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-bold border transition-colors ${mode === 'name' ? 'bg-green-100 text-green-700 border-green-300' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}`}>
                  <ScanText className="w-4 h-4" /> 圈選姓名
                </button>
              )}
              
              <div className="flex-1 md:flex-initial flex items-center border border-indigo-200 rounded-lg overflow-hidden bg-white w-full md:w-auto shadow-sm h-11 md:h-auto">
                <input className="px-2 py-2 text-base w-20 outline-none bg-transparent border-r border-indigo-100 text-center flex-shrink-0 font-mono tracking-wider" placeholder="10101" value={manualClassNum || ''} onChange={(e) => updateState({ manualClassNum: e.target.value })} maxLength={5} />
                <input className="px-2 py-2 text-base flex-1 md:w-32 outline-none bg-transparent min-w-0 font-bold text-slate-800" placeholder="輸入姓名" value={manualName} onChange={(e) => updateState({ manualName: e.target.value })} />
                
                {pendingNameImage && (
                    <button onClick={retryNameCrop} className="px-3 py-2 hover:bg-slate-50 border-l border-r border-indigo-100 text-slate-400 hover:text-indigo-600 flex-shrink-0" title="重新圈選姓名">
                        <ScanText className="w-5 h-5" />
                    </button>
                )}
                
                <button onClick={assignManual} disabled={!manualName.trim()} className="px-3 py-2 hover:bg-indigo-50 border-l border-indigo-100 text-green-600 disabled:opacity-30 flex-shrink-0 h-full"><Check className="w-6 h-6" /></button>
              </div>

              <div className="flex items-center justify-end gap-2">
                  <button onClick={() => updateState({ pendingCropImage: null, step: 3 })} className="flex-1 md:flex-initial flex items-center justify-center gap-1 text-red-500 hover:text-red-600 bg-white border border-red-100 hover:bg-red-50 p-2.5 md:p-2 rounded-lg transition-colors shadow-sm" title="取消此頭像">
                      <Trash2 className="w-5 h-5" /> <span className="md:hidden text-sm font-bold">刪除</span>
                  </button>
                  
                  <button 
                      onClick={() => setGuidePos(prev => prev === 'top' ? 'bottom' : 'top')} 
                      className="flex-1 md:flex-initial flex items-center justify-center gap-1 text-slate-500 hover:text-indigo-600 bg-white border border-slate-200 hover:bg-indigo-50 p-2.5 md:p-2 rounded-lg transition-colors shadow-sm"
                  >
                      {guidePos === 'top' ? <ArrowDown className="w-5 h-5" /> : <ArrowUp className="w-5 h-5" />}
                      <span className="md:hidden text-sm font-bold">移動</span>
                  </button>
              </div>
            </div>
          </div>
        ) : (
          // STEP 2 & 3: Upload / Crop Face
          <div className={`absolute left-4 right-4 z-40 bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl shadow-lg p-3 text-sm md:text-base text-slate-700 flex items-center justify-between transition-all duration-300 ease-in-out ${guidePos === 'top' ? 'top-4' : getBottomGuideClass()}`}>
            <div className="flex items-center gap-3 font-bold text-indigo-800">
              {!sourceImage && <span className="flex items-center gap-2"><Upload className="w-5 h-5"/> 步驟 2：上傳照片</span>}
              {sourceImage && <span className="flex items-center gap-2"><Crop className="w-5 h-5"/> 步驟 3：請拖曳圈選學生頭像</span>}
            </div>
            
            <div className="flex gap-2 items-center">
                {sourceImage && (
                    <label className="bg-white border border-slate-300 text-indigo-600 px-3 py-2 rounded-lg hover:bg-indigo-50 font-bold shadow-sm flex items-center gap-1 cursor-pointer transition-colors text-sm">
                        <FileSpreadsheet className="w-4 h-4" /> 
                        <span className="hidden sm:inline">上傳名單</span>
                        <input type="file" accept=".csv" className="hidden" onChange={handleCSVImport} />
                    </label>
                )}
                <label className={`bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg cursor-pointer hover:bg-slate-100 flex items-center gap-2 shadow-sm font-bold flex-shrink-0 text-sm ${isLoadingPdf ? 'opacity-50 pointer-events-none' : ''}`}>
                  {isLoadingPdf ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                  <span className="hidden sm:inline">{sourceImage ? '更換照片' : '上傳'}</span>
                  <input type="file" accept="image/*,application/pdf" className="hidden" onChange={handleFileUpload} />
                </label>
                
                <div className="w-px h-6 bg-slate-200 mx-1"></div>
                
                <button 
                  onClick={() => setGuidePos(prev => prev === 'top' ? 'bottom' : 'top')} 
                  className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors border border-transparent hover:border-slate-200"
                  title={guidePos === 'top' ? "移至下方" : "移至上方"}
                >
                  {guidePos === 'top' ? <ArrowDown className="w-5 h-5" /> : <ArrowUp className="w-5 h-5" />}
                </button>
            </div>
          </div>
        )}

        <div ref={containerRef} className="flex-1 bg-slate-800 relative overflow-auto scroll-container flex cursor-crosshair touch-none"
             onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd}
             onMouseDown={handleMouseDown} onMouseMove={handleMouseMove} onMouseUp={handleMouseUp} onWheel={handleWheel}
             style={{ alignItems: 'center', justifyContent: 'center', touchAction: 'none' }}>
          {sourceImage ? (
            <div className="relative no-select" style={{ width: `${scale * 100}%`, height: 'auto', minHeight: '100%', margin: 'auto', display: 'flex', justifyContent: 'center', alignItems: 'flex-start', transformOrigin: 'top left' }}>
              <div style={{ position: 'relative', width: '100%' }}>
                <img ref={imageRef} src={sourceImage} className={`max-w-none block transition-opacity duration-300 ${pendingCropImage && mode !== 'name' ? 'opacity-30' : ''}`} style={{ width: '100%', height: 'auto', userSelect: 'none', WebkitUserSelect: 'none' }} alt="Source" draggable={false} />
                {selection && (
                  <div className={`absolute border-2 pointer-events-none ${mode === 'name' ? 'border-green-400 bg-green-400/20' : 'border-yellow-400 bg-yellow-400/20'}`} style={{ left: `${selection.x}%`, top: `${selection.y}%`, width: `${selection.w}%`, height: `${selection.h}%`, borderWidth: `${2/scale}px` }} />
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center w-full h-full text-slate-400 p-10 m-auto">
              {isLoadingPdf ? (
                <div className="flex flex-col items-center animate-pulse text-indigo-400">
                  <FileText className="w-16 h-16 mb-4" /><p className="text-xl font-bold">PDF 轉換中...</p>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <ImageIcon className="w-16 h-16 mb-4 opacity-50" />
                  <p className="text-xl font-bold mb-2">請先上傳檔案</p>
                  <p className="text-sm">支援圖片 (JPG/PNG) 或 PDF</p>
                  <div className="mt-4 p-3 bg-indigo-50 text-indigo-700 rounded-lg text-sm flex items-center gap-2">
                    <Lightbulb className="w-4 h-4" /> {skipList ? '您選擇了手動編輯，請直接上傳照片' : '名單已就緒，請上傳照片開始配對'}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {!skipList && (
          <div 
             className={`
                flex flex-col bg-white border-slate-200 overflow-hidden shadow-[0_-5px_20px_-5px_rgba(0,0,0,0.1)] lg:shadow-sm
                transition-transform duration-300 ease-out z-50
                fixed bottom-0 left-0 right-0 h-[60vh] rounded-t-2xl
                lg:static lg:h-auto lg:w-60 lg:rounded-xl lg:translate-y-0 lg:border
                ${isListExpanded ? 'translate-y-0' : 'translate-y-[calc(100%-54px)]'}
             `}
          >
            <div 
                className="p-3 border-b border-slate-100 bg-white flex-shrink-0 sticky top-0 z-10 cursor-pointer lg:cursor-default hover:bg-slate-50 lg:hover:bg-white transition-colors"
                onClick={() => setIsListExpanded(!isListExpanded)}
            >
              <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-3 lg:hidden" />

              <div className="flex justify-between items-center mb-1">
                <h3 className="font-bold flex items-center gap-2 text-slate-800 text-base">
                    <Users className="w-5 h-5" /> 待配對名單
                    <span className="lg:hidden text-slate-400">
                        {isListExpanded ? <ChevronDown className="w-4 h-4"/> : <ChevronUp className="w-4 h-4"/>}
                    </span>
                </h3>
                <div className="flex gap-1">
                     <button onClick={clearAllUnassigned} disabled={unassignedStudents.length === 0} title="清空所有待配對名單" className="p-2 bg-white border border-slate-300 rounded-lg hover:bg-red-50 text-red-500 shadow-sm transition-all flex items-center justify-center gap-1 font-bold text-[13px] disabled:opacity-50"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <div className="text-[13px] text-slate-700 font-bold mt-1">剩餘 {unassignedStudents.length} 人未配對</div>
            </div>

            <div className={`flex-1 overflow-y-auto p-3 space-y-2 scroll-container ${pendingCropImage ? 'bg-indigo-50/50' : ''}`}>
              {unassignedStudents.length > 0 ? (
                <div>
                  {unassignedStudents.map(s => (
                    <div key={s.id} onClick={() => assignToStudent(s.id)} className={`p-3 rounded-xl border-2 flex justify-between items-center cursor-pointer transition-all ${pendingCropImage ? 'bg-white border-indigo-400 shadow-md hover:bg-indigo-600 hover:border-indigo-600 hover:text-white group transform hover:scale-[1.02]' : 'bg-white border-slate-100 opacity-60 hover:opacity-100'}`}>
                      <div className="flex items-center gap-2 w-full overflow-hidden">
                        <span className="text-sm text-slate-700 whitespace-nowrap font-bold">{s.class}班 {s.number.toString().padStart(2, '0')}號</span>
                        <span className="font-bold text-base text-slate-900 flex-1 truncate">{s.name}</span>
                      </div>
                      {pendingCropImage ? (
                          <ChevronRight className="w-5 h-5 text-indigo-300 group-hover:text-white flex-shrink-0" />
                      ) : (
                          <button onClick={(e) => deleteUnassignedStudent(e, s.id)} className="p-1 hover:bg-red-100 hover:text-red-500 rounded text-slate-300 transition-colors">
                              <Trash2 className="w-4 h-4" />
                          </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-slate-600 text-center p-6 space-y-4">
                   <div className="bg-green-50 p-4 rounded-full"><CheckCircle className="w-8 h-8 text-green-500" /></div>
                   <div><p className="font-bold text-slate-700 text-base">名單已全部配對</p><p className="text-sm mt-1 text-slate-500">做得好！</p></div>
                </div>
              )}
            </div>
          </div>
      )}

      {selection && !isDrawing && selection.w > 2 && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center pointer-events-none">
          <div className="bg-white p-5 rounded-3xl shadow-2xl animate-in zoom-in-95 duration-200 pointer-events-auto flex flex-col gap-4 border-2 border-slate-100 min-w-[260px]">
            <h4 className="text-center font-bold text-slate-800 text-sm border-b border-slate-100 pb-2">{mode === 'name' ? '確認選取姓名區域？' : '確認選取為頭像？'}</h4>
            <button onClick={confirmCrop} className={`flex items-center justify-center gap-2 text-white px-6 py-3 rounded-2xl text-base font-bold shadow-md hover:scale-[1.02] transition-transform ${mode === 'name' ? 'bg-green-600 hover:bg-green-700' : 'bg-indigo-600 hover:bg-indigo-700'}`}><Check className="w-5 h-5" /> 確認</button>
            <button onClick={() => updateState({ selection: null })} className="flex items-center justify-center gap-2 bg-slate-100 text-slate-600 border-2 border-slate-200 px-6 py-2.5 rounded-2xl hover:bg-slate-200 text-sm font-bold shadow-sm hover:scale-[1.02] transition-transform"><Trash2 className="w-4 h-4" /> 取消</button>
          </div>
        </div>
      )}
      
      <style>{`
        @keyframes progress {
          0% { left: -30%; }
          50% { left: 100%; }
          100% { left: 100%; }
        }
      `}</style>
    </div>
  );
};
