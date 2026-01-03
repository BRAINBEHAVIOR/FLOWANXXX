import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState, useCallback, Suspense } from "react";
import { 
  Volume2, 
  VolumeX, 
  Play, 
  Pause, 
  RefreshCw, 
  Image as ImageIcon, 
  ChevronLeft, 
  ChevronRight, 
  Info,
  Headphones,
  Brain,
  Trophy,
  Zap,
  User,
  LogIn
} from "lucide-react";
import { Link } from "wouter";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { trpc } from "@/lib/trpc";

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

  static FREQUENCIES = {
    alpha: { base: 200, beat: 10 },
    theta: { base: 200, beat: 6 },
    beta: { base: 200, beat: 20 },
    delta: { base: 200, beat: 2 },
  };

  init() {
    if (this.audioContext) return;
    this.audioContext = new AudioContext();
    this.masterGain = this.audioContext.createGain();
    this.masterGain.gain.value = 0.08;
    this.masterGain.connect(this.audioContext.destination);
  }

  start(mode: 'alpha' | 'theta' | 'beta' | 'delta' = 'alpha') {
    if (!this.audioContext || this.isPlaying) return;
    
    const freq = BinauralSynthesizer.FREQUENCIES[mode];
    
    this.oscillatorLeft = this.audioContext.createOscillator();
    this.oscillatorLeft.type = 'sine';
    this.oscillatorLeft.frequency.value = freq.base;
    
    this.oscillatorRight = this.audioContext.createOscillator();
    this.oscillatorRight.type = 'sine';
    this.oscillatorRight.frequency.value = freq.base + freq.beat;
    
    this.pannerLeft = this.audioContext.createStereoPanner();
    this.pannerLeft.pan.value = -1;
    
    this.pannerRight = this.audioContext.createStereoPanner();
    this.pannerRight.pan.value = 1;
    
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
    try {
      this.oscillatorLeft?.stop();
      this.oscillatorRight?.stop();
    } catch {}
    this.oscillatorLeft = null;
    this.oscillatorRight = null;
    this.isPlaying = false;
  }

  playSparkle(frequency: number = 800, duration: number = 0.4) {
    if (!this.audioContext) return;
    
    // Main tone
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
    osc.frequency.exponentialRampToValueAtTime(frequency * 1.5, this.audioContext.currentTime + duration * 0.5);
    osc.frequency.exponentialRampToValueAtTime(frequency * 0.5, this.audioContext.currentTime + duration);
    
    gain.gain.setValueAtTime(0.25, this.audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(this.audioContext.destination);
    
    osc.start();
    osc.stop(this.audioContext.currentTime + duration);

    // Harmonic overtone
    const osc2 = this.audioContext.createOscillator();
    const gain2 = this.audioContext.createGain();
    
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(frequency * 2, this.audioContext.currentTime);
    
    gain2.gain.setValueAtTime(0.1, this.audioContext.currentTime);
    gain2.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration * 0.7);
    
    osc2.connect(gain2);
    gain2.connect(this.audioContext.destination);
    
    osc2.start();
    osc2.stop(this.audioContext.currentTime + duration);
  }
}

// ============================================
// GAME CONSTANTS
// ============================================
const GAME_WIDTH = 400;
const GAME_HEIGHT = 700;
const DROP_SIZE = 50;

interface Drop {
  id: number;
  x: number;
  y: number;
  speed: number;
  color: string;
  type: 'cyan' | 'purple' | 'green';
  active: boolean;
  scale: number;
  glow: number;
}

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

// ============================================
// MAIN COMPONENT
// ============================================
export default function Home() {
  const { user, loading, isAuthenticated, logout } = useAuth();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [isZenMode, setIsZenMode] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [level, setLevel] = useState(1);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [binauralEnabled, setBinauralEnabled] = useState(false);
  const [binauralMode, setBinauralMode] = useState<'alpha' | 'theta' | 'beta' | 'delta'>('alpha');
  const [dropsCollected, setDropsCollected] = useState(0);
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);

  // Game State Refs
  const dropsRef = useRef<Drop[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const backgroundParticlesRef = useRef<{x: number; y: number; speed: number; size: number; opacity: number}[]>([]);
  const scoreRef = useRef(0);
  const levelRef = useRef(1);
  const dropsCollectedRef = useRef(0);
  const lastSpawnTimeRef = useRef(0);
  const animationFrameRef = useRef<number>(0);
  const gameActiveRef = useRef(false);
  const synthRef = useRef<BinauralSynthesizer | null>(null);

  // Backgrounds
  const backgrounds = [
    "/images/background_abyss.jpg",
    "/images/cAJEqkfAqlDZ0C5yX7qQ1.avif",
    "/images/g2L2l5nP5MemmWKev0JOM.avif",
    "/images/5dphUMIG0XjFJJYZO9zly.avif",
    "/images/9rkg12mQU6Gn31fhGWyj-.avif",
    "/images/hEOqlW0aHAUoDQWB62CDO.avif",
    "/images/_VL9PF_aqAKYyUa_FCIdR.avif",
    "/images/I9vcQ3SlWwwp0i1Qq4WuC.avif",
    "/images/0G4SE7rWrL53xk8tl-Jsp.avif",
    "/images/MdtGzaXHJuNHPhhXNT5xB.avif",
    "/images/_9Yg1dGidmHkxvoXQkmoL.avif",
    "/images/ukoQzmJsywwDcW_HrHss0.avif",
    "/images/k28oiZ_u3ekG7KCI67Lls.avif",
    "/images/-zZZPG4X7ilnn4CrFHs0v.avif",
    "/images/WmMIkgZCYOWc62gmKMY9M.avif",
    "/images/3ZH1DPjXtFXh6vE3-o-zz.avif",
    "/images/QCqasMi5ZhTMp_oy7dG_6.avif",
    "/images/iHDmwgKiB9oZbsx_s3KES.avif",
    "/images/qm3jAdmDl7EvcZRj_6w8E.avif",
    "/images/P9yuUhUdn248GdShBbD_6.avif"
  ];
  const [currentBgIndex, setCurrentBgIndex] = useState(0);
  const bgImageRef = useRef<HTMLImageElement | null>(null);

  // tRPC mutations
  const saveSessionMutation = trpc.game.saveSession.useMutation();

  // Initialize
  useEffect(() => {
    synthRef.current = new BinauralSynthesizer();
    synthRef.current.init();

    // Initialize background particles
    const bgParticles = [];
    for (let i = 0; i < 50; i++) {
      bgParticles.push({
        x: Math.random() * GAME_WIDTH,
        y: Math.random() * GAME_HEIGHT,
        speed: 0.2 + Math.random() * 0.5,
        size: 1 + Math.random() * 2,
        opacity: 0.2 + Math.random() * 0.4
      });
    }
    backgroundParticlesRef.current = bgParticles;

    // Load background image
    const bg = new Image();
    bg.src = backgrounds[currentBgIndex];
    bg.onload = () => {
      bgImageRef.current = bg;
    };

    return () => {
      cancelAnimationFrame(animationFrameRef.current);
      synthRef.current?.stop();
    };
  }, []);

  // Update background when index changes
  useEffect(() => {
    const bg = new Image();
    bg.src = backgrounds[currentBgIndex];
    bg.onload = () => {
      bgImageRef.current = bg;
    };
  }, [currentBgIndex]);

  // Handle binaural audio
  useEffect(() => {
    if (binauralEnabled && isPlaying && !isMuted) {
      synthRef.current?.start(binauralMode);
    } else {
      synthRef.current?.stop();
    }
  }, [binauralEnabled, isPlaying, isMuted, binauralMode]);

  const startGame = () => {
    setIsPlaying(true);
    setGameOver(false);
    scoreRef.current = 0;
    levelRef.current = 1;
    dropsCollectedRef.current = 0;
    setScore(0);
    setLevel(1);
    setDropsCollected(0);
    dropsRef.current = [];
    particlesRef.current = [];
    gameActiveRef.current = true;
    lastSpawnTimeRef.current = performance.now();
    setSessionStartTime(Date.now());
    
    animationFrameRef.current = requestAnimationFrame(gameLoop);
  };

  const stopGame = useCallback(async () => {
    setIsPlaying(false);
    gameActiveRef.current = false;
    cancelAnimationFrame(animationFrameRef.current);
    synthRef.current?.stop();

    // Save session if authenticated
    if (isAuthenticated && sessionStartTime) {
      const duration = Math.floor((Date.now() - sessionStartTime) / 1000);
      try {
        await saveSessionMutation.mutateAsync({
          score: scoreRef.current,
          level: levelRef.current,
          duration,
          dropsCollected: dropsCollectedRef.current,
          dropsMissed: 0,
          isZenMode,
          backgroundTheme: backgrounds[currentBgIndex],
        });
      } catch (e) {
        console.error("Failed to save session:", e);
      }
    }
  }, [isAuthenticated, sessionStartTime, isZenMode, currentBgIndex, saveSessionMutation]);

  const spawnDrop = () => {
    const types: ('cyan' | 'purple' | 'green')[] = ['cyan', 'purple', 'green'];
    const type = types[Math.floor(Math.random() * types.length)];
    
    const drop: Drop = {
      id: Date.now() + Math.random(),
      x: Math.random() * (GAME_WIDTH - DROP_SIZE),
      y: -DROP_SIZE,
      speed: 2 + Math.random() * 2,
      color: type === 'cyan' ? '#00ffff' : type === 'purple' ? '#d946ef' : '#22c55e',
      type: type,
      active: true,
      scale: 0.1,
      glow: 0
    };
    dropsRef.current.push(drop);
  };

  const gameLoop = (timestamp: number) => {
    if (!gameActiveRef.current) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear Canvas
    ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Draw Background Image
    if (bgImageRef.current && bgImageRef.current.complete) {
      ctx.drawImage(bgImageRef.current, 0, 0, GAME_WIDTH, GAME_HEIGHT);
    } else {
      // Fallback gradient
      const gradient = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
      gradient.addColorStop(0, "#020c1b");
      gradient.addColorStop(1, "#000000");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    }

    // Draw background particles (floating dust)
    backgroundParticlesRef.current.forEach(p => {
      p.y -= p.speed;
      if (p.y < 0) {
        p.y = GAME_HEIGHT;
        p.x = Math.random() * GAME_WIDTH;
      }
      
      ctx.globalAlpha = p.opacity;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Spawn Logic
    const currentSpawnRate = Math.max(400, 1000 - (levelRef.current - 1) * 100);
    if (timestamp - lastSpawnTimeRef.current > currentSpawnRate) {
      spawnDrop();
      lastSpawnTimeRef.current = timestamp;
    }

    // Draw Explosion Particles
    particlesRef.current.forEach((p, i) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.1; // gravity
      p.life -= 0.025;
      p.size *= 0.97;

      if (p.life <= 0) {
        particlesRef.current.splice(i, 1);
        return;
      }

      // Glow effect
      ctx.shadowBlur = 15;
      ctx.shadowColor = p.color;
      
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1.0;
    });

    // Update and Draw Drops
    dropsRef.current.forEach((drop, index) => {
      if (!drop.active) return;

      const speedMultiplier = 1 + (levelRef.current - 1) * 0.1;
      drop.y += drop.speed * speedMultiplier;
      
      if (drop.scale < 1) drop.scale += 0.05;
      drop.glow = Math.sin(timestamp * 0.005) * 0.3 + 0.7;

      const cx = drop.x + DROP_SIZE / 2;
      const cy = drop.y + DROP_SIZE / 2;
      const radius = (DROP_SIZE / 2) * drop.scale;

      // Outer glow (large, soft)
      ctx.shadowBlur = 40;
      ctx.shadowColor = drop.color;

      // Main body gradient
      const gradient = ctx.createRadialGradient(
        cx - radius * 0.3, cy - radius * 0.3, radius * 0.1,
        cx, cy, radius
      );
      gradient.addColorStop(0, '#ffffff');
      gradient.addColorStop(0.2, drop.color);
      gradient.addColorStop(0.8, drop.color);
      gradient.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      // Inner highlight
      ctx.shadowBlur = 0;
      const highlightGradient = ctx.createRadialGradient(
        cx - radius * 0.3, cy - radius * 0.3, 0,
        cx - radius * 0.3, cy - radius * 0.3, radius * 0.5
      );
      highlightGradient.addColorStop(0, 'rgba(255,255,255,0.8)');
      highlightGradient.addColorStop(1, 'rgba(255,255,255,0)');
      
      ctx.fillStyle = highlightGradient;
      ctx.beginPath();
      ctx.arc(cx - radius * 0.2, cy - radius * 0.2, radius * 0.4, 0, Math.PI * 2);
      ctx.fill();

      // Remove if out of bounds
      if (drop.y > GAME_HEIGHT) {
        dropsRef.current.splice(index, 1);
      }
    });

    ctx.shadowBlur = 0;
    animationFrameRef.current = requestAnimationFrame(gameLoop);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isPlaying) return;

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    let clientX: number, clientY: number;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const clickX = (clientX - rect.left) * (GAME_WIDTH / rect.width);
    const clickY = (clientY - rect.top) * (GAME_HEIGHT / rect.height);

    dropsRef.current.forEach((drop, index) => {
      const cx = drop.x + DROP_SIZE / 2;
      const cy = drop.y + DROP_SIZE / 2;
      const dist = Math.sqrt((clickX - cx) ** 2 + (clickY - cy) ** 2);

      if (dist < DROP_SIZE) {
        // Hit!
        dropsRef.current.splice(index, 1);
        
        // Update Score & Level
        if (!isZenMode) {
          scoreRef.current += 10;
          dropsCollectedRef.current += 1;
          setScore(scoreRef.current);
          setDropsCollected(dropsCollectedRef.current);

          const newLevel = Math.floor(scoreRef.current / 100) + 1;
          if (newLevel > levelRef.current) {
            levelRef.current = newLevel;
            setLevel(newLevel);
            setShowLevelUp(true);
            setTimeout(() => setShowLevelUp(false), 2000);
          }
        }
        
        // Play Sound
        if (!isMuted && synthRef.current) {
          const freq = drop.type === 'cyan' ? 523.25 : drop.type === 'purple' ? 659.25 : 783.99; // C5, E5, G5
          synthRef.current.playSparkle(freq, 0.4);
        }

        // Spawn Particles
        for (let i = 0; i < 20; i++) {
          const angle = (Math.PI * 2 * i) / 20 + Math.random() * 0.5;
          const speed = 3 + Math.random() * 5;
          particlesRef.current.push({
            id: Math.random(),
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 2,
            life: 1.0,
            color: drop.color,
            size: 3 + Math.random() * 4
          });
        }
      }
    });
  };

  const nextBackground = () => {
    setCurrentBgIndex((prev) => (prev + 1) % backgrounds.length);
  };

  const prevBackground = () => {
    setCurrentBgIndex((prev) => (prev - 1 + backgrounds.length) % backgrounds.length);
  };

  return (
    <div 
      className="min-h-screen flex flex-col items-center justify-center text-white font-sans overflow-hidden relative"
      style={{
        backgroundImage: bgImageRef.current ? `url(${backgrounds[currentBgIndex]})` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundColor: '#000'
      }}
    >
      {/* Dark overlay for readability */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-50 p-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          {/* Score */}
          <div className="backdrop-blur-xl bg-white/10 rounded-2xl px-6 py-3 border border-white/20">
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-300/80 font-medium">Score</p>
            <p className="text-3xl font-light tracking-wider text-white tabular-nums">
              {String(score).padStart(3, '0')}
            </p>
          </div>

          {/* Title */}
          <div className="text-center">
            <h1 className="text-2xl font-extralight tracking-[0.5em] text-white">
              FLOWAN
            </h1>
            <div className="h-px w-16 mx-auto bg-gradient-to-r from-transparent via-cyan-400 to-transparent mt-1" />
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2">
            {/* Background Selector */}
            <Dialog>
              <DialogTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon"
                  className="backdrop-blur-xl bg-white/10 hover:bg-white/20 rounded-xl border border-white/20"
                >
                  <ImageIcon className="w-5 h-5" />
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-black/90 backdrop-blur-xl border-white/20 text-white max-w-2xl">
                <DialogHeader>
                  <DialogTitle className="text-xl font-light tracking-wider">Selecionar Ambiente</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-4 gap-3 mt-4 max-h-[60vh] overflow-y-auto p-2">
                  {backgrounds.map((bg, index) => (
                    <button
                      key={index}
                      onClick={() => setCurrentBgIndex(index)}
                      className={`aspect-video rounded-lg overflow-hidden border-2 transition-all ${
                        currentBgIndex === index 
                          ? 'border-cyan-400 scale-105 shadow-lg shadow-cyan-400/30' 
                          : 'border-white/20 hover:border-white/40'
                      }`}
                    >
                      <img src={bg} alt={`Theme ${index + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </DialogContent>
            </Dialog>

            {/* Binaural Toggle */}
            <Dialog>
              <DialogTrigger asChild>
                <Button 
                  variant="ghost" 
                  size="icon"
                  className={`backdrop-blur-xl rounded-xl border ${
                    binauralEnabled 
                      ? 'bg-cyan-500/30 border-cyan-400/50 text-cyan-300' 
                      : 'bg-white/10 hover:bg-white/20 border-white/20'
                  }`}
                >
                  <Brain className="w-5 h-5" />
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-black/90 backdrop-blur-xl border-white/20 text-white">
                <DialogHeader>
                  <DialogTitle className="text-xl font-light tracking-wider flex items-center gap-2">
                    <Brain className="w-5 h-5 text-cyan-400" />
                    Áudio Binaural
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-6 mt-4">
                  <p className="text-sm text-white/70">
                    Batidas binaurais são frequências sonoras que estimulam diferentes estados cerebrais. 
                    Use fones de ouvido para o efeito completo.
                  </p>
                  
                  <div className="flex items-center justify-between">
                    <span>Ativar Binaural</span>
                    <Switch 
                      checked={binauralEnabled} 
                      onCheckedChange={setBinauralEnabled}
                    />
                  </div>

                  <div className="space-y-3">
                    <p className="text-sm font-medium">Modo de Frequência:</p>
                    {(['alpha', 'theta', 'beta', 'delta'] as const).map((mode) => (
                      <button
                        key={mode}
                        onClick={() => setBinauralMode(mode)}
                        className={`w-full p-3 rounded-lg border text-left transition-all ${
                          binauralMode === mode
                            ? 'bg-cyan-500/20 border-cyan-400/50'
                            : 'bg-white/5 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        <p className="font-medium capitalize">{mode}</p>
                        <p className="text-xs text-white/50">
                          {mode === 'alpha' && '8-12 Hz • Relaxamento, criatividade'}
                          {mode === 'theta' && '4-8 Hz • Meditação profunda'}
                          {mode === 'beta' && '12-30 Hz • Foco, concentração'}
                          {mode === 'delta' && '0.5-4 Hz • Sono profundo'}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            {/* Sound Toggle */}
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => setIsMuted(!isMuted)}
              className="backdrop-blur-xl bg-white/10 hover:bg-white/20 rounded-xl border border-white/20"
            >
              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </Button>

            {/* Info */}
            <Link href="/about">
              <Button 
                variant="ghost" 
                size="icon"
                className="backdrop-blur-xl bg-white/10 hover:bg-white/20 rounded-xl border border-white/20"
              >
                <Info className="w-5 h-5" />
              </Button>
            </Link>

            {/* User */}
            {isAuthenticated ? (
              <Dialog>
                <DialogTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="icon"
                    className="backdrop-blur-xl bg-white/10 hover:bg-white/20 rounded-xl border border-white/20"
                  >
                    <User className="w-5 h-5" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-black/90 backdrop-blur-xl border-white/20 text-white">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-light tracking-wider">Perfil</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 mt-4">
                    <p className="text-white/70">Logado como: <span className="text-white">{user?.name || user?.email || 'Usuário'}</span></p>
                    <Button 
                      variant="outline" 
                      className="w-full border-white/20 hover:bg-white/10"
                      onClick={() => logout()}
                    >
                      Sair
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            ) : (
              <Link href="/login">
                <Button 
                  variant="ghost" 
                  size="icon"
                  className="backdrop-blur-xl bg-white/10 hover:bg-white/20 rounded-xl border border-white/20"
                >
                  <LogIn className="w-5 h-5" />
                </Button>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Level Up Notification */}
      {showLevelUp && (
        <div className="fixed top-1/3 left-1/2 -translate-x-1/2 z-50 animate-pulse">
          <div className="backdrop-blur-xl bg-gradient-to-r from-cyan-500/30 to-purple-500/30 rounded-2xl px-8 py-4 border border-white/30">
            <div className="flex items-center gap-3">
              <Zap className="w-6 h-6 text-yellow-400" />
              <span className="text-2xl font-light tracking-wider">NÍVEL {level}</span>
            </div>
          </div>
        </div>
      )}

      {/* Game Canvas */}
      <div className="relative z-10 mt-24">
        <div className="relative">
          <canvas
            ref={canvasRef}
            width={GAME_WIDTH}
            height={GAME_HEIGHT}
            onClick={handleCanvasClick}
            onTouchStart={handleCanvasClick}
            className="rounded-3xl shadow-2xl shadow-black/50 cursor-pointer"
            style={{
              maxWidth: '100vw',
              maxHeight: 'calc(100vh - 200px)',
              touchAction: 'none'
            }}
          />

          {/* Start Screen Overlay */}
          {!isPlaying && !gameOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center backdrop-blur-sm bg-black/30 rounded-3xl">
              <h2 className="text-5xl font-extralight tracking-[0.5em] mb-8 text-white">
                FLOWAN
              </h2>
              
              <Button
                onClick={startGame}
                className="group relative px-12 py-6 bg-transparent border border-white/30 hover:border-white/60 rounded-full text-lg font-light tracking-[0.3em] transition-all duration-500 hover:scale-105"
              >
                <span className="flex items-center gap-3">
                  <Play className="w-5 h-5" />
                  INICIAR
                </span>
                <div className="absolute inset-0 rounded-full bg-gradient-to-r from-cyan-500/20 to-purple-500/20 opacity-0 group-hover:opacity-100 transition-opacity" />
              </Button>

              <div className="mt-8 flex items-center gap-3">
                <span className="text-sm uppercase tracking-[0.2em] text-white/50">Modo Zen</span>
                <Switch 
                  checked={isZenMode} 
                  onCheckedChange={setIsZenMode}
                />
              </div>
            </div>
          )}

          {/* Game Over Overlay */}
          {gameOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center backdrop-blur-md bg-black/50 rounded-3xl">
              <h2 className="text-3xl font-light tracking-[0.3em] mb-4">FIM DE JOGO</h2>
              <p className="text-6xl font-extralight mb-8">{score}</p>
              <Button
                onClick={startGame}
                className="px-8 py-4 bg-white/10 hover:bg-white/20 border border-white/30 rounded-full"
              >
                <RefreshCw className="w-5 h-5 mr-2" />
                Jogar Novamente
              </Button>
            </div>
          )}

          {/* Playing Controls */}
          {isPlaying && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-4">
              <Button
                onClick={stopGame}
                variant="ghost"
                className="backdrop-blur-xl bg-white/10 hover:bg-white/20 rounded-xl border border-white/20"
              >
                <Pause className="w-5 h-5 mr-2" />
                Pausar
              </Button>
              
              <div className="backdrop-blur-xl bg-white/10 rounded-xl px-4 py-2 border border-white/20">
                <span className="text-sm">Nível {level}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="fixed bottom-0 left-0 right-0 z-50 p-4 text-center">
        <p className="text-xs text-white/40 flex items-center justify-center gap-2">
          <Headphones className="w-4 h-4" />
          Recomendado usar fones de ouvido
        </p>
      </footer>
    </div>
  );
}
