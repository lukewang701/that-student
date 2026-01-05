import { Student } from './types';

export const DEMO_STUDENTS: Student[] = [
  { id: '1', year: '36', name: '陳小明', class: '101', number: '01', gender: 'M', photo: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix', box: 1, lastReview: 0, isVip: false },
  { id: '2', year: '36', name: '林怡君', class: '101', number: '02', gender: 'F', photo: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka', box: 1, lastReview: 0, isVip: true },
  { id: '3', year: '36', name: '張偉德', class: '101', number: '03', gender: 'M', photo: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Zack', box: 2, lastReview: 0, isVip: false },
  { id: '4', year: '36', name: '王雅婷', class: '101', number: '04', gender: 'F', photo: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Bella', box: 0, lastReview: 0, isVip: false },
  { id: '5', year: '36', name: '李志豪', class: '102', number: '05', gender: 'M', photo: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Brian', box: 0, lastReview: 0, isVip: false },
  { id: '6', year: '36', name: '張雅雯', class: '102', number: '06', gender: 'F', photo: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Maria', box: 0, lastReview: 0, isVip: false },
];

export const loadPdfJs = () => {
  return new Promise((resolve, reject) => {
    if (window.pdfjsLib) {
      resolve(window.pdfjsLib);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      resolve(window.pdfjsLib);
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
};

export const loadTesseractJs = () => {
  return new Promise((resolve, reject) => {
    if (window.Tesseract) {
      resolve(window.Tesseract);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    script.onload = () => {
      resolve(window.Tesseract);
    };
    script.onerror = () => {
      console.warn("OCR Library failed to load");
      resolve(null);
    };
    document.head.appendChild(script);
  });
};

export const compressImage = (base64Str: string, maxWidth = 300, quality = 0.7): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;
      
      if (width > maxWidth) {
        height = (maxWidth / width) * height;
        width = maxWidth;
      }
      
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(base64Str); // Fallback
  });
};