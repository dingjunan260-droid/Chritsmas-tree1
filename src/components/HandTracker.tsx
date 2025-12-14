import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { useStore } from '../../store';
import { GestureType, AppPhase } from '../../types';

export const HandTracker: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { cameraEnabled, setGesture, setPhase, phase, nextPhoto, prevPhoto, toggleCamera } = useStore();
  const [landmarker, setLandmarker] = useState<HandLandmarker | null>(null);
  const requestRef = useRef<number>(0);

  // Initialize MediaPipe
  useEffect(() => {
    const initLandmarker = async () => {
      const vision = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
      );
      const handLandmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
          delegate: "GPU"
        },
        runningMode: "VIDEO",
        numHands: 1
      });
      setLandmarker(handLandmarker);
    };
    initLandmarker();
  }, []);

  // Detect Gestures
  const predict = () => {
    if (landmarker && videoRef.current && canvasRef.current && cameraEnabled) {
      if (videoRef.current.videoWidth > 0) {
        const startTimeMs = performance.now();
        const results = landmarker.detectForVideo(videoRef.current, startTimeMs);
        
        const canvasCtx = canvasRef.current.getContext("2d");
        if (canvasCtx) {
          canvasCtx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
          // Optional: Draw landmarks here if needed for debugging
        }

        if (results.landmarks && results.landmarks.length > 0) {
          const landmarks = results.landmarks[0];
          
          // Simple Gesture Logic based on finger tips vs bases
          // Thumb: 4, Index: 8, Middle: 12, Ring: 16, Pinky: 20
          // Bases: 2, 5, 9, 13, 17
          
          const isFingerUp = (tipIdx: number, baseIdx: number) => landmarks[tipIdx].y < landmarks[baseIdx].y;
          
          // Y is inverted in screen coords (0 is top)
          const indexUp = isFingerUp(8, 5);
          const middleUp = isFingerUp(12, 9);
          const ringUp = isFingerUp(16, 13);
          const pinkyUp = isFingerUp(20, 17);
          const thumbUp = landmarks[4].x < landmarks[3].x; // Simple check for right hand, logic needs refinement for left/right

          let detectedGesture = GestureType.NONE;

          if (indexUp && middleUp && ringUp && pinkyUp) {
            detectedGesture = GestureType.OPEN_PALM;
          } else if (!indexUp && !middleUp && !ringUp && !pinkyUp) {
            detectedGesture = GestureType.CLOSED_FIST;
          }

          setGesture(detectedGesture);

          // Trigger App Logic
          if (detectedGesture === GestureType.OPEN_PALM) {
             if (phase === AppPhase.TREE) {
                 setPhase(AppPhase.BLOOMING);
             } else if (phase === AppPhase.NEBULA) {
                 // Swipe logic based on x position movement could be added here
                 // For now, simple presence triggers layout update or we rely on 'prev/next' via specific movement
                 // To prevent rapid firing, we might need a debounce in the store or here
                 // Simplified: Hand on right side -> Next, Left -> Prev
                 if (landmarks[9].x > 0.7) prevPhoto();
                 if (landmarks[9].x < 0.3) nextPhoto();
             }
          }
          if (detectedGesture === GestureType.CLOSED_FIST) {
              if (phase === AppPhase.NEBULA) {
                  setPhase(AppPhase.COLLAPSING);
              }
          }
        } else {
            setGesture(GestureType.NONE);
        }
      }
    }
    requestRef.current = requestAnimationFrame(predict);
  };

  useEffect(() => {
    if (cameraEnabled && landmarker) {
      const startCamera = async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.addEventListener('loadeddata', predict);
          }
        } catch (e) {
          console.error("Camera access denied", e);
        }
      };
      startCamera();
    } else {
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
        tracks.forEach(t => t.stop());
      }
      cancelAnimationFrame(requestRef.current!);
    }
    return () => cancelAnimationFrame(requestRef.current!);
  }, [cameraEnabled, landmarker, phase]);

  return (
    <div className={`fixed top-4 right-4 z-50 transition-opacity duration-300 ${cameraEnabled ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
      <div className="relative rounded-xl overflow-hidden shadow-2xl border border-white/20 backdrop-blur-md bg-white/10 w-48 h-36">
        
        {/* Close Button */}
        <button 
          onClick={toggleCamera}
          className="absolute top-2 right-2 z-20 w-6 h-6 flex items-center justify-center rounded-full bg-black/40 hover:bg-red-500/80 text-white transition-colors backdrop-blur-sm border border-white/20"
          title="Close Camera"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <video 
            ref={videoRef} 
            className="absolute top-0 left-0 w-full h-full object-cover transform scale-x-[-1]" // Mirror
            autoPlay 
            playsInline 
        />
        <canvas ref={canvasRef} className="absolute top-0 left-0 w-full h-full transform scale-x-[-1]" />
        <div className="absolute bottom-1 left-0 w-full text-center text-[10px] text-white/80 font-mono bg-black/40">
           Tracking Active
        </div>
      </div>
    </div>
  );
};