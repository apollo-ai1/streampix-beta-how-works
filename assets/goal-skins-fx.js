// StreamPix — Motor Procedural de Skins da Meta Dinâmica (60fps Canvas VFX)
// Compartilhado entre o Estúdio (dynamic-goal.js) e o Overlay OBS ao vivo (overlay-goal.html)
// Skin 1: FOGO (Plasma realista + Brasas flutuantes + Brilho oscilante de fogo + Chama reativa >=80% correndo p/ esquerda + Barra inteira em chamas >=100%)

(function (global) {
  function createFireSkinEngine(widgetEl, opts = {}) {
    if (!widgetEl) return { update() {}, triggerBurst() {}, destroy() {} };

    let pct = Math.max(0, Number(opts.pct) || 0);
    let alive = true;
    let rafId = 0;
    let time = 0;
    let burstEnergy = 0;

    // 1. Canvas de fundo (Brilho oscilante de fogo + Brasas flutuantes)
    const bgCanvas = document.createElement("canvas");
    bgCanvas.className = "sp-goal-fx-bg";
    bgCanvas.setAttribute("aria-hidden", "true");
    widgetEl.prepend(bgCanvas);
    const bgCtx = bgCanvas.getContext("2d");

    // 2. Canvas de plasma realista dentro da barra de progresso
    const fillEl = widgetEl.querySelector(".sp-goal-bar-fill");
    const trackEl = widgetEl.querySelector(".sp-goal-bar-track");
    const barCanvas = document.createElement("canvas");
    barCanvas.className = "sp-goal-fx-bar";
    barCanvas.setAttribute("aria-hidden", "true");
    if (fillEl) fillEl.prepend(barCanvas);
    const barCtx = barCanvas.getContext("2d");

    // 3. Canvas de chamas reativas acima/sobre a barra (>= 80% ponta correndo p/ esquerda; >= 100% barra inteira pegando fogo!)
    const flameCanvas = document.createElement("canvas");
    flameCanvas.className = "sp-goal-fx-flames";
    flameCanvas.setAttribute("aria-hidden", "true");
    widgetEl.appendChild(flameCanvas);
    const flameCtx = flameCanvas.getContext("2d");

    // Partículas de brasas flutuantes no fundo do card
    const embers = [];
    const spawnEmber = (w, h, randomY = false) => ({
      x: Math.random() * w,
      y: randomY ? Math.random() * h : h + 4 + Math.random() * 14,
      vx: -0.25 - Math.random() * 0.55,
      vy: -0.35 - Math.random() * 0.85,
      size: 1.1 + Math.random() * 2.2,
      life: Math.random() * 0.6,
      maxLife: 1.4 + Math.random() * 2.0,
      phase: Math.random() * Math.PI * 2,
      hot: Math.random() > 0.35
    });

    // Partículas de chama reativa (corpo da chama correndo para a esquerda até desaparecer)
    const flames = [];
    const spawnTipFlame = (tipX, baseY, intensity = 1) => {
      const spreadY = (Math.random() - 0.5) * 10;
      flames.push({
        x: tipX + (Math.random() - 0.3) * 6,
        y: baseY + spreadY,
        // Corre fortemente para a esquerda com leve subida orgânica
        vx: -(1.9 + Math.random() * 2.8) * (0.85 + intensity * 0.35),
        vy: -(0.55 + Math.random() * 1.45) * (0.85 + intensity * 0.3),
        radius: (6 + Math.random() * 9) * (0.85 + intensity * 0.25),
        life: 0,
        maxLife: 0.42 + Math.random() * 0.46,
        turb: (Math.random() - 0.5) * 2.4,
        phase: Math.random() * Math.PI * 2,
        mode: "tip"
      });
    };

    const spawnFullBarFlame = (barLeft, barW, baseY) => {
      const x = barLeft + Math.random() * barW;
      flames.push({
        x,
        y: baseY + (Math.random() - 0.5) * 10,
        vx: -(0.65 + Math.random() * 1.35), // vento quente inclinando para a esquerda
        vy: -(1.15 + Math.random() * 2.15),
        radius: 6.5 + Math.random() * 9.5,
        life: 0,
        maxLife: 0.38 + Math.random() * 0.44,
        turb: (Math.random() - 0.5) * 2.8,
        phase: Math.random() * Math.PI * 2,
        mode: "full"
      });
    };

    let lastNow = performance.now();

    function syncSizes() {
      const wRect = widgetEl.getBoundingClientRect();
      const ww = Math.max(120, Math.round(wRect.width));
      const wh = Math.max(80, Math.round(wRect.height));
      if (bgCanvas.width !== ww || bgCanvas.height !== wh) {
        bgCanvas.width = ww;
        bgCanvas.height = wh;
      }
      // Canvas de chamas tem folga extra no topo (44px) para as chamas subirem acima da barra
      const fw = ww;
      const fh = wh + 44;
      if (flameCanvas.width !== fw || flameCanvas.height !== fh) {
        flameCanvas.width = fw;
        flameCanvas.height = fh;
      }
      if (fillEl) {
        const fRect = fillEl.getBoundingClientRect();
        const bw = Math.max(24, Math.round(fRect.width));
        const bh = Math.max(14, Math.round(fRect.height));
        if (barCanvas.width !== bw || barCanvas.height !== bh) {
          barCanvas.width = bw;
          barCanvas.height = bh;
        }
      }
      return { wRect, ww, wh };
    }

    function drawBackgroundFire(ww, wh, dt) {
      bgCtx.clearRect(0, 0, ww, wh);

      // Oscilação rápida e orgânica do brilho do fogo (entre forte e fraco)
      const rapidFlicker =
        0.52 +
        Math.sin(time * 19.3) * 0.16 +
        Math.sin(time * 31.7 + 1.2) * 0.11 +
        Math.cos(time * 47.1) * 0.08 +
        (Math.random() - 0.5) * 0.07;
      const heatBoost = pct >= 100 ? 1.32 : pct >= 80 ? 1.15 : 0.92;
      const glowAlpha = Math.max(0.14, Math.min(0.68, rapidFlicker * 0.42 * heatBoost + burstEnergy * 0.25));

      // Brilho quente de base (embaixo e centro) oscilando como fogueira real
      const g1 = bgCtx.createRadialGradient(ww * 0.35, wh * 1.05, 8, ww * 0.4, wh * 0.7, ww * 0.78);
      g1.addColorStop(0, `rgba(255, 118, 22, ${(glowAlpha * 1.15).toFixed(3)})`);
      g1.addColorStop(0.45, `rgba(220, 44, 12, ${(glowAlpha * 0.62).toFixed(3)})`);
      g1.addColorStop(1, "rgba(18, 5, 4, 0)");
      bgCtx.fillStyle = g1;
      bgCtx.fillRect(0, 0, ww, wh);

      const g2 = bgCtx.createRadialGradient(ww * 0.78, wh * 0.92, 6, ww * 0.74, wh * 0.65, ww * 0.52);
      g2.addColorStop(0, `rgba(255, 185, 46, ${(glowAlpha * 0.85).toFixed(3)})`);
      g2.addColorStop(0.55, `rgba(185, 28, 12, ${(glowAlpha * 0.35).toFixed(3)})`);
      g2.addColorStop(1, "rgba(0, 0, 0, 0)");
      bgCtx.fillStyle = g2;
      bgCtx.fillRect(0, 0, ww, wh);

      // Atualiza e desenha brasas flutuantes
      const targetEmbers = pct >= 100 ? 44 : pct >= 80 ? 32 : 22;
      while (embers.length < targetEmbers) embers.push(spawnEmber(ww, wh, true));

      bgCtx.save();
      bgCtx.globalCompositeOperation = "lighter";
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i];
        e.life += dt;
        e.x += (e.vx + Math.sin(time * 4.5 + e.phase) * 0.45) * (dt * 60);
        e.y += e.vy * (dt * 60);
        const progress = e.life / e.maxLife;
        if (progress >= 1 || e.y < -12 || e.x < -12) {
          embers[i] = spawnEmber(ww, wh, false);
          continue;
        }
        const fade = progress < 0.18 ? progress / 0.18 : 1 - (progress - 0.18) / 0.82;
        const flicker = 0.68 + 0.32 * Math.sin(time * 24 + e.phase);
        const alpha = Math.max(0, Math.min(1, fade * flicker));

        // Halo alaranjado da brasa
        const r = e.size * 3.1;
        const eg = bgCtx.createRadialGradient(e.x, e.y, 0.2, e.x, e.y, r);
        eg.addColorStop(0, e.hot ? `rgba(255, 248, 200, ${alpha.toFixed(3)})` : `rgba(255, 196, 82, ${alpha.toFixed(3)})`);
        eg.addColorStop(0.42, `rgba(255, 96, 20, ${(alpha * 0.72).toFixed(3)})`);
        eg.addColorStop(1, "rgba(180, 20, 0, 0)");
        bgCtx.fillStyle = eg;
        bgCtx.beginPath();
        bgCtx.arc(e.x, e.y, r, 0, Math.PI * 2);
        bgCtx.fill();
      }
      bgCtx.restore();

      // Aplica oscilação sutil na borda do card imitando luz do fogo
      const borderAlpha = Math.max(0.32, Math.min(0.95, 0.45 + rapidFlicker * 0.45));
      widgetEl.style.setProperty("--fire-flicker", borderAlpha.toFixed(3));
    }

    function drawPlasmaBar() {
      if (!fillEl || barCanvas.width < 4 || barCanvas.height < 4) return;
      const bw = barCanvas.width;
      const bh = barCanvas.height;

      // Base incandescente da barra de plasma
      const baseGrad = barCtx.createLinearGradient(0, 0, bw, 0);
      baseGrad.addColorStop(0, "#7f1d1d");
      baseGrad.addColorStop(0.32, "#ea580c");
      baseGrad.addColorStop(0.72, "#f97316");
      baseGrad.addColorStop(0.92, "#facc15");
      baseGrad.addColorStop(1, "#fffbeb");
      barCtx.fillStyle = baseGrad;
      barCtx.fillRect(0, 0, bw, bh);

      // Camadas fluidas de plasma turbulento correndo ao longo da barra
      barCtx.save();
      barCtx.globalCompositeOperation = "screen";
      const blobs = 7;
      for (let i = 0; i < blobs; i++) {
        const speed = 0.45 + (i % 3) * 0.22;
        const normX = ((time * speed + i / blobs) % 1.3) - 0.15;
        const cx = normX * bw;
        const cy = bh * (0.5 + Math.sin(time * (3.4 + i) + i * 1.9) * 0.32);
        const rx = Math.max(24, bw * (0.16 + (i % 2) * 0.08));
        const g = barCtx.createRadialGradient(cx, cy, 1, cx, cy, rx);
        if (i % 2 === 0) {
          g.addColorStop(0, "rgba(255, 247, 178, 0.85)");
          g.addColorStop(0.45, "rgba(255, 130, 24, 0.55)");
          g.addColorStop(1, "rgba(220, 38, 38, 0)");
        } else {
          g.addColorStop(0, "rgba(255, 198, 66, 0.78)");
          g.addColorStop(0.5, "rgba(234, 88, 12, 0.42)");
          g.addColorStop(1, "rgba(127, 29, 29, 0)");
        }
        barCtx.fillStyle = g;
        barCtx.fillRect(cx - rx, 0, rx * 2, bh);
      }

      // Veios brilhantes de plasma (ondas senoidais incandescentes)
      barCtx.strokeStyle = "rgba(255, 250, 210, 0.55)";
      barCtx.lineWidth = 2.2;
      barCtx.beginPath();
      for (let x = 0; x <= bw; x += 6) {
        const y = bh * 0.5 + Math.sin(x * 0.055 - time * 7.2) * (bh * 0.24) + Math.cos(x * 0.11 + time * 4.8) * (bh * 0.1);
        if (x === 0) barCtx.moveTo(x, y);
        else barCtx.lineTo(x, y);
      }
      barCtx.stroke();

      // Núcleo branco-quente na ponta direita do plasma
      const tipG = barCtx.createRadialGradient(bw - 2, bh * 0.5, 1, bw - 2, bh * 0.5, Math.min(34, bh * 2.1));
      tipG.addColorStop(0, "rgba(255, 255, 255, 0.96)");
      tipG.addColorStop(0.45, "rgba(254, 240, 138, 0.72)");
      tipG.addColorStop(1, "rgba(249, 115, 22, 0)");
      barCtx.fillStyle = tipG;
      barCtx.fillRect(Math.max(0, bw - 36), 0, 38, bh);
      barCtx.restore();
    }

    function drawReactiveFlames(wRect, dt) {
      const fw = flameCanvas.width;
      const fh = flameCanvas.height;
      flameCtx.clearRect(0, 0, fw, fh);
      if (!trackEl) return;

      const tRect = trackEl.getBoundingClientRect();
      const offsetY = 44; // alinhamento com top: -44px do flameCanvas
      const barLeft = tRect.left - wRect.left;
      const barW = tRect.width;
      const barCenterY = (tRect.top - wRect.top) + offsetY + tRect.height * 0.45;
      const clampedFillPct = Math.max(0, Math.min(100, pct));
      const tipX = barLeft + (barW * clampedFillPct) / 100;

      // Acima de 80% e abaixo de 100%: chama reativa nasce na ponta e o corpo corre para a esquerda até desaparecer!
      if (pct >= 80 && pct < 100) {
        const intensity = 0.75 + ((pct - 80) / 20) * 0.65 + burstEnergy;
        const count = Math.round(3 + intensity * 3);
        for (let i = 0; i < count; i++) {
          spawnTipFlame(tipX, barCenterY, intensity);
        }
      }
      // 100% ou mais: TODA a barra de progresso horizontal pega fogo!
      else if (pct >= 100) {
        const count = Math.max(10, Math.round(barW / 32));
        for (let i = 0; i < count; i++) {
          spawnFullBarFlame(barLeft + 6, Math.max(16, barW - 12), barCenterY);
        }
        // Chama extra intensa na ponta
        for (let i = 0; i < 3; i++) {
          spawnTipFlame(barLeft + barW - 4, barCenterY, 1.35);
        }
      }

      if (!flames.length) return;

      flameCtx.save();
      flameCtx.globalCompositeOperation = "lighter";
      for (let i = flames.length - 1; i >= 0; i--) {
        const f = flames[i];
        f.life += dt;
        const p = f.life / f.maxLife;
        if (p >= 1) {
          flames.splice(i, 1);
          continue;
        }
        // Movimento fluido: acelera suavemente para a esquerda e ondula para cima
        const step = dt * 60;
        f.x += f.vx * step;
        f.y += (f.vy + Math.sin(time * 14 + f.phase) * 0.35) * step;
        if (f.mode === "tip") {
          f.vx *= 0.982; // cauda da chama corre pela esquerda e dissipa
          f.vy -= 0.035 * step;
        } else {
          f.vx += Math.sin(time * 10 + f.phase) * 0.04 * step;
          f.vy -= 0.04 * step;
        }

        const r = Math.max(1.2, f.radius * (1 - p * 0.72));
        const alpha = p < 0.14 ? (p / 0.14) : Math.pow(1 - (p - 0.14) / 0.86, 1.35);

        // Transição térmica realista: branco-quente -> amarelo ouro -> laranja vivo -> vermelho brasa
        const grad = flameCtx.createRadialGradient(f.x, f.y, 0.5, f.x, f.y, r);
        if (p < 0.25) {
          grad.addColorStop(0, `rgba(255, 255, 235, ${(alpha * 0.92).toFixed(3)})`);
          grad.addColorStop(0.38, `rgba(255, 206, 64, ${(alpha * 0.78).toFixed(3)})`);
          grad.addColorStop(0.75, `rgba(249, 98, 16, ${(alpha * 0.42).toFixed(3)})`);
          grad.addColorStop(1, "rgba(185, 28, 28, 0)");
        } else if (p < 0.62) {
          grad.addColorStop(0, `rgba(255, 186, 48, ${(alpha * 0.82).toFixed(3)})`);
          grad.addColorStop(0.45, `rgba(245, 78, 14, ${(alpha * 0.62).toFixed(3)})`);
          grad.addColorStop(1, "rgba(153, 27, 27, 0)");
        } else {
          grad.addColorStop(0, `rgba(234, 62, 12, ${(alpha * 0.58).toFixed(3)})`);
          grad.addColorStop(0.55, `rgba(153, 27, 27, ${(alpha * 0.34).toFixed(3)})`);
          grad.addColorStop(1, "rgba(69, 10, 10, 0)");
        }

        flameCtx.fillStyle = grad;
        flameCtx.beginPath();
        // Leve estiramento horizontal na direção do vento para parecer língua de fogo real
        flameCtx.ellipse(f.x, f.y, r * (f.mode === "tip" ? 1.35 : 0.95), r * (f.mode === "tip" ? 0.88 : 1.25), f.mode === "tip" ? -0.18 : -0.12, 0, Math.PI * 2);
        flameCtx.fill();
      }
      flameCtx.restore();
    }

    function loop(now) {
      if (!alive) return;
      const dt = Math.min(0.05, Math.max(0.008, (now - lastNow) / 1000));
      lastNow = now;
      time += dt;
      burstEnergy = Math.max(0, burstEnergy - dt * 1.4);

      const { wRect, ww, wh } = syncSizes();
      drawBackgroundFire(ww, wh, dt);
      drawPlasmaBar();
      drawReactiveFlames(wRect, dt);
      rafId = requestAnimationFrame(loop);
    }

    rafId = requestAnimationFrame(loop);

    return {
      update(nextPct) {
        const next = Math.max(0, Number(nextPct) || 0);
        if (next > pct) burstEnergy = Math.min(1, burstEnergy + 0.65);
        pct = next;
      },
      triggerBurst() {
        burstEnergy = 1;
      },
      destroy() {
        alive = false;
        cancelAnimationFrame(rafId);
        bgCanvas.remove();
        barCanvas.remove();
        flameCanvas.remove();
        widgetEl.style.removeProperty("--fire-flicker");
      }
    };
  }

  global.StreamPixGoalSkins = {
    mount(widgetEl, skinId, opts = {}) {
      if (!widgetEl) return { update() {}, triggerBurst() {}, destroy() {} };
      if (skinId === "fire") {
        return createFireSkinEngine(widgetEl, opts);
      }
      return { update() {}, triggerBurst() {}, destroy() {} };
    }
  };
})(window);
