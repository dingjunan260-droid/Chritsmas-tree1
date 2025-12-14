import { create } from 'zustand';
import { AppPhase, GestureType } from './types';
import { PHOTO_URLS } from './constants';

interface AppState {
  phase: AppPhase;
  gesture: GestureType;
  cameraEnabled: boolean;
  activePhotoIndex: number;
  
  setPhase: (phase: AppPhase) => void;
  setGesture: (gesture: GestureType) => void;
  toggleCamera: () => void;
  setActivePhotoIndex: (index: number) => void;
  nextPhoto: () => void;
  prevPhoto: () => void;
}

export const useStore = create<AppState>((set) => ({
  phase: AppPhase.TREE,
  gesture: GestureType.NONE,
  cameraEnabled: false,
  activePhotoIndex: 0,

  setPhase: (phase) => set({ phase }),
  setGesture: (gesture) => set({ gesture }),
  toggleCamera: () => set((state) => ({ cameraEnabled: !state.cameraEnabled })),
  setActivePhotoIndex: (index) => set({ activePhotoIndex: index }),
  nextPhoto: () => set((state) => ({ activePhotoIndex: (state.activePhotoIndex + 1) % PHOTO_URLS.length })), 
  prevPhoto: () => set((state) => ({ activePhotoIndex: (state.activePhotoIndex - 1 + PHOTO_URLS.length) % PHOTO_URLS.length })),
}));