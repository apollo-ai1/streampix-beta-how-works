// ============================================================================
// StreamPix — Perssona AI (BETA)
// 3D Space (Earth 8K GLB + Animated Realistic Moon + Starfield)
// + Procedural Liquid Glass Bubble + 3D Motion Graphics Intro
// + 12-Step Interactive Voice Epoch Tutorial & Morph Synthesis Preview
// ============================================================================

const INTRO_SEEN_KEY = "streampix-perssona-intro-seen-v1";
const PERSSONA_DATA_KEY = "streampix-perssona-profile-v1";

// ----------------------------------------------------------------------------
// 1. Detecção rigorosa de computador real (ignora "Modo computador" no mobile)
// ----------------------------------------------------------------------------
function isRealDesktopComputer() {
  try {
    const ua = navigator.userAgent || "";
    const uaMobile =
      navigator.userAgentData?.mobile === true ||
      /Android|iPhone|iPad|iPod|IEMobile|Opera Mini|Mobile|Tablet|Silk|Kindle/i.test(ua);

    // iPadOS/Android em "Versão para computador" ainda tem pointer coarse ou hover none
    const hasFinePointer = window.matchMedia("(pointer: fine)").matches;
    const hasHover = window.matchMedia("(hover: hover)").matches;
    const coarsePrimary = window.matchMedia("(pointer: coarse)").matches;
    const touchPoints = Number(navigator.maxTouchPoints || 0);

    // Resolução física/lógica real da tela (screen.width / screen.height não mente no modo desktop mobile)
    const sw = Math.max(Number(window.screen?.width || 0), Number(window.screen?.availWidth || 0));
    const sh = Math.max(Number(window.screen?.height || 0), Number(window.screen?.availHeight || 0));
    const vw = Number(window.innerWidth || 0);
    const vh = Number(window.innerHeight || 0);
    const minScreenSide = Math.min(sw, sh);
    const maxScreenSide = Math.max(sw, sh);

    // Sistema operacional desktop real
    const platform = String(navigator.userAgentData?.platform || navigator.platform || "").toLowerCase();
    const isDesktopOS = /win|mac|linux|cros|x11/.test(platform) && !/android|iphone|ipad/.test(platform);

    // iPadOS disfarçado de MacIntel tem maxTouchPoints > 1 e sem fine pointer
    const isDisguisedTablet = /macintel/i.test(platform) && touchPoints > 1 && !hasFinePointer;
    if (uaMobile || isDisguisedTablet) return false;
    if (!hasFinePointer || !hasHover || coarsePrimary) return false;
    if (!isDesktopOS) return false;
    if (maxScreenSide < 1024 || minScreenSide < 620) return false;
    if (vw < 900 || vh < 520) return false;

    return true;
  } catch {
    return false;
  }
}

function applyDesktopFeatureClass() {
  const realDesktop = isRealDesktopComputer();
  document.documentElement.classList.toggle("sp-real-desktop", realDesktop);
  document.documentElement.classList.toggle("sp-not-real-desktop", !realDesktop);
  const navBtn = document.getElementById("nav-ai-action");
  const chatBtn = document.getElementById("mobile-chat-ai-action-btn");
  if (navBtn) {
    navBtn.hidden = !realDesktop;
    navBtn.disabled = !realDesktop;
    navBtn.classList.toggle("beta-hidden", !realDesktop);
    if (realDesktop) {
      navBtn.removeAttribute("aria-hidden");
      navBtn.removeAttribute("tabindex");
    } else {
      navBtn.setAttribute("aria-hidden", "true");
      navBtn.setAttribute("tabindex", "-1");
    }
  }
  if (chatBtn) {
    chatBtn.hidden = !realDesktop;
  }
  return realDesktop;
}

// ----------------------------------------------------------------------------
// 2. Banco único de frases de 3 linhas (geradas com variação por sessão)
// ----------------------------------------------------------------------------
const PHRASE_TEMPLATES = [
  {
    tone: "Tom Natural · Conversa",
    lines: [
      "Hoje a luz da janela mudou completamente o ritmo da minha manhã,",
      "e eu percebi como pequenos detalhes fazem toda a diferença na conversa",
      "quando a gente fala com calma, presença e verdade em cada palavra."
    ]
  },
  {
    tone: "Tom Empolgado · Energia",
    lines: [
      "Caramba, você viu o que acabou de acontecer ao vivo agora mesmo?!",
      "Isso superou absolutamente tudo o que eu tinha imaginado para hoje,",
      "vamos aproveitar essa energia incrível e levar o projeto para outro nível!"
    ]
  },
  {
    tone: "Tom Calmo · Reflexivo",
    lines: [
      "Respira fundo por um instante e escuta o silêncio antes da próxima ideia,",
      "porque as melhores decisões quase sempre nascem quando a mente desacelera",
      "e encontra clareza no meio de todo o movimento do dia."
    ]
  },
  {
    tone: "Tom Narrador · Cinematográfico",
    lines: [
      "Além da órbita silenciosa da Terra, a Lua atravessa a sombra profunda",
      "enquanto uma nova inteligência aprende a cadência exata da sua voz,",
      "transformando som puro em identidade viva e única."
    ]
  },
  {
    tone: "Tom Divertido · Descontraído",
    lines: [
      "Juro que eu tentei manter a postura séria durante a transmissão inteira,",
      "mas na hora que o chat começou a mandar aquela piada sem parar,",
      "não teve jeito, eu comecei a rir antes mesmo de terminar a frase!"
    ]
  },
  {
    tone: "Tom Íntimo · Próximo",
    lines: [
      "Quero te contar um segredo bem rápido antes da próxima parte começar,",
      "cada nuance baixinha da sua voz ajuda o modelo a reconhecer emoção real,",
      "deixando as respostas muito mais humanas e naturais."
    ]
  },
  {
    tone: "Tom Surpreso · Reação",
    lines: [
      "Espera aí, pausa tudo por um segundo porque eu não acredito nisso!",
      "Você realmente conseguiu montar essa cena inteira em tempo real?",
      "Sério, isso ficou absurdo de bom, quero testar mais vezes agora!"
    ]
  },
  {
    tone: "Tom Firme · Autoridade",
    lines: [
      "A partir deste momento estamos inaugurando uma nova etapa do estúdio,",
      "com foco absoluto em precisão, velocidade e identidade própria,",
      "entregando uma experiência que ninguém nunca viu igual."
    ]
  },
  {
    tone: "Tom Curioso · Pergunta",
    lines: [
      "Já parou para pensar em como seria conversar com uma versão sua em IA",
      "que entende suas pausas, seu humor e o jeito exato como você explica as coisas?",
      "É exatamente isso que estamos construindo passo a passo aqui."
    ]
  },
  {
    tone: "Tom Acolhedor · Boas-vindas",
    lines: [
      "Seja muito bem-vindo, fica à vontade porque a casa também é sua,",
      "aqui cada ideia tem espaço para crescer sem pressa e sem limites,",
      "e juntos a gente vai criar momentos memoráveis."
    ]
  }
];

function buildUniqueSessionPhrases(count = 8) {
  const pool = [...PHRASE_TEMPLATES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

// ----------------------------------------------------------------------------
// 3. Motor 3D Cinematográfico (Three.js + earth_8k.glb + Lua Realista + Universo)
// ----------------------------------------------------------------------------
class PerssonaSpace3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.disposed = false;
    this.ready = false;
    this.THREE = null;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.earthGroup = null;
    this.moonPivot = null;
    this.moonMesh = null;
    this.starFields = [];
    this.rafId = 0;
    this.clockStart = performance.now();

    // Câmera cinematográfica interpolada
    this.camCurrent = { x: 0, y: 0.4, z: 9.6, lx: 0, ly: 0, lz: 0, fov: 42 };
    this.camTarget = { x: 0, y: 0.4, z: 9.6, lx: 0, ly: 0, lz: 0, fov: 42 };
    this.camEase = 0.035;
    this.pointer = { x: 0, y: 0 };
    this.audioEnergy = 0;
  }

  async init() {
    if (this.disposed) return;
    try {
      const [THREE, gltfMod] = await Promise.all([
        import("https://esm.sh/three@0.168.0"),
        import("https://esm.sh/three@0.168.0/examples/jsm/loaders/GLTFLoader.js")
      ]);
      if (this.disposed) return;
      this.THREE = THREE;
      const { GLTFLoader } = gltfMod;

      const w = Math.max(1, this.canvas.clientWidth || window.innerWidth);
      const h = Math.max(1, this.canvas.clientHeight || window.innerHeight);

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: false,
        powerPreference: "high-performance"
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(w, h, false);
      this.renderer.setClearColor(0x000000, 1);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 400);
      this.camera.position.set(this.camCurrent.x, this.camCurrent.y, this.camCurrent.z);

      // Iluminação espacial cinematográfica (Sol forte + Rim Light frio + Ambiente mínimo)
      const sun = new THREE.DirectionalLight(0xfff6e8, 3.2);
      sun.position.set(14, 5.5, 9);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 2048;
      sun.shadow.mapSize.height = 2048;
      sun.shadow.camera.near = 2;
      sun.shadow.camera.far = 40;
      sun.shadow.camera.left = -8;
      sun.shadow.camera.right = 8;
      sun.shadow.camera.top = 8;
      sun.shadow.camera.bottom = -8;
      sun.shadow.bias = -0.0005;
      this.scene.add(sun);

      const rimLight = new THREE.DirectionalLight(0x4ba6ff, 0.65);
      rimLight.position.set(-12, -3, -10);
      this.scene.add(rimLight);

      const ambient = new THREE.AmbientLight(0x0f1a2c, 0.32);
      this.scene.add(ambient);

      // Universo 3D minimalista (estrelas circulares finas em profundidade)
      this._buildStarfield(THREE);

      // Grupo da Terra (enquadramento cinematográfico minimalista)
      this.earthGroup = new THREE.Group();
      this.earthGroup.position.set(-1.35, -0.55, -2.2);
      this.scene.add(this.earthGroup);

      // Fallback sutil enquanto earth_8k.glb carrega
      const fallbackEarth = this._createFallbackEarth(THREE);
      this.earthGroup.add(fallbackEarth);

      // Carrega o modelo real earth_8k.glb (já contém Terra + Lua realista!)
      const loader = new GLTFLoader();
      loader.load(
        "/assets/models/earth_8k.glb",
        (gltf) => {
          if (this.disposed || !this.earthGroup) return;
          const model = gltf.scene;
          model.updateMatrixWorld(true);

          // Encontra a maior malha (Terra) para escalar pela Terra — e não pelo bounding box que inclui a Lua!
          let earthMesh = null;
          let earthMaxDim = 0;
          let earthCenter = new THREE.Vector3();
          const meshes = [];

          model.traverse((obj) => {
            if (obj.isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
              if (obj.material) {
                obj.material.roughness = Math.min(1, Math.max(0.58, obj.material.roughness ?? 0.76));
                obj.material.metalness = Math.min(0.12, obj.material.metalness ?? 0.03);
              }
              const mb = new THREE.Box3().setFromObject(obj);
              const ms = new THREE.Vector3();
              mb.getSize(ms);
              const dim = Math.max(ms.x, ms.y, ms.z);
              meshes.push({ obj, dim, box: mb });
              if (dim > earthMaxDim) {
                earthMaxDim = dim;
                earthMesh = obj;
                mb.getCenter(earthCenter);
              }
            }
          });

          // Escala pela Terra (diâmetro visual ~3.9 unidades — imponente e minimalista)
          const targetEarthDiameter = 3.9;
          const scale = targetEarthDiameter / (earthMaxDim || 1);
          model.scale.setScalar(scale);
          model.position.copy(earthCenter).multiplyScalar(-scale);

          // Se o GLB já vier com Lua (malha secundária), preserva apenas ela (zero duplicata!)
          // e guarda referência para animação contínua suave
          this.glbMoonNodes = meshes
            .filter((m) => m.obj !== earthMesh && m.dim < earthMaxDim * 0.55)
            .map((m) => m.obj);

          this.earthGroup.remove(fallbackEarth);
          fallbackEarth.geometry?.dispose?.();
          fallbackEarth.material?.dispose?.();
          this.earthModel = model;
          this.earthGroup.add(model);

          // Atmosfera ultrafina e minimalista ajustada exatamente ao raio real da Terra (1.95)
          const subtleAtmo = this._createAtmosphere(THREE, 2.04);
          this.earthGroup.add(subtleAtmo);
        },
        undefined,
        () => {
          // Fallback caso o GLB não carregue: adiciona atmosfera minimalista ao fallback
          if (!this.disposed && this.earthGroup) {
            this.earthGroup.add(this._createAtmosphere(THREE, 2.04));
          }
        }
      );

      this.ready = true;
      this._onResize = () => this.resize();
      window.addEventListener("resize", this._onResize);
      this._loop();
    } catch (err) {
      console.warn("[PerssonaSpace3D] WebGL fallback:", err);
    }
  }

  _buildStarfield(THREE) {
    // Textura circular suave para estrelas minimalistas (sem quadrados!)
    const sc = document.createElement("canvas");
    sc.width = 64;
    sc.height = 64;
    const sctx = sc.getContext("2d");
    const sg = sctx.createRadialGradient(32, 32, 0, 32, 32, 30);
    sg.addColorStop(0, "rgba(255,255,255,1)");
    sg.addColorStop(0.28, "rgba(220,238,255,0.72)");
    sg.addColorStop(0.65, "rgba(180,215,255,0.14)");
    sg.addColorStop(1, "rgba(0,0,0,0)");
    sctx.fillStyle = sg;
    sctx.fillRect(0, 0, 64, 64);
    const starTex = new THREE.CanvasTexture(sc);

    const createLayer = (count, radiusMin, radiusMax, size, opacity) => {
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const palette = [
        new THREE.Color(0xffffff),
        new THREE.Color(0xd8ecff),
        new THREE.Color(0xaecfff),
        new THREE.Color(0xffedd6)
      ];
      for (let i = 0; i < count; i++) {
        const u = Math.random();
        const v = Math.random();
        const theta = 2 * Math.PI * u;
        const phi = Math.acos(2 * v - 1);
        const r = radiusMin + Math.random() * (radiusMax - radiusMin);
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = r * Math.cos(phi);

        const c = palette[Math.floor(Math.random() * palette.length)];
        const b = 0.4 + Math.random() * 0.6;
        colors[i * 3] = c.r * b;
        colors[i * 3 + 1] = c.g * b;
        colors[i * 3 + 2] = c.b * b;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      const mat = new THREE.PointsMaterial({
        size,
        map: starTex,
        alphaTest: 0.01,
        vertexColors: true,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const pts = new THREE.Points(geo, mat);
      this.scene.add(pts);
      this.starFields.push(pts);
    };
    createLayer(1900, 38, 175, 0.38, 0.72);
    createLayer(260, 22, 95, 0.62, 0.82);
  }

  _createFallbackEarth(THREE) {
    const texCanvas = document.createElement("canvas");
    texCanvas.width = 1024;
    texCanvas.height = 512;
    const ctx = texCanvas.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "#0b223d");
    grad.addColorStop(0.5, "#0d3560");
    grad.addColorStop(1, "#081c36");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);
    // Massas continentais estilizadas + nuvens sutis enquanto carrega o 8K
    ctx.fillStyle = "rgba(38, 84, 58, 0.72)";
    for (let i = 0; i < 42; i++) {
      ctx.beginPath();
      ctx.ellipse(
        Math.random() * 1024,
        80 + Math.random() * 350,
        24 + Math.random() * 75,
        14 + Math.random() * 44,
        Math.random() * Math.PI,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    for (let i = 0; i < 90; i++) {
      ctx.beginPath();
      ctx.ellipse(Math.random() * 1024, Math.random() * 512, 20 + Math.random() * 90, 4 + Math.random() * 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(texCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const geo = new THREE.SphereGeometry(1.95, 64, 64);
    const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.78, metalness: 0.05 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  _createAtmosphere(THREE, radius) {
    // Rim Fresnel ultrafino e minimalista (sem halo estourado)
    const geo = new THREE.SphereGeometry(radius, 64, 64);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec3 vNormal;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        void main() {
          float fresnel = pow(1.0 - max(0.0, dot(vNormal, vec3(0.0, 0.0, 1.0))), 4.5);
          gl_FragColor = vec4(0.36, 0.72, 1.0, 1.0) * fresnel * 0.48;
        }
      `
    });
    return new THREE.Mesh(geo, mat);
  }

  _buildRealisticMoon(THREE) {
    // Textura lunar procedural de alta definição (albedo + bump de crateras)
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#8a8d94";
    ctx.fillRect(0, 0, 1024, 512);

    // Mares lunares escuros
    for (let i = 0; i < 38; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 512;
      const r = 24 + Math.random() * 88;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, "rgba(58, 60, 66, 0.55)");
      g.addColorStop(1, "rgba(58, 60, 66, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crateras realistas (borda clara + fundo sombreado)
    for (let i = 0; i < 420; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 512;
      const r = 1.5 + Math.pow(Math.random(), 2.8) * 26;
      ctx.fillStyle = "rgba(44, 46, 52, 0.55)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(218, 222, 230, 0.42)";
      ctx.lineWidth = Math.max(0.7, r * 0.14);
      ctx.beginPath();
      ctx.arc(x - r * 0.08, y - r * 0.08, r * 0.96, 0, Math.PI * 2);
      ctx.stroke();
    }

    const moonTex = new THREE.CanvasTexture(c);
    moonTex.colorSpace = THREE.SRGBColorSpace;
    const moonBump = new THREE.CanvasTexture(c);

    this.moonPivot = new THREE.Group();
    this.moonPivot.rotation.z = 0.24;
    this.moonPivot.rotation.x = 0.12;
    this.earthGroup.add(this.moonPivot);

    const moonGeo = new THREE.SphereGeometry(0.58, 48, 48);
    const moonMat = new THREE.MeshStandardMaterial({
      map: moonTex,
      bumpMap: moonBump,
      bumpScale: 0.045,
      roughness: 0.94,
      metalness: 0.02
    });
    this.moonMesh = new THREE.Mesh(moonGeo, moonMat);
    this.moonMesh.position.set(4.55, 0.72, 1.35);
    this.moonMesh.castShadow = true;
    this.moonMesh.receiveShadow = true;
    this.moonPivot.add(this.moonMesh);
  }

  setCameraTarget(target, ease = 0.038) {
    this.camTarget = { ...this.camTarget, ...target };
    this.camEase = ease;
  }

  setPointer(nx, ny) {
    this.pointer.x = nx;
    this.pointer.y = ny;
  }

  setAudioEnergy(val) {
    this.audioEnergy = val;
  }

  resize() {
    if (!this.renderer || !this.camera) return;
    const w = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _loop() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(() => this._loop());
    const t = (performance.now() - this.clockStart) * 0.001;

    // Interpolação cinematográfica + deriva orbital contínua e minimalista
    const k = this.camEase;
    const c = this.camCurrent;
    const tg = this.camTarget;
    const driftX = Math.sin(t * 0.14) * 0.42;
    const driftY = Math.cos(t * 0.11) * 0.24;
    const driftZ = Math.sin(t * 0.09) * 0.35;
    c.x += (tg.x + driftX + this.pointer.x * 0.28 - c.x) * k;
    c.y += (tg.y + driftY - this.pointer.y * 0.18 - c.y) * k;
    c.z += (tg.z + driftZ - this.audioEnergy * 0.28 - c.z) * k;
    c.lx += (tg.lx - c.lx) * k;
    c.ly += (tg.ly - c.ly) * k;
    c.lz += (tg.lz - c.lz) * k;
    c.fov += (tg.fov - c.fov) * k;

    this.camera.position.set(c.x, c.y, c.z);
    this.camera.lookAt(c.lx, c.ly, c.lz);
    if (Math.abs(this.camera.fov - c.fov) > 0.01) {
      this.camera.fov = c.fov;
      this.camera.updateProjectionMatrix();
    }

    // Rotação contínua e serena do conjunto Terra + Lua do GLB (órbita única, zero duplicata)
    if (this.earthGroup) {
      this.earthGroup.rotation.y = t * 0.055;
      this.earthGroup.rotation.z = Math.sin(t * 0.08) * 0.04;
    }
    for (let i = 0; i < this.starFields.length; i++) {
      this.starFields[i].rotation.y = t * (0.003 + i * 0.0018);
      this.starFields[i].rotation.x = Math.sin(t * 0.025) * 0.018;
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this._onResize) window.removeEventListener("resize", this._onResize);
    try {
      this.renderer?.dispose?.();
    } catch {}
  }
}

// ----------------------------------------------------------------------------
// 4. Motor Procedural da Bolha Liquid Glass (física local, orgânica, não-circular)
// ----------------------------------------------------------------------------
class PerssonaLiquidBubble {
  constructor(canvas, glassBgEl) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.glassBgEl = glassBgEl;
    this.disposed = false;
    this.rafId = 0;
    this.startTime = performance.now();

    // 96 vértices polares com física de mola independente (variações locais orgânicas)
    this.N = 96;
    this.disp = new Float32Array(this.N);
    this.vel = new Float32Array(this.N);
    this.seeds = new Float32Array(this.N);
    for (let i = 0; i < this.N; i++) {
      this.seeds[i] = Math.random() * Math.PI * 2;
    }

    // Estados e parâmetros interpolados
    this.mode = "forming"; // forming | aggressive | demo_hold | wave_exit | wave_enter | idle | recording | discard_pull | speaking | morphed
    this.modeTime = 0;
    this.lastFrame = performance.now();

    this.cx = 0;
    this.cy = 0;
    this.baseRadius = 112;
    this.scale = 1;
    this.targetScale = 1;
    this.redMix = 0;
    this.targetRedMix = 0;
    this.audioLevel = 0;
    this.smoothAudio = 0;
    this.discardPull = 0; // 0..1 quando arrasta para cima
    this.alpha = 1;
    this.targetAlpha = 1;
    this.waveProgress = 0;

    // Sub-bolhas da cena 1 (formação líquida)
    this.droplets = [
      { ang: 0.3, dist: 210, r: 34, phase: 0.1 },
      { ang: 1.7, dist: 250, r: 28, phase: 1.4 },
      { ang: 3.0, dist: 230, r: 40, phase: 2.6 },
      { ang: 4.4, dist: 260, r: 26, phase: 3.9 },
      { ang: 5.5, dist: 195, r: 32, phase: 5.1 }
    ];

    // Ondas de choque sutis
    this.ripples = [];

    this._onResize = () => this.resize();
    window.addEventListener("resize", this._onResize);
    this.resize();
    this._loop();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const h = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    this.w = w;
    this.h = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.cx = w * 0.5;
    this.cy = h * 0.5;
    this.baseRadius = Math.max(88, Math.min(132, Math.min(w, h) * 0.145));
  }

  setMode(mode) {
    this.mode = mode;
    this.modeTime = 0;
    if (mode === "aggressive") {
      this.triggerImpulse(1.35);
    } else if (mode === "wave_exit" || mode === "wave_enter") {
      this.waveProgress = 0;
    }
  }

  setAudioLevel(lvl) {
    this.audioLevel = Math.max(0, Math.min(1, lvl));
  }

  setDiscardPull(val) {
    this.discardPull = Math.max(0, Math.min(1, val));
  }

  triggerImpulse(strength = 1.0, angle = null) {
    const centerIdx = angle == null ? Math.floor(Math.random() * this.N) : Math.floor(((angle % (Math.PI * 2)) / (Math.PI * 2)) * this.N);
    for (let i = 0; i < this.N; i++) {
      let d = Math.abs(i - centerIdx);
      d = Math.min(d, this.N - d);
      const local = Math.exp(-(d * d) / 64);
      const jitter = (Math.random() - 0.35) * 0.55;
      this.vel[i] += (local * 11 + jitter * 5) * strength;
    }
    this.ripples.push({ r: this.baseRadius * 0.9, alpha: 0.48 * Math.min(1.2, strength), speed: 185 + strength * 70 });
  }

  hitTest(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const dx = x - this.cx;
    const dy = y - (this.cy - this.discardPull * 54);
    return Math.hypot(dx, dy) <= this.baseRadius * this.scale * 1.28;
  }

  _loop() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(() => this._loop());
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastFrame) * 0.001);
    this.lastFrame = now;
    const t = (now - this.startTime) * 0.001;
    this.modeTime += dt;

    // Suavização de áudio
    this.smoothAudio += (this.audioLevel - this.smoothAudio) * 0.22;

    // Alvos por modo
    if (this.mode === "forming") {
      this.targetScale = Math.min(1, 0.36 + this.modeTime * 0.2);
      this.targetRedMix = 0;
      this.targetAlpha = 1;
    } else if (this.mode === "aggressive") {
      // Expande agressivamente e recua com variações imprevisíveis
      const cycle = Math.sin(this.modeTime * 3.1) * 0.32 + Math.sin(this.modeTime * 6.7) * 0.14;
      this.targetScale = 1.06 + cycle;
      this.targetRedMix = 0.05;
      this.targetAlpha = 1;
      if (Math.random() < 0.08) this.triggerImpulse(0.9 + Math.random() * 0.7);
    } else if (this.mode === "demo_hold") {
      this.targetScale = 1.04 + Math.sin(this.modeTime * 4.4) * 0.065;
      this.targetRedMix = 0.88;
      this.targetAlpha = 1;
      if (Math.random() < 0.06) this.triggerImpulse(0.35);
    } else if (this.mode === "wave_exit") {
      this.waveProgress = Math.min(1, this.modeTime / 1.35);
      this.targetScale = 1;
      this.targetRedMix = Math.max(0, 0.88 * (1 - this.waveProgress * 1.4));
      this.targetAlpha = 1;
    } else if (this.mode === "wave_enter") {
      this.waveProgress = Math.min(1, this.modeTime / 1.45);
      this.targetScale = 1;
      this.targetRedMix = 0;
      this.targetAlpha = 1;
    } else if (this.mode === "recording") {
      this.targetScale = 1.06 + this.smoothAudio * 0.28;
      this.targetRedMix = 0.92;
      this.targetAlpha = 1;
      if (this.smoothAudio > 0.08) {
        this.triggerImpulse(this.smoothAudio * 0.55);
      }
    } else if (this.mode === "discard_pull") {
      this.targetScale = 0.92 - this.discardPull * 0.18;
      this.targetRedMix = 1;
      this.targetAlpha = 1 - this.discardPull * 0.25;
    } else if (this.mode === "speaking") {
      this.targetScale = 1.04 + this.smoothAudio * 0.22;
      this.targetRedMix = 0.12;
      this.targetAlpha = 0.22;
    } else if (this.mode === "morphed") {
      this.targetScale = 1.65;
      this.targetRedMix = 0;
      this.targetAlpha = 0;
    } else {
      // idle pronto para uso
      this.targetScale = 1 + Math.sin(t * 1.6) * 0.025;
      this.targetRedMix = 0;
      this.targetAlpha = 1;
    }

    this.scale += (this.targetScale - this.scale) * 0.12;
    this.redMix += (this.targetRedMix - this.redMix) * 0.1;
    this.alpha += (this.targetAlpha - this.alpha) * 0.1;

    // Atualiza o fundo Liquid Glass reativo à voz
    if (this.glassBgEl) {
      const glassEnergy =
        this.mode === "recording" || this.mode === "speaking"
          ? Math.min(1, 0.18 + this.smoothAudio * 1.15)
          : this.mode === "demo_hold"
            ? 0.35 + Math.sin(t * 4.2) * 0.12
            : 0.04;
      this.glassBgEl.style.setProperty("--audio-lvl", glassEnergy.toFixed(3));
      this.glassBgEl.style.setProperty("--rec-tint", this.redMix.toFixed(3));
    }

    // Física local de mola em cada vértice + ruído orgânico assimétrico (nunca círculo perfeito)
    const stiffness = this.mode === "aggressive" ? 18 : 11;
    const damping = this.mode === "aggressive" ? 0.87 : 0.91;
    for (let i = 0; i < this.N; i++) {
      const prev = this.disp[(i - 1 + this.N) % this.N];
      const next = this.disp[(i + 1) % this.N];
      const neighborPull = ((prev + next) * 0.5 - this.disp[i]) * 24;
      const spring = -this.disp[i] * stiffness;
      this.vel[i] = (this.vel[i] + (spring + neighborPull) * dt) * damping;
      this.disp[i] += this.vel[i] * dt * 10;
    }

    this._render(t, dt);
  }

  _render(t, dt) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    if (this.alpha < 0.01) return;

    ctx.save();
    ctx.globalAlpha = this.alpha;

    // Modo Onda saindo / entrando da tela (Cena 3 -> Transição de perspectiva -> Studio)
    if (this.mode === "wave_exit" || this.mode === "wave_enter") {
      this._renderLiquidWaveTransition(ctx, t);
      ctx.restore();
      return;
    }

    // Ondas de choque sutis
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.r += rp.speed * dt;
      rp.alpha -= dt * 0.55;
      if (rp.alpha <= 0) {
        this.ripples.splice(i, 1);
        continue;
      }
      ctx.beginPath();
      ctx.arc(this.cx, this.cy, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle =
        this.redMix > 0.35
          ? `rgba(255, 110, 134, ${rp.alpha * 0.55})`
          : `rgba(155, 228, 255, ${rp.alpha * 0.45})`;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Sub-bolhas de vidro líquido coalescendo na Cena 1
    if (this.mode === "forming") {
      const p = Math.min(1, this.modeTime / 3.4);
      const ease = 1 - Math.pow(1 - p, 3);
      for (const d of this.droplets) {
        const curDist = d.dist * (1 - ease);
        if (curDist < 6) continue;
        const a = d.ang + t * 0.65 + Math.sin(t * 1.4 + d.phase) * 0.2;
        const dx = this.cx + Math.cos(a) * curDist;
        const dy = this.cy + Math.sin(a) * curDist;
        const dr = d.r * (1 - ease * 0.55);
        this._drawGlassBlob(ctx, dx, dy, dr, t + d.phase, 0.25, 0);
      }
    }

    // Bolha principal orgânica (meio torta, com variações locais vivas)
    const offsetY = -this.discardPull * 64;
    this._drawMainOrganicBubble(ctx, this.cx, this.cy + offsetY, this.baseRadius * this.scale, t);

    ctx.restore();
  }

  _drawMainOrganicBubble(ctx, cx, cy, R, t) {
    const pts = [];
    const ampBase =
      this.mode === "aggressive"
        ? 18
        : this.mode === "recording"
          ? 11 + this.smoothAudio * 24
          : this.mode === "demo_hold"
            ? 10
            : 8.5;

    for (let i = 0; i < this.N; i++) {
      const ang = (i / this.N) * Math.PI * 2;
      // Assimetria orgânica permanente + ondulação fluida contínua
      const asym =
        Math.sin(ang * 2 + 0.6 + t * 0.7) * 6.5 +
        Math.cos(ang * 3 - 0.9 - t * 1.1) * 5.2 +
        Math.sin(ang * 5 + t * 1.8 + this.seeds[i] * 0.15) * (ampBase * 0.34) +
        Math.cos(ang * 7 - t * 2.3) * (ampBase * 0.18);
      const localSpring = Math.max(-28, Math.min(34, this.disp[i] * 1.6));
      const r = Math.max(24, R + asym + localSpring);
      pts.push({
        x: cx + Math.cos(ang) * r,
        y: cy + Math.sin(ang) * r
      });
    }

    // Paleta vidro líquido interpolando suavemente azul/cristal <-> vermelho gravação
    const rm = this.redMix;
    const c1 = [Math.round(180 + rm * 75), Math.round(234 - rm * 124), Math.round(255 - rm * 115)];
    const c2 = [Math.round(92 + rm * 150), Math.round(174 - rm * 128), Math.round(255 - rm * 175)];
    const c3 = [Math.round(74 + rm * 116), Math.round(96 - rm * 74), Math.round(232 - rm * 165)];

    // Halo externo suave
    const halo = ctx.createRadialGradient(cx, cy, R * 0.3, cx, cy, R * 1.85);
    halo.addColorStop(0, `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, ${0.22 + this.smoothAudio * 0.25})`);
    halo.addColorStop(0.55, `rgba(${c3[0]}, ${c3[1]}, ${c3[2]}, ${0.09 + this.smoothAudio * 0.12})`);
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.85, 0, Math.PI * 2);
    ctx.fill();

    // Path suave fechado (Catmull/quadrático)
    const traceBlob = () => {
      ctx.beginPath();
      for (let i = 0; i < this.N; i++) {
        const p0 = pts[i];
        const p1 = pts[(i + 1) % this.N];
        const mx = (p0.x + p1.x) * 0.5;
        const my = (p0.y + p1.y) * 0.5;
        if (i === 0) {
          const prev = pts[this.N - 1];
          ctx.moveTo((prev.x + p0.x) * 0.5, (prev.y + p0.y) * 0.5);
        }
        ctx.quadraticCurveTo(p0.x, p0.y, mx, my);
      }
      ctx.closePath();
    };

    // Corpo Liquid Glass translúcido
    traceBlob();
    const bodyGrad = ctx.createRadialGradient(
      cx - R * 0.32,
      cy - R * 0.35,
      R * 0.08,
      cx + R * 0.1,
      cy + R * 0.15,
      R * 1.18
    );
    bodyGrad.addColorStop(0, `rgba(255, 255, 255, 0.58)`);
    bodyGrad.addColorStop(0.28, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, 0.34)`);
    bodyGrad.addColorStop(0.68, `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, 0.22)`);
    bodyGrad.addColorStop(1, `rgba(${c3[0]}, ${c3[1]}, ${c3[2]}, 0.42)`);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Refração interna aquosa (clip dentro da bolha)
    ctx.save();
    traceBlob();
    ctx.clip();

    // Cáustica líquida interna em movimento
    const swirlX = cx + Math.cos(t * 1.2) * R * 0.26;
    const swirlY = cy + Math.sin(t * 1.5) * R * 0.22;
    const innerCaustic = ctx.createRadialGradient(swirlX, swirlY, 4, swirlX, swirlY, R * 0.82);
    innerCaustic.addColorStop(0, `rgba(255, 255, 255, ${0.38 + this.smoothAudio * 0.25})`);
    innerCaustic.addColorStop(0.45, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, 0.16)`);
    innerCaustic.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = innerCaustic;
    ctx.fillRect(cx - R * 1.5, cy - R * 1.5, R * 3, R * 3);

    // Reflexo especular superior (vidro líquido)
    ctx.beginPath();
    ctx.ellipse(cx - R * 0.28, cy - R * 0.36, R * 0.34, R * 0.16, -0.52, 0, Math.PI * 2);
    const specGrad = ctx.createLinearGradient(cx - R * 0.5, cy - R * 0.5, cx, cy - R * 0.1);
    specGrad.addColorStop(0, "rgba(255, 255, 255, 0.72)");
    specGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = specGrad;
    ctx.fill();

    // Contra-reflexo inferior sutil
    ctx.beginPath();
    ctx.ellipse(cx + R * 0.24, cy + R * 0.42, R * 0.28, R * 0.1, -0.35, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, 0.32)`;
    ctx.fill();
    ctx.restore();

    // Borda de vidro cromática nítida
    traceBlob();
    const rimGrad = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
    rimGrad.addColorStop(0, "rgba(255, 255, 255, 0.85)");
    rimGrad.addColorStop(0.48, `rgba(${c1[0]}, ${c1[1]}, ${c1[2]}, 0.62)`);
    rimGrad.addColorStop(1, `rgba(${c2[0]}, ${c2[1]}, ${c2[2]}, 0.75)`);
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 2.1;
    ctx.stroke();
  }

  _drawGlassBlob(ctx, x, y, r, t, wobble, redMix) {
    ctx.beginPath();
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const dr = r + Math.sin(a * 3 + t * 3.1) * r * wobble * 0.22;
      const px = x + Math.cos(a) * dr;
      const py = y + Math.sin(a) * dr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r * 1.1);
    g.addColorStop(0, "rgba(255,255,255,0.65)");
    g.addColorStop(0.55, redMix > 0.3 ? "rgba(255,115,140,0.28)" : "rgba(145,220,255,0.28)");
    g.addColorStop(1, "rgba(95,140,255,0.12)");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  _renderLiquidWaveTransition(ctx, t) {
    const p = this.waveProgress;
    if (this.mode === "wave_exit") {
      // Bolha se desfaz numa onda líquida horizontal que sai da tela para a direita/cima
      const ease = p * p * (3 - 2 * p);
      const waveY = this.cy - ease * this.h * 0.56;
      const spreadX = this.cx + ease * this.w * 0.72;
      const amp = (1 - ease * 0.3) * 48;

      if (ease < 0.45) {
        ctx.save();
        ctx.globalAlpha = (1 - ease / 0.45) * 0.9;
        this._drawMainOrganicBubble(ctx, this.cx + ease * 140, this.cy - ease * 60, this.baseRadius * (1 - ease * 0.5), t);
        ctx.restore();
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - Math.max(0, ease - 0.65) / 0.35);
      for (let layer = 0; layer < 3; layer++) {
        ctx.beginPath();
        const yOff = (layer - 1) * 14;
        for (let x = -40; x <= this.w + 40; x += 18) {
          const dist = Math.abs(x - spreadX);
          const env = Math.exp(-(dist * dist) / (2 * 260 * 260));
          const y = waveY + yOff + Math.sin(x * 0.018 - t * 9 + layer) * amp * env;
          if (x === -40) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = layer === 1 ? "rgba(255, 255, 255, 0.85)" : "rgba(126, 240, 255, 0.55)";
        ctx.lineWidth = layer === 1 ? 3.2 : 1.8;
        ctx.shadowColor = "rgba(100, 220, 255, 0.85)";
        ctx.shadowBlur = 18;
        ctx.stroke();
      }
      ctx.restore();
    } else {
      // wave_enter: a onda surge debaixo da tela subindo até o centro e forma a bolha pronta!
      const ease = 1 - Math.pow(1 - p, 3);
      const waveY = this.h + 60 - ease * (this.h * 0.5 + 60);

      if (ease < 0.78) {
        const waveFade = 1 - Math.max(0, ease - 0.45) / 0.33;
        ctx.save();
        ctx.globalAlpha = waveFade;
        for (let layer = 0; layer < 3; layer++) {
          ctx.beginPath();
          const yOff = (layer - 1) * 12;
          for (let x = 0; x <= this.w; x += 16) {
            const dx = Math.abs(x - this.cx);
            const env = Math.exp(-(dx * dx) / (2 * 280 * 280));
            const y = waveY + yOff - Math.cos((x - this.cx) * 0.015) * 42 * env + Math.sin(x * 0.025 + t * 8 + layer) * 16 * env;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = layer === 1 ? "rgba(255, 255, 255, 0.9)" : "rgba(126, 240, 255, 0.62)";
          ctx.lineWidth = layer === 1 ? 3.4 : 1.8;
          ctx.shadowColor = "rgba(110, 225, 255, 0.9)";
          ctx.shadowBlur = 22;
          ctx.stroke();
        }
        ctx.restore();
      }

      if (ease > 0.35) {
        const bProg = Math.min(1, (ease - 0.35) / 0.65);
        const bEase = 1 - Math.pow(1 - bProg, 3);
        ctx.save();
        ctx.globalAlpha = bEase;
        const curY = this.cy + (1 - bEase) * 120;
        this._drawMainOrganicBubble(ctx, this.cx, curY, this.baseRadius * (0.45 + bEase * 0.55), t);
        ctx.restore();
      }
    }
  }

  dispose() {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this._onResize) window.removeEventListener("resize", this._onResize);
  }
}

// ----------------------------------------------------------------------------
// 5. Orquestrador Principal do Perssona AI Studio
// ----------------------------------------------------------------------------
class PerssonaAIStudio {
  constructor() {
    this.overlay = null;
    this.space3d = null;
    this.bubble = null;
    this.isOpen = false;
    this.introTimers = [];
    this.introRunning = false;

    // Estado do Tutorial (12 popups) & Epochs
    this.tutorialActive = false;
    this.tutorialStep = 0; // 1..12
    this.phrases = buildUniqueSessionPhrases(8);
    this.recordings = []; // { phrase, tone, blobUrl, durationMs, avgPitchHint }
    this.epochs = 0;

    // Gravador real
    this.isHolding = false;
    this.holdStartY = 0;
    this.isDiscarding = false;
    this.mediaStream = null;
    this.mediaRecorder = null;
    this.audioCtx = null;
    this.analyser = null;
    this.recChunks = [];
    this.recStartMs = 0;
    this.recTimerId = 0;
    this.micMeterRaf = 0;
    this.speakingSynth = false;

    this._loadSavedProfile();
  }

  _loadSavedProfile() {
    try {
      const raw = JSON.parse(localStorage.getItem(PERSSONA_DATA_KEY) || "null");
      if (raw && typeof raw.epochs === "number") {
        this.epochs = raw.epochs;
      }
    } catch {}
  }

  _saveProfile() {
    try {
      localStorage.setItem(
        PERSSONA_DATA_KEY,
        JSON.stringify({
          epochs: this.epochs,
          takesCount: this.recordings.length,
          updatedAt: new Date().toISOString()
        })
      );
    } catch {}
  }

  _ensureDom() {
    if (this.overlay) return;
    const el = document.createElement("div");
    el.id = "sp-perssona-overlay";
    el.className = "sp-perssona-overlay";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", "Perssona AI Studio");
    el.hidden = true;

    el.innerHTML = `
      <canvas class="sp-perssona-space-canvas" id="sp-perssona-space-canvas"></canvas>
      <div class="sp-perssona-glass-bg" id="sp-perssona-glass-bg"></div>
      <canvas class="sp-perssona-bubble-canvas" id="sp-perssona-bubble-canvas"></canvas>

      <div class="sp-perssona-demo-cursor" id="sp-perssona-demo-cursor" aria-hidden="true">
        <span class="sp-perssona-demo-cursor-ring"></span>
        <svg viewBox="0 0 24 24" fill="none">
          <path d="M5.5 3.2L19.4 13.6L12.6 14.5L9.4 20.8L5.5 3.2Z" fill="#ffffff" stroke="#080c14" stroke-width="1.4" stroke-linejoin="round"/>
        </svg>
      </div>

      <div class="sp-perssona-hud">
        <header class="sp-perssona-topbar">
          <div class="sp-perssona-brand">
            <span class="sp-perssona-brand-dot" aria-hidden="true"></span>
            <strong>Perssona AI</strong>
            <span class="sp-perssona-beta-pill">BETA</span>
          </div>
          <div class="sp-perssona-top-actions">
            <span class="sp-perssona-epochs-chip" id="sp-perssona-epochs-chip">
              <i class="fa-solid fa-layer-group" aria-hidden="true"></i>
              <span>Epochs: <b id="sp-perssona-epochs-val">${this.epochs}</b></span>
            </span>
            <button type="button" class="sp-perssona-icon-btn" id="sp-perssona-replay-intro" title="Rever comercial 3D">
              <i class="fa-solid fa-film" aria-hidden="true"></i><span>Rever intro</span>
            </button>
            <button type="button" class="sp-perssona-icon-btn is-close" id="sp-perssona-close" aria-label="Fechar Perssona AI" title="Fechar (Esc)">
              <i class="fa-solid fa-xmark" aria-hidden="true"></i>
            </button>
          </div>
        </header>
      </div>

      <div class="sp-perssona-cinema-caption" id="sp-perssona-cinema-caption">
        <small id="sp-perssona-cinema-kicker">PERSSONA AI · BETA</small>
        <h2 id="sp-perssona-cinema-title"></h2>
      </div>
      <button type="button" class="sp-perssona-skip-intro" id="sp-perssona-skip-intro" hidden>
        Pular intro <i class="fa-solid fa-forward-step" aria-hidden="true"></i>
      </button>

      <div class="sp-perssona-phrase-wrap" id="sp-perssona-phrase-wrap">
        <span class="sp-perssona-tone-pill" id="sp-perssona-tone-pill">Tom Natural</span>
        <p class="sp-perssona-phrase-text" id="sp-perssona-phrase-text"></p>
      </div>

      <div class="sp-perssona-hold-hud" id="sp-perssona-hold-hud">
        <div class="sp-perssona-hold-label" id="sp-perssona-hold-label">Clique e segure para falar</div>
        <div class="sp-perssona-hold-timer" id="sp-perssona-hold-timer">00:00</div>
      </div>

      <aside class="sp-perssona-side-dock" id="sp-perssona-side-dock" hidden></aside>

      <section class="sp-perssona-morph-modal" id="sp-perssona-morph-modal" hidden aria-label="Teste de voz Perssona AI">
        <div class="sp-perssona-morph-head">
          <div>
            <h3>Sua voz no Perssona AI</h3>
            <small id="sp-perssona-morph-sub">Modelo calibrado com seus epochs gravados</small>
          </div>
          <span class="sp-perssona-beta-pill">EPOCHS ATIVOS</span>
        </div>

        <div class="sp-perssona-tts-row">
          <input
            type="text"
            class="sp-perssona-tts-input"
            id="sp-perssona-tts-input"
            placeholder="Digite qualquer frase para ouvir com a sua voz..."
            value="Olá! Essa é a minha nova voz generativa criada dentro do Perssona AI."
          />
          <button type="button" class="sp-perssona-listen-btn" id="sp-perssona-listen-btn">
            <i class="fa-solid fa-volume-high" aria-hidden="true"></i><span>Ouvir</span>
          </button>
        </div>

        <div class="sp-perssona-voice-meter">
          <span id="sp-perssona-voice-status">Pronto para sintetizar com <strong id="sp-perssona-morph-epochs">${this.epochs}</strong> epochs</span>
          <span class="sp-perssona-wave-bars" id="sp-perssona-wave-bars" aria-hidden="true">
            <i></i><i></i><i></i><i></i><i></i><i></i>
          </span>
        </div>

        <div class="sp-perssona-build-progress" id="sp-perssona-build-progress" hidden>
          <div class="sp-perssona-build-progress-head">
            <span id="sp-perssona-build-label">Compilando pacote neural de epochs...</span>
            <span id="sp-perssona-build-pct">0%</span>
          </div>
          <div class="sp-perssona-build-track">
            <div class="sp-perssona-build-fill" id="sp-perssona-build-fill"></div>
          </div>
        </div>

        <div class="sp-perssona-morph-actions">
          <button type="button" class="sp-perssona-btn is-primary" id="sp-perssona-btn-create">
            <i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i><span>Avançar para criar modelo</span>
          </button>
          <button type="button" class="sp-perssona-btn" id="sp-perssona-btn-rerecord">
            <i class="fa-solid fa-rotate-left" aria-hidden="true"></i><span>Regravar frases</span>
          </button>
          <button type="button" class="sp-perssona-btn" id="sp-perssona-btn-improve">
            <i class="fa-solid fa-sparkles" aria-hidden="true"></i><span>Melhorar voz</span>
          </button>
        </div>

        <p class="sp-perssona-morph-footnote">Lembrando que é possível aprimorar e regravar as vozes depois.</p>
      </section>
    `;

    document.body.appendChild(el);
    this.overlay = el;

    // Bind eventos globais do Studio
    el.querySelector("#sp-perssona-close").addEventListener("click", () => this.close());
    el.querySelector("#sp-perssona-skip-intro").addEventListener("click", () => this.finishIntroImmediately());
    el.querySelector("#sp-perssona-replay-intro").addEventListener("click", () => this.playCommercialIntro());

    // Parallax leve no universo 3D
    el.addEventListener("pointermove", (ev) => {
      const nx = (ev.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (ev.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      this.space3d?.setPointer(nx, ny);
      if (this.isHolding) {
        const deltaY = ev.clientY - this.holdStartY;
        const pull = Math.max(0, Math.min(1, -deltaY / 110));
        this.bubble?.setDiscardPull(pull);
        const discarding = deltaY < -65;
        if (discarding !== this.isDiscarding) {
          this.isDiscarding = discarding;
          this._updateHoldHudState();
        }
      }
    });

    // Interação de Clique e Segure na Bolha
    const bubbleCanvas = el.querySelector("#sp-perssona-bubble-canvas");
    bubbleCanvas.addEventListener("pointerdown", (ev) => {
      if (!this._canRecordNow()) return;
      if (!this.bubble?.hitTest(ev.clientX, ev.clientY)) return;
      ev.preventDefault();
      bubbleCanvas.setPointerCapture?.(ev.pointerId);
      this._startHoldRecording(ev.clientY);
    });

    const releaseHandler = () => {
      if (!this.isHolding) return;
      this._stopHoldRecording();
    };
    window.addEventListener("pointerup", releaseHandler);
    window.addEventListener("pointercancel", releaseHandler);

    // Eventos do Popup Morph de Teste de Voz
    el.querySelector("#sp-perssona-listen-btn").addEventListener("click", () => this._speakPreviewText());
    el.querySelector("#sp-perssona-tts-input").addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") {
        ev.preventDefault();
        this._speakPreviewText();
      }
    });
    el.querySelector("#sp-perssona-btn-create").addEventListener("click", () => this._startModelBuild());
    el.querySelector("#sp-perssona-btn-rerecord").addEventListener("click", () => this._restartPhraseRecording(false));
    el.querySelector("#sp-perssona-btn-improve").addEventListener("click", () => this._restartPhraseRecording(true));

    // Esc fecha
    this._onKeyDown = (ev) => {
      if (ev.key === "Escape" && this.isOpen) this.close();
    };
    window.addEventListener("keydown", this._onKeyDown);
  }

  open({ forceIntro = false } = {}) {
    if (!isRealDesktopComputer()) {
      alert("Perssona AI (Beta) é exclusivo para computadores com tela desktop e mouse/trackpad.");
      return;
    }

    this._ensureDom();
    this.isOpen = true;
    this.overlay.hidden = false;
    requestAnimationFrame(() => this.overlay.classList.add("is-visible"));

    // Inicializa 3D e Liquid Glass
    if (!this.space3d) {
      this.space3d = new PerssonaSpace3D(this.overlay.querySelector("#sp-perssona-space-canvas"));
      void this.space3d.init();
    }
    if (!this.bubble) {
      this.bubble = new PerssonaLiquidBubble(
        this.overlay.querySelector("#sp-perssona-bubble-canvas"),
        this.overlay.querySelector("#sp-perssona-glass-bg")
      );
    }

    this._updateEpochsUi();
    this._hideMorphModal();
    this._hidePhraseHud();

    const introSeen = (() => {
      try { return localStorage.getItem(INTRO_SEEN_KEY) === "1"; } catch { return false; }
    })();

    if (!introSeen || forceIntro) {
      this.playCommercialIntro();
    } else {
      this.finishIntroImmediately();
    }
  }

  close() {
    this.isOpen = false;
    this._clearIntroTimers();
    this._stopMicStream();
    try { window.speechSynthesis?.cancel?.(); } catch {}
    if (this.overlay) {
      this.overlay.classList.remove("is-visible");
      setTimeout(() => {
        if (!this.isOpen && this.overlay) this.overlay.hidden = true;
      }, 420);
    }
  }

  // --------------------------------------------------------------------------
  // Comercial Motion Graphics 3D (3 Cenas + Onda saindo/voltando com perspectiva)
  // --------------------------------------------------------------------------
  _clearIntroTimers() {
    for (const id of this.introTimers) clearTimeout(id);
    this.introTimers = [];
    this.introRunning = false;
  }

  _schedule(ms, fn) {
    const id = setTimeout(fn, ms);
    this.introTimers.push(id);
  }

  _setCinemaCaption(kicker, title, show = true) {
    const wrap = this.overlay.querySelector("#sp-perssona-cinema-caption");
    const kEl = this.overlay.querySelector("#sp-perssona-cinema-kicker");
    const tEl = this.overlay.querySelector("#sp-perssona-cinema-title");
    if (kEl) kEl.textContent = kicker;
    if (tEl) tEl.textContent = title;
    wrap?.classList.toggle("is-show", show);
  }

  playCommercialIntro() {
    this._clearIntroTimers();
    this.introRunning = true;
    this._hideSideDock();
    this._hideMorphModal();
    this._hidePhraseHud();

    const skipBtn = this.overlay.querySelector("#sp-perssona-skip-intro");
    const cursorEl = this.overlay.querySelector("#sp-perssona-demo-cursor");
    const bubbleCanvas = this.overlay.querySelector("#sp-perssona-bubble-canvas");
    bubbleCanvas.classList.remove("is-interactive");
    if (skipBtn) skipBtn.hidden = false;
    cursorEl?.classList.remove("is-visible", "is-pressing");

    // CENA 1 (0s - 4.0s): Formas de vidro líquido se formando como água + zoom cinematográfico
    this.bubble.setMode("forming");
    this.space3d?.setCameraTarget({ x: -1.8, y: 1.2, z: 11.2, lx: -0.6, ly: -0.2, lz: -1.2, fov: 44 }, 0.032);
    this._setCinemaCaption("PERSSONA AI · BETA", "Vidro líquido. Identidade viva.", true);

    this._schedule(1900, () => {
      // Troca dinâmica de perspectiva com leve zoom nos detalhes minimalistas
      this.space3d?.setCameraTarget({ x: 1.4, y: 0.35, z: 7.4, lx: -0.9, ly: -0.45, lz: -1.8, fov: 36 }, 0.038);
    });

    // CENA 2 (4.0s - 7.6s): Bolha orgânica expandindo agressivamente e recuando (scriptada, sem keyframes)
    this._schedule(4000, () => {
      this.bubble.setMode("aggressive");
      this.space3d?.setCameraTarget({ x: 2.6, y: -0.5, z: 8.6, lx: -1.2, ly: -0.3, lz: -1.5, fov: 40 }, 0.042);
      this._setCinemaCaption("FÍSICA REATIVA EM TEMPO REAL", "Cada pulso responde à sua presença.", true);
    });

    // CENA 3 (7.6s - 11.8s): Cursor visual surge, clica e segura -> fica avermelhada pulsando suavemente
    this._schedule(7600, () => {
      this.bubble.setMode("idle");
      this.space3d?.setCameraTarget({ x: 0.4, y: 0.2, z: 9.0, lx: -0.8, ly: -0.35, lz: -1.6, fov: 39 }, 0.035);
      this._setCinemaCaption("TOQUE, FALE, CRIE", "Segure para capturar sua voz.", true);

      if (cursorEl) {
        const startX = window.innerWidth * 0.72;
        const startY = window.innerHeight * 0.74;
        cursorEl.style.transition = "none";
        cursorEl.style.transform = `translate3d(${startX}px, ${startY}px, 0)`;
        cursorEl.classList.add("is-visible");

        requestAnimationFrame(() => {
          cursorEl.style.transition = "transform 950ms cubic-bezier(0.16, 1, 0.3, 1), opacity 260ms ease";
          cursorEl.style.transform = `translate3d(${window.innerWidth * 0.5 + 8}px, ${window.innerHeight * 0.5 + 8}px, 0)`;
        });
      }
    });

    // Cursor clica e segura (8.7s) -> bolha fica suavemente avermelhada e pulsa
    this._schedule(8750, () => {
      cursorEl?.classList.add("is-pressing");
      this.bubble.setMode("demo_hold");
      this.space3d?.setCameraTarget({ x: 0.1, y: 0.05, z: 7.9, lx: -0.6, ly: -0.25, lz: -1.6, fov: 37 }, 0.04);
    });

    // Cursor solta (10.9s) -> bolha se desfaz em onda que sai da tela + câmera troca de perspectiva
    this._schedule(10900, () => {
      cursorEl?.classList.remove("is-pressing", "is-visible");
      this._setCinemaCaption("", "", false);
      this.bubble.setMode("wave_exit");
      this.space3d?.setCameraTarget({ x: -3.2, y: 1.8, z: 10.6, lx: -1.6, ly: -0.6, lz: -2.2, fov: 46 }, 0.055);
    });

    // Onda ressurge debaixo da tela para o centro formando a mesma bolha pronta para uso (12.25s)
    this._schedule(12250, () => {
      this.bubble.setMode("wave_enter");
      this.space3d?.setCameraTarget({ x: 0.35, y: 0.15, z: 9.2, lx: -1.25, ly: -0.5, lz: -2.0, fov: 41 }, 0.036);
    });

    // Final do comercial (13.8s) -> Studio pronto + pergunta do tutorial na lateral direita
    this._schedule(13800, () => {
      try { localStorage.setItem(INTRO_SEEN_KEY, "1"); } catch {}
      this.finishIntroImmediately();
    });
  }

  finishIntroImmediately() {
    this._clearIntroTimers();
    const skipBtn = this.overlay.querySelector("#sp-perssona-skip-intro");
    const cursorEl = this.overlay.querySelector("#sp-perssona-demo-cursor");
    if (skipBtn) skipBtn.hidden = true;
    cursorEl?.classList.remove("is-visible", "is-pressing");
    this._setCinemaCaption("", "", false);

    this.bubble.setMode("idle");
    this.space3d?.setCameraTarget({ x: 0.35, y: 0.15, z: 9.2, lx: -1.25, ly: -0.5, lz: -2.0, fov: 41 }, 0.036);
    this._showTutorialPromptDock();
  }

  // --------------------------------------------------------------------------
  // Tutorial Lateral Direito: Pergunta inicial + 12 Popups
  // --------------------------------------------------------------------------
  _hideSideDock() {
    const dock = this.overlay.querySelector("#sp-perssona-side-dock");
    if (!dock) return;
    dock.classList.remove("is-show");
    dock.hidden = true;
  }

  _showSideDock(html) {
    const dock = this.overlay.querySelector("#sp-perssona-side-dock");
    if (!dock) return;
    dock.innerHTML = html;
    dock.hidden = false;
    requestAnimationFrame(() => dock.classList.add("is-show"));
  }

  _showTutorialPromptDock() {
    this.tutorialActive = false;
    this.tutorialStep = 0;
    this._hidePhraseHud();
    this.overlay.querySelector("#sp-perssona-bubble-canvas").classList.remove("is-interactive");

    this._showSideDock(`
      <div class="sp-perssona-card">
        <div class="sp-perssona-step-meta">
          <span class="sp-perssona-step-badge">PERSSONA AI STUDIO</span>
          <span class="sp-perssona-beta-pill">BETA</span>
        </div>
        <h3>Vamos começar pelo tutorial?</h3>
        <p>Aprenda em poucos passos como gravar sua voz em epochs e criar sua alma gêmea de IA dentro do StreamPix.</p>
        <div class="sp-perssona-card-actions">
          <button type="button" class="sp-perssona-btn is-primary" id="sp-p-tut-yes">Sim</button>
          <button type="button" class="sp-perssona-btn is-ghost" id="sp-p-tut-skip">Pular</button>
        </div>
      </div>
    `);

    this.overlay.querySelector("#sp-p-tut-yes")?.addEventListener("click", () => {
      this.tutorialActive = true;
      this.phrases = buildUniqueSessionPhrases(8);
      this.recordings = [];
      this._renderTutorialStep(1);
    });

    this.overlay.querySelector("#sp-p-tut-skip")?.addEventListener("click", () => {
      this._skipTutorialIntoStudio();
    });
  }

  _skipTutorialIntoStudio() {
    this.tutorialActive = false;
    this._hideSideDock();
    if (this.epochs <= 0) this.epochs = 15;
    this._updateEpochsUi();
    this._openMorphPreviewModal();
  }

  _renderTutorialStep(step) {
    this.tutorialStep = step;
    const pct = Math.round((step / 12) * 100);
    const bubbleCanvas = this.overlay.querySelector("#sp-perssona-bubble-canvas");

    // PASSO 1/12
    if (step === 1) {
      this._hidePhraseHud();
      bubbleCanvas.classList.remove("is-interactive");
      this._showSideDock(`
        <div class="sp-perssona-card">
          <div class="sp-perssona-step-meta">
            <span class="sp-perssona-step-badge">PASSO 1 DE 12</span>
            <div class="sp-perssona-step-bar"><div class="sp-perssona-step-bar-fill" style="width:${pct}%"></div></div>
          </div>
          <h3>Bem vindo ao Perssona AI!</h3>
          <p>Aqui, você pode criar modelos generativos com sua voz, personalidade, sua alma gêmea de IA.</p>
          <div class="sp-perssona-card-actions">
            <button type="button" class="sp-perssona-btn is-primary" id="sp-p-next">Entendi</button>
            <button type="button" class="sp-perssona-btn is-ghost" id="sp-p-skip">Pular tutorial</button>
          </div>
        </div>
      `);
      this.overlay.querySelector("#sp-p-next")?.addEventListener("click", () => this._renderTutorialStep(2));
      this.overlay.querySelector("#sp-p-skip")?.addEventListener("click", () => this._skipTutorialIntoStudio());
      return;
    }

    // PASSO 2/12
    if (step === 2) {
      this._showSideDock(`
        <div class="sp-perssona-card">
          <div class="sp-perssona-step-meta">
            <span class="sp-perssona-step-badge">PASSO 2 DE 12</span>
            <div class="sp-perssona-step-bar"><div class="sp-perssona-step-bar-fill" style="width:${pct}%"></div></div>
          </div>
          <h3>Vamos começar pelo básico.</h3>
          <p>Cada gravação feita da sua voz, será alguns epochs adicionados ao pacote, e isso tornará a gravação melhor, e ainda mais fiel! Em personalidade, e tonalidade!</p>
          <div class="sp-perssona-card-actions">
            <button type="button" class="sp-perssona-btn is-primary" id="sp-p-next">Entendi</button>
            <button type="button" class="sp-perssona-btn is-ghost" id="sp-p-skip">Pular tutorial</button>
          </div>
        </div>
      `);
      this.overlay.querySelector("#sp-p-next")?.addEventListener("click", () => this._renderTutorialStep(3));
      this.overlay.querySelector("#sp-p-skip")?.addEventListener("click", () => this._skipTutorialIntoStudio());
      return;
    }

    // PASSO 3/12
    if (step === 3) {
      this._showSideDock(`
        <div class="sp-perssona-card">
          <div class="sp-perssona-step-meta">
            <span class="sp-perssona-step-badge">PASSO 3 DE 12</span>
            <div class="sp-perssona-step-bar"><div class="sp-perssona-step-bar-fill" style="width:${pct}%"></div></div>
          </div>
          <h3>Vamos começar aprendendo</h3>
          <p>Primeiro, vamos gravar as frases suas, mas você pode falar oque quiser, e do tom que quiser, só segue o script de tons e fala para melhorar ainda mais os resultados!</p>
          <div class="sp-perssona-card-actions">
            <button type="button" class="sp-perssona-btn is-primary" id="sp-p-start-rec">Certo, começar</button>
            <button type="button" class="sp-perssona-btn is-ghost" id="sp-p-skip">Pular</button>
          </div>
        </div>
      `);
      this.overlay.querySelector("#sp-p-start-rec")?.addEventListener("click", () => this._renderTutorialStep(4));
      this.overlay.querySelector("#sp-p-skip")?.addEventListener("click", () => this._skipTutorialIntoStudio());
      return;
    }

    // PASSOS 4..11 (8 frases únicas com gravação na bolha)
    if (step >= 4 && step <= 11) {
      const idx = step - 4;
      const item = this.phrases[idx] || PHRASE_TEMPLATES[idx % PHRASE_TEMPLATES.length];
      bubbleCanvas.classList.add("is-interactive");
      this.bubble.setMode("idle");
      this.bubble.triggerImpulse(0.65);

      // Frase de 3 linhas acima da bolha
      const phraseWrap = this.overlay.querySelector("#sp-perssona-phrase-wrap");
      const tonePill = this.overlay.querySelector("#sp-perssona-tone-pill");
      const phraseText = this.overlay.querySelector("#sp-perssona-phrase-text");
      if (tonePill) tonePill.textContent = `${item.tone} · Frase ${idx + 1}/8`;
      if (phraseText) phraseText.textContent = item.lines.join(" ");
      phraseWrap?.classList.add("is-show");

      // Prompt abaixo da bolha
      this._showHoldHud("Clique e segure para falar", "00:00");

      this._showSideDock(`
        <div class="sp-perssona-card">
          <div class="sp-perssona-step-meta">
            <span class="sp-perssona-step-badge">PASSO ${step} DE 12</span>
            <div class="sp-perssona-step-bar"><div class="sp-perssona-step-bar-fill" style="width:${pct}%"></div></div>
          </div>
          <h3>Capture a frase ${idx + 1} de 8</h3>
          <p>Segure a bolha central e leia no estilo <strong>${item.tone}</strong>. Cada gravação adiciona <strong>+15 epochs</strong> ao seu modelo vocal.</p>
          <div class="sp-perssona-stat-row">
            <div class="sp-perssona-stat-box"><span>Epochs no pacote</span><strong>${this.epochs}</strong></div>
            <div class="sp-perssona-stat-box"><span>Frases gravadas</span><strong>${this.recordings.length} / 8</strong></div>
          </div>
          <div class="sp-perssona-card-actions">
            <button type="button" class="sp-perssona-btn is-ghost" id="sp-p-skip-phrase">Pular frase</button>
          </div>
        </div>
      `);

      this.overlay.querySelector("#sp-p-skip-phrase")?.addEventListener("click", () => {
        this.epochs += 5;
        this._updateEpochsUi();
        this._renderTutorialStep(step + 1);
      });
      return;
    }

    // PASSO 12/12 — Parabéns + Botão Iniciar (faz morph da bolha para o Popup de Preview)
    if (step === 12) {
      this._hidePhraseHud();
      bubbleCanvas.classList.remove("is-interactive");
      this.bubble.setMode("idle");
      this.bubble.triggerImpulse(1.2);
      this.space3d?.setCameraTarget({ x: -0.2, y: 0.2, z: 8.2, lx: -1.1, ly: -0.4, lz: -1.8, fov: 39 }, 0.036);

      this._showSideDock(`
        <div class="sp-perssona-card">
          <div class="sp-perssona-step-meta">
            <span class="sp-perssona-step-badge">PASSO 12 DE 12 · CONCLUÍDO</span>
            <div class="sp-perssona-step-bar"><div class="sp-perssona-step-bar-fill" style="width:100%"></div></div>
          </div>
          <h3>Parabéns! Seu pacote vocal está pronto.</h3>
          <p>Você capturou suas tonalidades e acumulou <strong>${this.epochs} epochs</strong> iniciais. Clique em <strong>Iniciar</strong> para testar sua voz ao vivo.</p>
          <div class="sp-perssona-stat-row">
            <div class="sp-perssona-stat-box"><span>Total de Epochs</span><strong>${this.epochs}</strong></div>
            <div class="sp-perssona-stat-box"><span>Fidelidade Base</span><strong>${Math.min(99, 64 + this.recordings.length * 4)}%</strong></div>
          </div>
          <div class="sp-perssona-card-actions">
            <button type="button" class="sp-perssona-btn is-primary" id="sp-p-finish-start">
              <i class="fa-solid fa-play" aria-hidden="true"></i><span>Iniciar</span>
            </button>
          </div>
        </div>
      `);

      this.overlay.querySelector("#sp-p-finish-start")?.addEventListener("click", () => {
        this._hideSideDock();
        this._openMorphPreviewModal();
      });
    }
  }

  // --------------------------------------------------------------------------
  // Gravação Real (Clique e segure + Arraste para cima para descartar + Liquid Glass reativo)
  // --------------------------------------------------------------------------
  _canRecordNow() {
    return this.isOpen && !this.introRunning && this.tutorialStep >= 4 && this.tutorialStep <= 11;
  }

  _showHoldHud(label, timer = "00:00") {
    const hud = this.overlay.querySelector("#sp-perssona-hold-hud");
    const lbl = this.overlay.querySelector("#sp-perssona-hold-label");
    const tmr = this.overlay.querySelector("#sp-perssona-hold-timer");
    if (lbl) lbl.textContent = label;
    if (tmr) tmr.textContent = timer;
    hud?.classList.remove("is-recording", "is-discarding");
    hud?.classList.add("is-show");
  }

  _hidePhraseHud() {
    this.overlay?.querySelector("#sp-perssona-phrase-wrap")?.classList.remove("is-show");
    this.overlay?.querySelector("#sp-perssona-hold-hud")?.classList.remove("is-show", "is-recording", "is-discarding");
  }

  _updateHoldHudState() {
    const hud = this.overlay.querySelector("#sp-perssona-hold-hud");
    const lbl = this.overlay.querySelector("#sp-perssona-hold-label");
    if (!hud || !lbl) return;
    hud.classList.toggle("is-recording", this.isHolding);
    hud.classList.toggle("is-discarding", this.isDiscarding);
    if (this.isDiscarding) {
      lbl.textContent = "Solte agora para descartar a gravação";
      this.bubble.setMode("discard_pull");
    } else if (this.isHolding) {
      lbl.textContent = "Arraste para cima e solte para descartar, ou apenas solte para prosseguir";
      this.bubble.setMode("recording");
    } else {
      lbl.textContent = "Clique e segure para falar";
      this.bubble.setMode("idle");
    }
  }

  async _startHoldRecording(startY) {
    this.isHolding = true;
    this.isDiscarding = false;
    this.holdStartY = startY;
    this.recChunks = [];
    this.recStartMs = performance.now();

    const bubbleCanvas = this.overlay.querySelector("#sp-perssona-bubble-canvas");
    bubbleCanvas.classList.add("is-holding");
    this._updateHoldHudState();
    this.bubble.triggerImpulse(0.75);

    // Timer 00:00
    const tmr = this.overlay.querySelector("#sp-perssona-hold-timer");
    if (tmr) tmr.textContent = "00:00";
    clearInterval(this.recTimerId);
    this.recTimerId = setInterval(() => {
      const sec = Math.floor((performance.now() - this.recStartMs) / 1000);
      const mm = String(Math.floor(sec / 60)).padStart(2, "0");
      const ss = String(sec % 60).padStart(2, "0");
      if (tmr) tmr.textContent = `${mm}:${ss}`;
    }, 180);

    // Captura real de microfone + AnalyserNode para reação no Liquid Glass
    try {
      if (!this.mediaStream) {
        this.mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      if (!this.isHolding) return;

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx && !this.audioCtx) {
        this.audioCtx = new AudioCtx();
        const src = this.audioCtx.createMediaStreamSource(this.mediaStream);
        this.analyser = this.audioCtx.createAnalyser();
        this.analyser.fftSize = 256;
        src.connect(this.analyser);
      }
      if (this.audioCtx?.state === "suspended") {
        await this.audioCtx.resume().catch(() => {});
      }

      if (typeof MediaRecorder !== "undefined") {
        this.mediaRecorder = new MediaRecorder(this.mediaStream);
        this.mediaRecorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) this.recChunks.push(ev.data);
        };
        this.mediaRecorder.start(120);
      }
      this._startMicMeter();
    } catch {
      // Sem permissão de microfone: simula energia vocal suave para o usuário ainda conseguir testar o fluxo
      this._startMicMeter(true);
    }
  }

  _startMicMeter(simulated = false) {
    cancelAnimationFrame(this.micMeterRaf);
    const data = this.analyser ? new Uint8Array(this.analyser.frequencyBinCount) : null;
    const tick = () => {
      if (!this.isHolding) {
        this.bubble?.setAudioLevel(0);
        this.space3d?.setAudioEnergy(0);
        return;
      }
      let lvl = 0;
      if (!simulated && this.analyser && data) {
        this.analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        lvl = Math.min(1, Math.sqrt(sum / data.length) * 4.4);
      } else {
        const t = performance.now() * 0.008;
        lvl = 0.24 + Math.abs(Math.sin(t)) * 0.35;
      }
      this.bubble?.setAudioLevel(lvl);
      this.space3d?.setAudioEnergy(lvl);
      this.micMeterRaf = requestAnimationFrame(tick);
    };
    tick();
  }

  _stopHoldRecording() {
    const wasDiscarding = this.isDiscarding;
    const durationMs = performance.now() - this.recStartMs;
    this.isHolding = false;
    this.isDiscarding = false;

    clearInterval(this.recTimerId);
    cancelAnimationFrame(this.micMeterRaf);
    this.bubble?.setDiscardPull(0);
    this.bubble?.setAudioLevel(0);
    this.space3d?.setAudioEnergy(0);

    const bubbleCanvas = this.overlay.querySelector("#sp-perssona-bubble-canvas");
    bubbleCanvas.classList.remove("is-holding");

    const finalize = (blobUrl = "") => {
      if (wasDiscarding || durationMs < 350) {
        this._showHoldHud(
          wasDiscarding ? "Gravação descartada · Clique e segure para tentar novamente" : "Segure um pouco mais para gravar",
          "00:00"
        );
        this.bubble.setMode("idle");
        return;
      }

      const idx = this.tutorialStep - 4;
      const item = this.phrases[idx] || PHRASE_TEMPLATES[0];
      this.recordings.push({
        phrase: item.lines.join(" "),
        tone: item.tone,
        blobUrl,
        durationMs
      });
      this.epochs += 15;
      this._saveProfile();
      this._updateEpochsUi();

      // Avança suavemente para o próximo passo
      this.bubble.triggerImpulse(1.1);
      this._renderTutorialStep(this.tutorialStep + 1);
    };

    if (this.mediaRecorder && this.mediaRecorder.state !== "inactive") {
      this.mediaRecorder.onstop = () => {
        let url = "";
        try {
          if (this.recChunks.length) {
            const blob = new Blob(this.recChunks, { type: this.mediaRecorder.mimeType || "audio/webm" });
            url = URL.createObjectURL(blob);
          }
        } catch {}
        finalize(url);
      };
      try { this.mediaRecorder.stop(); } catch { finalize(""); }
    } else {
      finalize("");
    }
  }

  _stopMicStream() {
    clearInterval(this.recTimerId);
    cancelAnimationFrame(this.micMeterRaf);
    try {
      this.mediaStream?.getTracks?.().forEach((tr) => tr.stop());
    } catch {}
    this.mediaStream = null;
    this.mediaRecorder = null;
  }

  _updateEpochsUi() {
    const val = this.overlay?.querySelector("#sp-perssona-epochs-val");
    const mVal = this.overlay?.querySelector("#sp-perssona-morph-epochs");
    if (val) val.textContent = String(this.epochs);
    if (mVal) mVal.textContent = String(this.epochs);
  }

  // --------------------------------------------------------------------------
  // Morph da Bolha -> Popup Central de Preview & Síntese com Epochs
  // --------------------------------------------------------------------------
  _openMorphPreviewModal() {
    this._hidePhraseHud();
    this._hideSideDock();
    this.bubble.setMode("morphed");
    this.space3d?.setCameraTarget({ x: -0.6, y: 0.3, z: 10.2, lx: -1.4, ly: -0.5, lz: -2.0, fov: 43 }, 0.032);

    const modal = this.overlay.querySelector("#sp-perssona-morph-modal");
    const sub = this.overlay.querySelector("#sp-perssona-morph-sub");
    const progressBox = this.overlay.querySelector("#sp-perssona-build-progress");
    if (progressBox) progressBox.hidden = true;
    if (sub) {
      sub.textContent = `Pacote vocal calibrado com ${this.epochs} epochs · ${Math.max(1, this.recordings.length)} amostras`;
    }
    this._updateEpochsUi();

    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add("is-open"));
  }

  _hideMorphModal() {
    const modal = this.overlay?.querySelector("#sp-perssona-morph-modal");
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.hidden = true;
  }

  _speakPreviewText() {
    const input = this.overlay.querySelector("#sp-perssona-tts-input");
    const btn = this.overlay.querySelector("#sp-perssona-listen-btn");
    const bars = this.overlay.querySelector("#sp-perssona-wave-bars");
    const status = this.overlay.querySelector("#sp-perssona-voice-status");
    const text = String(input?.value || "").trim();
    if (!text) {
      input?.focus();
      return;
    }

    if (this.speakingSynth) {
      try { window.speechSynthesis?.cancel?.(); } catch {}
      this.speakingSynth = false;
      btn.classList.remove("is-playing");
      btn.innerHTML = `<i class="fa-solid fa-volume-high" aria-hidden="true"></i><span>Ouvir</span>`;
      bars?.classList.remove("is-active");
      this.bubble.setMode("morphed");
      return;
    }

    this.speakingSynth = true;
    btn.classList.add("is-playing");
    btn.innerHTML = `<i class="fa-solid fa-stop" aria-hidden="true"></i><span>Parar</span>`;
    bars?.classList.add("is-active");
    if (status) status.innerHTML = `Sintetizando leitura com <strong>${this.epochs} epochs</strong>...`;
    this.bubble.setMode("speaking");

    // Pulso visual de áudio enquanto lê
    const synthPulse = setInterval(() => {
      if (!this.speakingSynth) {
        clearInterval(synthPulse);
        this.bubble.setAudioLevel(0);
        return;
      }
      this.bubble.setAudioLevel(0.25 + Math.random() * 0.55);
    }, 90);

    const done = () => {
      clearInterval(synthPulse);
      this.speakingSynth = false;
      btn.classList.remove("is-playing");
      btn.innerHTML = `<i class="fa-solid fa-volume-high" aria-hidden="true"></i><span>Ouvir</span>`;
      bars?.classList.remove("is-active");
      this.bubble.setAudioLevel(0);
      this.bubble.setMode("morphed");
      if (status) status.innerHTML = `Leitura concluída · <strong>${this.epochs} epochs</strong> ativos`;
    };

    try {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = "pt-BR";
        // Calibração leve baseada nos epochs acumulados
        utter.rate = 1.02;
        utter.pitch = 1.0;
        const voices = window.speechSynthesis.getVoices?.() || [];
        const ptVoice = voices.find((v) => /pt-BR|pt_BR/i.test(v.lang)) || voices.find((v) => /^pt/i.test(v.lang));
        if (ptVoice) utter.voice = ptVoice;
        utter.onend = done;
        utter.onerror = done;
        window.speechSynthesis.speak(utter);
      } else {
        setTimeout(done, 2400);
      }
    } catch {
      setTimeout(done, 2000);
    }
  }

  _restartPhraseRecording(isImproveMode = false) {
    this._hideMorphModal();
    this.phrases = buildUniqueSessionPhrases(8);
    if (!isImproveMode) {
      this.recordings = [];
    }
    this.tutorialActive = true;
    this._renderTutorialStep(4);
  }

  _startModelBuild() {
    const box = this.overlay.querySelector("#sp-perssona-build-progress");
    const fill = this.overlay.querySelector("#sp-perssona-build-fill");
    const pctEl = this.overlay.querySelector("#sp-perssona-build-pct");
    const lbl = this.overlay.querySelector("#sp-perssona-build-label");
    if (!box || !fill || !pctEl || !lbl) return;

    box.hidden = false;
    let pct = 0;
    const stages = [
      "Extraindo timbre e cadência dos epochs...",
      "Treinando camada de personalidade vocal...",
      "Otimizando síntese em tempo real (Beta)...",
      "Modelo Perssona AI criado com sucesso!"
    ];

    const iv = setInterval(() => {
      pct = Math.min(100, pct + 8 + Math.floor(Math.random() * 10));
      fill.style.width = `${pct}%`;
      pctEl.textContent = `${pct}%`;
      const sIdx = Math.min(stages.length - 1, Math.floor((pct / 100) * stages.length));
      lbl.textContent = stages[sIdx];
      if (pct >= 100) {
        clearInterval(iv);
        this.epochs = Math.max(this.epochs, 120);
        this._saveProfile();
        this._updateEpochsUi();
      }
    }, 220);
  }
}

// ----------------------------------------------------------------------------
// 6. Inicialização & Integração Global
// ----------------------------------------------------------------------------
const studioInstance = new PerssonaAIStudio();

window.StreamPixPerssonaAI = {
  open: (opts) => studioInstance.open(opts),
  close: () => studioInstance.close(),
  isRealDesktop: isRealDesktopComputer,
  replayIntro: () => studioInstance.open({ forceIntro: true })
};

function bootPerssonaBindings() {
  applyDesktopFeatureClass();
  window.addEventListener("resize", applyDesktopFeatureClass);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootPerssonaBindings);
} else {
  bootPerssonaBindings();
}
