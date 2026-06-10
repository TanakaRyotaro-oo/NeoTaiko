import React, { useEffect, useRef, useState } from 'react';
import { sfx } from '../audio';
import { Song, DifficultyLevel, Note, GameStats, Particle, FloatingText, KeyState, Star } from '../types';

interface GameCanvasProps {
  isPlaying: boolean;
  selectedSong: Song;
  difficulty: DifficultyLevel;
  isMuted: boolean;
  onGameFinished: (stats: GameStats) => void;
  onQuit: () => void;
}

// Fixed dimensions for rhythm canvas
const GAME_WIDTH = 800;
const GAME_HEIGHT = 450;

export const GameCanvas: React.FC<GameCanvasProps> = ({
  isPlaying,
  selectedSong,
  difficulty,
  isMuted,
  onGameFinished,
  onQuit,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Core gameplay states refs to bypass React render frame delays and prevent timing lag
  const stateRef = useRef<{
    startTime: number;
    pauseOffset: number;
    currentTime: number;
    notes: Note[];
    particles: Particle[];
    floatingTexts: FloatingText[];
    combo: number;
    maxCombo: number;
    score: number;
    perfectCount: number;
    greatCount: number;
    goodCount: number;
    missCount: number;
    soulGauge: number;
    stars: Star[];
    keys: {
      d: KeyState;
      f: KeyState;
      j: KeyState;
      k: KeyState;
      space: KeyState;
    };
    isPaused: boolean;
    isOverdriveActive: boolean;
    flashColor: string;
    flashIntensity: number;
    lastTickTime: number;
    activeDrumrollNoteId: string | null;
  }>({
    startTime: 0,
    pauseOffset: 0,
    currentTime: 0,
    notes: [],
    particles: [],
    floatingTexts: [],
    combo: 0,
    maxCombo: 0,
    score: 0,
    perfectCount: 0,
    greatCount: 0,
    goodCount: 0,
    missCount: 0,
    soulGauge: 50, // Starts at half-charge
    stars: [],
    keys: {
      d: { pressed: false, pulse: 0 },
      f: { pressed: false, pulse: 0 },
      j: { pressed: false, pulse: 0 },
      k: { pressed: false, pulse: 0 },
      space: { pressed: false, pulse: 0 },
    },
    isPaused: false,
    isOverdriveActive: false,
    flashColor: 'rgba(255,255,255,0)',
    flashIntensity: 0,
    lastTickTime: 0,
    activeDrumrollNoteId: null,
  });

  // UI state for reactive HUD displays overlaying the canvas
  const [hudScore, setHudScore] = useState(0);
  const [hudCombo, setHudCombo] = useState(0);
  const [hudGauge, setHudGauge] = useState(50);
  const [hudMaxCombo, setHudMaxCombo] = useState(0);
  const [secondsRemaining, setSecondsRemaining] = useState(60);
  const [isOverdriveHud, setIsOverdriveHud] = useState(false);

  // Constants for visual positioning
  const TARGET_X = 150; // X position of the hit target zone
  const LANE_Y = 220; // Vertical center of the note scrolling lane
  const TARGET_RADIUS = 36;
  const SCROLL_SPEED = 0.35; // Pixels per millisecond

  // 1. Initialize Game State on Setup
  useEffect(() => {
    const songNotes = sfx.generateSongNotes(selectedSong.id, difficulty);
    stateRef.current.notes = songNotes;
    stateRef.current.particles = [];
    stateRef.current.floatingTexts = [];
    stateRef.current.startTime = Date.now();
    stateRef.current.pauseOffset = 0;
    stateRef.current.currentTime = 0;
    stateRef.current.combo = 0;
    stateRef.current.maxCombo = 0;
    stateRef.current.score = 0;
    stateRef.current.perfectCount = 0;
    stateRef.current.greatCount = 0;
    stateRef.current.goodCount = 0;
    stateRef.current.missCount = 0;
    stateRef.current.soulGauge = 45; // friendly starting charge
    stateRef.current.isPaused = false;
    stateRef.current.isOverdriveActive = false;
    stateRef.current.activeDrumrollNoteId = null;

    // Initialize decorative space particles backing field
    const stars: Star[] = [];
    for (let i = 0; i < 60; i++) {
      stars.push({
        x: Math.random() * GAME_WIDTH,
        y: Math.random() * GAME_HEIGHT,
        size: Math.random() * 2 + 0.5,
        speed: Math.random() * 0.8 + 0.2,
        alpha: Math.random() * 0.5 + 0.3,
      });
    }
    stateRef.current.stars = stars;

    // Start Audio Synthesizer sequencer loop
    sfx.startSongSequencer(selectedSong, difficulty);

    // Initial HUD sync states
    setHudScore(0);
    setHudCombo(0);
    setHudGauge(45);
    setHudMaxCombo(0);
    setSecondsRemaining(selectedSong.duration);
    setIsOverdriveHud(false);

    return () => {
      sfx.stopSongSequencer();
    };
  }, [selectedSong, difficulty]);

  // 2. Continuous game loops update and ticks
  useEffect(() => {
    let animationFrameId: number;

    const gameLoop = () => {
      const state = stateRef.current;
      if (state.isPaused) return;

      const now = Date.now();
      const elapsed = now - state.startTime - state.pauseOffset;
      state.currentTime = elapsed;

      // Update seconds remaining on HUD
      const rem = Math.max(0, Math.ceil(selectedSong.duration - elapsed / 1000));
      setSecondsRemaining(rem);

      // Trigger automatic MISS for notes scrolled past the hit window
      state.notes.forEach(note => {
        if (!note.hit && note.hitQuality !== 'MISS') {
          // If note target time has passed the target circle and is outside hit mercy range (+140ms)
          const offset = elapsed - note.time;
          
          if (note.type === 'DRUMROLL') {
            const hasEnded = elapsed > note.time + (note.duration || 0);
            if (hasEnded) {
              note.hit = true; // finish drumroll tracking
              if (state.activeDrumrollNoteId === note.id) {
                state.activeDrumrollNoteId = null;
              }
            }
          } else {
            if (offset > 140) {
              note.hitQuality = 'MISS';
              state.combo = 0;
              state.missCount++;
              state.soulGauge = Math.max(0, state.soulGauge - 4); // misses drain gauge
              
              addFloatingText(TARGET_X, LANE_Y - 40, "MISS", "#a78bfa", 12); // purple miss text
              spawnMissParticles(TARGET_X, LANE_Y);
            }
          }
        }
      });

      // If overdrive is active, drain the battery over time
      if (state.isOverdriveActive) {
        state.soulGauge = Math.max(0, state.soulGauge - 0.18); // ~11% per second decay rate keeps intense drama!
        if (state.soulGauge <= 0) {
          state.isOverdriveActive = false;
          sfx.isOverdriveActive = false;
          sfx.setOverdrive(false);
          addFloatingText(TARGET_X, LANE_Y - 55, "🔋 OVERDRIVE TERMINATED", "#a78bfa", 13);
        }
      }

      // Update visual animations / particles / text
      updateVisuals();

      // Draw canvas frames
      drawGame();

      // Sync React state values for hud indicators
      setHudScore(state.score);
      setHudCombo(state.combo);
      setHudGauge(state.soulGauge);
      setHudMaxCombo(state.maxCombo);
      setIsOverdriveHud(state.isOverdriveActive);

      // Check for song completion threshold
      const totalSongLengthMs = selectedSong.duration * 1000;
      if (elapsed >= totalSongLengthMs + 1800) {
        // Stop music and finish game turn
        sfx.stopSongSequencer();
        const stats: GameStats = {
          score: state.score,
          highScore: 0,
          currentCombo: state.combo,
          maxCombo: state.maxCombo,
          perfectCount: state.perfectCount,
          greatCount: state.greatCount,
          goodCount: state.goodCount,
          missCount: state.missCount,
          totalNotes: state.notes.length,
          soulGauge: Math.round(state.soulGauge),
        };
        
        if (state.soulGauge >= 75) {
          sfx.playJingleCleared();
        }
        onGameFinished(stats);
        return;
      }

      animationFrameId = requestAnimationFrame(gameLoop);
    };

    animationFrameId = requestAnimationFrame(gameLoop);
    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [selectedSong, isPlaying]);

  // Handle keyboard key listeners for immediate precise hits without render frame lags
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isPlaying) return;
      const key = e.key.toLowerCase();
      
      const state = stateRef.current;
      let pressedKey: 'd' | 'f' | 'j' | 'k' | 'space' | null = null;
      let noteTypeWanted: 'DON' | 'KAT' | null = null;

      if (key === 'f') { pressedKey = 'f'; noteTypeWanted = 'DON'; }
      else if (key === 'j') { pressedKey = 'j'; noteTypeWanted = 'DON'; }
      else if (key === 'd') { pressedKey = 'd'; noteTypeWanted = 'KAT'; }
      else if (key === 'k') { pressedKey = 'k'; noteTypeWanted = 'KAT'; }
      else if (e.key === ' ' || key === 'spacebar') { 
        e.preventDefault(); 
        pressedKey = 'space'; 
      }

      if (pressedKey === 'space') {
        state.keys.space.pressed = true;
        state.keys.space.pulse = 1.2;
        triggerOverdriveToggle();
      } else if (pressedKey) {
        state.keys[pressedKey].pressed = true;
        state.keys[pressedKey].pulse = 1.0; // activate trigger glow pulse
        
        // Execute active hit logic
        checkKeyHit(noteTypeWanted!);
      }

      if (e.key === 'Escape') {
        onQuit();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const state = stateRef.current;
      if (key === 'f') state.keys.f.pressed = false;
      else if (key === 'j') state.keys.j.pressed = false;
      else if (key === 'd') state.keys.d.pressed = false;
      else if (key === 'k') state.keys.k.pressed = false;
      else if (key === ' ' || key === 'spacebar') state.keys.space.pressed = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [isPlaying]);

  // Cyber Overdriveマニュアル点火トリガー！
  const triggerOverdriveToggle = () => {
    const state = stateRef.current;
    if (state.isOverdriveActive) {
      // マニュアル解除
      state.isOverdriveActive = false;
      sfx.isOverdriveActive = false;
      sfx.setOverdrive(false);
      addFloatingText(TARGET_X, LANE_Y - 50, "OVERDRIVE COOLDOWN", "#a855f7", 12);
    } else {
      // ゲージが40%以上でマニュアル点火可能！
      if (state.soulGauge >= 40) {
        state.isOverdriveActive = true;
        sfx.isOverdriveActive = true;
        sfx.setOverdrive(true);
        sfx.playPerfectHit();
        state.flashIntensity = 0.55;
        state.flashColor = 'rgba(244, 63, 94, 0.35)'; // deep neon red-pink aura warp!
        addFloatingText(TARGET_X, LANE_Y - 65, "🔥 OVERDRIVE ACTIVE (過熱活性)!", "#f43f5e", 15);
        addFloatingText(TARGET_X, LANE_Y - 45, "⚡ 2.0x POINTS // SYNTH OVERCLOCK!!", "#fbbf24", 11);
        
        // 激しいパーティクルバースト
        spawnHitParticles(TARGET_X, LANE_Y, "#f43f5e", 35);
        spawnHitParticles(TARGET_X, LANE_Y, "#eab308", 25);
      } else {
        // 残量不足エラーフィードバック
        addFloatingText(TARGET_X, LANE_Y - 45, "CHARGE BATTERY TO 40%! (蓄電残量不足)", "#ef4444", 12);
        sfx.playMiss();
      }
    }
  };

  // 3. Game State Core Hit Check Algorithm
  const checkKeyHit = (hitType: 'DON' | 'KAT') => {
    const state = stateRef.current;
    const timeNow = state.currentTime;

    // Check if we are currently inside an active drumroll bar
    const activeDrumroll = state.notes.find(note => 
      note.type === 'DRUMROLL' && 
      timeNow >= note.time && 
      timeNow <= note.time + (note.duration || 0)
    );

    if (activeDrumroll) {
      // Any key mash compiles scores during active Drumroll!
      state.score += 200; // instant drumroll points
      activeDrumroll.drumrollHits = (activeDrumroll.drumrollHits || 0) + 1;
      
      // play sound
      if (hitType === 'DON') sfx.playDon();
      else sfx.playKat();

      addFloatingText(TARGET_X + Math.random() * 40 - 20, LANE_Y - 50, "+ROLL!", "#d946ef", 11);
      spawnHitParticles(TARGET_X, LANE_Y, "#ec4899");
      return;
    }

    // Filter unhit and non-missed notes that are within checking window bounds
    const visibleNotes = state.notes.filter(note => !note.hit && note.hitQuality !== 'MISS' && note.type !== 'DRUMROLL');
    
    // Find closest note to current timeline playback
    if (visibleNotes.length === 0) return;

    const closestNote = visibleNotes[0];
    const timeDelta = timeNow - closestNote.time;
    const absDelta = Math.abs(timeDelta);

    // Limit check to maximum acceptable timing threshold (140 milliseconds)
    if (absDelta > 140) {
      // Pressing too early with no note in reach - do nothing or quiet transient
      return;
    }

    // Match typed key with expected note target
    const isNoteDon = closestNote.type === 'DON' || closestNote.type === 'BIG_DON';
    const isNoteKat = closestNote.type === 'KAT' || closestNote.type === 'BIG_KAT';

    const typeMatches = (hitType === 'DON' && isNoteDon) || (hitType === 'KAT' && isNoteKat);

    if (!typeMatches) {
      // Mismatched keys (e.g. hit Kat on a Don note) triggers immediate MISS penalty
      closestNote.hitQuality = 'MISS';
      closestNote.hit = true;
      state.combo = 0;
      state.missCount++;
      state.soulGauge = Math.max(0, state.soulGauge - 3);

      addFloatingText(TARGET_X, LANE_Y - 40, "BAD KEY!", "#7c3aed", 12);
      spawnMissParticles(TARGET_X, LANE_Y);
      sfx.playMiss();
      return;
    }

    // Calculate rating score bounds based on precision offset
    let quality: 'PERFECT' | 'GREAT' | 'GOOD' = 'GOOD';
    let pts = 400;
    let textGlow = "#10b981"; // green
    let gaugeGain = 0.6;

    if (absDelta <= 45) {
      quality = 'PERFECT';
      pts = 1000;
      textGlow = "#f59e0b"; // gold
      gaugeGain = 2.0;
      state.perfectCount++;
    } else if (absDelta <= 85) {
      quality = 'GREAT';
      pts = 800;
      textGlow = "#22d3ee"; // cyan
      gaugeGain = 1.3;
      state.greatCount++;
    } else {
      state.goodCount++;
    }

    // Bonus multipliers for BIG notes!
    const isBig = closestNote.type === 'BIG_DON' || closestNote.type === 'BIG_KAT';
    if (isBig) {
      // Big notes give 1.5x score and bigger sparkles
      pts = Math.round(pts * 1.5);
      gaugeGain *= 1.5;
    }

    // Update state stats
    closestNote.hit = true;
    closestNote.hitQuality = quality;
    state.combo++;
    state.maxCombo = Math.max(state.maxCombo, state.combo);

    // Double points during Overdrive manually!
    if (state.isOverdriveActive) {
      pts = Math.round(pts * 2.0);
      textGlow = "#fb7185"; // beautiful neon rose flash glow text!
    }

    state.score += pts;
    state.soulGauge = Math.min(100, state.soulGauge + gaugeGain);

    // Audio SFX trigger
    if (isBig) {
      if (hitType === 'DON') sfx.playBigDon();
      else sfx.playBigKat();
      
      state.flashIntensity = 0.5;
      state.flashColor = hitType === 'DON' ? 'rgba(239, 68, 68, 0.25)' : 'rgba(6, 182, 212, 0.25)';
    } else {
      if (hitType === 'DON') sfx.playDon();
      else sfx.playKat();
    }

    if (quality === 'PERFECT') {
      sfx.playPerfectHit();
    }

    // Hit visualizations animations
    addFloatingText(TARGET_X, LANE_Y - 45, `${quality}${isBig ? ' [BIG]' : ''}!`, textGlow, quality === 'PERFECT' ? 14 : 12);
    spawnHitParticles(TARGET_X, LANE_Y, isNoteDon ? '#ef4444' : '#06b6d4', isBig ? 30 : 16);
  };

  // 4. Auxiliary Visual Engine
  const addFloatingText = (x: number, y: number, text: string, color: string, size: number) => {
    stateRef.current.floatingTexts.push({
      id: Math.random().toString(),
      x,
      y,
      vy: -1.2,
      text,
      color,
      alpha: 1.0,
      size,
      life: 0,
    });
  };

  const spawnHitParticles = (x: number, y: number, color: string, count: number = 15) => {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = Math.random() * 4 + 1.5;
      stateRef.current.particles.push({
        id: Math.random().toString(),
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        color,
        size: Math.random() * 3.5 + 1.5,
        alpha: 1.0,
        life: 0,
        maxLife: Math.random() * 20 + 15,
      });
    }
  };

  const spawnMissParticles = (x: number, y: number) => {
    for (let i = 0; i < 8; i++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = Math.random() * 1.5 + 0.5;
      stateRef.current.particles.push({
        id: Math.random().toString(),
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        color: '#7c3aed', // dim purple spark
        size: Math.random() * 2 + 1,
        alpha: 0.8,
        life: 0,
        maxLife: 25,
      });
    }
  };

  const updateVisuals = () => {
    const state = stateRef.current;

    // Pulse reduction on keys
    (['d', 'f', 'j', 'k', 'space'] as const).forEach(k => {
      state.keys[k].pulse = Math.max(0, state.keys[k].pulse - 0.08);
    });

    // Flash intensity decrease
    state.flashIntensity = Math.max(0, state.flashIntensity - 0.05);

    // Warp-speed parallax travel logic for stars during Overdrive
    const starSpeedMult = state.isOverdriveActive ? 6.5 : 1.0;
    state.stars.forEach(star => {
      star.x -= star.speed * starSpeedMult;
      if (star.x < 0) {
        star.x = GAME_WIDTH;
        star.y = Math.random() * GAME_HEIGHT;
      }
    });

    // Spawn automatic ambient colorful cyber-plasmas during Overdrive
    if (state.isOverdriveActive && Math.random() < 0.3) {
      const colors = ["#f43f5e", "#eab308", "#22d3ee", "#d946ef"];
      const rColor = colors[Math.floor(Math.random() * colors.length)];
      // Spawn around the lane scrolling
      state.particles.push({
        id: Math.random().toString(),
        x: Math.random() * GAME_WIDTH,
        y: LANE_Y + (Math.random() * 80 - 40),
        vx: -(Math.random() * 2 + 1),
        vy: Math.random() * 0.4 - 0.2,
        color: rColor,
        size: Math.random() * 2 + 1.2,
        alpha: 0.9,
        life: 0,
        maxLife: Math.random() * 30 + 20,
      });
    }

    // Particles physics ticks
    state.particles = state.particles.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.05; // light gravity drift
      p.life++;
      p.alpha = Math.max(0, 1 - p.life / p.maxLife);
      return p.life < p.maxLife;
    });

    // Floating text rise and fade ticks
    state.floatingTexts = state.floatingTexts.filter(t => {
      t.y += t.vy;
      t.life++;
      t.alpha = Math.max(0, 1 - t.life / 40);
      return t.life < 40;
    });
  };

  // 5. Canvas Render Drawing Pipeline
  const drawGame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const state = stateRef.current;

    // Clear Canvas with sleek cosmic deep space backdrop
    ctx.fillStyle = '#05050b';
    ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // Draw Parallax Stars background
    state.stars.forEach(star => {
      ctx.beginPath();
      if (state.isOverdriveActive) {
        // High-velocity hyperspace linear streaks
        ctx.strokeStyle = `rgba(244, 63, 94, ${star.alpha * 0.9})`;
        ctx.lineWidth = star.size * 1.5;
        ctx.moveTo(star.x, star.y);
        ctx.lineTo(star.x + star.size * 22, star.y);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(255, 255, 255, ${star.alpha})`;
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Huge neon text scrolling inside background during Overdrive mode
    if (state.isOverdriveActive) {
      ctx.save();
      ctx.font = "italic 900 48px font-orbitron";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(244, 63, 94, 0.05)";
      ctx.strokeStyle = "rgba(244, 63, 94, 0.09)";
      ctx.lineWidth = 1.5;
      
      const textX = (state.currentTime * 0.2) % (GAME_WIDTH + 800) - 400;
      ctx.fillText("⚡ CYBER OVERDRIVE 2.0X POINTS ⚡", textX, LANE_Y - 95);
      ctx.strokeText("⚡ CYBER OVERDRIVE 2.0X POINTS ⚡", textX, LANE_Y - 95);
      ctx.restore();
    }

    // Draw grid horizontal laser horizon lines
    ctx.strokeStyle = 'rgba(236,72,153,0.06)';
    ctx.lineWidth = 1;
    for (let horiz = 50; horiz < GAME_HEIGHT; horiz += 40) {
      ctx.beginPath();
      ctx.moveTo(0, horiz);
      ctx.lineTo(GAME_WIDTH, horiz);
      ctx.stroke();
    }

    // Draw horizontal note scrolling LANE track
    if (state.isOverdriveActive) {
      ctx.save();
      const laneGrad = ctx.createLinearGradient(0, LANE_Y - 45, 0, LANE_Y + 45);
      laneGrad.addColorStop(0, "rgba(244, 63, 94, 0.32)");
      laneGrad.addColorStop(0.5, "rgba(17, 24, 39, 0.9)");
      laneGrad.addColorStop(1, "rgba(168, 85, 247, 0.32)");
      ctx.fillStyle = laneGrad;
      ctx.fillRect(0, LANE_Y - 45, GAME_WIDTH, 90);
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(15, 15, 30, 0.75)';
      ctx.fillRect(0, LANE_Y - 45, GAME_WIDTH, 90);
    }
    
    ctx.strokeStyle = state.isOverdriveActive ? 'rgba(244, 63, 94, 0.5)' : 'rgba(236, 72, 153, 0.2)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, LANE_Y - 45);
    ctx.lineTo(GAME_WIDTH, LANE_Y - 45);
    ctx.moveTo(0, LANE_Y + 45);
    ctx.lineTo(GAME_WIDTH, LANE_Y + 45);
    ctx.stroke();

    // Glow pulse effect on lane dividing marker
    ctx.shadowBlur = 10;
    ctx.shadowColor = 'rgba(6, 182, 212, 0.4)';
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.35)';
    ctx.beginPath();
    ctx.moveTo(0, LANE_Y);
    ctx.lineTo(GAME_WIDTH, LANE_Y);
    ctx.stroke();
    ctx.shadowBlur = 0; // reset

    // Draw visual rhythm targets circle Zone analyzer (Target bar)
    ctx.save();
    ctx.translate(TARGET_X, LANE_Y);
    
    // Draw target outer glow ring pulsing to temporal beat
    const beatPulseMultiplier = 1 + Math.sin(state.currentTime * 0.008) * 0.05;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, TARGET_RADIUS * beatPulseMultiplier, 0, Math.PI * 2);
    ctx.stroke();

    // Draw inner drum head target ring
    ctx.strokeStyle = '#fff';
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, TARGET_RADIUS - 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Draw target marker target cores
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Draw SCROLLING NOTES along the lane
    state.notes.forEach(note => {
      // Draw offset calculation
      const x = TARGET_X + (note.time - state.currentTime) * SCROLL_SPEED;
      
      // Only draw notes that are visible on the screen canvas boundaries
      if (x > -150 && x < GAME_WIDTH + 150) {
        if (note.type === 'DRUMROLL') {
          // Draw long purple drumroll tube
          const durationPx = (note.duration || 0) * SCROLL_SPEED;
          const endX = x + durationPx;
          
          ctx.save();
          const gradient = ctx.createLinearGradient(x, LANE_Y - 26, endX, LANE_Y + 26);
          gradient.addColorStop(0, '#a855f7'); // purple
          gradient.addColorStop(1, '#6366f1'); // dark indigo
          
          ctx.fillStyle = gradient;
          ctx.strokeStyle = '#d946ef';
          ctx.lineWidth = 2.5;
          
          // Draw round edge capsule bar
          ctx.beginPath();
          ctx.arc(x, LANE_Y, 26, Math.PI/2, -Math.PI/2);
          ctx.lineTo(endX, LANE_Y - 26);
          ctx.arc(endX, LANE_Y, 26, -Math.PI/2, Math.PI/2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          
          ctx.restore();

          // Render spiral roll icons inside
          ctx.fillStyle = '#fff';
          ctx.font = '10px font-mono';
          ctx.textAlign = 'center';
          ctx.fillText("🌀 RUSH MASH 連打!", x + durationPx / 2, LANE_Y + 4);
        } else {
          // Normal note types
          if (!note.hit) {
            const isDon = note.type === 'DON' || note.type === 'BIG_DON';
            const isBig = note.type === 'BIG_DON' || note.type === 'BIG_KAT';
            const noteRadius = isBig ? 28 : 20;

            ctx.save();
            ctx.shadowBlur = 12;
            ctx.shadowColor = isDon ? 'rgba(239, 68, 68, 0.6)' : 'rgba(6, 182, 212, 0.6)';

            // Draw note circle body
            ctx.fillStyle = isDon ? '#ef4444' : '#06b6d4'; // Red for Don, Cyan/Blue for Kat
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = isBig ? 3.5 : 2;
            ctx.beginPath();
            ctx.arc(x, LANE_Y, noteRadius, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.shadowBlur = 0; // reset shadow

            // Draw note core symbols decoration
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(x, LANE_Y, noteRadius * 0.45, 0, Math.PI * 2);
            ctx.fill();

            // Inner circle highlight
            ctx.strokeStyle = isDon ? '#b91c1c' : '#0891b2';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(x, LANE_Y, noteRadius * 0.45, 0, Math.PI * 2);
            ctx.stroke();

            // Render Big marker labels
            if (isBig) {
              ctx.fillStyle = isDon ? '#ef4444' : '#06b6d4';
              ctx.font = 'bold 9px font-sans';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText("BIG", x, LANE_Y);
            }

            ctx.restore();
          }
        }
      }
    });

    // Draw keyboard keypress ripples & visual triggers panels layout underneath
    const keysMap = [
      { k: 'd', label: 'Kat L [D]', x: 120, y: 380, color: '#06b6d4', isWide: false },
      { k: 'f', label: 'Don L [F]', x: 240, y: 380, color: '#ef4444', isWide: false },
      { k: 'space', label: 'OVERLOCK [SPACE] 点火', x: 400, y: 380, color: '#fb7185', isWide: true },
      { k: 'j', label: 'Don R [J]', x: 560, y: 380, color: '#ef4444', isWide: false },
      { k: 'k', label: 'Kat R [K]', x: 680, y: 380, color: '#06b6d4', isWide: false },
    ] as const;

    keysMap.forEach(item => {
      const isPressed = state.keys[item.k].pressed;
      const pulse = state.keys[item.k].pulse;

      ctx.save();
      // Draw key bounding cap glow
      ctx.shadowBlur = 5 + pulse * 15;
      ctx.shadowColor = item.color;
      
      ctx.fillStyle = isPressed ? item.color : 'rgba(15, 15, 30, 0.8)';
      ctx.strokeStyle = isPressed ? '#ffffff' : 'rgba(255,255,255,0.15)';
      ctx.lineWidth = isPressed ? 2.5 : 1.5;
      
      // Draw aesthetic futuristic hex keys capsules
      ctx.beginPath();
      if (item.isWide) {
        // High-tech rectangular control console block
        const w = 110 + pulse * 8;
        const h = 24 + pulse * 4;
        const rx = item.x - w / 2;
        const ry = item.y - h / 2;
        if (ctx.roundRect) {
          ctx.roundRect(rx, ry, w, h, 6);
        } else {
          ctx.rect(rx, ry, w, h);
        }
      } else {
        ctx.arc(item.x, item.y, 22 + pulse * 4, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0; // reset shadow

      // Key name labels
      ctx.fillStyle = isPressed ? '#000000' : '#ffffff';
      ctx.font = 'bold 9px font-mono';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.k === 'space' ? "SPACEBAR" : item.k.toUpperCase(), item.x, item.y - 1);

      // Footer labels
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = '8px font-sans';
      ctx.fillText(item.label, item.x, item.y + 35);
      
      ctx.restore();
    });

    // Draw Particle fields
    state.particles.forEach(p => {
      ctx.save();
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Draw Floating Text feedback indicators
    state.floatingTexts.forEach(t => {
      ctx.save();
      ctx.fillStyle = t.color;
      ctx.globalAlpha = t.alpha;
      ctx.font = `bold ${t.size}px font-orbitron`;
      ctx.textAlign = 'center';
      
      // Text drop shadows for ultra crisp legibility
      ctx.shadowBlur = 8;
      ctx.shadowColor = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    });

    // Draw fullscreen ambient hit damage flashes
    if (state.flashIntensity > 0) {
      ctx.fillStyle = state.flashColor;
      ctx.globalAlpha = state.flashIntensity;
      ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
      ctx.globalAlpha = 1.0; // reset
    }

    // Draw decorative border scanline bars
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 3;
    ctx.strokeRect(1, 1, GAME_WIDTH - 2, GAME_HEIGHT - 2);
  };

  return (
    <div ref={containerRef} className="w-full relative flex flex-col items-center">
      
      {/* High-Tech HUD Overlays Panels */}
      <div className={`w-full flex justify-between items-center p-3 rounded-xl mb-3 font-mono text-xs select-none backdrop-blur-all transition-all duration-300 border ${
        isOverdriveHud 
          ? 'bg-rose-950/45 border-rose-500/80 shadow-[0_0_20px_rgba(244,63,94,0.4)] animate-pulse text-rose-100' 
          : 'bg-slate-950/70 border-slate-800/80 shadow-md backdrop-blur-sm text-slate-100'
      }`}>
        
        {/* Left Side Score Indicator */}
        <div className="flex flex-col">
          <span className={`text-[10px] tracking-wider font-orbitron uppercase ${isOverdriveHud ? 'text-pink-400' : 'text-slate-500'}`}>
            {isOverdriveHud ? '🔥 OVERCLOCK SCORE' : 'SYNAPSE SCORE'}
          </span>
          <div className="flex items-center gap-2">
            <span className={`text-base font-black font-orbitron transition-all ${isOverdriveHud ? 'text-rose-400 text-glow-red scale-105' : 'text-pink-400'}`}>
              {hudScore.toLocaleString()}
            </span>
            {isOverdriveHud && (
              <span className="text-[8px] bg-red-600 text-white font-black font-mono tracking-widest px-1 py-0.2 rounded border border-white/20 animate-ping">
                x2.0 BOOSTER ACTIVE
              </span>
            )}
          </div>
        </div>

        {/* Center Combo Tracker */}
        <div className="flex flex-col items-center text-center">
          <span className={`text-[10px] tracking-wider uppercase font-orbitron ${isOverdriveHud ? 'text-rose-400' : 'text-slate-500'}`}>
            COMBO SEQUENCE
          </span>
          {hudCombo > 0 ? (
            <span className={`text-base font-black font-arcade tracking-widest animate-pulse scale-110 ${isOverdriveHud ? 'text-rose-300' : 'text-yellow-400'}`}>
              {hudCombo} <span className="text-[10px]">HITS</span>
            </span>
          ) : (
            <span className="text-slate-600 font-bold font-arcade tracking-widest">0</span>
          )}
        </div>

        {/* Right Session Timer Countdown */}
        <div className="flex flex-col items-end">
          <span className="text-[10px] text-slate-500 tracking-wider font-orbitron uppercase">REMAINING CLOCK</span>
          <span className="text-xs font-black text-slate-100 font-orbitron">
            {secondsRemaining}s
          </span>
        </div>
      </div>

      {/* Soul Gauge Battery Bar (Rhythm Target Gauge equivalents) */}
      <div className={`w-full p-3 mb-4 select-none relative overflow-hidden flex flex-col gap-1.5 transition-all duration-300 border rounded-xl backdrop-blur-sm ${
        isOverdriveHud 
          ? 'bg-rose-950/20 border-rose-500/70 shadow-[0_0_15px_rgba(244,63,94,0.35)]'
          : 'bg-slate-950/80 border-slate-800/80'
      }`}>
        <div className="flex justify-between items-center text-[10px] font-mono font-bold">
          <span className={`${isOverdriveHud ? 'text-rose-400' : 'text-slate-400'} flex items-center gap-1.5 font-orbitron`}>
            <span className={`w-2.5 h-2.5 rounded-full ${isOverdriveHud ? 'bg-rose-500 animate-ping' : hudGauge >= 75 ? 'bg-amber-400 animate-ping' : 'bg-cyan-400'}`} />
            {isOverdriveHud ? '🚨 CYBER OVERDRIVE ACCELERATION BURN' : 'CYBER SOUL BATTERY GAUGE'}
          </span>
          <span className={`font-orbitron font-black ${
            isOverdriveHud 
              ? 'text-rose-400 font-black animate-pulse' 
              : hudGauge >= 75 ? 'text-amber-400 animate-pulse' : 'text-cyan-400'
          }`}>
            {isOverdriveHud 
              ? `OVERCLOCK DISCHARGING — ${Math.round(hudGauge)}% [PRESS SPACE TO EXIT]` 
              : hudGauge >= 75 ? 'SOUL CLEARED (合格!' : `CHARGING — ${Math.round(hudGauge)}%`
            }
          </span>
        </div>
        
        {/* Progress Battery track container */}
        <div className="w-full h-3.5 bg-slate-900 border border-slate-800 rounded-md relative overflow-hidden p-0.5">
          {/* Cleared threshold line marker (75%) */}
          <div className="absolute top-0 bottom-0 left-[75%] w-0.5 bg-white z-20 shadow-[0_0_12px_#ffffff] opacity-70" />
          <div className="absolute top-0.5 right-[25%] uppercase text-[7px] text-white/50 font-black tracking-widest z-20 font-mono scale-[0.8]">
            CLEAR ZONE
          </div>

          {/* Core Gauge fill bar fluid */}
          <div 
            className={`h-full rounded-sm transition-all duration-100 relative ${
              isOverdriveHud
                ? 'bg-gradient-to-r from-red-600 via-pink-500 to-yellow-400 animate-pulse shadow-[0_0_15px_#f43f5e]'
                : hudGauge >= 75 
                  ? 'bg-gradient-to-r from-pink-500 via-orange-400 to-yellow-400 shadow-[0_0_12px_rgba(236,72,153,0.35)]' 
                  : 'bg-gradient-to-r from-indigo-600 to-cyan-500'
            }`}
            style={{ width: `${hudGauge}%` }}
          />
        </div>
      </div>

      {/* Main Canvas Container Element */}
      <div className={`w-full border rounded-2xl overflow-hidden relative shadow-2xl transition-all duration-300 ${
        isOverdriveHud 
          ? 'border-rose-500/80 shadow-[0_0_25px_rgba(244,63,94,0.3)]' 
          : 'border-slate-800 bg-[#020205]'
      }`}>
        <canvas
          ref={canvasRef}
          width={GAME_WIDTH}
          height={GAME_HEIGHT}
          className="w-full h-auto block select-none bg-[#020205]"
        />

        {/* Floating Instruction overlay during gameplay */}
        <div className="absolute bottom-2 left-3 bg-slate-950/80 border border-slate-800 py-1.5 px-3 rounded-lg text-[9px] font-mono text-slate-500 uppercase tracking-widest leading-none flex gap-3">
          <span>PRESS [ESC] KEY TO EXIT // CHANGE TRACKS</span>
          {hudGauge >= 40 && !isOverdriveHud && (
            <span className="text-rose-400 font-extrabold animate-pulse">⭐ [SPACE] KEY READY: FIRE CYBER OVERDRIVE!!</span>
          )}
        </div>
      </div>
    </div>
  );
};
