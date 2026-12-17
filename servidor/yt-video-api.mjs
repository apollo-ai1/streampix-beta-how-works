// StreamPix — Integração nativa e blindada do projeto https://github.com/apurb-coder/yt-video-api
// Suporte multi-plataforma (YouTube, Instagram, X/Twitter, Reddit, Facebook) com download via yt-dlp,
// pasta temporária isolada por UUID e limpeza automática após o streaming.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawn, spawnSync } from "node:child_process";

const ROOT = process.cwd();
const BIN_DIR = path.resolve(ROOT, "servidor", "bin");
const LOCAL_BIN = path.join(BIN_DIR, process.platform === "win32" ? "yt-dlp.exe" : "yt-dlp");
const DOWNLOADS_ROOT = path.resolve(ROOT, "servidor", "Downloads");
const activeFiles = new Map(); // token -> { folderPath, filePath, fileName, createdAt }

export function resolveYtDlpBin() {
  if (fs.existsSync(LOCAL_BIN)) return LOCAL_BIN;
  const check = spawnSync("yt-dlp", ["--version"], { encoding: "utf8", timeout: 3000 });
  if (check.status === 0) return "yt-dlp";
  return null;
}

export function getYtDlpStatus() {
  const bin = resolveYtDlpBin();
  let version = "";
  if (bin) {
    const v = spawnSync(bin, ["--version"], { encoding: "utf8", timeout: 3000 });
    version = String(v.stdout || "").trim();
  }
  return { ok: true, installed: Boolean(bin), version, engine: "yt-video-api" };
}

export function detectPlatform(url) {
  const u = String(url || "").trim();
  if (/youtube\.com|youtu\.be/i.test(u)) return "youtube";
  if (/instagram\.com/i.test(u)) return "instagram";
  if (/twitter\.com|x\.com/i.test(u)) return "twitter";
  if (/reddit\.com/i.test(u)) return "reddit";
  if (/facebook\.com|fb\.watch/i.test(u)) return "facebook";
  return null;
}

export function getYouTubeVideoId(url) {
  const m = String(url || "").match(/(?:youtube\.com\/(?:watch\?.*v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
  return m ? m[1] : null;
}

function sanitizeFileName(name) {
  return String(name || "video")
    .replace(/[\\/:*?"<>|\r\n]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 110) || "video";
}

function runYtDlp(bin, args, timeoutMs = 45000) {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      try { child.kill("SIGTERM"); } catch {}
      reject(new Error("Tempo limite excedido ao processar vídeo no yt-video-api."));
    }, timeoutMs);
    child.stdout.on("data", (d) => { stdout += d.toString("utf8"); });
    child.stderr.on("data", (d) => { stderr += d.toString("utf8"); });
    child.on("error", (err) => { clearTimeout(timer); reject(err); });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0) return reject(new Error(stderr.trim().split(/\r?\n/).pop() || `yt-dlp retornou código ${code}.`));
      resolve({ stdout, stderr });
    });
  });
}

function normalizeUrlForYtDlp(rawUrl) {
  const platform = detectPlatform(rawUrl);
  if (!platform) throw new Error("Plataforma não suportada. Use link do YouTube, Instagram, X/Twitter, Reddit ou Facebook.");
  if (platform === "youtube") {
    const vid = getYouTubeVideoId(rawUrl);
    if (!vid) throw new Error("Link do YouTube inválido.");
    return { platform, videoId: vid, canonicalUrl: `https://www.youtube.com/watch?v=${vid}` };
  }
  const parsed = new URL(rawUrl);
  if (!/^https?:$/i.test(parsed.protocol)) throw new Error("Protocolo inválido.");
  return { platform, videoId: null, canonicalUrl: parsed.href };
}

export async function handleVideoInfo(rawUrl) {
  const bin = resolveYtDlpBin();
  if (!bin) throw new Error("Motor yt-dlp não instalado. Clique em 'Ativar motor yt-video-api' no topo.");
  const { platform, videoId, canonicalUrl } = normalizeUrlForYtDlp(rawUrl);
  const { stdout } = await runYtDlp(bin, ["--dump-json", "--no-playlist", canonicalUrl], 25000);
  const info = JSON.parse(stdout);
  const durSec = Number(info.duration || 0);
  const duration = durSec > 0 ? `${Math.floor(durSec / 60)}:${String(Math.floor(durSec % 60)).padStart(2, "0")}` : "";

  const quality = {};
  const formats = Array.isArray(info.formats) ? info.formats : [];
  for (const f of formats) {
    if (f?.ext === "mp4" && f?.vcodec && f.vcodec !== "none") {
      const label = f.format_note || (f.height ? `${f.height}p` : null);
      if (!label) continue;
      const audioExist = Boolean(f.acodec && f.acodec !== "none");
      // Prioriza formato com áudio embutido se já existir a mesma resolução
      if (!quality[label] || audioExist) {
        quality[label] = {
          container: f.ext,
          itag: String(f.format_id),
          height: Number(f.height || parseInt(label, 10) || 0),
          audioExist
        };
      }
    }
  }

  return {
    ok: true,
    platform,
    videoDetails: {
      title: String(info.title || "Vídeo"),
      author: String(info.uploader || info.channel || platform),
      duration,
      thumbnails: info.thumbnails || [],
      thumbnail: info.thumbnail || (videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : ""),
      videoId: info.id || videoId
    },
    quality
  };
}

export async function handleVideoDownload(rawUrl, { quality = "720p", format = "mp4" } = {}) {
  const bin = resolveYtDlpBin();
  if (!bin) throw new Error("Motor yt-dlp não instalado. Clique em 'Ativar motor yt-video-api' no topo.");
  const { platform, canonicalUrl } = normalizeUrlForYtDlp(rawUrl);

  fs.mkdirSync(DOWNLOADS_ROOT, { recursive: true });
  const token = crypto.randomUUID();
  const folderPath = path.join(DOWNLOADS_ROOT, token);
  fs.mkdirSync(folderPath, { recursive: true });

  const isAudio = String(format || "").toLowerCase() === "mp3" || String(quality || "").toLowerCase() === "mp3";
  const reqHeight = parseInt(String(quality || "720").replace(/[^\d]/g, ""), 10) || 720;

  try {
    let formatArg = "";
    if (isAudio) {
      formatArg = "bestaudio[ext=m4a]/bestaudio";
    } else if (platform === "youtube") {
      // Consulta info igual ao apurb-coder/yt-video-api para pegar o itag exato quando disponível
      try {
        const info = await handleVideoInfo(canonicalUrl);
        const qKey = `${reqHeight}p`;
        const picked = info.quality[qKey]
          || Object.values(info.quality).sort((a, b) => Math.abs((a.height || 720) - reqHeight) - Math.abs((b.height || 720) - reqHeight))[0];
        if (picked?.itag) {
          formatArg = picked.audioExist ? `${picked.itag}` : `${picked.itag}+bestaudio[ext=m4a]/best[ext=mp4][height<=${reqHeight}]/best`;
        }
      } catch {}
      if (!formatArg) {
        formatArg = `bestvideo[ext=mp4][height<=${reqHeight}]+bestaudio[ext=m4a]/best[ext=mp4][height<=${reqHeight}]/best`;
      }
    } else {
      formatArg = "best[ext=mp4]/best";
    }

    const outTemplate = path.join(folderPath, "%(title).90s.%(ext)s");
    const dlArgs = isAudio
      ? ["-f", formatArg, "--no-playlist", "-o", outTemplate, canonicalUrl]
      : ["-f", formatArg, "--no-playlist", "--merge-output-format", "mp4", "-o", outTemplate, canonicalUrl];

    await runYtDlp(bin, dlArgs, 120000);

    const files = fs.readdirSync(folderPath).filter((f) => !f.endsWith(".part") && !f.endsWith(".ytdl"));
    if (!files.length) throw new Error("O download terminou sem gerar arquivo de saída.");
    const pickedFile = files[0];
    const fullPath = path.join(folderPath, pickedFile);
    const stat = fs.statSync(fullPath);
    const ext = path.extname(pickedFile) || (isAudio ? ".m4a" : ".mp4");
    const safeName = `${sanitizeFileName(path.basename(pickedFile, ext))}${ext}`;

    activeFiles.set(token, { folderPath, filePath: fullPath, fileName: safeName, createdAt: Date.now() });
    // Limpeza de segurança após 10 min caso o cliente não baixe
    setTimeout(() => cleanupToken(token), 10 * 60 * 1000).unref?.();

    return {
      ok: true,
      platform,
      quality: isAudio ? "audio" : `${reqHeight}p`,
      token,
      fileName: safeName,
      sizeBytes: stat.size,
      downloadUrl: `/api/yt-video-api/file/${encodeURIComponent(token)}`
    };
  } catch (err) {
    try { fs.rmSync(folderPath, { recursive: true, force: true }); } catch {}
    throw err;
  }
}

export function cleanupToken(token) {
  const entry = activeFiles.get(token);
  if (!entry) return;
  activeFiles.delete(token);
  try { fs.rmSync(entry.folderPath, { recursive: true, force: true }); } catch {}
}

export function streamDownloadedFile(token, res) {
  const entry = activeFiles.get(token);
  if (!entry || !fs.existsSync(entry.filePath)) {
    res.writeHead(404, { "content-type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: false, error: "Arquivo expirado ou não encontrado." }));
    return;
  }
  const stat = fs.statSync(entry.filePath);
  const ext = path.extname(entry.fileName).toLowerCase();
  const mime = ext === ".m4a" || ext === ".mp3" ? "audio/mp4" : "video/mp4";
  res.writeHead(200, {
    "content-type": mime,
    "content-length": String(stat.size),
    "content-disposition": `attachment; filename="${entry.fileName.replace(/"/g, "")}"`,
    "cache-control": "no-store"
  });
  const stream = fs.createReadStream(entry.filePath);
  stream.pipe(res);
  stream.on("close", () => cleanupToken(token));
  stream.on("error", () => {
    cleanupToken(token);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
}
