// muneco3 · pintura: materiales con degradado suave que sigue a la luz, texturas de ropa y pañuelo y el dibujo de la cara.
// Colores de la ficha §8 (cuentagotas sobre RicksClips). Los colores se calculan y se escriben en sRGB tal cual (sin tone mapping).
import * as THREE from "three";
import type { Cara } from "./esqueleto";

export const TINTA = "#321D26"; // ficha §3
export const MANO = "#2E1415";  // ficha §5
const TINTA_CARA = "#2B1820";

const rgb = (h: string) => { const c = parseInt(h.slice(1), 16); return new THREE.Vector3(((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255); };

const VERT = `
varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying vec3 vW;
void main(){
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vV = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const FRAG = `
uniform vec3 uColor; uniform sampler2D uMapa; uniform float uUsaMapa;
uniform vec3 uSombra; uniform float uBrillo; uniform float uFilo; uniform float uVeta; uniform float uPint; uniform vec3 uLuz; uniform float uVetaAtras;
// luz del sitio (neutra por defecto: 1,1,1 y sin puntuales = el reparto aprobado tal cual): color de la luz principal en el lado iluminado,
// tono del lado en sombra y hasta 2 luces puntuales (farol, cerilla) que calientan el lado que las mira
uniform vec3 uLuzColor; uniform vec3 uAmbiente; uniform vec3 uPLP[2]; uniform vec3 uPLC[2]; uniform float uPLF[2]; uniform float uPLR[2];
// (8-dic, «parche») en METROS del mundo (vW): rejilla = sol que entra por una escotilla enrejada (rayas sobre el muñeco); foco = luz de punto con caída fuerte (cerilla)
uniform vec4 uRejA; uniform vec4 uRejB; uniform vec3 uRejDir; uniform vec3 uRejC; uniform vec3 uFocoP; uniform vec3 uFocoC; uniform float uFocoF; uniform float uFocoR;
varying vec3 vN; varying vec3 vV; varying vec2 vUv; varying vec3 vW;
void main(){
  vec3 base = uUsaMapa > 0.5 ? texture2D(uMapa, vUv).rgb : uColor;
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  vec3 L = normalize(uLuz); vec3 V = normalize(vV);
  // pintado (uPint): el borde de la sombra tiembla como una pincelada y hay una segunda mancha de sombra con borde; la veta es una mancha de tono claro, no un brillo de plástico
  float pulso = uPint * (0.20 * sin(vUv.x * 18.85 + vUv.y * 7.0) * sin(vUv.y * 11.0 + 1.3) + 0.09 * sin(vUv.x * 31.42 + 2.0 + vUv.y * 4.0));
  float nl = dot(N, L) + pulso;
  float s = smoothstep(0.35, -0.7, nl);            // degradado continuo hacia el lado contrario a la luz
  s = max(s, uPint * 0.8 * smoothstep(-0.02, -0.22, nl));
  vec3 c = base * mix(vec3(1.0), uSombra, s);
  c += uBrillo * smoothstep(0.15, 1.0, nl);          // lado claro
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  c += uFilo * fres * max(nl, 0.0);                  // filo de luz en el borde que mira a la luz
  float h = dot(N, normalize(L + V));
  // uVetaAtras (pelo): por detrás (u lejos de 0,5, misma cuenta que atras() de gorros.ts) la veta se estrecha y baja, como el brillo suave que se ve de frente
  float fiU = (vUv.x - 0.5) * 6.2832, dAt = abs(atan(sin(fiU), cos(fiU))), xAt = clamp((dAt - 1.51) / 0.45, 0.0, 1.0);
  float kAt = uVetaAtras * (1.0 - (1.0 - xAt) * (1.0 - xAt));
  if (uPint > 0.0) c += uVeta * (1.0 - 0.8 * kAt) * smoothstep(mix(0.84, 0.9, kAt), mix(0.92, 0.99, kAt), h + pulso * 0.3) * (base * 0.55 + 0.2);
  else c += uVeta * pow(max(h, 0.0), 26.0);          // veta de brillo (jarra)
  c *= mix(uAmbiente, uLuzColor, smoothstep(-0.15, 0.55, nl));
  for (int i = 0; i < 2; i++) {
    if (uPLF[i] > 0.0) {
      vec3 d = uPLP[i] - vW; float r = length(d), at = 1.0 - smoothstep(0.0, uPLR[i], r);
      c += base * uPLC[i] * (uPLF[i] * at * at * smoothstep(-0.25, 0.7, dot(N, d / max(r, 1e-4))));
    }
  }
  if (uRejB.z > 0.0) {   // rejilla: se sube del punto hacia el sol hasta el plano de la escotilla y se mira si cae en un hueco entre barrotes y listones
    float t = (uRejA.w - vW.y) / max(-uRejDir.y, 1e-3); vec3 Q = vW - uRejDir * t; float lx = uRejA.y - uRejA.x, u = (Q.x - uRejA.x) / lx;
    float dentro = step(0.0, t) * step(0.0, u) * step(u, 1.0) * (1.0 - smoothstep(uRejA.z - 0.03, uRejA.z, abs(Q.z)));
    float cel = fract(u * uRejB.x), dB = min(cel, 1.0 - cel) * lx / uRejB.x, hueco = smoothstep(uRejB.y * 0.5, uRejB.y * 0.5 + 0.02, dB);
    if (uRejB.w > 0.0) { float dz = min(min(abs(Q.z + 0.3), abs(Q.z)), abs(Q.z - 0.3)); hueco *= smoothstep(0.018, 0.034, dz); }
    c += base * uRejC * (uRejB.z * dentro * hueco * (0.3 + 0.7 * max(dot(N, -uRejDir), 0.0)));
  }
  if (uFocoF > 0.0) { vec3 d = uFocoP - vW; float r = length(d); c += base * uFocoC * (uFocoF / (1.0 + r * r / (uFocoR * uFocoR))) * smoothstep(-0.25, 0.8, dot(N, d / max(r, 1e-4))); }
  gl_FragColor = vec4(c, 1.0);
}`;

export interface OpPintura { color?: string; mapa?: THREE.Texture; sombra?: [number, number, number]; brillo?: number; filo?: number; veta?: number; vetaAtras?: number; pint?: number; luz: [number, number, number]; lado?: THREE.Side }
export function matPintura(o: OpPintura): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, side: o.lado ?? THREE.FrontSide,
    uniforms: {
      uColor: { value: rgb(o.color ?? "#ffffff") }, uMapa: { value: o.mapa ?? null }, uUsaMapa: { value: o.mapa ? 1 : 0 },
      uSombra: { value: new THREE.Vector3(...(o.sombra ?? [0.92, 0.89, 0.95])) }, uBrillo: { value: o.brillo ?? 0.02 }, uFilo: { value: o.filo ?? 0.06 }, uVeta: { value: o.veta ?? 0 }, uVetaAtras: { value: o.vetaAtras ?? 0 }, uPint: { value: o.pint ?? 0 },
      uLuz: { value: new THREE.Vector3(...o.luz) },
      uLuzColor: { value: new THREE.Vector3(1, 1, 1) }, uAmbiente: { value: new THREE.Vector3(1, 1, 1) },
      uPLP: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uPLC: { value: [new THREE.Vector3(), new THREE.Vector3()] }, uPLF: { value: [0, 0] }, uPLR: { value: [1, 1] },
      uRejA: { value: new THREE.Vector4() }, uRejB: { value: new THREE.Vector4() }, uRejDir: { value: new THREE.Vector3(0, -1, 0) }, uRejC: { value: new THREE.Vector3() }, uFocoP: { value: new THREE.Vector3() }, uFocoC: { value: new THREE.Vector3() }, uFocoF: { value: 0 }, uFocoR: { value: 1 },
    },
  });
}
export const matTinta = (color = TINTA, lado: THREE.Side = THREE.FrontSide) => new THREE.MeshBasicMaterial({ color, side: lado, toneMapped: false });

const lienzo = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const textura = (c: HTMLCanvasElement, srgb = false) => {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

/** Camiseta de rayas alrededor del torso: u = vuelta (0,5 = delante), v = altura (0 = bajo). Rayas de 0,2 D como aros (ficha §7). */
export function texRayas(a: string, b: string, largo: number, boton?: string): THREE.Texture {
  const W = 512, H = 1024, c = lienzo(W, H), x = c.getContext("2d")!;
  x.fillStyle = b; x.fillRect(0, 0, W, H);
  const periodo = 0.215, roja = 0.116; // D: ~5 rayas rojas en 1,08 D de torso (ficha §7)
  x.fillStyle = a;
  for (let s = -0.045; s < largo; s += periodo) {
    const y1 = H * (1 - s / largo), y0 = H * (1 - (s + roja) / largo);
    x.fillRect(0, y0, W, y1 - y0);
  }
  if (boton) { // marca de prueba del giro (manual h.1): botón en la línea de delante
    x.fillStyle = boton; x.beginPath();
    x.ellipse(W * 0.5, H * (1 - 0.5 / largo), W * 0.05 / (2 * Math.PI * 0.33), H * 0.05 / largo, 0, 0, Math.PI * 2); x.fill();
  }
  return textura(c);
}

const azar = (i: number) => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };

/** Pañuelo de lunares sobre el casquete: u = vuelta, v = 1 arriba y 0 en el borde. Pintado: más oscuro hacia el borde, manchas de tono y lunares desiguales. */
export function texPanuelo(color: string, lunar: string, radio: number, tetaMax: number, borde?: (u: number) => number): THREE.Texture {
  // con `borde` (teta del borde según u) el pañuelo baja por detrás: el lienzo cubre 2·tetaMax y la mitad de arriba es idéntica a la de siempre
  const W = 1024, H = 512, HT = borde ? 2 * H : H, c = lienzo(W, HT), x = c.getContext("2d")!;
  x.fillStyle = color; x.fillRect(0, 0, W, HT);
  for (let j = 0; j < 128; j++) { // degradado hacia el borde, columna a columna (el borde baja por detrás)
    const L = H * ((borde ? borde((j + 0.5) / 128) : tetaMax) / tetaMax);
    const g = x.createLinearGradient(0, 0, 0, L); g.addColorStop(0, "rgba(255,225,190,0.16)"); g.addColorStop(0.45, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(70,0,40,0.26)");
    x.fillStyle = g; x.fillRect(j * 8, 0, 8, HT);
  }
  for (let i = 0; i < 5; i++) { // manchas de pincel
    const cx = azar(i) * W, cy = (0.45 + 0.5 * azar(i + 9)) * H, r = 90 + 80 * azar(i + 20);
    for (const k of [-1, 0, 1]) { const m = x.createRadialGradient(cx + k * W, cy, 4, cx + k * W, cy, r); m.addColorStop(0, i % 2 ? "rgba(70,0,40,0.16)" : "rgba(255,220,180,0.13)"); m.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = m; x.fillRect(0, 0, W, H); }
  }
  x.fillStyle = lunar;
  const filas: [number, number, number][] = [[0.22, 3, 0.1], [0.6, 5, 0.0], [0.98, 7, 0.45], [1.3, 8, 0.1]]; // teta, cuántos, desfase
  if (borde) filas.push([1.64, 8, 0.55], [1.98, 7, 0.2], [2.3, 5, 0.6]); // lunares de la caída de detrás
  let q = 0;
  for (const [teta0, n, des] of filas) {
    for (let i = 0; i < n; i++) {
      q++;
      const teta = teta0 + 0.07 * (azar(q) - 0.5), r = 0.029 * (0.75 + 0.55 * azar(q + 50)); // D: lunar de ~0,06 D, desigual
      const u = ((i + des + 0.37 + 0.25 * (azar(q + 80) - 0.5)) / n) % 1;
      if (teta > (borde ? borde(u) : tetaMax) - 0.08) continue;
      const y = H * (teta / tetaMax), ry = (r / (radio * tetaMax)) * H, rx = (r / (2 * Math.PI * radio * Math.sin(teta))) * W;
      for (const k of [-1, 0, 1]) { x.beginPath(); x.ellipse((u + k) * W, y, rx, ry, 0, 0, Math.PI * 2); x.fill(); }
    }
  }
  return textura(c);
}

/** Ropa por capas sobre el torso de revolución (ficha §7: 2-4 formas grandes): ang = vuelta en rad (0 = delante, + = izquierda del muñeco), s = altura en D desde el bajo. */
export type Capa =
  | { t: "liso"; color: string }
  | { t: "rayas"; a: string; b: string }
  | { t: "banda"; s0: number; s1: number; color: string }
  | { t: "abierto"; s0: number; s1: number; a0: number; a1: number; dentro: string }   // prenda abierta por delante: hueco de semiancho a0 abajo y a1 arriba
  | { t: "panel"; s0: number; s1: number; a: number; color: string }                   // paño por delante (mandil)
  | { t: "cabo"; ang: number; s0: number; s1: number; ancho: number; color: string }   // cabo de fajín que cuelga
  | { t: "botones"; ang: number; s0: number; s1: number; n: number; r: number; color: string }
  | { t: "costillas"; s0: number; s1: number; n: number; color: string }               // rayitas curvas a los lados (cuerpo flaco)
  // («boletos», 8-dic) capas nuevas; las de arriba no cambian
  | { t: "flores"; flor: string; flor2?: string; centro: string; n?: number; r?: number; s0?: number; s1?: number }   // estampado de flores de 5 pétalos (bata)
  | { t: "pajarita"; s: number; color: string; ang?: number }                          // pajarita en el cuello
  | { t: "placa"; ang: number; s: number; color: string; texto?: string };             // placa con nombre en el pecho
export function texRopa(capas: Capa[], largo: number): THREE.Texture {
  const W = 1024, H = 640, c = lienzo(W, H), x = c.getContext("2d")!;
  const X = (a: number) => W * (a / (2 * Math.PI) + 0.5), Y = (s: number) => H * (1 - s / largo), T = (0.027 * H) / largo, PX = W / (2 * Math.PI * 0.35);
  x.lineJoin = "round"; x.lineCap = "round"; x.strokeStyle = TINTA; x.lineWidth = T;
  for (const k of capas) {
    if (k.t === "liso") { x.fillStyle = k.color; x.fillRect(0, 0, W, H); }
    else if (k.t === "rayas") {
      x.fillStyle = k.b; x.fillRect(0, 0, W, H); x.fillStyle = k.a;
      for (let s = -0.045; s < largo; s += 0.215) x.fillRect(0, Y(s + 0.116), W, Y(s) - Y(s + 0.116));
    } else if (k.t === "banda") {
      x.fillStyle = k.color; x.fillRect(0, Y(k.s1), W, Y(k.s0) - Y(k.s1));
      for (const s of [k.s0, k.s1]) if (s > 0.02 && s < largo - 0.02) { x.beginPath(); x.moveTo(-9, Y(s)); x.lineTo(W + 9, Y(s)); x.stroke(); }
    } else if (k.t === "abierto") {
      const am = (k.a0 + k.a1) / 2 + 0.05, sm = (k.s0 + k.s1) / 2;
      x.fillStyle = k.dentro; x.beginPath(); x.moveTo(X(-k.a0), Y(k.s0)); x.quadraticCurveTo(X(-am), Y(sm), X(-k.a1), Y(k.s1)); x.lineTo(X(k.a1), Y(k.s1)); x.quadraticCurveTo(X(am), Y(sm), X(k.a0), Y(k.s0)); x.closePath(); x.fill(); x.stroke();
    } else if (k.t === "panel") {
      x.fillStyle = k.color; x.beginPath(); x.moveTo(X(-k.a), Y(k.s1)); x.lineTo(X(k.a), Y(k.s1)); x.quadraticCurveTo(X(k.a * 1.08), Y((k.s0 + k.s1) / 2), X(k.a * 0.9), Y(k.s0) + 20); x.lineTo(X(-k.a * 0.9), Y(k.s0) + 20); x.quadraticCurveTo(X(-k.a * 1.08), Y((k.s0 + k.s1) / 2), X(-k.a), Y(k.s1)); x.closePath(); x.fill(); x.stroke();
    } else if (k.t === "cabo") {
      const x0 = X(k.ang), w = k.ancho * PX, y1 = Y(k.s1), y0 = Y(k.s0);
      x.fillStyle = k.color; x.beginPath(); x.moveTo(x0 - w * 0.5, y1 - 4); x.lineTo(x0 + w * 0.5, y1 - 4); x.quadraticCurveTo(x0 + w * 0.95, (y0 + y1) / 2, x0 + w * 0.7, y0); x.quadraticCurveTo(x0 + w * 0.1, y0 - w * 0.35, x0 - w * 0.45, y0 - w * 0.1); x.quadraticCurveTo(x0 - w * 0.75, (y0 + y1) / 2, x0 - w * 0.5, y1 - 4); x.closePath(); x.fill(); x.stroke();
    } else if (k.t === "botones") {
      x.fillStyle = k.color; x.lineWidth = T * 0.6;
      for (let i = 0; i < k.n; i++) { const s = k.n > 1 ? k.s0 + ((k.s1 - k.s0) * i) / (k.n - 1) : k.s0; x.beginPath(); x.ellipse(X(k.ang), Y(s), k.r * PX, (k.r * H) / largo, 0, 0, Math.PI * 2); x.fill(); x.stroke(); }
      x.lineWidth = T;
    } else if (k.t === "costillas") {
      x.save(); x.strokeStyle = k.color; x.lineWidth = T * 0.7;
      for (let i = 0; i < k.n; i++) { const s = k.s0 + ((k.s1 - k.s0) * i) / Math.max(1, k.n - 1); for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(X(sg * 0.12), Y(s)); x.quadraticCurveTo(X(sg * 0.5), Y(s - 0.05), X(sg * 0.95), Y(s + 0.01)); x.stroke(); } }
      x.restore();
    } else if (k.t === "flores") {   // repartidas en rejilla con sacudida fija (mismo dibujo siempre); tinta fina
      const n = k.n ?? 34, r = (k.r ?? 0.045) * PX, s0 = k.s0 ?? 0, s1 = k.s1 ?? largo, cols = Math.max(4, Math.round(Math.sqrt(n * 2.2))), filas = Math.max(2, Math.ceil(n / cols));
      x.save(); x.lineWidth = T * 0.35;
      for (let i = 0; i < cols * filas; i++) { const cI = i % cols, fI = Math.floor(i / cols), h = Math.sin(i * 12.9898) * 43758.5453, j = h - Math.floor(h);
        const px = ((cI + 0.5 + (fI % 2) * 0.5 + 0.3 * (j - 0.5)) / cols) * W, py = Y(s0 + ((fI + 0.5 + 0.3 * (j - 0.5)) / filas) * (s1 - s0)), rr = r * (0.8 + 0.4 * j), rot = j * 6.3;
        x.fillStyle = i % 2 && k.flor2 ? k.flor2 : k.flor;
        for (let p = 0; p < 5; p++) { const a = rot + (p * 2 * Math.PI) / 5; x.beginPath(); x.ellipse(px + Math.cos(a) * rr * 0.62, py + Math.sin(a) * rr * 0.62, rr * 0.48, rr * 0.36, a, 0, Math.PI * 2); x.fill(); x.stroke(); }
        x.fillStyle = k.centro; x.beginPath(); x.arc(px, py, rr * 0.3, 0, Math.PI * 2); x.fill(); x.stroke(); }
      x.restore();
    } else if (k.t === "pajarita") {   // dos lazos triangulares redondeados y nudo, a lo ancho del cuello
      const cx = X(k.ang ?? 0), cy = Y(k.s), w = 0.11 * PX, h = (0.075 * H) / largo;
      x.save(); x.fillStyle = k.color; x.lineWidth = T * 0.7;
      for (const sg of [-1, 1]) { x.beginPath(); x.moveTo(cx, cy); x.quadraticCurveTo(cx + sg * w * 0.5, cy - h * 0.9, cx + sg * w, cy - h * 0.75); x.quadraticCurveTo(cx + sg * w * 1.12, cy, cx + sg * w, cy + h * 0.75); x.quadraticCurveTo(cx + sg * w * 0.5, cy + h * 0.9, cx, cy); x.closePath(); x.fill(); x.stroke(); }
      x.beginPath(); x.ellipse(cx, cy, w * 0.2, h * 0.42, 0, 0, Math.PI * 2); x.fill(); x.stroke(); x.restore();
    } else if (k.t === "placa") {   // rectángulo redondeado con el texto en tinta
      const cx = X(k.ang), cy = Y(k.s), w = 0.16 * PX, h = (0.08 * H) / largo;
      x.save(); x.fillStyle = k.color; x.lineWidth = T * 0.6; x.beginPath(); x.roundRect(cx - w / 2, cy - h / 2, w, h, h * 0.2); x.fill(); x.stroke();
      if (k.texto) { x.fillStyle = TINTA; x.font = `bold ${Math.round(h * 0.62)}px Arial, sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(k.texto, cx, cy + h * 0.04); }
      x.restore();
    }
  }
  return textura(c);
}

/** Mancha blanda para la sombra de contacto. */
export function texSombra(): THREE.Texture {
  const c = lienzo(128, 128), x = c.getContext("2d")!;
  const g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.55, "rgba(255,255,255,0.75)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Marca de la cara: como mucho una por muñeco (ficha §12). lado: +1 = ojo izquierdo del muñeco (derecha de la imagen). */
export type Marca = { t: "cicatriz" | "tajo" | "parche" | "sinOjo" | "tajoV"; lado: 1 | -1 } | { t: "bigote"; /** («boletos») relleno (si falta, tinta) */ color?: string; /** «morsa»: ancho y caído sobre el labio */ forma?: "manillar" | "morsa" } | { t: "cosida" };   // tajoV: cicatriz vertical sobre el ojo (se abre con cara.ojoMarca); cosida: cicatriz horizontal cosida bajo los ojos
type Ctx = CanvasRenderingContext2D;
/** Trazo de pincel con pulso: grueso en el centro y fino en las puntas (ficha §3: solo los rasgos de la cara se afinan). */
function lente(x: Ctx, ax: number, ay: number, cx: number, cy: number, bx: number, by: number, w: number) {
  let nx = -(by - ay), ny = bx - ax; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
  x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo(cx + nx * w, cy + ny * w, bx, by); x.quadraticCurveTo(cx - nx * w, cy - ny * w, ax, ay); x.closePath(); x.fill();
  x.save(); x.lineWidth = w * 0.45; x.beginPath(); x.moveTo(ax, ay); x.quadraticCurveTo(cx, cy, bx, by); x.stroke(); x.restore();
}

/** («parche») ojo de la cicatriz vertical: cerrado (párpado) o abierto con el iris carmesí y un halo rojo de haki; la cicatriz pasa por detrás del ojo. */
function ojoTajoV(x: Ctx, cara: Cara, lado: number, sinTajo = false) {
  const o = cara.ojoMarca, ab = o ? Math.min(1, Math.max(0, o.abre)) : 0, e = o?.esc ?? 1, b = o?.brillo ?? 0;
  if (b > 0.01) { const r = 0.34 * (0.6 + 0.4 * b), g = x.createRadialGradient(0, 0, 0.02, 0, 0, r); g.addColorStop(0, `rgba(255,40,50,${0.62 * b})`); g.addColorStop(0.45, `rgba(225,16,40,${0.3 * b})`); g.addColorStop(1, "rgba(200,0,30,0)"); x.save(); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, Math.PI * 2); x.fill(); x.restore(); }
  if (!sinTajo) x.save(), x.fillStyle = "#3a1a20", x.strokeStyle = "#3a1a20", lente(x, lado * 0.014, -0.225, -lado * 0.016, -0.02, lado * 0.01, 0.19, 0.0125), x.restore();
  if (ab < 0.06) { lente(x, -0.092, -0.012, 0, 0.034, 0.092, -0.004, 0.03); return; }
  // (8-dic, usuario: «ponlo como si estuviera normal pero rojo») EXACTAMENTE el ojo «luna» normal del kit (párpado + media luna, mismas medidas), con la media luna ROJA en vez de tinta
  x.save(); lente(x, -0.096 * e, 0, 0, -0.006, 0.096 * e, 0, 0.033);
  x.fillStyle = "#D9141E"; x.beginPath(); x.ellipse(0, 0.004, 0.068 * e, 0.1 * 0.75 * e * ab, 0, 0, Math.PI); x.fill(); x.restore();
}
/** («parche») puro en la comisura: base, dirección y largo en D sobre el lienzo de la cara. */
function geoPuro(cara: Cara, dx: number, dy: number, comp: number) {
  const pu = cara.puro!, l = pu.lado ?? 1, g = cara.bocaGiro ?? 0, mx = 1.43 * dx + (cara.bocaX ?? 0) * comp, my = 0.158 + dy * 1.1, a = -0.3 + (pu.ang ?? 0);
  const ux = l * Math.cos(a) * (0.6 + 0.4 * comp), uy = Math.sin(a);
  return { bx: mx + l * 0.085 * comp * Math.cos(g), by: my + 0.014 + l * 0.085 * Math.sin(g), ang: Math.atan2(uy, ux), L: (pu.tipo === "pitillo" ? 0.2 : 0.29) * Math.hypot(ux, uy) };
}
/** Punta del puro (D, en el lienzo de la cara: x a la derecha de la imagen, y hacia abajo): de ahí sale el humo. */
export function puntaPuro(cara: Cara, dx: number, dy: number, comp: number): [number, number] { const q = geoPuro(cara, dx, dy, comp); return [q.bx + Math.cos(q.ang) * q.L, q.by + Math.sin(q.ang) * q.L]; }

/** La cara: pocos rasgos de tinta, finos y limpios (ficha §6). El lienzo cubre 1,05 D; dx, dy = deslizamiento de los ojos en D; comp = compresión al girar. */
export function dibujaCara(cara: Cara, dx: number, dy: number, comp: number, piel: string, marca?: Marca): HTMLCanvasElement {
  const N = 512, c = lienzo(N, N), x = c.getContext("2d")!;
  const k = N / 1.05; // px por D
  x.translate(N / 2, N / 2); x.scale(k, k);
  x.save(); x.beginPath(); x.ellipse(0, 0, 0.488, 0.488 * 0.93, 0, 0, Math.PI * 2); x.clip();
  x.lineCap = "round"; x.lineJoin = "round"; x.strokeStyle = TINTA_CARA; x.fillStyle = TINTA_CARA;
  const ey = (cara.ojosY ?? 0.0) + dy, sep = 0.285 * comp, cierre = Math.min(1, Math.max(0, cara.cierre ?? 0));
  if (marca && marca.t === "parche") { // la cinta del parche cruza la cabeza
    const ex = dx + (marca.lado * sep) / 2; x.lineWidth = 0.02; x.beginPath(); x.moveTo(ex - marca.lado * 0.8, ey - 0.3); x.lineTo(ex + marca.lado * 0.4, ey + 0.15); x.stroke();
  }
  for (const lado of [-1, 1]) {
    const ex = dx + (lado * sep) / 2, m = marca && marca.t !== "bigote" && marca.t !== "cosida" && marca.lado === lado ? marca.t : null;
    if (m === "sinOjo") continue;
    x.save(); x.translate(ex, ey); x.scale(comp, 1);
    if (m === "parche") { x.beginPath(); x.ellipse(0, 0.005, 0.1, 0.09, 0, 0, Math.PI * 2); x.fill(); x.restore(); continue; }
    const ab = 1 - cierre;
    if (m === "tajoV") { ojoTajoV(x, cara, lado); x.restore(); continue; }
    if (cara.cejas && m !== "tajo") { // sobre el tajo no va ceja: ceja + párpado + cicatriz se leían como «‡»
      x.save(); x.translate(0, -0.118 - cara.cejas.alto); x.rotate(lado * cara.cejas.ang);
      lente(x, -0.085, 0.004, 0, -0.014, 0.085, 0.004, 0.027); x.restore();
    }
    const tipo = m === "tajo" ? "tajo" : cierre > 0.92 || cara.guino === lado ? "raya" : cara.ojos;   // («boletos») guino: cierra solo el ojo de ese lado
    if (tipo === "tajo") {
      // ojo cerrado del tajo: párpado curvo hacia abajo y la cicatriz larga, fina y algo inclinada, corrida hacia fuera (antes, raya + raya = cruz)
      lente(x, -0.092, -0.012, 0, 0.034, 0.092, -0.004, 0.03);
      x.save(); x.lineWidth = 0.008; lente(x, lado * 0.085, -0.25, lado * 0.045, -0.02, lado * 0.035, 0.215, 0.011); x.restore();
    } else if (tipo === "luna" || tipo === "raya") {
      lente(x, -0.096, 0, 0, -0.006, 0.096, 0, 0.033);
      if (tipo === "luna") { x.beginPath(); x.ellipse(0, 0.004, 0.068, 0.1 * (cara.parpado ?? 0.75) * ab, 0, 0, Math.PI); x.fill(); }
    } else if (tipo === "mayor") {
      // el vértice mira al centro de la cara: > <
      lente(x, lado * 0.085, -0.075 * ab, lado * 0.005, -0.0375 * ab, -lado * 0.075, 0, 0.03); lente(x, -lado * 0.075, 0, lado * 0.005, 0.0375 * ab, lado * 0.085, 0.075 * ab, 0.03);
    } else if (tipo === "O") {
      // ojos muy abiertos: óvalo alto y estrecho de trazo fino con la pupila grande y baja (antes, aros redondos de trazo grueso que se leían como gafas)
      x.lineWidth = 0.015; x.fillStyle = piel; x.beginPath(); x.ellipse(0, 0, 0.068, 0.098 * Math.max(ab, 0.1), 0, 0, Math.PI * 2); x.fill(); x.stroke();
      x.fillStyle = TINTA_CARA; x.beginPath(); x.ellipse(0, 0.018 * ab, 0.036, 0.046 * ab, 0, 0, Math.PI * 2); x.fill();
    } else if (tipo === "arco") {
      lente(x, -0.09, 0.035 * ab, 0, -0.105 * ab, 0.09, 0.035 * ab, 0.032);
    } else if (tipo === "blanco") {
      // (haki, 7-dic) ojos EN BLANCO: redondo sin pupila, de trazo fino (desmayado)
      x.save(); x.lineWidth = 0.016; x.fillStyle = "#fbfbf4"; x.beginPath(); x.ellipse(0, 0, 0.078, 0.092 * Math.max(ab, 0.1), 0, 0, Math.PI * 2); x.fill(); x.stroke(); x.restore();
    } else if (tipo === "aro") {
      // (haki, 7-dic) ojo abierto y fijo con el iris en un aro carmesí y la pupila pequeña
      x.save(); x.lineWidth = 0.016; x.fillStyle = "#fbfbf4"; x.beginPath(); x.ellipse(0, 0, 0.082, 0.07 * Math.max(ab, 0.1), 0, 0, Math.PI * 2); x.fill(); x.stroke();
      x.strokeStyle = "#E0101A"; x.lineWidth = 0.02; x.beginPath(); x.arc(0, 0, 0.036, 0, Math.PI * 2); x.stroke(); x.fillStyle = TINTA_CARA; x.beginPath(); x.arc(0, 0, 0.016, 0, Math.PI * 2); x.fill(); x.restore();
    }
    else if (tipo === "bola") {
      // («parche») ojos enormes y brillantes: globo claro, iris celeste, pupila grande y dos brillos
      const ry = 0.118 * Math.max(ab, 0.08), mi = cara.mira ?? [0, 0];
      x.save(); x.lineWidth = 0.016; x.fillStyle = "#F1FAF6"; x.beginPath(); x.ellipse(0, 0, 0.112, ry, 0, 0, Math.PI * 2); x.fill(); x.save(); x.clip();
      const ix = 0.03 * mi[0], iy = 0.012 + 0.03 * mi[1];
      x.fillStyle = "#8FD6E4"; x.beginPath(); x.arc(ix, iy, 0.088, 0, Math.PI * 2); x.fill();
      x.fillStyle = TINTA_CARA; x.beginPath(); x.arc(ix * 1.25, iy, 0.055, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#ffffff"; x.beginPath(); x.arc(ix - 0.034, iy - 0.04, 0.024, 0, Math.PI * 2); x.fill(); x.beginPath(); x.arc(ix + 0.034, iy + 0.034, 0.011, 0, Math.PI * 2); x.fill();
      x.restore(); x.beginPath(); x.ellipse(0, 0, 0.112, ry, 0, 0, Math.PI * 2); x.stroke(); x.restore();
    }
    if (m === "cicatriz") {   // (7-dic, usuario) bajo el ojo: trazo CURVO fino con DOS puntadas cruzadas; va en el lienzo de la cara: gira y se desliza con ella
      x.save(); x.strokeStyle = "#2a1410"; x.lineCap = "round"; x.lineWidth = 0.0125; x.beginPath(); x.translate(lado * 0.05, 0); x.moveTo(-0.046, 0.1); x.quadraticCurveTo(0.002, 0.136, 0.046, 0.096); x.stroke();   // (7-dic, director) en la mejilla bajo el ojo y hacia fuera: antes tocaba el ojo y la comisura
      x.lineWidth = 0.0105; for (const [px, py, a] of [[-0.018, 0.1125, 0.22], [0.02, 0.1115, -0.24]]) { x.beginPath(); x.moveTo(px - 0.019 * Math.sin(a), py - 0.019 * Math.cos(a)); x.lineTo(px + 0.019 * Math.sin(a), py + 0.019 * Math.cos(a)); x.stroke(); }
      x.restore(); }
    x.restore();
  }
  if (cara.ojoMarca && cara.ojoMarca.lado && cara.ojoMarca.abre >= 0.06) {   // («parche») ojo de haki en un ojo SANO (capitán): tapa el ojo normal y pinta encima el abierto
    x.save(); x.translate(dx + (cara.ojoMarca.lado * sep) / 2, ey); x.scale(comp, 1); x.fillStyle = piel; x.beginPath(); x.ellipse(0, -0.005, 0.125, 0.1, 0, 0, Math.PI * 2); x.fill(); x.fillStyle = TINTA_CARA; ojoTajoV(x, cara, cara.ojoMarca.lado, true); x.restore();
  }
  if (cara.mechones) {   // («parche») mechones sueltos que caen del pelo sobre la frente y la sien
    x.save(); x.fillStyle = cara.mechones; x.strokeStyle = cara.mechones;
    lente(x, dx - 0.05 * comp, -0.5, dx - 0.2 * comp, -0.3, dx - 0.115 * comp, ey - 0.165, 0.06);
    lente(x, dx + 0.16 * comp, -0.5, dx + 0.31 * comp, -0.33, dx + 0.235 * comp, ey - 0.14, 0.052);
    lente(x, dx + 0.02 * comp, -0.5, dx + 0.07 * comp, -0.36, dx + 0.035 * comp, ey - 0.225, 0.04);
    lente(x, dx - 0.36 * comp - 0.1, -0.36, dx - 0.4 * comp - 0.08, -0.12, dx - 0.36 * comp - 0.085, ey + 0.035, 0.046);
    x.restore();
  }
  if (marca && marca.t === "cosida") {   // («parche») cicatriz horizontal cosida, de lado a lado bajo los ojos; se desliza con la cara
    // (7-dic, ref. del usuario) UNA cicatriz de mejilla a mejilla por el puente de la nariz, con 14 puntadas cortas perpendiculares; ceño y ojeras marcados
    const w = 0.445 * (0.5 + 0.5 * comp), y0 = ey + 0.098, ya = y0 + 0.03, yb = y0 - 0.03, yc = y0 + 0.022;
    x.save(); x.strokeStyle = "#3a1a20"; x.lineWidth = 0.0115; x.beginPath(); x.moveTo(dx - w, ya); x.quadraticCurveTo(dx, yb, dx + w, yc); x.stroke(); x.lineWidth = 0.0085;
    for (let i = 0; i < 14; i++) { const t = (i + 0.5) / 14, u = 1 - t, px = dx - w + 2 * w * t, py = u * u * ya + 2 * u * t * yb + t * t * yc, tx = 2 * w, ty = 2 * u * (yb - ya) + 2 * t * (yc - yb), tl = Math.hypot(tx, ty), nx = -ty / tl, ny = tx / tl, h = 0.0155 + 0.003 * (i % 3); x.beginPath(); x.moveTo(px - nx * h, py - ny * h); x.lineTo(px + nx * h, py + ny * h); x.stroke(); }
    x.strokeStyle = TINTA_CARA; x.lineWidth = 0.0085; x.globalAlpha = 0.8;
    for (const l of [-1, 1]) { x.beginPath(); x.moveTo(dx + l * 0.022 * comp, ey - 0.15); x.quadraticCurveTo(dx + l * 0.012 * comp, ey - 0.12, dx + l * 0.026 * comp, ey - 0.085); x.stroke();   // ceño
      x.beginPath(); x.moveTo(dx + l * (sep / 2 - 0.07 * comp), ey + 0.058); x.quadraticCurveTo(dx + l * sep / 2, ey + 0.074, dx + l * (sep / 2 + 0.075 * comp), ey + 0.05); x.stroke(); }   // ojera
    x.restore();
  }
  if (cara.parche) {   // («parche») parche con cinta: pieza de cara que va de un ojo a otro; la cinta sigue por detrás en 3D (construir.ts)
    const q = cara.parche, px = dx + (q.p * sep) / 2, py = ey - (q.sube ?? 0) + 0.004, k = 0.64 * Math.max(-1, Math.min(1, q.p));
    x.save(); x.strokeStyle = "#1F1A22"; x.lineWidth = 0.026; x.beginPath(); x.moveTo(px - 0.75, py - 0.75 * k); x.lineTo(px + 0.75, py + 0.75 * k); x.stroke();
    x.translate(px, py); x.rotate((q.giro ?? 0) + Math.atan(k) * 0.5); x.scale(comp, 1);
    x.fillStyle = "#1F1A22"; x.beginPath(); x.moveTo(-0.108, -0.06); x.quadraticCurveTo(0, -0.095, 0.108, -0.06); x.quadraticCurveTo(0.112, 0.06, 0, 0.108); x.quadraticCurveTo(-0.112, 0.06, -0.108, -0.06); x.closePath(); x.fill();
    x.strokeStyle = "rgba(255,255,255,0.2)"; x.lineWidth = 0.011; x.beginPath(); x.moveTo(-0.075, -0.035); x.quadraticCurveTo(-0.02, -0.062, 0.05, -0.05); x.stroke();
    x.restore();
  }
  if (cara.gafas) {   // («boletos», reparto r1) gafas REDONDAS alrededor de los ojos: el ojo se lee siempre dentro del cristal (antes, media luna bajo el ojo que lo vaciaba)
    const ga = cara.gafas, cy = ey + (ga.alto ?? 0.012), rx = 0.122, ry = 0.1, rxc = rx * comp;
    const lenteG = (cx: number) => { x.beginPath(); x.ellipse(cx, cy, rxc, ry, 0, 0, Math.PI * 2); };
    x.save();
    for (const lado of [-1, 1]) { const cx = dx + (lado * sep) / 2; lenteG(cx); x.fillStyle = "rgba(214,236,255,0.16)"; x.fill();
      x.strokeStyle = "rgba(255,255,255,0.8)"; x.lineWidth = 0.014; x.beginPath(); x.ellipse(cx, cy, rxc * 0.72, ry * 0.72, 0, Math.PI * 1.08, Math.PI * 1.42); x.stroke(); }   // brillo del cristal arriba a la izquierda
    const trazo = (fn: () => void) => { x.strokeStyle = TINTA_CARA; x.lineWidth = 0.03; fn(); x.stroke(); x.strokeStyle = ga.color; x.lineWidth = 0.016; fn(); x.stroke(); };   // (r2) montura más fina: manda el ojo
    for (const lado of [-1, 1]) { const cx = dx + (lado * sep) / 2; trazo(() => lenteG(cx)); trazo(() => { x.beginPath(); x.moveTo(cx + lado * rxc, cy - 0.02); x.lineTo(cx + lado * (rxc + 0.085), cy - 0.045); }); }
    trazo(() => { x.beginPath(); x.moveTo(dx - sep / 2 + rxc, cy - 0.022); x.quadraticCurveTo(dx, cy - 0.06, dx + sep / 2 - rxc, cy - 0.022); });
    if (ga.cadena) for (const lado of [-1, 1]) {   // cuentas desde la patilla, bajando por la mejilla hasta la barbilla
      const ax = dx + lado * (sep / 2 + rxc + 0.085), ay = cy - 0.045, bx = dx + lado * 0.12 * comp, by = 0.47, kx = dx + lado * (0.36 * comp + 0.06), ky = 0.36;
      for (let i = 0; i <= 18; i++) { const t = i / 18, u = 1 - t, px = u * u * ax + 2 * u * t * kx + t * t * bx, py = u * u * ay + 2 * u * t * ky + t * t * by;
        x.fillStyle = TINTA_CARA; x.beginPath(); x.arc(px, py, 0.0105, 0, 7); x.fill(); x.fillStyle = ga.cadena; x.beginPath(); x.arc(px, py, 0.0065, 0, 7); x.fill(); }
    }
    x.restore();
  }
  if (cara.sudor && cara.sudor > 0.02) {   // («boletos», reparto r1) gota de sudor en la sien de la derecha de la imagen, con brillo; se desliza con la cara
    const s = Math.min(1, cara.sudor), gx = dx + 0.3 * comp + 0.03, gy = ey - 0.1, h = 0.13 * s, r = 0.045 * s;
    x.save(); x.fillStyle = "#BFE6FF"; x.strokeStyle = TINTA_CARA; x.lineWidth = 0.013;
    x.beginPath(); x.moveTo(gx, gy - h); x.quadraticCurveTo(gx + r * 1.1, gy - h * 0.25, gx + r, gy); x.arc(gx, gy, r, 0, Math.PI); x.quadraticCurveTo(gx - r * 1.1, gy - h * 0.25, gx, gy - h); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = "rgba(255,255,255,0.9)"; x.beginPath(); x.ellipse(gx - r * 0.35, gy - r * 0.2, r * 0.22, r * 0.4, 0.3, 0, Math.PI * 2); x.fill(); x.restore();
  }
  // boca: se desliza 1,43 veces lo que los ojos (manual h.2)
  const w0: Record<string, number> = { mueca: 0.07, raya: 0.1, onda: 0.2, dientes: 0.25, o: 0.07, risa: 0.24, sonrisa: 0.2, habla: 1 };
  const w = w0[cara.boca] * (cara.bocaEsc ?? 1), abre = cara.bocaAbre ?? 1;
  x.save(); x.translate(1.43 * dx + (cara.bocaX ?? 0) * comp, 0.158 + dy * 1.1 + (cara.bocaY ?? 0)); x.rotate(cara.bocaGiro ?? 0); x.scale(comp, 1);   // («boletos» reparto) bocaY: la boca más abajo (bajo el bigote de morsa)
  if (marca && marca.t === "bigote" && marca.forma !== "morsa") for (const sg of [-1, 1]) { // bigote de manillar: hace de nariz (ficha §6)
    x.save(); if (marca.color) x.fillStyle = marca.color;
    x.beginPath(); x.moveTo(0, -0.08); x.bezierCurveTo(sg * 0.06, -0.105, sg * 0.15, -0.06, sg * 0.2, -0.112); x.bezierCurveTo(sg * 0.19, -0.03, sg * 0.08, -0.022, 0, -0.048); x.closePath(); x.fill();
    if (marca.color) { x.lineWidth = 0.014; x.stroke(); } x.restore();
  }
  x.fillStyle = "#5C2027"; x.lineWidth = 0.024;
  if (cara.boca === "mueca") { x.fillStyle = TINTA_CARA; lente(x, -w / 2, 0.008, 0, -0.018, w / 2, 0.01, 0.028); }
  else if (cara.boca === "raya") { x.fillStyle = TINTA_CARA; lente(x, -w / 2, 0, 0, 0.003, w / 2, 0, 0.026); }
  else if (cara.boca === "sonrisa") { x.fillStyle = TINTA_CARA; lente(x, -w / 2, -0.01, 0, 0.07, w / 2, -0.02, 0.026); }
  else if (cara.boca === "onda") {
    x.beginPath(); x.moveTo(-w / 2, 0.01); x.bezierCurveTo(-w * 0.3, -0.05, -w * 0.15, -0.05, 0, 0); x.bezierCurveTo(w * 0.15, 0.05, w * 0.3, 0.05, w / 2, -0.01); x.stroke();
  } else if (cara.boca === "o") { x.beginPath(); x.ellipse(0, 0.01, w / 2, 0.045 * abre, 0, 0, Math.PI * 2); x.fill(); x.stroke(); }
  else if (cara.boca === "habla") {
    const h = cara.habla ?? { w: 0.12, h: 0 }, a = h.w / 2;
    if (h.h < 0.015) { x.fillStyle = TINTA_CARA; lente(x, -a, 0, 0, 0.004, a, 0, 0.026); }
    else {
      const forma = () => { x.beginPath(); if (h.r) x.ellipse(0, h.h * 0.4, a, h.h / 2, 0, 0, Math.PI * 2); else { x.moveTo(-a, 0); x.quadraticCurveTo(0, -0.014, a, 0); x.quadraticCurveTo(a * 0.85, h.h, 0, h.h); x.quadraticCurveTo(-a * 0.85, h.h, -a, 0); x.closePath(); } };
      forma(); x.fill(); x.save(); forma(); x.clip();
      if (h.l) { x.fillStyle = "#E69A9C"; x.beginPath(); x.ellipse(0.01, h.h * 1.02, a * 0.62, h.h * 0.42, 0, 0, Math.PI * 2); x.fill(); }
      if (h.d) { x.fillStyle = piel; x.fillRect(-a, -0.03, 2 * a, 0.03 + Math.min(0.032, h.h * 0.38)); }
      x.restore(); forma(); x.stroke();
    }
  }
  else if (cara.boca === "dientes" || cara.boca === "risa") {
    const hondo = (cara.boca === "risa" ? 0.2 : 0.13) * abre;
    const forma = () => { x.beginPath(); x.moveTo(-w / 2, -0.012); x.quadraticCurveTo(0, 0.012, w / 2, -0.03); x.quadraticCurveTo(w * 0.28, hondo, -w * 0.08, hondo * 0.86); x.quadraticCurveTo(-w * 0.4, hondo * 0.62, -w / 2, -0.012); x.closePath(); };
    forma(); x.fill();
    x.save(); forma(); x.clip();
    if (cara.boca === "risa") { x.fillStyle = "#E69A9C"; x.beginPath(); x.ellipse(w * 0.06, hondo * 1.02, w * 0.3, hondo * 0.42, 0, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = piel; const alto = cara.boca === "risa" ? 0.03 : 0.052;
    x.beginPath(); x.moveTo(-w / 2, -0.04); x.lineTo(w / 2, -0.05); x.lineTo(w / 2, alto - 0.012); x.quadraticCurveTo(0, alto + 0.022, -w / 2, alto); x.closePath(); x.fill();
    const dO = cara.dienteOro, xo0 = dO ? (dO.lado > 0 ? w / 5.2 : -w / 5.2) : 0, xo1 = dO ? (dO.lado > 0 ? (2 * w) / 5.2 : 0) : 0;
    if (dO) {   // («boletos») diente de oro: degradado oro con brillo arriba
      const gr = x.createLinearGradient(0, -0.03, 0, alto); gr.addColorStop(0, "#FFF0A8"); gr.addColorStop(0.35, "#F2B92E"); gr.addColorStop(1, "#A8761C");
      x.fillStyle = gr; x.fillRect(xo0, -0.03, xo1 - xo0, alto + 0.03); x.fillStyle = piel;
    }
    if (cara.boca === "dientes" || dO) { x.lineWidth = 0.009; for (let i = -1; i <= 2; i++) { if (cara.boca === "risa" && !(dO && (i * w) / 5.2 >= xo0 - 1e-6 && (i * w) / 5.2 <= xo1 + 1e-6)) continue; x.beginPath(); x.moveTo((i * w) / 5.2, -0.03); x.lineTo((i * w) / 5.2, alto + 0.03); x.stroke(); } }
    x.restore();
    x.lineWidth = 0.024; forma(); x.stroke();
    if (dO && (dO.brillo ?? 0) > 0.01) {   // destello de 4 puntas sobre el diente (el «tin»)
      const b = dO.brillo!, cx = (xo0 + xo1) / 2, cy = alto * 0.35, R = 0.09 * b;
      x.save(); x.fillStyle = "#FFFBE6"; x.strokeStyle = TINTA_CARA; x.lineWidth = 0.006; x.beginPath();
      for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? R * 0.22 : R; x.lineTo(cx + r * Math.sin(a), cy - r * Math.cos(a)); } x.closePath(); x.fill(); x.stroke(); x.restore();
    }
  }
  if (marca && marca.t === "bigote" && marca.forma === "morsa") for (const sg of [-1, 1]) {   // («boletos», reparto r1) bigote de morsa: mullido, con volumen (claro arriba, lila abajo) y 3 mechas en punta por lado; queda ENCIMA de la boca, que se lee debajo
    x.save(); x.translate(0, -(cara.bocaY ?? 0)); const gr = x.createLinearGradient(0, -0.065, 0, 0.03); gr.addColorStop(0, marca.color ?? "#FBF8F2"); gr.addColorStop(1, "#D3CCDD"); x.fillStyle = gr; x.strokeStyle = TINTA_CARA; x.lineWidth = 0.017;   // translate: el bigote no baja con bocaY (hace de nariz en su sitio)
    x.beginPath(); x.moveTo(0, -0.064); x.bezierCurveTo(sg * 0.12, -0.082, sg * 0.2, -0.05, sg * 0.218, 0.032);
    x.quadraticCurveTo(sg * 0.196, 0.004, sg * 0.176, -0.004); x.quadraticCurveTo(sg * 0.166, 0.02, sg * 0.146, 0.026); x.quadraticCurveTo(sg * 0.13, 0.0, sg * 0.11, -0.01);
    x.quadraticCurveTo(sg * 0.1, 0.012, sg * 0.079, 0.015); x.quadraticCurveTo(sg * 0.064, -0.008, sg * 0.044, -0.016); x.quadraticCurveTo(sg * 0.026, 0.0, 0, -0.012); x.closePath(); x.fill(); x.stroke();
    x.strokeStyle = "rgba(50,29,38,0.3)"; x.lineWidth = 0.006; for (const k of [0.28, 0.52, 0.76]) { x.beginPath(); x.moveTo(sg * 0.2 * k, -0.05 + 0.01 * k); x.quadraticCurveTo(sg * (0.2 * k + 0.018), -0.025, sg * (0.2 * k + 0.012), 0.0); x.stroke(); }   // mechas
    x.restore();
  }
  if (cara.lengua && cara.lengua > 0.02) {   // («boletos», reparto r1) punta de la lengua fuera por la comisura derecha de la imagen (concentrado)
    const l = Math.min(1, cara.lengua), lx = w * 0.3, ly = 0.01;
    x.save(); x.fillStyle = "#E8858F"; x.strokeStyle = TINTA_CARA; x.lineWidth = 0.013;
    x.beginPath(); x.moveTo(lx - 0.03, ly); x.quadraticCurveTo(lx - 0.036, ly + 0.075 * l, lx + 0.004, ly + 0.08 * l); x.quadraticCurveTo(lx + 0.042, ly + 0.07 * l, lx + 0.032, ly); x.closePath(); x.fill(); x.stroke();
    x.strokeStyle = "rgba(120,30,40,0.6)"; x.lineWidth = 0.007; x.beginPath(); x.moveTo(lx + 0.002, ly + 0.012); x.lineTo(lx + 0.004, ly + 0.048 * l); x.stroke(); x.restore();
  }
  if (cara.chicle && cara.chicle.r > 0.004) {   // («boletos») globo de chicle delante de la boca, con brillo
    const r = cara.chicle.r; x.save(); x.fillStyle = cara.chicle.color ?? "#F48FB1"; x.strokeStyle = TINTA_CARA; x.lineWidth = 0.014;
    x.beginPath(); x.arc(0, 0.01 + r * 0.55, r, 0, Math.PI * 2); x.fill(); x.stroke();
    x.fillStyle = "rgba(255,255,255,0.75)"; x.beginPath(); x.ellipse(-r * 0.38, 0.01 + r * 0.2, r * 0.2, r * 0.12, -0.6, 0, Math.PI * 2); x.fill(); x.restore();
  }
  x.restore();
  x.restore();   // fuera del recorte de la cabeza: el puro puede asomar del contorno
  if (cara.puro) {   // (7-dic) puro grueso o pitillo MORDIDO en la comisura: cilindro sombreado, hoja/papel con detalle, brasa y ceniza, y los labios por encima
    const pu = cara.puro, pit = pu.tipo === "pitillo", q = geoPuro(cara, dx, dy, comp), L = q.L, l2 = pu.lado ?? 1;
    const G = pit ? 0.034 : 0.07, br = pu.apagado ? 0 : Math.min(1, Math.max(0, pu.brasa ?? 0)), luce = !pu.apagado;
    if (!pit) { x.strokeStyle = TINTA_CARA; x.lineWidth = 0.02; x.lineCap = "round"; x.beginPath(); x.moveTo(q.bx - l2 * 0.21 * comp, q.by - 0.002); x.quadraticCurveTo(q.bx - l2 * 0.1 * comp, q.by + 0.014, q.bx + l2 * 0.012, q.by - 0.004); x.stroke(); }   // la boca aburrida llega hasta el puro
    x.save(); x.translate(q.bx, q.by); x.rotate(q.ang); x.lineCap = "butt"; x.lineJoin = "round";
    const cil = (c0: string, c1: string, c2: string, h: number) => { const gr = x.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, c0); gr.addColorStop(0.3, c1); gr.addColorStop(1, c2); return gr; };
    const tramo = (a0: number, a1: number, h0: number, h1: number) => { x.beginPath(); x.moveTo(a0, -h0 / 2); x.lineTo(a1, -h1 / 2); x.lineTo(a1, h1 / 2); x.lineTo(a0, h0 / 2); x.closePath(); };
    const h0 = G * (pit ? 1 : 0.86), fc = pit ? (luce ? L * 0.9 : L) : (luce ? L * 0.8 : L), hAt = (u: number) => h0 + (G - h0) * (u / L);
    // sombra suave del puro en la piel, solo junto a la boca (dentro de la cabeza)
    { const sg = x.createLinearGradient(0, G * 0.35, 0, G * 0.35 + 0.045); sg.addColorStop(0, "rgba(70,32,22,0.30)"); sg.addColorStop(1, "rgba(70,32,22,0)"); x.fillStyle = sg; x.beginPath(); x.moveTo(-0.01, G * 0.3); x.lineTo(0.1, G * 0.3); x.lineTo(0.08, G * 0.35 + 0.045); x.lineTo(0, G * 0.35 + 0.045); x.closePath(); x.fill(); }
    // contorno de tinta de todo el cuerpo
    x.fillStyle = TINTA_CARA; tramo(0, L + 0.012, h0 + 0.024, G + 0.024); x.fill();
    if (pit) {   // papel blanco con boquilla crema y su raya, como el de Sanji
      x.fillStyle = cil("#FFFFFF", "#F4F1EC", "#BDB7B0", G); tramo(0.004, fc, h0, G); x.fill();
      x.fillStyle = cil("#F6E7C4", "#E6CF9A", "#B79A62", G); tramo(0.004, L * 0.3, h0, hAt(L * 0.3)); x.fill();
      x.fillStyle = "rgba(150,110,60,0.55)"; for (const [px, py] of [[0.02, -0.006], [0.035, 0.007], [0.05, -0.002], [0.012, 0.009]]) { x.beginPath(); x.arc(px * L / 0.2, py, 0.0025, 0, 7); x.fill(); }
      x.strokeStyle = "rgba(120,90,50,0.8)"; x.lineWidth = 0.004; x.beginPath(); x.moveTo(L * 0.3, -G / 2); x.lineTo(L * 0.3, G / 2); x.stroke();
    } else {   // hoja de tabaco: marrón con brillo arriba, vueltas de la capa en espiral y una vena clara
      x.fillStyle = cil("#B27A4E", "#7E4A2A", "#3E2213", G); tramo(0.004, fc, h0, hAt(fc)); x.fill();
      x.save(); tramo(0.004, fc, h0, hAt(fc)); x.clip();
      x.strokeStyle = "rgba(48,24,12,0.5)"; x.lineWidth = 0.005; for (let u = 0.1; u < fc; u += 0.042) { x.beginPath(); x.moveTo(u, -G / 2); x.quadraticCurveTo(u + 0.012, 0, u + 0.03, G / 2); x.stroke(); }
      x.strokeStyle = "rgba(255,214,170,0.35)"; x.lineWidth = 0.006; x.beginPath(); x.moveTo(0.1, -G * 0.24); x.quadraticCurveTo(fc * 0.55, -G * 0.3, fc, -G * 0.2); x.stroke();
      x.fillStyle = "rgba(40,20,10,0.25)"; for (const [px, py, pr] of [[0.15, 0.012, 0.006], [0.2, -0.004, 0.004], [0.13, -0.014, 0.004]]) { x.beginPath(); x.arc(px, py, pr, 0, 7); x.fill(); }
      x.restore();
      // vitola: anillo rojo con filos de oro junto a la boca
      const v0 = 0.045, v1 = 0.085; x.fillStyle = cil("#E0484A", "#A3262A", "#5E1014", G); tramo(v0, v1, hAt(v0) + 0.004, hAt(v1) + 0.004); x.fill();
      x.fillStyle = cil("#FFE9A0", "#E2B23A", "#8A6414", G); tramo(v0, v0 + 0.008, hAt(v0) + 0.006, hAt(v0) + 0.006); x.fill(); tramo(v1 - 0.008, v1, hAt(v1) + 0.006, hAt(v1) + 0.006); x.fill();
      x.fillStyle = "#F1C94E"; x.beginPath(); x.arc((v0 + v1) / 2, -G * 0.05, 0.007, 0, 7); x.fill();
    }
    if (luce) {   // brasa (anillo que se aviva con la calada) y ceniza gris con vetas y punta mellada
      const e0 = fc - 0.012, glo = br > 0.02 ? `rgb(255,${Math.round(110 + 100 * br)},${Math.round(40 + 70 * br)})` : "#C9481F";
      x.fillStyle = cil("#FF9B4A", glo, "#7A1E0C", G); tramo(e0, fc + 0.004, hAt(e0), hAt(fc)); x.fill();
      x.fillStyle = cil("#E6E2DD", "#BDB8B2", "#77726E", G); tramo(fc + 0.004, L, hAt(fc) * 0.97, G * 0.95); x.fill();
      x.strokeStyle = "rgba(90,86,84,0.7)"; x.lineWidth = 0.004; for (let k = 0; k < 3; k++) { const u = fc + 0.01 + k * (L - fc) / 3.2; x.beginPath(); x.moveTo(u, -G / 2); x.quadraticCurveTo(u + 0.008, 0, u - 0.004, G / 2); x.stroke(); }
      x.fillStyle = TINTA_CARA; x.beginPath(); x.ellipse(L + 0.003, 0, G * 0.2 + 0.01, G * 0.5 + 0.01, 0, 0, 7); x.fill();
      x.fillStyle = "#CFCAC4"; x.beginPath(); x.ellipse(L + 0.003, 0, G * 0.2, G * 0.48, 0, 0, 7); x.fill();
      x.fillStyle = "#8F8A86"; for (const [ay, ar] of [[-G * 0.25, G * 0.13], [G * 0.18, G * 0.15], [0, G * 0.09]]) { x.beginPath(); x.arc(L + 0.005, ay, ar, 0, 7); x.fill(); }
      if (br > 0.02) { const gl = x.createRadialGradient(fc, 0, 0.004, fc, 0, 0.14); gl.addColorStop(0, `rgba(255,150,40,${0.75 * br})`); gl.addColorStop(1, "rgba(255,90,20,0)"); x.fillStyle = gl; x.beginPath(); x.arc(fc, 0, 0.14, 0, Math.PI * 2); x.fill(); }
    } else {   // apagado: corte del tabaco a la vista
      x.fillStyle = TINTA_CARA; x.beginPath(); x.ellipse(L + 0.002, 0, G * 0.2 + 0.008, G * 0.5 + 0.008, 0, 0, 7); x.fill();
      x.fillStyle = pit ? "#A0703F" : "#5A3219"; x.beginPath(); x.ellipse(L + 0.002, 0, G * 0.2, G * 0.48, 0, 0, 7); x.fill();
    }
    // labios que MUERDEN: carne de la comisura por encima del extremo, tinta arriba y abajo, y su sombra sobre el puro
    const lw = pit ? 0.016 : 0.022, hb = h0 / 2;
    x.fillStyle = "rgba(40,18,10,0.35)"; tramo(0.012, 0.034, h0, h0); x.fill();   // sombra del labio sobre el puro
    x.fillStyle = TINTA_CARA; x.beginPath(); x.ellipse(0.004, 0, pit ? 0.011 : 0.014, hb + (pit ? 0.008 : 0.01), 0, 0, Math.PI * 2); x.fill();   // boca entreabierta: el extremo se mete dentro
    x.strokeStyle = TINTA_CARA; x.lineCap = "round";
    x.lineWidth = pit ? 0.011 : 0.014; x.beginPath(); x.moveTo(-lw, -hb * 0.35); x.quadraticCurveTo(0.002, -hb - (pit ? 0.014 : 0.019), lw, -hb - 0.002); x.stroke();   // labio de arriba que aprieta
    x.lineWidth = pit ? 0.009 : 0.012; x.beginPath(); x.moveTo(-lw, hb * 0.35); x.quadraticCurveTo(0.002, hb + (pit ? 0.012 : 0.016), lw, hb + 0.002); x.stroke();     // labio de abajo, más fino
    x.lineWidth = pit ? 0.011 : 0.014; x.beginPath(); x.moveTo(-lw - 0.016, 0); x.lineTo(-0.006, 0); x.stroke();   // la raya de la boca llega hasta el puro
    x.restore();
  }
  return c;
}
export function texCara(cara: Cara, dx: number, dy: number, comp: number, piel: string, marca?: Marca): THREE.Texture {
  const t = new THREE.CanvasTexture(dibujaCara(cara, dx, dy, comp, piel, marca));
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** Luz del sitio para el muñeco y su atrezo (el decorado la expone en src/videos/piratas/luces.ts / ambiente.ts). Sin campos = neutra (el aspecto aprobado).
 *  color: color de la luz principal (tiñe el lado iluminado; p. ej. sol naranja de tarde o luna azul); ambiente: multiplicador del lado en sombra;
 *  puntuales: hasta 2 luces {pos, color, fuerza (0-1,5), alcance (D)} que calientan el lado que las mira (farol ámbar, cerilla). Valores por fotograma. */
export interface Puntual { pos: [number, number, number]; color: string; fuerza: number; alcance: number }
/** (8-dic) sol por una escotilla enrejada, en METROS del mundo: hueco de x0 a x1 y de −z a z a la altura y, n barrotes de ancho `barra` (m) a lo largo de x, listones en z = −0,3/0/0,3 si `listones`; dir = hacia dónde va la luz (normalizado) */
export interface Rejilla { x0: number; x1: number; z: number; y: number; n: number; barra: number; listones?: boolean; dir: [number, number, number]; color: string; fuerza: number }
/** (8-dic) luz de punto en METROS del mundo con caída fuerte 1/(1+(r/r0)²): cerilla, vela */
export interface Foco { pos: [number, number, number]; color: string; fuerza: number; r0: number }
export interface LuzSitio { color?: string; ambiente?: string; puntuales?: Puntual[]; rejilla?: Rejilla; foco?: Foco }
const lineal = (h: string) => rgb(h);
/** Pone la luz del sitio en todos los materiales pintados de un objeto (muñeco, gorro, atrezo). Función pura del valor: llamar en cada fotograma. */
export function aplicarLuzSitio(obj: THREE.Object3D, l?: LuzSitio) {
  const col = l?.color ? lineal(l.color) : new THREE.Vector3(1, 1, 1), amb = l?.ambiente ? lineal(l.ambiente) : new THREE.Vector3(1, 1, 1), pl = (l?.puntuales ?? []).slice(0, 2);
  obj.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; const u = m?.uniforms; if (!u?.uLuzColor) return;
    u.uLuzColor.value.copy(col); u.uAmbiente.value.copy(amb);
    for (let i = 0; i < 2; i++) { const p = pl[i]; u.uPLF.value[i] = p ? p.fuerza : 0; if (p) { u.uPLP.value[i].set(...p.pos); u.uPLC.value[i].copy(lineal(p.color)); u.uPLR.value[i] = p.alcance; } }
    if (!u.uRejB) return; const rj = l?.rejilla, fo = l?.foco;
    u.uRejB.value.set(rj?.n ?? 0, rj?.barra ?? 0, rj ? rj.fuerza : 0, rj?.listones ? 1 : 0); if (rj) { u.uRejA.value.set(rj.x0, rj.x1, rj.z, rj.y); u.uRejDir.value.set(...rj.dir).normalize(); u.uRejC.value.copy(lineal(rj.color)); }
    u.uFocoF.value = fo ? fo.fuerza : 0; if (fo) { u.uFocoP.value.set(...fo.pos); u.uFocoC.value.copy(lineal(fo.color)); u.uFocoR.value = fo.r0; }
  });
}
