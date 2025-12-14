import React, { Suspense } from 'react';
import { Scene } from './src/components/Scene';
import { UI } from './src/components/UI';
import { HandTracker } from './src/components/HandTracker';

const App: React.FC = () => {
  return (
    <div className="relative w-full h-screen bg-black overflow-hidden">
      <Suspense fallback={<div className="text-white absolute top-1/2 left-1/2 -translate-x-1/2">Loading 3D Assets...</div>}>
        <Scene />
      </Suspense>
      <UI />
      <HandTracker />
    </div>
  );
};

export default App;
