import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars, Sparkles, Environment, PerspectiveCamera } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { ChristmasTree } from './ChristmasTree';
import { useStore } from '../../store';
import { AppPhase } from '../../types';
import * as THREE from 'three';

// Add missing JSX IntrinsicElements for React Three Fiber
declare global {
  namespace JSX {
    interface IntrinsicElements {
      color: any;
      ambientLight: any;
      pointLight: any;
      spotLight: any;
    }
  }
  namespace React {
    namespace JSX {
      interface IntrinsicElements {
        color: any;
        ambientLight: any;
        pointLight: any;
        spotLight: any;
      }
    }
  }
}

const CameraController = () => {
    const { phase, activePhotoIndex } = useStore();
    const vec = new THREE.Vector3();

    useFrame((state) => {
        if (phase === AppPhase.TREE) {
            state.camera.position.lerp(vec.set(0, 0, 25), 0.05);
            state.camera.lookAt(0, 0, 0);
        } else if (phase === AppPhase.NEBULA) {
            const count = 24; 
            const angle = (activePhotoIndex / count) * Math.PI * 2;
            const radius = 18;
            
            const targetX = Math.cos(angle) * (radius - 8);
            const targetZ = Math.sin(angle) * (radius - 8);
            
            state.camera.position.lerp(vec.set(targetX, 2, targetZ), 0.04);
            
            const photoX = Math.cos(angle) * radius;
            const photoZ = Math.sin(angle) * radius;
            state.camera.lookAt(photoX, 2, photoZ);
        } else if (phase === AppPhase.BLOOMING) {
             state.camera.position.lerp(vec.set(0, 10, 40), 0.02);
             state.camera.lookAt(0,0,0);
        }
    });
    return null;
}

const FlickeringLight: React.FC<{position: [number, number, number], color: string, intensity: number, speed: number, distance?: number}> = ({ position, color, intensity, speed, distance = 20 }) => {
    const light = useRef<THREE.PointLight>(null);
    // Create random offset so lights don't flicker in perfect sync
    const offset = useRef(Math.random() * 100);

    useFrame(({ clock }) => {
        if (light.current) {
            const t = clock.elapsedTime * speed + offset.current;
            // Combine sine waves for a more natural flicker
            const noise = Math.sin(t) * 0.5 + Math.sin(t * 2.5) * 0.25;
            light.current.intensity = intensity + noise * (intensity * 0.3);
        }
    });
    return <pointLight ref={light} position={position} color={color} distance={distance} decay={2} />;
}

// Generates a spiral of lights around the tree volume
const TreeLights: React.FC = () => {
    const lights = useMemo(() => {
        const items = [];
        const count = 8;
        const height = 16;
        const startY = -8;
        
        for(let i = 0; i < count; i++) {
            const progress = i / count;
            const y = startY + progress * height;
            // Radius tapers as we go up
            const r = 7 * (1 - progress * 0.8); 
            const angle = i * (Math.PI * 0.8); // Spiral
            
            const x = Math.cos(angle) * r;
            const z = Math.sin(angle) * r;
            
            // Christmas Palette
            const color = ['#ff0000', '#00ff00', '#ffd700', '#0044ff'][i % 4];
            
            items.push({ pos: [x, y, z] as [number, number, number], color });
        }
        return items;
    }, []);

    return (
        <group>
            {lights.map((l, i) => (
                <FlickeringLight 
                    key={i} 
                    position={l.pos} 
                    color={l.color} 
                    intensity={1.0} 
                    speed={2 + Math.random() * 2} 
                    distance={15} 
                />
            ))}
        </group>
    );
};

export const Scene: React.FC = () => {
  return (
    <Canvas 
        dpr={[1, 2]} 
        gl={{ antialias: false, toneMapping: THREE.ReinhardToneMapping, toneMappingExposure: 1.5 }}
    >
      <PerspectiveCamera makeDefault position={[0, 0, 25]} fov={50} />
      <CameraController />
      
      {/* Environment */}
      <color attach="background" args={['#050505']} />
      <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
      <Sparkles count={500} scale={30} size={4} speed={0.4} opacity={0.5} color="#fff" />
      <Environment preset="city" />

      {/* Lighting */}
      <ambientLight intensity={0.2} />
      
      {/* Main Warm Light */}
      <pointLight position={[10, 10, 10]} intensity={1.5} color="#ffaa00" />
      
      {/* Cool Fill Light */}
      <pointLight position={[-10, -5, -10]} intensity={1} color="#4455ff" />
      
      {/* Dynamic Environmental Lights */}
      {/* Red Glow */}
      <FlickeringLight position={[8, -5, 8]} color="#ff0000" intensity={1} speed={3} />
      {/* Green Glow */}
      <FlickeringLight position={[-8, 0, 5]} color="#00ff00" intensity={1} speed={2.5} />
      
      {/* Lights spiraling on the tree */}
      <TreeLights />

      <spotLight position={[0, 20, 0]} angle={0.3} penumbra={1} intensity={2} castShadow />

      {/* Content */}
      <ChristmasTree />

      {/* Post Processing */}
      <EffectComposer disableNormalPass>
        <Bloom luminanceThreshold={1} mipmapBlur intensity={1.5} radius={0.4} />
        <Vignette eskil={false} offset={0.1} darkness={1.1} />
      </EffectComposer>
      
      <OrbitControls 
        enablePan={false} 
        enableZoom={false} 
        maxPolarAngle={Math.PI / 1.5} 
        minPolarAngle={Math.PI / 3}
      />
    </Canvas>
  );
};