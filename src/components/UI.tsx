import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '../../store';
import { AppPhase, GestureType } from '../../types';
import { BGM_URL } from '../../constants';

export const UI: React.FC = () => {
  const { phase, gesture, cameraEnabled, toggleCamera } = useStore();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  
  // Handle Play/Pause Toggle
  const toggleMusic = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent triggering the global interaction handler
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        const playPromise = audioRef.current.play();
        if (playPromise !== undefined) {
            playPromise
            .then(() => setIsPlaying(true))
            .catch((error) => {
                // Safe logging to avoid circular structure error
                console.warn("Playback failed:", error?.message || error);
                setIsPlaying(false);
            });
        }
      }
    }
  };

  // Auto-play music on first interaction (browser policy)
  const handleUserInteraction = () => {
    if (audioRef.current && !isPlaying) {
        const playPromise = audioRef.current.play();
        if (playPromise !== undefined) {
            playPromise
            .then(() => {
                setIsPlaying(true);
            })
            .catch(e => {
                // Auto-play was prevented. Expected behavior until interaction.
            });
        }
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none select-none overflow-hidden" onClick={handleUserInteraction}>
        
        {/* Header / Title */}
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center pointer-events-auto transition-opacity duration-1000"
             style={{ opacity: phase === AppPhase.TREE ? 1 : 0 }}>
            <h1 className="font-cursive text-6xl md:text-8xl text-transparent bg-clip-text bg-gradient-to-b from-[#ffd700] to-[#b8860b] drop-shadow-[0_0_10px_rgba(255,215,0,0.5)] animate-pulse">
                Merry Christmas
            </h1>
            <p className="text-white/60 mt-4 text-sm font-light tracking-[0.3em] uppercase">
                Interactive WebGL Experience
            </p>
        </div>

        {/* Status / Instructions */}
        <div className="absolute top-6 left-6 flex flex-col gap-2">
            <div className="flex items-center gap-2 backdrop-blur-md bg-white/5 border border-white/10 px-4 py-2 rounded-full shadow-lg">
                <div className={`w-3 h-3 rounded-full ${cameraEnabled ? 'bg-green-500 shadow-[0_0_10px_#00ff00]' : 'bg-red-500'}`}></div>
                <span className="text-white/80 text-xs font-mono">Gesture: {gesture}</span>
            </div>
            <div className="text-white/50 text-[10px] max-w-[200px] mt-2 backdrop-blur-sm p-2 rounded bg-black/20">
                <p>🖐 Open Palm: Explode / Next Photo</p>
                <p>✊ Closed Fist: Reset</p>
            </div>
        </div>

        {/* Controls */}
        <div className={`absolute top-6 right-6 pointer-events-auto transition-all duration-300 ${cameraEnabled ? 'opacity-0 translate-y-[-20px] pointer-events-none' : 'opacity-100'}`}>
             <button 
                onClick={toggleCamera}
                className="backdrop-blur-md bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs px-4 py-2 rounded-full transition-all active:scale-95 flex items-center gap-2 group"
             >
                 <span className="w-2 h-2 bg-white rounded-full group-hover:bg-green-400 transition-colors"></span>
                 ENABLE CAMERA / GESTURE
             </button>
        </div>

        {/* Music Player */}
        <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex items-center gap-4 px-6 py-3 rounded-2xl backdrop-blur-xl bg-white/5 border border-white/10 shadow-2xl pointer-events-auto">
            {/* Spinning Icon */}
            <div className={`w-10 h-10 flex items-center justify-center ${isPlaying ? 'animate-[spin_4s_linear_infinite]' : ''}`}>
                 <span className="text-2xl">❄️</span>
            </div>
            
            <div className="flex flex-col overflow-hidden w-40 md:w-48">
                <span className="text-white/90 text-sm font-bold truncate">Christmas Magic</span>
                <span className="text-white/50 text-xs">Holiday Music</span>
            </div>

            {/* Play/Pause Button */}
            <button 
              onClick={toggleMusic}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors"
            >
              {isPlaying ? (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                  <path fillRule="evenodd" d="M6.75 5.25a.75.75 0 01.75-.75H9a.75.75 0 01.75.75v13.5a.75.75 0 01-.75.75H7.5a.75.75 0 01-.75-.75V5.25zm7.5 0A.75.75 0 0115 4.5h1.5a.75.75 0 01.75.75v13.5a.75.75 0 01-.75.75H15a.75.75 0 01-.75-.75V5.25z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 ml-0.5">
                  <path fillRule="evenodd" d="M4.5 5.653c0-1.426 1.529-2.33 2.779-1.643l11.54 6.348c1.295.712 1.295 2.573 0 3.285L7.28 19.991c-1.25.687-2.779-.217-2.779-1.643V5.653z" clipRule="evenodd" />
                </svg>
              )}
            </button>

            {/* Audio Element */}
            <audio 
                ref={audioRef} 
                src={BGM_URL}
                loop 
                onError={(e) => {
                    // Avoid logging circular event objects
                    const error = e.currentTarget.error;
                    console.warn("Audio error:", error ? error.message : "Unknown", error ? error.code : 0);
                    setIsPlaying(false);
                }}
            />
        </div>
    </div>
  );
};