// CAMBIO 4-dic (aspecto): sol fuerte y relleno azul BAJO (sombras oscuras y azules), sombra nítida (radio 1,5, mapa 4096)
// y L.ajustar(cam, lejos) cada fotograma: la caja de sombra se ciñe al encuadre (≈1 cm por texel en un patio). El post ya
// no lleva destello de cuadro entero: el bloom solo salta por encima de 3 (lámparas, chispas, sol) y hay contraste opcional.
// OJO: ponerCielo quita el sol del HDRI de la luz de entorno (si no, alumbra sin sombra y las sombras desaparecen).
// KIT (a) LUZ Y PALETA — se construye una vez y lo usan todos los vídeos del modo rápido (RUTA_RAPIDA §8).
// Uso:
//   const PAL = paleta("#f3f6fa", "#56657a", "#c62828");          // nieve/blanco, sombra de acero, UN acento
//   const L = montarLuz(scene, gl, PAL, { sol: [-0.55, 0.62, 0.55] }); // sol con sombra blanda + relleno azul + rebote
//   cielo(scene, PAL, L.solDir); niebla(scene, PAL, 14, 160);       // cielo pintado y profundidad de aire
//   sombraContacto(padre, x, y, z, rx, rz, k, PAL)                  // charco de sombra bajo pies, ruedas y patas
//   L.seguir(foco, radio) cada fotograma: la caja de sombra sigue al plano (sombra nítida cerca y lejos)
//   const fx = efectosLuz(PAL)  -> { bloom, tono, vineta } para <EffectComposer> (destellos suaves + AgX + viñeta)
//   matMundo(color, { brillo }) material del mundo SIN tinta (Lambert o Phong con brillo leve), con sombras.
import * as THREE from "three";

export type Paleta = { nieve: THREE.Color; acero: THREE.Color; acento: THREE.Color; cieloAlto: THREE.Color; horizonte: THREE.Color; sombra: THREE.Color; hex: { nieve: string; acero: string; acento: string } };

/** paleta corta de tres colores por vídeo; el resto se deriva (cielo, horizonte, color de la sombra) */
export const paleta = (nieve: string, acero: string, acento: string): Paleta => {
  const N = new THREE.Color(nieve), A = new THREE.Color(acero), R = new THREE.Color(acento);
  return {
    nieve: N, acero: A, acento: R,
    cieloAlto: new THREE.Color("#3f78c8"),
    horizonte: new THREE.Color("#c9dcf0"),
    sombra: new THREE.Color("#3d63b0"),
    hex: { nieve, acero, acento },
  };
};

export type Luz = { sol: THREE.DirectionalLight; cielo: THREE.HemisphereLight; solDir: THREE.Vector3; seguir: (foco: THREE.Vector3, radio?: number) => void;
  ajustar: (cam: THREE.PerspectiveCamera, lejos?: number, techo?: number) => void;
  /** (5-dic) mueve el sol a otra dirección (cambio de estación dentro del plano); llamar ANTES de ajustar */
  mover: (dir: THREE.Vector3) => void };

/** sol cálido y FUERTE con sombra nítida (mapa de 4096 ajustado al encuadre con `ajustar`) + relleno azul bajo del cielo:
 *  las sombras salen azules y oscuras y se leen como dibujo en el suelo */
export const montarLuz = (scene: THREE.Scene, gl: THREE.WebGLRenderer, P: Paleta, o: { sol?: [number, number, number]; fuerza?: number; relleno?: number; mapa?: number; calido?: string; blando?: number; cieloCol?: string; sueloCol?: string } = {}): Luz => {
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = THREE.PCFShadowMap; // PCF respeta shadow.radius: borde definido con 1-2 px de suavizado
  const solDir = new THREE.Vector3(...(o.sol ?? [-0.55, 0.62, 0.55])).normalize();
  const sol = new THREE.DirectionalLight(new THREE.Color(o.calido ?? "#ffd9a8"), o.fuerza ?? 3.1);
  const N = o.mapa ?? 4096;
  sol.castShadow = true;
  sol.shadow.mapSize.set(N, N);
  sol.shadow.radius = o.blando ?? 1.5; sol.shadow.blurSamples = 8;
  sol.shadow.bias = -0.00015; sol.shadow.normalBias = 0.02;
  scene.add(sol, sol.target);
  const cielo = new THREE.HemisphereLight(new THREE.Color(o.cieloCol ?? "#8eb2ff"), new THREE.Color(o.sueloCol ?? "#e4e9f6"), o.relleno ?? 0.35);
  scene.add(cielo);
  const seguir = (foco: THREE.Vector3, radio = 12) => {
    sol.target.position.copy(foco);
    sol.position.copy(foco).addScaledVector(solDir, 120);
    const c = sol.shadow.camera;
    c.left = -radio; c.right = radio; c.top = radio; c.bottom = -radio; c.near = 1; c.far = 260;
    c.updateProjectionMatrix();
    sol.target.updateMatrixWorld(); sol.updateMatrixWorld();
  };
  // base de la luz (x, y perpendiculares al rayo) para ajustar la caja de sombra a lo que ve la cámara
  const ez = solDir.clone(), ex = new THREE.Vector3(0, 1, 0).cross(ez).normalize(), ey = ez.clone().cross(ex).normalize();
  const tmp = new THREE.Vector3();
  /** AJUSTE AL ENCUADRE: la caja de sombra cubre justo lo que ve la cámara hasta `lejos` metros (y hasta `techo` m de alto),
   *  redondeada al tamaño de un texel para que la sombra no tiemble al mover la cámara. Llamar cada fotograma. */
  const ajustar = (cam: THREE.PerspectiveCamera, lejos = 42, techo = 13) => {
    cam.updateMatrixWorld();
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (let i = 0; i <= 6; i++) {
      const d = Math.max(cam.near, 0.2) + (lejos - 0.2) * (i / 6) ** 1.5;
      tmp.set(sx * t * cam.aspect * d, sy * t * d, -d).applyMatrix4(cam.matrixWorld);
      for (const yy of [THREE.MathUtils.clamp(tmp.y, -0.5, techo), 0]) { const q = new THREE.Vector3(tmp.x, yy, tmp.z), lx = q.dot(ex), ly = q.dot(ey);
        x0 = Math.min(x0, lx); x1 = Math.max(x1, lx); y0 = Math.min(y0, ly); y1 = Math.max(y1, ly); }
    }
    // lo alto proyecta sombra desde fuera del cuadro: margen hacia el sol
    const hx = Math.ceil(((x1 - x0) / 2 + 1.5) * 2) / 2, hy = Math.ceil(((y1 - y0) / 2 + 1.5) * 2) / 2, tx = (2 * hx) / N, ty = (2 * hy) / N;
    const cx = Math.round((x0 + x1) / 2 / tx) * tx, cy = Math.round((y0 + y1) / 2 / ty) * ty;
    const foco = new THREE.Vector3().addScaledVector(ex, cx).addScaledVector(ey, cy);
    sol.target.position.copy(foco); sol.position.copy(foco).addScaledVector(solDir, 200);
    const c = sol.shadow.camera;
    c.left = -hx; c.right = hx; c.top = hy; c.bottom = -hy; c.near = 80; c.far = 330; c.updateProjectionMatrix();
    sol.target.updateMatrixWorld(); sol.updateMatrixWorld();
  };
  const mover = (dir: THREE.Vector3) => { solDir.copy(dir).normalize(); ez.copy(solDir); ex.set(0, 1, 0).cross(ez).normalize(); ey.copy(ez).cross(ex).normalize(); };
  seguir(new THREE.Vector3());
  return { sol, cielo, solDir, seguir, ajustar, mover };
};

/** cielo pintado: degradado de horizonte lechoso a azul acero, halo del sol (HDR, florece con el bloom) */
export const cielo = (scene: THREE.Scene, P: Paleta, solDir: THREE.Vector3, o: { halo?: number } = {}) => {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uA: { value: P.cieloAlto }, uH: { value: P.horizonte }, uS: { value: solDir }, uK: { value: o.halo ?? 1 } },
    vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }",
    fragmentShader: `uniform vec3 uA; uniform vec3 uH; uniform vec3 uS; uniform float uK; varying vec3 vD;
      float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * ns(p); p *= 2.03; a *= 0.5; } return v; }
      void main(){ vec3 d = normalize(vD); float h = clamp(d.y, 0.0, 1.0); vec3 c = mix(uH, uA, pow(h, 0.45));
        float s = max(dot(d, normalize(uS)), 0.0);
        // nubes: cúmulos pintados, blancos con base azul-gris, más finas hacia el horizonte; el sol las dora por el borde
        vec2 uv = d.xz / max(d.y + 0.12, 0.05) * 1.3;
        float n = fbm(uv * 0.9 + vec2(3.1, 1.7)), m = smoothstep(0.52, 0.72, n) * smoothstep(0.0, 0.12, d.y);
        vec3 nube = mix(vec3(0.62, 0.68, 0.82), vec3(1.05, 1.02, 0.98), smoothstep(0.55, 0.85, fbm(uv * 1.7 + 4.0)));
        nube += vec3(0.6, 0.42, 0.2) * pow(s, 6.0) * 0.8;
        c = mix(c, nube, m * 0.9);
        c += uK * (vec3(1.0, 0.85, 0.6) * (0.45 * pow(s, 6.0) + 0.9 * pow(s, 48.0)) + vec3(5.0, 4.2, 3.2) * smoothstep(0.9993, 0.9997, s));
        if (d.y < 0.0) c = uH; gl_FragColor = vec4(c, 1.0); }`,
  });
  const s = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), m);
  s.frustumCulled = false; s.renderOrder = -10;
  scene.add(s);
  return s;
};

/** profundidad de aire: lo lejano se funde con el horizonte del cielo */
export const niebla = (scene: THREE.Scene, P: Paleta, cerca = 14, lejos = 160) => { scene.fog = new THREE.Fog(P.horizonte.clone(), cerca, lejos); };

const blobTex = (() => {
  let t: THREE.CanvasTexture | null = null;
  return () => {
    if (t) return t;
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d")!, gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.75)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    t = new THREE.CanvasTexture(c); return t;
  };
})();
/** sombra de contacto: un charco oscuro azulado y blando pegado al suelo (nadie flota) */
export const sombraContacto = (parent: THREE.Object3D, x: number, y: number, z: number, rx: number, rz: number, k = 0.55, P?: Paleta) => {
  const m = new THREE.MeshBasicMaterial({ color: P ? P.sombra.clone().multiplyScalar(0.35) : new THREE.Color("#1c2436"), alphaMap: blobTex(), transparent: true, opacity: k, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const me = new THREE.Mesh(new THREE.PlaneGeometry(2 * rx, 2 * rz), m);
  me.rotation.x = -Math.PI / 2; me.position.set(x, y + 0.006, z); me.renderOrder = 0;
  parent.add(me);
  return me;
};

/** material del mundo: sin tinta, color casi plano; con el cielo HDRI (scene.environment) recibe el relleno azul del cielo
 *  y un reflejo suave. brillo 0 = mate (tierra, madera), 1 = pintura o metal pulido */
export const matMundo = (color: string | THREE.Color, o: { brillo?: number; map?: THREE.Texture | null; emisivo?: string; e?: number } = {}) => {
  const b = o.brillo ?? 0;
  return new THREE.MeshStandardMaterial({ color: new THREE.Color(color as THREE.ColorRepresentation), map: o.map ?? null, roughness: 0.92 - 0.6 * b, metalness: 0.12 * b,
    ...(o.emisivo ? { emissive: new THREE.Color(o.emisivo), emissiveIntensity: o.e ?? 1 } : {}) });
};

// ---------------- CIELO HDRI (Poly Haven CC0) + PREAJUSTES DE HORA ----------------
// Un cielo de foto bajado a 2k hace de fondo y de luz de entorno (relleno azul en las sombras, reflejos suaves); el sol
// direccional del kit sigue dando la sombra nítida y larga. El cielo se gira para que su sol caiga donde está el del kit.
//   const pre = PREAJUSTES.diaFrio;  const L = montarLuz(scene, gl, PAL, pre.luz);  niebla(scene, PAL, ...pre.niebla)
//   await ponerCielo(scene, gl, staticFile(pre.hdr), L.solDir, pre)   (dentro de delayRender)
export type Preajuste = { hdr: string; luz: { sol: [number, number, number]; fuerza: number; relleno: number; calido: string; blando: number };
  env: number; fondo: number; desenfoque: number; niebla: [number, number]; nieblaColor: string; sombra: string; satur: number };
export type CieloLado = { url: string; solDir: THREE.Vector3; fondo: number; tinte?: THREE.Color };
export type CieloDoble = { domo: THREE.Mesh; env: THREE.Texture; poner: (a: CieloLado, b: CieloLado, k: number) => void };
export const cieloDoble = async (scene: THREE.Scene, gl: THREE.WebGLRenderer, urls: string[], o: { topeEnv?: number; envDe?: number } = {}): Promise<CieloDoble> => {
  const { RGBELoader } = await import("three/examples/jsm/loaders/RGBELoader.js");
  const unic = [...new Set(urls)];
  const tex = await Promise.all(unic.map((u) => new RGBELoader().setDataType(THREE.FloatType).loadAsync(u)));
  const azH = tex.map((t) => { const img = t.image as unknown as { data: Float32Array; width: number; height: number }; let best = -1, bi = 0;
    for (let i = 0; i < img.width * img.height; i++) { const l = img.data[i * 4] + img.data[i * 4 + 1] + img.data[i * 4 + 2]; if (l > best) { best = l; bi = i; } }
    t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
    return (((bi % img.width) + 0.5) / img.width - 0.5) * 2 * Math.PI; });
  // luz de entorno: un solo cielo, sin el disco del sol (ver ponerCielo)
  const e = o.envDe ?? 0, img = tex[e].image as unknown as { data: Float32Array; width: number; height: number }, tope = o.topeEnv ?? 3, d2 = new Float32Array(img.data.length);
  for (let i = 0; i < d2.length; i++) d2[i] = Math.min(img.data[i], tope);
  const sinSol = new THREE.DataTexture(d2, img.width, img.height, THREE.RGBAFormat, THREE.FloatType); sinSol.mapping = THREE.EquirectangularReflectionMapping; sinSol.colorSpace = THREE.LinearSRGBColorSpace;
  sinSol.minFilter = THREE.LinearFilter; sinSol.magFilter = THREE.LinearFilter; sinSol.flipY = tex[e].flipY; sinSol.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(gl); const env = pm.fromEquirectangular(sinSol).texture; pm.dispose(); sinSol.dispose();
  scene.environment = env; scene.background = null;
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { tA: { value: tex[0] }, tB: { value: tex[0] }, uOA: { value: 0 }, uOB: { value: 0 }, uCA: { value: new THREE.Vector3(1, 1, 1) }, uCB: { value: new THREE.Vector3(1, 1, 1) }, uK: { value: 0 } },
    vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }",
    fragmentShader: `uniform sampler2D tA; uniform sampler2D tB; uniform float uOA, uOB, uK; uniform vec3 uCA, uCB; varying vec3 vD;
      vec3 cielo(sampler2D t, vec3 d, float o){ return texture2D(t, vec2((atan(d.z, d.x) + o) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5)).rgb; }
      void main(){ vec3 d = normalize(vD); vec3 a = cielo(tA, d, uOA) * uCA; vec3 c = uK > 0.001 ? mix(a, cielo(tB, d, uOB) * uCB, uK) : a; gl_FragColor = vec4(c, 1.0); }` });
  const domo = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 24), m); domo.frustumCulled = false; domo.renderOrder = -10; scene.add(domo);
  const az = (v: THREE.Vector3) => Math.atan2(v.z, v.x), U = m.uniforms;
  const poner = (a: CieloLado, b: CieloLado, k: number) => {
    const ia = unic.indexOf(a.url), ib = unic.indexOf(b.url);
    U.tA.value = tex[Math.max(0, ia)]; U.tB.value = tex[Math.max(0, ib)]; U.uOA.value = azH[Math.max(0, ia)] - az(a.solDir); U.uOB.value = azH[Math.max(0, ib)] - az(b.solDir); U.uK.value = k;
    const ca = a.tinte ?? new THREE.Color(1, 1, 1), cb = b.tinte ?? new THREE.Color(1, 1, 1);
    U.uCA.value.set(ca.r, ca.g, ca.b).multiplyScalar(a.fondo); U.uCB.value.set(cb.r, cb.g, cb.b).multiplyScalar(b.fondo);
    // el entorno gira con el sol (mezcla de los dos acimuts)
    scene.environmentRotation.set(0, azH[e] - (az(a.solDir) * (1 - k) + az(b.solDir) * k), 0);
  };
  return { domo, env, poner };
};
