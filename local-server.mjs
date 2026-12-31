import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import worker from "./server.js";
import { getLocalDatabase } from "./servidor/db-adapter.mjs";
import {
  getYtDlpStatus,
  handleVideoInfo,
  handleVideoDownload,
  streamDownloadedFile
} from "./servidor/yt-video-api.mjs";
import {
  sendMinecraftRconCommands,
  buildMinecraftChatCommands
} from "./servidor/minecraft-rcon.mjs";

const mcBridgeQueues = new Map();
const DEV_LIVE_RELOAD = process.env.DEV_LIVE_RELOAD === "1";
const devSseClients = new Set();
const DEV_RELOAD_SNIPPET = `
<script>
(function(){
  if (window.__spDevLiveReload) return;
  window.__spDevLiveReload = true;
  var hadOpen = false;
  function connect() {
    try {
      var es = new EventSource("/__dev/events");
      es.onopen = function(){ if (hadOpen) location.reload(); hadOpen = true; };
      es.onmessage = function(ev){
        if (ev && ev.data && ev.data.indexOf("reload") !== -1) location.reload();
      };
      es.onerror = function(){ try { es.close(); } catch(e){} setTimeout(connect, 900); };
    } catch(e) { setTimeout(connect, 1500); }
  }
  connect();
})();
</script>
`;

const YTDLP_BIN_DIR = path.resolve(process.cwd(), "servidor", "bin");
const YTDLP_LOCAL_BIN = path.join(YTDLP_BIN_DIR, process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp");
const YTDLP_PUBLIC_KEY_URL = "https://github.com/apurb-coder/yt-video-api";

const PORT = Number(process.env.PORT || 3000);
const ROOT = process.cwd();
const localDB = getLocalDatabase();
const localEnv = {
  DB: localDB,
  DISCORD_SIGNUP_WEBHOOK: process.env.DISCORD_SIGNUP_WEBHOOK || "disabled"
};
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".flac": "audio/flac",
  ".webm": "audio/webm",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json"
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://localhost:${PORT}`);
    if (url.pathname === "/api/youtube/ytdlp-status" && req.method === "GET") {
      res.writeHead(200, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" });
      res.end(JSON.stringify({ ...getYtDlpStatus(), repoUrl: YTDLP_PUBLIC_KEY_URL }));
      return;
    }

    if (url.pathname === "/api/yt-video-api/video-info" && req.method === "GET") {
      const targetUrl = String(url.searchParams.get("url") || "").trim();
      try {
        const info = await handleVideoInfo(targetUrl);
        res.writeHead(200, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" });
        res.end(JSON.stringify(info));
      } catch (err) {
        res.writeHead(500, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" });
        res.end(JSON.stringify({ ok: false, error: String(err?.message || "Erro ao obter informações do vídeo.") }));
      }
      return;
    }

    if (url.pathname === "/api/yt-video-api/video-download" && req.method === "POST") {
      try {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
        const out = await handleVideoDownload(body?.url, { quality: body?.quality || "720p", format: body?.format || "mp4" });
        res.writeHead(200, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" });
        res.end(JSON.stringify(out));
      } catch (err) {
        res.writeHead(500, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" });
        res.end(JSON.stringify({ ok: false, error: String(err?.message || "Erro ao baixar vídeo.") }));
      }
      return;
    }

    if (url.pathname.startsWith("/api/yt-video-api/file/") && req.method === "GET") {
      const token = decodeURIComponent(url.pathname.slice("/api/yt-video-api/file/".length));
      if (!/^[0-9a-fA-F-]{36}$/.test(token)) {
        res.writeHead(400, { "content-type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: "Token de arquivo inválido." }));
        return;
      }
      streamDownloadedFile(token, res);
      return;
    }

    if (url.pathname === "/api/youtube/ytdlp-install" && req.method === "POST") {
      try {
        fs.mkdirSync(YTDLP_BIN_DIR, { recursive: true });
        const assetName = process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp";
        const [binRes, sumRes] = await Promise.all([
          fetch(`https://github.com/yt-dlp/yt-dlp/releases/latest/download/${assetName}`, { signal: AbortSignal.timeout(45000) }),
          fetch("https://github.com/yt-dlp/yt-dlp/releases/latest/download/SHA2-256SUMS", { signal: AbortSignal.timeout(15000) })
        ]);
        if (!binRes.ok) throw new Error(`Falha ao baixar motor do yt-video-api (HTTP ${binRes.status}).`);
        const binBuf = Buffer.from(await binRes.arrayBuffer());
        let shaVerified = false;
        if (sumRes.ok) {
          const sumsText = await sumRes.text();
          const line = sumsText.split(/\r?\n/).find((l) => l.trim().endsWith(` ${assetName}`) || l.trim().endsWith(`*${assetName}`));
          if (line) {
            const expectedHash = line.trim().split(/\s+/)[0].toLowerCase();
            const actualHash = crypto.createHash("sha256").update(binBuf).digest("hex").toLowerCase();
            if (expectedHash && actualHash !== expectedHash) {
              throw new Error("Assinatura SHA-256 oficial não conferiu — instalação abortada.");
            }
            shaVerified = true;
          }
        }
        fs.writeFileSync(YTDLP_LOCAL_BIN, binBuf);
        if (process.platform !== "win32") fs.chmodSync(YTDLP_LOCAL_BIN, 0o755);
        const v = spawnSync(YTDLP_LOCAL_BIN, ["--version"], { encoding: "utf8", timeout: 4000 });
        res.writeHead(200, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" });
        res.end(JSON.stringify({ ok: true, installed: true, shaVerified, version: String(v.stdout || "").trim(), engine: "yt-video-api" }));
      } catch (err) {
        res.writeHead(502, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" });
        res.end(JSON.stringify({ ok: false, error: String(err?.message || "Erro ao instalar motor yt-video-api.") }));
      }
      return;
    }

    // Live Reload SSE para desenvolvimento local (ativo apenas com DEV_LIVE_RELOAD=1)
    if (DEV_LIVE_RELOAD && url.pathname === "/__dev/events" && req.method === "GET") {
      res.writeHead(200, {
        "content-type": "text/event-stream; charset=utf-8",
        "cache-control": "no-store",
        connection: "keep-alive",
        "access-control-allow-origin": "*"
      });
      res.write("data: connected\n\n");
      devSseClients.add(res);
      req.on("close", () => devSseClients.delete(res));
      return;
    }
    if (DEV_LIVE_RELOAD && url.pathname === "/__dev/notify" && req.method === "POST") {
      for (const client of devSseClients) {
        try { client.write(`data: reload:${Date.now()}\n\n`); } catch { devSseClients.delete(client); }
      }
      res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
      res.end(JSON.stringify({ ok: true, clients: devSseClients.size }));
      return;
    }

    // Ponte Chat -> Minecraft (RCON Direto + Fila HTTP para Mods/Plugins)
    if (url.pathname === "/api/minecraft/rcon-test" && req.method === "POST") {
      try {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
        const target = /^@[aeprs](?:\[[^\]]{1,48}\])?$|^[a-zA-Z0-9_]{3,16}$/.test(String(body.target || "").trim())
          ? String(body.target).trim()
          : "@a";
        const helloCmd = `tellraw ${target} ${JSON.stringify(["", { text: "[StreamPix] ", color: "aqua", bold: true }, { text: "Ponte de chat conectada com sucesso!", color: "green" }])}`;
        const result = await sendMinecraftRconCommands({
          host: body.host || "127.0.0.1",
          port: Number(body.port) || 25575,
          password: String(body.password || ""),
          commands: [helloCmd]
        });
        res.writeHead(200, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" });
        res.end(JSON.stringify({ ok: true, latencyMs: result.latencyMs }));
      } catch (err) {
        res.writeHead(502, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" });
        res.end(JSON.stringify({ ok: false, error: String(err?.message || "Falha ao conectar via RCON.") }));
      }
      return;
    }

    if (url.pathname === "/api/minecraft/rcon-send" && req.method === "POST") {
      try {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
        const rcon = body.rcon || {};
        const opts = body.options || {};
        const msgs = Array.isArray(body.messages) ? body.messages.slice(0, 12) : [];
        const commands = msgs.flatMap((m) => buildMinecraftChatCommands(m, opts));
        if (!commands.length) {
          res.writeHead(200, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" });
          res.end(JSON.stringify({ ok: true, sent: 0 }));
          return;
        }
        const result = await sendMinecraftRconCommands({
          host: rcon.host || "127.0.0.1",
          port: Number(rcon.port) || 25575,
          password: String(rcon.password || ""),
          commands
        });
        res.writeHead(200, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" });
        res.end(JSON.stringify({ ok: true, sent: msgs.length, latencyMs: result.latencyMs }));
      } catch (err) {
        res.writeHead(502, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" });
        res.end(JSON.stringify({ ok: false, error: String(err?.message || "Erro ao enviar mensagem via RCON.") }));
      }
      return;
    }

    if (url.pathname === "/api/minecraft/queue" && req.method === "POST") {
      try {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
        const token = String(body.token || "").trim().slice(0, 80);
        if (!token) {
          res.writeHead(400, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" });
          res.end(JSON.stringify({ ok: false, error: "Token da ponte Minecraft obrigatório." }));
          return;
        }
        const opts = body.options || {};
        const msgs = Array.isArray(body.messages) ? body.messages.slice(0, 20) : [];
        const commands = msgs.flatMap((m) => buildMinecraftChatCommands(m, opts));
        const queue = mcBridgeQueues.get(token) || [];
        queue.push({ ts: Date.now(), messages: msgs, commands });
        if (queue.length > 60) queue.splice(0, queue.length - 60);
        mcBridgeQueues.set(token, queue);
        res.writeHead(200, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" });
        res.end(JSON.stringify({ ok: true, queued: msgs.length, commandsCount: commands.length }));
      } catch (err) {
        res.writeHead(400, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" });
        res.end(JSON.stringify({ ok: false, error: String(err?.message || "Erro ao enfileirar mensagem.") }));
      }
      return;
    }

    if (url.pathname === "/api/minecraft/poll" && req.method === "GET") {
      const token = String(url.searchParams.get("token") || "").trim().slice(0, 80);
      const queue = token ? (mcBridgeQueues.get(token) || []) : [];
      if (token) mcBridgeQueues.set(token, []);
      const messages = queue.flatMap((item) => item.messages || []);
      const commands = queue.flatMap((item) => item.commands || []);
      res.writeHead(200, { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*", "cache-control": "no-store" });
      res.end(JSON.stringify({ ok: true, messages, commands }));
      return;
    }

    if (url.pathname.startsWith("/api/")) {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const webReq = new Request(url.href, {
        method: req.method,
        headers: req.headers,
        ...(body && req.method !== "GET" && req.method !== "HEAD" ? { body } : {})
      });
      const webRes = await worker.fetch(webReq, localEnv);
      res.writeHead(webRes.status, Object.fromEntries(webRes.headers.entries()));
      res.end(Buffer.from(await webRes.arrayBuffer()));
      return;
    }

    let relPath = decodeURIComponent(url.pathname);
    if (relPath === "/") relPath = "/index.html";
    else if (relPath === "/termos") relPath = "/termos.html";
    else if (relPath === "/privacidade") relPath = "/privacidade.html";
    else if (relPath === "/ajuda") relPath = "/ajuda.html";
    else if (/^\/(?:u\/)?@[a-z0-9._-]+$/i.test(relPath)) {
      const cleanHandle = relPath.replace(/^\/(?:u\/)?@/i, "").toLowerCase();
      const exists = await localDB.prepare("SELECT id FROM users WHERE LOWER(handle) = ? LIMIT 1").bind(cleanHandle).first().catch(() => null);
      if (!exists) {
        const nfPath = path.resolve(ROOT, "./404-channel.html");
        const nfHtml = fs.existsSync(nfPath) ? fs.readFileSync(nfPath) : Buffer.from("<h1>404 - Canal não encontrado</h1>");
        res.writeHead(404, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex, nofollow" });
        res.end(nfHtml);
        return;
      }
      relPath = "/donate.html";
    }
    else if (/^\/overlay\/(?:qr|promo)\/[^/]+$/i.test(relPath)) relPath = "/overlay-qr.html";
    else if (/^\/overlay\/alerts\/[^/]+$/i.test(relPath)) relPath = "/overlay-alerts.html";
    else if (/^\/overlay\/ad\/[^/]+$/i.test(relPath)) relPath = "/overlay-ad.html";
    else if (/^\/overlay\/goal\/[^/]+$/i.test(relPath)) relPath = "/overlay-goal.html";
    if (/^\/(?:servidor|api)(?:\/|$)/i.test(relPath) || /\.(?:php|sql|db|env|htaccess)$/i.test(relPath)) {
      res.writeHead(403, { "content-type": "text/plain; charset=utf-8" });
      res.end("Forbidden");
      return;
    }
    const filePath = path.resolve(ROOT, "." + relPath);
    if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const isOverlay = /^\/overlay\//i.test(url.pathname);
    const stat = fs.statSync(filePath);
    const contentType = MIME[ext] || "application/octet-stream";
    const baseHeaders = {
      "content-type": contentType,
      "accept-ranges": "bytes",
      "cache-control": DEV_LIVE_RELOAD ? "no-store, no-cache, must-revalidate" : "no-cache",
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
      ...(isOverlay ? { "x-robots-tag": "noindex, nofollow" } : {})
    };
    if (DEV_LIVE_RELOAD && ext === ".html") {
      let html = fs.readFileSync(filePath, "utf8");
      html = html.includes("</body>") ? html.replace("</body>", `${DEV_RELOAD_SNIPPET}</body>`) : `${html}${DEV_RELOAD_SNIPPET}`;
      const buf = Buffer.from(html, "utf8");
      res.writeHead(200, { ...baseHeaders, "content-length": String(buf.length) });
      res.end(buf);
      return;
    }
    const rangeHeader = req.headers.range;
    if (rangeHeader && stat.size > 0) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(String(rangeHeader).trim());
      if (match) {
        const start = match[1] ? Number(match[1]) : 0;
        const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
        if (Number.isFinite(start) && Number.isFinite(end) && start <= end && start < stat.size) {
          res.writeHead(206, {
            ...baseHeaders,
            "content-range": `bytes ${start}-${end}/${stat.size}`,
            "content-length": String(end - start + 1)
          });
          fs.createReadStream(filePath, { start, end }).pipe(res);
          return;
        }
      }
    }
    res.writeHead(200, { ...baseHeaders, "content-length": String(stat.size) });
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    res.writeHead(500, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: String(err?.message || "Internal error") }));
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`StreamPix rodando localmente em http://localhost:${PORT} (DB: ${localDB.__driver})`);
});
