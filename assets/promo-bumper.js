// StreamPix Promo Bumper — desativado no lançamento (Lote 0: sem avisos de "STREAMPIX EM BREVE!" no OBS)
export function formatCountdownMMSS(totalSeconds = 0) {
  const sec = Math.max(0, Math.floor(Number(totalSeconds || 0)));
  const m = String(Math.floor(sec / 60)).padStart(2, "0");
  const s = String(sec % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export class StreamPixPromoBumper {
  constructor() {}
  start() { return this; }
  stop() { return this; }
  triggerNow() { return this; }
  setConfig() { return this; }
  destroy() { return this; }
  static attach() { return new StreamPixPromoBumper(); }
}

if (typeof window !== "undefined") {
  window.StreamPixPromoBumper = StreamPixPromoBumper;
}

export default StreamPixPromoBumper;
