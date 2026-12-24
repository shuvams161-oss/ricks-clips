// KIT (f) CÁMARA LISTA (ESPEC_KIT §5): movimientos con dos o tres parámetros que se encadenan por fotogramas.
// Siempre en movimiento; el plano empieza moviéndose. Cada movimiento es una función u (0..1) -> Toma.
//   const plan = new PlanCamara([
//     { f0: 0, f1: 45, m: empuje([0,1.3,0.5], [0,1.2,-0.5], 0.4, { fov: 100, giro: 10 }) },   // ojo de pez pegado
//     { f0: 45, f1: 51, m: barrido(...) },                                                       // unión rápida
//     { f0: 51, f1: 140, m: orbita([0,1.2,0], 4.5, 1.6, -30, 10, { fov: 50 }) },
//   ]);
//   const t = plan.en(f) -> { pos, mira, fov, giro, barrido }  ·  plan.poner(cam, f)
import * as THREE from "three";

export type V3 = [number, number, number];
export type Toma = { pos: V3; mira: V3; fov: number; giro: number; barrido?: number; ojo?: number };
type Mov = (u: number) => Toma;
type Opc = { fov?: number; fov1?: number; giro?: number; giro1?: number; ojo?: number; ojo1?: number; suave?: "ambos" | "entra" | "sale" | "nada" };

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const l3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const ease = (u: number, s: Opc["suave"] = "ambos") => { const x = clamp(u, 0, 1);
  return s === "nada" ? x : s === "entra" ? x * x : s === "sale" ? 1 - (1 - x) * (1 - x) : x * x * (3 - 2 * x); };
const base = (o: Opc, u: number) => ({ fov: lerp(o.fov ?? 50, o.fov1 ?? o.fov ?? 50, u), giro: lerp(o.giro ?? 0, o.giro1 ?? o.giro ?? 0, u), ojo: lerp(o.ojo ?? 0, o.ojo1 ?? o.ojo ?? 0, u) });

/** ÓRBITA alrededor de `centro`: radio r, altura h sobre el centro, de a0 a a1 grados (0 = mirando hacia -z) */
export const orbita = (centro: V3, r: number, h: number, a0: number, a1: number, o: Opc & { r1?: number; h1?: number } = {}): Mov => (u) => {
  const k = ease(u, o.suave), a = THREE.MathUtils.degToRad(lerp(a0, a1, k)), rr = lerp(r, o.r1 ?? r, k), hh = lerp(h, o.h1 ?? h, k);
  return { pos: [centro[0] + Math.sin(a) * rr, centro[1] + hh, centro[2] + Math.cos(a) * rr], mira: centro, ...base(o, k) };
};
/** TRAVELLING: la cámara va de a a b mirando a un punto que se desplaza de m0 a m1 (lateral o de acompañamiento) */
export const travelling = (a: V3, b: V3, m0: V3, m1: V3, o: Opc = {}): Mov => (u) => { const k = ease(u, o.suave); return { pos: l3(a, b, k), mira: l3(m0, m1, k), ...base(o, k) }; };
/** EMPUJE: de `desde` hacia `mira`, acercándose una fracción `cuanto` de la distancia (negativo = se aleja) */
export const empuje = (desde: V3, mira: V3, cuanto: number, o: Opc = {}): Mov => (u) => { const k = ease(u, o.suave); return { pos: l3(desde, mira, cuanto * k), mira, ...base(o, k) }; };
/** CAÍDA o SUBIDA: baja (dy < 0) o sube en vertical mirando a un punto fijo */
export const caida = (desde: V3, dy: number, mira: V3, o: Opc = {}): Mov => (u) => { const k = ease(u, o.suave); return { pos: [desde[0], desde[1] + dy * k, desde[2]], mira, ...base(o, k) }; };
/** QUIETA con respiración de cámara en mano (nunca del todo parada) */
export const quieta = (pos: V3, mira: V3, o: Opc & { pulso?: number } = {}): Mov => (u) => { const p = o.pulso ?? 0.012;
  return { pos: [pos[0] + p * Math.sin(u * 5.1), pos[1] + p * 0.6 * Math.sin(u * 3.7 + 1), pos[2]], mira, ...base(o, u) }; };
/** BARRIDO: unión rápida (4-8 f) entre dos tomas; gira la mirada a toda velocidad y enciende el desenfoque de movimiento */
export const barrido = (a: Toma, b: Toma): Mov => (u) => {
  const k = ease(u, "ambos");
  // la mirada gira por el ángulo (no en línea recta) para que el barrido se lea como un giro de cámara
  const da = new THREE.Vector3(...a.mira).sub(new THREE.Vector3(...a.pos)).normalize(), db = new THREE.Vector3(...b.mira).sub(new THREE.Vector3(...b.pos)).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(da, db), qk = new THREE.Quaternion().slerp(q, k);
  const p = l3(a.pos, b.pos, k), dist = lerp(new THREE.Vector3(...a.mira).distanceTo(new THREE.Vector3(...a.pos)), new THREE.Vector3(...b.mira).distanceTo(new THREE.Vector3(...b.pos)), k);
  const d = da.clone().applyQuaternion(qk).multiplyScalar(dist);
  return { pos: p, mira: [p[0] + d.x, p[1] + d.y, p[2] + d.z], fov: lerp(a.fov, b.fov, k), giro: lerp(a.giro, b.giro, k), barrido: Math.sin(Math.PI * clamp(u, 0, 1)), ojo: lerp(a.ojo ?? 0, b.ojo ?? 0, k) };
};

/** une: fotogramas antes de f0 en los que la cámara del tramo anterior se funde con este (sin corte); 0 = corte seco */
export type Tramo = { f0: number; f1: number; m: Mov; une?: number };
export class PlanCamara {
  constructor(public tramos: Tramo[]) {}
  private crudo(i: number, f: number) { const t = this.tramos[i]; return t.m(clamp((f - t.f0) / Math.max(1, t.f1 - t.f0), 0, 1)); }
  en(f: number): Toma {
    let i = 0;
    this.tramos.forEach((x, j) => { if (f >= x.f0) i = j; });
    const a = this.crudo(i, f), sig = this.tramos[i + 1];
    if (!sig?.une || f < sig.f0 - sig.une) return a;
    const k = ease((f - (sig.f0 - sig.une)) / sig.une), b = this.crudo(i + 1, f);
    return { pos: l3(a.pos, b.pos, k), mira: l3(a.mira, b.mira, k), fov: lerp(a.fov, b.fov, k), giro: lerp(a.giro, b.giro, k), barrido: a.barrido, ojo: lerp(a.ojo ?? 0, b.ojo ?? 0, k) };
  }
  /** toma final / inicial de un tramo (para encadenar un barrido entre dos) */
  fin(i: number) { return this.tramos[i].m(1); }
  poner(cam: THREE.PerspectiveCamera, f: number) {
    const t = this.en(f);
    cam.position.set(...t.pos); cam.up.set(0, 1, 0); cam.lookAt(...t.mira); cam.rotateZ(THREE.MathUtils.degToRad(t.giro));
    cam.fov = t.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    return t;
  }
}

/** VIAJE CONTINUO por claves (4-dic): la cámara pasa por todas las claves (fotograma absoluto `f`) con una curva suave
 *  (Hermite con tangentes de Catmull-Rom no uniforme): un solo plano que viaja, sin cortes ni paradas. `para: true` en una
 *  clave anula su tangente (llega y sale frenando: úsalo donde la curva se pasaría de largo, p. ej. junto a una mesa).
 *  fov, giro y ojo van de clave a clave con arranque y frenada suaves. Si la mirada gira más de `umbral` grados por
 *  fotograma, sale `barrido` > 0 (desenfoque de movimiento de la lente solo en los giros rápidos).
 *    const cam = viaje([{ f: 0, pos, mira, fov: 95, giro: 8, ojo: 0.3 }, { f: 45, ... }, ...]);  cam(f) -> Toma */
export type Clave = { f: number; pos: V3; mira: V3; fov?: number; giro?: number; ojo?: number; para?: boolean };
export const viaje = (claves: Clave[], o: { umbral?: number } = {}) => {
  const K = [...claves].sort((a, b) => a.f - b.f), n = K.length;
  const tan = (get: (k: Clave) => V3, i: number): V3 => {
    if (K[i].para) return [0, 0, 0];
    const p = get(K[i]), a = i > 0 ? get(K[i - 1]) : null, b = i < n - 1 ? get(K[i + 1]) : null;
    if (a && b) { const d0 = K[i].f - K[i - 1].f, d1 = K[i + 1].f - K[i].f;
      return [0, 1, 2].map((j) => (((p[j] - a[j]) / d0) * d1 + ((b[j] - p[j]) / d1) * d0) / (d0 + d1)) as V3; }
    if (b) return [0, 1, 2].map((j) => (b[j] - p[j]) / (K[i + 1].f - K[i].f)) as V3;
    if (a) return [0, 1, 2].map((j) => (p[j] - a[j]) / (K[i].f - K[i - 1].f)) as V3;
    return [0, 0, 0];
  };
  const tp = K.map((_k, i) => tan((k) => k.pos, i)), tm = K.map((_k, i) => tan((k) => k.mira, i));
  const herm = (a: V3, b: V3, ta: V3, tb: V3, u: number, d: number): V3 => { const u2 = u * u, u3 = u2 * u;
    return [0, 1, 2].map((j) => (2 * u3 - 3 * u2 + 1) * a[j] + (u3 - 2 * u2 + u) * d * ta[j] + (-2 * u3 + 3 * u2) * b[j] + (u3 - u2) * d * tb[j]) as V3; };
  const cruda = (f: number): Toma => {
    const x = clamp(f, K[0].f, K[n - 1].f); let i = 0; while (i < n - 2 && x >= K[i + 1].f) i++;
    const A = K[i], B = K[Math.min(i + 1, n - 1)], d = Math.max(1e-6, B.f - A.f), u = clamp((x - A.f) / d, 0, 1), s = u * u * (3 - 2 * u);
    const esc = (g: (k: Clave) => number | undefined, def: number) => lerp(g(A) ?? def, g(B) ?? g(A) ?? def, s);
    return { pos: herm(A.pos, B.pos, tp[i], tp[Math.min(i + 1, n - 1)], u, d), mira: herm(A.mira, B.mira, tm[i], tm[Math.min(i + 1, n - 1)], u, d),
      fov: esc((k) => k.fov, 55), giro: esc((k) => k.giro, 0), ojo: esc((k) => k.ojo, 0) };
  };
  const dir = (t: Toma) => new THREE.Vector3(...t.mira).sub(new THREE.Vector3(...t.pos)).normalize();
  return (f: number): Toma => {
    const t = cruda(f), um = o.umbral ?? 5;
    const g = THREE.MathUtils.radToDeg(dir(t).angleTo(dir(cruda(f - 1))));
    return { ...t, barrido: clamp((g - um) / (um * 1.5), 0, 1) };
  };
};
/** un `viaje` como tramo de PlanCamara (de su primera a su última clave): para unir viajes de sitios distintos con `barrido` */
export const tramoDe = (claves: Clave[], o: { umbral?: number; une?: number } = {}): Tramo => {
  const v = viaje(claves, o), fs = claves.map((k) => k.f), f0 = Math.min(...fs), f1 = Math.max(...fs);
  return { f0, f1, m: (u) => v(f0 + u * (f1 - f0)), une: o.une };
};
