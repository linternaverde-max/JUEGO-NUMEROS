// ==========================================
// CONTROLADOR DE AUDIO (Sintetizador Web Audio API)
// ==========================================
class SoundController {
  constructor() {
    this.audioCtx = null;
    this.enabled = localStorage.getItem('sound_enabled') !== 'false';
  }

  init() {
    if (!this.audioCtx) {
      this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  toggle() {
    this.enabled = !this.enabled;
    localStorage.setItem('sound_enabled', this.enabled);
    return this.enabled;
  }

  playClick() {
    if (!this.enabled) return;
    this.init();
    
    const ctx = this.audioCtx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(650, ctx.currentTime);
    
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  }

  playSuccess() {
    if (!this.enabled) return;
    this.init();
    
    const ctx = this.audioCtx;
    const now = ctx.currentTime;
    
    const playNote = (freq, startTime, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);
      
      gain.gain.setValueAtTime(0.12, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      
      osc.start(startTime);
      osc.stop(startTime + duration);
    };

    // Arpegio mayor ascendente
    playNote(523.25, now, 0.15);        // C5
    playNote(659.25, now + 0.08, 0.15);  // E5
    playNote(783.99, now + 0.16, 0.15);  // G5
    playNote(1046.50, now + 0.24, 0.35); // C6
  }

  playFail() {
    if (!this.enabled) return;
    this.init();
    
    const ctx = this.audioCtx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(90, ctx.currentTime + 0.25);
    
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  }

  playClue() {
    if (!this.enabled) return;
    this.init();
    
    const ctx = this.audioCtx;
    const now = ctx.currentTime;
    
    const playNote = (freq, startTime, duration) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);
      
      gain.gain.setValueAtTime(0.06, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      
      osc.start(startTime);
      osc.stop(startTime + duration);
    };

    // Efecto brillante
    playNote(880, now, 0.1);
    playNote(1320, now + 0.06, 0.15);
  }
}

const sounds = new SoundController();

// ==========================================
// MOTOR DE CONFETI EN CANVAS
// ==========================================
class ConfettiEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.animationId = null;
    this.colors = ['#00f0ff', '#ff007f', '#9d4edd', '#39ff14', '#fff01f', '#ff5e00'];
    
    window.addEventListener('resize', () => this.resizeCanvas());
    this.resizeCanvas();
  }

  resizeCanvas() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  spawn() {
    this.particles = [];
    const count = 120;
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: Math.random() * this.canvas.width,
        y: Math.random() * this.canvas.height - this.canvas.height, // Spawn above screen
        size: Math.random() * 8 + 4,
        color: this.colors[Math.floor(Math.random() * this.colors.length)],
        speedX: Math.random() * 4 - 2,
        speedY: Math.random() * 6 + 4,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: Math.random() * 0.1 - 0.05
      });
    }
  }

  start() {
    this.spawn();
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
    }
    this.loop();
  }

  stop() {
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  loop() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    let active = false;

    this.particles.forEach(p => {
      p.y += p.speedY;
      p.x += p.speedX;
      p.rotation += p.rotationSpeed;

      if (p.y < this.canvas.height) {
        active = true;
      }

      this.ctx.save();
      this.ctx.translate(p.x, p.y);
      this.ctx.rotate(p.rotation);
      this.ctx.fillStyle = p.color;
      this.ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      this.ctx.restore();
    });

    if (active) {
      this.animationId = requestAnimationFrame(() => this.loop());
    }
  }
}

// ==========================================
// ESTADO Y LÓGICA PRINCIPAL DEL JUEGO
// ==========================================
const GAME_MODES = {
  CLASSIC: 'classic',
  TEMP: 'temp',
  CODE: 'code'
};

const DIFFICULTY_SETTINGS = {
  easy: { min: 1, max: 50 },
  medium: { min: 1, max: 100 },
  hard: { min: 1, max: 500 },
  expert: { min: 1, max: 1000 }
};

let gameState = {
  mode: GAME_MODES.CLASSIC,
  difficulty: 'medium',
  minVal: 1,
  maxVal: 100,
  secretNumber: null,  // Usado en clásico y temperatura
  secretCode: [],      // Usado en modo código (4 dígitos distintos)
  attempts: 0,
  hintPoints: 100,
  history: [],
  isWon: false,
  unlockedHints: {
    parity: false,
    range: false,
    multiple: false,
    sum: false
  }
};

// Estadísticas persistidas en LocalStorage
let gameStats = {
  classic: { wins: 0, totalAttempts: 0, bestScore: null },
  temp: { wins: 0, totalAttempts: 0, bestScore: null },
  code: { wins: 0, totalAttempts: 0, bestScore: null },
  streak: 0
};

// Cargar estadísticas
function loadStats() {
  const saved = localStorage.getItem('neon_guess_stats');
  if (saved) {
    try {
      gameStats = JSON.parse(saved);
    } catch (e) {
      console.error("Error al cargar estadísticas", e);
    }
  }
}

function saveStats() {
  localStorage.setItem('neon_guess_stats', JSON.stringify(gameStats));
}

// Inicializar elementos DOM
let confetti = null;

// Elementos DOM del Juego
const elements = {
  btnModeClassic: document.getElementById('btn-mode-classic'),
  btnModeTemp: document.getElementById('btn-mode-temp'),
  btnModeCode: document.getElementById('btn-mode-code'),
  
  rangeInfoText: document.getElementById('range-info-text'),
  minRangeSpan: document.getElementById('min-range'),
  maxRangeSpan: document.getElementById('max-range'),
  difficultyWrapper: document.getElementById('difficulty-wrapper'),
  selectDifficulty: document.getElementById('select-difficulty'),
  
  singleInputContainer: document.getElementById('single-input-container'),
  inputGuess: document.getElementById('input-guess'),
  btnSubmitGuess: document.getElementById('btn-submit-guess'),
  
  digitInputContainer: document.getElementById('digit-input-container'),
  digitInputsGroup: document.getElementById('digit-inputs-group'),
  digitBoxes: document.querySelectorAll('.digit-box'),
  btnSubmitCode: document.getElementById('btn-submit-code'),
  
  visualTempContainer: document.getElementById('visual-temp-container'),
  thermometerBar: document.getElementById('thermometer-bar'),
  thermometerLabel: document.getElementById('thermometer-label'),
  
  btnSound: document.getElementById('btn-sound'),
  soundIcon: document.getElementById('sound-icon'),
  btnRestart: document.getElementById('btn-restart'),
  btnHelp: document.getElementById('btn-help'),
  
  hintBubbleMain: document.getElementById('hint-bubble-main'),
  hintIcon: document.getElementById('hint-icon'),
  hintTitleText: document.getElementById('hint-title-text'),
  hintBodyText: document.getElementById('hint-body-text'),
  
  extraHintsPanel: document.getElementById('extra-hints-panel'),
  hintPointsBadge: document.getElementById('hint-points-badge'),
  btnHintParity: document.getElementById('btn-hint-parity'),
  btnHintRange: document.getElementById('btn-hint-range'),
  btnHintMultiple: document.getElementById('btn-hint-multiple'),
  btnHintSum: document.getElementById('btn-hint-sum'),
  
  statsWins: document.getElementById('stats-wins'),
  statsStreak: document.getElementById('stats-streak'),
  statsAvgAttempts: document.getElementById('stats-avg-attempts'),
  statsBestScore: document.getElementById('stats-best-score'),
  
  attemptsBadge: document.getElementById('attempts-badge'),
  historyItemsList: document.getElementById('history-items-list'),
  historyEmptyState: document.getElementById('history-empty-state'),
  
  victoryOverlay: document.getElementById('victory-overlay'),
  victoryTitle: document.getElementById('victory-title'),
  victorySubtitle: document.getElementById('victory-subtitle'),
  victorySecretReveal: document.getElementById('victory-secret-reveal'),
  victoryAttemptsVal: document.getElementById('victory-attempts-val'),
  victoryScoreVal: document.getElementById('victory-score-val'),
  btnVictoryRestart: document.getElementById('btn-victory-restart'),
  
  helpOverlay: document.getElementById('help-overlay'),
  btnCloseHelp: document.getElementById('btn-close-help')
};

// ==========================================
// INICIALIZACIÓN Y CONFIGURACIÓN DEL JUEGO
// ==========================================
window.addEventListener('DOMContentLoaded', () => {
  confetti = new ConfettiEngine('confetti-canvas');
  loadStats();
  initAudioUI();
  setupEventListeners();
  initGame();
  updateStatsUI();
});

function initAudioUI() {
  if (sounds.enabled) {
    elements.soundIcon.className = 'bi bi-volume-up-fill';
    elements.btnSound.classList.remove('active');
  } else {
    elements.soundIcon.className = 'bi bi-volume-mute-fill';
    elements.btnSound.classList.add('active');
  }
}

function setupEventListeners() {
  // Modos de Juego
  elements.btnModeClassic.addEventListener('click', () => switchMode(GAME_MODES.CLASSIC));
  elements.btnModeTemp.addEventListener('click', () => switchMode(GAME_MODES.TEMP));
  elements.btnModeCode.addEventListener('click', () => switchMode(GAME_MODES.CODE));

  // Dificultad
  elements.selectDifficulty.addEventListener('change', (e) => {
    sounds.playClick();
    gameState.difficulty = e.target.value;
    initGame();
  });

  // Envíos de Intentos
  elements.btnSubmitGuess.addEventListener('click', submitSingleGuess);
  elements.inputGuess.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitSingleGuess();
  });

  elements.btnSubmitCode.addEventListener('click', submitCodeGuess);

  // Manejo de inputs del Código 4D
  elements.digitBoxes.forEach((box, index) => {
    box.addEventListener('input', (e) => {
      // Filtrar caracteres no numéricos
      box.value = box.value.replace(/[^0-9]/g, '');
      
      if (box.value.length === 1 && index < elements.digitBoxes.length - 1) {
        elements.digitBoxes[index + 1].focus();
      }
    });

    box.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && box.value.length === 0 && index > 0) {
        elements.digitBoxes[index - 1].focus();
      }
      if (e.key === 'Enter') {
        submitCodeGuess();
      }
    });
  });

  // Pistas Desbloqueables
  elements.btnHintParity.addEventListener('click', unlockParityHint);
  elements.btnHintRange.addEventListener('click', unlockRangeHint);
  elements.btnHintMultiple.addEventListener('click', unlockMultipleHint);
  elements.btnHintSum.addEventListener('click', unlockSumHint);

  // Controles
  elements.btnSound.addEventListener('click', () => {
    const isEnabled = sounds.toggle();
    initAudioUI();
    if (isEnabled) {
      sounds.playClick();
    }
  });

  elements.btnRestart.addEventListener('click', () => {
    sounds.playClick();
    initGame();
  });

  elements.btnHelp.addEventListener('click', () => {
    sounds.playClick();
    elements.helpOverlay.classList.add('active');
  });

  elements.btnCloseHelp.addEventListener('click', () => {
    sounds.playClick();
    elements.helpOverlay.classList.remove('active');
  });

  elements.btnVictoryRestart.addEventListener('click', () => {
    sounds.playClick();
    elements.victoryOverlay.classList.remove('active');
    confetti.stop();
    initGame();
  });
}

// Cambiar de Modo de Juego
function switchMode(newMode) {
  if (gameState.mode === newMode) return;
  sounds.playClick();
  
  elements.btnModeClassic.classList.toggle('active', newMode === GAME_MODES.CLASSIC);
  elements.btnModeTemp.classList.toggle('active', newMode === GAME_MODES.TEMP);
  elements.btnModeCode.classList.toggle('active', newMode === GAME_MODES.CODE);

  gameState.mode = newMode;
  
  // Mostrar / Ocultar controles correspondientes
  if (newMode === GAME_MODES.CODE) {
    elements.singleInputContainer.style.display = 'none';
    elements.digitInputContainer.style.display = 'flex';
    elements.rangeInfoText.innerHTML = 'Código Secreto: <span style="color: var(--neon-cyan);">4 dígitos únicos (0-9)</span>';
    elements.difficultyWrapper.style.visibility = 'hidden';
    elements.visualTempContainer.style.display = 'none';
  } else {
    elements.singleInputContainer.style.display = 'flex';
    elements.digitInputContainer.style.display = 'none';
    elements.difficultyWrapper.style.visibility = 'visible';
    
    if (newMode === GAME_MODES.TEMP) {
      elements.visualTempContainer.style.display = 'flex';
    } else {
      elements.visualTempContainer.style.display = 'none';
    }
  }

  initGame();
  updateStatsUI();
}

// Iniciar Partida Completa
function initGame() {
  const diffSetting = DIFFICULTY_SETTINGS[gameState.difficulty];
  gameState.minVal = diffSetting.min;
  gameState.maxVal = diffSetting.max;

  // Actualizar UI del rango
  if (gameState.mode !== GAME_MODES.CODE) {
    elements.minRangeSpan.textContent = gameState.minVal;
    elements.maxRangeSpan.textContent = gameState.maxVal;
    elements.rangeInfoText.innerHTML = `Rango actual: <span id="min-range">${gameState.minVal}</span> al <span id="max-range">${gameState.maxVal}</span>`;
    
    // Configurar el input numérico
    elements.inputGuess.min = gameState.minVal;
    elements.inputGuess.max = gameState.maxVal;
    elements.inputGuess.placeholder = "?";
    elements.inputGuess.value = "";
    elements.inputGuess.focus();
    
    // Generar número aleatorio
    gameState.secretNumber = Math.floor(Math.random() * (gameState.maxVal - gameState.minVal + 1)) + gameState.minVal;
  } else {
    // Modo Código: Generar 4 dígitos únicos aleatorios
    const digits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
    gameState.secretCode = [];
    for (let i = 0; i < 4; i++) {
      const idx = Math.floor(Math.random() * digits.length);
      gameState.secretCode.push(digits.splice(idx, 1)[0]);
    }
    
    // Limpiar cajas de dígitos
    elements.digitBoxes.forEach(box => box.value = "");
    elements.digitBoxes[0].focus();
  }

  // Reiniciar estado
  gameState.attempts = 0;
  gameState.hintPoints = 100;
  gameState.history = [];
  gameState.isWon = false;
  gameState.unlockedHints = {
    parity: false,
    range: false,
    multiple: false,
    sum: false
  };

  // Restablecer termómetro
  resetThermometer();

  // Actualizar UI de Pistas
  elements.hintPointsBadge.textContent = `Puntos: ${gameState.hintPoints}`;
  enableHintButtons();

  // Limpiar burbuja de pista
  elements.hintIcon.className = 'bi bi-terminal';
  elements.hintIcon.style.color = 'var(--neon-purple)';
  elements.hintTitleText.textContent = 'SISTEMA INICIADO';
  elements.hintTitleText.style.color = 'var(--text-primary)';
  
  if (gameState.mode === GAME_MODES.CLASSIC) {
    elements.hintBodyText.textContent = `Adivina el número entre ${gameState.minVal} y ${gameState.maxVal}. ¡El sistema te dirá si es mayor o menor!`;
  } else if (gameState.mode === GAME_MODES.TEMP) {
    elements.hintBodyText.textContent = `Adivina el número. Te daremos pistas de temperatura según tu cercanía. ¡Presta atención al termómetro!`;
  } else {
    elements.hintBodyText.textContent = `Adivina la clave secreta de 4 dígitos únicos. Las Fijas son dígitos correctos en la posición correcta, y las Picas en la posición errónea.`;
  }

  // Limpiar historial en pantalla
  elements.historyItemsList.innerHTML = '';
  elements.historyEmptyState.style.display = 'flex';
  elements.historyItemsList.appendChild(elements.historyEmptyState);
  elements.attemptsBadge.textContent = `Intentos: 0`;

  confetti.stop();
}

function resetThermometer() {
  elements.thermometerBar.style.width = '0%';
  elements.thermometerLabel.textContent = '¿Frío o Caliente?';
  elements.thermometerLabel.style.color = 'var(--text-secondary)';
}

// ==========================================
// RECEPCIÓN DE INTENTOS
// ==========================================

// Procesar Intento: Clásico y Temperatura
function submitSingleGuess() {
  if (gameState.isWon) return;

  const rawVal = elements.inputGuess.value;
  if (rawVal === '') {
    triggerInputShake(elements.inputGuess);
    return;
  }

  const guess = parseInt(rawVal, 10);

  // Validaciones
  if (isNaN(guess) || guess < gameState.minVal || guess > gameState.maxVal) {
    sounds.playFail();
    triggerInputShake(elements.inputGuess);
    alert(`Por favor ingresa un número válido entre ${gameState.minVal} y ${gameState.maxVal}.`);
    return;
  }

  sounds.playClick();
  gameState.attempts++;
  elements.attemptsBadge.textContent = `Intentos: ${gameState.attempts}`;

  // Eliminar estado vacío de historial
  if (gameState.attempts === 1) {
    elements.historyEmptyState.style.display = 'none';
  }

  if (gameState.mode === GAME_MODES.CLASSIC) {
    processClassicGuess(guess);
  } else if (gameState.mode === GAME_MODES.TEMP) {
    processTempGuess(guess);
  }

  // Limpiar y enfocar input
  elements.inputGuess.value = '';
  elements.inputGuess.focus();
}

// Procesar Intento: Código 4D
function submitCodeGuess() {
  if (gameState.isWon) return;

  // Recoger los 4 dígitos
  const codeGuess = [];
  let complete = true;
  
  elements.digitBoxes.forEach(box => {
    if (box.value === '') {
      complete = false;
      triggerInputShake(box);
    } else {
      codeGuess.push(parseInt(box.value, 10));
    }
  });

  if (!complete) {
    sounds.playFail();
    return;
  }

  sounds.playClick();
  gameState.attempts++;
  elements.attemptsBadge.textContent = `Intentos: ${gameState.attempts}`;

  if (gameState.attempts === 1) {
    elements.historyEmptyState.style.display = 'none';
  }

  processCodeGuess(codeGuess);
  
  // Limpiar y enfocar primer campo
  elements.digitBoxes.forEach(box => box.value = '');
  elements.digitBoxes[0].focus();
}

// Sacudir input en caso de error
function triggerInputShake(el) {
  el.classList.add('shake');
  setTimeout(() => el.classList.remove('shake'), 400);
}

// ==========================================
// REGLAS DE NEGOCIO Y CÁLCULOS POR MODO
// ==========================================

// Modo Clásico
function processClassicGuess(guess) {
  let result = '';
  let badgeClass = '';
  let badgeText = '';

  if (guess === gameState.secretNumber) {
    badgeClass = 'badge-exact';
    badgeText = '¡Correcto!';
    triggerVictory();
  } else if (guess < gameState.secretNumber) {
    badgeClass = 'badge-higher';
    badgeText = 'Mayor';
    result = `El número secreto es MÁS GRANDE que ${guess}.`;
    updateHintBubble('BIEN INTENTADO', result, 'bi-arrow-up-circle-fill', 'var(--neon-orange)');
    sounds.playClue();
  } else {
    badgeClass = 'badge-lower';
    badgeText = 'Menor';
    result = `El número secreto es MÁS PEQUEÑO que ${guess}.`;
    updateHintBubble('BIEN INTENTADO', result, 'bi-arrow-down-circle-fill', 'var(--neon-cyan)');
    sounds.playClue();
  }

  addHistoryItem(guess, `<span class="history-badge ${badgeClass}">${badgeText}</span>`);
}

// Modo Temperatura (Frío / Caliente)
function processTempGuess(guess) {
  const diff = Math.abs(gameState.secretNumber - guess);
  const span = gameState.maxVal - gameState.minVal;
  const ratio = diff / span;

  let tempText = '';
  let badgeClass = '';
  let tempColor = '';
  let fillWidth = 0;

  if (diff === 0) {
    badgeClass = 'badge-exact';
    tempText = '¡Exacto!';
    fillWidth = 100;
    tempColor = 'var(--neon-emerald)';
    triggerVictory();
  } else if (ratio <= 0.02) {
    // Muy muy cerca (2%)
    badgeClass = 'badge-boiling';
    tempText = '¡Hirviendo!';
    tempColor = 'var(--neon-magenta)';
    fillWidth = 98;
    sounds.playClue();
  } else if (ratio <= 0.08) {
    // Muy cerca (8%)
    badgeClass = 'badge-hot';
    tempText = 'Caliente';
    tempColor = 'var(--neon-orange)';
    fillWidth = 80;
    sounds.playClue();
  } else if (ratio <= 0.22) {
    // Cerca (22%)
    badgeClass = 'badge-warm';
    tempText = 'Tibio';
    tempColor = 'var(--neon-yellow)';
    fillWidth = 50;
    sounds.playClue();
  } else if (ratio <= 0.50) {
    // Lejos (50%)
    badgeClass = 'badge-cold';
    tempText = 'Frío';
    tempColor = 'var(--neon-purple)';
    fillWidth = 20;
    sounds.playFail();
  } else {
    // Muy lejos (>50%)
    badgeClass = 'badge-cold';
    tempText = 'Helado';
    tempColor = 'var(--neon-cyan)';
    fillWidth = 5;
    sounds.playFail();
  }

  // Actualizar termómetro
  elements.thermometerBar.style.width = `${fillWidth}%`;
  elements.thermometerLabel.textContent = tempText;
  elements.thermometerLabel.style.color = tempColor;

  if (diff > 0) {
    let guide = guess < gameState.secretNumber ? 'más grande' : 'más pequeño';
    let detail = `Tu intento ${guess} está ${tempText.toLowerCase()} (${diff} de distancia). El secreto es ${guide}.`;
    updateHintBubble('SISTEMA TÉRMICO', detail, 'bi-thermometer-high', tempColor);
  }

  addHistoryItem(guess, `<span class="history-badge ${badgeClass}">${tempText}</span>`);
}

// Modo Código (Fijas y Picas)
function processCodeGuess(guessArray) {
  let fijas = 0;
  let picas = 0;

  // Calcular Fijas (posición exacta)
  for (let i = 0; i < 4; i++) {
    if (guessArray[i] === gameState.secretCode[i]) {
      fijas++;
    }
  }

  // Calcular Picas (existe pero en posición errónea)
  for (let i = 0; i < 4; i++) {
    if (guessArray[i] !== gameState.secretCode[i] && gameState.secretCode.includes(guessArray[i])) {
      picas++;
    }
  }

  const guessString = guessArray.join('');

  if (fijas === 4) {
    addHistoryItem(guessString, `
      <div class="history-code-indicators">
        <span class="code-indicator fijas">4 Fijas</span>
      </div>
    `);
    triggerVictory();
  } else {
    sounds.playClue();
    addHistoryItem(guessString, `
      <div class="history-code-indicators">
        <span class="code-indicator fijas">${fijas} Fijas</span>
        <span class="code-indicator picas">${picas} Picas</span>
      </div>
    `);

    let clueMsg = `Intento: [${guessString}]. Encontraste: ${fijas} dígito(s) en posición exacta (Fijas) y ${picas} dígito(s) correctos pero mal posicionados (Picas).`;
    updateHintBubble('DECODIFICADOR', clueMsg, 'bi-shield-shaded', 'var(--neon-yellow)');
  }
}

// ==========================================
// RENDERIZAR HISTORIAL Y BURBUJA
// ==========================================
function addHistoryItem(guessValue, badgeHtml) {
  const item = document.createElement('div');
  item.className = 'history-item';
  item.innerHTML = `
    <span class="history-num">#${gameState.attempts}: ${guessValue}</span>
    ${badgeHtml}
  `;
  
  // Agregar al inicio del contenedor (más reciente primero)
  if (elements.historyItemsList.firstChild) {
    elements.historyItemsList.insertBefore(item, elements.historyItemsList.firstChild);
  } else {
    elements.historyItemsList.appendChild(item);
  }
}

function updateHintBubble(title, text, iconClass, color) {
  elements.hintTitleText.textContent = title;
  elements.hintTitleText.style.color = color || 'var(--text-primary)';
  elements.hintBodyText.textContent = text;
  elements.hintIcon.className = `bi ${iconClass}`;
  elements.hintIcon.style.color = color || 'var(--neon-purple)';
  
  // Efecto de parpadeo suave al cambiar pista
  elements.hintBubbleMain.style.animation = 'none';
  elements.hintBubbleMain.offsetHeight; // trigger reflow
  elements.hintBubbleMain.style.animation = 'slideIn 0.3s ease-out';
}

// ==========================================
// SISTEMA DE PISTAS DESBLOQUEABLES
// ==========================================
function spendPoints(points) {
  if (gameState.hintPoints >= points) {
    gameState.hintPoints -= points;
    elements.hintPointsBadge.textContent = `Puntos: ${gameState.hintPoints}`;
    enableHintButtons();
    return true;
  }
  return false;
}

function enableHintButtons() {
  elements.btnHintParity.disabled = gameState.hintPoints < 20 || gameState.unlockedHints.parity || gameState.isWon;
  elements.btnHintRange.disabled = gameState.hintPoints < 30 || gameState.unlockedHints.range || gameState.isWon || gameState.mode === GAME_MODES.CODE;
  elements.btnHintMultiple.disabled = gameState.hintPoints < 40 || gameState.unlockedHints.multiple || gameState.isWon;
  elements.btnHintSum.disabled = gameState.hintPoints < 50 || gameState.unlockedHints.sum || gameState.isWon;
}

// Pista 1: Par o Impar (Costo: 20)
function unlockParityHint() {
  if (!spendPoints(20)) return;
  sounds.playClue();
  gameState.unlockedHints.parity = true;
  enableHintButtons();

  let text = '';
  if (gameState.mode === GAME_MODES.CODE) {
    // Para modo código: Contar cuántos son pares
    const evens = gameState.secretCode.filter(x => x % 2 === 0).length;
    text = `La clave secreta contiene exactamente ${evens} dígito(s) pares y ${4 - evens} dígito(s) impares.`;
  } else {
    // Para modo clásico/temperatura
    const isEven = gameState.secretNumber % 2 === 0;
    text = `El número secreto es un número ${isEven ? 'PAR' : 'IMPAR'}.`;
  }

  updateHintBubble('PISTA DE PARIDAD', text, 'bi-question-diamond-fill', 'var(--neon-yellow)');
}

// Pista 2: Reducir Rango (Costo: 30) (Inactivo en Modo Código)
function unlockRangeHint() {
  if (gameState.mode === GAME_MODES.CODE) return;
  if (!spendPoints(30)) return;
  sounds.playClue();
  gameState.unlockedHints.range = true;
  enableHintButtons();

  const secret = gameState.secretNumber;
  const currentSpan = gameState.maxVal - gameState.minVal;
  
  // Queremos crear un sub-rango que represente aproximadamente el 40% del rango total actual y que contenga al secreto.
  const newSpan = Math.max(10, Math.floor(currentSpan * 0.4));
  
  // Calcular un min aleatorio tal que el secreto esté adentro
  let newMin = secret - Math.floor(Math.random() * (newSpan - 2) + 1);
  newMin = Math.max(gameState.minVal, newMin);
  
  let newMax = newMin + newSpan;
  if (newMax > gameState.maxVal) {
    newMax = gameState.maxVal;
    newMin = Math.max(gameState.minVal, newMax - newSpan);
  }

  // Guardar rango reducido temporal para esta partida
  gameState.minVal = newMin;
  gameState.maxVal = newMax;

  // Actualizar UI del rango actual
  elements.minRangeSpan.textContent = gameState.minVal;
  elements.maxRangeSpan.textContent = gameState.maxVal;
  
  const text = `Rango analizado con éxito. El número secreto se encuentra entre ${newMin} y ${newMax}. ¡Tu próximo intento debe ajustarse a este rango!`;
  updateHintBubble('RANGO RECALIBRADO', text, 'bi-sliders-indicator', 'var(--neon-cyan)');
}

// Pista 3: Múltiplos / Presencia de dígitos (Costo: 40)
function unlockMultipleHint() {
  if (!spendPoints(40)) return;
  sounds.playClue();
  gameState.unlockedHints.multiple = true;
  enableHintButtons();

  let text = '';
  if (gameState.mode === GAME_MODES.CODE) {
    // Buscar un dígito que SI está y otro que NO está
    const presentDigit = gameState.secretCode[Math.floor(Math.random() * 4)];
    
    let absentDigit;
    do {
      absentDigit = Math.floor(Math.random() * 10);
    } while (gameState.secretCode.includes(absentDigit));

    text = `Análisis de frecuencia: El dígito ${presentDigit} SÍ forma parte de la clave, mientras que el dígito ${absentDigit} NO forma parte de ella.`;
  } else {
    // Comprobar divisores comunes
    const divisors = [3, 5, 7, 10];
    const validDivisors = divisors.filter(d => gameState.secretNumber % d === 0);

    if (validDivisors.length > 0) {
      const selectedDiv = validDivisors[Math.floor(Math.random() * validDivisors.length)];
      text = `El número secreto es divisible por ${selectedDiv} (es múltiplo de ${selectedDiv}).`;
    } else {
      // Ver si es primo
      const isPrime = (num) => {
        if (num <= 1) return false;
        for (let i = 2; i <= Math.sqrt(num); i++) {
          if (num % i === 0) return false;
        }
        return true;
      };

      if (isPrime(gameState.secretNumber)) {
        text = `El número secreto es un NÚMERO PRIMO (solo divisible por 1 y por sí mismo).`;
      } else {
        text = `El número secreto no es divisible por 3, 5, 7 o 10. ¡Es un número complejo!`;
      }
    }
  }

  updateHintBubble('ANÁLISIS ARITMÉTICO', text, 'bi-percent', 'var(--neon-orange)');
}

// Pista 4: Suma de Dígitos (Costo: 50)
function unlockSumHint() {
  if (!spendPoints(50)) return;
  sounds.playClue();
  gameState.unlockedHints.sum = true;
  enableHintButtons();

  let text = '';
  let sum = 0;

  if (gameState.mode === GAME_MODES.CODE) {
    sum = gameState.secretCode.reduce((a, b) => a + b, 0);
    text = `La suma exacta de los 4 dígitos de la clave secreta es igual a ${sum}.`;
  } else {
    const digits = String(gameState.secretNumber).split('').map(Number);
    sum = digits.reduce((a, b) => a + b, 0);
    text = `La suma de todos los dígitos individuales del número secreto es igual a ${sum}.`;
  }

  updateHintBubble('SUMATORIA DE DÍGITOS', text, 'bi-plus-circle-fill', 'var(--neon-magenta)');
}

// ==========================================
// LOGICA DE VICTORIA Y ESTADÍSTICAS
// ==========================================
function triggerVictory() {
  gameState.isWon = true;
  sounds.playSuccess();
  confetti.start();

  // Desactivar botones de pistas
  enableHintButtons();

  // Calcular puntaje final: Puntos de pistas restantes + (50 / intentos)
  const finalScore = Math.max(0, gameState.hintPoints) + Math.round(100 / Math.max(1, gameState.attempts));

  // Registrar estadísticas
  const modeKey = gameState.mode; // 'classic', 'temp', 'code'
  gameStats[modeKey].wins++;
  gameStats[modeKey].totalAttempts += gameState.attempts;
  
  if (gameStats[modeKey].bestScore === null || finalScore > gameStats[modeKey].bestScore) {
    gameStats[modeKey].bestScore = finalScore;
  }
  
  gameStats.streak++;
  saveStats();

  // Rellenar modal de victoria
  elements.victorySecretReveal.textContent = gameState.mode === GAME_MODES.CODE 
    ? gameState.secretCode.join('') 
    : gameState.secretNumber;
    
  elements.victoryAttemptsVal.textContent = gameState.attempts;
  elements.victoryScoreVal.textContent = finalScore;

  if (gameState.mode === GAME_MODES.CODE) {
    elements.victoryTitle.textContent = '¡CÓDIGO DECRIPTADO!';
    elements.victorySubtitle.textContent = 'Has descifrado la combinación de seguridad encriptada.';
  } else {
    elements.victoryTitle.textContent = '¡NÚMERO DESCUBIERTO!';
    elements.victorySubtitle.textContent = 'Lograste localizar la posición del número en la red.';
  }

  // Mostrar overlay de victoria
  setTimeout(() => {
    elements.victoryOverlay.classList.add('active');
  }, 600);

  updateStatsUI();
}

function updateStatsUI() {
  const modeKey = gameState.mode;
  const stats = gameStats[modeKey];

  elements.statsWins.textContent = stats.wins;
  elements.statsStreak.textContent = gameStats.streak;
  
  if (stats.wins > 0) {
    const avg = (stats.totalAttempts / stats.wins).toFixed(1);
    elements.statsAvgAttempts.textContent = avg;
  } else {
    elements.statsAvgAttempts.textContent = '0.0';
  }

  elements.statsBestScore.textContent = stats.bestScore !== null ? stats.bestScore : '--';
}
