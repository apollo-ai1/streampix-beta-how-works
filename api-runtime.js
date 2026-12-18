// StreamPix Dual-Backend API Runtime (Hostinger PHP+MySQL -> Cloudflare Worker+D1 automatic failover)
(function () {
  if (window.__STREAMPIX_API_RUNTIME__) return;
  window.__STREAMPIX_API_RUNTIME__ = true;

  const REMOTE_WORKER = "https://streampix.jhonnathan-dev1.workers.dev";
  const host = String(location.hostname || "").toLowerCase();
  const isNativeHost = host === "localhost" || host === "127.0.0.1" || host === "streampix.investechsoftwares.com" || host === "streampix.jhonnathan-dev1.workers.dev";
  const nativeFetch = window.fetch.bind(window);
  const MODE_CACHE_KEY = "streampix-api-mode-v1";

  let resolvedMode = isNativeHost ? "native" : "auto";
  if (isNativeHost) {
    try { sessionStorage.removeItem(MODE_CACHE_KEY); } catch {}
  } else {
    try {
      const cached = sessionStorage.getItem(MODE_CACHE_KEY);
      if (cached === "same-origin" || cached === "worker") resolvedMode = cached;
    } catch {}
  }

  function rememberMode(mode) {
    resolvedMode = mode;
    try { sessionStorage.setItem(MODE_CACHE_KEY, mode); } catch {}
  }

  function fetchWithFastTimeout(url, init, timeoutMs = 3400) {
    if (init?.signal || typeof AbortController === "undefined") {
      return nativeFetch(url, init);
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    return nativeFetch(url, { ...init, signal: ctrl.signal }).finally(() => clearTimeout(timer));
  }

  function mirrorAuthHeader(init) {
    if (!init || !init.headers) return init;
    const headers = new Headers(init.headers);
    const auth = headers.get("authorization") || "";
    const spxTok = headers.get("x-streampix-token") || "";
    if (auth && !spxTok) {
      headers.set("x-streampix-token", auth.replace(/^Bearer\s+/i, "").trim());
    } else if (spxTok && !auth) {
      headers.set("authorization", `Bearer ${spxTok}`);
    }
    return { ...init, headers };
  }

  function extractApiPath(input) {
    const raw = typeof input === "string" ? input : (input instanceof Request ? input.url : "");
    if (!raw) return null;
    if (raw.startsWith("/api/")) return raw;
    try {
      const u = new URL(raw, location.origin);
      const isSameOriginApi = u.origin === location.origin && u.pathname.startsWith("/api/");
      const isRemoteWorkerApi = u.origin === REMOTE_WORKER && u.pathname.startsWith("/api/");
      if (isSameOriginApi || isRemoteWorkerApi) {
        return `${u.pathname}${u.search}`;
      }
    } catch {}
    return null;
  }

  function isValidApiResponse(res) {
    if (!res) return false;
    const ct = String(res.headers.get("content-type") || "").toLowerCase();
    if (ct.includes("text/html")) return false;
    if (res.status >= 500) return false;
    if ((res.status === 404 || res.status === 403) && !ct.includes("application/json")) return false;
    return true;
  }

  window.fetch = async function streamPixFetch(input, init) {
    const apiPath = extractApiPath(input);
    if (!apiPath) {
      return nativeFetch(input, init);
    }

    const safeInit = mirrorAuthHeader(init);
    if (isNativeHost) {
      return nativeFetch(apiPath, safeInit);
    }

    const isSlowEndpoint = /\/api\/(payments|donate|ai-chat|tts|youtube|work-with-us)/i.test(apiPath);
    const localTimeoutMs = isSlowEndpoint ? 20000 : 5000;
    const workerTimeoutMs = isSlowEndpoint ? 20000 : 6000;

    if (resolvedMode === "worker") {
      try {
        const wRes = await fetchWithFastTimeout(`${REMOTE_WORKER}${apiPath}`, safeInit, workerTimeoutMs);
        if (wRes && wRes.status < 500) return wRes;
      } catch {}
      // Worker falhou (500/CORS/timeout): limpa cache e tenta same-origin
      try { sessionStorage.removeItem(MODE_CACHE_KEY); } catch {}
      resolvedMode = "auto";
    }

    // 1. Tenta o backend nativo na mesma origem (timeout amplo para PIX/IA/TTS, rápido para demais rotas)
    try {
      const localRes = await fetchWithFastTimeout(apiPath, safeInit, localTimeoutMs);
      if (isValidApiResponse(localRes)) {
        rememberMode("same-origin");
        return localRes;
      }
    } catch {}

    // 2. Fallback transparente para Cloudflare Worker + D1 (zero downtime mesmo sem PHP)
    try {
      const workerRes = await fetchWithFastTimeout(`${REMOTE_WORKER}${apiPath}`, safeInit, workerTimeoutMs);
      if (workerRes && workerRes.status < 500) {
        rememberMode("worker");
      }
      return workerRes;
    } catch {
      return new Response(JSON.stringify({ ok: false, error: "Serviço temporariamente indisponível." }), {
        status: 503,
        headers: { "content-type": "application/json" }
      });
    }
  };

  window.StreamPixAPI = {
    REMOTE_WORKER,
    getMode: () => resolvedMode,
    resetMode: () => { resolvedMode = isNativeHost ? "native" : "auto"; },
    fetch: window.fetch
  };
})();
