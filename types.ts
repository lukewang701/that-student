export interface Student {
  id: string;
  year: string;
  name: string;
  class: string;
  number: string;
  gender?: 'M' | 'F'; // Added gender field
  photo: string | null;
  box: number;
  lastReview: number;
  isVip: boolean;
  attempts?: number;
  correct?: number;
}

export interface BatchAddState {
  sourceImage: string | null;
  scale: number;
  selection: { x: number; y: number; w: number; h: number } | null;
  pendingCropImage: string | null;
  pendingNameImage: string | null;
  mode: 'face' | 'name';
  manualName: string;
  manualClassNum: string; // Added for 5-digit input
  tool?: 'pan' | 'draw';
  step: 1 | 2 | 3 | 4; // New: Workflow tracking
  skipList: boolean;   // New: Track if user skipped list upload
}

export type ReviewFilter = 'all' | 'to_learn' | 'memorized' | 'vip' | null;

declare global {
  interface Window {
    pdfjsLib: any;
    Tesseract: any;
  }
}