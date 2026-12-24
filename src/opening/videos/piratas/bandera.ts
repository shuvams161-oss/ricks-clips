// Bandera de diseño propio (PERSONAJES.md §5) y enseña del buque enemigo. Paño 3D que ondea en el sombreador: función pura del fotograma (ondear(obj, f)).
// Dibujo con la tinta ciruela del kit: la calavera es la cabeza de nuestro muñeco (disco algo irregular, sin mandíbula ni pómulos, cuencas redondas,
// sonrisa de lado con dientes), sombrero de paja ladeado 12° con cinta roja, tibias en aspa detrás y un farolito ámbar colgando de una tibia.
// De espaldas se ve en espejo (es el mismo paño) y más oscura. La enseña enemiga es roja con una corona dorada propia, de ningún país real.
// Uso: const b = useMemo(() => hacerBandera({ tipo: "propia", luz }), []); ondear(b, f); <Nodo objeto={b} pos={tope} />
//      El origen es el canto del mástil, a media altura; el paño sale hacia +x. Vela: emblemaVela() (paño con fondo transparente) o texEmblema(true).
import * as THREE from "three";
import { TINTA } from "../../kit/muneco3/pintura";
import type { V3 } from "../../kit/muneco3/esqueleto";

export type TipoBandera = "propia" | "enemiga";
const PANO = "#221C26", PANO_CLARO = "#30283A", HUESO = "#F3EADB", HUESO_SOMBRA = "#D9CBB8", PAJA = "#F2C85B", PAJA_OSCURA = "#C99A3A", CINTA = "#DB2F27";
const AMBAR = "#FFB43A", ROJO = "#B5232C", ORO = "#F2B92E";

const cache = new Map<string, { mapa: THREE.Texture; brillo: THREE.Texture }>();
const lienzo = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
type Ctx = CanvasRenderingContext2D;

/** Contorno con tinta: rellena la forma con tinta engordada y encima el color (el borde queda más grueso abajo a la derecha, como el muñeco). */
function conTinta(x: Ctx, forma: () => void, color: string, grosor: number, sesgo: [number, number] = [0.25, 0.35]) {
  x.save(); x.translate(grosor * sesgo[0], grosor * sesgo[1]); forma(); x.lineWidth = grosor * 2; x.strokeStyle = TINTA; x.lineJoin = "round"; x.stroke(); x.fillStyle = TINTA; x.fill(); x.restore();
  forma(); x.lineWidth = grosor * 1.2; x.strokeStyle = TINTA; x.lineJoin = "round"; x.stroke(); x.fillStyle = color; x.fill();
}
/** Tibia: barra con dos bolas en cada punta, de (ax, ay) a (bx, by); R = radio de la cabeza en px. */
function tibia(x: Ctx, ax: number, ay: number, bx: number, by: number, R: number) {
  const ang = Math.atan2(by - ay, bx - ax), L = Math.hypot(bx - ax, by - ay), w = 0.16 * R, b = 0.2 * R;
  const forma = () => {
    x.beginPath();
    x.save(); x.translate(ax, ay); x.rotate(ang);
    x.rect(0, -w, L, 2 * w);
    for (const [px, s] of [[0, -1], [0, 1], [L, -1], [L, 1]] as const) { x.moveTo(px + b, s * 0.16 * R); x.arc(px, s * 0.16 * R, b, 0, Math.PI * 2); }
    x.restore();
  };
  conTinta(x, forma, HUESO, 0.045 * R);
  x.save(); x.translate(ax, ay); x.rotate(ang); x.fillStyle = HUESO_SOMBRA; x.fillRect(0.2 * R, 0.03 * R, L - 0.4 * R, 0.09 * R); x.restore(); // sombra pintada a lo largo
}
/** El emblema entero centrado en (cx, cy) con radio de cabeza R. */
function emblema(x: Ctx, g: Ctx | null, cx: number, cy: number, R: number) {
  // tibias en aspa detrás de la cabeza
  const k = 1.45 * R, dy = 0.18 * R;
  tibia(x, cx - k, cy + dy - k * 0.78, cx + k, cy + dy + k * 0.78, R);
  tibia(x, cx + k, cy + dy - k * 0.78, cx - k, cy + dy + k * 0.78, R);
  // farolito ámbar colgando de la punta de abajo a la derecha (el objeto de la historia)
  const fx = cx + k * 0.93, fy = cy + dy + k * 0.73 + 0.2 * R;
  x.strokeStyle = TINTA; x.lineWidth = 0.05 * R; x.beginPath(); x.moveTo(fx, fy - 0.12 * R); x.quadraticCurveTo(fx + 0.06 * R, fy + 0.12 * R, fx + 0.02 * R, fy + 0.3 * R); x.stroke();
  const lx = fx + 0.02 * R, ly = fy + 0.62 * R, lw = 0.3 * R, lh = 0.4 * R;
  const halo = x.createRadialGradient(lx, ly, 0.05 * R, lx, ly, 0.85 * R); halo.addColorStop(0, "rgba(255,190,80,0.55)"); halo.addColorStop(1, "rgba(255,170,60,0)"); x.fillStyle = halo; x.fillRect(lx - R, ly - R, 2 * R, 2 * R);
  conTinta(x, () => { x.beginPath(); x.roundRect(lx - lw / 2, ly - lh / 2, lw, lh, 0.08 * R); }, AMBAR, 0.04 * R);
  x.fillStyle = "#FFE6A8"; x.beginPath(); x.ellipse(lx - 0.03 * R, ly, 0.07 * R, 0.12 * R, 0, 0, Math.PI * 2); x.fill(); // llama
  x.strokeStyle = TINTA; x.lineWidth = 0.035 * R; x.beginPath(); x.moveTo(lx - lw / 2, ly); x.lineTo(lx + lw / 2, ly); x.moveTo(lx, ly - lh / 2); x.lineTo(lx, ly + lh / 2); x.stroke(); // varillas del farol
  conTinta(x, () => { x.beginPath(); x.roundRect(lx - lw * 0.62, ly - lh / 2 - 0.1 * R, lw * 1.24, 0.11 * R, 0.03 * R); }, "#3A2A2E", 0.03 * R); // tapa
  conTinta(x, () => { x.beginPath(); x.roundRect(lx - lw * 0.55, ly + lh / 2 - 0.01 * R, lw * 1.1, 0.09 * R, 0.03 * R); }, "#3A2A2E", 0.03 * R);   // base
  if (g) { const h = g.createRadialGradient(lx, ly, 0, lx, ly, 0.75 * R); h.addColorStop(0, "rgba(255,255,255,1)"); h.addColorStop(0.35, "rgba(255,255,255,0.8)"); h.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = h; g.fillRect(lx - R, ly - R, 2 * R, 2 * R); }
  // cabeza: disco algo irregular, contorno más gordo abajo a la derecha
  const forma = () => { x.beginPath(); for (let i = 0; i <= 64; i++) { const a = (i / 64) * Math.PI * 2, m = 0.99 + 0.012 * Math.cos(2 * a - 1.1) + 0.008 * Math.cos(3 * a + 0.4); const px = cx + R * m * Math.cos(a), py = cy + R * 0.93 * m * Math.sin(a); if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.closePath(); };
  conTinta(x, forma, HUESO, 0.06 * R, [0.35, 0.5]);
  x.save(); forma(); x.clip(); const s = x.createLinearGradient(cx - R, cy - R, cx + R, cy + R); s.addColorStop(0.55, "rgba(0,0,0,0)"); s.addColorStop(1, "rgba(120,90,110,0.22)"); x.fillStyle = s; x.fillRect(cx - R, cy - R, 2 * R, 2 * R); x.restore();
  // cuencas: nuestros ojos redondos, vacíos
  for (const l of [-1, 1]) { x.fillStyle = TINTA; x.beginPath(); x.ellipse(cx + l * 0.3 * R, cy - 0.02 * R, 0.19 * R, 0.2 * R, 0, 0, Math.PI * 2); x.fill(); }
  // sonrisa socarrona de lado con una fila de dientes (la boca «dientes» del muñeco, girada y corrida)
  x.save(); x.translate(cx + 0.1 * R, cy + 0.42 * R); x.rotate(-0.16);
  const w = 0.78 * R, hondo = 0.24 * R;
  const boca = () => { x.beginPath(); x.moveTo(-w / 2, -0.02 * R); x.quadraticCurveTo(0, 0.03 * R, w / 2, -0.07 * R); x.quadraticCurveTo(w * 0.3, hondo, -w * 0.08, hondo * 0.85); x.quadraticCurveTo(-w * 0.4, hondo * 0.6, -w / 2, -0.02 * R); x.closePath(); };
  boca(); x.fillStyle = TINTA; x.fill();
  x.save(); boca(); x.clip(); x.fillStyle = HUESO; x.fillRect(-w / 2, -0.12 * R, w, 0.2 * R);
  x.strokeStyle = TINTA; x.lineWidth = 0.035 * R; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo((i * w) / 6, -0.1 * R); x.lineTo((i * w) / 6, 0.1 * R); x.stroke(); } x.restore();
  x.lineWidth = 0.06 * R; x.strokeStyle = TINTA; boca(); x.stroke();
  x.restore();
  // sombrero de paja ladeado 12° con la cinta roja
  x.save(); x.translate(cx + 0.06 * R, cy - 0.72 * R); x.rotate(-12 * Math.PI / 180);
  conTinta(x, () => { x.beginPath(); x.ellipse(0, 0.04 * R, 1.32 * R, 0.24 * R, 0, 0, Math.PI * 2); }, PAJA, 0.05 * R); // ala
  conTinta(x, () => { x.beginPath(); x.moveTo(-0.68 * R, 0.02 * R); x.bezierCurveTo(-0.72 * R, -0.72 * R, 0.72 * R, -0.72 * R, 0.68 * R, 0.02 * R); x.quadraticCurveTo(0, 0.12 * R, -0.68 * R, 0.02 * R); x.closePath(); }, PAJA, 0.05 * R); // copa
  x.save(); x.beginPath(); x.moveTo(-0.68 * R, 0.02 * R); x.bezierCurveTo(-0.72 * R, -0.72 * R, 0.72 * R, -0.72 * R, 0.68 * R, 0.02 * R); x.quadraticCurveTo(0, 0.12 * R, -0.68 * R, 0.02 * R); x.clip();
  x.fillStyle = CINTA; x.beginPath(); x.moveTo(-0.75 * R, -0.04 * R); x.quadraticCurveTo(0, 0.1 * R, 0.75 * R, -0.04 * R); x.lineTo(0.75 * R, -0.24 * R); x.quadraticCurveTo(0, -0.1 * R, -0.75 * R, -0.24 * R); x.closePath(); x.fill();
  x.strokeStyle = TINTA; x.lineWidth = 0.035 * R; x.stroke();
  x.strokeStyle = PAJA_OSCURA; x.lineWidth = 0.025 * R; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(i * 0.17 * R, -0.3 * R); x.lineTo(i * 0.2 * R, -0.6 * R); x.stroke(); } // trenzado de la paja
  x.restore();
  x.strokeStyle = PAJA_OSCURA; x.lineWidth = 0.025 * R; for (let i = 0; i < 9; i++) { const a = -2.6 + i * 0.65; x.beginPath(); x.moveTo(0.85 * R * Math.cos(a), 0.04 * R + 0.15 * R * Math.sin(a)); x.lineTo(1.22 * R * Math.cos(a), 0.04 * R + 0.22 * R * Math.sin(a)); x.stroke(); }
  x.restore();
}
/** Corona propia (no es la de ningún país): aro con cinco picos y tres gemas, con tinta. */
function corona(x: Ctx, cx: number, cy: number, s: number) {
  const forma = () => { x.beginPath(); x.moveTo(cx - s, cy + 0.45 * s); x.lineTo(cx - s * 1.08, cy - 0.55 * s); x.lineTo(cx - 0.55 * s, cy - 0.05 * s); x.lineTo(cx - 0.3 * s, cy - 0.75 * s); x.lineTo(cx, cy - 0.12 * s); x.lineTo(cx + 0.3 * s, cy - 0.75 * s); x.lineTo(cx + 0.55 * s, cy - 0.05 * s); x.lineTo(cx + s * 1.08, cy - 0.55 * s); x.lineTo(cx + s, cy + 0.45 * s); x.closePath(); };
  conTinta(x, forma, ORO, 0.06 * s);
  conTinta(x, () => { x.beginPath(); x.roundRect(cx - 1.02 * s, cy + 0.3 * s, 2.04 * s, 0.32 * s, 0.06 * s); }, "#E2A21F", 0.05 * s);
  for (const [px, py] of [[-1.08, -0.55], [-0.3, -0.75], [0.3, -0.75], [1.08, -0.55]]) conTinta(x, () => { x.beginPath(); x.arc(cx + px * s, cy + py * s, 0.11 * s, 0, Math.PI * 2); }, ORO, 0.04 * s);
  for (const [px, c] of [[-0.55, "#2F6FD0"], [0, "#2F9F5A"], [0.55, "#2F6FD0"]] as const) conTinta(x, () => { x.beginPath(); x.ellipse(cx + px * s, cy + 0.46 * s, 0.1 * s, 0.08 * s, 0, 0, Math.PI * 2); }, c, 0.03 * s);
}

/** Texturas del paño (mapa y máscara del brillo del farol). Lienzo 3:2; u = 0 en el mástil. El canto libre va deshilachado (alfa 0 en las muescas). */
export function texBandera(tipo: TipoBandera): { mapa: THREE.Texture; brillo: THREE.Texture } {
  const k = `bandera|${tipo}`; const y = cache.get(k); if (y) return y;
  const W = 1536, H = 1024, [c, x] = lienzo(W, H), [cg, g] = lienzo(W, H);
  g.fillStyle = "#000"; g.fillRect(0, 0, W, H);
  x.fillStyle = tipo === "propia" ? PANO : ROJO; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 9; i++) { // manchas de pincel en el paño
    const px = ((i * 337) % W), py = ((i * 523) % H), r = 160 + ((i * 71) % 140), m = x.createRadialGradient(px, py, 5, px, py, r);
    m.addColorStop(0, tipo === "propia" ? "rgba(70,60,80,0.35)" : "rgba(255,120,90,0.18)"); m.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = m; x.fillRect(0, 0, W, H);
  }
  x.fillStyle = tipo === "propia" ? PANO_CLARO : "#8E1A22"; x.fillRect(0, 0, 54, H); // vaina del mástil
  x.strokeStyle = TINTA; x.lineWidth = 6; x.beginPath(); x.moveTo(54, 0); x.lineTo(54, H); x.stroke();
  if (tipo === "propia") emblema(x, g, W * 0.53, H * 0.55, H * 0.2);
  else { corona(x, W * 0.52, H * 0.5, H * 0.2); x.strokeStyle = ORO; x.lineWidth = 16; x.strokeRect(80, 34, W - 150, H - 68); x.strokeStyle = TINTA; x.lineWidth = 5; x.strokeRect(72, 26, W - 134, H - 52); x.strokeRect(88, 42, W - 166, H - 84); }
  // canto libre deshilachado: tres muescas
  x.globalCompositeOperation = "destination-out";
  for (const [py, d, a] of [[0.2, 70, 46], [0.52, 110, 60], [0.83, 60, 40]]) { x.beginPath(); x.moveTo(W + 2, H * py - a); x.lineTo(W - d, H * py + 6); x.lineTo(W + 2, H * py + a); x.closePath(); x.fill(); }
  x.globalCompositeOperation = "source-over";
  const mk = (cv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; return t; };
  const r = { mapa: mk(c), brillo: mk(cg) }; cache.set(k, r); return r;
}
/** Emblema solo, sobre fondo transparente, con una mancha negra pintada detrás para que se lea sobre la lona clara de la vela. */
export function texEmblema(): { mapa: THREE.Texture; brillo: THREE.Texture } {
  const k = "emblema"; const y = cache.get(k); if (y) return y;
  const N = 1024, [c, x] = lienzo(N, N), [cg, g] = lienzo(N, N);
  g.fillStyle = "#000"; g.fillRect(0, 0, N, N);
  x.fillStyle = PANO; x.beginPath();
  for (let i = 0; i <= 90; i++) { const a = (i / 90) * Math.PI * 2, r = N * (0.44 + 0.018 * Math.sin(5 * a + 1) + 0.012 * Math.sin(11 * a)); const px = N / 2 + r * Math.cos(a), py = N / 2 + r * Math.sin(a) * 0.96; if (i) x.lineTo(px, py); else x.moveTo(px, py); }
  x.closePath(); x.fill();
  emblema(x, g, N * 0.5, N * 0.52, N * 0.17);
  const mk = (cv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cv); t.anisotropy = 8; return t; };
  const r = { mapa: mk(c), brillo: mk(cg) }; cache.set(k, r); return r;
}

const VERT = `
uniform float uT; uniform float uAmp; uniform float uAncho; uniform float uAlto; uniform float uOndas;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){
  vUv = uv; vec3 p = position; float u = uv.x;
  float A = uAmp * pow(u, 1.15);
  float k1 = 6.2832 * uOndas, k2 = 6.2832 * uOndas * 1.7;
  float f1 = k1 * u - uT * 6.3, f2 = k2 * u + 2.2 * uv.y - uT * 9.4;
  p.z += A * (sin(f1) + 0.35 * sin(f2));
  p.y -= 0.06 * uAlto * u * u;               // el canto libre cae un poco
  p.x -= 0.18 * A * (1.0 - cos(f1));         // el paño se recoge al ondear
  float dAdu = uAmp * 1.15 * pow(max(u, 1e-3), 0.15);
  float dz = (dAdu * (sin(f1) + 0.35 * sin(f2)) + A * (k1 * cos(f1) + 0.35 * k2 * cos(f2))) / uAncho;
  float dzy = A * 0.35 * 2.2 * cos(f2) / uAlto;
  vN = normalize(mat3(modelMatrix) * normalize(vec3(-dz, -dzy, 1.0)));
  vec4 wp = modelMatrix * vec4(p, 1.0); vV = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const FRAG = `
uniform sampler2D uMapa; uniform sampler2D uBrillo; uniform vec3 uLuz; uniform float uDetras;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main(){
  vec4 t = texture2D(uMapa, vUv); if (t.a < 0.5) discard;
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  float nl = dot(N, normalize(uLuz));
  float luz = 0.64 + 0.42 * smoothstep(-0.5, 0.75, nl);           // pliegues: degradado suave, no plástico
  float filo = pow(1.0 - max(dot(N, normalize(vV)), 0.0), 3.0) * 0.12 * max(nl, 0.0);
  float b = texture2D(uBrillo, vUv).r;
  vec3 c = t.rgb * mix(luz, 1.05, b) + filo;
  if (!gl_FrontFacing) c *= uDetras * mix(1.0, 1.5, b);         // de espaldas, en espejo y más oscura (el farol se transparenta)
  gl_FragColor = vec4(c, 1.0);
}`;

export interface OpBandera { tipo: TipoBandera; luz: V3; ancho?: number; alto?: number; amp?: number; ondas?: number; detras?: number }
/** Paño que ondea. Tope del mástil: ancho 2,4 por 1,6 (por defecto). Origen en el canto del mástil, a media altura; sale hacia +x. */
export function hacerBandera(o: OpBandera): THREE.Mesh {
  const W = o.ancho ?? 2.4, H = o.alto ?? W / 1.5, tex = texBandera(o.tipo);
  const geo = new THREE.PlaneGeometry(W, H, 64, 24).translate(W / 2, 0, 0);
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uAmp: { value: o.amp ?? 0.15 * W }, uAncho: { value: W }, uAlto: { value: H }, uOndas: { value: o.ondas ?? 1.25 }, uMapa: { value: tex.mapa }, uBrillo: { value: tex.brillo }, uLuz: { value: new THREE.Vector3(...o.luz) }, uDetras: { value: o.detras ?? 0.6 } },
  });
  return new THREE.Mesh(geo, mat);
}
/** Emblema grande para la vela mayor: paño con fondo transparente que se pone 0,05·ancho delante de la lona (su onda es de 0,006·ancho, no la cruza); ondea poco. */
export function emblemaVela(o: { luz: V3; ancho?: number; detras?: number }): THREE.Mesh {
  const W = o.ancho ?? 6, tex = texEmblema();
  const geo = new THREE.PlaneGeometry(W, W, 32, 32); // centrado: se pone en el centro de la vela
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uAmp: { value: 0.006 * W }, uAncho: { value: W }, uAlto: { value: W }, uOndas: { value: 0.5 }, uMapa: { value: tex.mapa }, uBrillo: { value: tex.brillo }, uLuz: { value: new THREE.Vector3(...o.luz) }, uDetras: { value: o.detras ?? 0.55 } },
  });
  return new THREE.Mesh(geo, mat);
}
/** Pone el paño en el fotograma f (fps 30): función pura, se llama en cada fotograma. */
export function ondear(obj: THREE.Object3D, f: number, fps = 30) {
  obj.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if (m && m.uniforms?.uT) m.uniforms.uT.value = f / fps; });
}
