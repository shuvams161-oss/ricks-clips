// «Piratas» — AYUDAS DE ANIMACIÓN para los tramos (muneco3). Las mismas reglas que poses3.ts (FICHA §10-§11, VIDA_MICRO), sacadas a un módulo
// para que cada tramo componga acciones propias sin tocar poses3 (aprobado). Todo es función pura del fotograma. Unidad: D (1 D = 0,5 m).
//   · plantar(base, manoD, manoI) → Pose3 con los pies CLAVADOS (no dependen del fotograma)
//   · vivo(f, sem): respiración (100 f), balanceo (150-170 f), peso (230 f) y su copia 2,5 f tarde (lo que cuelga)
//   · ladeos / parpadeos: ladeo de cabeza cada 26-35 f y parpadeo de 2 f cada 150-260 f
//   · caraEn(f, [[f0, cara], ...]): la cara cambia SOBRE la palabra con cambioCara (ojos dentro de un parpadeo, boca después), 8-10 f
//   · fase(f, a, b): 0→1 suave entre a y b;  golpeGesto = gesto() de poses3 (anticipa, actúa, sostiene, vuelve pasándose y asienta)
//   · (6-dic, ANIMACION_RC.md) POSE A POSE: pista / frena / latido / cadena / vida / gestoRC / microCara — la norma de T3-T8
import * as THREE from "three";
import { MED, local, resolver, type Articulaciones, type Cara, type Pie, type Pose3, type V3 } from "../../kit/muneco3/esqueleto";
import { cambioCara, cl, mez, mez3, parpadeo, suave, hablar, type Palabra } from "../../kit/muneco3/movimiento";
import { PAL_VOZ, aEscena } from "./plan";
export { gesto } from "./poses3";
export { cl, mez, mez3, suave, cambioCara };

const azar = (i: number) => { const v = Math.sin(i * 91.345 + 7.13) * 43758.5453; return v - Math.floor(v); };
export const TAU = Math.PI * 2, LAG = 2.5;
export const fase = (f: number, a: number, b: number) => suave((f - a) / (b - a));
export const salida = (x: number) => { const t = cl(x); return 1 - (1 - t) * (1 - t); };

/** arranques irregulares cada per·(0,85-1,15) desde `fase0` */
export function ciclo(f: number, fase0: number, per: number, sem: number): { t: number; k: number } {
  if (f < fase0) return { t: f - fase0, k: -1 };
  let t0 = fase0, k = 0;
  for (;;) { const s = t0 + per * (0.85 + 0.3 * azar(sem * 13 + k)); if (s > f) break; t0 = s; k++; }
  return { t: f - t0, k };
}
export function ladeos(f: number, sem: number, base = 0): number {
  const { t, k } = ciclo(f, 6 + 20 * azar(sem), 30, sem + 3);
  const obj = (i: number) => (i < 0 ? 0 : (i % 2 ? -1 : 1) * (0.052 + 0.05 * azar(sem * 7 + i)));
  const q = t < 4 ? 0.9 * salida(t / 4) : 0.9 + 0.1 * suave((t - 4) / 6);
  return base + mez(obj(k - 1), obj(k), k < 0 ? 0 : q);
}
export function parpadeos(f: number, sem: number, per = 150, vari = 110): number {
  const v: number[] = []; let c = 25 + 60 * azar(sem + 1);
  while (c < f + 4) { v.push(c); c += per + vari * azar(sem + v.length * 3); }
  return parpadeo(f, v.map(Math.round));
}
export function vivo(f: number, sem: number) {
  const fr = (x: number) => ({ resp: Math.sin((TAU * x) / 100 + 6 * azar(sem)), bal: Math.sin((TAU * x) / (150 + 20 * azar(sem + 2)) + 6 * azar(sem + 4)), peso: Math.sin((TAU * x) / 230 + 6 * azar(sem + 5)) });
  return { ...fr(f), tarde: fr(f - LAG) };
}
/** la cara en el fotograma f: lista de [fotograma de la palabra, cara]; el cambio dura `dur` f (8-10) y empieza 3 f antes de la palabra (los ojos cierran en la palabra) */
export function caraEn(f: number, lista: [number, Cara][], dur = 9, sem = 0): Cara {
  let c = lista[0][1];
  for (let i = 1; i < lista.length; i++) { const [f0, b] = lista[i]; if (f < f0 - 3) break; c = cambioCara(c, b, (f - (f0 - 3)) / dur); }
  return microCara({ ...c, cierre: Math.max(c.cierre ?? 0, parpadeos(f, sem, 60, 40)) }, f, sem);   // (ANIMACION_RC §2.7) parpadeo de 2 f cada 60-100 f + micro-cara
}
/** micro-cara (ANIMACION_RC §2.7): cada 9-15 f la ceja sube o baja ±0,03 y el párpado de la media luna ±0,07, en 3 f. No cambia la emoción. */
export function microCara(c: Cara, f: number, sem: number): Cara {
  const { t, k } = ciclo(f, 5 + 9 * azar(sem + 17), 12, sem + 19); if (k < 0) return c;
  const obj = (i: number) => (i < 0 ? 0 : (azar(sem * 3 + i * 1.7) - 0.5) * 2), q = mez(obj(k - 1), obj(k), salida(t / 3));
  return { ...c, cejas: c.cejas ? { ang: c.cejas.ang + 0.035 * q, alto: c.cejas.alto + 0.018 * q } : c.cejas, parpado: c.ojos === "luna" && c.parpado != null ? cl(c.parpado + 0.07 * q, 0.05, 1) : c.parpado };
}

// ---------------- ANIMACIÓN POSE A POSE (ANIMACION_RC.md §2, medido en RicksClips el 6-dic) ----------------
/** frenada larga: acelera en el primer `a` (30 %) del tiempo y frena en el resto (RC/BF: sube en 1/3, baja en 2/3). 0→1, velocidad 0 en los dos extremos. */
export function frena(x: number, a = 0.3): number {
  const t = cl(x), tot = a / 2 + (1 - a) / 3;
  return (t < a ? (t * t) / (2 * a) : a / 2 + (Math.pow(1 - a, 3) - Math.pow(1 - t, 3)) / (3 * (1 - a) * (1 - a))) / tot;
}
/** d = f de movimiento (7) · fa = f de anticipación (4) · ant = cuánto va en contra (0,14 del salto) · llega = parte del salto al llegar (0,9; el resto se arrastra
 *  con tau = 12 f) · pasa = se pasa esa parte y asienta en `as` f (solo golpes cómicos) */
export interface OpPista { d?: number; fa?: number; ant?: number; llega?: number; tau?: number; pasa?: number; as?: number }
export type ClaveP = [number, number, OpPista?];
/** PISTA pose a pose: vale v0 hasta la primera clave; cada clave [fLlega, valor, op] LLEGA en fLlega (sobre la palabra): anticipa, se mueve con `frena`,
 *  llega al 90 % y arrastra el resto (sostén vivo). Continua aunque las claves se pisen. Para lo que va tarde o antes, evaluar en f ∓ n (ver `cadena`). */
export function pista(f: number, v0: number, claves: ClaveP[], op: OpPista = {}): number {
  const ev = (i: number, t: number): number => {
    if (i < 0) return v0;
    const [fl, v, o0] = claves[i], o = { ...op, ...o0 }, d = o.d ?? 7, fa = o.fa ?? 4, t0 = fl - d - fa;
    if (t < t0) return ev(i - 1, t);
    const base = ev(i - 1, t0), S = v - base, ant = (o.ant ?? 0.14) * S, llega = o.pasa ? 1 + o.pasa : o.llega ?? 0.9;
    if (t < t0 + fa) return base - ant * suave((t - t0) / fa);
    if (t < fl) return mez(base - ant, base + S * llega, frena((t - t0 - fa) / d));
    const u = t - fl;
    return o.pasa ? v + S * o.pasa * Math.pow(1 - cl(u / (o.as ?? 10)), 2) : v - S * (1 - llega) * Math.exp(-u / (o.tau ?? 12));
  };
  return ev(claves.length - 1, f);
}
/** golpe repetido (sacudir, sollozar, reír, tirar): desde f0, cada `per` f, `n` golpes (0 = sin fin). Cada golpe sube en `sube` f y vuelve en `baja` f; entre golpes, 0.
 *  `cae` = cuánto queda del pico en cada golpe siguiente (1 = igual). Devuelve 0..1. */
export function latido(f: number, f0: number, per: number, n = 0, o: { sube?: number; baja?: number; cae?: number } = {}): number {
  const t = f - f0; if (t < 0) return 0; const k = Math.floor(t / per); if (n && k >= n) return 0;
  const u = t - k * per, sube = o.sube ?? 3, baja = o.baja ?? Math.max(2, Math.min(8, per - sube));
  return Math.pow(o.cae ?? 1, k) * (u < sube ? frena(u / sube, 0.4) : 1 - suave((u - sube) / baja));
}
/** cadena del cuerpo: fotogramas en que evaluar cada parte (la cabeza 2 f antes, brazos 2 f después, lo que cuelga 3 f después) */
export const cadena = (f: number) => ({ cab: f + 2, tro: f, bra: f - 2, cue: f - 3 });
/** SOSTÉN VIVO: sumandos listos para la pose (D y rad). Respiración 0,018 D cada 84-96 f; el peso cambia de pierna cada 70-110 f COMO POSE (9 f + arrastre). */
export function vida(f: number, sem: number) {
  const per = 84 + 12 * azar(sem + 31), r = (x: number) => Math.sin((TAU * x) / per + 6 * azar(sem));
  const lado = (i: number) => (i < 0 ? 0 : (i % 2 ? -1 : 1) * (0.6 + 0.4 * azar(sem * 5 + i)));
  const p = (x: number) => { const { t, k } = ciclo(x, 20 + 50 * azar(sem + 33), 90, sem + 35); if (k < 0) return 0;
    return mez(lado(k - 1), lado(k), t < 9 ? 0.9 * frena(t / 9) : 1 - 0.1 * Math.exp(-(t - 9) / 12)); };
  const R = r(f), P = p(f);
  return { resp: R, peso: P, dy: 0.018 * R, cad: 0.035 * P, incl: [0.02 * P, 0.008 * R] as [number, number], ladeo: -0.025 * p(f + 2), hombro: 0.012 * r(f - 6), tarde: { resp: r(f - 3), peso: p(f - 3) } };
}
/** `gesto` de poses3 con la curva de RicksClips (misma firma): anticipa, actúa con frenada larga hasta el 90 %, arrastra durante el sostén (no se congela),
 *  vuelve pasándose `p` y asienta. */
export function gestoRC(t: number, o: { ant?: number; acc?: number; hold?: number; vuelta?: number; asiento?: number; a?: number; p?: number } = {}): number {
  const ant = o.ant ?? 4, acc = o.acc ?? 7, hold = o.hold ?? 14, vu = o.vuelta ?? 7, as = o.asiento ?? 10, a = o.a ?? 0.14, p = o.p ?? 0.06;
  if (t < 0) return 0;
  if (t < ant) return -a * suave(t / ant);
  t -= ant; if (t < acc) return mez(-a, 0.9, frena(t / acc));
  t -= acc; const top = (x: number) => 1 - 0.1 * Math.exp(-x / Math.min(12, hold / 2)); if (t < hold) return top(t);
  t -= hold; if (t < vu) return mez(top(hold), -p, frena(t / vu));
  t -= vu; return -p * Math.pow(1 - cl(t / as), 2);
}

// ---------------- cuerpo ----------------
export const dl = (g: number, der: number, arriba: number, frente: number): V3 => local([0, 0, 0], g, der, arriba, frente);
/** inclinación relativa al cuerpo (hacia su derecha y hacia su frente) en ejes del mundo */
export const incl = (g: number, der: number, fr: number): [number, number] => [-Math.cos(g) * der + Math.sin(g) * fr, Math.sin(g) * der + Math.cos(g) * fr];
export interface Base { en: [number, number]; g: number; peso: 1 | -1; abre?: number; alto?: number; cad: [number, number]; incl: [number, number]; curva?: [number, number]; cabeza: NonNullable<Pose3["cabeza"]>; cara: Cara; poloD?: V3; poloI?: V3; giroCuerpo?: number;
  /** pies propios (si faltan: los del reposo, clavados) */ pieD?: Pie; pieI?: Pie; poloRodD?: V3; poloRodI?: V3 }
export function plantar(o: Base, manoD: V3, manoI: V3): Pose3 {
  const g = o.g, gc = g + (o.giroCuerpo ?? 0), w = o.peso, suelo: V3 = [o.en[0], 0.034, o.en[1]];
  const c = local([o.en[0], o.alto ?? 1.21, o.en[1]], g, o.cad[0], 0, o.cad[1]);
  const apoyo: Pie = { p: local(suelo, g, 0.3 * w, 0, 0), rumbo: g - 0.6 * w }, libre: Pie = { p: local(suelo, g, -(0.36 + (o.abre ?? 0)) * w, 0.12, 0.22), rumbo: g + 0.55 * w, punta: 0.45 };
  const rodA = dl(g, 0.9 * w, 0, 0.45), rodL = dl(g, -0.25 * w, 0, 1);
  return { cadera: c, giro: gc, inclina: incl(gc, o.incl[0], o.incl[1]), curva: o.curva, cabeza: o.cabeza,
    pieD: o.pieD ?? (w > 0 ? apoyo : libre), pieI: o.pieI ?? (w > 0 ? libre : apoyo), poloRodD: o.poloRodD ?? (w > 0 ? rodA : rodL), poloRodI: o.poloRodI ?? (w > 0 ? rodL : rodA),
    manoD, manoI, poloCodoD: o.poloD, poloCodoI: o.poloI, cara: o.cara };
}
const VISTA = new THREE.Vector3(0, 0.3, 1).normalize();
export const art = (p: Pose3, hacia?: V3): Articulaciones => resolver(p, hacia ? new THREE.Vector3(...hacia).normalize() : VISTA);
export function enTorso(a: Articulaciones, s: number, der: number, fr: number, arriba = 0): V3 {
  const p = a.espina(s / MED.LT).p.addScaledVector(a.derecha, der).addScaledVector(a.frente, fr); return [p.x, p.y + arriba, p.z];
}
export function enCabeza(a: Articulaciones, der: number, arriba: number, fr: number): V3 {
  const p = a.cabeza.clone().addScaledVector(a.derecha, der).addScaledVector(a.frente, fr); return [p.x, p.y + arriba, p.z];
}
export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const v3 = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];
/** Euler XYZ que lleva el eje +y del objeto a `dir` (catalejo, sartén), con `arriba` de referencia */
export function orientarY(dir: V3, arriba: V3 = [0, 1, 0]): V3 {
  const d = new THREE.Vector3(...dir).normalize(), r = new THREE.Vector3(...arriba);
  const z = new THREE.Vector3().crossVectors(d, r).normalize(), o = new THREE.Vector3().crossVectors(z, d).normalize();
  const e = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(z.clone().negate(), d, o), "XYZ"); return [e.x, e.y, e.z];
}
/** rumbo (giro) que mira desde `de` hacia `a` en el plano (0 = +z) */
export const rumboA = (de: [number, number], a: [number, number]) => Math.atan2(a[0] - de[0], a[1] - de[1]);

// ---------------- BOCA QUE HABLA con la voz v2 (Reglas 7-dic) ----------------
/** palabras de la voz v2 (PAL_VOZ, fotogramas de salida) pasadas a fotogramas de ESCENA, las que empiezan en [a, b) */
export function palabrasVoz(a: number, b: number): Palabra[] {
  return PAL_VOZ.map((p) => ({ t: p.w.replace(/[^A-Za-z']/g, ""), f0: aEscena(p.f0), f1: aEscena(p.f1) })).filter((p) => p.f0 >= a && p.f0 < b).map((p) => ({ ...p, f1: Math.max(p.f1, p.f0 + 3) }));
}
/** la cara `c` hablando las palabras `pals` en el fotograma f: 2-3 formas por palabra (cierra en m/b/p el primer fotograma de la sílaba, abre en la vocal y la
 *  relaja al 55 % en el último tercio), cerrada entre palabras y la boca de la emoción antes y después de la frase. `fuerza` < 1 = susurro (boca pequeña). */
export function bocaVoz(f: number, pals: Palabra[], c: Cara, fuerza = 1): Cara {
  if (!pals.length || f < pals[0].f0 - 1 || f >= pals[pals.length - 1].f1 + 1) return c;
  const h = hablar(f, pals); let w = h.boca.w, alto = h.boca.h;
  if (h.habla) { const p = pals.find((x) => f >= x.f0 && f < x.f1)!, n = Math.max(1, (p.t.toLowerCase().match(/[aeiouy]+/g) ?? []).length), dur = (p.f1 - p.f0) / n, u = ((f - p.f0) % dur) / dur;
    if (dur >= 3 && u > 0.66 && alto > 0) { alto *= 0.55; w *= 0.92; } }
  return { ...c, boca: "habla", habla: { ...h.boca, w: w * (0.75 + 0.25 * fuerza), h: alto * fuerza }, bocaEsc: 1, bocaAbre: undefined };
}

// ---------------- RELEVO SIN SALTO entre dos actuaciones (Reglas 7-dic) ----------------
const mzA = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
/** mezcla de dos poses (k 0→1): cadera, giro, inclinación, comba, cabeza, manos y polos; los pies también salvo `pies: false` (entonces manda `b`: pivote o paso
 *  que ya sale de los pies anteriores). Para empalmar el último fotograma de una función con el primero de la siguiente en 8-10 f, sin salto de 1 f. */
export function mezPose(a: Pose3, b: Pose3, k: number, o: { pies?: boolean } = {}): Pose3 {
  if (k <= 0) return a; if (k >= 1) return b;
  const n = (x?: number, y?: number) => mez(x ?? 0, y ?? 0, k), v = (x?: V3, y?: V3) => (x && y ? mez3(x, y, k) : k < 0.5 ? x : y);
  const pie = (x: Pie, y: Pie): Pie => (o.pies === false ? y : { p: mez3(x.p, y.p, k), rumbo: mzA(x.rumbo, y.rumbo, k), punta: x.punta === undefined && y.punta === undefined ? undefined : n(x.punta, y.punta) });
  const ca = a.cabeza ?? {}, cb = b.cabeza ?? {};
  return { ...b, cadera: mez3(a.cadera, b.cadera, k), giro: mzA(a.giro, b.giro, k), inclina: [n(a.inclina?.[0], b.inclina?.[0]), n(a.inclina?.[1], b.inclina?.[1])], curva: [n(a.curva?.[0], b.curva?.[0]), n(a.curva?.[1], b.curva?.[1])],
    cabeza: { ...cb, giro: n(ca.giro, cb.giro), ladeo: n(ca.ladeo, cb.ladeo), dx: n(ca.dx, cb.dx), dy: n(ca.dy, cb.dy) }, pieD: pie(a.pieD, b.pieD), pieI: pie(a.pieI, b.pieI),
    manoD: mez3(a.manoD, b.manoD, k), manoI: mez3(a.manoI, b.manoI, k), poloCodoD: v(a.poloCodoD, b.poloCodoD), poloCodoI: v(a.poloCodoI, b.poloCodoI), poloRodD: v(a.poloRodD, b.poloRodD), poloRodI: v(a.poloRodI, b.poloRodI) };
}
