import React, { useState, useEffect } from 'react';
import { GameCanvas } from './components/GameCanvas';
import { GameScreen, GameStats, Song, DifficultyLevel } from './types';
import { sfx } from './audio';
import { 
  Music, 
  Volume2, 
  VolumeX, 
  Trophy, 
  RotateCcw, 
  Play, 
  Layers,
  Sparkles,
  Award,
  ChevronRight,
  Info,
  Keyboard,
  Compass
} from 'lucide-react';

interface HighScoreEntry {
  songId: string;
  songTitle: string;
  difficulty: DifficultyLevel;
  score: number;
  maxCombo: number;
  precision: number; // percentage
  status: 'CLEARED' | 'FAILED';
  playerName: string;
  date: string;
}

const DEFAULT_SCORES: HighScoreEntry[] = [
  { songId: 'cyber_dash', songTitle: 'NEON SHIFT', difficulty: 'NORMAL', score: 85000, maxCombo: 72, precision: 92, status: 'CLEARED', playerName: 'NEO', date: '2026-06-08' },
  { songId: 'plasma_pulse', songTitle: 'PLASMA BEAT', difficulty: 'HARD', score: 124000, maxCombo: 114, precision: 88, status: 'CLEARED', playerName: 'VGD', date: '2026-06-09' },
  { songId: 'synaptic_rave', songTitle: 'SYNAPTIC RUSH', difficulty: 'EASY', score: 45000, maxCombo: 40, precision: 95, status: 'CLEARED', playerName: 'CAD', date: '2026-06-10' },
];

const SONGS_REGISTRIES: Song[] = [
  {
    id: 'cyber_dash',
    title: 'NEON SHIFT',
    subtitle: 'Cybernetic Chill Hop Beat',
    genre: 'SYNTHPOP',
    bpm: 110,
    duration: 60,
    color: '#ec4899', // Pink
    composer: 'D-FUSE',
  },
  {
    id: 'plasma_pulse',
    title: 'PLASMA BEAT',
    subtitle: 'High-Velocity Techno Arpeggio',
    genre: 'TECHNO',
    bpm: 135,
    duration: 65,
    color: '#06b6d4', // Cyan
    composer: 'ALIEN CORE',
  },
  {
    id: 'synaptic_rave',
    title: 'SYNAPTIC RUSH',
    subtitle: 'Overclocked Industrial Rave',
    genre: 'HARDCORE ACID',
    bpm: 165,
    duration: 70,
    color: '#eab308', // Yellow
    composer: 'OVERCLOCK',
  }
];

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('TITLE');
  const [selectedSong, setSelectedSong] = useState<Song>(SONGS_REGISTRIES[0]);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('NORMAL');
  const [currentStats, setCurrentStats] = useState<GameStats | null>(null);
  const [highScores, setHighScores] = useState<HighScoreEntry[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [playerName, setPlayerName] = useState('');
  const [registered, setRegistered] = useState(false);
  const [activeTab, setActiveTab] = useState<'HOW_TO' | 'COMPOSER' | 'DIFFICULTY'>('HOW_TO');

  // Load scores on launch
  useEffect(() => {
    const saved = localStorage.getItem('neotaiko_high_scores');
    if (saved) {
      try {
        setHighScores(JSON.parse(saved));
      } catch (e) {
        setHighScores(DEFAULT_SCORES);
      }
    } else {
      setHighScores(DEFAULT_SCORES);
      localStorage.setItem('neotaiko_high_scores', JSON.stringify(DEFAULT_SCORES));
    }
  }, []);

  const toggleMute = () => {
    const nextMute = !isMuted;
    setIsMuted(nextMute);
    sfx.setMute(nextMute);
  };

  const handleStartSong = () => {
    sfx.resume();
    setScreen('PLAYING');
    setRegistered(false);
    setPlayerName('');
  };

  const handleGameFinished = (stats: GameStats) => {
    setCurrentStats(stats);
    setScreen('RESULTS');
  };

  const handleRegisterScore = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentStats || registered) return;

    const formattedName = (playerName || 'COM').toUpperCase().substring(0, 3);
    const totalNotesTried = currentStats.perfectCount + currentStats.greatCount + currentStats.goodCount + currentStats.missCount;
    const precision = totalNotesTried > 0 
      ? Math.round(((currentStats.perfectCount + currentStats.greatCount * 0.8 + currentStats.goodCount * 0.5) / totalNotesTried) * 100) 
      : 0;

    const newEntry: HighScoreEntry = {
      songId: selectedSong.id,
      songTitle: selectedSong.title,
      difficulty: difficulty,
      score: currentStats.score,
      maxCombo: currentStats.maxCombo,
      precision,
      status: currentStats.soulGauge >= 75 ? 'CLEARED' : 'FAILED',
      playerName: formattedName,
      date: new Date().toISOString().split('T')[0],
    };

    const updated = [...highScores, newEntry]
      .sort((a, b) => b.score - a.score)
      .slice(0, 8); // Keep top 8 scores

    setHighScores(updated);
    localStorage.setItem('neotaiko_high_scores', JSON.stringify(updated));
    setRegistered(true);
    sfx.playPerfectHit();
  };

  const getDifficultyColor = (level: DifficultyLevel) => {
    switch (level) {
      case 'EASY': return 'text-emerald-400 border-emerald-500/30 bg-emerald-950/20';
      case 'NORMAL': return 'text-cyan-400 border-cyan-500/30 bg-cyan-950/20';
      case 'HARD': return 'text-rose-500 border-rose-500/30 bg-rose-950/25';
    }
  };

  return (
    <div className="h-screen max-h-screen bg-[#07070e] text-slate-100 flex flex-col items-center justify-start p-3 overflow-hidden relative select-none">
      
      {/* Radiant Cyberpunk Neon Net Grid Backdrop */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(236,72,153,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(236,72,153,0.02)_1px,transparent_1px)] bg-[size:30px_30px] opacity-70 pointer-events-none z-0" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_-10%,rgba(6,182,212,0.12),rgba(7,7,14,0))] pointer-events-none z-0" />

      {/* Main Container Header Grid */}
      <div className="w-full max-w-[1360px] h-[calc(100vh-24px)] flex flex-col lg:flex-row gap-3.5 z-10 items-stretch mt-1 overflow-hidden">
        
        {/* LEFT COLUMN: Sidebar info panels / tracks list / records */}
        <div className="w-full lg:w-[30%] flex flex-col gap-3.5 justify-start h-full overflow-hidden">
          
          {/* Main Title branding banner of Neo-Taiko Cyber-Beat Striker */}
          <div className="bg-slate-900/65 border border-slate-800/80 p-4 rounded-xl flex flex-col gap-2 shadow-xl backdrop-blur-md relative overflow-hidden shrink-0">
            <div className="absolute top-0 right-0 w-32 h-32 bg-pink-500/10 rounded-full blur-2xl -mr-6 -mt-6 pointer-events-none" />
            
            <div className="flex items-center gap-3">
              <div className="p-2 bg-slate-950 rounded-xl text-pink-500 border border-pink-500/30 shadow-[0_0_12px_rgba(236,72,153,0.3)]">
                <Music className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h1 className="text-lg font-black font-orbitron tracking-widest bg-clip-text text-transparent bg-gradient-to-r from-pink-500 via-cyan-400 to-indigo-400 uppercase">
                  NEO-TAIKO
                </h1>
                <p className="text-[9px] text-cyan-400/90 font-mono tracking-widest uppercase">
                  Cyber-Beat Striker // v2.0
                </p>
              </div>
            </div>
            
            <p className="text-[11px] text-slate-400 font-sans leading-relaxed mt-0.5">
              日本の伝統「太鼓の達人」が超未来スペースで覚醒！
              鼓動(Don)と金属音(Kat)を操り、過熱活性(Overdrive)へ突入せよ。
            </p>

            {/* Global Audio Controls */}
            <div className="flex items-center justify-between border-t border-slate-800/60 pt-2.5 mt-0.5">
              <span className="text-[9px] font-mono text-slate-500 tracking-wider">CYBER SYNTH ENGINE</span>
              <button
                id="mute-toggle-btn"
                onClick={toggleMute}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[9px] font-bold font-orbitron tracking-wide cursor-pointer transition-all ${
                  isMuted 
                    ? 'bg-rose-950/40 border-rose-900/50 text-rose-400' 
                    : 'bg-cyan-950/30 border-cyan-500/30 text-cyan-400 shadow-[0_0_8px_rgba(6,182,212,0.15)]'
                }`}
              >
                {isMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                {isMuted ? 'SOUND MUTE' : 'SOUND AUDIO'}
              </button>
            </div>
          </div>

          {/* Quick Informational / Instruction Tabs */}
          <div className="bg-slate-900/65 border border-slate-800/80 p-3 rounded-xl backdrop-blur-md shrink-0">
            <div className="flex border-b border-slate-800/80 pb-1.5 mb-2.5 gap-1">
              <button
                onClick={() => setActiveTab('HOW_TO')}
                className={`flex-1 text-center py-1 rounded text-[9px] font-extrabold cursor-pointer transition-all font-orbitron ${
                  activeTab === 'HOW_TO' ? 'bg-pink-950/40 text-pink-400 border border-pink-500/30' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                HOW TO PLAY
              </button>
              <button
                onClick={() => setActiveTab('DIFFICULTY')}
                className={`flex-1 text-center py-1 rounded text-[10px] font-extrabold cursor-pointer transition-all font-orbitron ${
                  activeTab === 'DIFFICULTY' ? 'bg-pink-950/40 text-pink-400 border border-pink-500/30' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                DIFFICULTIES
              </button>
              <button
                onClick={() => setActiveTab('COMPOSER')}
                className={`flex-1 text-center py-1 rounded text-[10px] font-extrabold cursor-pointer transition-all font-orbitron ${
                  activeTab === 'COMPOSER' ? 'bg-pink-950/40 text-pink-400 border border-pink-500/30' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                FEATURES
              </button>
            </div>

            {activeTab === 'HOW_TO' && (
              <div className="text-[11px] text-slate-400 flex flex-col gap-1.5 font-sans leading-relaxed">
                <div className="flex justify-between items-center bg-slate-950/50 p-2 rounded border border-slate-800/50">
                  <span className="font-bold text-red-400 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-red-500" />
                    ドン (DON - 太鼓の中心)
                  </span>
                  <span className="font-mono text-center text-red-400 font-bold px-2 py-0.5 bg-red-950/40 rounded border border-red-500/20 text-[10px] min-w-10">
                    F / J
                  </span>
                </div>
                <div className="flex justify-between items-center bg-slate-950/50 p-2 rounded border border-slate-800/50">
                  <span className="font-bold text-cyan-400 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-cyan-400" />
                    カッ (KAT - 太鼓のフチ)
                  </span>
                  <span className="font-mono text-center text-cyan-400 font-bold px-2 py-0.5 bg-cyan-950/40 rounded border border-cyan-500/20 text-[10px] min-w-10">
                    D / K
                  </span>
                </div>
                <div className="flex justify-between items-center bg-slate-950/50 p-2 rounded border border-slate-800/50 text-[10px]">
                  <span className="font-bold text-yellow-400 flex items-center gap-1 uppercase">
                    ⭐ BIG DON / KAT
                  </span>
                  <span>両方のキーを同時押し！</span>
                </div>
                <div className="flex justify-between items-center bg-slate-950/50 p-2 rounded border border-slate-800/50 text-[10px]">
                  <span className="font-bold text-purple-400 flex items-center gap-1 uppercase font-mono">
                    🌀 DRUMROLL
                  </span>
                  <span>いずれかのキーを超連打！</span>
                </div>
                <p className="text-[9px] text-slate-500 font-mono text-center mt-1 uppercase">
                  * ALL CONTROLS ARE STRICTLY KEYBOARD SYSTEM!
                </p>
              </div>
            )}

            {activeTab === 'DIFFICULTY' && (
              <div className="text-[11px] text-slate-400 flex flex-col gap-2 font-sans leading-relaxed">
                <div className="p-1.5 rounded border border-emerald-500/20 bg-emerald-950/10">
                  <strong className="text-emerald-400">CADET (EASY)</strong>
                  <p className="text-[10px] text-slate-400">ノーツの間隔が広く、ゆったりとした基本的な4拍子。入門に最適です。</p>
                </div>
                <div className="p-1.5 rounded border border-cyan-500/20 bg-cyan-950/10">
                  <strong className="text-cyan-400">STRIKER (NORMAL)</strong>
                  <p className="text-[10px] text-slate-400">8ビートや複合ノーツ、短めのドラムロール（連打ポータル）が登場。標準的な難易度。</p>
                </div>
                <div className="p-1.5 rounded border border-rose-500/20 bg-rose-950/10">
                  <strong className="text-rose-400">VANGUARD (HARD)</strong>
                  <p className="text-[10px] text-slate-400">16ビートの超速3連打や変則リズム、長めの連打ノーツが降り注ぐプロレベル！</p>
                </div>
              </div>
            )}

            {activeTab === 'COMPOSER' && (
              <div className="text-[11px] text-slate-400 flex flex-col gap-2 font-sans leading-relaxed">
                <div className="flex gap-2 items-start py-0.5">
                  <Award className="w-4 h-4 text-pink-500 mt-0.5 shrink-0" />
                  <p><strong>魂ゲージ (SOUL GAUGE)</strong>: ミスを抑えて完璧にビートを叩くことでエネルギーが備蓄！曲終了時に <strong className="text-amber-400 font-bold">75%以上（魂ステータス）</strong>の時にクリアになります！</p>
                </div>
                <div className="flex gap-2 items-start py-0.5">
                  <Sparkles className="w-4 h-4 text-cyan-400 mt-0.5 shrink-0" />
                  <p><strong>新感覚ビジュアル</strong>: 太鼓の達人から差別化されたサイバーパンクなネオンライン、キー連動の波形パルス、美麗な粒子パーティクルによる究極のリズム世界を表現。</p>
                </div>
              </div>
            )}
          </div>

          {/* Leaderboard High Scores Table */}
          <div className="bg-slate-900/65 border border-slate-800/80 p-3.5 rounded-xl shadow-xl backdrop-blur-md flex-1 flex flex-col gap-2 overflow-hidden">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-1.5 shrink-0">
              <Trophy className="w-3.5 h-3.5 text-amber-500" />
              <h2 className="text-[10px] font-bold tracking-widest text-amber-500 font-orbitron">
                TOP HIGH RECORDS
              </h2>
            </div>

            <div className="flex flex-col gap-1.5 overflow-y-auto max-h-[calc(100vh-420px)] xl:max-h-[22vh] pr-1">
              {highScores.length === 0 ? (
                <div className="text-center py-6 text-[10px] text-slate-500 font-mono">
                  NO RECORDS FOUND
                </div>
              ) : (
                highScores.map((entry, index) => (
                  <div
                    key={index}
                    className="flex justify-between items-center px-2.5 py-1.5 rounded-lg bg-slate-950/40 border border-slate-800/50 hover:border-slate-800 transition-all text-[11px]"
                  >
                    <div className="flex flex-col gap-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-slate-500 text-[9px]">#{index + 1}</span>
                        <span className="font-black font-orbitron text-pink-400 tracking-wide">{entry.playerName}</span>
                        <span className="text-[8px] px-1 py-0.2 bg-slate-900 border border-slate-800 text-slate-400 rounded uppercase transform scale-90">
                          {entry.difficulty}
                        </span>
                      </div>
                      <span className="text-[9px] text-slate-400 font-bold font-sans">
                        {entry.songTitle}
                      </span>
                    </div>
                    
                    <div className="flex flex-col items-end">
                      <span className="font-black font-orbitron text-slate-100 font-semibold text-glow-blue text-[10px]">
                        {entry.score.toLocaleString()}
                      </span>
                      <span className={`text-[8px] font-mono leading-none ${entry.status === 'CLEARED' ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {entry.status} ({entry.precision}%)
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: App Main Monitor (TITLE, SONG_SELECT, PLAYING, RESULTS) */}
        <div className="flex-1 lg:w-[70%] flex flex-col rounded-xl bg-[#090913] border border-slate-800/80 relative overflow-hidden p-3.5 md:p-5 shadow-2xl h-full justify-between">
          
          {/* SCREEN 1: TITLE SCREEN */}
          {screen === 'TITLE' && (
            <div className="flex-1 flex flex-col justify-center items-center py-4 text-center select-none relative animate-fadeIn">
              
              {/* Pulsating glowing target ring simulation icon */}
              <div className="relative mb-5 transform hover:scale-105 duration-300 scale-90 md:scale-100">
                <div className="absolute inset-0 bg-pink-500/20 blur-3xl rounded-full scale-120 animate-pulse" />
                <div className="w-24 h-24 md:w-28 md:h-28 border-2 border-pink-500/40 bg-slate-950/80 flex justify-center items-center rounded-full relative shadow-[0_0_30px_rgba(236,72,153,0.3)]">
                  <div className="w-18 h-18 md:w-20 md:h-20 border border-dashed border-cyan-400/40 rounded-full flex justify-center items-center">
                    <Music className="w-8 h-8 text-pink-500 animate-bounce" />
                  </div>
                  {/* Outer sensor elements */}
                  <div className="absolute top-1.5 w-2 h-2 bg-cyan-400 rounded-full animate-ping" />
                  <div className="absolute left-1.5 top-1/2 -mt-1 w-2 h-2 bg-pink-500 rounded-full animate-ping" />
                </div>
              </div>

              {/* Title logo text */}
              <h1 className="text-2xl md:text-4xl font-black font-orbitron tracking-widest uppercase bg-clip-text text-transparent bg-gradient-to-b from-white via-slate-100 to-indigo-300 mb-0.5 select-none animate-pulse">
                NEO-TAIKO
              </h1>
              <span className="text-pink-400 text-[10px] md:text-xs font-bold font-orbitron tracking-widest mb-4 block select-none">
                CYBER-BEAT STRIKER // リズム格闘ゲーム
              </span>

              {/* Brief layout guidance */}
              <p className="text-[11px] text-slate-400 max-w-sm leading-relaxed mb-6 font-sans mx-4">
                和太鼓の魂とサイバーパンクの電脳世界が融合。
                キーボード操作のみで完全同期するハイテク・シンセサイザーの波に入り込め。
              </p>

              {/* Enter Button */}
              <button
                id="select-track-btn"
                onClick={() => {
                  sfx.resume();
                  setScreen('SONG_SELECT');
                }}
                className="group flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-pink-600 via-indigo-600 to-cyan-600 hover:from-pink-500 hover:to-cyan-500 text-white font-black font-orbitron text-xs md:text-sm rounded-xl border border-pink-400/30 cursor-pointer shadow-[0_0_20px_rgba(236,72,153,0.4)] transform hover:scale-105 active:scale-95 transition-all duration-200 select-none uppercase tracking-wider"
              >
                <Play className="w-4 h-4 fill-white" />
                ACCESS NETWORK (曲選択へ)
              </button>

              <div className="text-[9px] text-slate-500 font-mono mt-6 uppercase tracking-widest select-none">
                KEYBOARD REQUIRED // ENJOY EXTREME SYNTHESIZER BEATS
              </div>

            </div>
          )}

          {/* SCREEN 2: SONG SELECT SCREEN */}
          {screen === 'SONG_SELECT' && (
            <div className="flex-1 flex flex-col justify-between py-1 select-none animate-fadeIn h-full overflow-hidden">
              
              <div className="overflow-y-auto flex-1 pr-1 gap-2.5 flex flex-col">
                {/* Header title */}
                <div className="flex justify-between items-center mb-2.5 border-b border-slate-800 pb-2 shrink-0">
                  <div className="flex items-center gap-2">
                    <Compass className="w-4 h-4 text-pink-400" />
                    <h2 className="text-xs font-black font-orbitron tracking-wider text-slate-200">
                      CYBER STREAM TRACK SELECTION (曲選択)
                    </h2>
                  </div>
                  <span className="text-[9px] font-mono text-slate-500">
                    3 TRACKS READY
                  </span>
                </div>

                {/* Main Song Listing Selection */}
                <div className="grid grid-cols-1 gap-2 my-0.5 shrink-0">
                  {SONGS_REGISTRIES.map((song) => {
                    const isSelected = selectedSong.id === song.id;
                    return (
                      <div
                        id={`song-card-${song.id}`}
                        key={song.id}
                        onClick={() => {
                          setSelectedSong(song);
                          sfx.playPerfectHit();
                        }}
                        className={`p-2.5 rounded-lg border cursor-pointer transition-all flex flex-col justify-between md:flex-row md:items-center relative overflow-hidden ${
                          isSelected 
                            ? 'bg-slate-950/90 border-pink-500/70 shadow-[0_0_12px_rgba(236,72,153,0.15)] bg-slate-900/60' 
                            : 'bg-slate-950/20 border-slate-800/60 hover:border-slate-800'
                        }`}
                      >
                        {/* Selected overlay glow */}
                        {isSelected && (
                          <div 
                            className="absolute left-0 top-0 bottom-0 w-1"
                            style={{ backgroundColor: song.color }}
                          />
                        )}

                        <div className="flex items-center gap-2.5">
                          <div 
                            className="w-10 h-10 flex justify-center items-center rounded-lg border shrink-0 text-[10px] font-black font-orbitron relative"
                            style={{ 
                              borderColor: isSelected ? song.color : 'rgba(255,255,255,0.06)',
                              color: song.color,
                              boxShadow: isSelected ? `0 0 10px ${song.color}30` : 'none'
                            }}
                          >
                            {song.bpm}
                            <span className="text-[6px] text-slate-500 absolute bottom-0.5 uppercase font-mono">BPM</span>
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <h3 className="text-xs font-extrabold font-orbitron tracking-wide text-white">
                                {song.title}
                              </h3>
                              <span className="text-[8px] px-1 py-0.2 bg-slate-900 border border-slate-800 text-slate-400 font-bold rounded">
                                {song.genre}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-400 leading-none">{song.subtitle}</p>
                            <span className="text-[8px] text-slate-500 font-mono italic">Composer: {song.composer}</span>
                          </div>
                        </div>

                        {/* Song Stats details */}
                        <div className="flex items-center gap-3 mt-2 md:mt-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-800/50 justify-between">
                          <span className="text-[9px] font-mono text-slate-500">
                            DURATION: {song.duration}s
                          </span>
                          <span className="flex items-center gap-1 text-[11px]">
                            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: song.color }} />
                            <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Difficulty Selector Section */}
                <div className="my-1.5 bg-slate-950/40 border border-slate-800/80 rounded-lg p-2.5 shrink-0">
                  <div className="flex items-center gap-2 mb-2">
                    <Layers className="w-3.5 h-3.5 text-pink-400" />
                    <span className="text-[10px] font-black font-orbitron tracking-wide text-slate-300 uppercase">
                      SELECT INTENSITY LEVEL (難易度選択)
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2">
                    {(['EASY', 'NORMAL', 'HARD'] as DifficultyLevel[]).map((level) => {
                      const isActive = difficulty === level;
                      const activeColors = getDifficultyColor(level);
                      return (
                        <button
                          id={`diff-btn-${level}`}
                          key={level}
                          onClick={() => {
                            setDifficulty(level);
                            sfx.playKat();
                          }}
                          className={`py-1.5 px-1 rounded-md border text-[9px] font-black font-orbitron tracking-widest cursor-pointer transition-all ${
                            isActive 
                              ? `${activeColors} border-opacity-100 shadow-[0_0_8px_rgba(255,255,255,0.05)] scale-[1.02]` 
                              : 'bg-slate-950/20 border-slate-900 text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          {level}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Start Game Action buttons */}
              <div className="flex flex-col sm:flex-row gap-2.5 pt-3.5 border-t border-slate-800/60 shrink-0">
                <button
                  id="song-select-back"
                  onClick={() => {
                    setScreen('TITLE');
                    sfx.playKat();
                  }}
                  className="flex-1 py-2.5 bg-slate-950/20 border border-slate-800 text-[10px] font-bold font-orbitron text-slate-400 rounded-lg cursor-pointer hover:bg-slate-900 transition-all uppercase tracking-widest"
                >
                  BACK TO CORE
                </button>
                <button
                  id="song-select-start"
                  onClick={handleStartSong}
                  className="flex-[2] py-3 bg-gradient-to-r from-pink-600 to-indigo-600 hover:from-pink-500 hover:to-indigo-500 text-white font-extrabold font-orbitron text-xs rounded-xl cursor-pointer shadow-[0_0_20px_rgba(236,72,153,0.3)] transition-all transform hover:scale-[1.02] active:scale-[0.98] uppercase tracking-widest"
                >
                  INITIALIZE SEQUENCE (演奏開始)
                </button>
              </div>

            </div>
          )}

          {/* SCREEN 3: ACTIVE GAMEPLAY */}
          {screen === 'PLAYING' && (
            <div id="playing-game-zone" className="flex-1 flex flex-col justify-center">
              <GameCanvas
                isPlaying={screen === 'PLAYING'}
                selectedSong={selectedSong}
                difficulty={difficulty}
                isMuted={isMuted}
                onGameFinished={handleGameFinished}
                onQuit={() => {
                  setScreen('SONG_SELECT');
                  sfx.playMiss();
                }}
              />
            </div>
          )}

          {/* SCREEN 4: RESULTS REPORT */}
          {screen === 'RESULTS' && currentStats && (
            <div className="flex-1 flex flex-col justify-center items-center py-2 text-center px-1 select-none animate-fadeIn">
              
              {/* Soul Status Trophy Alert */}
              <div className={`p-2.5 rounded-full border mb-2 ${
                currentStats.soulGauge >= 75 
                  ? 'bg-amber-950/30 border-amber-500/30 text-amber-400 animate-bounce animate-pulse' 
                  : 'bg-rose-950/30 border-rose-500/30 text-rose-500'
              }`}>
                {currentStats.soulGauge >= 75 ? (
                  <Sparkles className="w-6 h-6 text-glow-orange" />
                ) : (
                  <Info className="w-6 h-6 text-glow-red" />
                )}
              </div>

              <h2 className={`text-lg md:text-2xl font-black tracking-widest uppercase font-orbitron mb-0.5 ${
                currentStats.soulGauge >= 75 ? 'text-amber-400' : 'text-rose-500 text-glow-red'
              }`}>
                {currentStats.soulGauge >= 75 ? 'STATION CLEARED (合格!)' : 'MISSION FAILED (不合格)'}
              </h2>
              <span className="text-[9px] text-slate-500 font-mono tracking-widest uppercase block mb-2.5">
                SYNAPTIC PERFORMANCE DATA REPORT
              </span>

              {/* Stats Grid */}
              <div className="w-full max-w-sm bg-slate-950/85 border border-slate-800/80 p-3.5 rounded-xl flex flex-col gap-2 font-mono text-left shadow-xl">
                
                <div className="flex justify-between items-center border-b border-slate-800/80 pb-1.5">
                  <span className="text-[10px] text-pink-400 font-bold font-orbitron">
                    TOTAL SYNAPSE SCORE
                  </span>
                  <span className="text-lg font-black font-orbitron text-pink-400 tracking-tight">
                    {currentStats.score.toLocaleString()}
                  </span>
                </div>

                <div className="flex justify-between items-center text-[11px] text-slate-400">
                  <span>MAX COMBO</span>
                  <span className="font-bold text-yellow-400 font-orbitron">{currentStats.maxCombo} HITS</span>
                </div>

                <div className="flex justify-between items-center text-[11px] text-slate-400">
                  <span>SOUL GAUGE ACCUMULATION</span>
                  <span className={`font-bold font-orbitron ${
                    currentStats.soulGauge >= 75 ? 'text-emerald-400' : 'text-rose-400'
                  }`}>{currentStats.soulGauge}%</span>
                </div>

                <div className="grid grid-cols-4 gap-1.5 pt-1.5 text-center text-[9px] border-t border-slate-800/80 mt-0.5">
                  <div className="p-0.5 border border-amber-500/20 bg-amber-950/10 rounded">
                    <span className="text-amber-400 font-bold">PERFECT</span>
                    <p className="font-bold text-slate-200 mt-0.5 text-xs">{currentStats.perfectCount}</p>
                  </div>
                  <div className="p-0.5 border border-cyan-500/20 bg-cyan-950/10 rounded">
                    <span className="text-cyan-400 font-bold">GREAT</span>
                    <p className="font-bold text-slate-200 mt-0.5 text-xs">{currentStats.greatCount}</p>
                  </div>
                  <div className="p-0.5 border border-emerald-500/20 bg-emerald-950/10 rounded">
                    <span className="text-emerald-400 font-bold">GOOD</span>
                    <p className="font-bold text-slate-200 mt-0.5 text-xs">{currentStats.goodCount}</p>
                  </div>
                  <div className="p-0.5 border border-rose-500/20 bg-rose-950/10 rounded">
                    <span className="text-rose-400 font-bold">MISS</span>
                    <p className="font-bold text-slate-200 mt-0.5 text-xs">{currentStats.missCount}</p>
                  </div>
                </div>

              </div>

              {/* Leaderboard registry Form */}
              {!registered ? (
                <form
                  id="results-reg-form"
                  onSubmit={handleRegisterScore}
                  className="w-full max-w-sm bg-gradient-to-r from-slate-950/60 to-pink-950/10 border border-pink-500/20 p-3 rounded-lg flex flex-col gap-2 text-left my-2.5 relative shadow-lg"
                >
                  <label className="text-[10px] font-bold text-slate-300 font-sans leading-tight">
                    ハイスコア記録達成！イニシャル3文字を入力してリーダーボードに登録してください
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="name-input"
                      type="text"
                      required
                      maxLength={3}
                      placeholder="YOU"
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value.toUpperCase())}
                      className="flex-1 bg-slate-950 border border-slate-700/60 rounded-lg px-4 py-1.5 font-orbitron font-black tracking-widest text-center text-pink-400 focus:outline-none focus:border-pink-400 uppercase text-xs animate-pulse"
                    />
                    <button
                      type="submit"
                      className="bg-pink-600 hover:bg-pink-500 text-white font-bold px-4 py-1.5 rounded-lg text-[9px] font-orbitron tracking-wider cursor-pointer border border-pink-400 transition-all shadow-[0_0_12px_rgba(236,72,153,0.3)]"
                    >
                      SAVE RECORD
                    </button>
                  </div>
                </form>
              ) : (
                <div id="results-registered" className="text-[10px] text-emerald-400 font-black tracking-wider border border-emerald-950 bg-emerald-950/20 px-4 py-1.5 rounded-lg my-2.5 animate-pulse">
                  ✓ RECORD LINKED TO CYBER LEADERBOARD SUCCESS!
                </div>
              )}

              {/* Play again Actions */}
              <button
                id="results-restart-btn"
                onClick={() => {
                  setScreen('SONG_SELECT');
                  sfx.playDon();
                }}
                className="flex items-center gap-1.5 px-5 py-2.5 bg-pink-600 hover:bg-pink-500 text-white font-black font-orbitron text-[10px] rounded-lg cursor-pointer border border-pink-400 shadow-[0_0_12px_rgba(236,72,153,0.3)] transition-all transform hover:scale-105 active:scale-95"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                CHOOSE ANOTHER STREAM (曲選択へ戻る)
              </button>

            </div>
          )}

        </div>

      </div>
    </div>
  );
}
