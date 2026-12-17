// StreamPix Chat Voice, Draggable Audio Popup, Moderation & MusicGenerator v1 (Beta) with Client-Side ML

const LIVE_TTS_PREF_KEY = "streampix-chat-live-tts-v1";
const CHAT_BAN_KEY = "streampix-ai-chat-ban-v1";
const ML_WEIGHTS_KEY = "streampix-music-ml-weights-v1";

function resolveApiBase() {
  try {
    if (window.StreamPixApi?.getBase) return window.StreamPixApi.getBase();
  } catch {}
  const host = String(location.hostname || "").toLowerCase();
  if (["localhost", "127.0.0.1", "streampix.jhonnathan-dev1.workers.dev", "streampix.investechsoftwares.com"].includes(host)) {
    return "";
  }
  return "https://streampix.jhonnathan-dev1.workers.dev";
}

function getAuthToken() {
  try { return localStorage.getItem("streampix-auth-token-v1") || sessionStorage.getItem("streampix-auth-token-v1") || ""; } catch { return ""; }
}

function cleanTextForSpeech(raw) {
  return String(raw || "")
    .replace(/\[send(?:In\d+)?onDiscord\][\s\S]*?\[\/\]/gi, " ")
    .replace(/\[\[BAN_AI_CHAT(?::[^\]]*)?\]\]/gi, " ")
    .replace(/\[\[SING(?::[^\]]*)?\]\]/gi, " ")
    .replace(/<(think|thought|reasoning|analysis|internal)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<sp-(?:grid|list|card|row|cell|item|step)[^>]*>[\s\S]*?<\/sp-(?:grid|list|card|row|cell|item|step)>/gi, " ")
    .replace(/\[\/[^\[\]]{1,80}\]/g, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\)]+)\)/g, "$1")
    .replace(/#{1,6}\s*/g, "")
    .replace(/\*\*|__|[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function detectEmotionAndIntonation(text = "", activeChar = null) {
  const s = String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  let emotion = activeChar?.defaultEmotion || "neutro";
  if (/\b(raiva|brav[oa]|odio|irritad|furios|absurdo|revoltad)\b/.test(s)) emotion = "raiva";
  else if (/\b(amor|carinh|apaixonad|coracao|fof[oa]|te amo|querid|adoro)\b/.test(s)) emotion = "amor";
  else if (/\b(alegre|feliz|animad|empolgad|uhul|demais|maravilh|haha|kkk|bora|show)\b/.test(s)) emotion = "alegre";
  else if (/\b(melancol|triste|saudade|sozinh|chorar|desanimad)\b/.test(s)) emotion = "melancolico";
  else if (/\b(vibe|musica|ritmo|festa|insano|estiloso|brabo|cantar|refrao)\b/.test(s)) emotion = "vibe";
  else if (/\b(vergonha|timid|corad|ops|desculpa)\b/.test(s)) emotion = "vergonha";
  else if (/\b(entediad|tedio|sono|preguica|cansad)\b/.test(s)) emotion = "entediado";

  const profiles = {
    raiva:       { label: "Intensa",     rate: 1.07, pitch: 1.04 },
    amor:        { label: "Acolhedora",  rate: 0.96, pitch: 1.03 },
    neutro:      { label: "Equilibrada", rate: 1.01, pitch: 1.00 },
    alegre:      { label: "Alegre",      rate: 1.06, pitch: 1.06 },
    melancolico: { label: "Suave",       rate: 0.93, pitch: 0.96 },
    vibe:        { label: "Em Vibe",     rate: 1.04, pitch: 1.02 },
    vergonha:    { label: "Tímida",      rate: 0.98, pitch: 1.05 },
    entediado:   { label: "Calma",       rate: 0.94, pitch: 0.97 }
  };
  return { emotion, ...(profiles[emotion] || profiles.neutro) };
}

// ============================================================================
// 1. BANCO DE MÚSICAS + SISTEMA DE ML PARA A IA (MusicGenerator v1 Beta)
// ============================================================================
const MUSIC_PRESETS = [
  {
    id: "trap_gamer",
    name: "StreamPix Trap Beat",
    bpm: 132,
    scaleName: "Menor Natural",
    scale: [0, 2, 3, 5, 7, 8, 10],
    rootMidi: 48,
    chords: [[0, 3, 7], [8, 12, 15], [5, 8, 12], [7, 10, 14]],
    melody: [7, 10, 12, 10, 8, 7, 5, 7],
    kickSteps: [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 1, 0, 0],
    snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hatSteps: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    vec: [0.42, 0.88, 0.85, 0.82, 0.72, 0.86],
    keywords: ["trap", "beat", "rap", "rima", "flow", "gamer", "live", "hype", "drop", "pix"]
  },
  {
    id: "lofi_live",
    name: "Lo-Fi Chill da Live",
    bpm: 82,
    scaleName: "Dórica Suave",
    scale: [0, 2, 3, 5, 7, 9, 10],
    rootMidi: 53,
    chords: [[0, 3, 7, 10], [5, 9, 12, 15], [7, 10, 14, 17], [3, 7, 10, 14]],
    melody: [10, 9, 7, 5, 3, 5, 7, 5],
    kickSteps: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
    snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hatSteps: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
    vec: [0.55, 0.28, 0.35, 0.30, 0.48, 0.34],
    keywords: ["lofi", "chill", "calma", "noite", "chuva", "saudade", "suave", "estudo", "relax"]
  },
  {
    id: "funk_stream",
    name: "Funk Mandelão Stream",
    bpm: 130,
    scaleName: "Frígia Brasileira",
    scale: [0, 1, 4, 5, 7, 8, 10],
    rootMidi: 45,
    chords: [[0, 4, 7], [1, 5, 8], [0, 4, 7], [7, 10, 14]],
    melody: [0, 4, 5, 7, 8, 7, 5, 4],
    kickSteps: [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0],
    snareSteps: [0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 1],
    hatSteps: [1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1],
    vec: [0.78, 0.95, 0.92, 0.88, 0.25, 0.98],
    keywords: ["funk", "baile", "dança", "mandela", "grave", "pancadao", "festa", "resenha"]
  },
  {
    id: "synthwave_neon",
    name: "Synthwave Retrô Neon",
    bpm: 112,
    scaleName: "Menor Melódica",
    scale: [0, 2, 3, 5, 7, 8, 11],
    rootMidi: 50,
    chords: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [7, 11, 14]],
    melody: [7, 11, 12, 14, 12, 11, 8, 7],
    kickSteps: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hatSteps: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
    vec: [0.62, 0.72, 0.68, 0.65, 0.45, 0.74],
    keywords: ["synth", "neon", "retro", "80s", "futuro", "espaco", "estrela", "cyber"]
  },
  {
    id: "pop_acustico",
    name: "Pop Acústico Feliz",
    bpm: 118,
    scaleName: "Maior Brilhante",
    scale: [0, 2, 4, 5, 7, 9, 11],
    rootMidi: 52,
    chords: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]],
    melody: [4, 7, 9, 12, 11, 9, 7, 4],
    kickSteps: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0],
    snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hatSteps: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
    vec: [0.92, 0.68, 0.62, 0.58, 0.08, 0.76],
    keywords: ["pop", "feliz", "amor", "sol", "sorriso", "alegria", "acustico", "violao", "canta"]
  },
  {
    id: "rock_arena",
    name: "Rock Arena Épico",
    bpm: 140,
    scaleName: "Pentatônica Menor",
    scale: [0, 3, 5, 7, 10],
    rootMidi: 46,
    chords: [[0, 7, 12], [5, 12, 17], [7, 14, 19], [3, 10, 15]],
    melody: [0, 3, 5, 7, 10, 7, 5, 3],
    kickSteps: [1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0],
    snareSteps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    hatSteps: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0],
    vec: [0.48, 0.96, 0.88, 0.85, 0.65, 0.70],
    keywords: ["rock", "guitarra", "epico", "fogo", "grito", "arena", "forca", "raiva"]
  }
];

class StreamPixMusicML {
  constructor() {
    this.weights = this.loadWeights();
  }

  loadWeights() {
    try {
      const saved = JSON.parse(localStorage.getItem(ML_WEIGHTS_KEY) || "null");
      if (saved && typeof saved === "object") return saved;
    } catch {}
    return {
      trap_gamer: 1.0,
      lofi_live: 1.0,
      funk_stream: 1.0,
      synthwave_neon: 1.0,
      pop_acustico: 1.0,
      rock_arena: 1.0
    };
  }

  saveWeights() {
    try { localStorage.setItem(ML_WEIGHTS_KEY, JSON.stringify(this.weights)); } catch {}
  }

  extractFeatures(text = "", emotion = "neutro") {
    const clean = String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const words = clean.split(/\s+/).filter(Boolean);
    const lines = String(text || "").split(/\n+/).filter((l) => l.trim().length > 0);
    const avgWordsPerLine = lines.length ? words.length / lines.length : words.length;
    const exclCount = (String(text || "").match(/!/g) || []).length;

    let valence = 0.55;
    let energy = Math.min(1, 0.45 + exclCount * 0.08 + (avgWordsPerLine > 6 ? 0.15 : 0));
    const cadence = Math.min(1, Math.max(0.25, avgWordsPerLine / 10));
    const rhythmDensity = Math.min(1, Math.max(0.25, words.length / 48));
    let darkTone = 0.3;
    let partyVibe = 0.5;

    if (emotion === "alegre" || emotion === "amor") { valence = 0.88; partyVibe = 0.82; }
    else if (emotion === "raiva") { valence = 0.25; energy = 0.94; darkTone = 0.80; }
    else if (emotion === "melancolico") { valence = 0.28; energy = 0.28; darkTone = 0.65; partyVibe = 0.20; }
    else if (emotion === "vibe") { valence = 0.78; energy = 0.84; partyVibe = 0.90; }

    return [valence, energy, cadence, rhythmDensity, darkTone, partyVibe];
  }

  predict(lyricsText = "", { requestedStyle = "", emotion = "neutro" } = {}) {
    const feat = this.extractFeatures(lyricsText, emotion);
    const lower = String(lyricsText + " " + requestedStyle).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    let best = MUSIC_PRESETS[0];
    let bestScore = -Infinity;

    for (const preset of MUSIC_PRESETS) {
      let dot = 0, normA = 0, normB = 0;
      for (let i = 0; i < feat.length; i++) {
        dot += feat[i] * preset.vec[i];
        normA += feat[i] * feat[i];
        normB += preset.vec[i] * preset.vec[i];
      }
      let cosine = dot / (Math.sqrt(normA * normB) || 1);
      const kwBoost = preset.keywords.some((k) => lower.includes(k)) ? 0.28 : 0;
      const explicitBoost = requestedStyle && preset.id.includes(requestedStyle.toLowerCase()) ? 0.45 : 0;
      const learnedBias = Math.min(1.35, Math.max(0.75, Number(this.weights[preset.id] || 1.0)));
      const score = (cosine + kwBoost + explicitBoost) * learnedBias;
      if (score > bestScore) {
        bestScore = score;
        best = preset;
      }
    }

    const adaptiveBpm = Math.round(best.bpm * (0.94 + feat[2] * 0.12));
    const confidence = Math.min(99, Math.max(76, Math.round(bestScore * 78)));
    return { preset: best, bpm: adaptiveBpm, confidence, features: feat };
  }

  reinforce(presetId, delta = 0.05) {
    if (!presetId || !(presetId in this.weights)) return;
    this.weights[presetId] = Math.min(1.35, Math.max(0.75, Number(this.weights[presetId] || 1.0) + delta));
    this.saveWeights();
  }
}

class MusicGeneratorEngine {
  constructor() {
    this.ml = new StreamPixMusicML();
    this.ctx = null;
    this.masterGain = null;
    this.stepTimer = null;
    this.playing = false;
    this.currentPreset = null;
  }

  _midiToHz(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  _ensureCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!this.ctx || this.ctx.state === "closed") {
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.24;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  setDucking(ducked) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.linearRampToValueAtTime(ducked ? 0.14 : 0.26, now + 0.18);
  }

  startBeat(lyricsText, opts = {}) {
    this.stop();
    const ctx = this._ensureCtx();
    const prediction = this.ml.predict(lyricsText, opts);
    this.currentPreset = prediction.preset;
    this.ml.reinforce(prediction.preset.id, 0.03);
    if (!ctx) return prediction;

    this.playing = true;
    const stepMs = (60 / prediction.bpm / 4) * 1000;
    let step = 0;

    const triggerStep = () => {
      if (!this.playing || !this.ctx) return;
      const now = this.ctx.currentTime;
      const s = step % 16;
      const bar = Math.floor(step / 16) % prediction.preset.chords.length;

      // Kick
      if (prediction.preset.kickSteps[s]) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(135, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
        g.gain.setValueAtTime(0.75, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.24);
      }

      // Snare / Clap
      if (prediction.preset.snareSteps[s]) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.09);
        g.gain.setValueAtTime(0.32, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.12);
      }

      // Hi-Hat
      if (prediction.preset.hatSteps[s]) {
        const osc = this.ctx.createOscillator();
        const hp = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(6200, now);
        hp.type = "highpass";
        hp.frequency.value = 5000;
        g.gain.setValueAtTime(0.06, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
        osc.connect(hp);
        hp.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.05);
      }

      // Chords on beat 0
      if (s === 0) {
        const chord = prediction.preset.chords[bar];
        for (const interval of chord) {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(this._midiToHz(prediction.preset.rootMidi + 12 + interval), now);
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.11, now + 0.06);
          g.gain.exponentialRampToValueAtTime(0.002, now + (stepMs * 14) / 1000);
          osc.connect(g);
          g.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + (stepMs * 15) / 1000);
        }
      }

      // Melody note every 2 steps
      if (s % 2 === 0) {
        const melIdx = (s / 2) % prediction.preset.melody.length;
        const note = prediction.preset.rootMidi + 24 + prediction.preset.melody[melIdx];
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(this._midiToHz(note), now);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.10, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.26);
      }

      step++;
    };

    triggerStep();
    this.stepTimer = setInterval(triggerStep, stepMs);
    return prediction;
  }

  stop() {
    this.playing = false;
    clearInterval(this.stepTimer);
    this.stepTimer = null;
  }
}

// ============================================================================
// 2. MODERAÇÃO JUSTA COM DURAÇÃO + RECURSO REVISADO POR MODELO MODERADOR
// ============================================================================
function parseBanDurationMs(raw = "10m") {
  const s = String(raw || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const m = s.match(/(\d+)\s*(s|seg|segundo|segundos|m|min|minuto|minutos|h|hr|hora|horas|d|dia|dias|mo|mes|meses)/);
  if (!m) return 10 * 60 * 1000;
  const val = Math.max(1, Number(m[1]) || 10);
  const unit = m[2];
  if (unit.startsWith("s")) return val * 1000;
  if (unit === "mo" || unit.startsWith("mes")) return val * 30 * 86400 * 1000;
  if (unit.startsWith("m")) return val * 60 * 1000;
  if (unit.startsWith("h")) return val * 3600 * 1000;
  if (unit.startsWith("d")) return val * 86400 * 1000;
  return 10 * 60 * 1000;
}

function formatDurationLeft(ms) {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  if (mins < 60) return `${mins}m ${sec % 60}s`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ${mins % 60}m`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ${hrs % 24}h`;
  const months = Math.floor(days / 30);
  return `${months} ${months === 1 ? "mês" : "meses"}`;
}

class StreamPixChatModeration {
  constructor() {
    this.state = this.loadState();
    this.countdownTimer = null;
  }

  loadState() {
    try {
      const s = JSON.parse(localStorage.getItem(CHAT_BAN_KEY) || "null");
      if (s && typeof s === "object") return s;
    } catch {}
    return { banned: false, strikes: 0, reason: "", bannedAt: null, expiresAt: null, durationLabel: "" };
  }

  saveState() {
    try { localStorage.setItem(CHAT_BAN_KEY, JSON.stringify(this.state)); } catch {}
  }

  isBanned() {
    if (!this.state?.banned) return false;
    if (this.state.expiresAt && Date.now() >= Number(this.state.expiresAt)) {
      this.unban();
      return false;
    }
    return true;
  }

  ban(reason = "", duration = "10m") {
    // Personagens que permitem palavrões (ex.: Cartman, Deadpool) não aplicam banimento por xingamento
    if (window.StreamPixCallAI?.activeCharacter?.allowSwear) return null;
    const cleanReason = String(reason || "").trim();
    // Trava estrita: nunca banir sem motivo claro e válido
    if (cleanReason.length < 6) return null;
    const durMs = parseBanDurationMs(duration);
    const expiresAt = Date.now() + durMs;
    this.state = {
      banned: true,
      strikes: Math.max(2, Number(this.state?.strikes || 0) + 1),
      reason: cleanReason,
      bannedAt: new Date().toISOString(),
      expiresAt,
      durationLabel: formatDurationLeft(durMs)
    };
    this.saveState();
    this.applyBanUi();
    return this.state;
  }

  unban() {
    clearInterval(this.countdownTimer);
    this.countdownTimer = null;
    this.state = { banned: false, strikes: 0, reason: "", bannedAt: null, expiresAt: null, durationLabel: "" };
    this.saveState();
    this.applyBanUi();
  }

  evaluateUserMessage(text = "") {
    const clean = String(text || "").trim();
    if (clean === "/desbanir" || clean === "/unban") {
      this.unban();
      return { action: "unbanned" };
    }
    if (this.isBanned()) {
      this.applyBanUi();
      return { action: "blocked", reason: this.state.reason, expiresAt: this.state.expiresAt };
    }
    // Se o personagem ativo permite xingamentos/palavrões, não aplica strike ou banimento por xingamento
    if (window.StreamPixCallAI?.activeCharacter?.allowSwear) {
      return { action: "ok" };
    }

    const norm = clean.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const severeRe = /\b(vai se foder|vai tomar no cu|filh[oa] da puta|arrombad[oa]|desgracad[oa]|voce e um lixo|te matar|vou te destruir|seu merda)\b/i;
    const moderateRe = /\b(idiota|burr[oa]|imbe[cç]il|in[uú]til|ot[aá]ri[oa]|cala a boca|babaca)\b/i;

    if (severeRe.test(norm)) {
      this.state.strikes = Number(this.state?.strikes || 0) + 2;
      this.saveState();
      if (this.state.strikes >= 2) {
        const st = this.ban("Ofensas graves e linguagem abusiva direcionada à StreamPix IA.", "15m");
        return { action: "banned", reason: st.reason, durationLabel: st.durationLabel };
      }
    } else if (moderateRe.test(norm)) {
      this.state.strikes = Number(this.state?.strikes || 0) + 1;
      this.saveState();
      if (this.state.strikes >= 3) {
        const st = this.ban("Reincidência de desrespeito após avisos no Chat de IA.", "5m");
        return { action: "banned", reason: st.reason, durationLabel: st.durationLabel };
      }
      return { action: "warn", strikes: this.state.strikes };
    }
    return { action: "ok" };
  }

  async submitAppeal(appealText = "", statusEl = null) {
    const cleanAppeal = String(appealText || "").trim();
    if (cleanAppeal.length < 5) {
      if (statusEl) statusEl.textContent = "Explique brevemente o motivo do seu recurso.";
      return { ok: false };
    }
    if (statusEl) statusEl.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Aguarde um momento... O modelo moderador está revisando seu recurso.`;
    try {
      const base = resolveApiBase();
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const tmr = ctrl ? setTimeout(() => ctrl.abort(), 4500) : null;
      const res = await fetch(`${base}/api/ai-chat/appeal`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(getAuthToken() ? { authorization: `Bearer ${getAuthToken()}` } : {})
        },
        body: JSON.stringify({
          banReason: this.state?.reason || "Conduta inadequada",
          appealText: cleanAppeal
        }),
        ...(ctrl ? { signal: ctrl.signal } : {})
      });
      if (tmr) clearTimeout(tmr);
      const data = res.ok ? await res.json().catch(() => null) : null;
      const abusiveLocal = /\b(vai se foder|vai tomar no cu|filh[oa] da puta|seu lixo|te matar)\b/i.test(cleanAppeal);
      const approved = data ? data.approved !== false : !abusiveLocal;
      const verdict = data?.verdict || (approved
        ? "Recurso aprovado pelo modelo moderador. Seu acesso ao Chat de IA foi restaurado."
        : "Recurso analisado pelo modelo moderador: a suspensão temporária foi mantida até o término do prazo.");
      if (approved) {
        this.unban();
      } else if (statusEl) {
        statusEl.textContent = verdict;
      }
      window.dispatchEvent(new CustomEvent("streampix:notification-added", {
        detail: {
          title: approved ? "Recurso aprovado · Chat IA desbanido" : "Resultado da revisão de moderação",
          message: verdict,
          level: approved ? "success" : "warning"
        }
      }));
      return { ok: true, approved, verdict };
    } catch {
      const abusiveLocal = /\b(vai se foder|vai tomar no cu|filh[oa] da puta|seu lixo|te matar)\b/i.test(cleanAppeal);
      const approved = !abusiveLocal;
      const verdict = approved
        ? "Recurso aprovado pelo modelo moderador. Seu acesso ao Chat de IA foi restaurado."
        : "Recurso negado por linguagem ofensiva. Aguarde o término do prazo.";
      if (approved) this.unban();
      else if (statusEl) statusEl.textContent = verdict;
      window.dispatchEvent(new CustomEvent("streampix:notification-added", {
        detail: {
          title: approved ? "Recurso aprovado · Chat IA desbanido" : "Resultado da revisão de moderação",
          message: verdict,
          level: approved ? "success" : "warning"
        }
      }));
      return { ok: true, approved, verdict };
    }
  }

  applyBanUi() {
    const input = document.querySelector("#mobile-chat-input");
    const sendBtn = document.querySelector("#mobile-chat-send");
    const composer = document.querySelector("#mobile-chat-form");
    if (!composer) return;

    let banner = composer.querySelector("#sp-chat-ban-banner");
    clearInterval(this.countdownTimer);
    this.countdownTimer = null;

    if (this.isBanned()) {
      if (!banner) {
        banner = document.createElement("div");
        banner.id = "sp-chat-ban-banner";
        banner.className = "sp-chat-ban-banner";
        composer.prepend(banner);
      }
      banner.hidden = false;
      const remText = this.state.expiresAt ? formatDurationLeft(this.state.expiresAt - Date.now()) : (this.state.durationLabel || "temporário");
      banner.style.flexDirection = "column";
      banner.style.alignItems = "stretch";
      banner.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
          <div style="display:flex;align-items:center;gap:10px;">
            <i class="fa-solid fa-ban" aria-hidden="true"></i>
            <div>
              <strong>Acesso suspenso do Chat de IA · <span id="sp-ban-rem">${remText}</span></strong>
              <span>Motivo: ${this.state.reason || "Conduta inadequada."}</span>
            </div>
          </div>
          <button type="button" id="sp-ban-appeal-open" style="height:30px;padding:0 11px;border-radius:8px;border:1px solid rgba(56,189,248,0.45);background:rgba(56,189,248,0.16);color:#e0f2fe;font:700 11.5px/1 Inter,sans-serif;cursor:pointer;">Recorrer</button>
        </div>
        <div id="sp-ban-appeal-box" hidden style="display:grid;gap:7px;margin-top:6px;">
          <textarea id="sp-ban-appeal-input" rows="2" placeholder="Explique ao modelo moderador por que deseja recorrer..." style="width:100%;border-radius:9px;border:1px solid rgba(255,255,255,0.15);background:rgba(4,9,18,0.75);color:#f8fafc;padding:8px;font-size:12px;"></textarea>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <small id="sp-ban-appeal-status" style="color:#bae6fd;font-size:11.5px;"></small>
            <button type="button" id="sp-ban-appeal-send" style="height:30px;padding:0 12px;border-radius:8px;border:0;background:linear-gradient(135deg,#14d3e0,#10b981);color:#031518;font:750 11.5px/1 Inter,sans-serif;cursor:pointer;">Enviar recurso</button>
          </div>
        </div>
      `;
      banner.querySelector("#sp-ban-appeal-open")?.addEventListener("click", () => {
        const box = banner.querySelector("#sp-ban-appeal-box");
        if (box) box.hidden = !box.hidden;
      });
      banner.querySelector("#sp-ban-appeal-send")?.addEventListener("click", async () => {
        const txt = banner.querySelector("#sp-ban-appeal-input")?.value || "";
        const st = banner.querySelector("#sp-ban-appeal-status");
        const btn = banner.querySelector("#sp-ban-appeal-send");
        if (btn) btn.disabled = true;
        await this.submitAppeal(txt, st);
        if (btn) btn.disabled = false;
      });
      if (this.state.expiresAt) {
        this.countdownTimer = setInterval(() => {
          if (!this.isBanned()) return;
          const remEl = banner.querySelector("#sp-ban-rem");
          if (remEl) remEl.textContent = formatDurationLeft(this.state.expiresAt - Date.now());
        }, 1000);
      }
      if (input) {
        input.disabled = true;
        input.placeholder = "Chat de IA suspenso temporariamente. Você pode recorrer acima.";
      }
      if (sendBtn) sendBtn.disabled = true;
    } else {
      if (banner) banner.hidden = true;
      if (input) {
        input.disabled = false;
        input.placeholder = "Pergunte alguma coisa";
      }
      if (sendBtn) sendBtn.disabled = false;
    }
  }
}

// ============================================================================
// 3. POPUP FLUTUANTE ARRASTÁVEL DE ÁUDIO + PROGRESS BAR + LEITURA EM TEMPO REAL
// ============================================================================
class StreamPixChatAudioPlayer {
  constructor(musicGen) {
    this.musicGen = musicGen;
    this.popup = null;
    this.audioEl = null;
    this.playing = false;
    this.paused = false;
    this.currentText = "";
    this.isSinging = false;
    this.progressTimer = null;
    this.speechUtterance = null;
    this.speechStartAt = 0;
    this.speechEstSec = 10;
    this.liveReadEnabled = this.loadLivePref();
    this.dragState = null;
  }

  loadLivePref() {
    try {
      const v = localStorage.getItem(LIVE_TTS_PREF_KEY);
      return v === null ? true : v === "1";
    } catch { return true; }
  }

  setLivePref(enabled) {
    this.liveReadEnabled = Boolean(enabled);
    try { localStorage.setItem(LIVE_TTS_PREF_KEY, this.liveReadEnabled ? "1" : "0"); } catch {}
    if (this.liveToggleEl) this.liveToggleEl.checked = this.liveReadEnabled;
  }

  ensurePopup() {
    if (this.popup) return this.popup;
    const el = document.createElement("aside");
    el.id = "sp-chat-audio-float";
    el.className = "sp-chat-audio-float";
    el.hidden = true;
    el.innerHTML = `
      <div class="sp-caf-head" id="sp-caf-drag-handle" title="Arraste para mover">
        <div class="sp-caf-title-wrap">
          <span class="sp-caf-badge" id="sp-caf-badge">Áudio IA</span>
          <strong id="sp-caf-voice-name">StreamPix IA</strong>
        </div>
        <div class="sp-caf-head-actions">
          <span class="sp-caf-intonation" id="sp-caf-intonation">Equilibrada</span>
          <button type="button" class="sp-caf-close" id="sp-caf-close" aria-label="Fechar player flutuante">
            <i class="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </div>
      </div>
      <div class="sp-caf-ml-row" id="sp-caf-ml-row" hidden>
        <span class="sp-caf-ml-pill" id="sp-caf-ml-style">MusicGenerator v1 · Beta</span>
        <span class="sp-caf-ml-meta" id="sp-caf-ml-meta"></span>
      </div>
      <div class="sp-caf-preview" id="sp-caf-preview">Pronto para reproduzir leitura...</div>
      <div class="sp-caf-progress-wrap">
        <div class="sp-caf-progress-track" id="sp-caf-progress-track">
          <div class="sp-caf-progress-fill" id="sp-caf-progress-fill" style="width:0%"></div>
        </div>
        <div class="sp-caf-time-row">
          <span id="sp-caf-time-cur">00:00</span>
          <span id="sp-caf-time-tot">00:00</span>
        </div>
      </div>
      <div class="sp-caf-controls">
        <button type="button" class="sp-caf-btn is-primary" id="sp-caf-play-pause" aria-label="Pausar ou reproduzir">
          <i class="fa-solid fa-pause" aria-hidden="true"></i>
        </button>
        <button type="button" class="sp-caf-btn" id="sp-caf-stop" aria-label="Parar leitura">
          <i class="fa-solid fa-stop" aria-hidden="true"></i>
        </button>
        <label class="sp-caf-live-toggle">
          <input type="checkbox" id="sp-caf-live-toggle">
          <span>Ouvir em tempo real</span>
        </label>
      </div>
    `;
    document.body.appendChild(el);
    this.popup = el;

    this.badgeEl = el.querySelector("#sp-caf-badge");
    this.voiceNameEl = el.querySelector("#sp-caf-voice-name");
    this.intonationEl = el.querySelector("#sp-caf-intonation");
    this.mlRowEl = el.querySelector("#sp-caf-ml-row");
    this.mlStyleEl = el.querySelector("#sp-caf-ml-style");
    this.mlMetaEl = el.querySelector("#sp-caf-ml-meta");
    this.previewEl = el.querySelector("#sp-caf-preview");
    this.fillEl = el.querySelector("#sp-caf-progress-fill");
    this.timeCurEl = el.querySelector("#sp-caf-time-cur");
    this.timeTotEl = el.querySelector("#sp-caf-time-tot");
    this.playPauseBtn = el.querySelector("#sp-caf-play-pause");
    this.stopBtn = el.querySelector("#sp-caf-stop");
    this.liveToggleEl = el.querySelector("#sp-caf-live-toggle");
    this.liveToggleEl.checked = this.liveReadEnabled;

    el.querySelector("#sp-caf-close")?.addEventListener("click", () => {
      this.stop();
      this.popup.hidden = true;
    });
    this.playPauseBtn?.addEventListener("click", () => this.togglePause());
    this.stopBtn?.addEventListener("click", () => this.stop());
    this.liveToggleEl?.addEventListener("change", () => this.setLivePref(this.liveToggleEl.checked));

    // Arrastar popup flutuante (mouse e toque)
    const handle = el.querySelector("#sp-caf-drag-handle");
    handle?.addEventListener("pointerdown", (ev) => {
      if (ev.target.closest("button")) return;
      const rect = el.getBoundingClientRect();
      el.style.right = "auto";
      el.style.bottom = "auto";
      el.style.left = `${rect.left}px`;
      el.style.top = `${rect.top}px`;
      this.dragState = { dx: ev.clientX - rect.left, dy: ev.clientY - rect.top };
      handle.setPointerCapture?.(ev.pointerId);
    });
    window.addEventListener("pointermove", (ev) => {
      if (!this.dragState || !this.popup || this.popup.hidden) return;
      const maxX = Math.max(8, window.innerWidth - this.popup.offsetWidth - 8);
      const maxY = Math.max(8, window.innerHeight - this.popup.offsetHeight - 8);
      const x = Math.min(maxX, Math.max(8, ev.clientX - this.dragState.dx));
      const y = Math.min(maxY, Math.max(8, ev.clientY - this.dragState.dy));
      this.popup.style.left = `${x}px`;
      this.popup.style.top = `${y}px`;
    });
    window.addEventListener("pointerup", () => { this.dragState = null; });

    return el;
  }

  _fmtSec(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }

  stop() {
    clearInterval(this.progressTimer);
    this.progressTimer = null;
    this.playing = false;
    this.paused = false;
    this.musicGen.stop();
    if (this.audioEl) {
      try { this.audioEl.pause(); this.audioEl.currentTime = 0; } catch {}
    }
    try { window.speechSynthesis?.cancel?.(); } catch {}
    if (this.fillEl) this.fillEl.style.width = "0%";
    if (this.timeCurEl) this.timeCurEl.textContent = "00:00";
    if (this.playPauseBtn) this.playPauseBtn.innerHTML = '<i class="fa-solid fa-play" aria-hidden="true"></i>';
  }

  togglePause() {
    if (this.audioEl && this.audioEl.src) {
      if (this.audioEl.paused) {
        this.audioEl.play().catch(() => {});
        this.paused = false;
        this.playPauseBtn.innerHTML = '<i class="fa-solid fa-pause" aria-hidden="true"></i>';
      } else {
        this.audioEl.pause();
        this.paused = true;
        this.playPauseBtn.innerHTML = '<i class="fa-solid fa-play" aria-hidden="true"></i>';
      }
      return;
    }
    if (window.speechSynthesis?.speaking) {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        this.paused = false;
        this.playPauseBtn.innerHTML = '<i class="fa-solid fa-pause" aria-hidden="true"></i>';
      } else {
        window.speechSynthesis.pause();
        this.paused = true;
        this.playPauseBtn.innerHTML = '<i class="fa-solid fa-play" aria-hidden="true"></i>';
      }
    } else if (this.currentText) {
      void this.playMessage(this.currentText, { openPopup: true, sing: this.isSinging });
    }
  }

  async playMessage(rawText, { openPopup = true, sing = false, requestedStyle = "" } = {}) {
    const clean = cleanTextForSpeech(rawText);
    if (!clean) return;
    // Mutex global: garante que a IA NUNCA fale duas vezes ao mesmo tempo!
    window.__SP_AUDIO_SPEAK_SEQ__ = (window.__SP_AUDIO_SPEAK_SEQ__ || 0) + 1;
    const mySeq = window.__SP_AUDIO_SPEAK_SEQ__;
    try { window.StreamPixCallAI?.stopAiPlayback?.(); } catch {}
    this.stop();
    this.ensurePopup();
    if (openPopup) this.popup.hidden = false;

    const activeChar = window.StreamPixCallAI?.activeCharacter || null;
    const savedVoice = window.StreamPixCallAI?.voiceId || (() => {
      try { return localStorage.getItem("streampix-call-voice-v1") || "clara"; } catch { return "clara"; }
    })();
    const intonation = detectEmotionAndIntonation(clean, activeChar);
    const isSong = sing || /\[\[SING/i.test(rawText) || /(?:🎵|🎶|♪|refr[aã]o:|verso\s*1:)/i.test(rawText);
    this.currentText = clean;
    this.isSinging = isSong;

    this.voiceNameEl.textContent = activeChar?.name ? `Personagem · ${activeChar.name}` : `StreamPix Call AI · ${savedVoice}`;
    this.intonationEl.textContent = `${intonation.label} (${intonation.rate >= 1 ? "+" : ""}${Math.round((intonation.rate - 1) * 100)}%)`;
    this.previewEl.textContent = clean.slice(0, 150) + (clean.length > 150 ? "…" : "");
    this.playPauseBtn.innerHTML = '<i class="fa-solid fa-pause" aria-hidden="true"></i>';

    if (isSong) {
      this.badgeEl.textContent = "MusicGenerator v1 · Beta";
      this.badgeEl.classList.add("is-music");
      const pred = this.musicGen.startBeat(clean, { requestedStyle, emotion: intonation.emotion });
      this.mlRowEl.hidden = false;
      this.mlStyleEl.textContent = `ML: ${pred.preset.name} (${pred.confidence}% match)`;
      this.mlMetaEl.textContent = `${pred.bpm} BPM · ${pred.preset.scaleName}`;
    } else {
      this.badgeEl.textContent = "Leitura IA";
      this.badgeEl.classList.remove("is-music");
      this.mlRowEl.hidden = true;
    }

    // Usa exatamente o mesmo motor de voz realista do Modo Call AI (/api/tts com failover)
    let playedServer = false;
    try {
      const base = resolveApiBase();
      const ttsUrls = [...new Set(base ? [`${base}/api/tts`, "https://streampix.jhonnathan-dev1.workers.dev/api/tts"] : ["/api/tts", "https://streampix.jhonnathan-dev1.workers.dev/api/tts"])];
      const payload = JSON.stringify({
        text: clean.slice(0, 1200),
        voice: savedVoice,
        expressive: true,
        realisticOnly: true,
        speed: isSong ? Math.min(1.08, intonation.rate) : intonation.rate
      });
      let audioUrl = "";
      for (const url of ttsUrls) {
        try {
          const res = await fetch(url, {
            method: "POST",
            headers: {
              "content-type": "application/json",
              ...(getAuthToken() ? { authorization: `Bearer ${getAuthToken()}` } : {})
            },
            body: payload
          });
          if (!res.ok) continue;
          const ct = String(res.headers.get("content-type") || "");
          if (ct.includes("audio")) {
            const blob = await res.blob();
            if (blob.size > 1000) {
              audioUrl = URL.createObjectURL(blob);
              break;
            }
          }
        } catch {}
      }
      if (mySeq !== window.__SP_AUDIO_SPEAK_SEQ__) return;
      if (audioUrl) {
        if (!this.audioEl) {
          this.audioEl = new Audio();
          this.audioEl.playsInline = true;
        }
        this.audioEl.pause();
        this.audioEl.src = audioUrl;
        this.audioEl.playbackRate = isSong ? Math.min(1.08, intonation.rate) : intonation.rate;
        this.playing = true;
        if (isSong) this.musicGen.setDucking(true);
        this.progressTimer = setInterval(() => {
          if (!this.audioEl || !this.audioEl.duration) return;
          const cur = this.audioEl.currentTime || 0;
          const tot = this.audioEl.duration || 1;
          this.fillEl.style.width = `${Math.min(100, (cur / tot) * 100)}%`;
          this.timeCurEl.textContent = this._fmtSec(cur);
          this.timeTotEl.textContent = this._fmtSec(tot);
        }, 120);
        this.audioEl.onended = () => {
          this.stop();
        };
        await this.audioEl.play();
        playedServer = true;
      }
    } catch {}

    // Fallback Web Speech API com entonação suave
    if (mySeq !== window.__SP_AUDIO_SPEAK_SEQ__) return;
    if (!playedServer && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(clean.slice(0, 1200));
        u.lang = "pt-BR";
        u.rate = intonation.rate;
        u.pitch = intonation.pitch;
        this.speechEstSec = Math.max(3, Math.round(clean.split(/\s+/).length / 2.6));
        this.speechStartAt = performance.now();
        this.playing = true;
        if (isSong) this.musicGen.setDucking(true);
        this.timeTotEl.textContent = this._fmtSec(this.speechEstSec);
        this.progressTimer = setInterval(() => {
          if (this.paused) return;
          const elapsed = (performance.now() - this.speechStartAt) / 1000;
          const pct = Math.min(98, (elapsed / this.speechEstSec) * 100);
          this.fillEl.style.width = `${pct}%`;
          this.timeCurEl.textContent = this._fmtSec(Math.min(elapsed, this.speechEstSec));
        }, 150);
        u.onend = () => this.stop();
        u.onerror = () => this.stop();
        this.speechUtterance = u;
        window.speechSynthesis.speak(u);
      } catch {}
    }
  }
}

const musicGenerator = new MusicGeneratorEngine();
const chatModeration = new StreamPixChatModeration();
const chatAudioPlayer = new StreamPixChatAudioPlayer(musicGenerator);

window.StreamPixMusicGen = {
  version: "MusicGenerator v1 (Beta)",
  presets: MUSIC_PRESETS,
  ml: musicGenerator.ml,
  engine: musicGenerator,
  audioPlayer: chatAudioPlayer,
  moderation: chatModeration,
  playChatMessage: (text, opts = {}) => chatAudioPlayer.playMessage(text, opts),
  openFloatingPlayerForMessage: (text, opts = {}) => chatAudioPlayer.playMessage(text, { ...opts, openPopup: true }),
  isLiveReadEnabled: () => chatAudioPlayer.liveReadEnabled,
  setLiveReadEnabled: (v) => chatAudioPlayer.setLivePref(v),
  evaluateMessage: (text) => chatModeration.evaluateUserMessage(text),
  applyBanUi: () => chatModeration.applyBanUi(),
  unban: () => chatModeration.unban()
};
