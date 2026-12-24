// CAMBIO 4-dic (aspecto): además de las seis texturas por código hay TEXTURAS PBR DE FOTO (Poly Haven CC0, 1k) para suelo,
// muros y madera: materialPBR("red_brick_03", { metros: 2.4, tinte: "#b5452f", mezcla: 0.22 }) -> color + normales + rugosidad
// a ESCALA REAL (proyección de caja en el espacio del objeto: no hacen falta UV). Antes de construir: baseTex(staticFile(
// "varilla/tex/")); antes de renderizar: await texturasListas() dentro de delayRender. Vehículos y objetos: material("liso").
// KIT (a, materiales) MUNDO «ni muy realista ni muy cartoon» (ESPEC_KIT §3): color limpio y casi plano por pieza, brillo
// suave, relieve fino SOLO en ladrillo, adoquín y nieve; sin tinta y sin texturas sucias. Seis texturas hechas por código.
// Uso:
//   material("ladrillo", "#b0614a", { rx: 18, ry: 6 })   material("madera", "#c27a3e")   material("chapa", "#5d6a4c")
//   material("lona", "#9aa184")   material("adoquin", "#8e939b", { rx: 10, ry: 2 })   material("nieve", "#f4f8ff", { rx: 60, ry: 60 })
//   material("liso", "#2a2f36", { brillo: 0.6 })  (goma, hierro, plástico: un color con brillo y nada más)
//   cajaRedonda(w, h, d, r)  -> caja de borde redondeado (las formas simples de su mundo)
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type Tipo = "ladrillo" | "adoquin" | "madera" | "chapa" | "lona" | "nieve" | "liso";
const h1 = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const cache = new Map<string, { map: THREE.CanvasTexture; bump: THREE.CanvasTexture | null }>();
const lienzo = (n: number, draw: (g: CanvasRenderingContext2D, b: CanvasRenderingContext2D | null) => void, conRelieve: boolean) => {
  const mk = () => { const c = document.createElement("canvas"); c.width = c.height = n; return c; };
  const c = mk(), b = conRelieve ? mk() : null;
  draw(c.getContext("2d")!, b ? b.getContext("2d")! : null);
  const tex = (cv: HTMLCanvasElement, srgb: boolean) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: tex(c, true), bump: b ? tex(b, false) : null };
};
/** texturas en gris claro (se tiñen con el color del material): variación suave, nada de mugre */
const TEX: Record<Exclude<Tipo, "liso">, () => { map: THREE.CanvasTexture; bump: THREE.CanvasTexture | null }> = {
  ladrillo: () => lienzo(512, (g, b) => {
    g.fillStyle = "#e9e4de"; g.fillRect(0, 0, 512, 512); b!.fillStyle = "#000"; b!.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 32; r++) for (let c = -1; c < 9; c++) { const x = c * 64 + (r % 2) * 32 + 3, y = r * 16 + 3, k = h1(r * 13 + c, 7);
      g.fillStyle = `hsl(12, ${42 + 10 * k}%, ${50 + 8 * k}%)`; g.fillRect(x, y, 58, 11); b!.fillStyle = `rgb(${200 + 40 * k},0,0)`; b!.fillRect(x, y, 58, 11); }
  }, true),
  adoquin: () => lienzo(512, (g, b) => {
    g.fillStyle = "#b8b4ae"; g.fillRect(0, 0, 512, 512); b!.fillStyle = "#000"; b!.fillRect(0, 0, 512, 512);
    for (let r = 0; r < 16; r++) for (let c = -1; c < 17; c++) { const x = c * 32 + (r % 2) * 16 + 2, y = r * 32 + 2, k = h1(r * 31 + c, 3);
      g.fillStyle = `hsl(215, 6%, ${62 + 14 * k}%)`; g.beginPath(); g.roundRect(x, y, 28, 28, 8); g.fill();
      const gr = b!.createRadialGradient(x + 14, y + 14, 2, x + 14, y + 14, 16); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "#222"); b!.fillStyle = gr; b!.beginPath(); b!.roundRect(x, y, 28, 28, 8); b!.fill(); }
  }, true),
  madera: () => lienzo(256, (g) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 40; i++) { const y = h1(i, 2) * 256; g.strokeStyle = `rgba(120,70,30,${0.05 + 0.07 * h1(i, 4)})`; g.lineWidth = 1 + 2 * h1(i, 5);
      g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 256; x += 16) g.lineTo(x, y + 2 * Math.sin(x * 0.03 + i)); g.stroke(); }
    for (let i = 1; i < 4; i++) { g.fillStyle = "rgba(90,50,20,0.28)"; g.fillRect(0, i * 64 - 1, 256, 2); }
  }, false),
  chapa: () => lienzo(256, (g) => { // pintura limpia con desconchones claros en los bordes de la pieza
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 256);
    const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, "rgba(255,255,255,0.06)"); v.addColorStop(1, "rgba(0,0,0,0.06)"); g.fillStyle = v; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 26; i++) { const side = i % 4, t = h1(i, 1) * 256, r = 2 + 6 * h1(i, 2);
      const [x, y] = side === 0 ? [t, 2 + 4 * h1(i, 3)] : side === 1 ? [t, 254 - 4 * h1(i, 3)] : side === 2 ? [2 + 4 * h1(i, 3), t] : [254 - 4 * h1(i, 3), t];
      g.fillStyle = "rgba(200,205,212,0.9)"; g.beginPath(); g.ellipse(x, y, r * 1.6, r, h1(i, 4) * 3, 0, 7); g.fill(); }
  }, false),
  lona: () => lienzo(256, (g) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 256; i += 3) { g.fillStyle = `rgba(0,0,0,${0.035 + 0.02 * h1(i, 1)})`; g.fillRect(0, i, 256, 1); g.fillRect(i, 0, 1, 256); }
    for (let i = 0; i < 6; i++) { g.strokeStyle = "rgba(0,0,0,0.12)"; g.lineWidth = 3; g.beginPath(); g.moveTo(h1(i, 2) * 256, 0); g.lineTo(h1(i, 3) * 256, 256); g.stroke(); }
  }, false),
  nieve: () => lienzo(512, (g, b) => {
    g.fillStyle = "#ffffff"; g.fillRect(0, 0, 512, 512); b!.fillStyle = "#808080"; b!.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 320; i++) { const x = h1(i, 1) * 512, y = h1(i, 2) * 512, r = 8 + 46 * h1(i, 3) ** 2;
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(170,198,240,${0.22 + 0.22 * h1(i, 4)})`); gr.addColorStop(1, "rgba(170,198,240,0)");
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r * 1.7, r, h1(i, 5) * 3, 0, 7); g.fill();
      const gb = b!.createRadialGradient(x, y, 0, x, y, r); gb.addColorStop(0, h1(i, 6) > 0.5 ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)"); gb.addColorStop(1, "rgba(128,128,128,0)");
      b!.fillStyle = gb; b!.beginPath(); b!.ellipse(x, y, r * 1.7, r, h1(i, 5) * 3, 0, 7); b!.fill(); }
  }, true),
};
const PARAM: Record<Tipo, { rough: number; metal: number; bump: number }> = {
  ladrillo: { rough: 0.85, metal: 0, bump: 0.025 }, adoquin: { rough: 0.8, metal: 0, bump: 0.03 }, madera: { rough: 0.7, metal: 0, bump: 0 },
  chapa: { rough: 0.45, metal: 0.25, bump: 0 }, lona: { rough: 0.95, metal: 0, bump: 0 }, nieve: { rough: 0.6, metal: 0, bump: 0.02 }, liso: { rough: 0.6, metal: 0.1, bump: 0 },
};
export const material = (tipo: Tipo, color: string, o: { rx?: number; ry?: number; brillo?: number; emisivo?: string; e?: number } = {}) => {
  const P = PARAM[tipo];
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: o.brillo !== undefined ? 1 - 0.6 * o.brillo : P.rough, metalness: P.metal,
    ...(o.emisivo ? { emissive: new THREE.Color(o.emisivo), emissiveIntensity: o.e ?? 1 } : {}) });
  if (tipo !== "liso") {
    const key = tipo; let T = cache.get(key); if (!T) { T = TEX[tipo](); cache.set(key, T); }
    const rep = (t: THREE.Texture) => { const c = t.clone(); c.repeat.set(o.rx ?? 1, o.ry ?? 1); c.needsUpdate = true; return c; };
    m.map = rep(T.map); if (T.bump && P.bump) { m.bumpMap = rep(T.bump); m.bumpScale = P.bump * 40; }
  }
  return m;
};
export const cajaRedonda = (w: number, h: number, d: number, r = 0.03) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, Math.min(w, h, d) * 0.25));

/** RELIEVE DE FOTO a media fuerza (Poly Haven CC0, bajado a 1k): solo el mapa de normales, el color sigue siendo el liso
 *  de la paleta (ESPEC_KIT §3: «ni muy realista ni muy cartoon»). Devuelve una promesa: esperarla dentro de delayRender. */
export const relieveFoto = async (m: THREE.MeshStandardMaterial, url: string, o: { rx?: number; ry?: number; fuerza?: number } = {}) => {
  const t = await new THREE.TextureLoader().loadAsync(url);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(o.rx ?? 1, o.ry ?? 1); t.anisotropy = 8;
  m.normalMap = t; m.normalScale = new THREE.Vector2(o.fuerza ?? 0.5, o.fuerza ?? 0.5); m.needsUpdate = true;
  return m;
};

// ---------------- TEXTURAS PBR DE FOTO (Poly Haven CC0, bajadas a 1k: <nombre>_{col,nor,rough}_1k.jpg) ----------------
let BASE = "";
const PEND: Promise<unknown>[] = [];
/** carpeta (URL) donde están los mapas; llamar una vez antes de construir el sitio */
export const baseTex = (url: string) => { BASE = url.endsWith("/") ? url : url + "/"; };
/** promesa que se cumple cuando han cargado todos los mapas pedidos hasta ahora (esperarla dentro de delayRender) */
export const texturasListas = () => Promise.all(PEND);
export type JuegoPBR = { col: THREE.Texture; nor: THREE.Texture; rough: THREE.Texture; lum: { value: number } };
const juegos = new Map<string, JuegoPBR>();
const lumMedia = (img: CanvasImageSource) => {
  const c = document.createElement("canvas"); c.width = c.height = 16; const g = c.getContext("2d")!; g.drawImage(img, 0, 0, 16, 16);
  const d = g.getImageData(0, 0, 16, 16).data; let s = 0; const lin = (v: number) => Math.pow(v / 255, 2.2);
  for (let i = 0; i < d.length; i += 4) s += 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
  return Math.max(0.02, s / 256);
};
export const juegoPBR = (nombre: string, res = "1k"): JuegoPBR => {
  const clave = res === "1k" ? nombre : nombre + "@" + res;
  let j = juegos.get(clave); if (j) return j;
  const L = new THREE.TextureLoader(), lum = { value: 0.2 };
  const carga = (tipo: string, srgb: boolean) => {
    let ok: () => void = () => {}; PEND.push(new Promise<void>((r) => { ok = r; }));
    const t = L.load(`${BASE}${nombre}_${tipo}_${res}.jpg`, (tt) => { if (srgb) lum.value = lumMedia(tt.image as CanvasImageSource); ok(); }, undefined, (e) => { console.error("textura que falta:", nombre, tipo, e); ok(); });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  j = { col: carga("col", true), nor: carga("nor", false), rough: carga("rough", false), lum };
  juegos.set(clave, j); return j;
};
/** GLSL común: lleva el color de la foto un `mez` hacia el tinte de la paleta (conserva el dibujo de la textura), satura y gana */
export const GLSL_GRADO = /* glsl */ `
vec3 gradoPBR(vec3 c, vec3 tinte, float mez, float sat, float gana, float lum) {
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec3 k = mix(vec3(l), c, sat);
  return max(mix(k, tinte * (l / max(lum, 0.02)), mez) * gana, 0.0);
}`;
/** material de foto a escala real. metros = lado que cubre una repetición; tinte + mezcla (0-0,25) hacia la paleta;
 *  satur 1 = la de la foto; gana multiplica el color; relieve = fuerza de las normales; caja:false usa las UV de la malla;
 *  veta (4-dic) 1 = el dibujo de la foto entero, 0 = color plano: baja el contraste de la veta sin cambiar el color medio */
export const materialPBR = (nombre: string, o: { metros?: number; tinte?: string; mezcla?: number; satur?: number; gana?: number; relieve?: number; rugo?: number; metal?: number; caja?: boolean; veta?: number; /** (5-dic) resolución del archivo: "1k" (por defecto) o "2k" */ res?: string } = {}) => {
  const J = juegoPBR(nombre, o.res ?? "1k");
  const m = new THREE.MeshStandardMaterial({ map: J.col, normalMap: J.nor, roughnessMap: J.rough, roughness: o.rugo ?? 1, metalness: o.metal ?? 0 });
  m.normalScale.setScalar(o.relieve ?? 1);
  const U = { uEsc: { value: 1 / (o.metros ?? 2) }, uTinte: { value: new THREE.Color(o.tinte ?? "#ffffff") }, uMez: { value: o.tinte ? (o.mezcla ?? 0.22) : 0 }, uSat: { value: o.satur ?? 1.15 }, uGana: { value: o.gana ?? 1 }, uLum: J.lum, uVeta: { value: o.veta ?? 1 } };
  const caja = o.caja !== false;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    if (caja) sh.vertexShader = "uniform float uEsc;\n" + sh.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>
      { vec3 an = abs(normal); vec2 q = an.x > an.y && an.x > an.z ? position.zy : (an.y > an.z ? position.xz : position.xy);
        q *= uEsc; vMapUv = q; vNormalMapUv = q; vRoughnessMapUv = q; }`);
    sh.fragmentShader = "uniform vec3 uTinte; uniform float uMez, uSat, uGana, uLum, uVeta;\n" + GLSL_GRADO + "\n" + sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
      { float l0 = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb *= mix(uLum / max(l0, 0.02), 1.0, uVeta); }
      diffuseColor.rgb = gradoPBR(diffuseColor.rgb, uTinte, uMez, uSat, uGana, uLum);`);
  };
  m.customProgramCacheKey = () => "pbr" + (caja ? "c" : "u");
  return m;
};
