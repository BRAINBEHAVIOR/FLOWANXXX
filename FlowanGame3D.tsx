import { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { 
  EffectComposer, 
  Bloom, 
  ChromaticAberration,
  Vignette 
} from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import * as THREE from 'three';

// ============================================
// BINAURAL AUDIO SYNTHESIZER
// ============================================
class BinauralSynthesizer {
  private audioContext: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscillatorLeft: OscillatorNode | null = null;
  private oscillatorRight: OscillatorNode | null = null;
  private pannerLeft: StereoPannerNode | null = null;
  private pannerRight: StereoPannerNode | null = null;
  private isPlaying = false;

  // Frequency presets for different brain states
  static FREQUENCIES = {
    alpha: { base: 200, beat: 10 },    // Relaxation, creativity (8-12 Hz)
    theta: { base: 200, beat: 6 },     // Deep meditation, dreams (4-8 Hz)
    beta: { base: 200, beat: 20 },     // Focus, alertness (12-30 Hz)
    delta: { base: 200, beat: 2 },     // Deep sleep (0.5-4 Hz)
  };

  init() {
    if (this.audioContext) return;
    this.audioContext = new AudioContext();
    this.masterGain = this.audioContext.createGain();
    this.masterGain.gain.value = 0.15;
    this.masterGain.connect(this.audioContext.destination);
  }

  start(mode: 'alpha' | 'theta' | 'beta' | 'delta' = 'alpha') {
    if (!this.audioContext || this.isPlaying) return;
    
    const freq = BinauralSynthesizer.FREQUENCIES[mode];
    
    // Left ear oscillator
    this.oscillatorLeft = this.audioContext.createOscillator();
    this.oscillatorLeft.type = 'sine';
    this.oscillatorLeft.frequency.value = freq.base;
    
    // Right ear oscillator (slightly different frequency creates the binaural beat)
    this.oscillatorRight = this.audioContext.createOscillator();
    this.oscillatorRight.type = 'sine';
    this.oscillatorRight.frequency.value = freq.base + freq.beat;
    
    // Stereo panners
    this.pannerLeft = this.audioContext.createStereoPanner();
    this.pannerLeft.pan.value = -1;
    
    this.pannerRight = this.audioContext.createStereoPanner();
    this.pannerRight.pan.value = 1;
    
    // Connect
    this.oscillatorLeft.connect(this.pannerLeft);
    this.pannerLeft.connect(this.masterGain!);
    
    this.oscillatorRight.connect(this.pannerRight);
    this.pannerRight.connect(this.masterGain!);
    
    this.oscillatorLeft.start();
    this.oscillatorRight.start();
    this.isPlaying = true;
  }

  stop() {
    if (!this.isPlaying) return;
    this.oscillatorLeft?.stop();
    this.oscillatorRight?.stop();
    this.isPlaying = false;
  }

  setVolume(value: number) {
    if (this.masterGain) {
      this.masterGain.gain.value = Math.max(0, Math.min(1, value));
    }
  }

  // Play a sparkle note
  playSparkle(frequency: number = 800, duration: number = 0.3) {
    if (!this.audioContext) return;
    
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
    osc.frequency.exponentialRampToValueAtTime(frequency * 2, this.audioContext.currentTime + duration);
    
    gain.gain.setValueAtTime(0.3, this.audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(this.audioContext.destination);
    
    osc.start();
    osc.stop(this.audioContext.currentTime + duration);
  }
}

// ============================================
// 3D DROP COMPONENT
// ============================================
interface DropProps {
  position: [number, number, number];
  color: string;
  onClick: () => void;
  speed: number;
}

function Drop3D({ position, color, onClick, speed }: DropProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const glowRef = useRef<THREE.PointLight>(null);
  
  // Animate the drop falling
  useFrame((state, delta) => {
    if (meshRef.current) {
      meshRef.current.position.y -= speed * delta;
      meshRef.current.rotation.x += delta * 0.5;
      meshRef.current.rotation.z += delta * 0.3;
      
      // Pulsing scale
      const pulse = Math.sin(state.clock.elapsedTime * 3) * 0.1 + 1;
      meshRef.current.scale.setScalar(hovered ? pulse * 1.2 : pulse);
    }
    if (glowRef.current) {
      glowRef.current.intensity = hovered ? 3 : 1.5;
    }
  });

  const colorHex = useMemo(() => {
    if (color === 'cyan') return '#00ffff';
    if (color === 'purple') return '#d946ef';
    return '#22c55e';
  }, [color]);

  return (
    <group position={position}>
      {/* Main sphere with glass-like material */}
      <mesh
        ref={meshRef}
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <sphereGeometry args={[0.4, 32, 32]} />
        <meshPhysicalMaterial
          color={colorHex}
          metalness={0.1}
          roughness={0.1}
          transmission={0.9}
          thickness={0.5}
          envMapIntensity={1}
          clearcoat={1}
          clearcoatRoughness={0.1}
          ior={1.5}
          emissive={colorHex}
          emissiveIntensity={0.5}
        />
      </mesh>
      
      {/* Point light for glow effect */}
      <pointLight
        ref={glowRef}
        color={colorHex}
        intensity={1.5}
        distance={3}
        decay={2}
      />
    </group>
  );
}

// ============================================
// PARTICLE SYSTEM (Background ambience)
// ============================================
function ParticleField() {
  const particlesRef = useRef<THREE.Points>(null);
  const count = 200;
  
  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 20;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 20;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    return pos;
  }, []);

  useFrame((state) => {
    if (particlesRef.current) {
      particlesRef.current.rotation.y = state.clock.elapsedTime * 0.02;
      particlesRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.1) * 0.1;
    }
  });

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.05}
        color="#00ffff"
        transparent
        opacity={0.6}
        sizeAttenuation
      />
    </points>
  );
}

// ============================================
// EXPLOSION PARTICLES
// ============================================
interface ExplosionProps {
  position: [number, number, number];
  color: string;
  onComplete: () => void;
}

function Explosion({ position, color, onComplete }: ExplosionProps) {
  const particlesRef = useRef<THREE.Points>(null);
  const velocitiesRef = useRef<Float32Array>();
  const startTime = useRef(Date.now());
  
  const { positions, velocities } = useMemo(() => {
    const count = 30;
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    
    for (let i = 0; i < count; i++) {
      pos[i * 3] = position[0];
      pos[i * 3 + 1] = position[1];
      pos[i * 3 + 2] = position[2];
      
      // Random velocity in all directions
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const speed = 2 + Math.random() * 3;
      
      vel[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
      vel[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * speed;
      vel[i * 3 + 2] = Math.cos(phi) * speed;
    }
    
    velocitiesRef.current = vel;
    return { positions: pos, velocities: vel };
  }, [position]);

  useFrame((state, delta) => {
    if (!particlesRef.current || !velocitiesRef.current) return;
    
    const elapsed = (Date.now() - startTime.current) / 1000;
    if (elapsed > 0.8) {
      onComplete();
      return;
    }
    
    const posAttr = particlesRef.current.geometry.attributes.position;
    const posArray = posAttr.array as Float32Array;
    
    for (let i = 0; i < posArray.length / 3; i++) {
      posArray[i * 3] += velocitiesRef.current[i * 3] * delta;
      posArray[i * 3 + 1] += velocitiesRef.current[i * 3 + 1] * delta;
      posArray[i * 3 + 2] += velocitiesRef.current[i * 3 + 2] * delta;
      
      // Slow down
      velocitiesRef.current[i * 3] *= 0.95;
      velocitiesRef.current[i * 3 + 1] *= 0.95;
      velocitiesRef.current[i * 3 + 2] *= 0.95;
    }
    
    posAttr.needsUpdate = true;
    
    // Fade out
    const material = particlesRef.current.material as THREE.PointsMaterial;
    material.opacity = 1 - elapsed / 0.8;
  });

  const colorHex = color === 'cyan' ? '#00ffff' : color === 'purple' ? '#d946ef' : '#22c55e';

  return (
    <points ref={particlesRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.15}
        color={colorHex}
        transparent
        opacity={1}
        sizeAttenuation
      />
    </points>
  );
}

// ============================================
// GAME SCENE
// ============================================
interface GameSceneProps {
  drops: Array<{
    id: number;
    x: number;
    y: number;
    color: 'cyan' | 'purple' | 'green';
    speed: number;
  }>;
  explosions: Array<{
    id: number;
    position: [number, number, number];
    color: string;
  }>;
  onDropClick: (id: number, color: string) => void;
  onExplosionComplete: (id: number) => void;
}

function GameScene({ drops, explosions, onDropClick, onExplosionComplete }: GameSceneProps) {
  const { camera } = useThree();
  
  useEffect(() => {
    camera.position.z = 10;
  }, [camera]);

  return (
    <>
      {/* Ambient lighting */}
      <ambientLight intensity={0.2} />
      <directionalLight position={[5, 5, 5]} intensity={0.5} />
      
      {/* Background particles */}
      <ParticleField />
      
      {/* Drops */}
      {drops.map((drop) => (
        <Drop3D
          key={drop.id}
          position={[drop.x, drop.y, 0]}
          color={drop.color}
          speed={drop.speed}
          onClick={() => onDropClick(drop.id, drop.color)}
        />
      ))}
      
      {/* Explosions */}
      {explosions.map((exp) => (
        <Explosion
          key={exp.id}
          position={exp.position}
          color={exp.color}
          onComplete={() => onExplosionComplete(exp.id)}
        />
      ))}
      
      {/* Post-processing effects */}
      <EffectComposer>
        <Bloom
          intensity={1.5}
          luminanceThreshold={0.1}
          luminanceSmoothing={0.9}
          blendFunction={BlendFunction.ADD}
        />
        <ChromaticAberration
          offset={new THREE.Vector2(0.002, 0.002)}
          blendFunction={BlendFunction.NORMAL}
        />
        <Vignette
          offset={0.5}
          darkness={0.5}
          blendFunction={BlendFunction.NORMAL}
        />
      </EffectComposer>
    </>
  );
}

// ============================================
// MAIN GAME COMPONENT
// ============================================
interface FlowanGame3DProps {
  isPlaying: boolean;
  isZenMode: boolean;
  isMuted: boolean;
  binauralEnabled: boolean;
  binauralMode: 'alpha' | 'theta' | 'beta' | 'delta';
  level: number;
  onScoreChange: (score: number) => void;
  onLevelChange: (level: number) => void;
  onGameOver: () => void;
}

export default function FlowanGame3D({
  isPlaying,
  isZenMode,
  isMuted,
  binauralEnabled,
  binauralMode,
  level,
  onScoreChange,
  onLevelChange,
  onGameOver,
}: FlowanGame3DProps) {
  const [drops, setDrops] = useState<Array<{
    id: number;
    x: number;
    y: number;
    color: 'cyan' | 'purple' | 'green';
    speed: number;
  }>>([]);
  
  const [explosions, setExplosions] = useState<Array<{
    id: number;
    position: [number, number, number];
    color: string;
  }>>([]);
  
  const scoreRef = useRef(0);
  const synthRef = useRef<BinauralSynthesizer | null>(null);
  const spawnIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const updateIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize synthesizer
  useEffect(() => {
    synthRef.current = new BinauralSynthesizer();
    synthRef.current.init();
    
    return () => {
      synthRef.current?.stop();
    };
  }, []);

  // Handle binaural audio
  useEffect(() => {
    if (binauralEnabled && isPlaying && !isMuted) {
      synthRef.current?.start(binauralMode);
    } else {
      synthRef.current?.stop();
    }
  }, [binauralEnabled, isPlaying, isMuted, binauralMode]);

  // Spawn drops
  useEffect(() => {
    if (!isPlaying) {
      setDrops([]);
      return;
    }

    const spawnRate = Math.max(400, 1000 - (level - 1) * 100);
    
    spawnIntervalRef.current = setInterval(() => {
      const colors: ('cyan' | 'purple' | 'green')[] = ['cyan', 'purple', 'green'];
      const newDrop = {
        id: Date.now() + Math.random(),
        x: (Math.random() - 0.5) * 8,
        y: 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        speed: 1.5 + Math.random() + (level - 1) * 0.2,
      };
      
      setDrops(prev => [...prev, newDrop]);
    }, spawnRate);

    return () => {
      if (spawnIntervalRef.current) {
        clearInterval(spawnIntervalRef.current);
      }
    };
  }, [isPlaying, level]);

  // Update drop positions and check bounds
  useEffect(() => {
    if (!isPlaying) return;

    updateIntervalRef.current = setInterval(() => {
      setDrops(prev => {
        const updated = prev.map(drop => ({
          ...drop,
          y: drop.y - drop.speed * 0.05,
        }));
        
        // Remove drops that fell off screen
        const remaining = updated.filter(drop => drop.y > -6);
        
        // Check for missed drops (game over in non-zen mode)
        if (!isZenMode && updated.length > remaining.length) {
          // A drop was missed
        }
        
        return remaining;
      });
    }, 16);

    return () => {
      if (updateIntervalRef.current) {
        clearInterval(updateIntervalRef.current);
      }
    };
  }, [isPlaying, isZenMode]);

  const handleDropClick = useCallback((id: number, color: string) => {
    setDrops(prev => {
      const drop = prev.find(d => d.id === id);
      if (!drop) return prev;
      
      // Create explosion
      setExplosions(exp => [...exp, {
        id: Date.now(),
        position: [drop.x, drop.y, 0] as [number, number, number],
        color,
      }]);
      
      // Play sound
      if (!isMuted && synthRef.current) {
        const freq = color === 'cyan' ? 800 : color === 'purple' ? 1000 : 1200;
        synthRef.current.playSparkle(freq, 0.3);
      }
      
      // Update score
      if (!isZenMode) {
        scoreRef.current += 10;
        onScoreChange(scoreRef.current);
        
        // Level up
        const newLevel = Math.floor(scoreRef.current / 100) + 1;
        if (newLevel > level) {
          onLevelChange(newLevel);
        }
      }
      
      return prev.filter(d => d.id !== id);
    });
  }, [isMuted, isZenMode, level, onScoreChange, onLevelChange]);

  const handleExplosionComplete = useCallback((id: number) => {
    setExplosions(prev => prev.filter(e => e.id !== id));
  }, []);

  return (
    <div className="w-full h-full">
      <Canvas
        camera={{ position: [0, 0, 10], fov: 50 }}
        gl={{ antialias: true, alpha: true }}
        style={{ background: 'transparent' }}
      >
        <GameScene
          drops={drops}
          explosions={explosions}
          onDropClick={handleDropClick}
          onExplosionComplete={handleExplosionComplete}
        />
      </Canvas>
    </div>
  );
}
