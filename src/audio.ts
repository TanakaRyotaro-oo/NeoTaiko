/**
 * Neo-Taiko Cyber-Synth Web Audio Sound Engine
 * Provides lag-free, highly responsive drum sound effects and
 * fully synchronized procedural electronic music tracks.
 */

import { Song, Note, DifficultyLevel } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private isMuted: boolean = false;
  
  // High-fidelity sound quality enhancers
  private delayNode: DelayNode | null = null;
  private feedbackGain: GainNode | null = null;
  private delayFilter: BiquadFilterNode | null = null;

  // Overdrive dynamic sequencer variable
  private isOverdriveActive: boolean = false;
  
  // Backing track sequencer variables
  private sequencerIntervalId: number | null = null;
  private songStartTime: number = 0;
  private currentSong: Song | null = null;
  private difficulty: DifficultyLevel = 'NORMAL';
  private scheduledStepIndex: number = 0;
  private lookaheadMs: number = 100; // how far ahead to schedule audio (ms)
  private scheduleIntervalMs: number = 40; // run scheduler frequently
  
  constructor() {
    // Lazy initialized on first click / keystroke
  }

  private init() {
    if (this.ctx) return;
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioContextClass();
      
      // Master Gain - Louder & more dynamic (default 0.90 instead of 0.65)
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.85, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      // SFX Gain - Sharp & prominent response
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(0.85, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);

      // BGM Gain - Deep and presence-rich
      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.setValueAtTime(0.65, this.ctx.currentTime);
      this.bgmGain.connect(this.masterGain);

      // --- ADVANCED AUDIO ROUTING: RETRO CYBER DELAY ENGINE ---
      // Adds absolute spatial depth and rich electronic vibes to the procedural music
      this.delayNode = this.ctx.createDelay(1.0);
      // Synchronized delay time (approx 180ms - 220ms depending on BPM)
      this.delayNode.delayTime.setValueAtTime(0.22, this.ctx.currentTime);

      this.feedbackGain = this.ctx.createGain();
      this.feedbackGain.gain.setValueAtTime(0.35, this.ctx.currentTime); // 35% feedback loop

      this.delayFilter = this.ctx.createBiquadFilter();
      this.delayFilter.type = 'bandpass';
      this.delayFilter.frequency.setValueAtTime(2200, this.ctx.currentTime);
      this.delayFilter.Q.setValueAtTime(0.8, this.ctx.currentTime);

      // Connect: BGM -> Delay Node -> Bandpass filter -> Feedback Gain -> Back to Delay (Feedback loop!)
      this.bgmGain.connect(this.delayNode);
      this.delayNode.connect(this.delayFilter);
      this.delayFilter.connect(this.feedbackGain);
      this.feedbackGain.connect(this.delayNode);

      // Connect delay signal output to Master Out
      this.feedbackGain.connect(this.masterGain);

    } catch (e) {
      console.error("Web Audio API not supported", e);
    }
  }

  public resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setMute(mute: boolean) {
    this.isMuted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(mute ? 0 : 0.85, this.ctx.currentTime);
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setVolumes(sfxVol: number, bgmVol: number) {
    this.resume();
    if (!this.ctx) return;
    if (this.sfxGain) this.sfxGain.gain.setValueAtTime(sfxVol * 1.2, this.ctx.currentTime);
    if (this.bgmGain) this.bgmGain.gain.setValueAtTime(bgmVol * 1.5, this.ctx.currentTime);
  }

  public setOverdrive(active: boolean) {
    this.isOverdriveActive = active;
    if (this.ctx && this.feedbackGain && this.delayNode) {
      const now = this.ctx.currentTime;
      if (active) {
        // Boost delay intensity & feedback volume on overdrive!
        this.feedbackGain.gain.exponentialRampToValueAtTime(0.55, now + 0.3);
        this.delayNode.delayTime.setValueAtTime(0.18, now); // hyper delay frequency shift
      } else {
        this.feedbackGain.gain.exponentialRampToValueAtTime(0.35, now + 0.5);
        this.delayNode.delayTime.setValueAtTime(0.22, now);
      }
    }
  }

  // --- RESPONSIVE SOUND EFFECTS ---

  /**
   * Play DON sound - Synthesized electronic deep kick/sub hit
   */
  public playDon() {
    this.resume();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;
    
    // Sub-bass sine boom - much louder and wider frequency sweep
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.22);
    
    gain.gain.setValueAtTime(1.4, now); // boost gain
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    
    // Add synth click transient details
    const clickOsc = this.ctx.createOscillator();
    const clickGain = this.ctx.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(500, now);
    clickOsc.frequency.exponentialRampToValueAtTime(90, now + 0.05);
    
    clickGain.gain.setValueAtTime(0.5, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    
    clickOsc.connect(clickGain);
    clickGain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.20);
    clickOsc.start(now);
    clickOsc.stop(now + 0.05);
  }

  /**
   * Play BIG DON sound - Heavy sub-bass with stereo widening / resonance
   */
  public playBigDon() {
    this.resume();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;
    
    // Deeper and heavier
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(110, now);
    osc1.frequency.exponentialRampToValueAtTime(25, now + 0.28);
    
    gain1.gain.setValueAtTime(1.0, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.30);
    
    // Distorted punch square wave
    const osc2 = this.ctx.createOscillator();
    const gain2 = this.ctx.createGain();
    osc2.type = 'triangle'; // triangle is milder but gives warm body
    osc2.frequency.setValueAtTime(200, now);
    osc2.frequency.exponentialRampToValueAtTime(50, now + 0.12);
    
    gain2.gain.setValueAtTime(0.6, now);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc1.connect(gain1);
    gain1.connect(this.sfxGain);
    osc2.connect(gain2);
    gain2.connect(this.sfxGain);

    osc1.start(now);
    osc1.stop(now + 0.30);
    osc2.start(now);
    osc2.stop(now + 0.12);
  }

  /**
   * Play KAT sound - Crisp retro metallic snare / synthetic hi-hat snap
   */
  public playKat() {
    this.resume();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;
    
    // High-pitched crystal transient
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(950, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.08);
    
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    // Procedural snap white noise
    const bufferSize = this.ctx.sampleRate * 0.06;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = buffer;
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(4500, now);
    filter.Q.setValueAtTime(2.0, now);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.35, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    noiseSource.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.sfxGain);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.09);
    noiseSource.start(now);
    noiseSource.stop(now + 0.06);
  }

  /**
   * Play BIG KAT sound - Dual metal crash snap
   */
  public playBigKat() {
    this.resume();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;
    
    // Intense frequency dual snap
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(250, now + 0.12);
    
    gain.gain.setValueAtTime(0.40, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    // Large cyber cymbal clap noise
    const bufferSize = this.ctx.sampleRate * 0.14;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    
    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = buffer;
    
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(6000, now);
    filter.Q.setValueAtTime(1.0, now);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.55, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    noiseSource.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.sfxGain);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + 0.13);
    noiseSource.start(now);
    noiseSource.stop(now + 0.14);
  }

  /**
   * Play PERFECT HIT chime
   */
  public playPerfectHit() {
    this.resume();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, now);
    osc.frequency.exponentialRampToValueAtTime(2000, now + 0.08);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /**
   * Play MISS sound (soft digital buzz)
   */
  public playMiss() {
    this.resume();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.linearRampToValueAtTime(90, now + 0.15);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  /**
   * Play level clear/Soul Gauge full reward jingle
   */
  public playJingleCleared() {
    this.resume();
    if (!this.ctx || !this.sfxGain || this.isMuted) return;

    const now = this.ctx.currentTime;
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C major arpeggio
    
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      
      gain.gain.setValueAtTime(0.15, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.25);
      
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.25);
    });
  }

  // --- SYNCHRONIZED SYNTH SEQUENCER ---

  /**
   * Generates Notes for songs procedurally list mapping with 100% mathematical grid sync.
   * By using identical stepDurationMs as the sequencer, notes will sync PERFECTLY to the BGM beats!
   */
  public generateSongNotes(songId: string, level: DifficultyLevel): Note[] {
    const notes: Note[] = [];
    let bpm = 110;
    let duration = 60; // default seconds
    
    if (songId === 'cyber_dash') {
      bpm = 110;
      duration = 60;
    } else if (songId === 'plasma_pulse') {
      bpm = 135;
      duration = 65;
    } else if (songId === 'synaptic_rave') {
      bpm = 165;
      duration = 70;
    }

    const stepDurationMs = (60 / bpm) * 1000 / 2; // Exact eighth-note duration in MS
    const startOffsetSteps = 16; // 8 beats / 2 measures intro, giving notes room to scroll on screen smoothly
    const startOffsetMs = startOffsetSteps * stepDurationMs; 
    const maxTimeMs = duration * 1000 - 2000;
    
    let time = startOffsetMs;
    let noteIdCounter = 0;

    // Seeds based on difficulty to keep patterns procedurally pre-defined
    const getPatternSeed = (idx: number) => {
      const x = Math.sin(idx * 735.13 + (level === 'EASY' ? 1 : level === 'NORMAL' ? 2 : 3));
      return (x - Math.floor(x)); // 0..1 pseudo-random
    };

    let stepIdx = 0;
    while (time < maxTimeMs) {
      const rand = getPatternSeed(stepIdx);
      const isDon = rand < 0.65; // Don density bias

      // Calculate perfect synchronized time slot directly linked to the sequencer steps!
      const currentSyncTime = startOffsetMs + (stepIdx * stepDurationMs);

      if (level === 'EASY') {
        // Simple sparse notes, strictly every 4 steps (quarter note) or 8 steps (half note)
        const densityThreshold = 0.50;
        if (stepIdx % 4 === 0 && getPatternSeed(stepIdx + 99) < densityThreshold) {
          notes.push({
            id: `${songId}_easy_${noteIdCounter++}`,
            time: currentSyncTime,
            type: isDon ? 'DON' : 'KAT',
            hit: false,
            hitQuality: null,
          });
        }
      } else if (level === 'NORMAL') {
        // Balanced intermediate layout (Eighth beats occasionally)
        if (stepIdx % 2 === 0 || (stepIdx % 1 === 0 && getPatternSeed(stepIdx + 45) < 0.32)) {
          const typeRand = getPatternSeed(stepIdx + 11);
          let itemType: 'DON' | 'KAT' | 'BIG_DON' | 'BIG_KAT' | 'DRUMROLL' = isDon ? 'DON' : 'KAT';
          
          if (typeRand > 0.92) {
            itemType = isDon ? 'BIG_DON' : 'BIG_KAT';
          } else if (typeRand > 0.85) {
            itemType = 'DRUMROLL';
          }

          const currentNote: Note = {
            id: `${songId}_norm_${noteIdCounter++}`,
            time: currentSyncTime,
            type: itemType,
            hit: false,
            hitQuality: null,
          };
          if (itemType === 'DRUMROLL') {
            // Drumroll duration also perfectly snaps to steps!
            const rollLengthSteps = 3 + Math.floor(getPatternSeed(stepIdx + 7) * 4); // 3 to 6 steps of eighths
            currentNote.duration = rollLengthSteps * stepDurationMs; 
            currentNote.drumrollHits = 0;
          }
          notes.push(currentNote);
        }
      } else {
        // HARD / VANGUARD (polyrhythms, syncopated triplets, sixteenth streams!)
        const spawnChance = stepIdx % 2 === 0 ? 0.82 : 0.45;
        if (getPatternSeed(stepIdx + 203) < spawnChance) {
          const typeRand = getPatternSeed(stepIdx + 63);
          let itemType: 'DON' | 'KAT' | 'BIG_DON' | 'BIG_KAT' | 'DRUMROLL' = isDon ? 'DON' : 'KAT';
          
          if (typeRand > 0.85) {
            itemType = isDon ? 'BIG_DON' : 'BIG_KAT';
          } else if (typeRand > 0.77 && stepIdx % 4 === 0) {
            itemType = 'DRUMROLL';
          }

          const currentNote: Note = {
            id: `${songId}_hard_${noteIdCounter++}`,
            time: currentSyncTime,
            type: itemType,
            hit: false,
            hitQuality: null,
          };
          if (itemType === 'DRUMROLL') {
            const rollLengthSteps = 4 + Math.floor(getPatternSeed(stepIdx + 3) * 6); // 4 to 9 steps of eighths
            currentNote.duration = rollLengthSteps * stepDurationMs;
            currentNote.drumrollHits = 0;
          }
          notes.push(currentNote);
        }
        
        // Sixteenth stream bursts (occurs strictly at the prompt midpoint between 8th steps for rhythm integrity!)
        if (getPatternSeed(stepIdx + 111) > 0.82) {
          const extraTime = currentSyncTime + stepDurationMs * 0.5; // Offset by exactly 16th note!
          if (extraTime < maxTimeMs) {
            notes.push({
              id: `${songId}_hard_x_${noteIdCounter++}`,
              time: extraTime,
              type: getPatternSeed(stepIdx + 77) > 0.5 ? 'DON' : 'KAT',
              hit: false,
              hitQuality: null,
            });
          }
        }
      }
      time = currentSyncTime;
      stepIdx++;
    }

    return notes;
  }

  /**
   * Starts fully automated synthesizer song playback linked to visual notes list clock!
   */
  public startSongSequencer(song: Song, level: DifficultyLevel) {
    this.resume();
    this.stopSongSequencer();

    // Reset overdrive variables
    this.isOverdriveActive = false;
    this.setOverdrive(false);

    this.currentSong = song;
    this.difficulty = level;
    this.scheduledStepIndex = 0;
    this.songStartTime = Date.now();

    const bpm = song.bpm;
    // Step is an 8th note!
    const stepDurationMs = (60 / bpm) * 1000 / 2;

    const runScheduler = () => {
      if (!this.ctx || !this.bgmGain || this.isMuted) return;
      const elapsedTimeMs = Date.now() - this.songStartTime;
      
      // Lookahead window in milliseconds
      const lookaheadLimit = elapsedTimeMs + this.lookaheadMs;

      // Schedule any steps that fall into this window
      while (this.scheduledStepIndex * stepDurationMs < lookaheadLimit) {
        const stepTimeMs = this.scheduledStepIndex * stepDurationMs;
        const audioScheduleTime = this.ctx.currentTime + (stepTimeMs - elapsedTimeMs) / 1000;

        // Skip scheduling if it's already in the past
        if (audioScheduleTime > this.ctx.currentTime) {
          this.synthesizeSongStep(this.scheduledStepIndex, audioScheduleTime, bpm);
        }
        this.scheduledStepIndex++;
      }
    };

    // Run scheduler immediately and set interval
    runScheduler();
    this.sequencerIntervalId = window.setInterval(runScheduler, this.scheduleIntervalMs);
  }

  /**
   * Stops sequencer activity
   */
  public stopSongSequencer() {
    if (this.sequencerIntervalId) {
      clearInterval(this.sequencerIntervalId);
      this.sequencerIntervalId = null;
    }
    this.currentSong = null;
  }

  /**
   * Synthesizes cyber backing music track beats on-the-fly (Drums, Arpeggiator, and Bass)!
   */
  private synthesizeSongStep(step: number, schedTime: number, bpm: number) {
    if (!this.ctx || !this.bgmGain) return;

    // Chord progression sequences based on songId
    let chordProgression = [0, 0, 0, 0]; // roots relative offsets
    let soundType: 'sawtooth' | 'triangle' | 'sine' = 'triangle';
    
    if (this.currentSong?.id === 'cyber_dash') {
      chordProgression = [220, 261.63, 293.66, 329.63]; // A, C, D, E (Am driving rock synth)
      soundType = 'triangle';
    } else if (this.currentSong?.id === 'plasma_pulse') {
      chordProgression = [196.00, 246.94, 220.00, 164.81]; // G, B, A, E (Swell electro techno)
      soundType = 'sine';
    } else {
      // synaptic_rave (Acid-trance rave aggressive)
      chordProgression = [146.83, 164.81, 130.81, 110.00]; // D, E, C, A
      soundType = 'sawtooth';
    }

    const chordLength = 16; // Chords rotate every 16 eighth steps (8 beats)
    const activeChordIdx = Math.floor(step / chordLength) % chordProgression.length;
    const baseFreq = chordProgression[activeChordIdx];

    // --- CYBER OVERDRIVE MODE MUSIC DIVERGED EVOLUTION ---
    const isOverdrive = this.isOverdriveActive;

    // --- INSTRUMENT 1: CYBER SYNTH BASS LINE (Steady rhythm driving) ---
    const bassTempoDiv = 2; // runs eighth notes
    if (step % bassTempoDiv === 0) {
      // Sub oscillator for deep cabinet buzz
      const subOsc = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      
      subOsc.type = isOverdrive ? 'sawtooth' : soundType;
      
      // Synthesize rhythmic driving octave shifts or roots
      let octaveShift = (step % 4 === 1) ? 2 : 1;
      if (isOverdrive) {
        octaveShift = (step % 2 === 0) ? 1.5 : 1;
      }
      
      subOsc.frequency.setValueAtTime((baseFreq / 2) * octaveShift, schedTime);
      
      // Overdrive filter movement (acid bass sweep!)
      const acidFilter = this.ctx.createBiquadFilter();
      acidFilter.type = 'lowpass';
      if (isOverdrive) {
        acidFilter.frequency.setValueAtTime(400, schedTime);
        acidFilter.frequency.exponentialRampToValueAtTime(1400, schedTime + 0.12);
        acidFilter.Q.setValueAtTime(8, schedTime); // massive acid resonance
      } else {
        acidFilter.frequency.setValueAtTime(1000, schedTime);
        acidFilter.Q.setValueAtTime(1, schedTime);
      }

      // 3.5x louder (0.38 - 0.48 instead of 0.12)
      const bassVol = isOverdrive ? 0.48 : 0.38;
      subGain.gain.setValueAtTime(bassVol, schedTime);
      subGain.gain.exponentialRampToValueAtTime(0.001, schedTime + 0.16);
      
      subOsc.connect(acidFilter);
      acidFilter.connect(subGain);
      subGain.connect(this.bgmGain);
      
      subOsc.start(schedTime);
      subOsc.stop(schedTime + 0.16);
    }

    // --- INSTRUMENT 2: HI-HAT METRONOME & SNARE ---
    // Hi-hat on offbeats, OR double speed elements when overdrive active!
    const isHatStep = isOverdrive ? (step % 1 === 0) : (step % 2 === 1);
    if (isHatStep) {
      const hiHatBufLen = this.ctx.sampleRate * 0.035;
      const hiHatBuf = this.ctx.createBuffer(1, hiHatBufLen, this.ctx.sampleRate);
      const channel = hiHatBuf.getChannelData(0);
      for (let i = 0; i < hiHatBufLen; i++) {
        channel[i] = Math.random() * 2 - 1;
      }
      
      const src = this.ctx.createBufferSource();
      src.buffer = hiHatBuf;
      
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(isOverdrive ? 10000 : 8000, schedTime);
      
      const gain = this.ctx.createGain();
      // Louder hats (0.07 / 0.04 instead of 0.035 / 0.015)
      const hatVolume = (step % 4 === 3) ? 0.07 : 0.04;
      gain.gain.setValueAtTime(isOverdrive ? hatVolume * 0.8 : hatVolume, schedTime);
      gain.gain.exponentialRampToValueAtTime(0.001, schedTime + 0.035);
      
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.bgmGain);
      src.start(schedTime);
      src.stop(schedTime + 0.035);
    }

    // Snare clap on beats 2 and 4 (step indices 4, 12, etc.)
    if (step % 8 === 4) {
      // White noise mixed with high triangle tone
      const snareBufLen = this.ctx.sampleRate * 0.12;
      const snareBuf = this.ctx.createBuffer(1, snareBufLen, this.ctx.sampleRate);
      const channel = snareBuf.getChannelData(0);
      for (let i = 0; i < snareBufLen; i++) {
        channel[i] = Math.random() * 2 - 1;
      }
      
      const src = this.ctx.createBufferSource();
      src.buffer = snareBuf;
      
      const bpFilter = this.ctx.createBiquadFilter();
      bpFilter.type = 'bandpass';
      bpFilter.frequency.setValueAtTime(isOverdrive ? 1600 : 1200, schedTime);
      
      const noiseGain = this.ctx.createGain();
      // Massive snare snap (0.24 instead of 0.045)
      noiseGain.gain.setValueAtTime(0.24, schedTime);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, schedTime + 0.11);
      
      src.connect(bpFilter);
      bpFilter.connect(noiseGain);
      noiseGain.connect(this.bgmGain);
      src.start(schedTime);
      src.stop(schedTime + 0.12);

      // Snare ring oscillator
      const ringOsc = this.ctx.createOscillator();
      const ringGain = this.ctx.createGain();
      ringOsc.type = 'sine';
      ringOsc.frequency.setValueAtTime(180, schedTime);
      // Snare ring volume raised (0.16 instead of 0.03)
      ringGain.gain.setValueAtTime(0.16, schedTime);
      ringGain.gain.exponentialRampToValueAtTime(0.001, schedTime + 0.09);
      ringOsc.connect(ringGain);
      ringGain.connect(this.bgmGain);
      ringOsc.start(schedTime);
      ringOsc.stop(schedTime + 0.09);
    }

    // Kick backing (low boom) on beat 1 and 3 (step index 0, 8), 
    // OR 4-to-the-floor (steady beats 0, 2, 4, 6) when overdrive active!
    const isKickStep = isOverdrive ? (step % 2 === 0) : (step % 8 === 0 || step % 8 === 4);
    if (isKickStep) {
      const kickOsc = this.ctx.createOscillator();
      const kickGain = this.ctx.createGain();
      kickOsc.type = 'sine';
      kickOsc.frequency.setValueAtTime(120, schedTime);
      kickOsc.frequency.exponentialRampToValueAtTime(45, schedTime + 0.16);
      
      // Kick Volume massive (0.35 instead of 0.08)
      kickGain.gain.setValueAtTime(0.35, schedTime);
      kickGain.gain.exponentialRampToValueAtTime(0.001, schedTime + 0.16);
      
      // Kick punch sub overlay
      const punchOsc = this.ctx.createOscillator();
      const punchGain = this.ctx.createGain();
      punchOsc.type = 'triangle';
      punchOsc.frequency.setValueAtTime(180, schedTime);
      punchOsc.frequency.exponentialRampToValueAtTime(80, schedTime + 0.04);
      punchGain.gain.setValueAtTime(0.15, schedTime);
      punchGain.gain.exponentialRampToValueAtTime(0.001, schedTime + 0.04);

      punchOsc.connect(punchGain);
      punchGain.connect(this.bgmGain);

      kickOsc.connect(kickGain);
      kickGain.connect(this.bgmGain);

      punchOsc.start(schedTime);
      punchOsc.stop(schedTime + 0.04);
      kickOsc.start(schedTime);
      kickOsc.stop(schedTime + 0.16);
    }

    // --- INSTRUMENT 3: CYBER MELODY ARPEGGIATOR (Retro futuristic lead sparks) ---
    // Play melody notes on specific step rhythms, with hyper speed cascade on overdrive!
    const melodyPattern = [1, 0, 1, 0, 1, 1, 0, 1]; // rhythmic gating
    const gateIndex = step % melodyPattern.length;
    if ((melodyPattern[gateIndex] === 1 && step % 4 !== 0) || isOverdrive) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      // Bright cyberpunk sawtooth/square wave on overdrive!
      osc.type = isOverdrive ? 'sawtooth' : 'sine';
      
      // Choose arpeggiation note based on step index (pentatonic feel)
      const pentatonicMultipliers = isOverdrive ? [1, 1.25, 1.5, 1.66, 1.875, 2.0, 2.5] : [1, 1.2, 1.33, 1.5, 1.8, 2.0];
      const scaleDegree = (step * 3 + gateIndex) % pentatonicMultipliers.length;
      
      // Hyper transpose up on Overdrive for beautiful trance sparkle
      const octaveMultiplier = isOverdrive ? 4.0 : 2.0;
      const targetFreq = baseFreq * pentatonicMultipliers[scaleDegree] * octaveMultiplier;
      
      osc.frequency.setValueAtTime(targetFreq, schedTime);
      
      // Add dynamic vibrant vibrato
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(isOverdrive ? 16 : 12, schedTime);
      lfoGain.gain.setValueAtTime(isOverdrive ? 15 : 6, schedTime); // wobbles pitch slightly
      
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      
      // Melody Volume loud (0.16 instead of 0.035)
      const leadVol = isOverdrive ? 0.12 : 0.16;
      gain.gain.setValueAtTime(leadVol, schedTime);
      gain.gain.exponentialRampToValueAtTime(0.001, schedTime + 0.22);
      
      osc.connect(gain);
      gain.connect(this.bgmGain);
      
      lfo.start(schedTime);
      osc.start(schedTime);
      
      lfo.stop(schedTime + 0.22);
      osc.stop(schedTime + 0.22);
    }
  }
}

export const sfx = new SoundEngine();
export default sfx;
