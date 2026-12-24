// StreamPix — Cliente Source RCON nativo (Zero dependências, TCP puro Node.js)
// Compatível com Minecraft Java Edition, Paper, Spigot, Purpur, Forge, Fabric e servidores locais/LAN.
import net from "node:net";

const PACKET_AUTH = 3;
const PACKET_AUTH_RESPONSE = 2;
const PACKET_EXEC = 2;

function encodeRconPacket(id, type, body) {
  const bodyBuf = Buffer.from(String(body || ""), "utf8");
  const length = 4 + 4 + bodyBuf.length + 2;
  const buf = Buffer.alloc(4 + length);
  buf.writeInt32LE(length, 0);
  buf.writeInt32LE(id, 4);
  buf.writeInt32LE(type, 8);
  bodyBuf.copy(buf, 12);
  buf.writeInt16LE(0, 12 + bodyBuf.length);
  return buf;
}

function tryDecodePackets(buffer) {
  const packets = [];
  let offset = 0;
  while (offset + 4 <= buffer.length) {
    const length = buffer.readInt32LE(offset);
    if (length < 10 || length > 65536) {
      return { packets, remaining: Buffer.alloc(0), corrupt: true };
    }
    if (offset + 4 + length > buffer.length) break;
    const id = buffer.readInt32LE(offset + 4);
    const type = buffer.readInt32LE(offset + 8);
    const body = buffer.toString("utf8", offset + 12, offset + 4 + length - 2);
    packets.push({ id, type, body });
    offset += 4 + length;
  }
  return { packets, remaining: buffer.subarray(offset), corrupt: false };
}

export function sendMinecraftRconCommands({ host = "127.0.0.1", port = 25575, password = "", commands = [], timeoutMs = 4500 }) {
  return new Promise((resolve, reject) => {
    const cleanHost = String(host || "127.0.0.1").trim() || "127.0.0.1";
    const cleanPort = Math.max(1, Math.min(65535, Number(port) || 25575));
    const cmdList = (Array.isArray(commands) ? commands : [commands])
      .map((c) => String(c || "").trim())
      .filter(Boolean);

    const startedAt = Date.now();
    const socket = new net.Socket();
    let settled = false;
    let stage = "auth";
    let rxBuffer = Buffer.alloc(0);
    let nextCmdIndex = 0;
    const responses = [];
    const authReqId = 1001;

    const finish = (err, data) => {
      if (settled) return;
      settled = true;
      try { socket.destroy(); } catch {}
      if (err) reject(err);
      else resolve(data);
    };

    socket.setTimeout(timeoutMs);
    socket.on("timeout", () => finish(new Error(`Tempo esgotado ao conectar no RCON (${cleanHost}:${cleanPort}). Verifique se enable-rcon=true no server.properties.`)));
    socket.on("error", (err) => {
      const code = err?.code || "";
      if (code === "ECONNREFUSED") {
        finish(new Error(`Conexão recusada em ${cleanHost}:${cleanPort}. Verifique se o servidor Minecraft está aberto com enable-rcon=true.`));
      } else {
        finish(new Error(err?.message || "Erro de conexão RCON."));
      }
    });

    socket.connect(cleanPort, cleanHost, () => {
      socket.write(encodeRconPacket(authReqId, PACKET_AUTH, String(password || "")));
    });

    socket.on("data", (chunk) => {
      rxBuffer = Buffer.concat([rxBuffer, chunk]);
      const { packets, remaining, corrupt } = tryDecodePackets(rxBuffer);
      rxBuffer = remaining;
      if (corrupt) {
        finish(new Error("Resposta RCON inválida recebida do servidor."));
        return;
      }

      for (const pkt of packets) {
        if (stage === "auth") {
          // Alguns servidores mandam um pacote vazio tipo 0 antes do PACKET_AUTH_RESPONSE (2)
          if (pkt.type !== PACKET_AUTH_RESPONSE && pkt.id !== -1) continue;
          if (pkt.id === -1) {
            finish(new Error("Senha RCON incorreta. Confira rcon.password no server.properties."));
            return;
          }
          stage = "exec";
          if (!cmdList.length) {
            finish(null, { ok: true, latencyMs: Date.now() - startedAt, responses: [] });
            return;
          }
          const reqId = 2000 + nextCmdIndex;
          socket.write(encodeRconPacket(reqId, PACKET_EXEC, cmdList[nextCmdIndex]));
        } else if (stage === "exec") {
          responses.push({ command: cmdList[nextCmdIndex], reply: pkt.body });
          nextCmdIndex += 1;
          if (nextCmdIndex >= cmdList.length) {
            finish(null, { ok: true, latencyMs: Date.now() - startedAt, responses });
            return;
          }
          const reqId = 2000 + nextCmdIndex;
          socket.write(encodeRconPacket(reqId, PACKET_EXEC, cmdList[nextCmdIndex]));
        }
      }
    });
  });
}

const VALID_MC_COLORS = new Set([
  "black", "dark_blue", "dark_green", "dark_aqua", "dark_red", "dark_purple",
  "gold", "gray", "dark_gray", "blue", "green", "aqua", "red", "light_purple",
  "yellow", "white"
]);

function safeMcColor(color, fallback = "white") {
  const c = String(color || "").trim().toLowerCase();
  return VALID_MC_COLORS.has(c) ? c : fallback;
}

function sanitizeMcText(text, maxLen = 180) {
  return String(text || "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

export function buildMinecraftChatCommands(msg, opts = {}) {
  const target = /^@[aeprs](?:\[[^\]]{1,48}\])?$|^[a-zA-Z0-9_]{3,16}$/.test(String(opts.target || "").trim())
    ? String(opts.target).trim()
    : "@a";
  const commandMode = opts.commandMode === "say" ? "say" : "tellraw";
  const prefix = sanitizeMcText(opts.prefix ?? "[LIVE]", 24);
  const author = sanitizeMcText(msg?.author || "Espectador", 40) || "Espectador";
  const text = sanitizeMcText(msg?.text || "", Math.max(40, Math.min(240, Number(opts.maxChars) || 160)));
  if (!text) return [];

  const isDonation = Boolean(msg?.isDonation || msg?.superChat);
  const amountLabel = sanitizeMcText(msg?.amountLabel || msg?.superChat || "", 24);
  const roleBadge = opts.showRoles !== false
    ? (msg?.isOwner ? "[DONO]" : msg?.isModerator ? "[MOD]" : msg?.isMember ? "[MEMBRO]" : "")
    : "";

  if (commandMode === "say") {
    const line = [
      prefix,
      isDonation && amountLabel ? `[PIX ${amountLabel}]` : "",
      roleBadge,
      `${author}:`,
      text
    ].filter(Boolean).join(" ");
    return [`say ${line}`];
  }

  const parts = [""];
  if (prefix) {
    parts.push({
      text: `${prefix} `,
      color: safeMcColor(isDonation ? "gold" : opts.prefixColor, "aqua"),
      bold: true
    });
  }
  if (isDonation && amountLabel) {
    parts.push({
      text: `[PIX ${amountLabel}] `,
      color: "green",
      bold: true
    });
  }
  if (roleBadge) {
    const roleColor = msg?.isOwner ? "gold" : msg?.isModerator ? "blue" : "green";
    parts.push({
      text: `${roleBadge} `,
      color: roleColor,
      bold: true
    });
  }
  parts.push({
    text: `${author}`,
    color: safeMcColor(isDonation ? "yellow" : opts.authorColor, "light_purple"),
    bold: true
  });
  parts.push({
    text: ": ",
    color: "gray"
  });
  parts.push({
    text,
    color: safeMcColor(opts.messageColor, "white")
  });

  const cmds = [`tellraw ${target} ${JSON.stringify(parts)}`];
  if (opts.playSound && (isDonation || opts.soundOnAllMessages)) {
    const soundId = isDonation ? "minecraft:ui.toast.challenge_complete" : "minecraft:entity.experience_orb.pickup";
    cmds.push(`playsound ${soundId} master ${target} ~ ~ ~ 0.65 1.15`);
  }
  return cmds;
}
