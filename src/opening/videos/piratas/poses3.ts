// Reposos del reparto de Piratas (6-dic): 2 por personaje, reconocibles, con sostén vivo. Todo es función pura del fotograma.
// Tiempos de proyectos/piratas/FICHA_MUNECO_RC.md §10-§11 y analisis/ricksclips/VIDA_MICRO.md §1.3 y §2, sin comprimir:
// - nunca congelado: respiración (100 f), balanceo de 1-2° (150-170 f) y un ladeo de cabeza de 3-6° cada 26-35 f (sube en 4 f, asienta en 6 f, sin rebote);
// - gesto propio cada 100-150 f con anticipación de 3 f, acción de 2-6 f, se mantiene ≥ 6 f, vuelve en 3-4 f pasándose y asienta en 6 f;
// - parpadeo de 2 f cerrado cada 150-260 f; el cambio de cara del gesto lleva su propio parpadeo (cambioCara);
// - lo que cuelga (sombrero o pañuelo, espadas, objeto en la mano) llega 2,5 f tarde.
// Uso en un tramo: const r = reposo("capitan", 0, f, { en: [x, z], giro, f0, cam }); <Muneco3 pose={r.pose} estilo={r.estilo} .../> y r.objetos con hacerObjeto().
import * as THREE from "three";
import { mangoDe, type Estilo3 } from "../../kit/muneco3/construir";
import { MED, local, resolver, type Articulaciones, type Cara, type Pie, type Pose3, type V3 } from "../../kit/muneco3/esqueleto";
import { cambioCara, cl, mez, mez3, parpadeo, suave } from "../../kit/muneco3/movimiento";
import { catalejo, cuchara, sarten } from "../../kit/muneco3/atrezo3";
import { CAPITAN, COCINERO, ENEMIGO, ESPADACHIN, GRUMETE, VIGIA, type Personaje3 } from "./reparto3";

export type TipoObjeto = "sarten" | "catalejo" | "cuchara";
/** Objeto en la mano: el origen del objeto va en `pos` (donde se posa la mano) y `rot` es un Euler XYZ. */
export interface ObjetoMano { tipo: TipoObjeto; pos: V3; rot: V3; esc?: number }
export interface SalidaReposo { pose: Pose3; estilo: Estilo3; objetos: ObjetoMano[] }
export interface OpReposo { en?: [number, number]; giro?: number; f0?: number; cam?: V3 }

/** Nombres de los reposos por personaje (índice = n de `reposo`). */
export const REPOSOS: Record<string, string[]> = {
  capitan: ["chulo: pulgar en el fajín, la otra mano al pecho («yo») y se toca el ala del sombrero", "en jarras: puños en la cadera, pecho fuera y risa"],
  espadachin: ["brazos cruzados: abre el ojo y mira de reojo", "mano en la espada: empuja la guarda con el pulgar"],
  cocinero: ["sartén al hombro: dos golpecitos en el hombro", "remueve la sartén con la cuchara y señala con ella"],
  grumete: ["manos juntas: mira a un lado y a otro, nervioso", "se rasca la nuca y se encoge de hombros"],
  vigia: ["otea con el catalejo de perfil y barre el horizonte", "mano de visera y se asoma hacia delante"],
  enemigo: ["manos a la espalda, pecho fuera: alza la barbilla", "golpea el catalejo en la palma y señala con él"],
};
const PERS: Record<string, Personaje3> = { capitan: CAPITAN, espadachin: ESPADACHIN, cocinero: COCINERO, grumete: GRUMETE, vigia: VIGIA, enemigo: ENEMIGO };

// ---------------- tiempos ----------------
const azar = (i: number) => { const v = Math.sin(i * 91.345 + 7.13) * 43758.5453; return v - Math.floor(v); };
const salida = (x: number) => { const t = cl(x); return 1 - (1 - t) * (1 - t); };
const TAU = Math.PI * 2;
const LAG = 2.5; // f de retraso de lo que cuelga

/** Gesto con anticipación y vuelta (FICHA §11): −a en `ant` f, a 1 en `acc` f, se mantiene `hold` f, vuelve en `vuelta` f pasándose −p y asienta en `asiento` f. */
export interface Tiempos { ant?: number; acc?: number; hold?: number; vuelta?: number; asiento?: number; a?: number; p?: number }
export function gesto(t: number, o: Tiempos = {}): number {
  const ant = o.ant ?? 3, acc = o.acc ?? 3, hold = o.hold ?? 8, vu = o.vuelta ?? 4, as = o.asiento ?? 6, a = o.a ?? 0.2, p = o.p ?? 0.15;
  if (t < 0) return 0;
  if (t < ant) return -a * suave(t / ant);
  t -= ant; if (t < acc) return mez(-a, 1, salida(t / acc));
  t -= acc; if (t < hold) return 1;
  t -= hold; if (t < vu) return mez(1, -p, suave(t / vu));
  t -= vu; if (t < as) return mez(-p, 0, suave(t / as));
  return 0;
}
const durGesto = (o: Tiempos) => (o.ant ?? 3) + (o.acc ?? 3) + (o.hold ?? 8) + (o.vuelta ?? 4) + (o.asiento ?? 6);
/** Arranques irregulares: el primero en `fase` y luego cada per·(0,85-1,15). Devuelve f − último arranque y el índice. */
function ciclo(f: number, fase: number, per: number, sem: number): { t: number; k: number } {
  if (f < fase) return { t: f - fase, k: -1 };
  let t0 = fase, k = 0;
  for (;;) { const s = t0 + per * (0.85 + 0.3 * azar(sem * 13 + k)); if (s > f) break; t0 = s; k++; }
  return { t: f - t0, k };
}
/** Ladeo de cabeza por golpes (VIDA_MICRO §2 a): cada 26-35 f (ninguna ventana de 30 f sin un cambio) cambia de lado 3-6°; sube en 4 f y asienta en 6 f, sin rebote. */
function ladeos(f: number, sem: number, base: number): number {
  const { t, k } = ciclo(f, 6 + 20 * azar(sem), 30, sem + 3);
  const obj = (i: number) => (i < 0 ? 0 : (i % 2 ? -1 : 1) * (0.052 + 0.05 * azar(sem * 7 + i)));
  const q = t < 4 ? 0.9 * salida(t / 4) : 0.9 + 0.1 * suave((t - 4) / 6);
  return base + mez(obj(k - 1), obj(k), k < 0 ? 0 : q);
}
/** Parpadeos de 2 f cerrados cada 150-260 f (VIDA_MICRO §1.3). */
function parpadeos(f: number, sem: number): number {
  const v: number[] = []; let c = 25 + 60 * azar(sem + 1);
  while (c < f + 4) { v.push(c); c += 150 + 110 * azar(sem + v.length * 3); }
  return parpadeo(f, v.map(Math.round));
}

// ---------------- cuerpo ----------------
const dl = (g: number, der: number, arriba: number, frente: number): V3 => local([0, 0, 0], g, der, arriba, frente);
/** Inclinación relativa al cuerpo (hacia su derecha y hacia su frente) pasada a ejes del mundo, que es lo que pide Pose3. */
const incl = (g: number, der: number, fr: number): [number, number] => [-Math.cos(g) * der + Math.sin(g) * fr, Math.sin(g) * der + Math.cos(g) * fr];

interface Base { en: [number, number]; g: number; peso: 1 | -1; abre?: number; alto?: number; cad: [number, number]; incl: [number, number]; curva?: [number, number]; cabeza: NonNullable<Pose3["cabeza"]>; cara: Cara; poloD?: V3; poloI?: V3; giroCuerpo?: number }
/** Planta con los pies clavados (no dependen del fotograma: el giro de los pies es fijo) y el peso en una pierna, como el reposo aprobado. */
function plantar(o: Base, manoD: V3, manoI: V3): Pose3 {
  const g = o.g, gc = g + (o.giroCuerpo ?? 0), w = o.peso;
  const suelo: V3 = [o.en[0], 0.034, o.en[1]];
  const c = local([o.en[0], o.alto ?? 1.21, o.en[1]], g, o.cad[0], 0, o.cad[1]);
  const apoyo: Pie = { p: local(suelo, g, 0.3 * w, 0, 0), rumbo: g - 0.6 * w };
  const libre: Pie = { p: local(suelo, g, -(0.36 + (o.abre ?? 0)) * w, 0.12, 0.22), rumbo: g + 0.55 * w, punta: 0.45 };
  const rodApoyo = dl(g, 0.9 * w, 0, 0.45), rodLibre = dl(g, -0.25 * w, 0, 1);
  return {
    cadera: c, giro: gc, inclina: incl(gc, o.incl[0], o.incl[1]), curva: o.curva, cabeza: o.cabeza,
    pieD: w > 0 ? apoyo : libre, pieI: w > 0 ? libre : apoyo, poloRodD: w > 0 ? rodApoyo : rodLibre, poloRodI: w > 0 ? rodLibre : rodApoyo,
    manoD, manoI, poloCodoD: o.poloD, poloCodoI: o.poloI, cara: o.cara,
  };
}
/** Punto pegado al torso a la altura s (D desde el bajo de la camisa): sigue la inclinación y la comba de la espina. */
function enTorso(art: Articulaciones, s: number, der: number, fr: number, arriba = 0): V3 {
  const p = art.espina(s / MED.LT).p.addScaledVector(art.derecha, der).addScaledVector(art.frente, fr); return [p.x, p.y + arriba, p.z];
}
/** Punto junto a la cabeza (centro de la bola, antes del adelanto a cámara). */
function enCabeza(art: Articulaciones, der: number, arriba: number, fr: number): V3 {
  const p = art.cabeza.clone().addScaledVector(art.derecha, der).addScaledVector(art.frente, fr); return [p.x, p.y + arriba, p.z];
}
/** Sostén vivo común: respiración, balanceo y peso que va y viene (FICHA §10). Devuelve los desplazamientos y su versión 2,5 f tarde. */
function vivo(f: number, sem: number) {
  const fr = (x: number) => ({
    resp: Math.sin((TAU * x) / 100 + 6 * azar(sem)),
    bal: Math.sin((TAU * x) / (150 + 20 * azar(sem + 2)) + 6 * azar(sem + 4)),
    peso: Math.sin((TAU * x) / 230 + 6 * azar(sem + 5)),
  });
  return { ...fr(f), tarde: fr(f - LAG) };
}
const VISTA = new THREE.Vector3(0, 0.3, 1).normalize();
const art = (p: Pose3) => resolver(p, VISTA);

// ---------------- objetos ----------------
/** Euler XYZ que lleva el eje +x (o +y si ejeY) del objeto a `dir`, con `arriba` como referencia del otro eje. */
function orientar(dir: V3, arriba: V3, ejeY = false): V3 {
  const d = new THREE.Vector3(...dir).normalize(), r = new THREE.Vector3(...arriba);
  const z = new THREE.Vector3().crossVectors(d, r).normalize(), o = new THREE.Vector3().crossVectors(z, d).normalize();
  const m = ejeY ? new THREE.Matrix4().makeBasis(z.clone().negate(), d, o) : new THREE.Matrix4().makeBasis(d, o, z);
  const e = new THREE.Euler().setFromRotationMatrix(m, "XYZ"); return [e.x, e.y, e.z];
}
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const v3 = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];
/** Crea el objeto de three de un ObjetoMano (se clona de la caché del kit). */
export function hacerObjeto(o: ObjetoMano, luz: V3): THREE.Object3D {
  const x = o.tipo === "sarten" ? sarten(luz) : o.tipo === "catalejo" ? catalejo(luz) : cuchara(luz);
  x.position.set(...o.pos); x.rotation.set(...o.rot); x.scale.setScalar(o.esc ?? 1); return x;
}

// ---------------- reposos ----------------
type Fn = (f: number, o: Required<Pick<OpReposo, "en" | "giro">> & OpReposo) => SalidaReposo;

const capitan: Fn[] = [
  (f, o) => { // chulo: pulgar izquierdo en el fajín, brazo derecho suelto; cada ~130 f se toca el ala del sombrero y sonríe
    const sem = 11, V = vivo(f, sem), g = 0.25 + o.giro, T: Tiempos = { ant: 3, acc: 5, hold: 12, vuelta: 4, asiento: 6, a: 0.25, p: 0.15 };
    const { t } = ciclo(f, 22, 130, sem), q = gesto(t, T), qT = gesto(t - LAG, T);
    const C0: Cara = CAPITAN.cara, C1: Cara = { ojos: "luna", parpado: 0.55, boca: "dientes", bocaGiro: -0.14, cejas: { ang: 0.2, alto: 0.06 }, ojosY: 0.035 };
    const tr = durGesto(T) - 10, cara = t >= 0 && t < tr ? cambioCara(C0, C1, t / 8) : cambioCara(C1, C0, t >= 0 ? (t - tr) / 8 : 1);
    const b: Base = { en: o.en, g, peso: 1, abre: 0.1, cad: [0.1 + 0.02 * V.peso, 0], incl: [0.03 * V.bal - 0.04, 0.012 * V.resp - 0.02 + 0.04 * Math.max(0, -q)], curva: [0.04, -0.02],
      cabeza: { giro: g * 0.5 + 0.06 * q, ladeo: ladeos(f, sem, -0.04) - 0.06 * q, dy: -0.02 * Math.max(0, -q), gorroIncl: 0.12 * (q - qT) - 0.06 * q, gorroY: 0.012 * q },
      cara: { ...cara, cierre: Math.max(cara.cierre ?? 0, parpadeos(f, sem)) }, poloD: dl(g, 1, -0.6, 0.2), poloI: dl(g, -1, -0.2, -0.3), giroCuerpo: 0.05 * q };
    const p0 = plantar(b, [0, 0, 0], [0, 0, 0]), a = art(p0);
    const suelta = add(enTorso(a, 0.86, 0.06 + 0.015 * V.tarde.bal, 0.44), [0, 0.006 * V.resp, 0]); // puño al pecho: «yo»
    const ala = enCabeza(a, 0.74, 0.17, 0.2);
    const manoD = mez3(suelta, ala, q), manoI = enTorso(a, 0.38, -0.27, 0.33);
    return { pose: { ...p0, manoD, manoI, cadera: add(p0.cadera, [0, 0.012 * V.resp, 0]) }, estilo: CAPITAN.estilo, objetos: [] };
  },
  (f, o) => { // en jarras: puños en la cadera, pecho fuera; cada ~140 f suelta una risa de 4 dibujos con la cabeza atrás
    const sem = 12, V = vivo(f, sem), g = -0.15 + o.giro, T: Tiempos = { ant: 3, acc: 4, hold: 16, vuelta: 4, asiento: 6, a: 0.3, p: 0.12 };
    const { t } = ciclo(f, 30, 140, sem), q = gesto(t, T), qT = gesto(t - LAG, T), rie = t >= 7 && t < 23 ? 1 : 0, bota = rie * Math.sin((TAU * (t - 7)) / 5);
    const C0: Cara = { ojos: "luna", parpado: 0.7, boca: "dientes", bocaGiro: -0.08, cejas: { ang: 0.1, alto: 0.03 }, ojosY: 0.03 };
    const C1: Cara = { ojos: "arco", boca: "risa", bocaGiro: -0.05, ojosY: 0.03, cejas: { ang: 0.2, alto: 0.045 }, bocaAbre: (t - 7) % 5 < 3 ? 1 : 0.7 };
    const cara = t >= 4 && t < 24 ? (t < 7 ? cambioCara(C0, C1, (t - 4) / 3 * 0.68 + 0.32) : C1) : t >= 24 ? cambioCara(C1, C0, (t - 24) / 8) : C0;
    const b: Base = { en: o.en, g, peso: -1, abre: 0.14, cad: [-0.08 + 0.02 * V.peso, 0], incl: [0.025 * V.bal, -0.07 + 0.012 * V.resp - 0.09 * q], curva: [0, 0.04],
      cabeza: { giro: g * 0.5, ladeo: ladeos(f, sem, 0.03) + 0.05 * bota, dy: 0.02 * bota - 0.02 * Math.max(0, -q), gorroIncl: 0.14 * (q - qT) + 0.04 * bota, gorroY: 0.015 * Math.max(0, bota) },
      cara: { ...cara, cierre: Math.max(cara.cierre ?? 0, parpadeos(f, sem)) }, poloD: dl(g, 1, -0.1, -0.5), poloI: dl(g, -1, -0.1, -0.5) };
    const p0 = plantar(b, [0, 0, 0], [0, 0, 0]), a = art(p0);
    const manoD = add(enTorso(a, 0.3, 0.42, 0.04), [0, 0.02 * bota, 0]), manoI = add(enTorso(a, 0.3, -0.42, 0.04), [0, 0.02 * bota, 0]);
    return { pose: { ...p0, manoD, manoI, cadera: add(p0.cadera, [0, 0.012 * V.resp + 0.03 * bota, 0]) }, estilo: CAPITAN.estilo, objetos: [] };
  },
];

/** Espadas que llegan tarde: el ángulo de los colgados sigue al cuerpo 2,5 f después. */
function espadasTarde(est: Estilo3, empuje: number): Estilo3 {
  return { ...est, colgados: est.colgados?.map((c, i) => ({ ...c, el: c.el + empuje * (1 - 0.15 * i), az: (c.az ?? 0) + 0.5 * empuje })) };
}
const espadachin: Fn[] = [
  (f, o) => { // brazos cruzados, serio; cada ~120 f abre el ojo, mira de reojo hacia cámara y vuelve con un «hmph»
    const sem = 21, V = vivo(f, sem), g = -0.4 + o.giro, T: Tiempos = { ant: 3, acc: 3, hold: 18, vuelta: 4, asiento: 6, a: 0.25, p: 0.2 };
    const { t } = ciclo(f, 26, 120, sem), q = gesto(t, T);
    const C0 = ESPADACHIN.cara, C1: Cara = { ...ESPADACHIN.cara, parpado: 0.95, cejas: { ang: -0.18, alto: 0.0 }, boca: "mueca", bocaGiro: 0.18 };
    const tr = durGesto(T) - 10, cara = t >= 0 && t < tr ? cambioCara(C0, C1, t / 6) : cambioCara(C1, C0, t >= 0 ? (t - tr) / 6 : 1);
    const b: Base = { en: o.en, g, peso: -1, cad: [-0.1 + 0.02 * V.peso, 0], incl: [0.03 * V.bal + 0.03, 0.012 * V.resp - 0.03 * Math.max(0, -q)], curva: [-0.03, 0],
      cabeza: { giro: g * 0.4 + 0.42 * q, ladeo: ladeos(f, sem, 0.05) + 0.04 * q, dy: -0.015 * Math.max(0, -q) },
      cara: { ...cara, cierre: Math.max(cara.cierre ?? 0, parpadeos(f, sem)) }, poloD: dl(g, 1, -0.5, 0.6), poloI: dl(g, -1, -0.5, 0.6) };
    const p0 = plantar(b, [0, 0, 0], [0, 0, 0]), a = art(p0), pT = plantar({ ...b, cad: [-0.1 + 0.02 * V.tarde.peso, 0] }, [0, 0, 0], [0, 0, 0]);
    const manoD = add(enTorso(a, 0.92, -0.33, 0.4), [0, 0.006 * V.resp, 0]), manoI = add(enTorso(a, 0.86, 0.34, 0.44), [0, 0.006 * V.resp, 0]); // antebrazos cruzados a la altura del pecho
    const est = espadasTarde(ESPADACHIN.estilo, 3 * (pT.cadera[0] - p0.cadera[0]));
    return { pose: { ...p0, manoD, manoI, cadera: add(p0.cadera, [0, 0.012 * V.resp, 0]) }, estilo: est, objetos: [] };
  },
  (f, o) => { // mano izquierda en la empuñadura, puño derecho en la cadera; cada ~110 f empuja la guarda con el pulgar («clic») y vuelve
    const sem = 22, V = vivo(f, sem), g = -0.55 + o.giro, T: Tiempos = { ant: 3, acc: 2, hold: 10, vuelta: 3, asiento: 6, a: 0.3, p: 0.25 };
    const { t } = ciclo(f, 34, 110, sem), q = gesto(t, T), qT = gesto(t - LAG, T);
    const C0 = ESPADACHIN.cara, C1: Cara = { ...ESPADACHIN.cara, parpado: 0.35, cejas: { ang: -0.34, alto: -0.05 }, boca: "mueca", bocaGiro: 0.1 };
    const tr = durGesto(T) - 9, cara = t >= 0 && t < tr ? cambioCara(C0, C1, t / 5) : cambioCara(C1, C0, t >= 0 ? (t - tr) / 6 : 1);
    const b: Base = { en: o.en, g, peso: -1, cad: [-0.1 + 0.02 * V.peso, 0], incl: [0.03 * V.bal + 0.02, 0.012 * V.resp + 0.06 * q], curva: [-0.04, 0],
      cabeza: { giro: g * 0.55 - 0.1 * q, ladeo: ladeos(f, sem, 0.04) + 0.03 * q, dy: -0.02 * q },
      cara: { ...cara, cierre: Math.max(cara.cierre ?? 0, parpadeos(f, sem)) }, poloD: dl(g, 1, -0.1, -0.5), poloI: dl(g, -0.9, -0.3, -0.5) };
    const p0 = plantar(b, [0, 0, 0], [0, 0, 0]), a = art(p0);
    const est = espadasTarde(ESPADACHIN.estilo, 0.06 * (q - qT) + 0.04 * q);
    const m = mangoDe(a, est.colgados![0], est.ancho ?? 1), manoI: V3 = [m.x, m.y + 0.03 + 0.05 * q, m.z];
    const manoD = enTorso(a, 0.3, 0.42, 0.04);
    return { pose: { ...p0, manoD, manoI, cadera: add(p0.cadera, [0, 0.012 * V.resp, 0]) }, estilo: est, objetos: [] };
  },
];

const cocinero: Fn[] = [
  (f, o) => { // sartén apoyada en el hombro derecho, mano izquierda en la cadera; cada ~120 f da dos golpecitos en el hombro
    const sem = 31, V = vivo(f, sem), g = 0.3 + o.giro, T: Tiempos = { ant: 3, acc: 3, hold: 14, vuelta: 4, asiento: 6, a: 0.3, p: 0.1 };
    const { t } = ciclo(f, 20, 120, sem), q = gesto(t, T), toque = t >= 6 && t < 20 ? Math.max(0, Math.sin((TAU * (t - 6)) / 7)) : 0, toqueT = t - LAG >= 6 && t - LAG < 20 ? Math.max(0, Math.sin((TAU * (t - LAG - 6)) / 7)) : 0;
    const C0 = COCINERO.cara, C1: Cara = { ...COCINERO.cara, boca: "dientes", bocaGiro: -0.2, cejas: { ang: 0.16, alto: 0.04 } };
    const tr = durGesto(T) - 10, cara = t >= 0 && t < tr ? cambioCara(C0, C1, t / 8) : cambioCara(C1, C0, t >= 0 ? (t - tr) / 8 : 1);
    const b: Base = { en: o.en, g, peso: 1, cad: [0.1 + 0.02 * V.peso, 0], incl: [0.03 * V.bal - 0.03, 0.012 * V.resp], curva: [0.04, 0],
      cabeza: { giro: g * 0.5 + 0.05 * q, ladeo: ladeos(f, sem, -0.05) - 0.03 * toque, dy: -0.01 * toque },
      cara: { ...cara, cierre: Math.max(cara.cierre ?? 0, parpadeos(f, sem)) }, poloD: dl(g, 1, -0.6, 0.2), poloI: dl(g, -1, -0.1, -0.5) };
    const p0 = plantar(b, [0, 0, 0], [0, 0, 0]), a = art(p0);
    const manoD = enTorso(a, 0.98, 0.3, 0.34, -0.02 + 0.07 * toque + 0.02 * q), manoI = enTorso(a, 0.3, -0.42, 0.04);
    const r = resolver({ ...p0, manoD, manoI }, VISTA).manoD;
    // el plato sube por detrás del hombro; los golpecitos lo levantan y lo dejan caer 2,5 f tarde
    const dir = add(add(v3(a.frente.clone().multiplyScalar(-0.55)), [0, 0.62 + 0.25 * toqueT, 0]), v3(a.derecha), 0.55);
    return { pose: { ...p0, manoD, manoI, cadera: add(p0.cadera, [0, 0.012 * V.resp, 0]) }, estilo: COCINERO.estilo, objetos: [{ tipo: "sarten", pos: v3(r), rot: orientar(dir, v3(a.derecha)) }] };
  },
  (f, o) => { // sartén delante con la derecha y la cuchara en la izquierda dando vueltas despacio; cada ~140 f levanta la cuchara y señala con ella
    const sem = 32, V = vivo(f, sem), g = 0.2 + o.giro, T: Tiempos = { ant: 3, acc: 5, hold: 14, vuelta: 4, asiento: 6, a: 0.25, p: 0.15 };
    const { t } = ciclo(f, 40, 140, sem), q = gesto(t, T), qT = gesto(t - LAG, T), quieto = 1 - cl(Math.abs(q) * 3);
    const C0 = COCINERO.cara, C1: Cara = { ...COCINERO.cara, parpado: 0.85, boca: "o", cejas: { ang: 0.22, alto: 0.06 } };
    const tr = durGesto(T) - 10, cara = t >= 0 && t < tr ? cambioCara(C0, C1, t / 8) : cambioCara(C1, C0, t >= 0 ? (t - tr) / 8 : 1);
    const b: Base = { en: o.en, g, peso: -1, cad: [-0.08 + 0.02 * V.peso, 0], incl: [0.03 * V.bal, 0.06 + 0.012 * V.resp - 0.05 * q], curva: [0, 0.03],
      cabeza: { giro: g * 0.5 - 0.15 * quieto + 0.15 * q, ladeo: ladeos(f, sem, 0.04), dy: -0.03 * quieto },
      cara: { ...cara, cierre: Math.max(cara.cierre ?? 0, parpadeos(f, sem)) }, poloD: dl(g, 1, -0.6, -0.1), poloI: dl(g, -1, -0.6, -0.1) };
    const p0 = plantar(b, [0, 0, 0], [0, 0, 0]), a = art(p0);
    const manoD = enTorso(a, 0.55, 0.36, 0.5), rD = resolver({ ...p0, manoD, manoI: manoD }, VISTA).manoD;
    // plato de la sartén delante, hacia la izquierda del muñeco; la cuchara da una vuelta cada 36 f dentro del plato
    const hacia = v3(a.derecha.clone().multiplyScalar(-0.85).addScaledVector(a.frente, 0.5)), plato = add(v3(rD), hacia, 0.72 / Math.hypot(...hacia));
    const ang = (TAU * f) / 36, remo = add(plato, [0.12 * Math.cos(ang) * quieto, 0.3, 0.12 * Math.sin(ang) * quieto]);
    const senala = enTorso(a, 1.05, -0.55, 0.75);
    const manoI = mez3(add(remo, [0, 0.12, 0]), senala, q);
    const rI = resolver({ ...p0, manoD, manoI }, VISTA).manoI;
    const dirC = mez3(sub(plato, add(remo, [0, 0.35, 0])), add(v3(a.frente), [0, 0.6, 0], 1), qT); // la cuchara apunta al plato y, al señalar, hacia delante
    return {
      pose: { ...p0, manoD, manoI, cadera: add(p0.cadera, [0, 0.012 * V.resp, 0]) }, estilo: COCINERO.estilo,
      objetos: [{ tipo: "sarten", pos: v3(rD), rot: orientar(hacia, [0, 1, 0]) }, { tipo: "cuchara", pos: v3(rI), rot: orientar(dirC, v3(a.frente), true) }],
    };
  },
];

const grumete: Fn[] = [
  (f, o) => { // nervioso: manos juntas delante que se frotan; mira a un lado y a otro (cada ~70 f), el peso salta de pie a pie
    const sem = 41, V = vivo(f, sem), g = 0.08 + o.giro, T: Tiempos = { ant: 2, acc: 3, hold: 8, vuelta: 3, asiento: 6, a: 0.2, p: 0.15 };
    const { t, k } = ciclo(f, 14, 70, sem), q = gesto(t, T), lado = k % 2 ? -1 : 1;
    const C0: Cara = { ojos: "O", boca: "onda", ojosY: 0.02 }, C1: Cara = { ojos: "O", boca: "o", bocaAbre: 0.6, ojosY: 0.01, cejas: { ang: -0.12, alto: 0.07 } };
    const cara = q > 0.5 ? C1 : C0;
    const frota = Math.sin((TAU * f) / 9);
    const b: Base = { en: o.en, g, peso: -1, alto: 1.23, cad: [0.05 * V.peso - 0.02, 0], incl: [0.035 * V.bal + 0.03 * V.peso, 0.05 + 0.012 * V.resp], curva: [-0.03, 0.03],
      cabeza: { giro: g + 0.5 * lado * q, ladeo: ladeos(f, sem, -0.05) - 0.04 * lado * q, dy: -0.025 * q, gorroIncl: 0.1 * (gesto(t - LAG, T) - q) },
      cara: { ...cara, cierre: Math.max(cara.cierre ?? 0, parpadeos(f, sem)) }, poloD: dl(g, 1, -0.6, 0.2), poloI: dl(g, -1, -0.6, 0.2) };
    const p0 = plantar(b, [0, 0, 0], [0, 0, 0]), a = art(p0);
    const manoD = enTorso(a, 0.5 + 0.02 * frota, 0.07, 0.45, 0.03 * q), manoI = enTorso(a, 0.48 - 0.02 * frota, -0.07, 0.46, 0.03 * q);
    return { pose: { ...p0, manoD, manoI, cadera: add(p0.cadera, [0, 0.012 * V.resp + 0.03 * q, 0]) }, estilo: GRUMETE.estilo, objetos: [] };
  },
  (f, o) => { // se rasca la nuca con la derecha (rasca 3-4 f por pasada); cada ~110 f se encoge de hombros con las palmas fuera
    const sem = 42, V = vivo(f, sem), g = -0.2 + o.giro, T: Tiempos = { ant: 3, acc: 4, hold: 10, vuelta: 4, asiento: 6, a: 0.25, p: 0.15 };
    const { t } = ciclo(f, 36, 110, sem), q = gesto(t, T), rasca = 1 - cl(Math.abs(q) * 2);
    const C0: Cara = { ojos: "arco", boca: "sonrisa", bocaGiro: 0.12, ojosY: 0.02, cejas: { ang: -0.15, alto: 0.05 } }, C1: Cara = { ojos: "O", boca: "onda", ojosY: 0.02, cejas: { ang: -0.2, alto: 0.08 } };
    const tr = durGesto(T) - 10, cara = t >= 0 && t < tr ? cambioCara(C0, C1, t / 7) : cambioCara(C1, C0, t >= 0 ? (t - tr) / 8 : 1);
    const b: Base = { en: o.en, g, peso: 1, alto: 1.23, cad: [0.08 + 0.02 * V.peso, 0], incl: [0.03 * V.bal - 0.05 * rasca, 0.03 + 0.012 * V.resp], curva: [0.03, 0],
      cabeza: { giro: g * 0.5, ladeo: ladeos(f, sem, -0.08 * rasca) + 0.06 * q, dy: -0.04 * q, gorroIncl: 0.03 * Math.sin((TAU * (f - LAG)) / 7) * rasca },
      cara: { ...cara, cierre: Math.max(cara.cierre ?? 0, parpadeos(f, sem)) }, poloD: dl(g, 1, 0.2, -0.3), poloI: dl(g, -1, -0.3, -0.3) };
    const p0 = plantar(b, [0, 0, 0], [0, 0, 0]), a = art(p0);
    const nuca = enCabeza(a, 0.6, 0.14 + 0.035 * Math.sin((TAU * f) / 7), 0.05), palmaD = enTorso(a, 0.55, 0.62, 0.3), palmaI = enTorso(a, 0.55, -0.62, 0.3);
    const manoD = mez3(nuca, palmaD, cl(q, -0.2, 1.1)), manoI = mez3(add(enTorso(a, 0.22, -0.44, 0.04 + 0.03 * V.tarde.bal), [0, 0.008 * V.resp, 0]), palmaI, q);
    return { pose: { ...p0, manoD, manoI, cadera: add(p0.cadera, [0, 0.012 * V.resp + 0.04 * q, 0]) }, estilo: GRUMETE.estilo, objetos: [] };
  },
];

const vigia: Fn[] = [
  (f, o) => { // de perfil con el catalejo en el ojo: barre el horizonte despacio y cada ~120 f se para en seco («¡ahí!») y se asoma
    const sem = 51, V = vivo(f, sem), g = 1.25 + o.giro, T: Tiempos = { ant: 3, acc: 3, hold: 14, vuelta: 4, asiento: 6, a: 0.25, p: 0.15 };
    const { t } = ciclo(f, 48, 120, sem), q = gesto(t, T), barre = 0.07 * Math.sin((TAU * f) / 90) * (1 - cl(Math.abs(q) * 2));
    const C0: Cara = { ...VIGIA.cara, ojos: "raya", boca: "raya", bocaGiro: 0.05 }, C1: Cara = { ...VIGIA.cara, ojos: "raya", boca: "o", bocaAbre: 0.8, cejas: { ang: -0.2, alto: 0.08 } };
    const tr = durGesto(T) - 10, cara = t >= 0 && t < tr ? cambioCara(C0, C1, 0.68 + 0.32 * cl(t / 4)) : cambioCara(C1, C0, t >= 0 ? (t - tr) / 8 : 1);
    const cg = 0.32 + barre; // la cabeza mira 90° (de perfil) y el ojo libre queda en el borde de la cabeza
    const b: Base = { en: o.en, g, peso: 1, abre: 0.06, cad: [0.08 + 0.02 * V.peso, 0], incl: [0.025 * V.bal, 0.08 + 0.012 * V.resp + 0.08 * q], curva: [0, 0.05],
      cabeza: { giro: g + cg, ladeo: ladeos(f, sem, 0) * 0.5 - 0.5 * barre, dy: 0.01 * q, gorroIncl: 0.12 * (gesto(t - LAG, T) - q) },
      cara: { ...cara, cierre: 0 }, poloD: dl(g, 0.6, -1, 0), poloI: dl(g, -0.6, -1, 0), giroCuerpo: 0 };
    const p0 = plantar(b, [0, 0, 0], [0, 0, 0]), a = art(p0);
    const dCab = new THREE.Vector3(Math.sin(g + cg), 0.08 + 0.4 * barre, Math.cos(g + cg)).normalize(); // hacia dónde mira la cabeza
    const ojo = add(v3(a.cabeza), v3(dCab), 0.5), ojoY = add(ojo, [0, -0.02, 0]);
    const manoI = add(ojoY, v3(dCab), 0.2), manoD = add(ojoY, v3(dCab), 0.62);
    const r = resolver({ ...p0, manoD, manoI }, VISTA);
    return { pose: { ...p0, manoD, manoI, cadera: add(p0.cadera, [0, 0.012 * V.resp, 0]) }, estilo: VIGIA.estilo, objetos: [{ tipo: "catalejo", pos: v3(r.manoI), rot: orientar(v3(dCab), [0, 1, 0], true), esc: 0.9 }] };
  },
  (f, o) => { // mano izquierda de visera junto a la frente, catalejo colgando en la derecha; cada ~120 f se asoma hacia delante (2 f) y vuelve pasándose
    const sem = 52, V = vivo(f, sem), g = -0.3 + o.giro, T: Tiempos = { ant: 3, acc: 2, hold: 8, vuelta: 4, asiento: 6, a: 0.22, p: 0.3 };
    const { t } = ciclo(f, 28, 120, sem), q = gesto(t, T), qT = gesto(t - LAG, T);
    const C0: Cara = { ...VIGIA.cara, parpado: 0.45, boca: "raya", cejas: { ang: -0.12, alto: -0.02 } }, C1: Cara = { ...VIGIA.cara, parpado: 0.3, boca: "mueca", cejas: { ang: -0.25, alto: -0.04 } };
    const cara = q > 0.4 ? C1 : C0;
    const b: Base = { en: o.en, g, peso: -1, abre: 0.08, cad: [-0.08 + 0.02 * V.peso, 0.04 * q], incl: [0.025 * V.bal, 0.05 + 0.012 * V.resp + 0.26 * q], curva: [0, 0.04 + 0.05 * q],
      cabeza: { giro: g * 0.6 - 0.1, ladeo: ladeos(f, sem, 0.03), dy: -0.05 * Math.max(0, -q), gorroIncl: 0.16 * (q - qT) },
      cara: { ...cara, cierre: Math.max(cara.cierre ?? 0, parpadeos(f, sem)) }, poloD: dl(g, 1, -0.5, -0.3), poloI: dl(g, -1, 0.2, 0.2) };
    const p0 = plantar(b, [0, 0, 0], [0, 0, 0]), a = art(p0);
    const manoI = enCabeza(a, -0.68, 0.14, 0.3), manoD = add(enTorso(a, 0.22, 0.46, 0.0 + 0.03 * V.tarde.bal), [0, 0.008 * V.resp, 0]);
    const r = resolver({ ...p0, manoD, manoI }, VISTA).manoD;
    const dir = add(add([0, -1, 0], v3(a.frente), 0.25 + 0.6 * (qT - q)), v3(a.derecha), 0.1);
    return { pose: { ...p0, manoD, manoI, cadera: add(p0.cadera, [0, 0.012 * V.resp, 0]) }, estilo: VIGIA.estilo, objetos: [{ tipo: "catalejo", pos: v3(r), rot: orientar(dir, v3(a.frente), true), esc: 0.9 }] };
  },
];

const enemigo: Fn[] = [
  (f, o) => { // manos a la espalda y pecho fuera; cada ~130 f alza la barbilla con los ojos cerrados («hmph») y luego mira por encima de la nariz
    const sem = 61, V = vivo(f, sem), g = -0.2 + o.giro, T: Tiempos = { ant: 3, acc: 4, hold: 16, vuelta: 4, asiento: 6, a: 0.25, p: 0.15 };
    const { t } = ciclo(f, 24, 130, sem), q = gesto(t, T), qT = gesto(t - LAG, T);
    const C0 = ENEMIGO.cara, C1: Cara = { ...ENEMIGO.cara, ojos: "raya", boca: "mueca", bocaGiro: -0.15, cejas: { ang: 0.12, alto: 0.06 } };
    const tr = durGesto(T) - 10, cara = t >= 0 && t < tr ? cambioCara(C0, C1, t / 6) : cambioCara(C1, C0, t >= 0 ? (t - tr) / 8 : 1);
    const b: Base = { en: o.en, g, peso: -1, cad: [-0.08 + 0.02 * V.peso, 0], incl: [0.025 * V.bal, -0.09 + 0.012 * V.resp - 0.07 * q], curva: [0, 0.06],
      cabeza: { giro: g * 0.4 - 0.12 * q, ladeo: ladeos(f, sem, 0.06) + 0.06 * q, dy: 0.02 * q, gorroIncl: 0.14 * (q - qT) - 0.05 * q },
      cara: { ...cara, cierre: Math.max(cara.cierre ?? 0, parpadeos(f, sem)) }, poloD: dl(g, 1, -0.3, 0), poloI: dl(g, -1, -0.3, 0) };
    const p0 = plantar(b, [0, 0, 0], [0, 0, 0]), a = art(p0);
    const manoD = enTorso(a, 0.42, 0.14, -0.46), manoI = enTorso(a, 0.44, -0.12, -0.46);
    return { pose: { ...p0, manoD, manoI, cadera: add(p0.cadera, [0, 0.012 * V.resp + 0.015 * q, 0]) }, estilo: ENEMIGO.estilo, objetos: [] };
  },
  (f, o) => { // golpecitos del catalejo en la palma izquierda (cada 16 f); cada ~140 f lo alza y señala al frente, despectivo
    const sem = 62, V = vivo(f, sem), g = 0.2 + o.giro, T: Tiempos = { ant: 3, acc: 5, hold: 16, vuelta: 4, asiento: 6, a: 0.3, p: 0.15 };
    const { t } = ciclo(f, 44, 140, sem), q = gesto(t, T), qT = gesto(t - LAG, T), golpe = (1 - cl(Math.abs(q) * 2)) * Math.pow(Math.max(0, Math.sin((TAU * f) / 16)), 3);
    const C0: Cara = { ...ENEMIGO.cara, boca: "raya", bocaGiro: -0.1 }, C1: Cara = { ...ENEMIGO.cara, boca: "dientes", bocaGiro: -0.16, parpado: 0.35, cejas: { ang: -0.2, alto: -0.01 } };
    const tr = durGesto(T) - 10, cara = t >= 0 && t < tr ? cambioCara(C0, C1, t / 8) : cambioCara(C1, C0, t >= 0 ? (t - tr) / 8 : 1);
    const b: Base = { en: o.en, g, peso: 1, cad: [0.08 + 0.02 * V.peso, 0], incl: [0.025 * V.bal, -0.05 + 0.012 * V.resp + 0.05 * q], curva: [0, 0.04],
      cabeza: { giro: g * 0.5 - 0.1 * q, ladeo: ladeos(f, sem, -0.04) - 0.02 * golpe, dy: -0.01 * golpe, gorroIncl: 0.1 * (q - qT) },
      cara: { ...cara, cierre: Math.max(cara.cierre ?? 0, parpadeos(f, sem)) }, poloD: dl(g, 1, -0.6, 0), poloI: dl(g, -1, -0.6, 0) };
    const p0 = plantar(b, [0, 0, 0], [0, 0, 0]), a = art(p0);
    const palma = enTorso(a, 0.52, -0.16, 0.48), reposoD = enTorso(a, 0.45, 0.3, 0.42, 0.12 * golpe), senala = enTorso(a, 1.3, 0.62, 0.62);
    const manoD = mez3(reposoD, senala, q), manoI = mez3(palma, enTorso(a, 0.3, -0.42, 0.04), cl(q));
    const r = resolver({ ...p0, manoD, manoI }, VISTA).manoD;
    const dir = mez3(sub(palma, v3(r)), add(v3(a.frente), [0, 0.25, 0]), cl(qT, -0.2, 1.1)); // el catalejo apunta a la palma y, al señalar, al frente
    return { pose: { ...p0, manoD, manoI, cadera: add(p0.cadera, [0, 0.012 * V.resp, 0]) }, estilo: ENEMIGO.estilo, objetos: [{ tipo: "catalejo", pos: v3(r), rot: orientar(dir, [0, 1, 0], true), esc: 0.9 }] };
  },
];

const TABLA: Record<string, Fn[]> = { capitan, espadachin, cocinero, grumete, vigia, enemigo };

/** Reposo n del personaje `quien` en el fotograma f (f0 = arranque del tramo; en/giro = sitio y giro extra). Función pura. */
export function reposo(quien: string, n: number, f: number, o: OpReposo = {}): SalidaReposo {
  const lista = TABLA[quien]; if (!lista) throw new Error(`reposo: no hay personaje «${quien}»`);
  return lista[Math.min(lista.length - 1, Math.max(0, n))](f - (o.f0 ?? 0), { ...o, en: o.en ?? [0, 0], giro: o.giro ?? 0 });
}
export const personajeDe = (quien: string) => PERS[quien];
