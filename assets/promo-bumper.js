// StreamPix Promo Bumper — desativado no lançamento (Lote 0: sem avisos de "STREAMPIX EM BREVE!" no OBS)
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
