/* ==========================================================================
   Dreamy Birthday Website - Logic & Animations
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const wrapper = document.getElementById('cardWrapper');
  const closeBtn = document.getElementById('closeLetterBtn');
  const instructionText = document.getElementById('instructionText');
  const musicToggle = document.getElementById('musicToggle');
  const muteLine = document.getElementById('muteLine');

  // Audio Variables
  let audioCtx = null;
  let masterGain = null;
  let isMuted = true; // Start muted to respect autoplay, clicking will enable
  let melodyPlaying = false;
  let activeOscillators = [];
  let melodyTimeout = null;

  // Particle Settings
  const emojis = ['🎂', '🎀', '🎁', '🎈', '🌸', '✨', '🎉', '🧁', '💐'];
  let isOpened = false;

  // ==========================================================================
  // Interactive Envelope Animation Sequence
  // ==========================================================================

  function openEnvelope(e) {
    if (isOpened) return;
    
    // Prevent double triggers if clicking inner elements
    e.stopPropagation();
    isOpened = true;
    
    // 1. Trigger flap open, hide seal, slide out letter
    wrapper.classList.add('open');
    instructionText.classList.add('hidden');
    
    // 2. Play magical birthday melody & sound effects
    initAudio();
    if (!isMuted) {
      playBirthdaySong();
    }

    // 3. Spawn a spectacular birthday confetti burst from the center
    const rect = wrapper.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    spawnConfettiBurst(centerX, centerY, 15);

    // 4. Automatically transition to full-screen reading mode after slide-out
    setTimeout(() => {
      if (isOpened) {
        wrapper.classList.add('reading');
        document.body.classList.add('reading-active');
      }
    }, 1500); // Wait for open & slide out (1.4s total)
  }

  function closeEnvelope(e) {
    e.stopPropagation();
    isOpened = false;

    // Stop music if playing
    stopMelody();

    // 1. Zoom letter back down to envelope
    wrapper.classList.remove('reading');
    document.body.classList.remove('reading-active');

    // 2. Taps back in & closes flap after shrinking is done
    setTimeout(() => {
      if (!isOpened) {
        wrapper.classList.remove('open');
        instructionText.classList.remove('hidden');
        instructionText.innerText = "Open the envelope to read your letter";
      }
    }, 800); // Align with letter collapse transition (0.8s)
  }

  wrapper.addEventListener('click', openEnvelope);
  closeBtn.addEventListener('click', closeEnvelope);

  // ==========================================================================
  // Web Audio API Synthesizer (Dreamy Music Box)
  // ==========================================================================

  // Map Note Names to Frequencies
  const NOTES = {
    'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00, 
    'A4': 440.00, 'Bb4': 466.16, 'C5': 523.25, 'D5': 587.33, 'E5': 659.25, 
    'F5': 698.46
  };

  // Melody Sequence: [note, duration_in_beats, is_slur]
  const BIRTHDAY_MELODY = [
    ['C4', 0.5], ['C4', 0.5], ['D4', 1.0], ['C4', 1.0], ['F4', 1.0], ['E4', 2.0],
    ['C4', 0.5], ['C4', 0.5], ['D4', 1.0], ['C4', 1.0], ['G4', 1.0], ['F4', 2.0],
    ['C4', 0.5], ['C4', 0.5], ['C5', 1.0], ['A4', 1.0], ['F4', 1.0], ['E4', 1.0], ['D4', 2.0],
    ['Bb4', 0.5], ['Bb4', 0.5], ['A4', 1.0], ['F4', 1.0], ['G4', 1.0], ['F4', 2.0]
  ];

  function initAudio() {
    if (audioCtx) return;
    
    // Create Audio Context
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContextClass();
    
    // Create Master Gain
    masterGain = audioCtx.createGain();
    masterGain.gain.setValueAtTime(isMuted ? 0 : 0.8, audioCtx.currentTime);
    masterGain.connect(audioCtx.destination);
  }

  // Play a single music box tone
  function playTone(noteFreq, duration, startTime) {
    if (!audioCtx || isMuted) return;

    // Primary bell tone (triangle wave)
    const osc1 = audioCtx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(noteFreq, startTime);

    // Warm high overtone (sine wave at 2x freq for chime quality)
    const osc2 = audioCtx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(noteFreq * 2, startTime);

    // Volume Envelope Node
    const noteGain = audioCtx.createGain();
    noteGain.gain.setValueAtTime(0, startTime);
    // Instant attack for key pluck
    noteGain.gain.linearRampToValueAtTime(0.15, startTime + 0.01);
    // Slow exponential decay/release for sweet resonance
    noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration - 0.02);

    // Connect nodes
    osc1.connect(noteGain);
    osc2.connect(noteGain);
    noteGain.connect(masterGain);

    // Start & Stop
    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + duration);
    osc2.stop(startTime + duration);

    // Track active sound sources
    activeOscillators.push(osc1, osc2);
  }

  function playBirthdaySong() {
    if (melodyPlaying) stopMelody();
    if (isMuted) return;

    initAudio();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    melodyPlaying = true;
    musicToggle.classList.add('playing');

    const tempoBPM = 130;
    const beatDuration = 60 / tempoBPM; // Time per beat
    let timeCursor = audioCtx.currentTime + 0.1;

    BIRTHDAY_MELODY.forEach(([noteName, beats]) => {
      const freq = NOTES[noteName];
      // Slightly overlap notes for resonance
      const noteLength = beats * beatDuration * 1.5; 
      
      playTone(freq, noteLength, timeCursor);
      
      // Move time cursor forward by beat length
      timeCursor += beats * beatDuration;
    });

    // Reset playing state after song ends
    const totalDurationSeconds = BIRTHDAY_MELODY.reduce((acc, curr) => acc + curr[1], 0) * beatDuration;
    melodyTimeout = setTimeout(() => {
      melodyPlaying = false;
      musicToggle.classList.remove('playing');
    }, totalDurationSeconds * 1000 + 500);
  }

  function stopMelody() {
    clearTimeout(melodyTimeout);
    
    // Stop all playing oscillators
    activeOscillators.forEach(osc => {
      try {
        osc.stop();
      } catch (err) {
        // Source already stopped
      }
    });
    activeOscillators = [];
    melodyPlaying = false;
    musicToggle.classList.remove('playing');
  }

  // Handle Mute/Unmute toggle
  musicToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    isMuted = !isMuted;
    
    initAudio();
    
    if (isMuted) {
      // Mute active sound
      masterGain.gain.setValueAtTime(0, audioCtx.currentTime);
      musicToggle.classList.add('muted');
      stopMelody();
    } else {
      // Unmute & Play if card is currently open
      masterGain.gain.setValueAtTime(0.8, audioCtx.currentTime);
      musicToggle.classList.remove('muted');
      
      if (isOpened) {
        playBirthdaySong();
      }
    }
  });

  // ==========================================================================
  // Continuous Particle Engine (Emojis, Petals, Sparkles)
  // ==========================================================================

  // Container Elements
  const sparklesContainer = document.getElementById('sparkles');
  const emojisContainer = document.getElementById('emojis');
  const petalsContainer = document.getElementById('petals');

  // Spawn Floating Emojis continuously
  function createFloatingEmoji() {
    if (document.hidden) return; // Prevent tab background build-up
    
    const emojiElement = document.createElement('div');
    emojiElement.classList.add('floating-emoji');
    
    // Random Emoji
    emojiElement.innerText = emojis[Math.floor(Math.random() * emojis.length)];
    
    // Random Styles
    const leftVal = Math.random() * 100; // 0 to 100vw
    const duration = 10 + Math.random() * 8; // 10s to 18s
    const size = 1.5 + Math.random() * 1.5; // 1.5rem to 3rem
    const maxOpacity = 0.4 + Math.random() * 0.4;
    const drift = -150 + Math.random() * 300; // -150px to 150px
    const spin = (Math.random() > 0.5 ? 1 : -1) * (180 + Math.random() * 360); // degrees
    
    emojiElement.style.left = `${leftVal}vw`;
    emojiElement.style.setProperty('--duration', `${duration}s`);
    emojiElement.style.setProperty('--size', `${size}rem`);
    emojiElement.style.setProperty('--max-opacity', maxOpacity);
    emojiElement.style.setProperty('--drift', `${drift}px`);
    emojiElement.style.setProperty('--spin', `${spin}deg`);
    
    emojisContainer.appendChild(emojiElement);
    
    // Remove element on animation complete
    emojiElement.addEventListener('animationend', () => {
      emojiElement.remove();
    });
  }

  // Spawn Falling Cherry Blossom Petals continuously
  function createFallingPetal() {
    if (document.hidden) return;
    
    const petalElement = document.createElement('div');
    petalElement.classList.add('petal');
    
    // Random Styles
    const leftVal = Math.random() * 100; // 0 to 100vw
    const duration = 6 + Math.random() * 6; // 6s to 12s
    const size = 10 + Math.random() * 12; // 10px to 22px
    const drift = 50 + Math.random() * 120; // 50px to 170px drift to the right/left
    
    petalElement.style.left = `${leftVal}vw`;
    petalElement.style.setProperty('--duration', `${duration}s`);
    petalElement.style.setProperty('--size', `${size}px`);
    petalElement.style.setProperty('--drift', `${drift}px`);
    
    // Slightly randomize pink color tone per petal
    const hueShift = Math.floor(Math.random() * 15) - 7; // -7deg to +7deg
    petalElement.style.filter = `hue-rotate(${hueShift}deg)`;
    
    petalsContainer.appendChild(petalElement);
    
    petalElement.addEventListener('animationend', () => {
      petalElement.remove();
    });
  }

  // Twinkling background sparkles spawner
  function createSparkle() {
    if (document.hidden) return;
    if (sparklesContainer.children.length > 30) return; // Keep it light
    
    const sparkleElement = document.createElement('div');
    sparkleElement.classList.add('sparkle');
    
    // Random placement
    const topVal = Math.random() * 100;
    const leftVal = Math.random() * 100;
    const size = 3 + Math.random() * 6; // 3px to 9px
    const duration = 2 + Math.random() * 4; // 2s to 6s
    
    sparkleElement.style.top = `${topVal}vh`;
    sparkleElement.style.left = `${leftVal}vw`;
    sparkleElement.style.setProperty('--size', `${size}px`);
    sparkleElement.style.setProperty('--duration', `${duration}s`);
    
    sparklesContainer.appendChild(sparkleElement);
    
    sparkleElement.addEventListener('animationend', () => {
      sparkleElement.remove();
    });
  }

  // Exploding Confetti/Birthday burst (Triggered on click/open)
  function spawnConfettiBurst(x, y, count = 15) {
    const burstEmojis = ['🎈', '🎉', '✨', '🎂', '🎁', '🧁', '⭐', '🌸'];
    
    for (let i = 0; i < count; i++) {
      const particle = document.createElement('div');
      particle.classList.add('glowing-particle');
      particle.innerText = burstEmojis[Math.floor(Math.random() * burstEmojis.length)];
      
      // Start position (usually the click coordinate)
      particle.style.left = `${x}px`;
      particle.style.top = `${y}px`;
      
      // Explosion vector direction & distance
      const angle = Math.random() * Math.PI * 2;
      const velocity = 60 + Math.random() * 120; // slightly reduced for performance
      const tx = Math.cos(angle) * velocity;
      const ty = Math.sin(angle) * velocity;
      
      const scale = 0.8 + Math.random() * 0.8;
      const rot = -180 + Math.random() * 360;
      
      particle.style.setProperty('--tx', `${tx}px`);
      particle.style.setProperty('--ty', `${ty}px`);
      particle.style.setProperty('--scale', scale);
      particle.style.setProperty('--rot', `${rot}deg`);
      
      document.body.appendChild(particle);
      
      particle.addEventListener('animationend', () => {
        particle.remove();
      });
    }
  }

  // Click burst for clicking anywhere on the screen!
  document.body.addEventListener('click', (e) => {
    // Only spawn a small splash of 4 particles when clicking outside envelope
    if (!isOpened || (isOpened && !wrapper.contains(e.target))) {
      spawnConfettiBurst(e.clientX, e.clientY, 4);
    }
  });

  // Start spawning background elements (Optimized intervals for 60 FPS smooth rendering)
  setInterval(createFloatingEmoji, 2200); // was 1200ms
  setInterval(createFallingPetal, 900);   // was 450ms
  setInterval(createSparkle, 1200);       // was 600ms

  // Initialize pool of elements immediately (lightweight start)
  for (let i = 0; i < 4; i++) {
    setTimeout(createFloatingEmoji, Math.random() * 8000);
  }
  for (let i = 0; i < 8; i++) {
    setTimeout(createFallingPetal, Math.random() * 6000);
  }
  for (let i = 0; i < 12; i++) {
    createSparkle();
  }
});
