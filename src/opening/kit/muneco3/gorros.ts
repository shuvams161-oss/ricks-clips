// muneco3 · gorros y pelo: volúmenes PINTADOS (2-3 tonos con borde de pincel y una veta de tono claro) con casco de tinta gruesa (ficha §7).
// Coordenadas de la cabeza: origen en su centro, +y arriba, +z la cara, unidad D. Se construyen una vez y se clonan.
import * as THREE from "three";
import { matPintura, matTinta, TINTA } from "./pintura";
import type { V3 } from "./esqueleto";

export type Gorro =
  | { t: "paja"; color: string; cinta: string }
  | { t: "tricornio"; color: string; ribete: string }
  // («boletos», 8-dic) gorros nuevos; los de arriba no cambian
  | { t: "plana"; color: string; tono?: string }                   // gorra plana de paño: copa blanda caída hacia delante y pico corto; tono = botón y costura
  | { t: "visera"; color: string; ribete?: string; boleto?: boolean } // visera de tienda sin copa (el pelo asoma por arriba); boleto = tarjeta metida en la cinta
  | { t: "rulos"; colores: string[] };                               // 7 rulos sobre el pelo, en dos filas
/** Pelo: casquete que delante llega hasta `teta` (rad desde la coronilla) con flequillo en picos y detrás cubre hasta la nuca; `mechones` = puntas con volumen; `cae` = mechón largo que baja sobre un ojo. */
export interface Pelo { color: string; teta: number; amp?: number; picos?: number; mechones?: number; vol?: number; cae?: { fi: number; ancho: number; largo: number } }

const hechos = new Map<string, THREE.Object3D>();
type P2 = [number, number];
type Mod = (r: number, y: number, fi: number) => P2;

/** Pieza de revolución por un perfil (r, y) de arriba afuera; la costura queda detrás (u = 0,5 delante). `mod` deforma por ángulo. */
function torno(perfil: P2[], seg: number, mod?: Mod): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], n = perfil.length, W = seg + 1;
  for (let i = 0; i < n; i++) for (let j = 0; j <= seg; j++) {
    const fi = (j / seg) * Math.PI * 2 - Math.PI; let [r, y] = perfil[i]; if (mod) [r, y] = mod(r, y, fi);
    pos.push(r * Math.sin(fi), y, r * Math.cos(fi)); uv.push(j / seg, 1 - i / (n - 1));
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * W + j, b = a + W, c = a + 1, d = b + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** Perfil hinchado T hacia fuera: el casco de tinta. */
const hinchar = (p: P2[], T: number): P2[] => p.map((q, i) => {
  const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
  return [Math.max(0, q[0] - ty * T), q[1] + tx * T] as P2;
});
const pintado = (color: string, luz: V3, sombra: [number, number, number] = [0.74, 0.6, 0.62]) => matPintura({ color, sombra, brillo: 0.04, filo: 0.1, veta: 0.5, pint: 1, luz, lado: THREE.DoubleSide });

const PAJA: P2[] = [[0, 0.4], [0.14, 0.395], [0.27, 0.365], [0.36, 0.3], [0.415, 0.2], [0.43, 0.08], [0.44, 0.045], [0.52, 0.03], [0.66, 0.022], [0.78, 0.034], [0.83, 0.03], [0.8, 0.005], [0.66, -0.008], [0.44, 0.0], [0, 0.0]];
const TRI: P2[] = [[0, 0.25], [0.2, 0.24], [0.33, 0.19], [0.4, 0.08], [0.42, 0.01], [0.5, 0.0], [0.65, 0.0], [0.8, 0.0], [0.85, -0.012], [0.8, -0.028], [0.6, -0.03], [0.42, -0.03], [0, -0.03]];
/** («boletos») gorra plana: copa baja de paño (la base abraza la cabeza a 0,215 D sobre el centro; arriba pasa la coronilla) */
const PLANA: P2[] = [[0, 0.33], [0.2, 0.328], [0.35, 0.3], [0.45, 0.22], [0.49, 0.12], [0.485, 0.03], [0.47, 0.0], [0, 0.0]];
/** Tricornio: el ala sube en tres lados (delante y a ±120°) y deja tres picos. */
const modTri: Mod = (r, y, fi) => { const b = Math.min(1, Math.max(0, (r - 0.42) / 0.43)), l = 0.5 + 0.5 * Math.cos(3 * fi); return [r <= 0.42 ? r : 0.42 + (r - 0.42) * (1 - 0.42 * l), y + 0.34 * Math.pow(b, 1.3) * l]; };

export function hacerGorro(o: Gorro, luz: V3): THREE.Object3D {
  const k = JSON.stringify([o, luz]); const y = hechos.get(k); if (y) return y.clone();
  const g = new THREE.Group(), dentro = matTinta(TINTA, THREE.BackSide), tinta = matTinta(TINTA);
  if (o.t === "paja") {
    g.add(new THREE.Mesh(torno(PAJA, 56), pintado(o.color, luz, [0.8, 0.62, 0.5])), new THREE.Mesh(torno(hinchar(PAJA, 0.04), 56), dentro));
    const cinta = new THREE.Mesh(new THREE.CylinderGeometry(0.428, 0.445, 0.11, 48, 1, true), pintado(o.cinta, luz)); cinta.position.y = 0.13; g.add(cinta);
    for (const [yy, rr] of [[0.185, 0.426], [0.075, 0.448]]) { const a = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.012, 6, 56).rotateX(Math.PI / 2), tinta); a.position.y = yy; g.add(a); }
    g.position.y = 0.235; g.rotation.x = -0.13;
  } else if (o.t === "plana") {
    // copa: perfil bajo que se abomba hacia delante y arriba (mod por ángulo); pico corto que cae; botón y costura del color `tono`
    const modP: Mod = (r, y, fi) => [r * (1 + 0.16 * Math.max(0, Math.cos(fi)) * Math.min(1, y / 0.3)), y - 0.035 * Math.max(0, Math.cos(fi)) * Math.min(1, y / 0.3)];
    g.add(new THREE.Mesh(torno(PLANA, 64, modP), pintado(o.color, luz, [0.7, 0.64, 0.74])), new THREE.Mesh(torno(hinchar(PLANA, 0.04), 64, modP), dentro));
    const pico = new THREE.Group(); pico.position.set(0, 0.035, 0.44); pico.rotation.x = 0.2; g.add(pico);   // (9-dic) pico casi plano: no tapa los ojos
    const sp = new THREE.Shape(); sp.moveTo(-0.36, 0); sp.quadraticCurveTo(0, -0.05, 0.36, 0); sp.quadraticCurveTo(0.3, 0.24, 0, 0.27); sp.quadraticCurveTo(-0.3, 0.24, -0.36, 0); sp.closePath();
    const gp = new THREE.ExtrudeGeometry(sp, { depth: 0.022, bevelEnabled: false, curveSegments: 16 }).rotateX(Math.PI / 2).translate(0, 0.011, 0);
    pico.add(new THREE.Mesh(gp, pintado(o.color, luz, [0.6, 0.56, 0.68])));
    const bordeP = new THREE.EllipseCurve(0, 0.12, 0.36, 0.15, Math.PI, 0, true).getPoints(40).map((q) => new THREE.Vector3(q.x, 0, q.y));
    pico.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bordeP), 60, 0.017, 6, false), tinta));
    const bt = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), pintado(o.tono ?? o.color, luz)); bt.position.set(0, 0.34, 0.03); bt.scale.y = 0.5; g.add(bt);
    const cos = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.008, 5, 56).rotateX(Math.PI / 2), tinta); cos.position.y = 0.05; g.add(cos);
    g.position.y = 0.22; g.rotation.x = -0.12; g.scale.setScalar(1.04);   // (reparto r1) calada sobre la frente con el borde por ENCIMA de las cejas (antes iba posada en la coronilla y dejaba una franja de pelo como una venda)
  } else if (o.t === "visera") {
    // (reparto r1) visera de tienda ALTA y pequeña: cinta pegada a la cabeza por encima de las cejas (teta 0,86-1,08, la frente se ve) y ala corta
    // en media luna que sale hacia delante y algo arriba; el pelo asoma por encima. Se construye en coordenadas de la cabeza (sin mover el grupo).
    const R = 0.528, RY = 0.492, T0 = 0.86, T1 = 1.08, SEG = 72, FIL = 4;
    const pc = (te: number, fi: number, ex = 0): THREE.Vector3 => new THREE.Vector3((R + ex) * Math.sin(te) * Math.sin(fi), (RY + ex) * Math.cos(te), (R + ex) * Math.sin(te) * Math.cos(fi));
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= FIL; i++) for (let j = 0; j <= SEG; j++) { const fi = (j / SEG) * Math.PI * 2 - Math.PI, q = pc(T0 + ((T1 - T0) * i) / FIL, fi); pos.push(q.x, q.y, q.z); uv.push(j / SEG, 1 - i / FIL); }
    for (let i = 0; i < FIL; i++) for (let j = 0; j < SEG; j++) { const a = i * (SEG + 1) + j, b = a + SEG + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const gc = new THREE.BufferGeometry(); gc.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); gc.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); gc.setIndex(idx); gc.computeVertexNormals();
    g.add(new THREE.Mesh(gc, pintado(o.color, luz)));
    for (const te of [T0, T1]) { const pts: THREE.Vector3[] = []; for (let j = 0; j < SEG; j++) pts.push(pc(te, (j / SEG) * Math.PI * 2, 0.004)); g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 144, 0.013, 6, true), tinta)); }
    // ala: media luna de ±0,8 rad que nace del borde de abajo de la cinta, sale 0,27 D en el centro y sube 0,38 rad (desde la cámara se ve su cara de abajo, más oscura)
    const A0 = 0.8, SA = 28, base = (fi: number) => pc(T1, fi), sale = (fi: number) => 0.27 * Math.pow(Math.cos(((fi / A0) * Math.PI) / 2), 0.7), SUBE = 0.38;   // (r2) ala más larga y levantada: de frente se ve su cara de abajo, verde, en media luna
    const pa: number[] = [], ia: number[] = [], ua: number[] = [], borde: THREE.Vector3[] = [];
    for (let j = 0; j <= SA; j++) { const fi = -A0 + (2 * A0 * j) / SA, b = base(fi), d = new THREE.Vector3(Math.sin(fi), 0, Math.cos(fi)), s = sale(fi);
      const e = b.clone().addScaledVector(d, s * Math.cos(SUBE)).add(new THREE.Vector3(0, s * Math.sin(SUBE), 0)); pa.push(b.x, b.y, b.z, e.x, e.y, e.z); ua.push(j / SA, 0, j / SA, 1); borde.push(e); }
    for (let j = 0; j < SA; j++) { const a = 2 * j; ia.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const ga = new THREE.BufferGeometry(); ga.setAttribute("position", new THREE.Float32BufferAttribute(pa, 3)); ga.setAttribute("uv", new THREE.Float32BufferAttribute(ua, 2)); ga.setIndex(ia); ga.computeVertexNormals();
    g.add(new THREE.Mesh(ga, pintado(o.color, luz, [0.5, 0.58, 0.56])));
    const bordeC = [base(-A0), ...borde, base(A0)];
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bordeC), 80, 0.018, 6, false), o.ribete ? pintado(o.ribete, luz) : tinta));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bordeC.map((q) => q.clone().multiplyScalar(1.0))), 80, 0.027, 6, false), matTinta(TINTA, THREE.BackSide)));
    if (o.boleto) {   // tarjeta crema con números rojos metida en la cinta, a la derecha de la imagen (lado +1 del muñeco), de pie y asomando por arriba
      const tc = document.createElement("canvas"); tc.width = 64; tc.height = 112; const x = tc.getContext("2d")!; x.fillStyle = "#FBF3DE"; x.fillRect(0, 0, 64, 112);
      x.fillStyle = "#D9342B"; x.fillRect(0, 0, 64, 18); x.strokeStyle = "#D9342B"; x.lineWidth = 3; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(16 + (i % 2) * 30, 34 + i * 15, 6, 0, 7); x.stroke(); }
      x.strokeStyle = "#321D26"; x.lineWidth = 4; x.strokeRect(2, 2, 60, 108); const tt = new THREE.CanvasTexture(tc); tt.colorSpace = THREE.SRGBColorSpace;
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.22, 0.012), new THREE.MeshBasicMaterial({ map: tt, toneMapped: false }));
      const fi = 0.7, q = pc((T0 + T1) / 2, fi, 0.012); b.position.set(q.x, q.y + 0.08, q.z); b.rotation.set(-0.25, fi, -0.2); g.add(b);
    }
  } else if (o.t === "rulos") {
    // rulos cilíndricos tumbados, tangentes a la cabeza, en dos filas sobre el pelo (radio del pelo con volumen ~0,56)
    const geo = new THREE.CylinderGeometry(0.06, 0.06, 0.2, 14).rotateZ(Math.PI / 2), geoH = new THREE.CylinderGeometry(0.083, 0.083, 0.23, 14).rotateZ(Math.PI / 2);
    const sitios: [number, number][] = [[0.25, 0], [0.6, -0.75], [0.6, 0], [0.6, 0.75], [0.95, -1.15], [0.95, 1.15], [0.85, Math.PI]];
    sitios.forEach(([te, fi], i) => { const R = 0.56, q = new THREE.Group(); q.position.set(R * Math.sin(te) * Math.sin(fi), 0.53 * Math.cos(te), R * Math.sin(te) * Math.cos(fi)); q.rotation.set(0, fi, 0); q.rotateX(-te * 0.6);
      q.add(new THREE.Mesh(geo, pintado(o.colores[i % o.colores.length], luz, [0.78, 0.66, 0.74])), new THREE.Mesh(geoH, dentro)); g.add(q); });
  } else {
    g.add(new THREE.Mesh(torno(TRI, 72, modTri), pintado(o.color, luz, [0.66, 0.6, 0.78])), new THREE.Mesh(torno(hinchar(TRI, 0.04), 72, modTri), dentro));
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 72; i++) { const fi = (i / 72) * Math.PI * 2, [r, yy] = modTri(0.845, -0.006, fi); pts.push(new THREE.Vector3(r * Math.sin(fi), yy, r * Math.cos(fi))); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 144, 0.026, 6, true), pintado(o.ribete, luz, [0.8, 0.62, 0.45])));
    g.position.y = 0.225; g.rotation.x = -0.1;
  }
  hechos.set(k, g); return g.clone();
}

/** Cuánto «detrás» está un ángulo: 0 delante y a los lados (|fi| ≤ 90°), 1 desde ~115° hasta la nuca. De frente no cambia nada. */
export function atras(fi: number): number {
  const d = Math.abs(Math.atan2(Math.sin(fi), Math.cos(fi))), x = Math.min(1, Math.max(0, (d - 1.51) / 0.45)); // arranca a 86,5°: de espaldas la línea de caída queda al otro lado del contorno
  return 1 - (1 - x) * (1 - x); // arranca de golpe a 90° (de espaldas no queda hilo de piel en el borde) y llega suave a la nuca
}
/** Punto sobre el elipsoide de la cabeza; `vol` solo abulta la coronilla (se apaga hacia el ecuador para no engordar el contorno). */
function puntoCapa(R: number, RY: number, teta: number, fi: number, extra: number, vol: number, bajo?: [number, number, number]): [number, number, number] {
  // bajo = [t0, t1, e]: por debajo de t0-t1 el casco de tinta adelgaza a e, para no engordar el contorno fino de la cabeza
  let ex = extra; if (bajo) { const k = Math.min(1, Math.max(0, (teta - bajo[0]) / (bajo[1] - bajo[0]))); ex = extra + (bajo[2] - extra) * k * k * (3 - 2 * k); }
  const x = Math.min(1, Math.max(0, (teta - 1.1) / 0.4)), v = vol * (1 - x * x * (3 - 2 * x)) + ex;
  return [(R + v) * Math.sin(teta) * Math.sin(fi), (RY + v) * Math.cos(teta), (R + v) * Math.sin(teta) * Math.cos(fi)];
}
export interface OpCapa { extra?: number; mas?: number; seg?: number; filas?: number; fi0?: number; vTot?: number; vol?: number; bajo?: [number, number, number] }
/** Casquete sobre la cabeza desde la coronilla hasta lim(fi) (rad): sirve para el pelo y el pañuelo, que por detrás bajan hasta la nuca.
 *  fi = u·2π + fi0 (0 = la cara); v = 1 arriba y 0 en el borde, o 1 − teta/vTot si se da vTot. */
export function geoCapa(R: number, RY: number, lim: (fi: number) => number, o: OpCapa = {}): THREE.BufferGeometry {
  const SEG = o.seg ?? 96, FIL = o.filas ?? 28, W = SEG + 1, ex = o.extra ?? 0, vol = o.vol ?? 0, fi0 = o.fi0 ?? -Math.PI;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= FIL; i++) for (let j = 0; j <= SEG; j++) {
    const fi = (j / SEG) * Math.PI * 2 + fi0, t = ((lim(fi) + (o.mas ?? 0)) * i) / FIL, q = puntoCapa(R, RY, t, fi, ex, vol, o.bajo);
    const n = new THREE.Vector3(q[0] / (R * R), q[1] / (RY * RY), q[2] / (R * R)).normalize();
    pos.push(q[0], q[1], q[2]); nor.push(n.x, n.y, n.z); uv.push(j / SEG, o.vTot ? 1 - t / o.vTot : 1 - i / FIL);
  }
  for (let i = 0; i < FIL; i++) for (let j = 0; j < SEG; j++) { const a = i * W + j, b = a + W, c = a + 1, d = b + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
/** Línea de tinta de grosor constante a lo largo del borde lim(fi) (también donde el borde baja casi vertical hacia la nuca). */
export function geoBorde(R: number, RY: number, lim: (fi: number) => number, o: { extra?: number; radio: number; vol?: number; n?: number }): THREE.BufferGeometry {
  const n = o.n ?? 240, pts: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) { const fi = (i / n) * Math.PI * 2 - Math.PI; pts.push(new THREE.Vector3(...puntoCapa(R, RY, lim(fi), fi, o.extra ?? 0, o.vol ?? 0))); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), n * 2, o.radio, 6, true);
}

const PELO_R = 0.513, PELO_RY = 0.479, PELO_NUCA = 2.9;
/** Pelo: casquete pintado que por delante deja la cara libre (línea de pelo en `teta`, con picos) y por detrás cubre la cabeza entera hasta la nuca;
 *  a 90° se ve media cabeza de pelo y, con sombrero, asoma por debajo por detrás. */
export function hacerPelo(p: Pelo, luz: V3): THREE.Object3D {
  const k = JSON.stringify([p, luz]); const y = hechos.get(k); if (y) return y.clone();
  const vol = p.vol ?? 0, g = new THREE.Group();
  const lim = (fi: number) => {
    const s = atras(fi), u = ((((fi / (2 * Math.PI)) * (p.picos ?? 0)) % 1) + 1) % 1, zig = Math.abs(u * 2 - 1) * 2 - 1;
    let t = p.teta + (p.amp ?? 0) * zig * (1 - s);
    if (p.cae) { let d = Math.abs(fi - p.cae.fi); if (d > Math.PI) d = 2 * Math.PI - d; if (d < p.cae.ancho) t += p.cae.largo * (0.5 + 0.5 * Math.cos((Math.PI * d) / p.cae.ancho)); }
    return t + (PELO_NUCA - p.teta) * s;
  };
  // vetaAtras: de espaldas la veta del casquete es la misma mancha suave y estrecha que asoma de frente (antes, una mancha clara enorme en la nuca)
  const mat = matPintura({ color: p.color, sombra: [0.62, 0.64, 0.74], brillo: 0.05, filo: 0.1, veta: 0.45, vetaAtras: 1, pint: 1, luz, lado: THREE.DoubleSide }), dentro = matTinta(TINTA, THREE.BackSide);
  const matPico = (fi: number) => matPintura({ color: p.color, sombra: [0.62, 0.64, 0.74], brillo: 0.05, filo: 0.1, veta: 0.45 * (1 - 0.6 * atras(fi)), pint: 1, luz, lado: THREE.DoubleSide }); // los conos no llevan la u del casquete
  g.add(new THREE.Mesh(geoCapa(PELO_R, PELO_RY, lim, { seg: 176, vol }), mat), new THREE.Mesh(geoCapa(PELO_R, PELO_RY, lim, { seg: 176, vol, extra: 0.04, mas: 0.05, bajo: [1.05, 1.4, 0.008] }), dentro));
  g.add(new THREE.Mesh(geoBorde(PELO_R, PELO_RY, (fi) => lim(fi) + 0.023, { extra: 0.004, radio: 0.0145, vol, n: 352 }), matTinta(TINTA))); // línea de tinta del borde del pelo
  // picos cortos solo en la coronilla (silueta de arriba), del mismo material que el casquete
  const n = p.mechones ?? 0, cono = new THREE.ConeGeometry(0.085, 0.17, 20), conoH = new THREE.ConeGeometry(0.12, 0.245, 20), Y = new THREE.Vector3(0, 1, 0), R = PELO_R + vol, RY = PELO_RY + vol;
  for (let i = 0; i < n; i++) {
    const fi = i === 0 ? 0.5 : -Math.PI + ((i - 0.5) * 2 * Math.PI) / (n - 1) + 0.25 * Math.sin(i * 2.1), teta = i === 0 ? 0.04 : 0.34;
    const q = puntoCapa(PELO_R, PELO_RY, teta, fi, 0, vol), nor = new THREE.Vector3(q[0] / R, q[1] / RY, q[2] / R).normalize(), dir = nor.clone().add(new THREE.Vector3(0, 0.4, 0)).normalize();
    const m = new THREE.Group(); m.position.set(q[0], q[1], q[2]).addScaledVector(dir, 0.045); m.quaternion.setFromUnitVectors(Y, dir); m.scale.setScalar(0.85 + (0.3 * ((i * 5) % 4)) / 3);
    const h = new THREE.Mesh(conoH, dentro); h.position.y = 0.012; m.add(new THREE.Mesh(cono, matPico(fi)), h); g.add(m);
  }
  hechos.set(k, g); return g.clone();
}
