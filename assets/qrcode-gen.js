// Gerador QR Code ISO/IEC 18004 puro em ES Module (Byte Mode, ECC Level H — 30% recuperação, Versões 1–10)
// Zero dependências externas — gera SVG vetorial nítido, moderno, 100% escaneável e com ícone centralizado.

const ECC_H_TABLE = [
  null,
  { total: 26, ecPerBlock: 17, blocks: 1 },  // V1 (9 data cw)
  { total: 44, ecPerBlock: 28, blocks: 1 },  // V2 (16 data cw)
  { total: 70, ecPerBlock: 22, blocks: 2 },  // V3 (26 data cw)
  { total: 100, ecPerBlock: 16, blocks: 4 }, // V4 (36 data cw)
  { total: 134, ecPerBlock: 22, blocks: 4 }, // V5 (46 data cw)
  { total: 172, ecPerBlock: 28, blocks: 4 }, // V6 (60 data cw)
  { total: 196, ecPerBlock: 26, blocks: 5 }, // V7 (66 data cw)
  { total: 242, ecPerBlock: 26, blocks: 6 }, // V8 (86 data cw)
  { total: 292, ecPerBlock: 24, blocks: 8 }, // V9 (100 data cw)
  { total: 346, ecPerBlock: 28, blocks: 8 }  // V10 (122 data cw)
];

const ALIGN_POS = [
  null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
  [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]
];

function gfMul(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    if ((y >>> i) & 1) z ^= x;
  }
  return z;
}

function rsGenerator(degree) {
  let poly = new Uint8Array(degree);
  poly[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      poly[j] = gfMul(poly[j], root);
      if (j + 1 < degree) poly[j] ^= poly[j + 1];
    }
    root = gfMul(root, 0x02);
  }
  return poly;
}

function rsRemainder(data, gen) {
  const res = new Uint8Array(gen.length);
  for (const b of data) {
    const factor = b ^ res[0];
    res.copyWithin(0, 1);
    res[res.length - 1] = 0;
    for (let i = 0; i < gen.length; i++) res[i] ^= gfMul(gen[i], factor);
  }
  return res;
}

function pushBits(arr, val, len) {
  for (let i = len - 1; i >= 0; i--) arr.push((val >>> i) & 1);
}

function chooseVersion(byteLen) {
  for (let v = 1; v < ECC_H_TABLE.length; v++) {
    const t = ECC_H_TABLE[v];
    const dataCodewords = t.total - t.ecPerBlock * t.blocks;
    const headerBits = 4 + (v >= 10 ? 16 : 8);
    if (headerBits + byteLen * 8 <= dataCodewords * 8) return v;
  }
  throw new Error("Texto longo demais para QR Code.");
}

function buildCodewords(bytes, ver) {
  const t = ECC_H_TABLE[ver];
  const dataCodewords = t.total - t.ecPerBlock * t.blocks;
  const bits = [];
  pushBits(bits, 0b0100, 4); // Byte mode
  pushBits(bits, bytes.length, ver >= 10 ? 16 : 8);
  for (const b of bytes) pushBits(bits, b, 8);
  const capBits = dataCodewords * 8;
  pushBits(bits, 0, Math.min(4, capBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);
  const padBytes = [0xec, 0x11];
  for (let i = 0; bits.length < capBits; i++) pushBits(bits, padBytes[i & 1], 8);

  const raw = new Uint8Array(dataCodewords);
  for (let i = 0; i < dataCodewords; i++) {
    let val = 0;
    for (let b = 0; b < 8; b++) val = (val << 1) | bits[i * 8 + b];
    raw[i] = val;
  }

  const numShortBlocks = t.blocks - (t.total % t.blocks);
  const shortBlockDataLen = Math.floor(t.total / t.blocks) - t.ecPerBlock;
  const gen = rsGenerator(t.ecPerBlock);
  const dataBlocks = [];
  const eccBlocks = [];
  let offset = 0;
  for (let i = 0; i < t.blocks; i++) {
    const len = shortBlockDataLen + (i >= numShortBlocks ? 1 : 0);
    const slice = raw.slice(offset, offset + len);
    offset += len;
    dataBlocks.push(slice);
    eccBlocks.push(rsRemainder(slice, gen));
  }

  const out = [];
  const maxDataLen = shortBlockDataLen + (numShortBlocks < t.blocks ? 1 : 0);
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) if (i < blk.length) out.push(blk[i]);
  }
  for (let i = 0; i < t.ecPerBlock; i++) {
    for (const ecc of eccBlocks) out.push(ecc[i]);
  }
  return out;
}

function drawFormatBits(modules, size, mask) {
  const data = (0b10 << 3) | mask; // ECC Level H = 10 (30% error recovery for centered icon)
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ (((rem >>> 9) & 1) * 0x537);
  const bits = ((data << 10) | rem) ^ 0x5412;
  // ISO/IEC 18004 Fig. 25 — bit 14 (MSB) em (8,0) até bit 0 (LSB) em (0,8)
  for (let i = 0; i <= 5; i++) modules[8][i] = (bits >>> (14 - i)) & 1;
  modules[8][7] = (bits >>> 8) & 1;
  modules[8][8] = (bits >>> 7) & 1;
  modules[7][8] = (bits >>> 6) & 1;
  for (let i = 0; i <= 5; i++) modules[5 - i][8] = (bits >>> (5 - i)) & 1;

  // Cópia secundária: bits 14..8 na vertical inferior esquerda e bits 7..0 na horizontal superior direita
  for (let i = 0; i < 7; i++) modules[size - 1 - i][8] = (bits >>> (14 - i)) & 1;
  for (let i = 0; i < 8; i++) modules[8][size - 8 + i] = (bits >>> (7 - i)) & 1;
  modules[size - 8][8] = 1;
}

function drawVersionBits(modules, size, ver) {
  if (ver < 7) return;
  let rem = ver;
  for (let i = 0; i < 12; i++) rem = (rem << 1) ^ (((rem >>> 11) & 1) * 0x1f25);
  const bits = (ver << 12) | rem;
  for (let i = 0; i < 18; i++) {
    const bit = (bits >>> i) & 1;
    const a = size - 11 + (i % 3);
    const b = Math.floor(i / 3);
    modules[a][b] = bit;
    modules[b][a] = bit;
  }
}

function maskBit(mask, r, c) {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return false;
  }
}

function penaltyScore(modules, size) {
  let score = 0;
  for (let r = 0; r < size; r++) {
    let run = 1;
    for (let c = 1; c < size; c++) {
      if (modules[r][c] === modules[r][c - 1]) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else run = 1;
    }
  }
  for (let c = 0; c < size; c++) {
    let run = 1;
    for (let r = 1; r < size; r++) {
      if (modules[r][c] === modules[r - 1][c]) {
        run++;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else run = 1;
    }
  }
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = modules[r][c];
      if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) score += 3;
    }
  }
  return score;
}

export function encodeQrMatrix(text) {
  const bytes = new TextEncoder().encode(String(text || "https://streampix.investechsoftwares.com/"));
  const ver = chooseVersion(bytes.length);
  const size = ver * 4 + 17;
  const codewords = buildCodewords(bytes, ver);

  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
  const base = Array.from({ length: size }, () => new Uint8Array(size));

  const setFunc = (r, c, dark) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      isFunc[r][c] = 1;
      base[r][c] = dark ? 1 : 0;
    }
  };

  for (let i = 0; i < size; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  const drawFinder = (cr, cc) => {
    for (let dr = -4; dr <= 4; dr++) {
      for (let dc = -4; dc <= 4; dc++) {
        const dist = Math.max(Math.abs(dr), Math.abs(dc));
        setFunc(cr + dr, cc + dc, dist !== 2 && dist !== 4);
      }
    }
  };
  drawFinder(3, 3);
  drawFinder(3, size - 4);
  drawFinder(size - 4, 3);

  const pos = ALIGN_POS[ver];
  for (let i = 0; i < pos.length; i++) {
    for (let j = 0; j < pos.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === pos.length - 1) || (i === pos.length - 1 && j === 0)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          setFunc(pos[i] + dr, pos[j] + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
      }
    }
  }

  for (let i = 0; i < 9; i++) { setFunc(8, i, false); setFunc(i, 8, false); }
  for (let i = 0; i < 8; i++) { setFunc(8, size - 1 - i, false); setFunc(size - 1 - i, 8, false); }
  setFunc(size - 8, 8, true);
  if (ver >= 7) {
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 3; j++) {
        setFunc(size - 11 + j, i, false);
        setFunc(i, size - 11 + j, false);
      }
    }
  }

  let bitIdx = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((right + 1) & 2) === 0;
    for (let vert = 0; vert < size; vert++) {
      const r = upward ? size - 1 - vert : vert;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (isFunc[r][c]) continue;
        let dark = 0;
        if (bitIdx < codewords.length * 8) {
          dark = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        base[r][c] = dark;
      }
    }
  }

  let bestMask = 0;
  let bestScore = Infinity;
  let bestModules = null;
  for (let mask = 0; mask < 8; mask++) {
    const m = base.map((row) => new Uint8Array(row));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunc[r][c] && maskBit(mask, r, c)) m[r][c] ^= 1;
      }
    }
    drawFormatBits(m, size, mask);
    drawVersionBits(m, size, ver);
    const sc = penaltyScore(m, size);
    if (sc < bestScore) {
      bestScore = sc;
      bestMask = mask;
      bestModules = m;
    }
  }
  return { size, modules: bestModules, mask: bestMask, version: ver, ecc: "H" };
}

function isInFinder(r, c, size) {
  return (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);
}

function renderFinderSvg(x, y, fg, bg, style = "fluid") {
  const fillBg = bg === "none" ? "#ffffff" : bg;
  const rOuter = style === "sharp" ? 0 : 0.95;
  const rMid = style === "sharp" ? 0 : 0.45;
  const rInner = style === "sharp" ? 0 : 0.38;
  return `<rect x="${x}" y="${y}" width="7" height="7" rx="${rOuter}" fill="${fg}"/>` +
    `<rect x="${x + 1}" y="${y + 1}" width="5" height="5" rx="${rMid}" fill="${fillBg}"/>` +
    `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="${rInner}" fill="${fg}"/>`;
}

function roundedCellPath(x0, y0, x1, y1, tl, tr, br, bl) {
  const f = (n) => Number(n.toFixed(3));
  return `M${f(x0 + tl)},${f(y0)}` +
    `H${f(x1 - tr)}` +
    (tr > 0 ? `A${tr},${tr} 0 0 1 ${f(x1)},${f(y0 + tr)}` : "") +
    `V${f(y1 - br)}` +
    (br > 0 ? `A${br},${br} 0 0 1 ${f(x1 - br)},${f(y1)}` : "") +
    `H${f(x0 + bl)}` +
    (bl > 0 ? `A${bl},${bl} 0 0 1 ${f(x0)},${f(y1 - bl)}` : "") +
    `V${f(y0 + tl)}` +
    (tl > 0 ? `A${tl},${tl} 0 0 1 ${f(x0 + tl)},${f(y0)}` : "") +
    "Z";
}

export function generateQrSvg(
  text,
  {
    fg = "#000000",
    bg = "#ffffff",
    quietZone = 3,
    centerIcon = true,
    iconHref = "/streampix-mark.png",
    moduleStyle = "fluid"
  } = {}
) {
  const { size, modules } = encodeQrMatrix(text);
  const full = size + quietZone * 2;
  const centerCoord = full / 2;

  // Zona limpa matematicamente centralizada (sempre ímpar para simetria perfeita — segura em ECC Level H = 30%)
  let holeHalf = 0;
  if (centerIcon) {
    const holeModules = Math.max(5, Math.min(7, Math.floor(size * 0.21) | 1));
    holeHalf = holeModules / 2;
  }
  const midIdx = (size - 1) / 2;

  const isDarkData = (r, c) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return false;
    if (!modules[r][c]) return false;
    if (isInFinder(r, c, size)) return false;
    if (centerIcon && Math.abs(r - midIdx) <= holeHalf && Math.abs(c - midIdx) <= holeHalf) return false;
    return true;
  };

  let bodySvg = "";
  if (moduleStyle === "dots") {
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isDarkData(r, c)) continue;
        const x = c + quietZone;
        const y = r + quietZone;
        bodySvg += `<rect x="${(x + 0.08).toFixed(2)}" y="${(y + 0.08).toFixed(2)}" width="0.84" height="0.84" rx="0.42" fill="${fg}"/>`;
      }
    }
  } else if (moduleStyle === "sharp") {
    let pathD = "";
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isDarkData(r, c)) continue;
        const x = c + quietZone;
        const y = r + quietZone;
        pathD += `M${x},${y}h1.02v1.02h-1.02Z`;
      }
    }
    bodySvg = `<path d="${pathD}" fill="${fg}"/>`;
  } else {
    // Estilo LivePix Fluido: módulos adjacentes se conectam sem frestas e cantos livres recebem curvatura limpa
    let pathD = "";
    const rCorner = 0.36;
    const seam = 0.025;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isDarkData(r, c)) continue;
        const top = isDarkData(r - 1, c);
        const right = isDarkData(r, c + 1);
        const bottom = isDarkData(r + 1, c);
        const left = isDarkData(r, c - 1);
        const x0 = c + quietZone - (left ? seam : 0);
        const y0 = r + quietZone - (top ? seam : 0);
        const x1 = c + quietZone + 1 + (right ? seam : 0);
        const y1 = r + quietZone + 1 + (bottom ? seam : 0);
        const tl = (!top && !left) ? rCorner : 0;
        const tr = (!top && !right) ? rCorner : 0;
        const br = (!bottom && !right) ? rCorner : 0;
        const bl = (!bottom && !left) ? rCorner : 0;
        pathD += roundedCellPath(x0, y0, x1, y1, tl, tr, br, bl);
      }
    }
    bodySvg = `<path d="${pathD}" fill="${fg}"/>`;
  }

  const findersSvg =
    renderFinderSvg(quietZone, quietZone, fg, bg, moduleStyle) +
    renderFinderSvg(quietZone + size - 7, quietZone, fg, bg, moduleStyle) +
    renderFinderSvg(quietZone, quietZone + size - 7, fg, bg, moduleStyle);

  let iconSvg = "";
  if (centerIcon) {
    const padBg = bg === "none" ? "#ffffff" : bg;
    const padSize = Math.max(5.2, holeHalf * 2 + 0.55);
    const padX = centerCoord - padSize / 2;
    const padY = centerCoord - padSize / 2;
    const imgSize = padSize * 0.72;
    const imgX = centerCoord - imgSize / 2;
    const imgY = centerCoord - imgSize / 2;
    const safeHref = String(iconHref || "/streampix-mark.png").replace(/"/g, "&quot;");
    // Recorte limpo sem caixa pesada — estilo LivePix com o ícone StreamPix centralizado
    iconSvg =
      `<rect x="${padX.toFixed(2)}" y="${padY.toFixed(2)}" width="${padSize.toFixed(2)}" height="${padSize.toFixed(2)}" rx="${(padSize * 0.18).toFixed(2)}" fill="${padBg}"/>` +
      `<image href="${safeHref}" x="${imgX.toFixed(2)}" y="${imgY.toFixed(2)}" width="${imgSize.toFixed(2)}" height="${imgSize.toFixed(2)}" preserveAspectRatio="xMidYMid meet"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${full} ${full}" shape-rendering="geometricPrecision" role="img" aria-label="QR Code StreamPix">${bg !== "none" ? `<rect width="${full}" height="${full}" fill="${bg}"/>` : ""}${findersSvg}${bodySvg}${iconSvg}</svg>`;
}
