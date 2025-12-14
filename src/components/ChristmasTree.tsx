import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { InstancedMesh, Object3D, Vector3, Color, MathUtils } from 'three';
import { useTexture } from '@react-three/drei';
import { useStore } from '../../store';
import { AppPhase } from '../../types';
import { generateConePoints, generateNebulaPoints } from '../utils/geometry';
import { PARTICLE_COUNT, PHOTO_URLS } from '../../constants';

// Add missing JSX IntrinsicElements for React Three Fiber
declare global {
  namespace JSX {
    interface IntrinsicElements {
      mesh: any;
      planeGeometry: any;
      meshBasicMaterial: any;
      group: any;
      meshStandardMaterial: any;
      instancedMesh: any;
      dodecahedronGeometry: any;
      octahedronGeometry: any;
      pointLight: any;
    }
  }
  namespace React {
    namespace JSX {
      interface IntrinsicElements {
        mesh: any;
        planeGeometry: any;
        meshBasicMaterial: any;
        group: any;
        meshStandardMaterial: any;
        instancedMesh: any;
        dodecahedronGeometry: any;
        octahedronGeometry: any;
        pointLight: any;
      }
    }
  }
}

const tempObject = new Object3D();
const tempColor = new Color();

interface TextureErrorBoundaryProps {
  children: React.ReactNode;
  fallback: React.ReactNode;
}

interface TextureErrorBoundaryState {
  hasError: boolean;
}

// Error Boundary specifically for Texture loading
// This catches specific texture load errors to prevent the entire scene from crashing
class TextureErrorBoundary extends React.Component<TextureErrorBoundaryProps, TextureErrorBoundaryState> {
  constructor(props: TextureErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: any) {
    // We log it but suppress propagation to avoid React's overlay in some cases if possible
    console.warn("Texture failed to load via Suspense:", error);
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

// Inner component that actually suspends for texture
const PolaroidContent: React.FC<{ url: string; setLandscape: (l: boolean) => void }> = ({ url, setLandscape }) => {
    // useTexture throws a promise (suspends) or an error (if load fails)
    const texture = useTexture(url);
    
    useEffect(() => {
        if (texture && texture.image) {
            const img = texture.image as HTMLImageElement;
            // Ensure width and height exist before calc
            if (img.width && img.height) {
                const isL = img.width > img.height;
                setLandscape(isL);
            }
        }
    }, [texture, setLandscape]);

    const img = texture.image as HTMLImageElement;
    // Default aspect ratio 1 if image not fully ready
    const width = img?.width || 100;
    const height = img?.height || 100;
    const isLandscape = width > height;
    const aspectRatio = width / height;

    return (
        <mesh position={[0, 0.1, 0]}>
            <planeGeometry args={[1, 1 / (isLandscape ? (1/aspectRatio) : aspectRatio)]} />
            <meshBasicMaterial map={texture} toneMapped={false} />
        </mesh>
    );
};

// Fallback mesh if texture fails (e.g. 403 Forbidden or 404)
const FallbackContent: React.FC = () => (
    <mesh position={[0, 0.1, 0]}>
        <planeGeometry args={[0.9, 1.2]} />
        <meshBasicMaterial color="#222" toneMapped={false} />
        {/* Optional: Add a text texture or simple icon geometry here if desired */}
    </mesh>
);

const Polaroid: React.FC<{ url: string; index: number; phase: AppPhase; count: number }> = ({ url, index, phase, count }) => {
  const meshRef = useRef<any>(null);
  const { activePhotoIndex, setActivePhotoIndex } = useStore();
  const [isLandscape, setIsLandscape] = React.useState(false);

  useFrame(() => {
    if (!meshRef.current) return;
    
    // Target position logic
    const angle = (index / count) * Math.PI * 2;
    const radius = 18; // Nebula radius
    
    if (phase === AppPhase.NEBULA || phase === AppPhase.BLOOMING) {
      // Nebula Layout
      const targetX = Math.cos(angle) * radius;
      const targetZ = Math.sin(angle) * radius;
      const isActive = index === activePhotoIndex;

      // Smooth move
      meshRef.current.position.lerp(new Vector3(targetX, isActive ? 2 : 0, targetZ), 0.05);
      
      // Look at center (camera usually)
      meshRef.current.lookAt(0, 0, 0);
      
      // Rotate frame if landscape to look natural
      if (isLandscape) {
         meshRef.current.rotation.z = Math.PI / 2;
      } else {
         meshRef.current.rotation.z = 0;
      }
      
      // Scaling logic
      const targetScale = isActive ? 3 : 1.5;
      meshRef.current.scale.lerp(new Vector3(targetScale, targetScale, targetScale), 0.1);

    } else {
      // Hide inside tree
      meshRef.current.position.lerp(new Vector3(0, 0, 0), 0.1);
      meshRef.current.scale.lerp(new Vector3(0, 0, 0), 0.1);
    }
  });

  return (
    <group ref={meshRef} onClick={(e) => { e.stopPropagation(); setActivePhotoIndex(index); }}>
      {/* Frame */}
      <mesh position={[0, 0, -0.01]}>
        <planeGeometry args={[1.2, 1.4]} />
        <meshStandardMaterial color="#fff" roughness={0.2} metalness={0.1} />
      </mesh>
      
      {/* Photo Content with Error Handling */}
      {/* Key ensures boundary resets if URL changes, though typically constant here */}
      <TextureErrorBoundary key={url} fallback={<FallbackContent />}>
          <React.Suspense fallback={<FallbackContent />}>
              <PolaroidContent url={url} setLandscape={setIsLandscape} />
          </React.Suspense>
      </TextureErrorBoundary>
    </group>
  );
};

export const ChristmasTree: React.FC = () => {
  const meshRef = useRef<InstancedMesh>(null);
  const { phase, setPhase } = useStore();
  const { mouse } = useThree();
  
  // Geometries
  const treePoints = useMemo(() => generateConePoints(PARTICLE_COUNT, 8, 20), []);
  const nebulaPoints = useMemo(() => generateNebulaPoints(PARTICLE_COUNT, 15, 25), []);
  
  // State for animation targets
  const currentPositions = useRef(new Float32Array(treePoints));
  
  // Colors for particles
  const colors = useMemo(() => {
    const array = new Float32Array(PARTICLE_COUNT * 3);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      // Mostly green, some variations
      const color = new Color().setHSL(0.3 + Math.random() * 0.1, 0.8, 0.3 + Math.random() * 0.4);
      color.toArray(array, i * 3);
    }
    return array;
  }, []);

  useEffect(() => {
    if (meshRef.current) {
        for(let i=0; i<PARTICLE_COUNT; i++) {
             tempColor.fromArray(colors, i * 3);
             meshRef.current.setColorAt(i, tempColor);
        }
        meshRef.current.instanceColor!.needsUpdate = true;
    }
  }, [colors]);

  // Main Animation Loop
  useFrame((state) => {
    if (!meshRef.current) return;

    const time = state.clock.getElapsedTime();
    const isTree = phase === AppPhase.TREE || phase === AppPhase.COLLAPSING;

    // Animation vars
    const lerpSpeed = phase === AppPhase.BLOOMING ? 0.08 : phase === AppPhase.COLLAPSING ? 0.05 : 0.03;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const ix = i * 3;
      const tx = isTree ? treePoints[ix] : nebulaPoints[ix];
      const ty = isTree ? treePoints[ix + 1] : nebulaPoints[ix + 1];
      const tz = isTree ? treePoints[ix + 2] : nebulaPoints[ix + 2];

      currentPositions.current[ix] = MathUtils.lerp(currentPositions.current[ix], tx, lerpSpeed);
      currentPositions.current[ix + 1] = MathUtils.lerp(currentPositions.current[ix + 1], ty, lerpSpeed);
      currentPositions.current[ix + 2] = MathUtils.lerp(currentPositions.current[ix + 2], tz, lerpSpeed);

      let x = currentPositions.current[ix];
      let y = currentPositions.current[ix + 1];
      let z = currentPositions.current[ix + 2];

      // Breathing
      y += Math.sin(time * 2 + i) * 0.05;

      // Simple Repulsion in Tree Mode
      if (phase === AppPhase.TREE) {
         // Project mouse to approximate world space (simplified)
         const mx = mouse.x * 10;
         const my = mouse.y * 10;
         const dx = x - mx;
         const dy = y - my;
         const dist = Math.sqrt(dx*dx + dy*dy);
         if (dist < 4) {
             const force = (4 - dist) * 0.5;
             x += dx * force;
             y += dy * force;
         }
      }

      tempObject.position.set(x, y, z);
      tempObject.rotation.x = time * 0.5 + i;
      tempObject.rotation.z = time * 0.3 + i;
      
      const scale = isTree ? (1 - (y + 10) / 20) * 0.5 + 0.2 : 0.4;
      tempObject.scale.setScalar(scale);
      
      tempObject.updateMatrix();
      meshRef.current.setMatrixAt(i, tempObject.matrix);
    }
    
    meshRef.current.instanceMatrix.needsUpdate = true;
    
    // Auto Transition Triggers
    if (phase === AppPhase.BLOOMING) {
        if (Math.abs(currentPositions.current[0] - nebulaPoints[0]) < 1) {
            setPhase(AppPhase.NEBULA);
        }
    }
    if (phase === AppPhase.COLLAPSING) {
         if (Math.abs(currentPositions.current[0] - treePoints[0]) < 1) {
            setPhase(AppPhase.TREE);
        }
    }
  });

  return (
    <group>
      {/* Particles */}
      <instancedMesh ref={meshRef} args={[undefined, undefined, PARTICLE_COUNT]}>
        <dodecahedronGeometry args={[0.15, 0]} />
        <meshStandardMaterial 
            roughness={0.4} 
            metalness={0.6} 
            emissive="#1a4d1a" 
            emissiveIntensity={0.5} 
            toneMapped={false}
        />
      </instancedMesh>

      {/* Star at Top */}
      <mesh position={[0, 10.5, 0]} visible={phase === AppPhase.TREE || phase === AppPhase.COLLAPSING}>
        <octahedronGeometry args={[0.8, 0]} />
        <meshBasicMaterial color="#FFD700" toneMapped={false} />
        <pointLight intensity={2} color="#FFD700" distance={10} />
      </mesh>

      {/* Photos */}
      <group>
          {PHOTO_URLS.map((url, i) => (
              <Polaroid key={i} url={url} index={i} phase={phase} count={PHOTO_URLS.length} />
          ))}
      </group>
    </group>
  );
};