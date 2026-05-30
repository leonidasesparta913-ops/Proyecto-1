/* app.js - Academia de Armonía de Pitágoras */

// --- Inicialización del Contexto de Audio ---
let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

// --- Navegación SPA ---
function switchSection(sectionId) {
  // Desactivar todas las secciones
  const sections = document.querySelectorAll('section');
  sections.forEach(sec => sec.classList.remove('active-section'));

  // Activar sección seleccionada
  const activeSec = document.getElementById(sectionId);
  if (activeSec) {
    activeSec.classList.add('active-section');
  }

  // Actualizar enlaces de navegación
  const navLinks = document.querySelectorAll('.nav-link');
  navLinks.forEach(link => {
    link.classList.remove('active');
    if (link.getAttribute('id') === `nav-${sectionId}`) {
      link.classList.add('active');
    }
  });

  // Asegurar detener sonidos de otras secciones al cambiar
  stopRhythmPattern();
  stopAudioEngine();
  if (metronomeInterval) {
    toggleMetronome();
  }
}

// --- 1. METRÓNOMO Y TAPPING (PULSO) ---
let metronomeInterval = null;
let isMetronomePlaying = false;
let tempo = 90;
let nextTapTime = 0;
let lastTapTime = 0;
let tapDiffs = [];

const btnMetronome = document.getElementById('btn-metronome');
const tempoRange = document.getElementById('tempo-range');
const tempoVal = document.getElementById('tempo-val');
const tapZone = document.getElementById('tap-zone');
const pulseIndicator = document.getElementById('pulse-indicator');
const tapFeedback = document.getElementById('tap-feedback');

tempoRange.addEventListener('input', (e) => {
  tempo = parseInt(e.target.value);
  tempoVal.innerText = tempo;
  if (isMetronomePlaying) {
    // Reiniciar para aplicar el nuevo tempo de inmediato
    stopMetronome();
    startMetronome();
  }
});

btnMetronome.addEventListener('click', () => {
  getAudioContext();
  toggleMetronome();
});

function toggleMetronome() {
  if (isMetronomePlaying) {
    stopMetronome();
  } else {
    startMetronome();
  }
}

function startMetronome() {
  isMetronomePlaying = true;
  btnMetronome.innerText = '■ Detener Metrónomo';
  btnMetronome.style.backgroundColor = 'var(--color-terracotta)';
  
  const intervalMs = (60 / tempo) * 1000;
  
  metronomeInterval = setInterval(() => {
    playClickSound();
    triggerPulseVisual();
  }, intervalMs);
}

function stopMetronome() {
  isMetronomePlaying = false;
  btnMetronome.innerText = '▶ Iniciar Metrónomo';
  btnMetronome.style.backgroundColor = '';
  clearInterval(metronomeInterval);
  metronomeInterval = null;
}

function playClickSound(freq = 800, duration = 0.08, volume = 0.5) {
  const ctx = getAudioContext();
  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();
  
  osc.frequency.value = freq;
  gainNode.gain.setValueAtTime(volume, ctx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  
  osc.connect(gainNode);
  gainNode.connect(ctx.destination);
  
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function triggerPulseVisual() {
  pulseIndicator.classList.add('flash');
  setTimeout(() => {
    pulseIndicator.classList.remove('flash');
  }, 100);
}

// Lógica de Tapping (Sensor de Pulso)
tapZone.addEventListener('mousedown', () => {
  const now = performance.now();
  if (lastTapTime !== 0) {
    const elapsed = now - lastTapTime;
    const targetInterval = (60 / tempo) * 1000;
    
    // Comparar con el tempo actual
    const diff = Math.abs(elapsed - targetInterval);
    const percentError = (diff / targetInterval) * 100;
    
    let feedback = "";
    if (percentError < 8) {
      feedback = "⚡ ¡Ritmo de Apolo! Precisión Perfecta (Excelente)";
      tapFeedback.style.color = "#0ca678";
    } else if (percentError < 18) {
      feedback = "👍 ¡Buen compás! Muy cerca.";
      tapFeedback.style.color = "var(--color-gold)";
    } else {
      feedback = elapsed > targetInterval ? "🐢 Un poco lento, ¡sigue el compás!" : "🐇 Un poco rápido, ¡calma al caballo!";
      tapFeedback.style.color = "var(--color-terracotta)";
    }
    
    tapFeedback.innerText = feedback;
  }
  lastTapTime = now;
  triggerPulseVisual();
});

// --- 2. COMPÁS (ORGANIZACIÓN CON ACENTOS) ---
let rhythmInterval = null;
let rhythmBeatCount = 0;

function playRhythmPattern(beats) {
  getAudioContext();
  stopRhythmPattern();
  
  const display = document.getElementById('rhythm-display');
  rhythmBeatCount = 0;
  
  const intervalMs = (60 / 110) * 1000; // Tempo fijo de 110 bpm para los ejemplos
  
  rhythmInterval = setInterval(() => {
    const isFirstBeat = (rhythmBeatCount % beats) === 0;
    
    if (isFirstBeat) {
      // Pulso fuerte acentuado
      playClickSound(1000, 0.15, 0.8);
      display.innerHTML = `<strong>【 ${rhythmBeatCount % beats + 1} 】</strong>` + '  .  '.repeat(beats - 1);
    } else {
      // Pulso débil
      playClickSound(500, 0.08, 0.3);
      
      let text = '';
      for (let i = 0; i < beats; i++) {
        if (i === 0) text += '1 ';
        else if (i === rhythmBeatCount % beats) text += `<strong>${i + 1}</strong> `;
        else text += `${i + 1} `;
      }
      display.innerHTML = text;
    }
    
    rhythmBeatCount++;
  }, intervalMs);
}

function stopRhythmPattern() {
  if (rhythmInterval) {
    clearInterval(rhythmInterval);
    rhythmInterval = null;
  }
  document.getElementById('rhythm-display').innerHTML = '&nbsp;';
}

// --- 3. ESCALAS (TECLADO LIRA DIGITAL) ---
// Notas y frecuencias base
const noteFrequencies = {
  'C4': 261.63, 'D4': 293.66, 'Eb4': 311.13, 'E4': 329.63, 
  'F4': 349.23, 'F#4': 369.99, 'G4': 392.00, 'Ab4': 415.30, 
  'A4': 440.00, 'Bb4': 466.16, 'B4': 493.88, 'C5': 523.25, 
  'Db5': 554.37, 'D5': 587.33, 'Eb5': 622.25, 'E5': 659.25
};

const scalesConfig = {
  major: ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'],
  minor: ['C4', 'D4', 'Eb4', 'F4', 'G4', 'Ab4', 'Bb4', 'C5'],
  dorian: ['D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5'],
  phrygian: ['E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5']
};

const scaleSelector = document.getElementById('scale-selector');
const keyboardContainer = document.getElementById('keyboard-container');

scaleSelector.addEventListener('change', buildKeyboard);

function buildKeyboard() {
  keyboardContainer.innerHTML = '';
  const activeScale = scaleSelector.value;
  const notes = scalesConfig[activeScale];
  
  notes.forEach((note, index) => {
    const keyBtn = document.createElement('button');
    keyBtn.className = 'key-btn';
    keyBtn.innerHTML = `<span>${note.replace('4','').replace('5','')}</span>`;
    keyBtn.addEventListener('click', () => {
      playNoteSynth(noteFrequencies[note]);
      highlightKey(keyBtn);
    });
    keyboardContainer.appendChild(keyBtn);
  });
}

function playNoteSynth(freq, duration = 0.5) {
  const ctx = getAudioContext();
  const osc = ctx.createOscillator();
  const gainNode = ctx.createGain();
  
  // Estilo "Lira" clásica usando onda senoidal con armónicos suaves
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  
  gainNode.gain.setValueAtTime(0.4, ctx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  
  osc.connect(gainNode);
  gainNode.connect(ctx.destination);
  
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

function highlightKey(keyBtn) {
  keyBtn.classList.add('active');
  setTimeout(() => {
    keyBtn.classList.remove('active');
  }, 200);
}

function playCurrentScale() {
  const activeScale = scaleSelector.value;
  const notes = scalesConfig[activeScale];
  let delay = 0;
  
  notes.forEach((note) => {
    setTimeout(() => {
      playNoteSynth(noteFrequencies[note], 0.6);
      // Buscar tecla física en pantalla para animarla
      const btns = keyboardContainer.querySelectorAll('.key-btn');
      btns.forEach(btn => {
        if (btn.innerText === note.replace('4','').replace('5','')) {
          highlightKey(btn);
        }
      });
    }, delay);
    delay += 500;
  });
}

// Inicializar el teclado en la carga inicial
buildKeyboard();

// --- 4. INTERVALOS (CONSONANCIAS Y DISONANCIAS) ---
const intervalsConfig = {
  unison: { f1: 261.63, f2: 261.63, ratio: '1:1', name: 'Unísono Perfecto' },
  octave: { f1: 261.63, f2: 523.25, ratio: '2:1', name: 'Octava Perfecta (Consonante)' },
  fifth: { f1: 261.63, f2: 392.00, ratio: '3:2', name: 'Quinta Justa (Consonante pitagórica)' },
  fourth: { f1: 261.63, f2: 349.23, ratio: '4:3', name: 'Cuarta Justa (Consonante)' },
  tritone: { f1: 261.63, f2: 369.99, ratio: '45:32', name: 'Trítono (La disonancia prohibida)' },
  minorSecond: { f1: 261.63, f2: 277.18, ratio: '16:15', name: 'Segunda Menor (Disonancia extrema)' }
};

function playInterval(type) {
  const ctx = getAudioContext();
  const info = intervalsConfig[type];
  
  // Tocar ambas notas simultáneamente
  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  const gain2 = ctx.createGain();
  
  osc1.frequency.value = info.f1;
  osc2.frequency.value = info.f2;
  
  gain1.gain.setValueAtTime(0.25, ctx.currentTime);
  gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
  gain2.gain.setValueAtTime(0.25, ctx.currentTime);
  gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
  
  osc1.connect(gain1);
  gain1.connect(ctx.destination);
  osc2.connect(gain2);
  gain2.connect(ctx.destination);
  
  osc1.start();
  osc2.start();
  
  osc1.stop(ctx.currentTime + 1.2);
  osc2.stop(ctx.currentTime + 1.2);
  
  // Actualizar información en pantalla
  document.getElementById('interval-info').innerHTML = `
    <strong>${info.name}</strong><br>
    Proporción Matemática: <strong>${info.ratio}</strong> | Frecuencias: ${info.f1.toFixed(1)} Hz y ${info.f2.toFixed(1)} Hz.
  `;
}

// --- 5. ANÁLISIS DE PARTITURA ---
const scoreAnalysisData = {
  clave: "<strong>Clave de Sol:</strong> Indica que la nota SOL se sitúa en la segunda línea del pentagrama. Es la clave por excelencia para melodías cantadas y la lira griega.",
  compas: "<strong>Indicador de Compás (4/4):</strong> El número superior indica que hay 4 tiempos por compás, y el inferior indica que la figura de negra representa un tiempo.",
  silencio: "<strong>Silencio de Negra:</strong> Representa un tiempo completo de silencio absoluto, una pausa musical equivalente en duración a la nota negra.",
  nota1: "<strong>Nota MI (Primera Línea):</strong> Nota negra situada en la primera línea del pentagrama. Equivale a un tiempo completo en compás de 4/4.",
  nota2: "<strong>Nota SOL (Segunda Línea):</strong> Al estar en la segunda línea, su posición queda determinada por el inicio de la Clave de Sol.",
  nota3: "<strong>Nota SI (Tercera Línea):</strong> Subiendo por los peldaños de la escala, esta nota se ubica exactamente en el medio de las 5 líneas tradicionales.",
  nota4: "<strong>Nota RE Agudo (Cuarto Espacio):</strong> Una nota más aguda y tensa que invita a resolver la melodía de vuelta a las notas base."
};

function showScoreAnalysis(elementKey) {
  const expBox = document.getElementById('score-analysis-text');
  expBox.innerHTML = scoreAnalysisData[elementKey] || "";
}

// --- 6. ANÁLISIS DE GRABACIÓN (TEXTURAS MUSICALES) ---
let audioLoopInterval = null;

function stopAudioEngine() {
  if (audioLoopInterval) {
    clearInterval(audioLoopInterval);
    audioLoopInterval = null;
  }
}

function playTextura(type) {
  getAudioContext();
  stopAudioEngine();
  
  const ctx = getAudioContext();
  let step = 0;
  
  if (type === 'monofonia') {
    // Monofonía: Una melodía simple y limpia sin acompañamiento
    const melody = [261.63, 293.66, 329.63, 349.23, 392.00, 349.23, 329.63, 261.63];
    
    audioLoopInterval = setInterval(() => {
      const freq = melody[step % melody.length];
      playNoteSynth(freq, 0.4);
      step++;
    }, 450);
  } else {
    // Polifonía: Dos o tres voces independientes que se entrelazan
    const voice1 = [261.63, 329.63, 392.00, 329.63]; // Melodía baja
    const voice2 = [523.25, 493.88, 440.00, 392.00]; // Melodía alta
    
    audioLoopInterval = setInterval(() => {
      const f1 = voice1[step % voice1.length];
      const f2 = voice2[step % voice2.length];
      
      playNoteSynth(f1, 0.45);
      // Desfase para que suene polifónico
      setTimeout(() => {
        playNoteSynth(f2, 0.45);
      }, 150);
      
      step++;
    }, 500);
  }
}

function checkTexturaAnswer(isPolifonia) {
  const feedback = document.getElementById('textura-feedback');
  if (isPolifonia) {
    feedback.innerHTML = "🎯 ¡Excelente oído! La textura B consta de dos voces melódicas independientes moviéndose a velocidades diferentes (Polifonía).";
    feedback.style.color = "#0ca678";
  } else {
    feedback.innerHTML = "❌ Inténtalo de nuevo. Presta atención a cómo se cruzan múltiples voces en lugar de ser una sola línea.";
    feedback.style.color = "var(--color-terracotta)";
  }
}

// --- 7. SOLFEO MELÓDICO ---
function playSolfeoMelody() {
  getAudioContext();
  const melody = ['C4', 'D4', 'E4', 'F4', 'G4'];
  let delay = 0;
  
  melody.forEach((note) => {
    setTimeout(() => {
      playNoteSynth(noteFrequencies[note], 0.45);
    }, delay);
    delay += 500;
  });
}

let solfeoMetronome = null;
function playMetronomeForSolfeo() {
  getAudioContext();
  if (solfeoMetronome) {
    clearInterval(solfeoMetronome);
    solfeoMetronome = null;
    return;
  }
  
  let count = 0;
  solfeoMetronome = setInterval(() => {
    if (count % 4 === 0) {
      playClickSound(900, 0.1, 0.6);
    } else {
      playClickSound(450, 0.06, 0.25);
    }
    count++;
    
    // Detener automáticamente después de 4 compases
    if (count >= 16) {
      clearInterval(solfeoMetronome);
      solfeoMetronome = null;
    }
  }, 500);
}

// --- EVALUACIONES (EL ORÁCULO DE DELFOS) ---
const quizQuestions = [
  {
    question: "¿Qué elemento representa el latido constante y regular que sostiene a la música?",
    options: [
      "El Compás",
      "El Pulso",
      "La Armonía",
      "La Polifonía"
    ],
    answer: 1
  },
  {
    question: "En la Grecia clásica, ¿qué modo se caracterizaba por evocar fuerza, valentía y solemnidad?",
    options: [
      "Modo Frigio",
      "Modo Jónico",
      "Modo Dórico",
      "Escala Pentatónica"
    ],
    answer: 2
  },
  {
    question: "¿Cuál de las siguientes proporciones descubiertas por Pitágoras representa la consonancia perfecta de una Octava?",
    options: [
      "Proporción 2:1",
      "Proporción 3:2",
      "Proporción 4:3",
      "Proporción 16:15"
    ],
    answer: 0
  },
  {
    question: "¿Qué textura musical se define como una sola línea melódica sin ningún acompañamiento?",
    options: [
      "Polifonía",
      "Homofonía",
      "Monofonía",
      "Contrapunto"
    ],
    answer: 2
  },
  {
    question: "¿En qué línea del pentagrama tradicional se ubica el punto de inicio de la Clave de Sol?",
    options: [
      "Primera línea",
      "Tercera línea",
      "Segunda línea",
      "Cuarta línea"
    ],
    answer: 2
  }
];

let currentQuestionIndex = 0;
let userScore = 0;
let selectedOptionIndex = null;

const quizCard = document.getElementById('quiz-card');
const btnNextQuestion = document.getElementById('btn-next-question');
const btnRestartQuiz = document.getElementById('btn-restart-quiz');

function loadQuestion() {
  selectedOptionIndex = null;
  btnNextQuestion.style.display = 'none';
  btnRestartQuiz.style.display = 'none';

  const q = quizQuestions[currentQuestionIndex];
  
  quizCard.innerHTML = `
    <div class="question-text">Pregunta ${currentQuestionIndex + 1} de ${quizQuestions.length}: ${q.question}</div>
    <ul class="options-list">
      ${q.options.map((opt, index) => `
        <li class="option-item" onclick="selectOption(${index})">${opt}</li>
      `).join('')}
    </ul>
  `;
}

function selectOption(index) {
  if (selectedOptionIndex !== null) return; // Ya se respondió esta pregunta
  
  selectedOptionIndex = index;
  const q = quizQuestions[currentQuestionIndex];
  const items = quizCard.querySelectorAll('.option-item');
  
  if (index === q.answer) {
    items[index].classList.add('correct');
    userScore++;
    playClickSound(1200, 0.2, 0.4);
  } else {
    items[index].classList.add('incorrect');
    items[q.answer].classList.add('correct');
    playClickSound(300, 0.3, 0.4);
  }
  
  if (currentQuestionIndex < quizQuestions.length - 1) {
    btnNextQuestion.style.display = 'inline-block';
  } else {
    // Fin del cuestionario, mostrar puntaje
    setTimeout(showQuizResults, 1200);
  }
}

function nextQuestion() {
  currentQuestionIndex++;
  loadQuestion();
}

function showQuizResults() {
  btnNextQuestion.style.display = 'none';
  btnRestartQuiz.style.display = 'inline-block';
  
  const percentage = (userScore / quizQuestions.length) * 100;
  let resultHTML = "";
  
  if (percentage >= 80) {
    resultHTML = `
      <h3 style="color: var(--color-gold); font-family: var(--font-title); font-size: 1.6rem; text-align: center;">🏛️ ¡Cuestionario Completado!</h3>
      <div class="laurel-badge">
        <span class="laurel-icon">🌿</span>
        <span style="font-family: var(--font-title); font-size: 0.8rem; color: var(--color-gold); font-weight: bold;">LAUREL</span>
      </div>
      <p style="text-align: center; font-size: 1.1rem; margin-top: 15px;">
        Has obtenido <strong>${userScore} de ${quizQuestions.length}</strong> respuestas correctas (${percentage}%). <br>
        ¡Las musas te coronan con el Laurel de Apolo por tu sabiduría armónica!
      </p>
    `;
  } else {
    resultHTML = `
      <h3 style="color: var(--color-terracotta); font-family: var(--font-title); font-size: 1.6rem; text-align: center;">📚 ¡Sigue Estudiando!</h3>
      <p style="text-align: center; font-size: 1.1rem; margin-top: 25px;">
        Has obtenido <strong>${userScore} de ${quizQuestions.length}</strong> respuestas correctas (${percentage}%). <br>
        Te falta un poco de práctica para consagrarte en el Oráculo. ¡Vuelve a repasar el Sendero e inténtalo de nuevo!
      </p>
    `;
  }
  
  quizCard.innerHTML = resultHTML;
}

function restartQuiz() {
  currentQuestionIndex = 0;
  userScore = 0;
  loadQuestion();
}

// Inicializar el quiz en el primer paso
loadQuestion();
