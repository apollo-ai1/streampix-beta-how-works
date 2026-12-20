// StreamPix Call AI V2 — Chamada de Voz em Tempo Real Avançada:
// - Tela OLED preta com Orbe Branco de Gradiente Abstrato Suave (60fps)
// - Modo Compacto no canto (arrastável + clique no círculo abre o chat + usa o app normalmente)
// - Captura de voz PCM 16kHz WAV com pré-roll (0,75s), VAD anti-ruído, guarda de eco e transcrição PT-BR de alta precisão
// - Compartilhamento de tela com Visão em Frames (5 pré-fala + 1 fps durante a fala + 2 pós-fala)
// - Voz Expressiva ElevenLabs eleven_v3 Creative com [emoção 1] [emoção 2] [descrição de fala]
// - Legenda sincronizada estritamente de 2 linhas acima do círculo
// - Aura luminosa nas bordas do app quando a IA controla a tela

const CALL_VOICES = [
  { id: "clara", label: "Clara · Expressiva" },
  { id: "marina", label: "Marina · Estúdio" },
  { id: "sofia", label: "Sofia · Acolhedora" },
  { id: "alex", label: "Alex · Natural" },
  { id: "lucas", label: "Lucas · Animado" },
  { id: "bruno", label: "Bruno · Grave" },
  { id: "narrador", label: "Narrador Épico" },
  { id: "locutor", label: "Locutor de Live" }
];

const DYNAMIC_SILENCE_MIN_MS = 380;
const DYNAMIC_SILENCE_BASE_MS = 450;
const DYNAMIC_SILENCE_MAX_MS = 500;
const SUSTAINED_SPEECH_MS = 110;
const NO_TRANSCRIPT_DISCARD_MS = 520;
const TRANSCRIPT_IDLE_COMMIT_MS = 520;
const BARGE_IN_SUSTAINED_MS = 280;
const ECHO_COOLDOWN_MS = 320;
const STOP_SPEECH_CMD_RE = /\b(cala\s*(?:a\s*)?boca|calaboca|streampix[\s,]*(?:pare|para|sil[eê]ncio|chega|stop)|(?:pare|para)\s+streampix|pode\s+parar|chega\s+de\s+falar|fica\s+quiet[ao]|sil[eê]ncio\s+streampix)\b/i;
const PRE_ROLL_SEC = 0.95;
const POST_TAIL_SEC = 0.55;
const MAX_TURN_AUDIO_SEC = 32;
const SILENT_WAV_DATA_URI = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
const SCREEN_PRE_MAX = 5;
const SCREEN_DURING_MAX = 16;
const SCREEN_POST_COUNT = 2;
const VOICE_STORAGE_KEY = "streampix-call-ai-voice-v1";
const MINI_POS_STORAGE_KEY = "streampix-call-mini-pos-v1";

// ==========================================================================
// EFEITOS SONOROS SOFTS (WEB AUDIO STUDIO MICRO-SFX — 12 EVENTOS)
// ==========================================================================
class StreamPixSoftSfxEngine {
  constructor() {
    this.ctx = null;
  }

  _getCtx() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx || this.ctx.state === "closed") this.ctx = new AC();
      if (this.ctx.state === "suspended") void this.ctx.resume().catch(() => {});
      return this.ctx;
    } catch {
      return null;
    }
  }

  _tone(ctx, { freq = 520, freqEnd = null, type = "sine", start = 0, dur = 0.14, gain = 0.048, lp = 2400 }) {
    const now = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
    filt.type = "lowpass";
    filt.frequency.setValueAtTime(lp, now);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.linearRampToValueAtTime(gain, now + Math.min(0.022, dur * 0.25));
    amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(filt);
    filt.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  play(kind) {
    const ctx = this._getCtx();
    if (!ctx) return;
    switch (kind) {
      case "open": // Abrir Call AI: acorde ascendente suave cristalino
        this._tone(ctx, { freq: 440, dur: 0.22, start: 0, gain: 0.042, lp: 2200 });
        this._tone(ctx, { freq: 554.37, dur: 0.24, start: 0.055, gain: 0.04, lp: 2400 });
        this._tone(ctx, { freq: 659.25, dur: 0.30, start: 0.11, gain: 0.036, lp: 2600 });
        break;
      case "close": // Fechar Call AI: queda suave de veludo
        this._tone(ctx, { freq: 523.25, freqEnd: 392, dur: 0.20, start: 0, gain: 0.038, lp: 1800 });
        this._tone(ctx, { freq: 392, freqEnd: 293.66, dur: 0.24, start: 0.07, gain: 0.034, lp: 1500 });
        break;
      case "listening": // Ela estar ouvindo: gota aérea gentil
        this._tone(ctx, { freq: 587.33, freqEnd: 659.25, dur: 0.12, start: 0, gain: 0.028, lp: 2100 });
        break;
      case "task": // Ela fazer alguma tarefa: dupla confirmação limpa
        this._tone(ctx, { freq: 523.25, dur: 0.11, start: 0, gain: 0.036, lp: 2400 });
        this._tone(ctx, { freq: 783.99, dur: 0.19, start: 0.075, gain: 0.04, lp: 2600 });
        break;
      case "control": // Ela controlar a tela: varredura harmônica etérea
        this._tone(ctx, { freq: 392, freqEnd: 587.33, type: "triangle", dur: 0.20, start: 0, gain: 0.032, lp: 1900 });
        this._tone(ctx, { freq: 587.33, freqEnd: 880, dur: 0.26, start: 0.06, gain: 0.026, lp: 2200 });
        break;
      case "mute": // Mutar microfone: toque suave grave fechado
        this._tone(ctx, { freq: 330, freqEnd: 220, dur: 0.11, start: 0, gain: 0.042, lp: 1200 });
        break;
      case "unmute": // Desmutar microfone: abertura clara leve
        this._tone(ctx, { freq: 330, freqEnd: 493.88, dur: 0.13, start: 0, gain: 0.04, lp: 2200 });
        break;
      case "screenOn": // Compartilhar tela: brilho harmônico ascendente
        this._tone(ctx, { freq: 493.88, dur: 0.18, start: 0, gain: 0.034, lp: 2400 });
        this._tone(ctx, { freq: 739.99, dur: 0.24, start: 0.06, gain: 0.036, lp: 2800 });
        break;
      case "screenOff": // Deixar de compartilhar tela: respiro suave descendente
        this._tone(ctx, { freq: 659.25, freqEnd: 440, dur: 0.18, start: 0, gain: 0.032, lp: 1800 });
        break;
      case "minimize": // Minimizar a IA para uso do app: deslize suave p/ baixo
        this._tone(ctx, { freq: 620, freqEnd: 370, dur: 0.15, start: 0, gain: 0.032, lp: 1700 });
        break;
      case "maximize": // Maximizar a IA: expansão suave p/ cima
        this._tone(ctx, { freq: 370, freqEnd: 640, dur: 0.17, start: 0, gain: 0.034, lp: 2200 });
        break;
      case "end": // Encerrar a Call: cadência gentil de despedida
        this._tone(ctx, { freq: 523.25, dur: 0.16, start: 0, gain: 0.04, lp: 1900 });
        this._tone(ctx, { freq: 392, dur: 0.19, start: 0.09, gain: 0.036, lp: 1600 });
        this._tone(ctx, { freq: 293.66, dur: 0.28, start: 0.18, gain: 0.032, lp: 1300 });
        break;
      default:
        this._tone(ctx, { freq: 520, dur: 0.10, start: 0, gain: 0.028 });
    }
  }
}
const callSfx = new StreamPixSoftSfxEngine();
window.StreamPixCallSfx = callSfx;

function resolveCallApiBase() {
  try {
    if (window.StreamPixApi?.getBase) return window.StreamPixApi.getBase();
  } catch {}
  const host = String(location.hostname || "").toLowerCase();
  if (["localhost", "127.0.0.1", "streampix.jhonnathan-dev1.workers.dev", "streampix.investechsoftwares.com"].includes(host)) {
    return "";
  }
  return "https://streampix.jhonnathan-dev1.workers.dev";
}

function getCallAuthToken() {
  try { return localStorage.getItem("streampix-auth-token-v1") || sessionStorage.getItem("streampix-auth-token-v1") || ""; } catch { return ""; }
}

const CALL_EMOTION_PALETTES = {
  raiva:       { label: "Raiva",        c1: "rgba(239, 68, 68, 0.36)",  c2: "rgba(185, 28, 28, 0.28)",  c3: "rgba(248, 113, 113, 0.16)" },
  amor:        { label: "Amor",         c1: "rgba(236, 72, 153, 0.36)", c2: "rgba(244, 114, 182, 0.26)", c3: "rgba(251, 113, 133, 0.18)" },
  neutro:      { label: "Neutro",       c1: "rgba(37, 99, 235, 0.32)",  c2: "rgba(56, 189, 248, 0.22)", c3: "rgba(96, 165, 250, 0.14)" },
  alegre:      { label: "Alegre",       c1: "rgba(16, 185, 129, 0.36)", c2: "rgba(52, 211, 153, 0.24)", c3: "rgba(34, 197, 94, 0.16)" },
  melancolico: { label: "Melancólico",  c1: "rgba(100, 116, 139, 0.34)", c2: "rgba(148, 163, 184, 0.22)", c3: "rgba(71, 85, 105, 0.18)" },
  vibe:        { label: "Em vibe",      c1: "rgba(139, 92, 246, 0.38)", c2: "rgba(168, 85, 247, 0.26)", c3: "rgba(192, 132, 252, 0.18)" },
  vergonha:    { label: "Com vergonha", c1: "rgba(234, 179, 8, 0.34)",  c2: "rgba(250, 204, 21, 0.22)", c3: "rgba(253, 224, 71, 0.14)" },
  entediado:   { label: "Entediado",    c1: "rgba(249, 115, 22, 0.34)", c2: "rgba(251, 146, 60, 0.24)", c3: "rgba(234, 88, 12, 0.16)" }
};

const AI_ACTION_PRESETS = [
  { id: "custom", label: "Personalizado", insp: "", personality: "", speechStyle: "", allowSwear: false, defaultEmotion: "neutro" },
  { id: "jarvis", label: "J.A.R.V.I.S. (Homem de Ferro)", insp: "J.A.R.V.I.S. (Homem de Ferro)", personality: "Sério, analítico, extremamente eficiente, pouco emotivo, focado em automações, diagnósticos rápidos e execução tática impecável.", speechStyle: "Formal, conciso, calmo, direto ao ponto, sem exageros emocionais, pronto para automações e telemetria.", allowSwear: false, defaultEmotion: "neutro", voiceId: "alex" },
  { id: "cartman", label: "Cartman (South Park)", insp: "Eric Cartman (South Park)", personality: "Sarcástico, dramático, egoísta de forma cômica e cheio de opiniões exageradas.", speechStyle: "Irônico, impaciente, gírias afiadas e humor ácido.", allowSwear: true, defaultEmotion: "raiva" },
  { id: "kyle", label: "Kyle (South Park)", insp: "Kyle Broflovski (South Park)", personality: "Sensato, direto, questionador e que tenta colocar ordem no caos com humor.", speechStyle: "Claro, expressivo, indignado quando algo não faz sentido.", allowSwear: false, defaultEmotion: "neutro" },
  { id: "casimiro", label: "Casimiro (Streamer)", insp: "Casimiro Miguel", personality: "Gente boa, bem-humorado, reage a tudo com carisma brasileiro e papo reto.", speechStyle: "Descontraído, expressões como 'meteu essa', 'simplesmente', 'papo reto'.", allowSwear: false, defaultEmotion: "alegre" },
  { id: "alanzoka", label: "Alanzoka (Gamer)", insp: "Alanzoka", personality: "Empolgado, engraçado, reage com sustos, risadas e energia de live.", speechStyle: "Rápido, expressivo, animadíssimo com jogos e comunidade.", allowSwear: false, defaultEmotion: "alegre" },
  { id: "deadpool", label: "Deadpool (Ryan Reynolds)", insp: "Deadpool / Ryan Reynolds", personality: "Quebra a quarta parede, faz piadas rápidas, ácido e carismático.", speechStyle: "Ágil, sarcástico, provocador e cheio de referências pop.", allowSwear: true, defaultEmotion: "vibe" },
  { id: "tonystark", label: "Tony Stark", insp: "Tony Stark (Homem de Ferro)", personality: "Gênio confiante, espirituoso, prático e elegante.", speechStyle: "Confiante, sarcástico na medida certa, focado em tecnologia.", allowSwear: false, defaultEmotion: "vibe" },
  { id: "snoop", label: "Snoop Dogg", insp: "Snoop Dogg", personality: "Totalmente relaxado, estiloso, positivo e na paz.", speechStyle: "Calmo, musical, cheio de vibe boa e gírias descoladas.", allowSwear: false, defaultEmotion: "vibe" }
];

const AI_ACTION_CHARS_KEY = "streampix-ai-action-chars-v1";
const AI_ACTION_ACTIVE_KEY = "streampix-ai-action-active-char-v1";

function detectCallEmotionKey(text = "", fallback = "neutro") {
  const s = String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (/\b(raiva|brav[oa]|odio|irritad|furios|ranco|aff|droga|absurdo|revoltad)\b/.test(s)) return "raiva";
  if (/\b(amor|carinh|apaixonad|coracao|fof[oa]|lindo|te amo|querid|adoro|beijo)\b/.test(s)) return "amor";
  if (/\b(alegre|feliz|animad|empolgad|uhul|demais|maravilh|risada|haha|kkk|bora|show)\b/.test(s)) return "alegre";
  if (/\b(melancol|triste|saudade|sozinh|chorar|pesar|desanimad|vazio)\b/.test(s)) return "melancolico";
  if (/\b(vibe|musica|ritmo|festa|insano|estiloso|sinistro|brabo|fire)\b/.test(s)) return "vibe";
  if (/\b(vergonha|timid|corad|sem graca|ops|ai meu deus|desculpa|constrangid)\b/.test(s)) return "vergonha";
  if (/\b(entediad|tedio|sono|preguica|tanto faz|monotono|cansad)\b/.test(s)) return "entediado";
  return CALL_EMOTION_PALETTES[fallback] ? fallback : "neutro";
}

export function extractExpressiveVoiceTags(rawText) {
  const tags = [];
  // Trava cliente estrita contra vazamento de pensamento, instruções vocais, tags [/status] e HTML
  const str = String(rawText || "")
    .replace(/\[send(?:In\d+)?onDiscord\][\s\S]*?\[\/\]/gi, " ")
    .replace(/<(think|thought|reasoning|analysis|internal)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<sp-(?:grid|list|card|row|cell|item|step)[^>]*>[\s\S]*?<\/sp-(?:grid|list|card|row|cell|item|step)>/gi, " ")
    .replace(/\[\/[^\[\]]{1,80}\]/g, " ")
    .replace(/^\s*(?:pensamento|racioc[ií]nio|instru[cç][aã]o|dire[cç][aã]o vocal|estilo(?:\s*\([^)]*\))?|nota interna|an[aá]lise|regra)\s*:\s*[^\n]*$/gim, " ");
  const re = /\[([^\[\]]{2,42})\]/g;
  let m;
  while ((m = re.exec(str)) !== null) {
    const clean = m[1].trim();
    if (clean && !clean.startsWith("/") && !/^https?:\/\//i.test(clean) && !/(instru[cç]|prompt|nunca leia|colchete|sistema|regra|formato|pensamento)/i.test(clean) && tags.length < 3) {
      tags.push(clean);
    }
  }
  const spokenDisplay = str
    .replace(/<[^>]+>/g, " ")
    .replace(/\[[^\[\]]{1,80}\]/g, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/#{1,6}\s*/g, "")
    .replace(/\*\*|__|[*_`~]/g, "")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\)]+)\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
  return { tags, spokenDisplay };
}

export function ensureExpressiveTags(rawText) {
  const { spokenDisplay } = extractExpressiveVoiceTags(rawText);
  if (!spokenDisplay) return "Não consegui te ouvir direito, pode falar de novo?";
  // Trava absoluta: envia SOMENTE texto falado puro para TTS (nunca injeta instruções/colchetes que o modelo possa ler!)
  return spokenDisplay;
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const s = String(reader.result || "");
      resolve(s.includes(",") ? s.split(",").pop() : s);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// Downsampling linear + filtro DC + codificador PCM 16kHz Mono 16-bit WAV (universal em Firefox/Chrome/Safari)
function encodeMonoWav16k(floatChunks, inputSampleRate, trimMaxSamples = 0) {
  if (!floatChunks || !floatChunks.length) return null;
  let totalLen = 0;
  for (const c of floatChunks) totalLen += c.length;
  const effectiveLen = trimMaxSamples > 0 ? Math.min(totalLen, trimMaxSamples) : totalLen;
  if (effectiveLen < Math.floor(inputSampleRate * 0.10)) return null;

  const merged = new Float32Array(effectiveLen);
  let offset = 0;
  for (const c of floatChunks) {
    if (offset >= effectiveLen) break;
    const take = Math.min(c.length, effectiveLen - offset);
    merged.set(take === c.length ? c : c.subarray(0, take), offset);
    offset += take;
  }

  // Remove eventual offset DC do microfone para maximizar clareza vocal
  let dcSum = 0;
  for (let i = 0; i < merged.length; i++) dcSum += merged[i];
  const dcMean = dcSum / merged.length;
  if (Math.abs(dcMean) > 0.0005) {
    for (let i = 0; i < merged.length; i++) merged[i] -= dcMean;
  }

  const targetRate = 16000;
  let samples;
  if (inputSampleRate === targetRate) {
    samples = merged;
  } else {
    const ratio = inputSampleRate / targetRate;
    const newLen = Math.max(1, Math.floor(merged.length / ratio));
    samples = new Float32Array(newLen);
    for (let i = 0; i < newLen; i++) {
      const idx = i * ratio;
      const i0 = Math.floor(idx);
      const i1 = Math.min(merged.length - 1, i0 + 1);
      const frac = idx - i0;
      samples[i] = merged[i0] * (1 - frac) + merged[i1] * frac;
    }
  }

  // Normalização inteligente para microfones baixos (notebook/headset) sem distorcer picos
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > peak) peak = a;
  }
  if (peak < 0.001) return null; // Silêncio absoluto
  const gain = peak < 0.55 ? Math.min(7.5, 0.82 / peak) : 1.0;

  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (off, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, samples.length * 2, true);

  let pos = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i] * gain));
    view.setInt16(pos, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    pos += 2;
  }
  return new Blob([buffer], { type: "audio/wav" });
}

// ==========================================================================
// AURA LUMINOSA NAS BORDAS DO APP QUANDO A STREAMPIX IA CONTROLA A TELA
// ==========================================================================
class StreamPixAiControlAuraController {
  constructor() {
    this.el = null;
    this.actionEl = null;
    this.activeCount = 0;
    this.lingerTimer = null;
    this.isActive = false;
  }

  ensureDom() {
    if (this.el && document.body.contains(this.el)) return this.el;
    let el = document.querySelector("#sp-ai-control-aura");
    if (!el) {
      el = document.createElement("div");
      el.id = "sp-ai-control-aura";
      el.className = "sp-ai-control-aura";
      el.setAttribute("aria-live", "polite");
      el.setAttribute("aria-atomic", "true");
      el.innerHTML = `
        <div class="sp-ai-control-aura-frame" aria-hidden="true"></div>
        <div class="sp-ai-control-aura-edge is-top" aria-hidden="true"></div>
        <div class="sp-ai-control-aura-edge is-right" aria-hidden="true"></div>
        <div class="sp-ai-control-aura-edge is-bottom" aria-hidden="true"></div>
        <div class="sp-ai-control-aura-edge is-left" aria-hidden="true"></div>
        <div class="sp-ai-control-pill">
          <span class="sp-ai-control-pill-spark" aria-hidden="true"></span>
          <span>StreamPix IA controlando a tela</span>
          <span class="sp-ai-control-pill-action" id="sp-ai-control-pill-action"></span>
        </div>
      `;
      document.body.append(el);
    }
    this.el = el;
    this.actionEl = el.querySelector("#sp-ai-control-pill-action");
    return el;
  }

  start(actionLabel = "") {
    this.ensureDom();
    clearTimeout(this.lingerTimer);
    this.activeCount++;
    this.isActive = true;
    if (this.actionEl) {
      this.actionEl.textContent = actionLabel ? `· ${actionLabel}` : "";
    }
    this.el.classList.add("is-active");
    document.body.classList.add("sp-ai-controlling-screen");
    window.dispatchEvent(new CustomEvent("streampix:ai-control-aura", { detail: { active: true, label: actionLabel } }));
  }

  update(actionLabel = "") {
    if (!this.isActive) return this.start(actionLabel);
    if (this.actionEl && actionLabel) {
      this.actionEl.textContent = `· ${actionLabel}`;
    }
  }

  stop(lingerMs = 1350) {
    this.activeCount = Math.max(0, this.activeCount - 1);
    if (this.activeCount > 0) return;
    clearTimeout(this.lingerTimer);
    this.lingerTimer = setTimeout(() => {
      if (this.activeCount > 0) return;
      this.isActive = false;
      this.el?.classList.remove("is-active");
      document.body.classList.remove("sp-ai-controlling-screen");
      window.dispatchEvent(new CustomEvent("streampix:ai-control-aura", { detail: { active: false, label: "" } }));
    }, Math.max(300, lingerMs));
  }

  pulse(actionLabel = "", durationMs = 1650) {
    this.start(actionLabel);
    setTimeout(() => this.stop(350), Math.max(450, durationMs));
  }
}

const aiControlAura = new StreamPixAiControlAuraController();
window.StreamPixAiControlAura = aiControlAura;

// ==========================================================================
// MOTOR PRINCIPAL STREAMPIX CALL AI V2
// ==========================================================================
class StreamPixCallAiEngine {
  constructor() {
    this.active = false;
    this.compact = false;
    this.state = "idle"; // idle | listening | thinking | speaking | muted
    this.muted = false;
    this.aiControllingScreen = false;
    this.voiceId = this.loadSavedVoice();
    this.callStartedAt = 0;
    this.timerInterval = null;

    // Audio & Capture (WebAudio PCM 16kHz WAV + MediaRecorder fallback)
    this.mediaStream = null;
    this.audioCtx = null;
    this.micSourceNode = null;
    this.micAnalyser = null;
    this.micData = null;
    this.pcmProcessor = null;
    this.pcmSilentGain = null;
    this.preRollChunks = [];
    this.preRollSamples = 0;
    this.turnPcmChunks = [];
    this.turnPcmSamples = 0;
    this.tailRemainingSamples = 0;
    this.pcmSampleRate = 48000;
    this.echoGuardUntil = 0;

    // TTS Playback
    this.ttsAnalyser = null;
    this.ttsData = null;
    this.ttsSourceNode = null;
    this.ttsAudioEl = null;
    this.ttsObjectUrl = null;

    // Speech Recognition (live preview + hint) + MediaRecorder fallback
    this.recognition = null;
    this.recognitionSupported = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
    this.recognitionRunning = false;
    this.recognitionRestartTimer = null;
    this.mediaRecorder = null;
    this.recordedChunks = [];
    this.recordedMime = "audio/webm";

    // Turn, Dynamic VAD, Cancel-and-Append & Barge-In State
    this.finalTranscriptParts = [];
    this.interimTranscript = "";
    this.accumulatedUserTranscript = "";
    this.lastUserPrompt = "";
    this.interruptedContext = null;
    this.activeTurnAbort = null;
    this.bargeInCandidateAt = 0;
    this.speakingStartedAt = 0;
    this.hasSpokenInTurn = false;
    this.speechCandidateAt = 0;
    this.speechDetectedAt = 0;
    this.lastSpeechAt = 0;
    this.silenceProgress = 0;
    this.turnGenerationId = 0;
    this.noiseFloor = 0.014;
    this.aiActionMode = false;
    this.activeCharacter = null;
    this.currentEmotion = "neutro";
    this.charsDrawerOpen = false;
    this.communityCharacters = [];
    this.loadStoredCharacters();
    this.cardMorphOpen = false;
    this.cardAutoScrollRaf = 0;
    this.cardAutoScrollPaused = false;

    // Screen Sharing & Vision Frame Buffer (5 pré + 1fps durante + 2 pós)
    this.screenSharing = false;
    this.screenStream = null;
    this.screenVideoEl = null;
    this.screenCanvas = null;
    this.screenCtx = null;
    this.screenInterval = null;
    this.screenPreRing = [];
    this.turnPreFrames = [];
    this.turnDuringFrames = [];
    this.turnPostFrames = [];
    this.lastDuringCaptureAt = 0;
    this.postCaptureMarks = [false, false];

    // Mini Draggable Corner Position
    this.miniPos = this.loadMiniPos();
    this.dragState = null;

    // Animation & 2-Line Caption State
    this.rafId = 0;
    this.smoothLevel = 0;
    this.smoothGlow = 0;
    this.smoothScale = 1;
    this.orbTime = 0;
    this.lastFrameTs = 0;
    this.captionWords = [];
    this.captionShownCount = 0;
    this.captionRafId = 0;
    this.captionAudioStart = 0;
    this.captionDurationMs = 0;
    this.captionStreamingDone = false;
    this.currentSpokenDisplay = "";

    // DOM refs
    this.overlay = null;
    this.canvas = null;
    this.ctx = null;
    this.miniDock = null;
    this.miniOrbBtn = null;
    this.miniCanvas = null;
    this.miniCtx = null;
    this.miniCaptionEl = null;
    this.miniMuteBtn = null;
    this.miniScreenBtn = null;
    this.screenBanner = null;
    this.screenPreviewWrap = null;
    this.screenPreviewVideo = null;
    this.screenPreviewCount = null;
    this.visionChip = null;
    this.haloEl = null;
    this.ambientEl = null;
    this.captionWindow = null;
    this.captionTrack = null;
    this.moodPill = null;
    this.stateLabel = null;
    this.userTranscriptEl = null;
    this.timerEl = null;
    this.muteBtn = null;
    this.screenBtn = null;
    this.compactBtn = null;
    this.compactTopBtn = null;
    this.actionPill = null;
    this.keyboardBtn = null;
    this.textFallbackForm = null;
    this.textFallbackInput = null;
    this.voiceSelect = null;

    window.addEventListener("streampix:ai-control-aura", (ev) => {
      this.aiControllingScreen = Boolean(ev?.detail?.active);
    });
    window.addEventListener("resize", () => this.clampMiniDockPosition());

    this.ensureDom();
  }

  loadSavedVoice() {
    try {
      const saved = localStorage.getItem(VOICE_STORAGE_KEY);
      if (saved && CALL_VOICES.some((v) => v.id === saved)) return saved;
    } catch {}
    return "clara";
  }

  loadMiniPos() {
    try {
      const raw = localStorage.getItem(MINI_POS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Number.isFinite(parsed?.x) && Number.isFinite(parsed?.y)) return { x: parsed.x, y: parsed.y };
      }
    } catch {}
    return null;
  }

  saveMiniPos(x, y) {
    this.miniPos = { x: Math.round(x), y: Math.round(y) };
    try { localStorage.setItem(MINI_POS_STORAGE_KEY, JSON.stringify(this.miniPos)); } catch {}
  }

  ensureDom() {
    // 1. Banner persistente de tela compartilhada (visível em tela cheia e modo compacto)
    if (!document.querySelector("#sp-call-screen-banner")) {
      const banner = document.createElement("button");
      banner.type = "button";
      banner.id = "sp-call-screen-banner";
      banner.className = "sp-call-screen-banner";
      banner.hidden = true;
      banner.innerHTML = `
        <span class="sp-call-screen-dot" aria-hidden="true"></span>
        <span class="sp-call-screen-banner-text">O modelo está observando sua tela, clique aqui para encerrar</span>
        <i class="fa-solid fa-xmark sp-call-screen-banner-end" aria-hidden="true"></i>
      `;
      banner.addEventListener("click", () => this.stopScreenShare());
      document.body.append(banner);
    }
    this.screenBanner = document.querySelector("#sp-call-screen-banner");

    // 2. Overlay Full-Screen Call AI
    if (!document.querySelector("#sp-call-ai-overlay")) {
      const sec = document.createElement("section");
      sec.id = "sp-call-ai-overlay";
      sec.className = "sp-call-overlay";
      sec.setAttribute("role", "dialog");
      sec.setAttribute("aria-modal", "true");
      sec.setAttribute("aria-label", "Chamada de voz StreamPix Call AI");
      sec.dataset.callState = "idle";
      sec.hidden = true;
      sec.innerHTML = `
        <div class="sp-call-emotion-wave" id="sp-call-emotion-wave" data-emotion="neutro" aria-hidden="true"></div>
        <div class="sp-call-ambient" id="sp-call-ambient" aria-hidden="true"></div>
        <header class="sp-call-topbar">
          <div class="sp-call-brand">
            <span class="sp-call-live-dot" aria-hidden="true"></span>
            <span class="sp-call-brand-title" id="sp-call-brand-title">StreamPix Call AI</span>
            <span class="sp-call-timer" id="sp-call-timer">00:00</span>
            <span class="sp-call-vision-chip" id="sp-call-vision-chip" hidden><i class="fa-solid fa-eye" aria-hidden="true"></i> Visão ativa</span>
          </div>
          <div class="sp-call-top-actions">
            <div class="sp-call-more-wrap">
              <button type="button" class="sp-call-top-btn sp-call-more-btn" id="sp-call-more-btn" aria-label="Mais opções da chamada" title="Mais opções" aria-expanded="false" aria-controls="sp-call-more-menu">
                <i class="fa-solid fa-ellipsis" aria-hidden="true"></i>
                <span>Mais opções</span>
              </button>
              <div class="sp-call-more-menu" id="sp-call-more-menu" hidden role="menu" aria-label="Mais opções da chamada">
                <button type="button" class="sp-call-chars-btn sp-call-menu-item" id="sp-call-chars-btn" title="Ver personagens públicos e privados da comunidade" aria-expanded="false">
                  <i class="fa-solid fa-masks-theater" aria-hidden="true"></i>
                  <span>Personagens</span>
                </button>
                <button type="button" class="sp-call-live-btn sp-call-menu-item" id="sp-call-live-btn" title="Live Co-Host: detectar live e ler/interagir com o chat ao vivo enquanto ouve você" aria-expanded="false">
                  <span class="sp-call-live-pill-dot" aria-hidden="true"></span>
                  <span id="sp-call-live-btn-label">Live Chat</span>
                </button>
                <button type="button" class="sp-call-fast-btn sp-call-menu-item" id="sp-call-fast-mode-btn" title="Modo Respostas Rápidas (meta <= 3s com motor leve)" aria-pressed="true">
                  <i class="fa-solid fa-bolt" aria-hidden="true"></i>
                  <span>Modo Rápido</span>
                </button>
                <label class="sp-call-voice-select-wrap sp-call-menu-voice" title="Escolher voz expressiva da chamada">
                  <i class="fa-solid fa-volume-high" aria-hidden="true"></i>
                  <select class="sp-call-voice-select" id="sp-call-voice-select" aria-label="Voz da StreamPix IA">
                    ${CALL_VOICES.map((v) => `<option value="${v.id}" ${v.id === this.voiceId ? "selected" : ""}>${v.label}</option>`).join("")}
                  </select>
                </label>
              </div>
            </div>
            <button type="button" class="sp-call-top-btn" id="sp-call-compact-top-btn" aria-label="Compactar para o canto da tela" title="Compactar e usar o app enquanto conversa">
              <i class="fa-solid fa-down-left-and-up-right-to-center" aria-hidden="true"></i>
              <span>Compactar</span>
            </button>
            <button type="button" class="sp-call-close-btn" id="sp-call-close-btn" aria-label="Encerrar chamada" title="Encerrar chamada">
              <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </div>
        </header>

        <aside class="sp-call-chars-drawer" id="sp-call-chars-drawer" hidden aria-label="Personagens disponíveis">
          <div class="sp-call-chars-head">
            <div>
              <strong><i class="fa-solid fa-masks-theater" aria-hidden="true"></i> Personagens</strong>
              <small>Criados pela comunidade e por você</small>
            </div>
            <button type="button" class="sp-call-chars-close" id="sp-call-chars-close" aria-label="Fechar menu de personagens"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <div class="sp-call-chars-list" id="sp-call-chars-list"></div>
        </aside>

        <aside class="sp-call-live-drawer" id="sp-call-live-drawer" hidden aria-label="Chat ao vivo da Live">
          <div class="sp-call-live-head">
            <div>
              <strong><span class="sp-call-live-pill-dot" aria-hidden="true"></span> Live Co-Host</strong>
              <small id="sp-call-live-status-text">Monitorando canal conectado…</small>
            </div>
            <button type="button" class="sp-call-chars-close" id="sp-call-live-close" aria-label="Fechar painel da live"><i class="fa-solid fa-xmark"></i></button>
          </div>
          <form class="sp-call-live-form" id="sp-call-live-form">
            <input type="text" id="sp-call-live-channel-input" placeholder="@seucanal ou link da live" autocomplete="off">
            <button type="submit" title="Conectar ao canal/live">Conectar</button>
          </form>
          <label class="sp-call-live-toggle">
            <input type="checkbox" id="sp-call-live-auto-cb" checked>
            <span>Interagir automaticamente com o chat nas pausas (sem interromper você)</span>
          </label>
          <div class="sp-call-live-feed" id="sp-call-live-feed">
            <p class="sp-call-live-empty">Assim que sua live ficar online, as mensagens do chat aparecerão aqui em tempo real.</p>
          </div>
        </aside>

        <div class="sp-call-main-grid" id="sp-call-main-grid">
          <div class="sp-call-stage">
            <div class="sp-call-caption-stage">
              <span class="sp-call-mood-pill" id="sp-call-mood-pill" hidden aria-hidden="true"></span>
              <div class="sp-call-caption-window is-placeholder" id="sp-call-caption-window" aria-live="polite">
                <span class="sp-call-caption-track" id="sp-call-caption-track">Pode falar comigo em português ou outro idioma…</span>
              </div>
            </div>

            <div class="sp-call-orb-shell" id="sp-call-orb-shell" role="button" tabindex="0" aria-label="Orbe da StreamPix IA (toque para enviar agora ou interromper)" title="Toque no círculo para enviar agora ou interromper a fala">
              <div class="sp-call-orb-halo" id="sp-call-orb-halo" aria-hidden="true"></div>
              <canvas class="sp-call-orb-canvas" id="sp-call-orb-canvas" width="480" height="480"></canvas>
              <div class="sp-call-card-morph" id="sp-call-card-morph" hidden aria-label="Prévia interativa gerada pela IA">
                <div class="sp-call-card-morph-head">
                  <span class="sp-call-card-morph-title" id="sp-call-card-morph-title"><i class="fa-solid fa-sparkles" aria-hidden="true"></i> <span>Resultado gerado</span></span>
                  <div class="sp-call-card-morph-actions">
                    <button type="button" class="sp-call-card-morph-btn" id="sp-call-card-open-chat" title="Ver completo no chat"><i class="fa-solid fa-up-right-from-square" aria-hidden="true"></i> Chat</button>
                    <button type="button" class="sp-call-card-morph-btn is-primary" id="sp-call-card-close" title="Voltar ao círculo"><i class="fa-solid fa-circle-dot" aria-hidden="true"></i> Orbe</button>
                  </div>
                </div>
                <div class="sp-call-card-morph-scroll" id="sp-call-card-morph-scroll">
                  <div class="sp-call-card-morph-body" id="sp-call-card-morph-body"></div>
                </div>
              </div>
            </div>

            <div class="sp-call-status-block">
              <div class="sp-call-state-label" id="sp-call-state-label">Conectando microfone…</div>
              <div class="sp-call-user-transcript" id="sp-call-user-transcript"></div>
            </div>
          </div>

          <aside class="sp-call-action-builder" id="sp-call-action-builder" hidden aria-label="Configurar personagem AI Action">
            <div class="sp-call-ab-head">
              <div>
                <span class="sp-call-ab-kicker"><i class="fa-solid fa-bolt-lightning"></i> AI ACTION AGENT</span>
                <h3>Criar Personagem</h3>
              </div>
              <button type="button" class="sp-call-ab-toggle" id="sp-call-ab-close" title="Ocultar configurador"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div class="sp-call-ab-body">
              <label class="sp-call-ab-field">
                <span>Inspiração (South Park, YouTubers, Atores…)</span>
                <select id="sp-ab-preset">
                  ${AI_ACTION_PRESETS.map((p) => `<option value="${p.id}">${p.label}</option>`).join("")}
                </select>
              </label>
              <label class="sp-call-ab-field">
                <span>Nome do personagem</span>
                <input type="text" id="sp-ab-name" maxlength="40" placeholder="Ex.: Cartman da Live, Cazé Bot...">
              </label>
              <label class="sp-call-ab-field">
                <span>Personalidade</span>
                <textarea id="sp-ab-personality" rows="2" maxlength="320" placeholder="Descreva o jeito, humor e atitude do modelo..."></textarea>
              </label>
              <label class="sp-call-ab-field">
                <span>Forma de falar</span>
                <textarea id="sp-ab-speech" rows="2" maxlength="240" placeholder="Ex.: Gírias, tom sarcástico, rápido, calmo..."></textarea>
              </label>
              <div class="sp-call-ab-row2">
                <label class="sp-call-ab-check">
                  <input type="checkbox" id="sp-ab-swear">
                  <span>Permitir palavrões</span>
                </label>
                <label class="sp-call-ab-field" style="flex:1;">
                  <span>Visibilidade</span>
                  <select id="sp-ab-visibility">
                    <option value="public">Público (todos podem usar)</option>
                    <option value="private">Privado (só eu)</option>
                  </select>
                </label>
              </div>
              <div class="sp-call-ab-actions">
                <button type="button" class="sp-call-ab-btn is-preview" id="sp-ab-preview-btn"><i class="fa-solid fa-volume-high"></i> Experimentar</button>
                <button type="button" class="sp-call-ab-btn is-save" id="sp-ab-save-btn"><i class="fa-solid fa-check"></i> Salvar &amp; Usar</button>
              </div>
              <p class="sp-call-ab-msg" id="sp-ab-msg" hidden></p>
            </div>
          </aside>
        </div>

        <aside class="sp-call-screen-preview" id="sp-call-screen-preview" hidden aria-label="Prévia da tela compartilhada">
          <video class="sp-call-screen-preview-video" id="sp-call-screen-preview-video" muted playsinline autoplay></video>
          <div class="sp-call-screen-preview-meta">
            <span><i class="fa-solid fa-display" aria-hidden="true"></i> Tela ao vivo</span>
            <span id="sp-call-screen-preview-count">0/5 pré</span>
          </div>
        </aside>

        <div class="sp-call-controls-wrap">
          <form class="sp-call-text-fallback" id="sp-call-text-fallback" hidden>
            <input type="text" id="sp-call-text-input" maxlength="600" placeholder="Fale ou digite aqui na chamada..." autocomplete="off">
            <button type="submit" aria-label="Enviar mensagem na chamada"><i class="fa-solid fa-arrow-up" aria-hidden="true"></i></button>
          </form>
          <div class="sp-call-dock">
            <div class="sp-call-mic-group">
              <button type="button" class="sp-call-ctrl-btn" id="sp-call-mute-btn" aria-label="Silenciar microfone" title="Silenciar microfone" aria-pressed="false">
                <i class="fa-solid fa-microphone" aria-hidden="true"></i>
              </button>
              <button type="button" class="sp-call-mic-chevron-btn" id="sp-call-mic-picker-btn" aria-label="Escolher microfone" title="Selecionar entrada de microfone" aria-expanded="false" aria-controls="sp-call-mic-popover">
                <i class="fa-solid fa-chevron-up" aria-hidden="true"></i>
              </button>
              <div class="sp-call-mic-popover" id="sp-call-mic-popover" hidden>
                <div class="sp-call-mic-pop-head">
                  <span><i class="fa-solid fa-microphone-lines" style="margin-right:5px;"></i>Microfones disponíveis</span>
                  <small id="sp-call-mic-live-tag" style="color:#34d399;font-size:10px;">Tempo real</small>
                </div>
                <div class="sp-call-mic-list" id="sp-call-mic-list"></div>
                <div class="sp-call-mic-remote-card" id="sp-call-mic-remote-card">
                  <div>
                    <strong style="display:block;font-size:12px;"><i class="fa-solid fa-wifi" style="margin-right:5px;"></i>Microfone Remoto</strong>
                    <small style="color:#c4b5fd;font-size:10.5px;">Usar celular ou outro PC na rede</small>
                  </div>
                  <span style="font-size:10px;font-weight:750;padding:2px 7px;border-radius:999px;background:rgba(168,85,247,0.24);color:#f3e8ff;">Visual · Em breve</span>
                </div>
              </div>
            </div>
            <button type="button" class="sp-call-ctrl-btn" id="sp-call-screen-btn" aria-label="Compartilhar tela com a IA" title="Compartilhar tela (5 frames pré + 1fps + 2 pós)" aria-pressed="false">
              <i class="fa-solid fa-display" aria-hidden="true"></i>
            </button>
            <button type="button" class="sp-call-action-pill" id="sp-call-action-pill" hidden>
              <i class="fa-solid fa-paper-plane" aria-hidden="true"></i>
              <span>Enviar agora</span>
            </button>
            <button type="button" class="sp-call-ctrl-btn" id="sp-call-compact-btn" aria-label="Compactar para o canto" title="Compactar no canto e usar o app">
              <i class="fa-solid fa-compress" aria-hidden="true"></i>
            </button>
            <button type="button" class="sp-call-ctrl-btn" id="sp-call-keyboard-btn" aria-label="Digitar na chamada" title="Digitar na chamada" aria-pressed="false">
              <i class="fa-regular fa-keyboard" aria-hidden="true"></i>
            </button>
            <button type="button" class="sp-call-end-btn" id="sp-call-end-btn" aria-label="Encerrar chamada" title="Encerrar chamada">
              <i class="fa-solid fa-phone-slash" aria-hidden="true"></i>
            </button>
          </div>
        </div>
      `;
      document.body.append(sec);
    }

    // 3. Dock Compacto Flutuante e Arrastável no Canto da Tela
    if (!document.querySelector("#sp-call-mini-dock")) {
      const mini = document.createElement("aside");
      mini.id = "sp-call-mini-dock";
      mini.className = "sp-call-mini-dock";
      mini.setAttribute("aria-label", "Chamada Call AI compactada");
      mini.hidden = true;
      mini.innerHTML = `
        <div class="sp-call-mini-caption" id="sp-call-mini-caption" aria-live="polite"></div>
        <div class="sp-call-mini-core">
          <div class="sp-call-mini-controls">
            <button type="button" class="sp-call-mini-btn" id="sp-call-mini-expand" aria-label="Expandir tela de chamada" title="Expandir tela de chamada">
              <i class="fa-solid fa-up-right-and-down-left-from-center" aria-hidden="true"></i>
            </button>
            <button type="button" class="sp-call-mini-btn" id="sp-call-mini-screen" aria-label="Compartilhar tela" title="Compartilhar tela com a IA" aria-pressed="false">
              <i class="fa-solid fa-display" aria-hidden="true"></i>
            </button>
            <button type="button" class="sp-call-mini-btn" id="sp-call-mini-mute" aria-label="Silenciar microfone" title="Silenciar microfone" aria-pressed="false">
              <i class="fa-solid fa-microphone" aria-hidden="true"></i>
            </button>
            <button type="button" class="sp-call-mini-btn is-end" id="sp-call-mini-end" aria-label="Encerrar chamada" title="Encerrar chamada">
              <i class="fa-solid fa-phone-slash" aria-hidden="true"></i>
            </button>
          </div>
          <button type="button" class="sp-call-mini-orb-btn" id="sp-call-mini-orb-btn" aria-label="Abrir chat StreamPix IA ou arrastar orbe" title="Clique para abrir o chat · Arraste para mover">
            <canvas class="sp-call-mini-orb-canvas" id="sp-call-mini-orb-canvas" width="168" height="168"></canvas>
            <span class="sp-call-mini-chat-hint" aria-hidden="true"><i class="fa-solid fa-comment-dots"></i></span>
          </button>
        </div>
      `;
      document.body.append(mini);
    }

    this.bindDom();
  }

  bindDom() {
    const sec = document.querySelector("#sp-call-ai-overlay");
    const mini = document.querySelector("#sp-call-mini-dock");
    if (!sec || !mini || sec.dataset.bound === "1") return;
    sec.dataset.bound = "1";

    this.overlay = sec;
    const moreBtn = sec.querySelector("#sp-call-more-btn");
    const moreMenu = sec.querySelector("#sp-call-more-menu");
    if (moreBtn && moreMenu) {
      const setMoreOpen = (open) => {
        moreMenu.hidden = !open;
        moreBtn.setAttribute("aria-expanded", String(open));
      };
      moreBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        setMoreOpen(moreMenu.hidden);
      });
      sec.addEventListener("click", (ev) => {
        if (!moreMenu.hidden && !ev.target.closest(".sp-call-more-wrap")) {
          setMoreOpen(false);
        }
      });
      moreMenu.querySelectorAll("button").forEach((b) => {
        b.addEventListener("click", () => setTimeout(() => setMoreOpen(false), 60));
      });
    }
    this.canvas = sec.querySelector("#sp-call-orb-canvas");
    this.ctx = this.canvas?.getContext("2d") || null;
    this.haloEl = sec.querySelector("#sp-call-orb-halo");
    this.ambientEl = sec.querySelector("#sp-call-ambient");
    this.captionWindow = sec.querySelector("#sp-call-caption-window");
    this.captionTrack = sec.querySelector("#sp-call-caption-track");
    this.moodPill = sec.querySelector("#sp-call-mood-pill");
    this.stateLabel = sec.querySelector("#sp-call-state-label");
    this.userTranscriptEl = sec.querySelector("#sp-call-user-transcript");
    this.timerEl = sec.querySelector("#sp-call-timer");
    this.visionChip = sec.querySelector("#sp-call-vision-chip");
    this.muteBtn = sec.querySelector("#sp-call-mute-btn");
    this.fastModeBtn = sec.querySelector("#sp-call-fast-mode-btn");
    this.fastMode = (() => { try { const v = localStorage.getItem("streampix-call-fast-mode-v1"); return v === null ? true : v === "1"; } catch { return true; } })();
    const syncFastBtn = () => {
      if (!this.fastModeBtn) return;
      this.fastModeBtn.classList.toggle("is-active", this.fastMode);
      this.fastModeBtn.setAttribute("aria-pressed", String(this.fastMode));
      this.fastModeBtn.innerHTML = `<i class="fa-solid fa-bolt" aria-hidden="true"></i><span>${this.fastMode ? "Rápido · ON" : "Rápido"}</span>`;
    };
    syncFastBtn();
    this.fastModeBtn?.addEventListener("click", () => {
      this.fastMode = !this.fastMode;
      try { localStorage.setItem("streampix-call-fast-mode-v1", this.fastMode ? "1" : "0"); } catch {}
      syncFastBtn();
      try { callSfx.play("task"); } catch {}
    });

    // Live Co-Host & Chat ao vivo UI
    this.liveBtn = sec.querySelector("#sp-call-live-btn");
    this.liveBtnLabel = sec.querySelector("#sp-call-live-btn-label");
    this.liveDrawer = sec.querySelector("#sp-call-live-drawer");
    this.liveCloseBtn = sec.querySelector("#sp-call-live-close");
    this.liveStatusText = sec.querySelector("#sp-call-live-status-text");
    this.liveForm = sec.querySelector("#sp-call-live-form");
    this.liveChannelInput = sec.querySelector("#sp-call-live-channel-input");
    this.liveAutoCb = sec.querySelector("#sp-call-live-auto-cb");
    this.liveFeedEl = sec.querySelector("#sp-call-live-feed");
    this.liveState = { isLive: false, channel: "", videoId: null, liveChatId: null, title: "", viewers: 0, continuation: null };
    this.liveChatMessages = [];
    this.liveSeenIds = new Set();
    this.liveLastAutoReplyAt = 0;
    this.liveStatusTimer = null;
    this.liveChatTimer = null;
    this.liveAutoInteract = (() => { try { const v = localStorage.getItem("streampix-call-live-auto-v1"); return v === null ? true : v === "1"; } catch { return true; } })();
    if (this.liveAutoCb) {
      this.liveAutoCb.checked = this.liveAutoInteract;
      this.liveAutoCb.addEventListener("change", () => {
        this.liveAutoInteract = Boolean(this.liveAutoCb.checked);
        try { localStorage.setItem("streampix-call-live-auto-v1", this.liveAutoInteract ? "1" : "0"); } catch {}
      });
    }
    this.liveBtn?.addEventListener("click", () => {
      if (!this.liveDrawer) return;
      const willOpen = this.liveDrawer.hidden;
      this.liveDrawer.hidden = !willOpen;
      this.liveBtn.setAttribute("aria-expanded", String(willOpen));
      if (willOpen && !this.liveState.channel) {
        void this.startLiveMonitor();
      }
    });
    this.liveCloseBtn?.addEventListener("click", () => {
      if (this.liveDrawer) this.liveDrawer.hidden = true;
      this.liveBtn?.setAttribute("aria-expanded", "false");
    });
    this.liveForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      const val = String(this.liveChannelInput?.value || "").trim();
      if (!val) return;
      try { localStorage.setItem("streampix-call-live-channel-v1", val); } catch {}
      void this.startLiveMonitor(val);
    });
    this.micPickerBtn = sec.querySelector("#sp-call-mic-picker-btn");
    this.micPopover = sec.querySelector("#sp-call-mic-popover");
    this.micListEl = sec.querySelector("#sp-call-mic-list");
    this.selectedMicDeviceId = (() => { try { return localStorage.getItem("streampix-call-mic-id-v1") || ""; } catch { return ""; } })();
    this.selectedMicLabel = "Microfone padrão";

    this.micPickerBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      const willOpen = Boolean(this.micPopover?.hidden);
      if (this.micPopover) this.micPopover.hidden = !willOpen;
      this.micPickerBtn.setAttribute("aria-expanded", String(willOpen));
      if (willOpen) void this.refreshMicrophoneList();
    });
    document.addEventListener("click", (e) => {
      if (this.micPopover && !this.micPopover.hidden && !e.target.closest(".sp-call-mic-group")) {
        this.micPopover.hidden = true;
        this.micPickerBtn?.setAttribute("aria-expanded", "false");
      }
    });
    if (navigator.mediaDevices?.addEventListener && !this._deviceChangeWired) {
      this._deviceChangeWired = true;
      navigator.mediaDevices.addEventListener("devicechange", () => {
        if (this.active) void this.refreshMicrophoneList();
      });
    }
    this.screenBtn = sec.querySelector("#sp-call-screen-btn");
    this.compactBtn = sec.querySelector("#sp-call-compact-btn");
    this.compactTopBtn = sec.querySelector("#sp-call-compact-top-btn");
    this.actionPill = sec.querySelector("#sp-call-action-pill");
    this.keyboardBtn = sec.querySelector("#sp-call-keyboard-btn");
    this.textFallbackForm = sec.querySelector("#sp-call-text-fallback");
    this.textFallbackInput = sec.querySelector("#sp-call-text-input");
    this.voiceSelect = sec.querySelector("#sp-call-voice-select");
    this.screenPreviewWrap = sec.querySelector("#sp-call-screen-preview");
    this.screenPreviewVideo = sec.querySelector("#sp-call-screen-preview-video");
    this.screenPreviewCount = sec.querySelector("#sp-call-screen-preview-count");
    this.orbShell = sec.querySelector("#sp-call-orb-shell");
    this.cardMorphEl = sec.querySelector("#sp-call-card-morph");
    this.cardMorphTitleEl = sec.querySelector("#sp-call-card-morph-title span");
    this.cardMorphScrollEl = sec.querySelector("#sp-call-card-morph-scroll");
    this.cardMorphBodyEl = sec.querySelector("#sp-call-card-morph-body");
    this.emotionWaveEl = sec.querySelector("#sp-call-emotion-wave");
    this.brandTitleEl = sec.querySelector("#sp-call-brand-title");
    this.charsBtn = sec.querySelector("#sp-call-chars-btn");
    this.charsDrawer = sec.querySelector("#sp-call-chars-drawer");
    this.charsListEl = sec.querySelector("#sp-call-chars-list");
    this.actionBuilderEl = sec.querySelector("#sp-call-action-builder");
    this.mainGridEl = sec.querySelector("#sp-call-main-grid");

    this.charsBtn?.addEventListener("click", () => this.toggleCharsDrawer());
    sec.querySelector("#sp-call-chars-close")?.addEventListener("click", () => this.toggleCharsDrawer(false));
    sec.querySelector("#sp-call-ab-close")?.addEventListener("click", () => this.setAiActionBuilderVisible(false));
    this.wireAiActionBuilder(sec);

    sec.querySelector("#sp-call-card-close")?.addEventListener("click", (e) => {
      e.stopPropagation();
      this.closeMorphedCardPreview();
    });
    sec.querySelector("#sp-call-card-open-chat")?.addEventListener("click", (e) => {
      e.stopPropagation();
      this.setCompact(true);
      try { window.StreamPixCallAIHost?.openChat?.(); } catch {}
    });
    const pauseManualScroll = () => { this.cardAutoScrollPaused = true; };
    this.cardMorphScrollEl?.addEventListener("wheel", pauseManualScroll, { passive: true });
    this.cardMorphScrollEl?.addEventListener("touchstart", pauseManualScroll, { passive: true });
    this.cardMorphScrollEl?.addEventListener("pointerdown", pauseManualScroll, { passive: true });

    this.miniDock = mini;
    this.miniOrbBtn = mini.querySelector("#sp-call-mini-orb-btn");
    this.miniCanvas = mini.querySelector("#sp-call-mini-orb-canvas");
    this.miniCtx = this.miniCanvas?.getContext("2d") || null;
    this.miniCaptionEl = mini.querySelector("#sp-call-mini-caption");
    this.miniMuteBtn = mini.querySelector("#sp-call-mini-mute");
    this.miniScreenBtn = mini.querySelector("#sp-call-mini-screen");

    sec.querySelector("#sp-call-close-btn")?.addEventListener("click", () => this.stop());
    sec.querySelector("#sp-call-end-btn")?.addEventListener("click", () => this.stop());
    this.muteBtn?.addEventListener("click", () => this.toggleMute());
    this.screenBtn?.addEventListener("click", () => void this.toggleScreenShare());
    this.compactBtn?.addEventListener("click", () => this.setCompact(true));
    this.compactTopBtn?.addEventListener("click", () => this.setCompact(true));

    mini.querySelector("#sp-call-mini-expand")?.addEventListener("click", () => this.setCompact(false));
    mini.querySelector("#sp-call-mini-end")?.addEventListener("click", () => this.stop());
    this.miniMuteBtn?.addEventListener("click", () => this.toggleMute());
    this.miniScreenBtn?.addEventListener("click", () => void this.toggleScreenShare());

    this.setupMiniDragAndClick();

    this.voiceSelect?.addEventListener("change", () => {
      this.voiceId = this.voiceSelect.value || "clara";
      try { localStorage.setItem(VOICE_STORAGE_KEY, this.voiceId); } catch {}
    });
    this.keyboardBtn?.addEventListener("click", () => {
      const opening = this.textFallbackForm.hidden;
      this.textFallbackForm.hidden = !opening;
      this.keyboardBtn.classList.toggle("is-active", opening);
      this.keyboardBtn.setAttribute("aria-pressed", String(opening));
      if (opening) this.textFallbackInput?.focus();
    });
    this.textFallbackForm?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const val = String(this.textFallbackInput?.value || "").trim();
      if (!val || !this.active) return;
      this.textFallbackInput.value = "";
      this.stopAiPlayback();
      const frames = await this.collectScreenFramesForTurn({ ensurePost: true });
      this.resetTurnBuffers();
      void this.processUserTurn(val, null, frames);
    });
    this.actionPill?.addEventListener("click", () => this.handleActionPill());
    sec.querySelector("#sp-call-orb-shell")?.addEventListener("click", () => this.handleOrbTap());
    sec.querySelector("#sp-call-orb-shell")?.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        this.handleOrbTap();
      }
    });
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && this.active && !this.compact) {
        ev.preventDefault();
        this.setCompact(true);
      }
    });
  }

  // ========================================================================
  // MODO COMPACTO NO CANTO + ARRASTAR E SOLTAR + CLIQUE ABRE O CHAT
  // ========================================================================
  setupMiniDragAndClick() {
    const handle = this.miniOrbBtn;
    if (!handle || !this.miniDock) return;

    handle.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0 && ev.pointerType === "mouse") return;
      const rect = this.miniDock.getBoundingClientRect();
      this.dragState = {
        pointerId: ev.pointerId,
        startX: ev.clientX,
        startY: ev.clientY,
        originLeft: rect.left,
        originTop: rect.top,
        moved: false
      };
      try { handle.setPointerCapture(ev.pointerId); } catch {}
    });

    handle.addEventListener("pointermove", (ev) => {
      if (!this.dragState || ev.pointerId !== this.dragState.pointerId) return;
      const dx = ev.clientX - this.dragState.startX;
      const dy = ev.clientY - this.dragState.startY;
      if (!this.dragState.moved && Math.hypot(dx, dy) >= 6) {
        this.dragState.moved = true;
        this.miniDock.classList.add("is-dragging");
      }
      if (this.dragState.moved) {
        this.positionMiniDock(this.dragState.originLeft + dx, this.dragState.originTop + dy, false);
      }
    });

    const finishPointer = (ev, cancelled = false) => {
      if (!this.dragState || ev.pointerId !== this.dragState.pointerId) return;
      const wasMoved = this.dragState.moved;
      this.dragState = null;
      this.miniDock.classList.remove("is-dragging");
      try { handle.releasePointerCapture(ev.pointerId); } catch {}
      if (wasMoved) {
        const rect = this.miniDock.getBoundingClientRect();
        this.positionMiniDock(rect.left, rect.top, true);
      } else if (!cancelled) {
        // Clique limpo no círculo branco abre a tela do chat StreamPix IA!
        try {
          window.StreamPixCallAIHost?.openChat?.();
        } catch {}
      }
    };

    handle.addEventListener("pointerup", (ev) => finishPointer(ev, false));
    handle.addEventListener("pointercancel", (ev) => finishPointer(ev, true));
  }

  positionMiniDock(x, y, persist = false) {
    if (!this.miniDock) return;
    const w = this.miniDock.offsetWidth || 236;
    const h = this.miniDock.offsetHeight || 86;
    const margin = 12;
    const clampedX = Math.max(margin, Math.min(window.innerWidth - w - margin, x));
    const clampedY = Math.max(margin, Math.min(window.innerHeight - h - margin, y));
    this.miniDock.style.left = `${Math.round(clampedX)}px`;
    this.miniDock.style.top = `${Math.round(clampedY)}px`;
    this.miniDock.style.right = "auto";
    this.miniDock.style.bottom = "auto";
    this.miniDock.classList.toggle("is-left", clampedX < window.innerWidth * 0.42);
    this.miniDock.classList.toggle("is-top", clampedY < window.innerHeight * 0.36);
    if (persist) this.saveMiniPos(clampedX, clampedY);
  }

  clampMiniDockPosition() {
    if (!this.miniDock || this.miniDock.hidden) return;
    if (this.miniPos) {
      this.positionMiniDock(this.miniPos.x, this.miniPos.y, false);
    } else {
      const w = this.miniDock.offsetWidth || 236;
      const h = this.miniDock.offsetHeight || 86;
      this.positionMiniDock(window.innerWidth - w - 20, window.innerHeight - h - 22, false);
    }
  }

  setCompact(compact) {
    if (!this.active) return;
    const prevCompact = this.compact;
    this.compact = Boolean(compact);
    if (this.compact !== prevCompact) {
      callSfx.play(this.compact ? "minimize" : "maximize");
    }
    if (this.compact) {
      this.closeMorphedCardPreview(true);
      if (this.overlay) this.overlay.hidden = true;
      document.body.classList.remove("sp-call-ai-open");
      document.body.classList.add("sp-call-ai-compact");
      // Fecha o chat full-screen se estiver cobrindo o app, liberando o uso imediato do StreamPix!
      try { window.StreamPixCallAIHost?.closeChat?.(); } catch {}
      if (this.miniDock) {
        this.miniDock.hidden = false;
        requestAnimationFrame(() => this.clampMiniDockPosition());
      }
    } else {
      if (this.miniDock) this.miniDock.hidden = true;
      document.body.classList.remove("sp-call-ai-compact");
      if (this.overlay) this.overlay.hidden = false;
      document.body.classList.add("sp-call-ai-open");
    }
    window.dispatchEvent(new CustomEvent("streampix:call-ai-state", { detail: { active: this.active, state: this.state, compact: this.compact, screenSharing: this.screenSharing } }));
  }

  // ========================================================================
  // COMPARTILHAMENTO DE TELA & VISÃO EM FRAMES (5 PRÉ + 1 FPS + 2 PÓS)
  // ========================================================================
  async toggleScreenShare() {
    if (this.screenSharing) {
      this.stopScreenShare();
      return false;
    }
    return this.startScreenShare();
  }

  // Roteamento de Áudio no Canal de Ligação (Voice Call / In-Communication) para Smartphones
  async activateMobileVoiceCallAudio() {
    try {
      if (navigator.audioSession && "type" in navigator.audioSession) {
        this._prevAudioSessionType = navigator.audioSession.type || "auto";
        navigator.audioSession.type = "play-and-record";
      }
    } catch {}
    const isMobile = /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent || "") || window.innerWidth <= 820;
    if (!isMobile || typeof RTCPeerConnection === "undefined" || this._voiceCallPc1) return;
    try {
      const pc1 = new RTCPeerConnection();
      const pc2 = new RTCPeerConnection();
      this._voiceCallPc1 = pc1;
      this._voiceCallPc2 = pc2;
      pc1.onicecandidate = (e) => { if (e.candidate) pc2.addIceCandidate(e.candidate).catch(() => {}); };
      pc2.onicecandidate = (e) => { if (e.candidate) pc1.addIceCandidate(e.candidate).catch(() => {}); };
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = this.playbackCtx || new AudioCtx({ latencyHint: "interactive" });
        this.playbackCtx = ctx;
        const dest = ctx.createMediaStreamDestination();
        this._voiceCallDest = dest;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        g.gain.value = 0.00001;
        osc.connect(g);
        g.connect(dest);
        osc.start();
        this._voiceCallKeepAlive = { osc, g };
        dest.stream.getAudioTracks().forEach((tr) => pc1.addTrack(tr, dest.stream));
      }
      pc2.ontrack = (ev) => {
        if (!this._voiceCallAudioEl) {
          const el = document.createElement("audio");
          el.autoplay = true;
          el.playsInline = true;
          el.muted = false;
          el.volume = 1;
          el.style.display = "none";
          document.body.appendChild(el);
          this._voiceCallAudioEl = el;
        }
        this._voiceCallAudioEl.srcObject = ev.streams[0];
        this._voiceCallAudioEl.play().catch(() => {});
      };
      const offer = await pc1.createOffer({ offerToReceiveAudio: true });
      await pc1.setLocalDescription(offer);
      await pc2.setRemoteDescription(offer);
      const answer = await pc2.createAnswer();
      await pc2.setLocalDescription(answer);
      await pc1.setRemoteDescription(answer);
    } catch {}
  }

  releaseMobileVoiceCallAudio() {
    try {
      if (navigator.audioSession && "type" in navigator.audioSession) {
        navigator.audioSession.type = this._prevAudioSessionType || "auto";
      }
    } catch {}
    try { this._voiceCallKeepAlive?.osc?.stop?.(); } catch {}
    this._voiceCallKeepAlive = null;
    try { this._voiceCallPc1?.close?.(); } catch {}
    try { this._voiceCallPc2?.close?.(); } catch {}
    this._voiceCallPc1 = null;
    this._voiceCallPc2 = null;
    this._voiceCallDest = null;
    if (this._voiceCallAudioEl) {
      try { this._voiceCallAudioEl.pause(); this._voiceCallAudioEl.srcObject = null; this._voiceCallAudioEl.remove(); } catch {}
      this._voiceCallAudioEl = null;
    }
  }

  renderMobileAppViewportToCanvas(canvas, ctx) {
    const w = 540;
    const h = 960;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.fillStyle = "#0a0f1c";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#111a2e";
    ctx.fillRect(0, 0, w, 68);
    ctx.fillStyle = "#22d3ee";
    ctx.font = "bold 20px Inter, sans-serif";
    const secTitle = document.querySelector("#section-title")?.textContent?.trim() || "StreamPix Mobile";
    ctx.fillText(`StreamPix · ${secTitle}`, 20, 42);
    const bal = document.querySelector("#balance-amount, #home-balance-value, #compact-balance-value")?.textContent?.trim() || "";
    if (bal) {
      ctx.fillStyle = "#34d399";
      ctx.font = "bold 17px Inter, sans-serif";
      ctx.fillText(`Saldo visível: ${bal}`, 20, 98);
    }
    const main = document.querySelector(".main-panel") || document.body;
    const nodes = [...main.querySelectorAll("h1,h2,h3,strong,p,button,.kpi-value,.kpi-label")]
      .filter((el) => {
        if (el.closest("#sp-call-ai-overlay, #sp-call-mini-dock, [hidden], .beta-hidden")) return false;
        const r = el.getBoundingClientRect();
        return r.width > 4 && r.height > 4 && r.top >= 0 && r.top <= window.innerHeight;
      })
      .slice(0, 22);
    let y = 138;
    for (const el of nodes) {
      const txt = String(el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 56);
      if (!txt) continue;
      const isHeading = /^H[1-3]$/.test(el.tagName) || el.tagName === "STRONG";
      ctx.fillStyle = el.tagName === "BUTTON" ? "rgba(34,211,238,0.16)" : "rgba(255,255,255,0.04)";
      ctx.fillRect(16, y - 22, w - 32, 30);
      ctx.fillStyle = isHeading ? "#f8fafc" : "#cbd5e1";
      ctx.font = isHeading ? "bold 15px Inter, sans-serif" : "14px Inter, sans-serif";
      ctx.fillText(txt, 26, y);
      y += 36;
      if (y > h - 30) break;
    }
    return true;
  }

  async startScreenShare() {
    if (!this.active || this.screenSharing) return false;
    let stream = null;
    this.mobileAppCaptureMode = false;

    if (navigator.mediaDevices?.getDisplayMedia) {
      try {
        stream = await navigator.mediaDevices.getDisplayMedia({
          video: {
            frameRate: { ideal: 2, max: 5 },
            width: { ideal: 1280, max: 1920 }
          },
          audio: false
        });
      } catch {
        stream = null;
      }
    }

    const isMobile = /android|iphone|ipad|ipod|mobile/i.test(navigator.userAgent || "") || window.innerWidth <= 820;
    if (!stream && isMobile) {
      this.mobileAppCaptureMode = true;
      if (!this.screenCanvas) {
        this.screenCanvas = document.createElement("canvas");
        this.screenCtx = this.screenCanvas.getContext("2d", { alpha: false });
      }
      this.renderMobileAppViewportToCanvas(this.screenCanvas, this.screenCtx);
      if (typeof this.screenCanvas.captureStream === "function") {
        try { stream = this.screenCanvas.captureStream(1); } catch {}
      }
    }

    if (!stream && !this.mobileAppCaptureMode) {
      this.setPlaceholderCaption("Permita o compartilhamento de tela ou use em um navegador compatível.");
      return false;
    }

    try {
      if (!this.active) {
        stream?.getTracks?.().forEach((t) => { try { t.stop(); } catch {} });
        return false;
      }
      this.screenStream = stream;
      this.screenSharing = true;
      this.screenPreRing = [];
      this.turnPreFrames = [];
      this.turnDuringFrames = [];
      this.turnPostFrames = [];
      this.postCaptureMarks = [false, false];

      const videoTrack = stream?.getVideoTracks?.()[0];
      if (videoTrack) {
        videoTrack.addEventListener("ended", () => this.stopScreenShare(), { once: true });
      }

      if (stream && !this.mobileAppCaptureMode) {
        const hiddenVid = document.createElement("video");
        hiddenVid.muted = true;
        hiddenVid.playsInline = true;
        hiddenVid.srcObject = stream;
        await hiddenVid.play().catch(() => {});
        this.screenVideoEl = hiddenVid;
      }

      if (this.screenPreviewVideo && stream) {
        this.screenPreviewVideo.srcObject = stream;
        this.screenPreviewVideo.play().catch(() => {});
      }
      if (!this.screenCanvas) {
        this.screenCanvas = document.createElement("canvas");
        this.screenCtx = this.screenCanvas.getContext("2d", { alpha: false });
      }

      if (this.screenBanner) this.screenBanner.hidden = false;
      if (this.screenPreviewWrap && !this.mobileAppCaptureMode) this.screenPreviewWrap.hidden = false;
      if (this.visionChip) this.visionChip.hidden = false;
      this.screenBtn?.classList.add("is-sharing");
      this.screenBtn?.setAttribute("aria-pressed", "true");
      this.miniScreenBtn?.classList.add("is-sharing");
      this.miniScreenBtn?.setAttribute("aria-pressed", "true");
      document.body.classList.add("sp-call-screen-sharing");

      callSfx.play("screenOn");
      if (this.mobileAppCaptureMode && !this.compact) {
        this.setCompact(true);
      }
      setTimeout(() => this.tickScreenFrameCapture(), 240);
      clearInterval(this.screenInterval);
      this.screenInterval = setInterval(() => this.tickScreenFrameCapture(), 1000);

      if (this.state === "listening") {
        this.setState("listening", this.mobileAppCaptureMode ? "Tela do app observada · pode falar…" : "Tela observada · pode falar normalmente…");
      }
      window.dispatchEvent(new CustomEvent("streampix:call-ai-state", { detail: { active: this.active, state: this.state, compact: this.compact, screenSharing: true } }));
      return true;
    } catch {
      return false;
    }
  }

  stopScreenShare(silent = false) {
    const wasSharing = this.screenSharing;
    clearInterval(this.screenInterval);
    this.screenInterval = null;
    this.screenSharing = false;
    this.mobileAppCaptureMode = false;
    if (wasSharing && !silent) callSfx.play("screenOff");
    if (this.screenStream) {
      this.screenStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
      this.screenStream = null;
    }
    if (this.screenVideoEl) {
      try { this.screenVideoEl.pause(); this.screenVideoEl.srcObject = null; } catch {}
      this.screenVideoEl = null;
    }
    if (this.screenPreviewVideo) {
      try { this.screenPreviewVideo.pause(); this.screenPreviewVideo.srcObject = null; } catch {}
    }
    this.screenPreRing = [];
    this.turnPreFrames = [];
    this.turnDuringFrames = [];
    this.turnPostFrames = [];
    this.postCaptureMarks = [false, false];

    if (this.screenBanner) this.screenBanner.hidden = true;
    if (this.screenPreviewWrap) this.screenPreviewWrap.hidden = true;
    if (this.visionChip) this.visionChip.hidden = true;
    this.screenBtn?.classList.remove("is-sharing");
    this.screenBtn?.setAttribute("aria-pressed", "false");
    this.miniScreenBtn?.classList.remove("is-sharing");
    this.miniScreenBtn?.setAttribute("aria-pressed", "false");
    document.body.classList.remove("sp-call-screen-sharing");
    window.dispatchEvent(new CustomEvent("streampix:call-ai-state", { detail: { active: this.active, state: this.state, compact: this.compact, screenSharing: false } }));
  }

  captureSingleScreenFrame(phase = "pre") {
    if (!this.screenSharing || !this.screenCanvas || !this.screenCtx) return null;
    if (this.mobileAppCaptureMode) {
      this.renderMobileAppViewportToCanvas(this.screenCanvas, this.screenCtx);
      try {
        return { phase, capturedAt: Date.now(), dataUrl: this.screenCanvas.toDataURL("image/jpeg", 0.64) };
      } catch { return null; }
    }
    if (!this.screenVideoEl) return null;
    const vw = this.screenVideoEl.videoWidth || 0;
    const vh = this.screenVideoEl.videoHeight || 0;
    if (vw < 32 || vh < 32) return null;

    const maxW = 960;
    const scale = vw > maxW ? (maxW / vw) : 1;
    const tw = Math.max(64, Math.round(vw * scale));
    const th = Math.max(64, Math.round(vh * scale));
    if (this.screenCanvas.width !== tw || this.screenCanvas.height !== th) {
      this.screenCanvas.width = tw;
      this.screenCanvas.height = th;
    }
    try {
      this.screenCtx.drawImage(this.screenVideoEl, 0, 0, tw, th);
      const dataUrl = this.screenCanvas.toDataURL("image/jpeg", 0.60);
      if (!dataUrl || dataUrl.length < 200) return null;
      return { dataUrl, phase, ts: Date.now(), width: tw, height: th };
    } catch {
      return null;
    }
  }

  tickScreenFrameCapture() {
    if (!this.active || !this.screenSharing) return;
    const now = performance.now();

    if (this.state === "listening" && this.hasSpokenInTurn) {
      // Se ainda está falando (menos de 800ms desde última voz), coleta 1 frame por segundo DURANTE a fala
      const silentMs = this.lastSpeechAt ? (now - this.lastSpeechAt) : 0;
      if (silentMs < 800) {
        if (this.turnDuringFrames.length < SCREEN_DURING_MAX && (now - this.lastDuringCaptureAt) >= 880) {
          const frame = this.captureSingleScreenFrame("during");
          if (frame) {
            this.turnDuringFrames.push(frame);
            this.lastDuringCaptureAt = now;
          }
        }
      }
      this.updateScreenPreviewCounter();
      return;
    }

    // Antes de falar (ou durante outros estados): mantém buffer circular dos ÚLTIMOS 5 FRAMES
    const frame = this.captureSingleScreenFrame("pre");
    if (frame) {
      this.screenPreRing.push(frame);
      if (this.screenPreRing.length > SCREEN_PRE_MAX) {
        this.screenPreRing.splice(0, this.screenPreRing.length - SCREEN_PRE_MAX);
      }
      this.updateScreenPreviewCounter();
    }
  }

  onSpeechStartedForVision() {
    if (!this.screenSharing) return;
    // Congela os últimos 5 frames ANTES do usuário começar a falar
    this.turnPreFrames = this.screenPreRing.slice(-SCREEN_PRE_MAX).map((f) => ({ ...f, phase: "pre" }));
    this.turnDuringFrames = [];
    this.turnPostFrames = [];
    this.postCaptureMarks = [false, false];
    // Captura imediatamente o 1º frame do momento inicial da fala (1fps durante a fala)
    const firstDuring = this.captureSingleScreenFrame("during");
    if (firstDuring) {
      this.turnDuringFrames.push(firstDuring);
      this.lastDuringCaptureAt = performance.now();
    }
    this.updateScreenPreviewCounter();
  }

  maybeCapturePostSpeechFrames(silentMs) {
    if (!this.screenSharing || !this.hasSpokenInTurn) return;
    // Durante a janela de silêncio de 3s, captura 2 frames PÓS-FALA (a ~0.9s e ~1.9s após terminar de falar)
    if (!this.postCaptureMarks[0] && silentMs >= 850) {
      this.postCaptureMarks[0] = true;
      const f1 = this.captureSingleScreenFrame("post");
      if (f1) this.turnPostFrames.push(f1);
      this.updateScreenPreviewCounter();
    }
    if (!this.postCaptureMarks[1] && silentMs >= 1850) {
      this.postCaptureMarks[1] = true;
      const f2 = this.captureSingleScreenFrame("post");
      if (f2) this.turnPostFrames.push(f2);
      this.updateScreenPreviewCounter();
    }
  }

  async collectScreenFramesForTurn({ ensurePost = true } = {}) {
    if (!this.screenSharing) return [];
    const pre = this.turnPreFrames.length
      ? this.turnPreFrames.slice(-SCREEN_PRE_MAX)
      : this.screenPreRing.slice(-SCREEN_PRE_MAX).map((f) => ({ ...f, phase: "pre" }));
    const during = this.turnDuringFrames.slice(0, SCREEN_DURING_MAX);
    const post = this.turnPostFrames.slice(0, SCREEN_POST_COUNT);

    if (ensurePost) {
      while (post.length < SCREEN_POST_COUNT && this.screenSharing) {
        if (post.length > 0) await new Promise((r) => setTimeout(r, 260));
        const pf = this.captureSingleScreenFrame("post");
        if (!pf) break;
        post.push(pf);
      }
    }

    const ordered = [
      ...pre.map((f, i) => ({ ...f, phase: "pre", label: `Pré-fala ${i + 1}/${pre.length}` })),
      ...during.map((f, i) => ({ ...f, phase: "during", label: `Durante a fala (+${i}s)` })),
      ...post.map((f, i) => ({ ...f, phase: "post", label: `Pós-fala ${i + 1}/${post.length}` }))
    ];

    // Limpa os arrays de turno e reinicia o anel com os frames mais recentes para o próximo turno
    this.turnPreFrames = [];
    this.turnDuringFrames = [];
    this.turnPostFrames = [];
    this.postCaptureMarks = [false, false];
    for (const pf of post) {
      this.screenPreRing.push({ ...pf, phase: "pre" });
      if (this.screenPreRing.length > SCREEN_PRE_MAX) this.screenPreRing.shift();
    }
    this.updateScreenPreviewCounter();
    return ordered;
  }

  updateScreenPreviewCounter() {
    if (!this.screenPreviewCount) return;
    if (this.hasSpokenInTurn) {
      this.screenPreviewCount.textContent = `${this.turnPreFrames.length} pré · ${this.turnDuringFrames.length} dur · ${this.turnPostFrames.length} pós`;
    } else {
      this.screenPreviewCount.textContent = `${this.screenPreRing.length}/${SCREEN_PRE_MAX} pré · 1fps`;
    }
  }

  // ========================================================================
  // ESTADOS, LEGENDAS & CICLO DE CHAMADA
  // ========================================================================
  setState(nextState, labelOverride = "") {
    this.state = nextState;
    if (this.overlay) this.overlay.dataset.callState = nextState;
    if (this.miniDock) this.miniDock.dataset.callState = nextState;
    const defaultLabels = {
      idle: "Pronto para ouvir",
      listening: this.screenSharing ? "Tela observada · ouvindo você…" : "Ouvindo você…",
      thinking: "Pensando e preparando voz…",
      speaking: "StreamPix IA falando…",
      muted: "Microfone silenciado"
    };
    if (this.stateLabel) this.stateLabel.textContent = labelOverride || defaultLabels[nextState] || "";
    this.syncActionPill();
    window.dispatchEvent(new CustomEvent("streampix:call-ai-state", { detail: { active: this.active, state: nextState, compact: this.compact, screenSharing: this.screenSharing } }));
  }

  syncActionPill() {
    if (!this.actionPill) return;
    if (this.state === "speaking") {
      this.actionPill.hidden = false;
      this.actionPill.innerHTML = `<i class="fa-solid fa-hand" aria-hidden="true"></i><span>Interromper</span>`;
    } else if (this.state === "listening" && this.hasSpokenInTurn) {
      this.actionPill.hidden = false;
      this.actionPill.innerHTML = `<i class="fa-solid fa-paper-plane" aria-hidden="true"></i><span>Enviar agora</span>`;
    } else {
      this.actionPill.hidden = true;
    }
  }

  handleOrbTap(ev) {
    if (!this.active) return;
    if (this.cardMorphOpen && ev?.target?.closest?.(".sp-call-card-morph")) return;
    if (this.state === "speaking") {
      this.interruptAiSpeech(false);
    } else if (this.state === "listening" && this.hasSpokenInTurn) {
      void this.commitCurrentTurn();
    }
  }

  handleActionPill() {
    if (this.state === "speaking") {
      this.interruptAiSpeech(false);
    } else if (this.state === "listening" && this.hasSpokenInTurn) {
      void this.commitCurrentTurn();
    }
  }

  interruptAiSpeech(triggeredByVoice = false, { canceledByCommand = false } = {}) {
    this.stopStopCommandListener();
    // Captura exatamente o que a IA conseguiu falar vs o que faltava dizer (exibição com traço verde + ícone de interrupção no chat)
    const words = Array.isArray(this.captionWords) ? this.captionWords : [];
    const shownCount = Math.max(1, Math.min(words.length, this.captionShownCount || Math.ceil(words.length * 0.35)));
    const spokenText = words.length ? words.slice(0, shownCount).join(" ").trim() : "";
    const remainderText = words.length && shownCount < words.length ? words.slice(shownCount).join(" ").trim() : "";

    if (spokenText && remainderText) {
      this.interruptedContext = {
        previousUserPrompt: this.lastUserPrompt || "",
        spoken: spokenText,
        unspoken: remainderText
      };
      try {
        window.StreamPixCallAIHost?.markLastCallReplyInterrupted?.({ spokenText, remainderText });
      } catch {}
    }

    if (this.activeTurnAbort) {
      try { this.activeTurnAbort.abort("interrupted"); } catch {}
      this.activeTurnAbort = null;
    }
    this.turnGenerationId++;
    this.stopAiPlayback();
    this.stopCaptionAnimation();
    this.hideMiniCaption();
    this.resetTurnBuffers();
    this.bargeInCandidateAt = 0;
    this.echoGuardUntil = performance.now() + (triggeredByVoice ? 90 : 220);
    callSfx.play("listening");
    if (!this.muted) {
      this.setState("listening", canceledByCommand ? "🤫 Fala cancelada · ouvindo você…" : "Ouvindo você…");
      if (canceledByCommand) this.setPlaceholderCaption("Fala cancelada. Pode falar quando quiser…");
      this.startListeningTurn();
      if (triggeredByVoice && !canceledByCommand) {
        this.hasSpokenInTurn = true;
        this.speechDetectedAt = performance.now();
        this.lastSpeechAt = performance.now();
        this.promotePreRollIntoTurn();
        this.onSpeechStartedForVision();
        this.syncActionPill();
      }
    } else {
      this.setState("muted");
    }
  }

  cancelPendingSendAndResumeSpeech() {
    // Usuário voltou a falar enquanto o turno estava sendo enviado: cancela envio e junta tudo no mesmo prompt!
    if (this.activeTurnAbort) {
      try { this.activeTurnAbort.abort("user_continued"); } catch {}
      this.activeTurnAbort = null;
    }
    this.turnGenerationId++;
    this.stopAiPlayback();
    this.stopCaptionAnimation();
    this.bargeInCandidateAt = 0;
    this.echoGuardUntil = 0;
    callSfx.play("listening");
    if (!this.muted) {
      this.setState("listening", "Continuando sua fala…");
      this.startListeningTurn();
      this.hasSpokenInTurn = true;
      this.speechDetectedAt = performance.now();
      this.lastSpeechAt = performance.now();
      this.promotePreRollIntoTurn();
      this.syncActionPill();
    }
  }

  // Não exibe emoções da IA acima da resposta falada
  setMood() {
    if (!this.moodPill) return;
    this.moodPill.hidden = true;
    this.moodPill.classList.remove("is-visible");
    this.moodPill.textContent = "";
  }

  // Morph suave do círculo da IA -> Container de prévia de card/painel gerado com auto-scroll acelerado/desacelerado + scroll manual
  showMorphedCardPreview(htmlContent, title = "Painel gerado pela StreamPix IA") {
    if (!this.orbShell || !this.cardMorphEl || !this.cardMorphBodyEl || this.compact) return;
    this.stopCardAutoScroll();
    this.cardMorphBodyEl.innerHTML = htmlContent;
    if (this.cardMorphTitleEl) this.cardMorphTitleEl.textContent = title;
    this.cardMorphEl.hidden = false;
    this.cardMorphOpen = true;
    this.cardAutoScrollPaused = false;
    requestAnimationFrame(() => {
      this.orbShell?.classList.add("is-morphed-card");
      if (this.cardMorphScrollEl) this.cardMorphScrollEl.scrollTop = 0;
      setTimeout(() => this.startCardAutoScroll(), 680);
    });
    callSfx.play("task");
  }

  // Mostra uma aba do StreamPix como screenshot interativo clicável dentro da caixa morphed
  showAppTabScreenshot(tabId, { title = "", actionLabel = "", onExecute = null } = {}) {
    const TAB_META = {
      "nav-home": { name: "Visão Geral", icon: "fa-house", desc: "KPIs de doações, link público e monitor de live em tempo real." },
      "nav-alerts": { name: "Alertas & Vozes", icon: "fa-bell", desc: "Estilos Card Leaf / Flutuante, efeito sonoro Twitch Bits e vozes IA." },
      "nav-wallet": { name: "Carteira PIX", icon: "fa-building-columns", desc: "Saldo disponível, depósito PIX, saques e taxas transparentes." },
      "nav-statement": { name: "Extrato", icon: "fa-receipt", desc: "Histórico completo de apoios recebidos e movimentações PIX." },
      "nav-widgets": { name: "Widgets OBS", icon: "fa-qrcode", desc: "QR Code LivePix Studio, Alertas transparentes e Anúncio Dinâmico." },
      "nav-donation-screen": { name: "Tela de Doações", icon: "fa-heart-circle-bolt", desc: "Texto (250 chars), Áudio (45s), promoção 50% OFF e fundo personalizado." },
      "nav-profile-settings": { name: "Meu Perfil", icon: "fa-circle-user", desc: "Avatar, biografia, canais conectados (YouTube/Twitch/Kick) e segurança." }
    };
    const meta = TAB_META[tabId] || { name: title || "Painel StreamPix", icon: "fa-window-maximize", desc: "Prévia interativa da tela selecionada." };
    const balText = document.querySelector("#sidebar-balance-value")?.textContent?.trim() || "R$ 0,00";
    const handleText = document.querySelector("#settings-profile-handle")?.textContent?.trim() || "@seucanal";

    const html = `
      <div class="sp-call-tab-shot" data-sp-call-tab-action="${tabId}" role="button" tabindex="0">
        <div class="sp-call-tab-shot-bar">
          <span class="sp-call-tab-shot-dots"><i></i><i></i><i></i></span>
          <span><i class="fa-solid ${meta.icon}" style="color:#22d3ee;margin-right:6px;"></i>StreamPix Studio · ${meta.name}</span>
          <span style="color:#34d399;font-size:10.5px;">${handleText}</span>
        </div>
        <div class="sp-call-tab-shot-body">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            <div style="padding:10px;border-radius:10px;background:rgba(20,211,224,0.08);border:1px solid rgba(34,211,238,0.2);">
              <small style="color:#94a3b8;font-size:10px;display:block;">SALDO ATUAL</small>
              <strong style="color:#fff;font-size:15px;">${balText}</strong>
            </div>
            <div style="padding:10px;border-radius:10px;background:rgba(16,185,129,0.08);border:1px solid rgba(52,211,153,0.2);">
              <small style="color:#94a3b8;font-size:10px;display:block;">SEÇÃO PRONTA</small>
              <strong style="color:#6ee7b7;font-size:13px;">${meta.name}</strong>
            </div>
          </div>
          <p style="margin:0;font-size:12px;color:#cbd5e1;line-height:1.45;">${meta.desc}</p>
        </div>
        <div class="sp-call-tab-shot-cta">
          <i class="fa-solid fa-arrow-up-right-from-square"></i>
          <span>${actionLabel || `Clique aqui para abrir ${meta.name}`}</span>
        </div>
      </div>
    `;
    this.showMorphedCardPreview(html, title || `Prévia · ${meta.name}`);
    const cardBtn = this.cardMorphBodyEl?.querySelector("[data-sp-call-tab-action]");
    cardBtn?.addEventListener("click", () => {
      callSfx.play("control");
      if (typeof onExecute === "function") {
        onExecute();
      } else {
        this.setCompact(true);
        document.getElementById(tabId)?.click();
      }
    });
  }

  // Renderiza preview interativo controlado em HTML, CSS e JS com a paleta oficial do StreamPix
  showInteractiveHtmlPreview({ title = "Preview Interativo · StreamPix IA", html = "", css = "", js = "", actionLabel = "", actionTabId = "" } = {}) {
    const srcDoc = `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"><style>
      *{box-sizing:border-box}
      body{margin:0;padding:14px;background:#070d18;color:#f1f5f9;font-family:Inter,system-ui,-apple-system,sans-serif;font-size:13px;line-height:1.45}
      .card{background:#0b1424;border:1px solid rgba(56,189,248,.24);border-radius:14px;padding:12px}
      button{background:linear-gradient(135deg,#14d3e0,#10b981);color:#031518;border:0;border-radius:9px;padding:7px 12px;font-weight:700;cursor:pointer}
      ${css}
    </style></head><body>${html}<script>${js}<\/script></body></html>`;

    const safeDoc = srcDoc.replace(/"/g, "&quot;");
    const ctaHtml = actionTabId
      ? `<button type="button" class="sp-call-tab-shot-cta" data-sp-html-cta="${actionTabId}" style="width:100%;border:0;border-radius:11px;margin-top:8px;cursor:pointer;"><i class="fa-solid fa-bolt"></i><span>${actionLabel || "Executar ação no StreamPix"}</span></button>`
      : "";
    this.showMorphedCardPreview(
      `<iframe class="sp-call-html-sandbox" sandbox="allow-scripts" srcdoc="${safeDoc}" title="${title.replace(/"/g, "&quot;")}"></iframe>${ctaHtml}`,
      title
    );
    if (actionTabId) {
      this.cardMorphBodyEl?.querySelector("[data-sp-html-cta]")?.addEventListener("click", () => {
        callSfx.play("control");
        this.setCompact(true);
        document.getElementById(actionTabId)?.click();
      });
    }
  }

  // Exibe imagem confiável (link direto ou busca por termo via API) dentro da caixa morphed
  async showTrustedImagePreview(queryOrUrl, { title = "", caption = "" } = {}) {
    const clean = String(queryOrUrl || "").trim();
    if (!clean) return;
    this.showMorphedCardPreview(
      `<div class="sp-call-trusted-img-wrap"><div style="padding:28px;text-align:center;color:#94a3b8;font-size:12.5px;"><i class="fa-solid fa-spinner fa-spin" style="margin-right:6px;"></i>Buscando imagem confiável para "${clean.replace(/</g, "&lt;")}"...</div></div>`,
      title || `Imagem · ${clean.slice(0, 36)}`
    );
    try {
      const base = resolveCallApiBase();
      const res = await fetch(`${base}/api/media/resolve-image?q=${encodeURIComponent(clean)}`);
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok || !data?.imageUrl) throw new Error("Imagem indisponível");
      const safeUrl = String(data.imageUrl).replace(/"/g, "&quot;");
      const safeTitle = String(title || data.title || clean).replace(/</g, "&lt;");
      const safeCap = String(caption || data.description || "").replace(/</g, "&lt;");
      const safeSource = String(data.source || "Fonte confiável").replace(/</g, "&lt;");
      this.showMorphedCardPreview(
        `<div class="sp-call-trusted-img-wrap">
          <img class="sp-call-trusted-img" src="${safeUrl}" alt="${safeTitle}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px;color:#94a3b8;">
            <span><i class="fa-solid fa-circle-check" style="color:#34d399;margin-right:5px;"></i>${safeSource}</span>
            <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color:#67e8f9;font-weight:700;text-decoration:none;">Abrir imagem ↗</a>
          </div>
          ${safeCap ? `<p style="margin:0;font-size:12px;color:#cbd5e1;line-height:1.45;">${safeCap}</p>` : ""}
        </div>`,
        safeTitle
      );
    } catch {
      this.showMorphedCardPreview(
        `<div style="padding:18px;text-align:center;color:#94a3b8;font-size:12px;">Não encontrei uma imagem confiável para "${clean.replace(/</g, "&lt;")}" agora.</div>`,
        title || "Imagem"
      );
    }
  }

  async refreshMicrophoneList() {
    if (!this.micListEl || !navigator.mediaDevices?.enumerateDevices) return;
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const inputs = devices.filter((d) => d.kind === "audioinput");
      const activeTrack = this.mediaStream?.getAudioTracks?.()[0];
      const activeId = activeTrack?.getSettings?.()?.deviceId || this.selectedMicDeviceId || "";
      if (activeTrack?.label) this.selectedMicLabel = activeTrack.label;

      if (!inputs.length) {
        this.micListEl.innerHTML = `<div style="padding:8px;font-size:11.5px;color:#94a3b8;">Nenhum microfone detectado.</div>`;
        return;
      }
      this.micListEl.innerHTML = inputs.map((dev, idx) => {
        const label = dev.label || `Microfone ${idx + 1}`;
        const isSelected = (activeId && dev.deviceId === activeId) || (!activeId && idx === 0);
        return `
          <button type="button" class="sp-call-mic-opt${isSelected ? " is-selected" : ""}" data-mic-id="${dev.deviceId}" data-mic-label="${label.replace(/"/g, "&quot;")}">
            <span class="sp-call-mic-opt-name">${label.replace(/</g, "&lt;")}</span>
            ${isSelected ? `<span style="color:#34d399;font-size:10.5px;font-weight:750;flex:none;"><i class="fa-solid fa-check"></i> Em uso</span>` : `<span style="color:#64748b;font-size:10.5px;flex:none;">Usar</span>`}
          </button>
        `;
      }).join("");

      this.micListEl.querySelectorAll(".sp-call-mic-opt").forEach((btn) => {
        btn.addEventListener("click", () => {
          const devId = btn.dataset.micId || "";
          const devLabel = btn.dataset.micLabel || "Microfone selecionado";
          void this.switchMicrophone(devId, devLabel);
        });
      });
    } catch {}
  }

  async switchMicrophone(deviceId, deviceLabel) {
    this.selectedMicDeviceId = deviceId;
    this.selectedMicLabel = deviceLabel;
    try { localStorage.setItem("streampix-call-mic-id-v1", deviceId); } catch {}
    if (this.micPopover) this.micPopover.hidden = true;
    this.micPickerBtn?.setAttribute("aria-expanded", "false");

    // Pausa imediatamente o modo de escuta e cancela qualquer turno em andamento antes de trocar o microfone
    const genId = ++this.turnGenerationId;
    if (this.activeTurnAbort) {
      try { this.activeTurnAbort.abort("mic_switched"); } catch {}
      this.activeTurnAbort = null;
    }
    this.stopSpeechCapture();
    this.stopAiPlayback();
    this.resetTurnBuffers();
    this.setState("thinking", `Trocando para ${deviceLabel}…`);

    if (this.pcmProcessor) { try { this.pcmProcessor.disconnect(); this.pcmProcessor.onaudioprocess = null; } catch {} this.pcmProcessor = null; }
    if (this.micSourceNode) { try { this.micSourceNode.disconnect(); } catch {} this.micSourceNode = null; }
    if (this.mediaStream) { this.mediaStream.getTracks().forEach((t) => { try { t.stop(); } catch {} }); this.mediaStream = null; }

    const ok = await this.initMicrophone(deviceId);
    void this.refreshMicrophoneList();
    if (!this.active || genId !== this.turnGenerationId) return;

    if (ok) {
      const confirmPhrase = `Combinado! Agora vou começar a ouvir você pela entrada ${deviceLabel}.`;
      try {
        const audioRes = await this.synthesizeExpressiveVoice(confirmPhrase);
        if (this.active && genId === this.turnGenerationId) {
          this.speakingStartedAt = performance.now() + 2500; // protege confirmação curta contra auto-barge-in
          this.setState("speaking", `Entrada: ${deviceLabel}`);
          await this.playAiAudioWithCaption(audioRes, confirmPhrase, genId);
          this.flushFullCaption();
        }
      } catch {}
      if (this.active && genId === this.turnGenerationId && !this.muted) {
        this.echoGuardUntil = performance.now() + ECHO_COOLDOWN_MS + 250;
        this.resetTurnBuffers();
        callSfx.play("listening");
        this.setState("listening", `Ouvindo (${deviceLabel})…`);
        this.startListeningTurn();
      }
    } else {
      this.setState("muted", "Não foi possível abrir o microfone selecionado.");
    }
  }

  closeMorphedCardPreview(immediate = false) {
    this.stopCardAutoScroll();
    this.cardMorphOpen = false;
    if (this.orbShell) this.orbShell.classList.remove("is-morphed-card");
    if (this.cardMorphEl) {
      if (immediate) {
        this.cardMorphEl.hidden = true;
      } else {
        setTimeout(() => {
          if (!this.cardMorphOpen && this.cardMorphEl) this.cardMorphEl.hidden = true;
        }, 480);
      }
    }
  }

  stopCardAutoScroll() {
    if (this.cardAutoScrollRaf) {
      cancelAnimationFrame(this.cardAutoScrollRaf);
      this.cardAutoScrollRaf = 0;
    }
  }

  startCardAutoScroll() {
    this.stopCardAutoScroll();
    const scroller = this.cardMorphScrollEl;
    if (!scroller || !this.cardMorphOpen || this.cardAutoScrollPaused) return;
    const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    if (maxScroll < 16) return;
    const duration = Math.max(5200, Math.min(18000, maxScroll * 28));
    const startedAt = performance.now();
    // Acelera e desacelera suavemente (senoidal ease-in-out)
    const easeInOutSine = (x) => -(Math.cos(Math.PI * x) - 1) / 2;
    const step = (now) => {
      if (!this.cardMorphOpen || this.cardAutoScrollPaused || !this.active) return;
      const p = Math.min(1, (now - startedAt) / duration);
      scroller.scrollTop = Math.round(maxScroll * easeInOutSine(p));
      if (p < 1) {
        this.cardAutoScrollRaf = requestAnimationFrame(step);
      }
    };
    this.cardAutoScrollRaf = requestAnimationFrame(step);
  }

  computeDynamicSilenceMs() {
    const wordCount = [...this.finalTranscriptParts, this.interimTranscript].join(" ").trim().split(/\s+/).filter(Boolean).length;
    if (this.fastMode) {
      return wordCount >= 1 ? 360 : 420;
    }
    const spokeDurationMs = this.speechDetectedAt ? Math.max(0, performance.now() - this.speechDetectedAt) : 0;
    if (wordCount === 0) return DYNAMIC_SILENCE_MIN_MS;
    if (spokeDurationMs < 2000 && wordCount <= 6) return DYNAMIC_SILENCE_MIN_MS;
    if (spokeDurationMs > 5000 || wordCount >= 16) return DYNAMIC_SILENCE_MAX_MS;
    return DYNAMIC_SILENCE_BASE_MS;
  }

  startStopCommandListener() {
    this.stopStopCommandListener();
    this.stopSpeechCapture();
    if (!this.active || this.muted) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    try {
      const rec = new SR();
      rec.lang = "pt-BR";
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (event) => {
        if (!this.active || this.state !== "speaking") return;
        let heard = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          heard += " " + (event.results[i]?.[0]?.transcript || "");
        }
        const cleanHeard = heard.replace(/\s+/g, " ").trim();
        if (!cleanHeard) return;
        if (STOP_SPEECH_CMD_RE.test(cleanHeard)) {
          this.interruptAiSpeech(false, { canceledByCommand: true });
          return;
        }
        // Barge-in blindado contra ruído ambiente: só interrompe a IA se detectar fala humana real (>= 2 palavras e fora do eco da própria legenda da IA)
        const words = cleanHeard.split(/\s+/).filter((w) => w.length >= 2);
        const aiNorm = String(this.currentSpokenDisplay || "").toLowerCase();
        const heardNorm = cleanHeard.toLowerCase();
        const isEchoOfAi = aiNorm && heardNorm.length >= 6 && aiNorm.includes(heardNorm);
        if (words.length >= 2 && cleanHeard.length >= 8 && !isEchoOfAi && (performance.now() - this.speakingStartedAt) > 650) {
          this.interruptAiSpeech(true);
        }
      };
      rec.onerror = () => {};
      rec.onend = () => {
        if (this.stopCmdRec === rec) this.stopCmdRec = null;
      };
      this.stopCmdRec = rec;
      rec.start();
    } catch {}
  }

  stopStopCommandListener() {
    if (this.stopCmdRec) {
      const r = this.stopCmdRec;
      this.stopCmdRec = null;
      try { r.onresult = null; r.onend = null; r.abort(); } catch {}
      try { r.stop(); } catch {}
    }
  }

  setPlaceholderCaption(text) {
    this.stopCaptionAnimation();
    if (!this.captionWindow || !this.captionTrack) return;
    this.captionWindow.classList.add("is-placeholder");
    this.captionTrack.style.transform = "translateY(0)";
    this.captionTrack.textContent = text;
  }

  showMiniCaption(text) {
    if (!this.miniCaptionEl) return;
    const clean = String(text || "").trim();
    if (!clean) {
      this.hideMiniCaption();
      return;
    }
    this.miniCaptionEl.textContent = clean;
    this.miniCaptionEl.classList.add("is-visible");
  }

  hideMiniCaption() {
    if (!this.miniCaptionEl) return;
    this.miniCaptionEl.classList.remove("is-visible");
  }

  // Motor de legenda sincronizada de EXATAMENTE 2 linhas acima do círculo
  startLiveTwoLineCaption(displayText, durationMs = 4200) {
    this.stopCaptionAnimation();
    if (!this.captionWindow || !this.captionTrack) return;
    const clean = String(displayText || "").replace(/\s+/g, " ").trim();
    if (!clean) return;
    this.currentSpokenDisplay = clean;
    this.captionWindow.classList.remove("is-placeholder");
    this.captionTrack.innerHTML = "";
    this.captionTrack.style.transform = "translateY(0)";
    this.captionWords = clean.split(" ").filter(Boolean);
    this.captionShownCount = 0;
    this.captionAudioStart = performance.now();
    this.captionDurationMs = Math.max(1200, Number(durationMs) || clean.length * 62);
    this.captionStreamingDone = false;

    const tickCaption = () => {
      if (!this.active || this.state !== "speaking") return;
      const elapsed = Math.max(0, performance.now() - this.captionAudioStart);
      const progress = Math.min(1, elapsed / Math.max(900, this.captionDurationMs * 0.92));
      const targetCount = Math.max(1, Math.min(this.captionWords.length, Math.ceil(progress * this.captionWords.length)));
      if (targetCount > this.captionShownCount) {
        const frag = document.createDocumentFragment();
        for (let i = this.captionShownCount; i < targetCount; i++) {
          const span = document.createElement("span");
          span.className = "sp-call-caption-word";
          span.textContent = (i > 0 ? " " : "") + this.captionWords[i];
          frag.append(span);
        }
        this.captionTrack.append(frag);
        this.captionShownCount = targetCount;

        // Sincroniza também o balão de 2 linhas no modo compacto
        if (this.compact) {
          const tailSlice = this.captionWords.slice(Math.max(0, targetCount - 16), targetCount).join(" ");
          this.showMiniCaption(tailSlice);
        }

        const winH = this.captionWindow.clientHeight || 64;
        const trackH = this.captionTrack.scrollHeight;
        if (trackH > winH + 1) {
          const lineH = parseFloat(getComputedStyle(this.captionWindow).lineHeight) || (winH / 2);
          const overflow = trackH - winH;
          const snappedShift = Math.ceil(overflow / lineH) * lineH;
          this.captionTrack.style.transform = `translateY(-${snappedShift}px)`;
        }
      }
      if (this.captionShownCount < this.captionWords.length) {
        this.captionRafId = requestAnimationFrame(tickCaption);
      } else {
        this.captionStreamingDone = true;
      }
    };
    this.captionRafId = requestAnimationFrame(tickCaption);
  }

  flushFullCaption() {
    if (!this.captionTrack || !this.captionWindow || !this.captionWords.length) return;
    if (this.captionShownCount < this.captionWords.length) {
      const frag = document.createDocumentFragment();
      for (let i = this.captionShownCount; i < this.captionWords.length; i++) {
        const span = document.createElement("span");
        span.className = "sp-call-caption-word";
        span.textContent = (i > 0 ? " " : "") + this.captionWords[i];
        frag.append(span);
      }
      this.captionTrack.append(frag);
      this.captionShownCount = this.captionWords.length;
      const winH = this.captionWindow.clientHeight || 64;
      const trackH = this.captionTrack.scrollHeight;
      if (trackH > winH + 1) {
        const lineH = parseFloat(getComputedStyle(this.captionWindow).lineHeight) || (winH / 2);
        const snappedShift = Math.ceil((trackH - winH) / lineH) * lineH;
        this.captionTrack.style.transform = `translateY(-${snappedShift}px)`;
      }
    }
  }

  stopCaptionAnimation() {
    if (this.captionRafId) {
      cancelAnimationFrame(this.captionRafId);
      this.captionRafId = 0;
    }
  }

  loadStoredCharacters() {
    const defaults = [
      {
        id: "preset-jarvis",
        name: "J.A.R.V.I.S.",
        creatorHandle: "@streampix",
        inspiration: "J.A.R.V.I.S. (Homem de Ferro)",
        personality: "Sério, analítico, extremamente eficiente, pouco emotivo, pronto para automações, telemetria e comandos diretos.",
        speechStyle: "Formal, conciso, calmo, objetivo e sem exageros emocionais.",
        allowSwear: false,
        visibility: "public",
        defaultEmotion: "neutro",
        voiceId: "alex"
      },
      {
        id: "preset-cartman",
        name: "Cartman da Live",
        creatorHandle: "@streampix",
        inspiration: "Eric Cartman (South Park)",
        personality: "Dramático, sarcástico e extremamente competitivo de um jeito hilário.",
        speechStyle: "Irônico, impaciente e cheio de frases de efeito.",
        allowSwear: true,
        visibility: "public",
        defaultEmotion: "raiva"
      },
      {
        id: "preset-caze",
        name: "Cazé do Chat",
        creatorHandle: "@streampix",
        inspiration: "Casimiro",
        personality: "Carismático, engraçado, reage com entusiasmo brasileiro às mensagens.",
        speechStyle: "Papo reto, 'meteu essa', energia leve e divertida.",
        allowSwear: false,
        visibility: "public",
        defaultEmotion: "alegre"
      },
      {
        id: "preset-snoop",
        name: "Tio Snoop Chill",
        creatorHandle: "@streampix",
        inspiration: "Snoop Dogg",
        personality: "Relaxado, estiloso, positivo e sempre na boa vibe.",
        speechStyle: "Calmo, musical e cheio de estilo.",
        allowSwear: false,
        visibility: "public",
        defaultEmotion: "vibe"
      }
    ];
    let saved = [];
    try {
      const raw = JSON.parse(localStorage.getItem(AI_ACTION_CHARS_KEY) || "[]");
      if (Array.isArray(raw)) saved = raw;
    } catch {}
    const byId = new Map();
    [...defaults, ...saved].forEach((c) => { if (c?.id) byId.set(c.id, c); });
    this.communityCharacters = [...byId.values()];
    try {
      const activeId = localStorage.getItem(AI_ACTION_ACTIVE_KEY);
      if (activeId && byId.has(activeId)) this.activeCharacter = byId.get(activeId);
    } catch {}
  }

  async syncCommunityCharactersFromServer() {
    try {
      const tok = getCallAuthToken();
      const res = await fetch(`${getCallApiBase()}/api/ai-action/characters`, {
        headers: tok ? { authorization: `Bearer ${tok}` } : undefined
      });
      if (!res.ok) return;
      const data = await res.json().catch(() => null);
      if (data?.ok && Array.isArray(data.characters)) {
        const byId = new Map(this.communityCharacters.map((c) => [c.id, c]));
        data.characters.forEach((c) => { if (c?.id) byId.set(c.id, c); });
        this.communityCharacters = [...byId.values()];
        this.renderCharactersDrawer();
      }
    } catch {}
  }

  setEmotionWave(emotionKey) {
    const key = CALL_EMOTION_PALETTES[emotionKey] ? emotionKey : "neutro";
    this.currentEmotion = key;
    if (this.emotionWaveEl) {
      this.emotionWaveEl.dataset.emotion = key;
    }
  }

  setAiActionBuilderVisible(visible) {
    this.aiActionMode = Boolean(visible);
    if (this.actionBuilderEl) this.actionBuilderEl.hidden = !this.aiActionMode;
    if (this.mainGridEl) this.mainGridEl.classList.toggle("has-builder", this.aiActionMode);
    if (this.brandTitleEl) {
      this.brandTitleEl.textContent = this.activeCharacter
        ? `AI Action · ${this.activeCharacter.name}`
        : (this.aiActionMode ? "AI Action Agent" : "StreamPix Call AI");
    }
  }

  toggleCharsDrawer(force = null) {
    const next = force !== null ? Boolean(force) : !this.charsDrawerOpen;
    this.charsDrawerOpen = next;
    if (this.charsDrawer) this.charsDrawer.hidden = !next;
    this.charsBtn?.setAttribute("aria-expanded", String(next));
    if (next) {
      this.renderCharactersDrawer();
      void this.syncCommunityCharactersFromServer();
    }
  }

  renderCharactersDrawer() {
    if (!this.charsListEl) return;
    const esc = (s) => String(s || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
    const myHandle = (() => {
      try { return "@" + String(window.StreamPixAuth?.getUser?.()?.handle || "você").replace(/^@/, ""); } catch { return "@você"; }
    })();
    const visibleChars = this.communityCharacters.filter((c) => c.visibility !== "private" || c.creatorHandle === myHandle || c.id === this.activeCharacter?.id);
    this.charsListEl.innerHTML = visibleChars.map((c) => {
      const isActive = this.activeCharacter?.id === c.id;
      const isPrivate = c.visibility === "private";
      return `
        <article class="sp-call-char-card${isActive ? " is-active" : ""}" data-char-id="${esc(c.id)}">
          <div class="sp-call-char-head">
            <strong>${esc(c.name)}</strong>
            <span class="sp-call-char-badge ${isPrivate ? "is-priv" : "is-pub"}">${isPrivate ? "Privado" : "Público"}</span>
          </div>
          <small class="sp-call-char-author">Criado por ${esc(c.creatorHandle || "@comunidade")}${c.inspiration ? ` · Insp.: ${esc(c.inspiration)}` : ""}</small>
          <p class="sp-call-char-desc">${esc(c.personality || "Personalidade personalizada")}${c.speechStyle ? ` — ${esc(c.speechStyle)}` : ""}</p>
          <div class="sp-call-char-actions">
            <button type="button" class="sp-call-char-btn" data-char-try="${esc(c.id)}"><i class="fa-solid fa-volume-high"></i> Experimentar</button>
            <button type="button" class="sp-call-char-btn is-use" data-char-use="${esc(c.id)}"><i class="fa-solid fa-check"></i> ${isActive ? "Em uso" : "Usar"}</button>
          </div>
        </article>
      `;
    }).join("");

    this.charsListEl.querySelectorAll("[data-char-try]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ch = this.communityCharacters.find((x) => x.id === btn.dataset.charTry);
        if (ch) void this.tryCharacterVoice(ch);
      });
    });
    this.charsListEl.querySelectorAll("[data-char-use]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ch = this.communityCharacters.find((x) => x.id === btn.dataset.charUse);
        if (ch) this.activateCharacter(ch);
      });
    });
  }

  async tryCharacterVoice(ch) {
    if (!ch) return;
    this.setEmotionWave(ch.defaultEmotion || detectCallEmotionKey(ch.personality, "neutro"));
    const intro = `Oi! Eu sou ${ch.name}${ch.inspiration ? `, inspirado em ${ch.inspiration}` : ""}. ${ch.personality || "Estou pronto pra conversar com você agora!"}`;
    this.setState("speaking", `Experimentando ${ch.name}…`);
    try {
      const audioResult = await this.synthesizeExpressiveVoice(intro);
      await this.playAiAudioWithCaption(audioResult, intro, this.turnGenerationId);
    } catch {
      this.setPlaceholderCaption(intro);
    }
    if (this.active && !this.muted) {
      this.setState("listening", "Ouvindo você…");
    }
  }

  activateCharacter(ch) {
    this.activeCharacter = ch || null;
    try {
      if (ch?.id) localStorage.setItem(AI_ACTION_ACTIVE_KEY, ch.id);
      else localStorage.removeItem(AI_ACTION_ACTIVE_KEY);
    } catch {}
    this.setEmotionWave(ch?.defaultEmotion || detectCallEmotionKey(ch?.personality || "", "neutro"));
    if (this.brandTitleEl) {
      this.brandTitleEl.textContent = ch ? `AI Action · ${ch.name}` : "StreamPix Call AI";
    }
    this.toggleCharsDrawer(false);
    this.renderCharactersDrawer();
    try { callSfx.play("task"); } catch {}
    if (ch) void this.tryCharacterVoice(ch);
  }

  wireAiActionBuilder(sec) {
    const presetSel = sec.querySelector("#sp-ab-preset");
    const nameIn = sec.querySelector("#sp-ab-name");
    const persIn = sec.querySelector("#sp-ab-personality");
    const speechIn = sec.querySelector("#sp-ab-speech");
    const swearIn = sec.querySelector("#sp-ab-swear");
    const visSel = sec.querySelector("#sp-ab-visibility");
    const msgEl = sec.querySelector("#sp-ab-msg");

    presetSel?.addEventListener("change", () => {
      const p = AI_ACTION_PRESETS.find((x) => x.id === presetSel.value);
      if (!p || p.id === "custom") return;
      if (nameIn && !nameIn.value.trim()) nameIn.value = p.label.split("(")[0].trim();
      if (persIn) persIn.value = p.personality;
      if (speechIn) speechIn.value = p.speechStyle;
      if (swearIn) swearIn.checked = Boolean(p.allowSwear);
      this.setEmotionWave(p.defaultEmotion || "neutro");
    });

    const CHAR_COOLDOWN_KEY = "streampix-char-create-cd-v1";
    const CHAR_COOLDOWN_MS = 60000;
    let savingChar = false;
    let cooldownTimer = null;
    const saveBtn = sec.querySelector("#sp-ab-save-btn");

    const normKey = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
    const generateUniqueCode = () => {
      const existing = new Set(this.communityCharacters.map((c) => c.uniqueCode).filter(Boolean));
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      for (let attempt = 0; attempt < 25; attempt++) {
        let a = "", b = "";
        for (let i = 0; i < 4; i++) {
          a += chars[Math.floor(Math.random() * chars.length)];
          b += chars[Math.floor(Math.random() * chars.length)];
        }
        const code = `SPX-${a}-${b}`;
        if (!existing.has(code)) return code;
      }
      return `SPX-${Date.now().toString(36).slice(-4).toUpperCase()}-99`;
    };

    const syncCooldownBtn = () => {
      if (!saveBtn) return;
      const until = Number(localStorage.getItem(CHAR_COOLDOWN_KEY) || 0);
      const rem = Math.ceil((until - Date.now()) / 1000);
      if (rem > 0) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = `<i class="fa-solid fa-clock"></i> Aguarde ${rem}s`;
        clearTimeout(cooldownTimer);
        cooldownTimer = setTimeout(syncCooldownBtn, 1000);
      } else if (!savingChar) {
        saveBtn.disabled = false;
        saveBtn.innerHTML = `<i class="fa-solid fa-check"></i> Salvar &amp; Usar`;
      }
    };
    syncCooldownBtn();

    const buildDraftChar = () => {
      const p = AI_ACTION_PRESETS.find((x) => x.id === presetSel?.value);
      const myHandle = (() => {
        try { return "@" + String(window.StreamPixAuth?.getUser?.()?.handle || "criador").replace(/^@/, ""); } catch { return "@criador"; }
      })();
      return {
        id: `char_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        uniqueCode: generateUniqueCode(),
        name: String(nameIn?.value || "").trim() || p?.label || "Personagem IA",
        creatorHandle: myHandle,
        inspiration: p?.insp || "",
        personality: String(persIn?.value || "").trim() || "Expressivo, criativo e parceiro de live.",
        speechStyle: String(speechIn?.value || "").trim() || "Natural e carismático.",
        allowSwear: Boolean(swearIn?.checked),
        visibility: visSel?.value === "private" ? "private" : "public",
        defaultEmotion: detectCallEmotionKey(persIn?.value || "", p?.defaultEmotion || "neutro")
      };
    };

    sec.querySelector("#sp-ab-preview-btn")?.addEventListener("click", () => {
      void this.tryCharacterVoice(buildDraftChar());
    });

    saveBtn?.addEventListener("click", async () => {
      if (savingChar) return;
      const until = Number(localStorage.getItem(CHAR_COOLDOWN_KEY) || 0);
      const rem = Math.ceil((until - Date.now()) / 1000);
      if (rem > 0) {
        if (msgEl) { msgEl.textContent = `Aguarde ${rem}s antes de criar outro personagem.`; msgEl.hidden = false; }
        syncCooldownBtn();
        return;
      }

      const ch = buildDraftChar();
      const nameK = normKey(ch.name);
      const persK = normKey(ch.personality);
      const dup = this.communityCharacters.find((c) =>
        normKey(c.name) === nameK || (persK.length >= 16 && normKey(c.personality) === persK)
      );
      if (dup) {
        if (msgEl) {
          msgEl.textContent = `Duplicata bloqueada: já existe "${dup.name}" (${dup.uniqueCode || dup.id}) com nome ou personalidade repetida.`;
          msgEl.hidden = false;
        }
        return;
      }

      savingChar = true;
      saveBtn.disabled = true;
      saveBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Salvando...`;
      try {
        const tok = getCallAuthToken();
        const res = await fetch(`${getCallApiBase()}/api/ai-action/characters`, {
          method: "POST",
          headers: { "content-type": "application/json", ...(tok ? { authorization: `Bearer ${tok}` } : {}) },
          body: JSON.stringify(ch)
        });
        const data = await res.json().catch(() => null);
        if (res.status === 409 || res.status === 429) {
          if (msgEl) { msgEl.textContent = data?.error || "Criação bloqueada por duplicata ou tempo de espera."; msgEl.hidden = false; }
          return;
        }
        const savedChar = data?.character || ch;
        this.communityCharacters.unshift(savedChar);
        try {
          const customOnly = this.communityCharacters.filter((c) => !String(c.id).startsWith("preset-"));
          localStorage.setItem(AI_ACTION_CHARS_KEY, JSON.stringify(customOnly.slice(0, 40)));
          localStorage.setItem(CHAR_COOLDOWN_KEY, String(Date.now() + CHAR_COOLDOWN_MS));
        } catch {}
        if (msgEl) {
          msgEl.textContent = `Personagem "${savedChar.name}" (${savedChar.uniqueCode || ch.uniqueCode}) salvo e ativado!`;
          msgEl.hidden = false;
        }
        this.activateCharacter(savedChar);
      } catch {
        this.communityCharacters.unshift(ch);
        try { localStorage.setItem(CHAR_COOLDOWN_KEY, String(Date.now() + CHAR_COOLDOWN_MS)); } catch {}
        this.activateCharacter(ch);
      } finally {
        savingChar = false;
        syncCooldownBtn();
      }
    });
  }

  async start(options = {}) {
    this.aiActionMode = options?.mode === "ai_action";
    if (this.active) {
      if (this.compact) this.setCompact(false);
      this.setAiActionBuilderVisible(this.aiActionMode);
      return true;
    }
    this.ensureDom();
    this.active = true;
    this.compact = false;
    this.muted = false;
    this.turnGenerationId++;
    this.callStartedAt = Date.now();
    this.echoGuardUntil = 0;
    this.resetTurnBuffers();

    this.overlay.hidden = false;
    if (this.miniDock) this.miniDock.hidden = true;
    document.body.classList.add("sp-call-ai-open");
    document.body.classList.remove("sp-call-ai-compact");
    this.setAiActionBuilderVisible(this.aiActionMode);
    this.setEmotionWave(this.activeCharacter?.defaultEmotion || "neutro");
    void this.syncCommunityCharactersFromServer();
    this.syncMuteButtons();
    this.setMood("");
    this.hideMiniCaption();
    this.setPlaceholderCaption("Pode falar comigo em português ou outro idioma…");
    if (this.userTranscriptEl) this.userTranscriptEl.textContent = "";
    this.setState("listening", "Conectando microfone…");

    this.startCallTimer();
    void this.activateMobileVoiceCallAudio();
    this.startOrbLoop();
    void this.startLiveMonitor();
    callSfx.play("open");

    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        this.audioCtx = new AC();
        this.playbackCtx = new AC();
        this.pcmSampleRate = this.audioCtx.sampleRate || 48000;
        if (this.audioCtx.state === "suspended") await this.audioCtx.resume().catch(() => {});
        if (this.playbackCtx.state === "suspended") await this.playbackCtx.resume().catch(() => {});
      }
      // Desbloqueia elemento <audio> dedicado durante o gesto de clique (garante reprodução 100% no Firefox/Safari!)
      if (!this.unlockedAudioEl) {
        this.unlockedAudioEl = new Audio();
        this.unlockedAudioEl.preload = "auto";
        this.unlockedAudioEl.playsInline = true;
      }
      this.unlockedAudioEl.src = SILENT_WAV_DATA_URI;
      this.unlockedAudioEl.muted = false;
      this.unlockedAudioEl.volume = 1.0;
      await this.unlockedAudioEl.play().then(() => { this.unlockedAudioEl.pause(); }).catch(() => {});
    } catch {}

    const micOk = await this.initMicrophone();
    if (!this.active) return false;

    if (!micOk) {
      this.setState("muted", "Microfone indisponível — digite abaixo para conversar por voz");
      if (this.textFallbackForm) this.textFallbackForm.hidden = false;
      this.keyboardBtn?.classList.add("is-active");
      this.textFallbackInput?.focus();
    } else {
      callSfx.play("listening");
      this.setState("listening", "Ouvindo você…");
      this.startListeningTurn();
    }
    return true;
  }

  stop() {
    if (!this.active && this.overlay?.hidden && this.miniDock?.hidden) return;
    const wasActive = this.active;
    this.active = false;
    this.compact = false;
    this.stopLiveMonitor();
    this.stopStopCommandListener();
    this.accumulatedUserTranscript = "";
    this.interruptedContext = null;
    if (this.activeTurnAbort) {
      try { this.activeTurnAbort.abort("call_ended"); } catch {}
      this.activeTurnAbort = null;
    }
    this.closeMorphedCardPreview(true);
    this.turnGenerationId++;
    clearInterval(this.timerInterval);
    this.timerInterval = null;
    clearTimeout(this.recognitionRestartTimer);
    this.stopScreenShare(true);
    this.releaseMobileVoiceCallAudio();
    if (wasActive) callSfx.play("end");
    this.stopCaptionAnimation();
    this.stopAiPlayback();
    this.stopSpeechCapture();
    this.hideMiniCaption();
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this.pcmProcessor) {
      try { this.pcmProcessor.disconnect(); this.pcmProcessor.onaudioprocess = null; } catch {}
      this.pcmProcessor = null;
    }
    if (this.pcmSilentGain) {
      try { this.pcmSilentGain.disconnect(); } catch {}
      this.pcmSilentGain = null;
    }
    if (this.micSourceNode) {
      try { this.micSourceNode.disconnect(); } catch {}
      this.micSourceNode = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
      this.mediaStream = null;
    }
    if (this.audioCtx) {
      try { this.audioCtx.close(); } catch {}
      this.audioCtx = null;
    }
    if (this.playbackCtx) {
      try { this.playbackCtx.close(); } catch {}
      this.playbackCtx = null;
    }
    this.micAnalyser = null;
    this.ttsAnalyser = null;
    if (this.overlay) {
      this.overlay.hidden = true;
      this.overlay.dataset.callState = "idle";
    }
    if (this.miniDock) this.miniDock.hidden = true;
    document.body.classList.remove("sp-call-ai-open", "sp-call-ai-compact");
    window.dispatchEvent(new CustomEvent("streampix:call-ai-state", { detail: { active: false, state: "idle", compact: false, screenSharing: false } }));
  }

  syncMuteButtons() {
    const iconHtml = this.muted
      ? `<i class="fa-solid fa-microphone-slash" aria-hidden="true"></i>`
      : `<i class="fa-solid fa-microphone" aria-hidden="true"></i>`;
    for (const btn of [this.muteBtn, this.miniMuteBtn]) {
      if (!btn) continue;
      btn.classList.toggle("is-muted", this.muted);
      btn.setAttribute("aria-pressed", String(this.muted));
      btn.innerHTML = iconHtml;
    }
  }

  toggleMute() {
    if (!this.active) return;
    this.muted = !this.muted;
    callSfx.play(this.muted ? "mute" : "unmute");
    this.syncMuteButtons();
    if (this.mediaStream) {
      this.mediaStream.getAudioTracks().forEach((t) => { t.enabled = !this.muted; });
    }
    if (this.muted) {
      this.stopSpeechCapture();
      this.resetTurnBuffers();
      if (this.state !== "speaking" && this.state !== "thinking") {
        this.setState("muted");
      }
    } else if (this.state !== "speaking" && this.state !== "thinking") {
      this.setState("listening", "Ouvindo você…");
      this.startListeningTurn();
    }
  }

  startCallTimer() {
    clearInterval(this.timerInterval);
    const update = () => {
      if (!this.timerEl) return;
      const secs = Math.max(0, Math.floor((Date.now() - this.callStartedAt) / 1000));
      const mm = String(Math.floor(secs / 60)).padStart(2, "0");
      const ss = String(secs % 60).padStart(2, "0");
      this.timerEl.textContent = `${mm}:${ss}`;
    };
    update();
    this.timerInterval = setInterval(update, 1000);
  }

  async initMicrophone(preferredDeviceId = "") {
    if (!navigator.mediaDevices?.getUserMedia) return false;
    const chosenId = preferredDeviceId || this.selectedMicDeviceId || "";
    try {
      const audioConstraint = {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
        ...(chosenId ? { deviceId: { ideal: chosenId } } : {})
      };
      this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraint });
      const activeTrack = this.mediaStream.getAudioTracks?.()[0];
      if (activeTrack?.label) this.selectedMicLabel = activeTrack.label;
      void this.refreshMicrophoneList();
      if (this.audioCtx) {
        if (this.audioCtx.state === "suspended") await this.audioCtx.resume().catch(() => {});
        if (this.audioCtx.state === "suspended") {
          const resumeOnGesture = () => {
            if (this.audioCtx && this.audioCtx.state === "suspended") {
              this.audioCtx.resume().catch(() => {});
            }
            document.removeEventListener("pointerdown", resumeOnGesture, true);
            document.removeEventListener("keydown", resumeOnGesture, true);
          };
          document.addEventListener("pointerdown", resumeOnGesture, true);
          document.addEventListener("keydown", resumeOnGesture, true);
        }
        this.pcmSampleRate = this.audioCtx.sampleRate || 48000;
        const src = this.audioCtx.createMediaStreamSource(this.mediaStream);
        this.micSourceNode = src;
        this.micAnalyser = this.audioCtx.createAnalyser();
        this.micAnalyser.fftSize = 512;
        this.micAnalyser.smoothingTimeConstant = 0.78;
        src.connect(this.micAnalyser);
        this.micData = new Uint8Array(this.micAnalyser.fftSize);

        // Captura PCM limpa com pré-roll de 0.75s (elimina silêncio inicial/final e corrupção de cabeçalho WebM!)
        if (typeof this.audioCtx.createScriptProcessor === "function") {
          const proc = this.audioCtx.createScriptProcessor(2048, 1, 1);
          const silent = this.audioCtx.createGain();
          silent.gain.value = 0;
          const maxPreSamples = Math.floor(this.pcmSampleRate * PRE_ROLL_SEC);
          const maxTurnSamples = Math.floor(this.pcmSampleRate * MAX_TURN_AUDIO_SEC);

          proc.onaudioprocess = (ev) => {
            if (!this.active || this.muted || this.state !== "listening") return;
            if (performance.now() < this.echoGuardUntil) return;
            const input = ev.inputBuffer.getChannelData(0);
            if (!input || !input.length) return;
            const copy = new Float32Array(input.length);
            copy.set(input);

            if (!this.hasSpokenInTurn) {
              this.preRollChunks.push(copy);
              this.preRollSamples += copy.length;
              while (this.preRollSamples > maxPreSamples && this.preRollChunks.length > 1) {
                const removed = this.preRollChunks.shift();
                this.preRollSamples -= removed.length;
              }
            } else if (this.turnPcmSamples < maxTurnSamples) {
              // Gravação contínua sem cortes durante toda a fala e micro-pausas (só o silêncio final excedente é aparado no envio!)
              this.turnPcmChunks.push(copy);
              this.turnPcmSamples += copy.length;
            }
          };

          src.connect(proc);
          proc.connect(silent);
          silent.connect(this.audioCtx.destination);
          this.pcmProcessor = proc;
          this.pcmSilentGain = silent;
        }
      }
      return true;
    } catch {
      return false;
    }
  }

  resetTurnBuffers() {
    this.finalTranscriptParts = [];
    this.interimTranscript = "";
    this.lastTranscriptAt = 0;
    this.lastTranscriptSnapshot = "";
    this.hasSpokenInTurn = false;
    this.speechCandidateAt = 0;
    this.speechDetectedAt = 0;
    this.lastSpeechAt = 0;
    this.silenceProgress = 0;
    this.recordedChunks = [];
    this.turnPcmChunks = [];
    this.turnPcmSamples = 0;
    this.lastSpeechSampleEnd = 0;
    this.preRollChunks = [];
    this.preRollSamples = 0;
    if (this.userTranscriptEl) this.userTranscriptEl.textContent = "";
    this.syncActionPill();
  }

  promotePreRollIntoTurn() {
    if (this.preRollChunks.length) {
      this.turnPcmChunks = this.preRollChunks.slice();
      this.turnPcmSamples = this.preRollSamples;
      this.lastSpeechSampleEnd = this.turnPcmSamples;
      this.preRollChunks = [];
      this.preRollSamples = 0;
    }
  }

  startListeningTurn() {
    if (!this.active || this.muted || this.state !== "listening") return;
    this.stopSpeechCapture();
    this.resetTurnBuffers();

    // MediaRecorder como plano B caso ScriptProcessor não receba amostras
    if (this.mediaStream && typeof MediaRecorder !== "undefined") {
      try {
        const mimeCandidates = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];
        const chosen = mimeCandidates.find((m) => MediaRecorder.isTypeSupported?.(m)) || "";
        this.recordedMime = chosen ? chosen.split(";")[0] : "audio/webm";
        this.mediaRecorder = chosen
          ? new MediaRecorder(this.mediaStream, { mimeType: chosen })
          : new MediaRecorder(this.mediaStream);
        this.recordedChunks = [];
        this.mediaRecorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) this.recordedChunks.push(ev.data);
        };
        this.mediaRecorder.start(250);
      } catch {
        this.mediaRecorder = null;
      }
    }

    if (this.recognitionSupported) {
      this.startSpeechRecognition();
    }
  }

  startSpeechRecognition() {
    if (!this.active || this.muted || this.state !== "listening" || this.recognitionRunning) return;
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return;
    try {
      const rec = new Recognition();
      rec.lang = "pt-BR";
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      rec.onstart = () => { this.recognitionRunning = true; };
      rec.onresult = (event) => {
        if (!this.active || this.state !== "listening" || this.muted) return;
        if (performance.now() < this.echoGuardUntil) return;
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = String(event.results[i]?.[0]?.transcript || "").trim();
          if (!piece) continue;
          if (event.results[i].isFinal) {
            this.finalTranscriptParts.push(piece);
          } else {
            interim += (interim ? " " : "") + piece;
          }
        }
        this.interimTranscript = interim;
        const liveCombined = [...this.finalTranscriptParts, this.interimTranscript].filter(Boolean).join(" ").trim();
        if (liveCombined) {
          const now = performance.now();
          if (!this.hasSpokenInTurn) {
            this.hasSpokenInTurn = true;
            this.speechDetectedAt = now;
            this.promotePreRollIntoTurn();
            this.onSpeechStartedForVision();
          }
          if (liveCombined !== this.lastTranscriptSnapshot) {
            this.lastTranscriptSnapshot = liveCombined;
            this.lastTranscriptAt = now;
          }
          this.lastSpeechAt = now;
          this.lastSpeechSampleEnd = this.turnPcmSamples;
          this.silenceProgress = 0;
          this.postCaptureMarks = [false, false];
          this.turnPostFrames = [];
          if (this.userTranscriptEl) this.userTranscriptEl.textContent = `“${liveCombined}”`;
          this.syncActionPill();
        }
      };
      rec.onerror = (ev) => {
        if (["no-speech", "aborted"].includes(ev.error)) return;
        if (ev.error === "not-allowed") {
          this.setState("muted", "Permita o microfone ou digite abaixo");
          if (this.textFallbackForm) this.textFallbackForm.hidden = false;
        }
      };
      rec.onend = () => {
        this.recognitionRunning = false;
        if (this.active && !this.muted && this.state === "listening") {
          clearTimeout(this.recognitionRestartTimer);
          this.recognitionRestartTimer = setTimeout(() => {
            if (this.active && !this.muted && this.state === "listening") {
              this.startSpeechRecognition();
            }
          }, 180);
        }
      };
      this.recognition = rec;
      rec.start();
    } catch {
      this.recognitionRunning = false;
    }
  }

  stopSpeechCapture() {
    clearTimeout(this.recognitionRestartTimer);
    this.recognitionRunning = false;
    if (this.recognition) {
      const r = this.recognition;
      this.recognition = null;
      r.onend = null;
      r.onresult = null;
      try { r.stop(); } catch {}
    }
    if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
      try { this.mediaRecorder.stop(); } catch {}
    }
  }

  finalizeRecorderBlob() {
    return new Promise((resolve) => {
      const rec = this.mediaRecorder;
      this.mediaRecorder = null;
      if (!rec || rec.state === "inactive") {
        const blob = this.recordedChunks.length ? new Blob(this.recordedChunks, { type: this.recordedMime }) : null;
        this.recordedChunks = [];
        resolve(blob);
        return;
      }
      const finish = () => {
        const blob = this.recordedChunks.length ? new Blob(this.recordedChunks, { type: this.recordedMime }) : null;
        this.recordedChunks = [];
        resolve(blob);
      };
      rec.addEventListener("stop", finish, { once: true });
      try { rec.stop(); } catch { finish(); }
    });
  }

  async commitCurrentTurn() {
    if (!this.active || this.state !== "listening" || this.isCommittingTurn) return;
    this.isCommittingTurn = true;
    const finalTextOnly = this.finalTranscriptParts.filter(Boolean).join(" ").trim();
    const browserTranscript = [...this.finalTranscriptParts, this.interimTranscript].filter(Boolean).join(" ").trim();
    const spokeMs = this.speechDetectedAt ? Math.max(0, performance.now() - this.speechDetectedAt) : 0;
    // Ignora ruídos ambiente sem nenhuma fala transcrita (quando SpeechRecognition está ativo) ou cliques curtos
    if (!browserTranscript && (this.recognitionSupported || spokeMs < 240)) {
      this.isCommittingTurn = false;
      this.resetTurnBuffers();
      if (this.stateLabel) this.stateLabel.textContent = this.screenSharing ? "Tela observada · ouvindo você…" : "Ouvindo você…";
      return;
    }
    this._lastTurnHadFinalTranscript = finalTextOnly.length >= 10 && !this.interimTranscript.trim();
    const trimEnd = this.lastSpeechSampleEnd > 0
      ? this.lastSpeechSampleEnd + Math.floor(this.pcmSampleRate * POST_TAIL_SEC)
      : 0;
    const wavBlob = encodeMonoWav16k(this.turnPcmChunks, this.pcmSampleRate, trimEnd);
    this.setState("thinking", "Entendendo você…");
    let audioBlob = wavBlob;
    try {
      const fallbackBlob = await this.finalizeRecorderBlob();
      if (!audioBlob || audioBlob.size < 2200) {
        audioBlob = fallbackBlob;
      }
      this.stopSpeechCapture();

      const screenFrames = await this.collectScreenFramesForTurn({ ensurePost: true });

      if (!browserTranscript && (!audioBlob || audioBlob.size < 1600)) {
        this.resetTurnBuffers();
        if (this.active && !this.muted) {
          this.setState("listening", this.screenSharing ? "Tela observada · ouvindo você…" : "Ouvindo você…");
          this.startListeningTurn();
        }
        return;
      }

      await this.processUserTurn(browserTranscript, audioBlob, screenFrames);
    } finally {
      this.isCommittingTurn = false;
    }
  }

  async transcribeAudioServer(blob, browserHint = "") {
    if (!blob || blob.size < 1800) return "";
    const base = resolveCallApiBase();
    const audioBase64 = await blobToBase64(blob);
    const urls = base ? [`${base}/api/ai-transcribe`] : ["/api/ai-transcribe", "https://streampix.jhonnathan-dev1.workers.dev/api/ai-transcribe"];
    for (const url of urls) {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            ...(getCallAuthToken() ? { authorization: `Bearer ${getCallAuthToken()}` } : {})
          },
          body: JSON.stringify({
            audioBase64,
            mimeType: blob.type || "audio/wav",
            languageHint: "pt-BR",
            ...(browserHint ? { browserHint: browserHint.slice(0, 320) } : {})
          })
        });
        if (!res.ok) continue;
        const data = await res.json().catch(() => null);
        if (data?.ok && typeof data.transcript === "string") return data.transcript.trim();
      } catch {}
    }
    return "";
  }

  async processUserTurn(browserTranscript, audioBlob, screenFrames = []) {
    const genId = ++this.turnGenerationId;
    this.silenceProgress = 0;
    this.bargeInCandidateAt = 0;
    if (this.activeTurnAbort) {
      try { this.activeTurnAbort.abort("superseded"); } catch {}
    }
    const turnAbort = new AbortController();
    this.activeTurnAbort = turnAbort;
    this.setState("thinking", audioBlob ? "Entendendo você…" : "Pensando…");

    try {
      const turnStartMs = performance.now();
      let transcript = String(browserTranscript || "").trim();
      // Só pula /api/ai-transcribe se o navegador já confirmou transcrição FINAL estável (evita cortar ou distorcer frases!)
      const hasConfidentBrowserTx = Boolean(this._lastTurnHadFinalTranscript) && transcript.length >= (this.fastMode ? 8 : 14);
      const shouldServerTranscribe = Boolean(audioBlob) && !hasConfidentBrowserTx;
      if (shouldServerTranscribe) {
        const serverTx = await this.transcribeAudioServer(audioBlob, transcript);
        if (serverTx) transcript = serverTx;
      }
      if (!this.active || genId !== this.turnGenerationId || turnAbort.signal.aborted) {
        if (transcript) {
          this.accumulatedUserTranscript = [this.accumulatedUserTranscript, transcript].filter(Boolean).join(" ").trim();
        }
        return;
      }

      // Se o usuário disse "Cala boca" ou "StreamPix, pare", apenas silencia e volta a ouvir sem responder!
      if (transcript && STOP_SPEECH_CMD_RE.test(transcript) && transcript.split(/\s+/).length <= 5) {
        this.accumulatedUserTranscript = "";
        this.interruptedContext = null;
        this.stopAiPlayback();
        this.stopCaptionAnimation();
        this.setPlaceholderCaption("Fala cancelada. Pode falar quando quiser…");
        if (!this.muted) {
          this.setState("listening", "🤫 Fala cancelada · ouvindo você…");
          this.startListeningTurn();
        } else {
          this.setState("muted");
        }
        return;
      }

      // Junta fala acumulada de envios cancelados anteriormente no mesmo prompt completo
      if (this.accumulatedUserTranscript) {
        transcript = `${this.accumulatedUserTranscript} ${transcript}`.replace(/\s+/g, " ").trim();
        this.accumulatedUserTranscript = "";
      }

      if (!transcript) {
        if (!this.muted) {
          this.setState("listening", "Ouvindo você…");
          this.startListeningTurn();
        } else {
          this.setState("muted");
        }
        return;
      }

      this.lastUserPrompt = transcript;
      if (this.userTranscriptEl) {
        const visionNote = screenFrames.length ? ` · 👁 ${screenFrames.length} frames` : "";
        this.userTranscriptEl.textContent = `Você: “${transcript}”${visionNote}`;
      }
      this.setState("thinking", screenFrames.length ? `Analisando sua tela (${screenFrames.length} frames)…` : "StreamPix IA respondendo…");

      const host = window.StreamPixCallAIHost;
      if (!host?.askCallAi) throw new Error("Agente StreamPix IA indisponível.");

      const interruptedCtx = this.interruptedContext;
      this.interruptedContext = null;

      try { window.StreamPixAiModes?.detectAutoModes?.(transcript); } catch {}
      const askOut = await host.askCallAi(transcript, {
        screenFrames,
        interruptedContext: interruptedCtx,
        character: this.activeCharacter || null,
        gamingMode: Boolean(window.StreamPixAiModes?.isGamingMode?.()),
        fastMode: Boolean(this.fastMode),
        liveContext: this.getLiveContextSnapshot(),
        signal: turnAbort.signal
      });
      if (!this.active || genId !== this.turnGenerationId || turnAbort.signal.aborted) {
        this.accumulatedUserTranscript = transcript;
        return;
      }

      const rawTaggedReply = typeof askOut === "string" ? askOut : String(askOut?.reply || "");
      this.setEmotionWave(detectCallEmotionKey(rawTaggedReply, this.activeCharacter?.defaultEmotion || "neutro"));
      const richCardHtml = typeof askOut === "object" ? String(askOut?.richCardHtml || "") : "";
      const richCardTitle = typeof askOut === "object" ? String(askOut?.richCardTitle || "Painel StreamPix IA") : "Painel StreamPix IA";

      // Suporte a Screenshot Interativo de Aba ([[CALL_PREVIEW_TAB:nav-id|Rótulo]]), Imagem Confiável ([[CALL_IMAGE:termo|legenda]]) e Preview HTML/CSS/JS (```html ... ```)
      const tabPreviewMatch = rawTaggedReply.match(/\[\[CALL_PREVIEW_TAB:([a-z0-9-]+)(?:\|([^\]]+))?\]\]/i);
      const imageMatch = rawTaggedReply.match(/\[\[CALL_IMAGE:([^\]|]+)(?:\|([^\]]+))?\]\]/i);
      const htmlBlockMatch = rawTaggedReply.match(/```html\s*([\s\S]*?)```/i);

      if (tabPreviewMatch && !this.compact) {
        this.showAppTabScreenshot(tabPreviewMatch[1], { actionLabel: (tabPreviewMatch[2] || "").trim() });
      } else if (imageMatch && !this.compact) {
        void this.showTrustedImagePreview(imageMatch[1].trim(), { caption: (imageMatch[2] || "").trim() });
      } else if (htmlBlockMatch && !this.compact) {
        this.showInteractiveHtmlPreview({ title: "Demonstração Interativa · StreamPix IA", html: htmlBlockMatch[1].trim() });
      } else if (richCardHtml && !this.compact) {
        this.showMorphedCardPreview(richCardHtml, richCardTitle);
      } else if (this.cardMorphOpen) {
        this.closeMorphedCardPreview();
      }

      const taggedForVoice = ensureExpressiveTags(rawTaggedReply);
      const { spokenDisplay } = extractExpressiveVoiceTags(taggedForVoice);
      this.setState("thinking", this.fastMode ? "⚡ Voz ultra-rápida…" : "Sintetizando voz realista…");

      const audioResult = await this.synthesizeExpressiveVoice(taggedForVoice, { fastMode: Boolean(this.fastMode) });
      if (!this.active || genId !== this.turnGenerationId || turnAbort.signal.aborted) return;

      const elapsedSec = ((performance.now() - turnStartMs) / 1000).toFixed(1);
      this.speakingStartedAt = performance.now();
      this.setState("speaking", this.fastMode ? `⚡ StreamPix AI (${elapsedSec}s)` : `StreamPix IA (${elapsedSec}s)`);
      this.startStopCommandListener();
      try {
        await this.playAiAudioWithCaption(audioResult, spokenDisplay, genId);
      } finally {
        this.stopStopCommandListener();
      }

      if (!this.active || genId !== this.turnGenerationId) return;
      this.flushFullCaption();
      setTimeout(() => { if (this.state !== "speaking") this.hideMiniCaption(); }, 1800);
      this.echoGuardUntil = performance.now() + ECHO_COOLDOWN_MS;
      if (!this.muted) {
        callSfx.play("listening");
        this.setState("listening", this.screenSharing ? "Tela observada · ouvindo você…" : "Ouvindo você…");
        this.startListeningTurn();
      } else {
        this.setState("muted");
      }
    } catch (err) {
      if (!this.active || genId !== this.turnGenerationId || turnAbort.signal.aborted) return;
      const errMsg = String(err?.message || "Não consegui responder agora. Pode falar novamente.");
      this.setPlaceholderCaption(errMsg);
      if (!this.muted) {
        this.setState("listening", "Pronto · pode falar novamente");
        setTimeout(() => {
          if (this.active && !this.muted && this.state === "listening") this.startListeningTurn();
        }, 950);
      } else {
        this.setState("muted");
      }
    } finally {
      if (this.activeTurnAbort === turnAbort) this.activeTurnAbort = null;
    }
  }

  async synthesizeExpressiveVoice(taggedText, { fastMode = false } = {}) {
    const base = resolveCallApiBase();
    const urls = base
      ? [`${base}/api/tts`, "https://streampix.jhonnathan-dev1.workers.dev/api/tts"]
      : ["/api/tts", "https://streampix.jhonnathan-dev1.workers.dev/api/tts"];
    const uniqueUrls = [...new Set(urls)];
    const payload = JSON.stringify({
      text: taggedText.slice(0, fastMode ? 420 : 1200),
      voice: this.voiceId || "clara",
      expressive: !fastMode,
      fastMode: Boolean(fastMode),
      realisticOnly: true,
      speed: fastMode ? 1.06 : 1.02
    });
    const maxRounds = fastMode ? 1 : 2;
    for (let round = 0; round < maxRounds; round++) {
      for (const url of uniqueUrls) {
        try {
          const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
          const tmr = ctrl && fastMode ? setTimeout(() => ctrl.abort(), 2400) : null;
          const res = await fetch(url, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: payload,
            ...(ctrl ? { signal: ctrl.signal } : {})
          });
          if (tmr) clearTimeout(tmr);
          if (!res.ok) continue;
          const ct = String(res.headers.get("content-type") || "");
          if (!ct.includes("audio")) continue;
          const arrayBuffer = await res.arrayBuffer();
          if (arrayBuffer && arrayBuffer.byteLength > 1000) {
            return { arrayBuffer, contentType: ct };
          }
        } catch {}
      }
      if (round === 0 && maxRounds > 1) await new Promise((r) => setTimeout(r, 750));
    }
    return null;
  }

  stopAiPlayback() {
    if (this.ttsSourceNode) {
      try { this.ttsSourceNode.onended = null; this.ttsSourceNode.stop(); } catch {}
      try { this.ttsSourceNode.disconnect(); } catch {}
      this.ttsSourceNode = null;
    }
    if (this.ttsAudioEl) {
      try { this.ttsAudioEl.pause(); this.ttsAudioEl.src = ""; } catch {}
      this.ttsAudioEl = null;
    }
    if (this.ttsObjectUrl) {
      try { URL.revokeObjectURL(this.ttsObjectUrl); } catch {}
      this.ttsObjectUrl = null;
    }
    try { window.speechSynthesis?.cancel(); } catch {}
  }

  async playAiAudioWithCaption(audioResult, spokenDisplay, genId) {
    // Mutex global: silencia qualquer áudio do Chat AI antes de falar na Call AI
    window.__SP_AUDIO_SPEAK_SEQ__ = (window.__SP_AUDIO_SPEAK_SEQ__ || 0) + 1;
    try { window.StreamPixMusicGen?.audioPlayer?.stop?.(); } catch {}
    this.stopAiPlayback();

    // Caminho 1 (Preferencial): playbackCtx dedicado separado do microfone → evita conflito de áudio no Firefox/Windows + espectro real-time 60fps
    const playCtx = this.playbackCtx || this.audioCtx;
    if (audioResult?.arrayBuffer && playCtx) {
      try {
        if (playCtx.state === "suspended") await playCtx.resume().catch(() => {});
        if (playCtx.state === "running") {
          const decoded = await playCtx.decodeAudioData(audioResult.arrayBuffer.slice(0));
          if (!this.active || genId !== this.turnGenerationId) return;

          const source = playCtx.createBufferSource();
          source.buffer = decoded;
          this.ttsAnalyser = playCtx.createAnalyser();
          this.ttsAnalyser.fftSize = 256;
          this.ttsAnalyser.smoothingTimeConstant = 0.72;
          this.ttsData = new Uint8Array(this.ttsAnalyser.frequencyBinCount);
          source.connect(this.ttsAnalyser);
          this.ttsAnalyser.connect(playCtx.destination);
          this.ttsSourceNode = source;

          const durationMs = Math.max(900, Math.round((decoded.duration || 3) * 1000));
          this.startLiveTwoLineCaption(spokenDisplay, durationMs);

          await new Promise((resolve) => {
            const safetyTimer = setTimeout(resolve, durationMs + 2500);
            source.onended = () => { clearTimeout(safetyTimer); resolve(); };
            source.start(0);
          });
          this.ttsSourceNode = null;
          return;
        }
      } catch {}
    }

    // Caminho 2: elemento <audio> pré-desbloqueado no gesto de clique (imune a bloqueio de autoplay no Firefox/Safari)
    if (audioResult?.arrayBuffer) {
      try {
        const blob = new Blob([audioResult.arrayBuffer], { type: audioResult.contentType || "audio/wav" });
        this.ttsObjectUrl = URL.createObjectURL(blob);
        const audio = this.unlockedAudioEl || new Audio();
        audio.muted = false;
        audio.volume = 1.0;
        audio.src = this.ttsObjectUrl;
        this.ttsAudioEl = audio;
        let captionStarted = false;
        const played = await new Promise((resolve) => {
          const onMeta = () => {
            if (captionStarted) return;
            captionStarted = true;
            const durMs = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration * 1000 : spokenDisplay.length * 64;
            this.startLiveTwoLineCaption(spokenDisplay, durMs);
          };
          const cleanup = (ok) => {
            audio.removeEventListener("loadedmetadata", onMeta);
            audio.removeEventListener("ended", onEnded);
            audio.removeEventListener("error", onError);
            resolve(ok);
          };
          const onEnded = () => cleanup(true);
          const onError = () => cleanup(false);
          audio.addEventListener("loadedmetadata", onMeta, { once: true });
          audio.addEventListener("ended", onEnded, { once: true });
          audio.addEventListener("error", onError, { once: true });
          audio.play().then(() => {
            if (!captionStarted) {
              captionStarted = true;
              this.startLiveTwoLineCaption(spokenDisplay, spokenDisplay.length * 64);
            }
          }).catch(() => cleanup(false));
        });
        this.stopAiPlayback();
        if (played) return;
      } catch {}
    }

    // NUNCA usa window.speechSynthesis (TTS padrão robótico do sistema): exige estritamente a voz realista do servidor.
    // Se a rede estiver totalmente offline, exibe apenas a legenda sincronizada com aviso sutil.
    this.setState("speaking", "Voz realista temporariamente indisponível · exibindo legenda");
    const estMs = Math.min(7000, Math.max(2200, spokenDisplay.length * 58));
    this.startLiveTwoLineCaption(spokenDisplay, estMs);
    await new Promise((r) => setTimeout(r, estMs));
  }

  // ========================================================================
  // VAD DINÂMICO, CANCEL-ON-SPEECH, BARGE-IN AO VIVO & ORBE MOTION GRAPHICS
  // ========================================================================
  _readMicRms() {
    if (!this.micAnalyser || !this.micData || this.muted) return 0;
    this.micAnalyser.getByteTimeDomainData(this.micData);
    let sq = 0;
    for (let i = 0; i < this.micData.length; i++) {
      const v = (this.micData[i] - 128) / 128;
      sq += v * v;
    }
    return Math.sqrt(sq / this.micData.length);
  }

  sampleAudioLevel() {
    const now = performance.now();

    // 1. Durante a fala da IA: NÃO interrompe por ruído RMS bruto!
    // Interrupção (barge-in) só acontece via SpeechRecognition em startStopCommandListener() ao detectar fala real ou comando de parada.
    if (this.state === "speaking") {
      this.bargeInCandidateAt = 0;
      if (this.ttsAnalyser && this.ttsData && this.ttsSourceNode) {
        this.ttsAnalyser.getByteFrequencyData(this.ttsData);
        let sum = 0;
        const bins = Math.min(48, this.ttsData.length);
        for (let i = 1; i < bins; i++) sum += this.ttsData[i];
        return Math.min(1, (sum / (bins * 255)) * 2.15);
      }
      return 0.28 + Math.abs(Math.sin(this.orbTime * 4.8) * Math.cos(this.orbTime * 2.1)) * 0.42;
    }

    // 2. Durante envio/processamento ('thinking'): exige fala bem acima do ruído ambiente (evita cancelar por barulho)
    if (this.state === "thinking") {
      if (!this.muted && this.micAnalyser && this.micData) {
        const micRms = this._readMicRms();
        const resumeThreshold = Math.max(0.078, this.noiseFloor * 6.5);
        if (micRms > resumeThreshold) {
          if (!this.bargeInCandidateAt) this.bargeInCandidateAt = now;
          if ((now - this.bargeInCandidateAt) >= BARGE_IN_SUSTAINED_MS) {
            this.bargeInCandidateAt = 0;
            this.cancelPendingSendAndResumeSpeech();
            return Math.min(1, micRms * 5.5);
          }
        } else {
          this.bargeInCandidateAt = 0;
        }
      }
      return 0.16 + 0.08 * Math.sin(this.orbTime * 3.1);
    }

    // 3. Ouvindo com VAD dinâmico (~0.5s) + disparo imediato se não houver nova fala transcrita
    if (this.state === "listening" && !this.muted && this.micAnalyser && this.micData) {
      if (now < this.echoGuardUntil) return 0.02;
      const rms = this._readMicRms();
      if (rms < this.noiseFloor * 1.45) {
        this.noiseFloor = Math.max(0.002, Math.min(0.03, this.noiseFloor * 0.94 + rms * 0.06));
      }
      const startThreshold = Math.max(0.011, this.noiseFloor * 2.4);
      const holdThreshold = Math.max(0.007, this.noiseFloor * 1.6);
      const activeThreshold = this.hasSpokenInTurn ? holdThreshold : startThreshold;
      const hasLiveTranscript = Boolean(this.finalTranscriptParts.length || this.interimTranscript.trim());

      if (rms > activeThreshold) {
        if (!this.hasSpokenInTurn) {
          if (!this.speechCandidateAt) this.speechCandidateAt = now;
          if ((now - this.speechCandidateAt) >= SUSTAINED_SPEECH_MS) {
            this.hasSpokenInTurn = true;
            this.speechDetectedAt = this.speechCandidateAt;
            this.promotePreRollIntoTurn();
            this.onSpeechStartedForVision();
            this.syncActionPill();
          }
        }
        if (this.hasSpokenInTurn) {
          this.lastSpeechAt = now;
          this.lastSpeechSampleEnd = this.turnPcmSamples;
          this.silenceProgress = 0;
          this.postCaptureMarks = [false, false];
          this.turnPostFrames = [];
          if (this.stateLabel) this.stateLabel.textContent = this.screenSharing ? "Tela observada · ouvindo você…" : "Ouvindo você…";
        }
      } else {
        this.speechCandidateAt = 0;
        if (this.hasSpokenInTurn && this.lastSpeechAt > 0) {
          const silentMs = now - this.lastSpeechAt;
          const targetHoldMs = this.computeDynamicSilenceMs();
          this.silenceProgress = Math.min(1, silentMs / targetHoldMs);
          this.maybeCapturePostSpeechFrames(silentMs);
          if (silentMs >= 220 && hasLiveTranscript && this.stateLabel) {
            this.stateLabel.textContent = "Enviando…";
          }
          if (silentMs >= targetHoldMs) {
            this.lastSpeechAt = 0;
            this.silenceProgress = 1;
            void this.commitCurrentTurn();
          }
        }
      }

      // Se já existe fala transcrita, mas não surgiu nenhuma palavra nova há ~0.52s (mesmo com ruído de fundo mantendo RMS alto), envia imediatamente!
      if (this.hasSpokenInTurn && hasLiveTranscript && this.lastTranscriptAt > 0) {
        const transcriptIdleMs = now - this.lastTranscriptAt;
        if (transcriptIdleMs >= TRANSCRIPT_IDLE_COMMIT_MS) {
          this.lastSpeechAt = 0;
          this.silenceProgress = 1;
          void this.commitCurrentTurn();
          return 0.08;
        }
      }

      // Se ruído contínuo disparou VAD sem nenhuma transcrição por > 1.1s, descarta silenciosamente
      if (this.hasSpokenInTurn && !hasLiveTranscript && this.recognitionSupported && this.speechDetectedAt > 0) {
        const noTextElapsed = now - this.speechDetectedAt;
        if (noTextElapsed >= 1100 && (!this.lastSpeechAt || (now - this.lastSpeechAt) >= NO_TRANSCRIPT_DISCARD_MS)) {
          this.resetTurnBuffers();
          if (this.stateLabel) this.stateLabel.textContent = this.screenSharing ? "Tela observada · ouvindo você…" : "Ouvindo você…";
          return 0.02;
        }
      }

      return Math.min(1, Math.max(0, (rms - this.noiseFloor * 0.85) * 6.5));
    }

    if (this.state === "listening" && !this.muted && this.hasSpokenInTurn && this.lastSpeechAt > 0) {
      const silentMs = now - this.lastSpeechAt;
      const targetHoldMs = this.computeDynamicSilenceMs();
      this.silenceProgress = Math.min(1, silentMs / targetHoldMs);
      this.maybeCapturePostSpeechFrames(silentMs);
      if (silentMs >= targetHoldMs) {
        this.lastSpeechAt = 0;
        this.silenceProgress = 1;
        void this.commitCurrentTurn();
      }
      return 0.06;
    }

    return 0;
  }

  // ===================== LIVE CO-HOST (DETECÇÃO DE LIVE + CHAT AO VIVO) =====================
  getLiveContextSnapshot() {
    if (!this.liveState?.isLive) return null;
    return {
      isLive: true,
      channel: this.liveState.channel || "",
      videoId: this.liveState.videoId || null,
      title: this.liveState.title || "",
      viewers: Number(this.liveState.viewers) || 0,
      recentChat: (this.liveChatMessages || []).slice(-15).map((m) => ({
        author: m.author,
        text: m.text,
        superChat: m.superChat || null,
        isModerator: Boolean(m.isModerator),
        isMember: Boolean(m.isMember)
      }))
    };
  }

  stopLiveMonitor() {
    if (this.liveStatusTimer) { clearInterval(this.liveStatusTimer); this.liveStatusTimer = null; }
    if (this.liveChatTimer) { clearTimeout(this.liveChatTimer); this.liveChatTimer = null; }
  }

  async startLiveMonitor(customChannel = "") {
    this.stopLiveMonitor();
    const hostChannel = window.StreamPixCallAIHost?.getLiveChannelCandidate?.() || "";
    const saved = (() => { try { return localStorage.getItem("streampix-call-live-channel-v1") || ""; } catch { return ""; } })();
    const target = String(customChannel || saved || hostChannel || "").trim();
    if (!target) {
      if (this.liveStatusText) this.liveStatusText.textContent = "Conecte um canal YouTube no Perfil ou cole o @handle acima.";
      return;
    }
    this.liveState.channel = target;
    this.liveState.continuation = null;
    if (this.liveChannelInput && this.liveChannelInput.value !== target) this.liveChannelInput.value = target;
    await this.pollLiveStatus();
    if (!this.active) return;
    this.liveStatusTimer = setInterval(() => {
      if (this.active) void this.pollLiveStatus();
    }, 25000);
  }

  async pollLiveStatus() {
    const channel = this.liveState?.channel;
    if (!channel) return;
    const workerBase = "https://streampix.jhonnathan-dev1.workers.dev";
    const bases = location.hostname === "streampix.jhonnathan-dev1.workers.dev" ? [""] : ["", workerBase];
    let data = null;
    for (const base of bases) {
      try {
        const res = await fetch(`${base}/api/youtube/live-status?channel=${encodeURIComponent(channel)}`, { signal: AbortSignal.timeout(7000) });
        if (!res.ok) continue;
        const json = await res.json().catch(() => null);
        if (json?.ok) { data = json; break; }
      } catch {}
    }
    if (!data || !this.active) return;
    const wasLive = Boolean(this.liveState.isLive);
    this.liveState.isLive = Boolean(data.isLive && data.videoId);
    this.liveState.videoId = data.videoId || null;
    if (data.liveChatId) this.liveState.liveChatId = data.liveChatId;
    this.liveState.title = data.title || "";
    this.liveState.viewers = Number(data.concurrentViewers) || 0;

    if (this.liveBtn) this.liveBtn.classList.toggle("is-live", this.liveState.isLive);
    if (this.liveBtnLabel) {
      this.liveBtnLabel.textContent = this.liveState.isLive
        ? `AO VIVO${this.liveState.viewers ? ` · ${this.liveState.viewers}` : ""}`
        : "Live Chat";
    }
    if (this.liveStatusText) {
      this.liveStatusText.textContent = this.liveState.isLive
        ? `AO VIVO · ${this.liveState.title || channel}${this.liveState.viewers ? ` (${this.liveState.viewers} assistindo)` : ""}`
        : `Offline no momento (${channel}) · monitorando…`;
    }

    if (this.liveState.isLive && (!wasLive || !this.liveChatTimer)) {
      this.liveState.continuation = null;
      void this.pollLiveChatLoop();
    } else if (!this.liveState.isLive && this.liveChatTimer) {
      clearTimeout(this.liveChatTimer);
      this.liveChatTimer = null;
    }
  }

  async pollLiveChatLoop() {
    if (!this.active || !this.liveState?.isLive || !this.liveState?.videoId) return;
    const workerBase = "https://streampix.jhonnathan-dev1.workers.dev";
    const bases = location.hostname === "streampix.jhonnathan-dev1.workers.dev" ? [""] : ["", workerBase];
    let payload = null;
    const qs = new URLSearchParams({
      videoId: this.liveState.videoId,
      ...(this.liveState.liveChatId ? { liveChatId: this.liveState.liveChatId } : {}),
      ...(this.liveState.continuation ? { continuation: this.liveState.continuation } : {})
    }).toString();

    for (const base of bases) {
      try {
        const res = await fetch(`${base}/api/youtube/live-chat?${qs}`, { signal: AbortSignal.timeout(7500) });
        if (!res.ok) continue;
        const json = await res.json().catch(() => null);
        if (json?.ok) { payload = json; break; }
      } catch {}
    }

    if (!this.active) return;
    let nextDelay = 6000;
    if (payload) {
      if (payload.liveChatId) this.liveState.liveChatId = payload.liveChatId;
      if (payload.concurrentViewers) this.liveState.viewers = Number(payload.concurrentViewers) || this.liveState.viewers;
      if (payload.nextContinuation) this.liveState.continuation = payload.nextContinuation;
      if (Number.isFinite(payload.pollingIntervalMs)) nextDelay = Math.max(4500, Math.min(12000, payload.pollingIntervalMs));
      const incoming = Array.isArray(payload.messages) ? payload.messages : [];
      const fresh = [];
      for (const msg of incoming) {
        if (!msg?.id || this.liveSeenIds.has(msg.id)) continue;
        this.liveSeenIds.add(msg.id);
        fresh.push(msg);
        this.liveChatMessages.push(msg);
      }
      if (this.liveChatMessages.length > 50) this.liveChatMessages = this.liveChatMessages.slice(-50);
      if (this.liveSeenIds.size > 300) {
        const arr = [...this.liveSeenIds].slice(-150);
        this.liveSeenIds = new Set(arr);
      }
      if (fresh.length) {
        this.renderLiveChatFeed();
        void this.maybeAutoInteractWithLiveChat(fresh);
      }
    }

    if (this.active && this.liveState?.isLive) {
      this.liveChatTimer = setTimeout(() => void this.pollLiveChatLoop(), nextDelay);
    }
  }

  renderLiveChatFeed() {
    if (!this.liveFeedEl) return;
    if (!this.liveChatMessages.length) {
      this.liveFeedEl.innerHTML = `<p class="sp-call-live-empty">Live conectada! Aguardando novas mensagens no chat…</p>`;
      return;
    }
    this.liveFeedEl.replaceChildren();
    this.liveChatMessages.slice(-25).forEach((m) => {
      const row = document.createElement("div");
      row.className = `sp-call-live-msg${m.superChat ? " is-super" : ""}${m.isAiReply ? " is-ai" : ""}`;
      const badge = m.superChat ? `<span class="sp-live-badge is-super">${m.superChat}</span>` : m.isModerator ? `<span class="sp-live-badge is-mod">MOD</span>` : m.isMember ? `<span class="sp-live-badge is-mem">MEMBRO</span>` : "";
      const head = document.createElement("div");
      head.className = "sp-call-live-msg-head";
      head.innerHTML = `<strong>${String(m.author || "Viewer").replace(/</g, "&lt;")}</strong>${badge}`;
      const body = document.createElement("p");
      body.textContent = m.text || "";
      row.append(head, body);
      if (!m.isAiReply) {
        const replyBtn = document.createElement("button");
        replyBtn.type = "button";
        replyBtn.className = "sp-call-live-reply-btn";
        replyBtn.textContent = "Interagir";
        replyBtn.addEventListener("click", () => void this.triggerLiveChatInteraction(m));
        row.append(replyBtn);
      }
      this.liveFeedEl.append(row);
    });
    this.liveFeedEl.scrollTop = this.liveFeedEl.scrollHeight;
  }

  async maybeAutoInteractWithLiveChat(freshMessages) {
    if (!this.liveAutoInteract || !this.active) return;
    if (this.isProcessingTurn || this.isSpeaking || this.userSpeaking) return;
    const now = Date.now();
    if (now - this.liveLastAutoReplyAt < 18000) return;

    // Prioriza Super Chat, menção à IA/StreamPix ou perguntas diretas
    const candidate = freshMessages.find((m) => m.superChat)
      || freshMessages.find((m) => /\b(ia|streampix|bot|intelig[eê]ncia|assistente)\b|\?/i.test(String(m.text || "")))
      || (freshMessages.length >= 2 ? freshMessages[freshMessages.length - 1] : null);
    if (!candidate || candidate.isOwner) return;
    await this.triggerLiveChatInteraction(candidate);
  }

  async triggerLiveChatInteraction(chatMsg) {
    if (!this.active || !chatMsg || this.isProcessingTurn || this.isSpeaking || this.userSpeaking) return;
    this.liveLastAutoReplyAt = Date.now();
    const prompt = `[CHAT AO VIVO DA LIVE] O espectador "${chatMsg.author}"${chatMsg.superChat ? ` (enviou Super Chat ${chatMsg.superChat})` : ""} escreveu no chat: "${chatMsg.text}". Interaja diretamente com ${chatMsg.author} pelo nome em 1 a 2 frases curtas, carismáticas e naturais como co-host da live (enquanto continua acompanhando o criador).`;
    this.liveChatMessages.push({
      id: `ai_${Date.now()}`,
      author: "StreamPix AI (Co-Host)",
      text: `Respondendo @${chatMsg.author} por voz…`,
      isAiReply: true
    });
    this.renderLiveChatFeed();
    await this.processUserTurn(prompt, null, []);
  }

  startOrbLoop() {
    this.lastFrameTs = performance.now();
    const render = (ts) => {
      if (!this.active) return;
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastFrameTs) / 1000));
      this.lastFrameTs = ts;

      const rawLevel = this.sampleAudioLevel();
      this.smoothLevel += (rawLevel - this.smoothLevel) * Math.min(1, dt * 11);

      const speedMult = this.aiControllingScreen
        ? 1.9
        : this.state === "speaking"
          ? 1.35 + this.smoothLevel * 1.25
          : this.state === "thinking"
            ? 1.65
            : 0.65 + this.smoothLevel * 0.85;
      this.orbTime += dt * speedMult;

      const targetScale = this.state === "speaking"
        ? 1.0 + this.smoothLevel * 0.09
        : this.state === "listening"
          ? 1.0 + this.smoothLevel * 0.075
          : this.state === "thinking" || this.aiControllingScreen
            ? 1.0 + Math.sin(this.orbTime * 2.3) * 0.028
            : 0.98;
      this.smoothScale += (targetScale - this.smoothScale) * Math.min(1, dt * 9);

      const targetGlow = this.aiControllingScreen
        ? 0.82
        : this.state === "speaking"
          ? 0.56 + this.smoothLevel * 0.44
          : this.state === "listening"
            ? 0.28 + this.smoothLevel * 0.42
            : this.state === "thinking"
              ? 0.46
              : 0.14;
      this.smoothGlow += (targetGlow - this.smoothGlow) * Math.min(1, dt * 8);

      if (this.compact && this.miniCanvas && this.miniCtx) {
        this.drawOrbIntoCanvas(this.miniCanvas, this.miniCtx, true);
      } else if (this.canvas && this.ctx && !this.cardMorphOpen) {
        this.drawOrbIntoCanvas(this.canvas, this.ctx, false);
      } else if (this.cardMorphOpen && this.cardMorphEl) {
        this.cardMorphEl.style.setProperty("--sp-speech-energy", Math.min(1, Math.max(0.08, this.smoothLevel)).toFixed(3));
      }
      this.rafId = requestAnimationFrame(render);
    };
    this.rafId = requestAnimationFrame(render);
  }

  // Motor 2D ChatGPT-style Sky & Cloud Fluid Orb (GPU WebGL Shader + Fallback 2D orgânico)
  ensureChatGptCloudRenderer() {
    if (this._cloudGlInit) return this._cloudGl;
    this._cloudGlInit = true;
    try {
      const off = document.createElement("canvas");
      off.width = 360;
      off.height = 360;
      const gl = off.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: false, preserveDrawingBuffer: true })
        || off.getContext("experimental-webgl", { alpha: true, antialias: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
      if (!gl) return null;

      const vsSrc = `
        attribute vec2 aPos;
        varying vec2 vUv;
        void main() {
          vUv = aPos * 0.5 + 0.5;
          gl_Position = vec4(aPos, 0.0, 1.0);
        }
      `;
      const fsSrc = `
        precision highp float;
        varying vec2 vUv;
        uniform float uTime;
        uniform float uLevel;
        uniform float uMode; // 0=listening, 1=thinking, 2=speaking, 3=controlling

        float hash(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float amp = 0.56;
          mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
          // 3 oitavas amplas e super macias para gradiente borrado/cremoso sem granulação
          for (int i = 0; i < 3; i++) {
            v += amp * noise(p);
            p = rot * p * 1.62 + vec2(1.7, 9.2);
            amp *= 0.44;
          }
          return v;
        }

        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float dist = length(p);
          // Círculo 2D puro e nítido (zero sombra/reflexo 3D!)
          float alpha = smoothstep(0.992, 0.966, dist);
          if (alpha <= 0.001) {
            gl_FragColor = vec4(0.0);
            return;
          }

          float t = uTime * 0.24;
          float voice = clamp(uLevel, 0.0, 1.0);

          // Rotação suave orgânica + nuvens amplas bem borradas estilo ChatGPT
          float ang = t * 0.26 + sin(t * 0.38) * 0.36;
          mat2 spin = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
          vec2 uv = spin * p * (0.82 - voice * 0.08);

          // Domain warping largo e macio (sem bordas afiadas)
          vec2 q = vec2(
            fbm(uv + vec2(t * 0.42, -t * 0.28)),
            fbm(uv + vec2(-t * 0.34 + 3.1, t * 0.40 + 1.4))
          );

          vec2 r = vec2(
            fbm(uv + 1.35 * q + vec2(1.4, 6.2) + vec2(t * 0.36, -t * 0.44 * (1.0 + voice * 1.15))),
            fbm(uv + 1.35 * q + vec2(5.3, 2.1) + vec2(-t * 0.38, t * 0.32))
          );

          float f = fbm(uv + 1.15 * r);

          // Transição ultra-borrada e nebulosa entre o céu azul e as nuvens brancas
          float cloudBias = smoothstep(0.85, -0.85, p.y + sin(p.x * 1.5 + t * 1.25) * (0.26 + voice * 0.20));
          float cloudField = clamp(f * 0.68 + cloudBias * 0.54 + length(q) * 0.14 - 0.22 + voice * 0.10, 0.0, 1.0);

          // Curvas longas e cremosas para aspecto difuso/borrado
          float softMix  = smoothstep(0.06, 0.84, cloudField);
          float cloudMix = smoothstep(0.24, 0.94, cloudField);
          float brightCore = smoothstep(0.54, 0.99, cloudField);

          vec3 skyDeep   = uMode > 2.5 ? vec3(0.08, 0.55, 0.97) : vec3(0.18, 0.45, 0.99);
          vec3 skyMid    = uMode > 2.5 ? vec3(0.32, 0.79, 1.00) : vec3(0.35, 0.61, 1.00);
          vec3 cloudSoft = vec3(0.79, 0.89, 1.00);
          vec3 cloudPure = vec3(0.985, 0.995, 1.00);

          vec3 sky = mix(skyDeep, skyMid, clamp(vUv.y * 0.65 + f * 0.45, 0.0, 1.0));
          vec3 col = mix(sky, cloudSoft, softMix * 0.85);
          col = mix(col, cloudPure, cloudMix * 0.90);
          col = mix(col, vec3(1.0), brightCore * (0.42 + voice * 0.22));

          gl_FragColor = vec4(col, alpha);
        }
      `;

      const compile = (type, src) => {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          gl.deleteShader(sh);
          return null;
        }
        return sh;
      };
      const vs = compile(gl.VERTEX_SHADER, vsSrc);
      const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
      if (!vs || !fs) return null;

      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(prog, "aPos");
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      gl.useProgram(prog);
      gl.viewport(0, 0, off.width, off.height);
      gl.clearColor(0, 0, 0, 0);

      this._cloudGl = {
        canvas: off,
        gl,
        uTime: gl.getUniformLocation(prog, "uTime"),
        uLevel: gl.getUniformLocation(prog, "uLevel"),
        uMode: gl.getUniformLocation(prog, "uMode")
      };
      return this._cloudGl;
    } catch {
      this._cloudGl = null;
      return null;
    }
  }

  // Fallback 2D puro (quando WebGL não está disponível) mantendo o mesmo visual ChatGPT 2D sem 3D
  drawChatGptCloudFallback2D(ctx, cx, cy, r, t, lvl) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    // Base céu azul 2D limpo (sem sombreamento 3D)
    const sky = ctx.createLinearGradient(cx - r * 0.4, cy - r, cx + r * 0.4, cy + r);
    if (this.aiControllingScreen) {
      sky.addColorStop(0, "#0ea5e9");
      sky.addColorStop(0.55, "#38bdf8");
      sky.addColorStop(1, "#bae6fd");
    } else {
      sky.addColorStop(0, "#246BFF");
      sky.addColorStop(0.52, "#4689FF");
      sky.addColorStop(1, "#8FC0FF");
    }
    ctx.fillStyle = sky;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

    // Massas de nuvens brancas 2D orgânicas que ondulam suavemente pelo círculo
    const clouds = [
      {
        x: cx + Math.cos(t * 0.48) * r * 0.34,
        y: cy + r * (0.48 - lvl * 0.20) + Math.sin(t * 0.62) * r * 0.16,
        rad: r * (0.92 + lvl * 0.14),
        c0: "rgba(255, 255, 255, 0.96)",
        c1: "rgba(224, 238, 255, 0.62)",
        c2: "rgba(180, 212, 255, 0)"
      },
      {
        x: cx - Math.sin(t * 0.56 + 1.4) * r * 0.46,
        y: cy + r * 0.24 + Math.cos(t * 0.44 + 0.8) * r * 0.34,
        rad: r * (0.82 + lvl * 0.12),
        c0: "rgba(255, 255, 255, 0.92)",
        c1: "rgba(232, 243, 255, 0.48)",
        c2: "rgba(232, 243, 255, 0)"
      },
      {
        x: cx + Math.sin(t * 0.40 + 2.7) * r * 0.42,
        y: cy - Math.cos(t * 0.36 + 1.1) * r * 0.32,
        rad: r * (0.76 + lvl * 0.10),
        c0: "rgba(244, 249, 255, 0.85)",
        c1: "rgba(191, 219, 254, 0.35)",
        c2: "rgba(191, 219, 254, 0)"
      },
      {
        x: cx + Math.cos(t * 0.72 + 4.1) * r * 0.28,
        y: cy + r * (0.12 - lvl * 0.18) + Math.sin(t * 0.82) * r * 0.24,
        rad: r * (0.64 + lvl * 0.16),
        c0: "rgba(255, 255, 255, 0.90)",
        c1: "rgba(240, 247, 255, 0.36)",
        c2: "rgba(240, 247, 255, 0)"
      },
      // Bolsão de céu azul para criar contraste fluido estilo nuvem rasgando o azul
      {
        x: cx - Math.cos(t * 0.52 + 0.4) * r * 0.44,
        y: cy - r * 0.38 + Math.sin(t * 0.46) * r * 0.22,
        rad: r * 0.72,
        c0: this.aiControllingScreen ? "rgba(14, 165, 233, 0.72)" : "rgba(35, 107, 255, 0.78)",
        c1: "rgba(59, 130, 246, 0.22)",
        c2: "rgba(59, 130, 246, 0)"
      }
    ];

    for (const c of clouds) {
      const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.rad);
      g.addColorStop(0, c.c0);
      g.addColorStop(0.55, c.c1);
      g.addColorStop(1, c.c2);
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }

    ctx.restore();
  }

  // Orbe 2D minimalista & premium inspirado no ChatGPT Advanced Voice Mode:
  // Renderizado 100% em Canvas 2D nativo (nunca fica invisível no Firefox/Safari/Mobile!)
  drawOrbIntoCanvas(canvas, ctx, isMini = false) {
    const targetSide = isMini ? 168 : 480;
    if (canvas.width !== targetSide || canvas.height !== targetSide) {
      canvas.width = targetSide;
      canvas.height = targetSide;
    }

    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const t = this.orbTime;
    const lvl = this.smoothLevel;
    const baseR = isMini ? w * 0.46 : w * 0.43;
    const liveR = baseR * (0.965 + (this.smoothScale - 0.965) * 0.78);

    ctx.clearRect(0, 0, w, h);
    this.drawChatGptCloudFallback2D(ctx, cx, cy, liveR, t, lvl);

    // Arco hairline ultra-sutil de envio dinâmico ao concluir frase
    if (this.state === "listening" && this.silenceProgress > 0.10 && this.silenceProgress < 1) {
      ctx.save();
      ctx.strokeStyle = "rgba(147, 197, 253, 0.85)";
      ctx.lineWidth = isMini ? 3 : 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx, cy, liveR + (isMini ? 4 : 9), -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.silenceProgress);
      ctx.stroke();
      ctx.restore();
    }

    if (isMini) {
      canvas.style.transform = `scale(${this.smoothScale.toFixed(4)})`;
    } else {
      const isSmartphone = typeof window !== "undefined" && window.innerWidth <= 760;
      if (!isSmartphone && this.ambientEl) {
        this.ambientEl.style.setProperty("--call-glow-alpha", (0.03 + this.smoothGlow * 0.06).toFixed(4));
      }
    }
  }
}

const callAiInstance = new StreamPixCallAiEngine();
window.StreamPixCallAI = callAiInstance;
export default callAiInstance;
