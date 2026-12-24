// muneco3 · movimiento: andar con pies clavados, parpadeo y cambio de cara. Todo función pura del fotograma (ficha §11, manual h.3 y h.5).
import type { Cara, FormaBoca, Pie, V3 } from "./esqueleto";

export const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const suave = (x: number) => { const t = cl(x); return t * t * (3 - 2 * t); };
export const rampa = (f: number, a: number, b: number) => suave((f - a) / (b - a));
export const mez = (a: number, b: number, t: number) => a + (b - a) * t;
export const mez3 = (a: V3, b: V3, t: number): V3 => [mez(a[0], b[0], t), mez(a[1], b[1], t), mez(a[2], b[2], t)];

/** Paso medido en RicksClips: 10,6 f (ficha §11). */
export const PASO_F = 10.6;
const TOBILLO = 0.034;

type XZ = [number, number];
/** Plan de tres zancadas: el pie D pisa en D[0] → D[1] → D[2] y el pie I en I[0] → I[1]. Cada estación es un punto fijo del mundo. */
export interface PlanAndar { f0: number; D: [XZ, XZ, XZ]; I: [XZ, XZ]; rumD: [number, number, number]; rumI: [number, number]; alto: number; caida: number }

/** Estaciones por defecto: zancada L entre los pies en cada apoyo doble (ficha: 1,07-1,25 D). */
export function estaciones(origen: XZ, rumbo: number, L: number, ancho: number): { D: [XZ, XZ, XZ]; I: [XZ, XZ] } {
  const u: XZ = [Math.sin(rumbo), Math.cos(rumbo)], r: XZ = [-Math.cos(rumbo), Math.sin(rumbo)];
  const p = (s: number, lat: number): XZ => [origen[0] + u[0] * s + r[0] * lat, origen[1] + u[1] * s + r[1] * lat];
  return { D: [p(-0.08, ancho), p(L, ancho), p(2 * L - 0.14, ancho)], I: [p(0.06, -ancho), p(2 * L + 0.06, -ancho)] };
}

export function vuelo(q: number, a: XZ, b: XZ, ra: number, rb: number, altura: number): Pie {
  const e = suave(q);
  const y = TOBILLO + altura * Math.sin(Math.PI * Math.pow(cl(q), 0.8));
  const punta = 1.0 * Math.sin(Math.PI * q) * (1 - q) - 0.45 * Math.sin(Math.PI * cl((q - 0.62) / 0.38));
  return { p: [mez(a[0], b[0], e), y, mez(a[1], b[1], e)], rumbo: mez(ra, rb, e), punta };
}
const quieto = (a: XZ, r: number): Pie => ({ p: [a[0], TOBILLO, a[1]], rumbo: r, punta: 0 });

/** Devuelve caderas y pies en el fotograma f. En el apoyo, cada pie devuelve SIEMPRE el mismo punto del mundo (pies clavados). */
export function andar(pl: PlanAndar, f: number) {
  const T = PASO_F, tau = cl(f - pl.f0, 0, 3 * T), k = Math.min(2, Math.floor(tau / T)), q = cl(tau / T - k);
  const pieD = k === 0 ? vuelo(q, pl.D[0], pl.D[1], pl.rumD[0], pl.rumD[1], 0.34) : k === 1 ? quieto(pl.D[1], pl.rumD[1]) : vuelo(q, pl.D[1], pl.D[2], pl.rumD[1], pl.rumD[2], 0.26);
  const pieI = k === 1 ? vuelo(q, pl.I[0], pl.I[1], pl.rumI[0], pl.rumI[1], 0.42) : quieto(k === 0 ? pl.I[0] : pl.I[1], k === 0 ? pl.rumI[0] : pl.rumI[1]);
  const m = (a: XZ, b: XZ): XZ => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const nudos = [m(pl.D[0], pl.I[0]), m(pl.D[1], pl.I[0]), m(pl.D[1], pl.I[1]), m(pl.D[2], pl.I[1])];
  const x = mez(nudos[k][0], nudos[k + 1][0], q), z = mez(nudos[k][1], nudos[k + 1][1], q);
  const env = rampa(tau, 0, T / 2) * (1 - rampa(tau, 2.5 * T, 3 * T));
  const fi = (Math.PI * tau) / T;
  // la cabeza baja al apoyar el pie y sube en el paso cruzado: bote de `caida` pico a pico (ficha: 0,18 D)
  const y = pl.alto - pl.caida * Math.pow(Math.cos(fi), 2) * env;
  return { cadera: [x, y, z] as V3, pieD, pieI, env, fi, delanteD: -Math.cos(fi) * env };
}

/** Parpadeo de 4 f que empieza en cada fotograma de `cuando`. */
export function parpadeo(f: number, cuando: number[]): number {
  for (const c of cuando) { const d = f - c; if (d >= 0 && d < 4) return [0.65, 1, 1, 0.5][Math.floor(d)]; }
  return 0;
}

/** Cambio de cara en ~10 f (manual h.5): los ojos cambian dentro de un parpadeo (f3-f6) y la boca después (f6-f8), con un dibujo intermedio. */
export function cambioCara(a: Cara, b: Cara, q: number): Cara {
  if (q <= 0) return a; if (q >= 1) return b;
  const cierre = q < 0.25 ? 0 : q < 0.42 ? (q - 0.25) / 0.17 : q < 0.6 ? 1 - (q - 0.42) / 0.18 : 0;
  const ojos = q < 0.42 ? a : b, boca = q < 0.68 ? a : b;
  return {
    ...ojos, cierre: Math.max(cierre, ojos.cierre ?? 0),
    boca: boca.boca, bocaGiro: boca.bocaGiro, bocaX: boca.bocaX,
    bocaEsc: q < 0.68 ? 1 - 0.4 * rampa(q, 0.5, 0.68) : 0.55 + 0.45 * rampa(q, 0.68, 0.9),
    bocaAbre: q < 0.68 ? boca.bocaAbre : mez(0.35, boca.bocaAbre ?? 1, rampa(q, 0.68, 0.95)),
  };
}

/** Andar de n pasos en línea recta con pies clavados (generaliza `andar`): el pie derecho da los pasos pares. El último paso cierra junto al otro pie y abre las puntas. */
export interface PlanCaminar { f0: number; origen: XZ; rumbo: number; L: number; ancho: number; pasos: number; alto: number; caida: number; abre?: number; cierra?: number }
export function caminar(pl: PlanCaminar, f: number) {
  const T = PASO_F, n = pl.pasos, tau = cl(f - pl.f0, 0, n * T), k = Math.min(n - 1, Math.floor(tau / T)), q = cl(tau / T - k);
  const u: XZ = [Math.sin(pl.rumbo), Math.cos(pl.rumbo)], r: XZ = [-Math.cos(pl.rumbo), Math.sin(pl.rumbo)];
  const abre = pl.abre ?? 0.4, fin = (n - 1) * pl.L + (pl.cierra ?? 0.14);
  const est = (lado: number, j: number): { p: XZ; rum: number } => {
    const mios = lado > 0 ? Math.ceil(j / 2) : Math.floor(j / 2), total = lado > 0 ? Math.ceil(n / 2) : Math.floor(n / 2);
    const ultimoMio = lado > 0 ? (n - 1) % 2 === 0 : (n - 1) % 2 === 1, acabado = mios >= total;
    let s = mios === 0 ? (lado > 0 ? -0.08 : 0.06) : lado > 0 ? (2 * mios - 1) * pl.L : 2 * mios * pl.L;
    if (acabado && ultimoMio) s = fin;
    const lat = lado * pl.ancho * (acabado ? 1.5 : 1);
    return { p: [pl.origen[0] + u[0] * s + r[0] * lat, pl.origen[1] + u[1] * s + r[1] * lat], rum: pl.rumbo - (acabado ? lado * abre : 0) };
  };
  const pie = (lado: number): Pie => {
    const a = est(lado, k), b = est(lado, k + 1), mueve = lado > 0 ? k % 2 === 0 : k % 2 === 1;
    return mueve ? vuelo(q, a.p, b.p, a.rum, b.rum, k === n - 1 ? 0.26 : k % 2 ? 0.42 : 0.34) : quieto(a.p, a.rum);
  };
  const nudo = (j: number): XZ => { const a = est(1, j).p, b = est(-1, j).p; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  const n0 = nudo(k), n1 = nudo(k + 1);
  const env = rampa(tau, 0, T / 2) * (1 - rampa(tau, (n - 0.5) * T, n * T)), fi = (Math.PI * tau) / T;
  return { cadera: [mez(n0[0], n1[0], q), pl.alto - pl.caida * Math.pow(Math.cos(fi), 2) * env, mez(n0[1], n1[1], q)] as V3, pieD: pie(1), pieI: pie(-1), env, fi, delanteD: -Math.cos(fi) * env };
}

// ---------- boca al hablar (ficha §6; VIDA_MICRO §1.1): 9 formas, una por sílaba, cambio en 1 fotograma ----------
export interface Palabra { t: string; f0: number; f1: number }
export const BOCAS: Record<string, FormaBoca> = {
  cerrada: { w: 0.12, h: 0 }, M: { w: 0.085, h: 0 },
  A: { w: 0.2, h: 0.17, d: 1, l: 1 }, E: { w: 0.24, h: 0.09, d: 1 }, I: { w: 0.2, h: 0.055, d: 1 },
  O: { w: 0.12, h: 0.14, r: 1 }, U: { w: 0.075, h: 0.08, r: 1 }, L: { w: 0.16, h: 0.12, l: 1 }, F: { w: 0.15, h: 0.04, d: 1 },
};
function silabas(t: string): { vocal: string; cierre?: string }[] {
  const out: { vocal: string; cierre?: string }[] = [], re = /([^aeiouy]*)([aeiouy]+)/g, w = t.toLowerCase();
  let m: RegExpExecArray | null;
  while ((m = re.exec(w))) {
    const c = m[1], v = m[2][0];
    out.push({ vocal: v === "a" ? "A" : v === "e" ? "E" : v === "i" || v === "y" ? "I" : v === "o" ? "O" : "U", cierre: /[mbp]/.test(c) ? "M" : /[fv]/.test(c) ? "F" : /[lntd]/.test(c) ? "L" : undefined });
  }
  return out.length ? out : [{ vocal: "E" }];
}
/** Función pura: forma de la boca en el fotograma f. Dentro de cada palabra hay una forma por sílaba que entra de golpe (1 f) en su primer fotograma; la consonante de cierre (m/b/p, f/v, l/n/t/d) ocupa ese primer fotograma si la sílaba dura ≥ 2 f. Entre palabras, cerrada. */
export function hablar(f: number, palabras: Palabra[]): { forma: string; boca: FormaBoca; habla: boolean } {
  for (const p of palabras) {
    if (f < p.f0 || f >= p.f1) continue;
    const sil = silabas(p.t), n = sil.length, dur = (p.f1 - p.f0) / n, i = Math.min(n - 1, Math.floor((f - p.f0) / dur)), s = sil[i];
    const forma = s.cierre && dur >= 2 && f - (p.f0 + i * dur) < 1 ? s.cierre : s.vocal;
    return { forma, boca: BOCAS[forma], habla: true };
  }
  return { forma: "cerrada", boca: BOCAS.cerrada, habla: false };
}
