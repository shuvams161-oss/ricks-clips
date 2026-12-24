// «Piratas» — TRAMO T1 (f0-231, frases 1-2: el gancho y la burla). PILOTO del vídeo. PUESTA §2 filas 1-2.
//  · F0 ya ocurre: el capitán tiene el barril RUM volcado sobre la borda de babor y lo sacude (gluglú); el chorro ámbar cae al mar con salpicadura, espuma y peces que asoman.
//  · «last» (f32): el espadachín y el cocinero anticipan (cogen aire) y se llevan las manos a la cabeza; en f56-68 se vienen abajo (rodillas, cabeza gacha, lloran).
//  · El grumete le tira de la manga al capitán a tirones; en «hunted» se encoge del susto y tira más fuerte.
//  · «hunted» (f98): el navío abre una porta y dispara el cañonazo de aviso: fogonazo, humo y columna de agua delante de nuestra proa.
//  · Frase 2: el capitán enemigo se asoma, apoya el pie en la borda (f122-132), dice la burla (boca por sílaba), señala en «running» (f128) y en «drink» (f176)
//    se dobla de risa con palmada en la rodilla; su gente se ríe dándose codazos. La tapa de una porta bate en «buying». El nuestro, a lo lejos, sigue sacudiendo.
// Tiempos sin comprimir (FICHA §10-§11): anticipación 3-4 f, acción 4-7 f, sostener ≥ 6 f, vuelta 4 f pasándose y asiento 6 f; la cara cambia sobre la palabra
// cada ~1 s; pies clavados; lo que cuelga (espadas, sombrero, tricornio) llega 2,5 f tarde.
import * as THREE from "three";
import type { Tramo, EscenaPI } from "./PiratasShort";
import { matBalandra, matNavio } from "./PiratasShort";
import { CAPITAN, ESPADACHIN, COCINERO, GRUMETE, VIGIA, ENEMIGO } from "./reparto3";
import { reposo, type ObjetoMano } from "./poses3";
import { hablar } from "../../kit/muneco3/movimiento";
import { MED, type Cara, type Pie, type Pose3, type V3 } from "../../kit/muneco3/esqueleto";
import type { Estilo3 } from "../../kit/muneco3/construir";
import { plantar, vivo, ladeos, caraEn, gesto, fase, ciclo, art, enTorso, enCabeza, add, sub, v3, mez, mez3, cl, dl, orientarY, TAU, LAG, salida, pista, latido, cadena, vida, gestoRC, frena, palabrasVoz, bocaVoz } from "./anim3";
import { PAL, T1P, T1F, ENEMIGO_EN, TRIP_EN, BANQUETA, ESCALON, AVISO, AVISO_AGUA, COFA_Y, ejeNav, type V3 as PV3 } from "./plan";
import { ESCALA_D } from "./luces";
import type { Barco } from "./barco";
import { apoyarBarril, agarreBarril, huecoBarrilRegala, cimaRegala, R_MANO, type Contacto } from "./contactos";

const D = 1 / ESCALA_D;   // metros → D
const suaveG = (x: number) => { const t = cl(x); return t * t * (3 - 2 * t); };
const md = (p: V3 | PV3): V3 => [p[0] * D, p[1] * D, p[2] * D];

// ================= el barril y el chorro (cubierta local de la balandra, m) =================
/** la balandra del fotograma (para medir la regala); la pone `pon` (y el auditor, que llama a pon) */
let BAR: Barco | null = null, NAV: Barco | null = null;
/** centro de la mano-bola APOYADA en la cima de la regala del navío a la altura x (D del muñeco en la banqueta), medida en la malla (contactos.ts) */
function regalaNavD(xD: number): V3 { const dy = BANQUETA.alto * D; if (!NAV) return [xD, 1.18, 6.32 * D]; const cr = cimaRegala(NAV, xD * ESCALA_D, 1);
  return [xD, (cr.y + R_MANO + 0.002) * D - dy, cr.z * D]; }
/** (vuelta 2, arreglo 3) el barril, en la regala JUSTO DELANTE del capitán (+5 cm a proa) en todo lo que se ve de T1: desde la cámara de proa queda a su lado
 *  y por debajo de la cara, con las dos manos encima a la vista; fuera de cuadro (f122-200, plano del navío) se corre a +0,4 m, donde lo recoge T2 */
export const barrilX = (f: number) => 0.05 + 0.35 * THREE.MathUtils.smoothstep(f, 125, 200);
const LADEO_CAP = 0;
/** dónde agarra cada mano (como RicksClips): la izquierda en el aro de arriba de la base, la derecha por debajo de la base; las dos por el lado de proa (a la vista) */
export const AGARRE = { D: { t: -0.3, x: 0.5, up: -0.87 }, I: { t: -0.37, x: 0.75, up: 0.62 } };
/** (usuario, 6-dic: «se mete en el barril») el capitán, 35 cm por DENTRO de su puesto en lo que se ve de T1: empuja el barril desde detrás con los brazos
 *  estirados, el barril delante con ≥ 3 cm de aire a la cara, el cuerpo y el sombrero; fuera de cuadro (f125-200) vuelve a T1P.capitan, donde lo recoge T2 */
export const capAtras = (f: number) => -0.305 * (1 - THREE.MathUtils.smoothstep(f, 125, 200));
const H = 0.75, EJE0 = new THREE.Vector3(0, -0.5, 0.866);   // volcado 20° por debajo de la horizontal, hacia fuera (+z)
/** gluglú POSE A POSE: cada 30 f levanta el culo del barril (anticipa 4 f), lo vuelca de golpe (5 f; llega en f = 8 + 30k), sostiene 8 f arrastrando y vuelve en 11 f. −0,35…1 */
export const gluglu = (f: number) => pista((((f + 1) % 30) + 30) % 30, 0, [[9, 1, { d: 5, fa: 4, ant: 0.35, llega: 0.92 }], [28, 0, { d: 11, fa: 0, ant: 0, llega: 1 }]]);
/** barril en el fotograma f: centro apoyado en la regala, eje (base → boca) con el gluglú (sacudidas de 16 f) y un vaivén lateral */
export function barrilEn(f: number) {
  const sac = gluglu(f), lat = gluglu(f - 3);   // (ANIMACION_RC §2.1) a golpes, no en seno; el vaivén lateral llega 3 f tarde
  const ang = THREE.MathUtils.degToRad(20 + 5 * sac), yaw = 0.04 * lat;
  const eje = new THREE.Vector3(Math.sin(yaw) * Math.cos(ang), -Math.sin(ang), Math.cos(yaw) * Math.cos(ang)).normalize();
  // (revisión de Fable) a la izquierda del capitán (+x) y a la altura del pecho, apoyado en la regala: la cara queda libre de sombrero a barbilla
  const centro = new THREE.Vector3(T1P.capitan[0] + barrilX(f), 1.1, 2.36 + 0.01 * lat);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), eje).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.1));   // (vuelta 2) «RUM» de cara a la cámara de proa
  if (BAR) apoyarBarril({ centro, eje }, BAR, 1);   // (6-dic, contactos medidos) descansa en el pasamanos de la regala MEDIDO, a 3 mm
  return { centro, eje, q, boca: centro.clone().addScaledVector(eje, H / 2 - 0.02), base: centro.clone().addScaledVector(eje, -H / 2), sac };
}
/** puntos de agarre (m): derecha bajo el culo del barril (lo levanta), izquierda encima del vientre */
function agarres(b: ReturnType<typeof barrilEn>) {
  const x = new THREE.Vector3(1, 0, 0), up = new THREE.Vector3().crossVectors(b.eje, x).normalize();   // «arriba» del barril tumbado
  // (revisión) las dos manos a la vista desde delante: la derecha en el costado cercano (−x, hacia el capitán), la izquierda encima del vientre
  // (vuelta 2 + contactos medidos) manos-bola APOYADAS en la duela (hueco 2 mm, contactos.ts): la derecha en el costado que da al capitán,
  // la izquierda encima del vientre, hacia proa (las dos a la vista desde la cámara de proa)
  const D_ = agarreBarril(b, AGARRE.D.t, x.clone().multiplyScalar(AGARRE.D.x).addScaledVector(up, AGARRE.D.up));
  const I_ = agarreBarril(b, AGARRE.I.t, x.clone().multiplyScalar(AGARRE.I.x).addScaledVector(up, AGARRE.I.up));
  return { D: v3(D_), I: v3(I_) };
}
/** el chorro: parábola desde la boca (velocidad 1,1 m/s por el eje + gluglú) hasta el agua, en mundo */
function chorroMundo(E: EscenaPI, f: number) {
  const b = barrilEn(f), M = matBalandra(E.mar, f), cub = new THREE.Matrix4().makeTranslation(0, E.barco.o.puntal, 0), W = M.clone().multiply(cub);
  const p0 = b.boca.clone().applyMatrix4(W), v = b.eje.clone().transformDirection(W).multiplyScalar(1.5 + 0.4 * Math.max(0, b.sac));   // (vuelta 2) más arco: cae lejos del casco, contra el mar
  const pts: THREE.Vector3[] = []; let fin = p0.clone();
  for (let i = 0; i < 40; i++) { const t = i * 0.025, p = new THREE.Vector3(p0.x + v.x * t, p0.y + v.y * t - 4.9 * t * t, p0.z + v.z * t);
    p.x += 0.012 * Math.sin(f * 0.9 + i * 0.7); p.z += 0.012 * Math.cos(f * 0.8 + i * 0.6); pts.push(p); fin = p; if (p.y < E.mar.altura(p.x, p.z, 3 + f / 30)) break; }
  return { pts, p0, fin };
}

/** (gancho, 6-dic) el lamento de la tripulación cae 8 f antes de «last» (sobre «crew's»): la cámara está con sus caras de f22 a f35 */
const LAM = 13;   // (7-dic, voz v2) «last» cae en el 21 de escena: el horror de la tripulación llega con la cámara que se abre
/** (gancho) CARAS A CÁMARA en el plano de la tripulación: la cabeza gira hacia el objetivo (≤ 1,2 rad) de f17 a f36 y vuelve al barril */
const aCam = (f: number, d = 0) => pista(f, 0, [[14 + d, 1, { d: 5, fa: 0, ant: 0 }], [42 + d, 0, { d: 9, fa: 0, ant: 0 }]]);
const giroACam = (en: [number, number], g: number, camD: V3) => { let a = Math.atan2(camD[0] - en[0], camD[2] - en[1]) - g; a = Math.atan2(Math.sin(a), Math.cos(a)); return Math.max(-1.2, Math.min(1.2, a)); };
// ================= caras =================
const CC = CAPITAN.cara;
const CAP_C: Record<string, Cara> = {
  chulo: CC, gancho: { ojos: "luna", parpado: 0.9, boca: "dientes", bocaEsc: 1.2, bocaAbre: 0.8, bocaGiro: -0.06, cejas: { ang: -0.12, alto: 0.09 }, ojosY: 0.035 }, gusto: { ojos: "arco", boca: "sonrisa", bocaGiro: -0.08, cejas: { ang: 0.1, alto: 0.07 }, ojosY: 0.035 },
  silba: { ojos: "arco", boca: "o", bocaAbre: 0.55, bocaX: 0.04, cejas: { ang: 0.16, alto: 0.08 }, ojosY: 0.035 },
  mira: { ojos: "luna", parpado: 0.55, boca: "raya", bocaGiro: -0.12, cejas: { ang: -0.1, alto: 0 }, ojosY: 0.035 },
  pasa: { ojos: "luna", parpado: 0.78, boca: "mueca", bocaGiro: 0.16, cejas: { ang: 0.22, alto: 0.09 }, ojosY: 0.035 },
};
const horror = (base: Cara): Cara => ({ ...base, ojos: "O", parpado: 0, boca: "o", bocaAbre: 1, bocaEsc: 1.15, cejas: { ang: 0.32, alto: 0.12 } });
const pena = (base: Cara): Cara => ({ ...base, ojos: "luna", parpado: 0.85, boca: "onda", bocaAbre: 0.4, bocaGiro: 0, cejas: { ang: 0.38, alto: 0.04 } });

// (7-dic, cañonazo de aviso) el IMPACTO de f109 (canonazo.ts): los cuatro se encogen EN CADENA (ANIMACION_RC §2.8: +0, +2, +3 y +5 f), sostienen
// temblando a golpes de 3 f y vuelven con frenada larga.
const impacto = (f: number, d = 0) => { const g = gestoRC(f - (105 + d), { ant: 3, acc: 4, hold: 8, vuelta: 8, asiento: 8, a: 0.2, p: 0.06 }); return g + 0.05 * latido(f, 112 + d, 3, 3, { sube: 1, baja: 2 }) * Math.max(0, g); };
/** el rocío del impacto le levanta el sombrero al capitán ~11 cm (0,22 D) en f110-124, girando, y vuelve a su sitio (sin soltarlo del muñeco) */
const saltoSombrero = (f: number) => { const u = (f - 110) / 14; if (u <= 0 || u >= 1) return { y: 0, incl: 0 }; return { y: 0.22 * Math.sin(Math.PI * u) * (1 - 0.25 * u), incl: 0.75 * Math.sin(2 * Math.PI * u) * (1 - u) }; };

// ================= capitán (balandra) =================
/** el cuerpo del capitán mientras vierte (lo usan T1 y capitanVierte de T2-T3: una sola fuente). Pose a pose con el gluglú: la cabeza va 2 f antes, el sombrero 3 f después. */
export function cuerpoCapitan(f: number) {
  const sem = 11, V = vida(f, sem), C = cadena(f), s = gluglu(C.tro), sC = gluglu(C.cab), sT = gluglu(C.cue);
  return { V, s, sC, sT, alto: 1.2 - 0.025 * s + V.dy, cad: [0.5 * V.cad + LADEO_CAP, 0.12 + 0.012 * s] as [number, number], incl: [V.incl[0], 0.06 + 0.02 * s + V.incl[1]] as [number, number],
    giroCuerpo: 0.07 * s, ladeo: ladeos(f, sem, -0.05) + 0.02 * sC + 0.6 * V.ladeo, dy: -0.012 * sC, gorroIncl: 0.1 * (sT - s) };
}
/** que las DOS manos lleguen al barril: si un hombro queda lejos, la cadera se acerca lo que falte con los pies clavados (lo mismo que Piratas2.alcanzar) */
function llegar(pose: Pose3, camD: V3): Pose3 {
  const L = (MED.brazo + MED.antebrazo) * 0.965; let p = pose;
  for (let it = 0; it < 5; it++) { const a = art(p, sub(camD, p.cadera)); let dx = 0, dy = 0, dz = 0;
    for (const [m, h] of [[p.manoD, a.hombroD], [p.manoI, a.hombroI]] as [V3, THREE.Vector3][]) { const v = new THREE.Vector3(m[0] - h.x, m[1] - h.y, m[2] - h.z), d = v.length(); if (d > L) { const k = (d - L) / d; dx += v.x * k; dy += v.y * k; dz += v.z * k; } }
    if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) < 1e-4) break; p = { ...p, cadera: [p.cadera[0] + dx, p.cadera[1] + Math.min(0, dy), p.cadera[2] + dz] }; }
  return p;
}
function capitan(f: number, camD: V3) {
  const sem = 11, en: [number, number] = [T1P.capitan[0] * D, (T1P.capitan[1] + capAtras(f)) * D], g = 0.12;
  const b = barrilEn(f), gr = agarres(b), K = cuerpoCapitan(f);
  const cara = caraEn(f, [[0, CAP_C.gancho], [T1F.last, CAP_C.gusto], [62, CAP_C.silba], [T1F.warship + 2, CAP_C.mira], [T1F.hunted + 2, CAP_C.pasa], [111, { ...CAP_C.pasa, ojos: "raya", boca: "mueca", bocaGiro: 0.22, cejas: { ang: -0.18, alto: 0.02 } }], [132, CAP_C.chulo], [176, CAP_C.gusto], [206, CAP_C.silba]], 9, sem);
  const respingo = gestoRC(f - (T1F.hunted - 3), { ant: 3, acc: 4, hold: 6, vuelta: 6, asiento: 8, a: 0.25, p: 0.08 });   // ni se inmuta: solo alza la ceja y un respingo de hombros
  const compas = latido(f, 63, 11, 2, { sube: 3, baja: 6 });   // silba: la cabeza marca dos compases
  const reojo = pista(f + 2, 0, [[T1F.warship + 4, 1, { d: 6 }], [T1F.hunted + 14, 0, { d: 8 }]]);   // «warship»: mira de reojo al navío (la cabeza gira, el cuerpo no)
  const imp = impacto(f), som = saltoSombrero(f);   // el rocío: se encoge un poco (las manos siguen en el barril) y se le levanta el sombrero
  const pose = llegar(plantar({ en, g, peso: 1, abre: 0.12, alto: K.alto - 0.025 * imp, cad: K.cad, incl: K.incl, giroCuerpo: K.giroCuerpo,
    curva: [0.02, 0.05], cabeza: { giro: mez(0.12 + 0.05 * respingo - 0.22 * reojo, giroACam(en, g, camD), pista(f, 1, [[25, 0, { d: 9, fa: 0, ant: 0 }]])),   // (gancho) f0-16: la cara a cámara
      ladeo: K.ladeo - 0.04 * imp + 0.07 * compas, dy: K.dy + 0.02 * respingo - 0.04 * imp + 0.012 * compas, gorroIncl: K.gorroIncl + som.incl, gorroY: 0.01 * respingo + som.y },
    cara, poloD: dl(g, 0.6, -0.8, 0.2), poloI: dl(g, -1.0, -0.4, -0.2) }, md(gr.D), md(gr.I)), camD);
  return { pose, a: art(pose, sub(camD, pose.cadera)) };
}

// ================= grumete (balandra): le tira de la manga =================
function grumete(f: number, codoCap: V3, camD: V3) {
  const sem = 51, V = vida(f, sem), en: [number, number] = [T1P.grumete[0] * D, T1P.grumete[1] * D], g = 0.75;
  // tirones pose a pose: tandas de 3 (9 f cada uno: tira en 3 f, suelta en 5) con pausa en la que le mira a la cara; desde «hunted», 4 más fuertes y seguidos (7 f)
  const H = f >= T1F.hunted, per = H ? 7 : 9, n = H ? 4 : 3, { t } = ciclo(f, 10, H ? 30 : 36, sem);
  const tr = (x: number) => (x >= 0 ? latido(x, 0, per, n, { sube: 3, baja: per - 4 }) * (H ? 1.5 : 1) : 0), tir = tr(t), tirT = tr(t - 1), tirC = tr(t - 2);   // la mano manda; el tronco 1 f y la cabeza 2 f después
  const pide = t >= per * n ? frena((t - per * n) / 5) : t >= 0 && t < 4 ? 1 - frena(t / 4) : t < 0 ? 1 : 0;   // entre tandas: alza la cara hacia el capitán
  const susto = gestoRC(f - (T1F.hunted - 1), { ant: 2, acc: 4, hold: 8, vuelta: 7, asiento: 8, a: 0.1, p: 0.06 }) + 0.8 * impacto(f, 2);
  const oidos = pista(f, 0, [[98, 1, { d: 4, fa: 2 }], [119, 0, { d: 7, fa: 0, ant: 0 }]]);   // (7-dic) ve la mecha y se tapa los oídos hasta que pasa el golpe
  const C0: Cara = { ...GRUMETE.cara, boca: "onda", bocaAbre: 0.3, cejas: { ang: 0.3, alto: 0.06 } };
  const cara = caraEn(f, [[0, C0], [LAM, { ...C0, ojos: "O", boca: "o", bocaAbre: 0.7 }], [70, { ...C0, ojos: "luna", parpado: 0.4, boca: "onda" }], [T1F.hunted + 1, horror(GRUMETE.cara)], [140, C0], [190, { ...C0, ojos: "luna", parpado: 0.6, boca: "mueca" }]], 9, sem);
  const pose0 = plantar({ en, g, peso: -1, abre: 0.08, alto: 1.21 - 0.12 * susto + V.dy - 0.02 * tirT, cad: [0.4 * V.cad, -0.07 * tirT], incl: [V.incl[0], -0.1 * tirT + 0.05 - 0.06 * susto + V.incl[1]], curva: [0, -0.03 * tirT], giroCuerpo: -0.12 * tirT,
    cabeza: { giro: mez(0.3 - 0.18 * pide, giroACam(en, g, camD), aCam(f, 1)), ladeo: ladeos(f, sem, 0.06) - 0.06 * tirC + 0.05 * pide, dy: -0.04 * susto + 0.025 * pide }, cara, poloD: dl(g, 0.9, -0.4, -0.3), poloI: dl(g, -0.9, -0.4, -0.3) }, [0, 0, 0], [0, 0, 0]);
  const a = art(pose0, sub(camD, pose0.cadera));
  // la mano derecha agarra la manga (codo del capitán) y tira hacia él; la izquierda se encoge al pecho
  const haciaMi = sub(enTorso(a, 0.8, 0.2, 0.3), codoCap), manoD0 = add(codoCap, haciaMi, 0.13 * tir), manoI0 = add(enTorso(a, 0.85, -0.1, 0.42), [0, 0.1 * susto + 0.03 * tirC, 0]);
  const oreja = (lado: number) => enCabeza(a, 0.6 * lado, 0.02, 0.02), manoD = mez3(manoD0, oreja(1), oidos), manoI = mez3(manoI0, oreja(-1), oidos);
  return { ...pose0, manoD, manoI };
}

// ================= espadachín y cocinero (balandra): manos a la cabeza en «last» y se vienen abajo =================
function lamento(f: number, quien: "espadachin" | "cocinero", camD: V3): { pose: Pose3; estilo: Estilo3 } {
  const E = quien === "espadachin", P = E ? ESPADACHIN : COCINERO, sem = E ? 21 : 31, V = vida(f, sem), C = cadena(f), pos = E ? T1P.espadachin : T1P.cocinero, en: [number, number] = [pos[0] * D, pos[1] * D];
  const g = E ? 0.05 : 0.1, d = E ? 0 : 4, L = LAM + d;                       // el cocinero reacciona 4 f después (cadena)
  const aire = pista(f, 0, [[L - 1, 1, { d: 5, fa: 0, ant: 0 }], [L + 6, 0, { d: 6, fa: 0, ant: 0, llega: 1 }]]);   // coge aire: sube y se echa atrás (es la anticipación)
  const arr = (x: number) => pista(x, 0, [[L + 5, 1, { d: 6, fa: 0, ant: 0, pasa: 0.07, as: 9 }]]);                  // las manos a la cabeza: llegan en «last» + 5 pasándose un poco
  const arriba = arr(C.bra), arribaT = arr(C.tro);
  const ca = (x: number) => pista(x, 0, [[70 + d, 1, { d: 11, fa: 4, ant: 0.08 }]]);                                // se viene abajo: la cabeza primero, lo que cuelga después
  const cae = ca(C.tro), caeC = ca(C.cab), cuelga = ca(C.cue);
  const hipo = cae * latido(f, 73 + d, E ? 13 : 15, 0, { sube: 2, baja: 7 });                                        // sollozo a golpes (hombros arriba 2 f, abajo 7 f)
  const tiembla = arriba * (1 - cae) * Math.sin(f * 2.3) * 0.012;
  // el cañonazo: respingo y se encogen en cadena (espadachín +3 f, cocinero +5 f)
  const encoge = Math.max(0, gestoRC(f - (T1F.hunted + (E ? 1 : 4)), { ant: 2, acc: 4, hold: 5, vuelta: 6, asiento: 8, a: 0.15, p: 0.06 })) + impacto(f, E ? 3 : 5);
  const cara = caraEn(f, [[0, { ...P.cara, cejas: { ang: 0.12, alto: 0.03 } }], [L, horror(P.cara)], [62 + d, pena(P.cara)], [95 + d, { ...pena(P.cara), ojos: "raya", boca: "onda", bocaAbre: 0.7 }],
    [T1F.hunted + 2, horror(P.cara)], [126, pena(P.cara)], [170, { ...pena(P.cara), ojos: "raya" }]], 9, sem);
  const pose0 = plantar({ en, g, peso: E ? -1 : 1, abre: 0.1, alto: 1.21 + 0.03 * aire - (E ? 0.32 : 0.26) * cae - 0.1 * encoge + V.dy + 0.012 * hipo, cad: [0.5 * V.cad, -0.06 * aire + 0.08 * cae],
    incl: [V.incl[0] + tiembla, -0.08 * aire + 0.05 * arribaT * (1 - cae) + 0.22 * cae + 0.035 * hipo - 0.12 * encoge + V.incl[1]], curva: [0, 0.04 * cae], giroCuerpo: (E ? 0.28 : -0.24) * arribaT * (1 - 0.6 * cae) * (1 - aCam(f)) + 0.3 * aCam(f),
    cabeza: { giro: mez(E ? 0.35 : -0.1, giroACam(en, g, camD), aCam(f, d / 2)), ladeo: ladeos(f, sem, 0.03) + 0.07 * caeC + V.ladeo, dy: 0.04 * aire - 0.07 * caeC - 0.02 * hipo - 0.05 * encoge }, cara,
    poloD: dl(g, 1, 0.2, 0.1), poloI: dl(g, -1, 0.2, 0.1) }, [0, 0, 0], [0, 0, 0]);
  const a = art(pose0, sub(camD, pose0.cadera));
  const caida = (lado: number) => enTorso(a, 0.35, 0.45 * lado, 0.06);                                     // brazos colgando antes
  // (animador jefe) las manos van a los lados de la cabeza EN PANTALLA (eje perpendicular a la cámara), no en el eje del cuerpo: antes una quedaba detrás de la
  // cabeza y la otra dentro, y el gesto no se leía. Un poco hacia la cámara para que se pinten por delante del borde; al caer, a las mejillas.
  const hc = v3(a.cabeza), tc = new THREE.Vector3(camD[0] - hc[0], 0, camD[2] - hc[2]).normalize(), lat: V3 = [tc.z, 0, -tc.x], sD = (a.hombroD.x - hc[0]) * lat[0] + (a.hombroD.z - hc[2]) * lat[2] >= 0 ? 1 : -1;
  const cabeza = (lado: number) => add(add(add(hc, lat, (0.6 - 0.14 * cae) * lado * sD), [tc.x, 0, tc.z], 0.14 + 0.1 * cae), [0, 0.16 - 0.24 * cae + 0.012 * hipo, 0]);
  const manoD = mez3(caida(1), cabeza(1), arriba), manoI = mez3(caida(-1), cabeza(-1), arr(C.bra - 1));
  let est = P.estilo; if (E) est = { ...est, colgados: est.colgados?.map((c, i) => ({ ...c, el: c.el + 0.25 * (cuelga - cae) * (1 - 0.15 * i) - 0.1 * cuelga, az: (c.az ?? 0) + 0.2 * (cuelga - cae) })) };
  return { pose: { ...pose0, manoD, manoI }, estilo: est };
}

// ================= capitán enemigo (navío, sobre la banqueta) =================
const BURLA = palabrasVoz(120, 188);   // (7-dic) la burla con la voz v2, en fotogramas de escena
const EC = ENEMIGO.cara;
function enemigo(f: number, nosD: V3, camD: V3): { pose: Pose3; objetos: ObjetoMano[]; estilo: Estilo3 } {
  const sem = 61, V = vida(f, sem), C = cadena(f), en: [number, number] = [ENEMIGO_EN[0] * D, ENEMIGO_EN[1] * D], g = 0.55;
  // (ANIMACION_RC) pose a pose: se asoma (llega en f127), sube el pie (vuelo de 11 f), señala SOBRE «running», pincha en tres palabras, se dobla SOBRE «drink» + 8
  const asoma = pista(C.tro, 0, [[127, 1, { d: 7, fa: 3, ant: 0.1 }]]), asomaC = pista(C.cab, 0, [[127, 1, { d: 7, fa: 3, ant: 0.1 }]]), pie = frena((f - 121) / 11);
  const dob = (x: number) => pista(x, 0, [[T1F.drink + 8, 1, { d: 8, fa: 5, ant: 0.16 }]]), dobla = dob(C.tro), doblaC = dob(C.cab), dT = dob(C.cue);   // anticipa echándose atrás 5 f
  const atr = (x: number) => pista(x, 0, [[T1F.laughs + 6, 1, { d: 7, fa: 3 }], [233, 0, { d: 8, fa: 0, ant: 0 }]]), atras = atr(C.cab);                 // «laughs»: echa la cabeza atrás
  // carcajada a golpes: «ja» cada 7 f (sube 2 f, cae 5 f), cada vez un poco menos
  const ja = (x: number) => latido(x, T1F.drink + 8, 7, 0, { sube: 2, baja: 5, cae: 0.96 }), bota = dobla * ja(f), botaC = dobla * ja(f - 1), botaT = dobla * ja(f - 3);
  // pies: el izquierdo clavado; el derecho sube a la regala (vuelo de 11 f) y se queda clavado allí
  const sueloD: V3 = [en[0] - 0.25, 0.034, en[1] - 0.05], regala: V3 = [ESCALON.x * D, ESCALON.alto * D + 0.03, (ESCALON.z - 0.1) * D];   // sobre el cajón contra la borda
  const arco = Math.sin(Math.PI * pie) * 0.35, pD: V3 = [mez(sueloD[0], regala[0], pie), mez(sueloD[1], regala[1], pie) + arco, mez(sueloD[2], regala[2], pie)];
  const pieD: Pie = { p: pD, rumbo: g - 0.2, punta: 0.3 * pie }, pieI: Pie = { p: [en[0] + 0.3, 0.034, en[1] - 0.2], rumbo: g + 0.5 };
  // habla la burla (f123-184): boca por sílaba; la cara cambia en «running», «buying», «drink» y «laughs»
  const hab = (c: Cara): Cara => bocaVoz(f, BURLA, c, 1.15);
  const mofa: Cara = { ...EC, ojos: "luna", parpado: 0.3, boca: "dientes", bocaEsc: 1.2, cejas: { ang: -0.2, alto: 0.02 } };
  const pica: Cara = { ...EC, ojos: "luna", parpado: 0.65, boca: "dientes", bocaGiro: -0.18, cejas: { ang: 0.25, alto: 0.1 } };
  const risa = (abre: number): Cara => ({ ...EC, ojos: "arco", boca: "risa", bocaAbre: abre, bocaEsc: 1.25, cejas: { ang: 0.22, alto: 0.08 } });
  const cBase = caraEn(f, [[0, EC], [60, { ...EC, ojos: "luna", parpado: 0.6 }], [118, mofa], [T1F.running, pica], [144, mofa], [154, { ...mofa, ojos: "raya" }], [167, pica], [T1F.drink, risa(1)]], 9, sem);
  const cara = f < T1F.drink ? hab(cBase) : risa(0.6 + 0.4 * Math.min(1, ja(f) * 1.4));
  // señalar: el tronco gira hacia el gesto (la ropa resbala) y el brazo sale 2 f después; llega SOBRE «running» + 1 y sostiene arrastrando hasta «drink»
  const TS = { ant: 4, acc: 6, hold: 40, vuelta: 6, asiento: 8, a: 0.45, p: 0.06 }, q = gestoRC(C.bra - (T1F.running - 11), TS), qT = gestoRC(C.tro - (T1F.running - 11), TS), qC = gestoRC(C.cab - (T1F.running - 11), TS);
  const pin = (x: number) => [134, 154, 167].reduce((s, w) => s + latido(x, w - 2, 200, 1, { sube: 2, baja: 6 }), 0), pincha = pin(f), pinchaC = pin(f + 1);   // pincha con el dedo en «away», «buying» y «fish»
  const incF = 0.06 * asoma + 0.1 * pie + 0.52 * dobla - 0.3 * atras * Math.max(0, dobla) + 0.06 * bota + 0.03 * pincha + 0.04 * Math.max(0, qT);   // doblarse de risa: gag de 30° en 8 f
  const pose0 = plantar({ en, g, peso: -1, alto: 1.2 - 0.12 * Math.max(0, dobla) - 0.04 * bota + 0.5 * V.dy, cad: [0.5 * V.cad, 0.18 * asoma], incl: [V.incl[0] + 0.05 * Math.max(0, qT), incF + V.incl[1]], curva: [0, 0.06 * dobla],
    giroCuerpo: -0.32 * Math.max(-0.5, qT) * (1 - dobla) - 0.05 * pincha,
    cabeza: { giro: 0.15 + 0.12 * Math.max(0, qC) * (1 - doblaC), ladeo: ladeos(f, sem, -0.04) + 0.1 * botaC + V.ladeo - 0.05 * Math.max(0, qC), dy: -0.04 * doblaC + 0.05 * atras + 0.02 * asomaC - 0.025 * pinchaC + 0.02 * botaC,
      gorroIncl: 0.5 * (dT - dobla) - 0.15 * atras + 0.1 * (botaT - bota), gorroY: 0.03 * botaT },
    cara, pieD, pieI, poloRodD: dl(g, 0.3, 1.0, 0.8), poloRodI: dl(g, -0.6, 0, 1), poloD: dl(g, 1, -0.3, -0.3), poloI: dl(g, -1, -0.4, -0.3) }, [0, 0, 0], [0, 0, 0]);
  const a = art(pose0, sub(camD, pose0.cadera));
  // mano izquierda: el catalejo al ojo (vigila) → a la cadera al asomarse → a la barriga en la risa
  const ojo = enCabeza(a, -0.12, 0.08, 0.5), cadera = enTorso(a, 0.3, -0.44, 0.08), barriga = enTorso(a, 0.42, -0.12, 0.42);
  const manoI = mez3(mez3(ojo, cadera, pista(C.bra, 0, [[128, 1, { d: 7, fa: 2, ant: 0.08 }]])), barriga, dob(C.bra));
  // mano derecha: señala nuestra balandra en «running» (anticipa recogiendo el brazo), pincha en «away», «buying» y «fish»; en «drink» palmada en la rodilla de la regala
  // (6-dic) la balandra queda detrás de la cámara: el brazo se abre a su derecha y hacia abajo para que el gesto se LEA en pantalla (escorzo de frente no se entiende)
  const hombro = v3(a.hombroD), dirReal = new THREE.Vector3(...sub(nosD, hombro)).normalize(), dirNos = new THREE.Vector3(...sub(nosD, hombro)).normalize().multiplyScalar(0.55).addScaledVector(a.derecha, 0.85).add(new THREE.Vector3(0, 0.12, 0)).normalize();
  const apunta = add(hombro, [dirNos.x, dirNos.y, dirNos.z], 1.05), recoge = enTorso(a, 1.0, 0.3, -0.05, 0.1), reposoD = enTorso(a, 0.3, 0.44, 0.08);
  const señala = q >= 0 ? mez3(reposoD, add(apunta, [dirNos.x, dirNos.y, dirNos.z], 0.13 * pincha), cl(q)) : mez3(reposoD, recoge, -q / 0.45);
  // palmada en la rodilla: la mano sube (anticipa) y baja de golpe SOBRE «drink» + 8; luego palmea con cada «ja»
  const rodilla = add(v3(a.rodillaD), [0, 0.2 + 0.14 * botaC, 0.05]);
  const manoD = mez3(señala, rodilla, pista(f, 0, [[T1F.drink + 8, 1, { d: 6, fa: 4, ant: 0.12, llega: 0.96 }]]));
  // el catalejo en la mano izquierda: al ojo apunta hacia nosotros; luego cuelga hacia abajo (3 f tarde)
  const dirCat = mez3([dirReal.x, dirReal.y, dirReal.z], [0.15, -1, 0.25], cl(pista(C.cue, 0, [[128, 1, { d: 7, fa: 2, ant: 0 }]]) + dT));
  const pose: Pose3 = { ...pose0, manoD, manoI };
  return { pose, objetos: [{ tipo: "catalejo", pos: manoI, rot: orientarY(dirCat), esc: 0.9 }], estilo: ENEMIGO.estilo };
}

// ================= tripulación enemiga: 6 variantes del reparto (rayas marino o granate, pañuelos rojos) =================
const TRIP_EST: Estilo3[] = [
  { ...GRUMETE.estilo, rayaA: "#27409A", panuelo: "#C62B2B", lunar: "#FBE9E6", semilla: 701, ancho: 1.06 },
  { ...GRUMETE.estilo, rayaA: "#A32246", rayaB: "#F4ECE6", panuelo: "#27409A", lunar: "#EEF1FB", semilla: 702, ancho: 0.96 },
  { ...VIGIA.estilo, rayaA: "#27409A", panuelo: "#E0A52B", lunar: "#FFF6E2", semilla: 703, ancho: 1.12 },
  { ...GRUMETE.estilo, rayaA: "#2F3A6E", rayaB: "#EFE6DA", panuelo: "#B3262C", lunar: "#F8E8E4", semilla: 704 },
  { ...GRUMETE.estilo, rayaA: "#A32246", panuelo: "#1F7A4C", lunar: "#E8F6EE", semilla: 705, ancho: 1.02 },
  { ...VIGIA.estilo, rayaA: "#2F3A6E", panuelo: "#C62B2B", lunar: "#FBE9E6", semilla: 706, ancho: 0.98, marca: { t: "bigote" } },
];
const TRIP_CARA: Cara[] = [GRUMETE.cara, { ...COCINERO.cara, ojos: "luna", parpado: 0.5 }, VIGIA.cara, { ...ENEMIGO.cara, ojos: "O" }, ESPADACHIN.cara, { ...CAPITAN.cara, ojos: "luna", parpado: 0.4 }];
/** (revisión de Fable, arreglo 4) cada uno con su verbo, desfasados 3-6 f: 1 golpea la borda, 2 alza la jarra, 3 otea con el catalejo y lo baja para reírse; 0, 4 y 5 codazos */
type Trip = { pose: Pose3; objetos?: ObjetoMano[]; jarra?: { pos: V3; rot: V3 }; contactos: Contacto[] };
function tripulante(i: number, f: number, camD: V3, nosD: V3): Trip {
  const sem = 80 + i, V = vida(f, sem), C = cadena(f), en: [number, number] = [TRIP_EN[i][0] * D, TRIP_EN[i][1] * D], g = [0.35, -0.2, 0.45, -0.3, 0.2, 0.5][i], d = (i * 5) % 11;
  // (ANIMACION_RC §2.8) cada uno con su pista y su desfase: risita desde «running» + 10 + d, carcajada desde «drink» + 10 + 0,6 d; «ja» cada 7-9 f a golpes
  const ris = (x: number) => pista(x, 0, [[T1F.running + 10 + d, 1, { d: 6, fa: 3 }]]), car = (x: number) => pista(x, 0, [[T1F.drink + 10 + Math.round(d * 0.6), 1, { d: 8, fa: 4, ant: 0.15 }]]);
  const risita = ris(f), carc = car(C.tro), carcC = car(C.cab), perJ = 7 + (i % 3);
  const ja = (x: number) => latido(x, T1F.drink + 10 + Math.round(d * 0.6) + i, perJ, 0, { sube: 2, baja: perJ - 2, cae: 0.97 }), bota = carc * ja(f), botaC = carc * ja(f - 1);
  const sn = risita * (1 - carc) * latido(f, T1F.running + 10 + d, 10 + (i % 2), 0, { sube: 2, baja: 6 });
  // codazo al de al lado: cada uno a su tiempo, a partir de «drink»
  const vecino = i % 2 === 0 ? (i + 1 < TRIP_EN.length ? i + 1 : i - 1) : i - 1, fc = T1F.drink + 8 + i * 6, TC = { ant: 4, acc: 4, hold: 5, vuelta: 6, asiento: 8, a: 0.3, p: 0.08 }, codazo = Math.max(0, gestoRC(C.bra - fc, TC)), codT = Math.max(0, gestoRC(f - fc, TC));
  const recibe = Math.max(0, gestoRC(f - (T1F.drink + 8 + vecino * 6) - 6, { ant: 0, acc: 4, hold: 3, vuelta: 6, asiento: 8, a: 0, p: 0.08 }));
  const C0 = TRIP_CARA[i], cara = caraEn(f, [[0, C0], [T1F.running + 4 + d, { ...C0, ojos: "luna", parpado: 0.5, boca: "dientes", bocaGiro: 0.1 * (i % 2 ? 1 : -1) }],
    [T1F.drink + 2 + Math.round(d * 0.6), { ...C0, ojos: "arco", boca: "risa", bocaAbre: 1 }]], 9, sem);
  const caraF = carc > 0.9 ? { ...cara, bocaAbre: 0.6 + 0.4 * Math.min(1, 1.4 * ja(f)) } : cara;
  const lado = TRIP_EN[vecino][0] > TRIP_EN[i][0] ? 1 : -1;
  const pose0 = plantar({ en, g, peso: i % 2 ? 1 : -1, abre: 0.08, alto: 1.21 - 0.08 * carc - 0.04 * bota + V.dy, cad: [0.5 * V.cad + 0.15 * lado * codT - 0.1 * lado * recibe, 0], incl: [V.incl[0] + 0.12 * lado * codT - 0.08 * lado * recibe, 0.02 + 0.2 * carc + 0.05 * bota + 0.02 * sn + V.incl[1]],
    giroCuerpo: -0.25 * lado * codT,
    cabeza: { giro: 0.1 * lado, ladeo: ladeos(f, sem, 0) + 0.08 * botaC + V.ladeo, dy: 0.015 * sn - 0.02 * carcC + 0.02 * botaC }, cara: { ...caraF, cierre: Math.max(caraF.cierre ?? 0, 0) },
    poloD: dl(g, 1, -0.3, -0.3), poloI: dl(g, -1, -0.3, -0.3) }, [0, 0, 0], [0, 0, 0]);
  const a = art(pose0, sub(camD, pose0.cadera));
  // en reposo: brazos cruzados (unos) o manos en la cadera (otros); riendo, una a la barriga; el codazo sale con el codo hacia el vecino
  const cruz = i % 2 === 0 && i !== 4   /* el 4, pegado a la borda, en jarras */, carB = car(C.bra);
  const rD = cruz ? enTorso(a, 0.9, -0.3, 0.4) : enTorso(a, 0.3, 0.42, 0.04), rI = cruz ? enTorso(a, 0.85, 0.32, 0.43) : enTorso(a, 0.3, -0.42, 0.04);
  const barr = enTorso(a, 0.45, 0.1, i === 4 ? 0.2 : 0.42)   /* (7-dic) el 4 está pegado a la borda: la mano a la barriga no la atraviesa */, codo = enTorso(a, 0.7, 0.5 * lado, 0.2);
  const manoD = mez3(mez3(rD, barr, carB), lado > 0 ? codo : mez3(rD, barr, carB), lado > 0 ? codazo : 0);
  let manoI = mez3(mez3(rI, enTorso(a, 0.42, -0.15, i === 4 ? 0.2 : 0.42), carB), lado < 0 ? enTorso(a, 0.7, -0.5, 0.2) : rI, lado < 0 ? codazo : 0);
  const contactos: Contacto[] = [];
  let mD = manoD; const r0 = pose0, objetos: ObjetoMano[] = []; let jarra: Trip["jarra"];
  if (i === 1) {   // golpea la regala con el puño al ritmo de la burla (cada 9 f desde «running» + 3) y en la carcajada
    const regala = regalaNavD(en[0] + 0.25), arribaR = add(regala, [0, 0.42, -0.12]);   // (6-dic) el puñetazo acaba EN la cima medida de la regala
    const t0 = T1F.running + 3, gp = f >= t0 && f < 214 ? ((f - t0) % 9) / 9 : -1, k = gp < 0 ? 0 : gp < 0.45 ? salida(Math.min(1, gp / 0.44)) : 1 - suaveG((gp - 0.45) / 0.55);
    const en0 = fase(f, t0 - 6, t0);
    mD = mez3(manoD, mez3(arribaR, regala, gp < 0 ? 0 : (gp < 0.45 ? k : 1 - (gp - 0.45) / 0.55)), en0);
    if (gp >= 0.44 && gp < 0.45 && en0 >= 1) contactos.push({ mano: "D", sobre: "regala" });   // el golpe: puño en la regala
  }
  if (i === 0 || i === 2) { manoI = regalaNavD(en[0] - 0.12); contactos.push({ mano: "I", sobre: "regala" }); }   // (6-dic) apoyado en su borda con la izquierda
  if (i === 2) {   // la jarra en la mano derecha: a la altura del pecho; en «drink» + 4 la alza por encima de la cabeza (brindis de burla) y la menea
    const alza = pista(f, 0, [[T1F.running + 13, 1, { d: 6 }], [T1F.running + 38, 0, { d: 8, ant: 0 }], [T1F.drink + 12, 1, { d: 6, pasa: 0.08 }]]), menea = alza * (latido(f, T1F.drink + 12, 11, 0, { sube: 3, baja: 7 }) - 0.4) * 0.14;
    mD = mez3(enTorso(a, 0.62, 0.32, 0.38), add(enCabeza(a, 0.38, 0.55, 0.15), [menea, 0, 0]), alza);
    jarra = { pos: mD, rot: [0, 0, -0.25 * alza + menea] };
  }
  if (i === 3) {   // otea con el catalejo hacia nosotros; en «running» + 6 lo baja y se ríe
    const baja = pista(f, 0, [[T1F.running + 15, 1, { d: 8, fa: 3 }]]), ojo = enCabeza(a, -0.12, 0.08, 0.5);
    manoI = mez3(ojo, enTorso(a, 0.35, -0.42, 0.1), baja);
    const dReal = new THREE.Vector3(...sub(nosD, ojo)).normalize(), dir = mez3([dReal.x, dReal.y, dReal.z], [0.1, -1, 0.2], baja);
    objetos.push({ tipo: "catalejo", pos: manoI, rot: orientarY(dir), esc: 0.9 });
  }
  return { pose: { ...r0, manoD: mD, manoI }, objetos, jarra, contactos };
}

/** (7-dic, usuario: «el capitán enemigo y su tripulación desaparecen cuando la cámara vuelve a nuestro barco») la gente del navío fuera de T1.
 *  «risa» (T2): sigue la carcajada de T1 sin corte y luego va y vuelve (vaivén, sin saltos) por 236-266, ya pasados codazos y puñetazos.
 *  «quieto» (noche): el reposo de antes de la burla (72-114: vigilan con el catalejo, respiran), también en vaivén. */
const vaiven = (F: number, a: number, b: number, desde: number) => { const L = b - a, t = (((F - desde) % (2 * L)) + 2 * L) % (2 * L); return t < L ? b - t : a + (t - L); };
export function genteNavio(E: Parameters<Tramo["pon"]>[1], F: number, modo: "risa" | "quieto", capitan: boolean) {
  const f = modo === "risa" ? (F <= 266 ? F : vaiven(F, 236, 266, 266)) : vaiven(F, 72, 114, 0);
  const N = E.grupo.nav, dy = BANQUETA.alto * D, camN = N.worldToLocal(E.cam.position.clone()), camND: V3 = [camN.x, camN.y - dy, camN.z];
  const nos = N.worldToLocal(E.barco.cubierta.localToWorld(new THREE.Vector3(T1P.capitan[0], 1.4, T1P.capitan[1]))), nosD: V3 = [nos.x, nos.y - dy, nos.z];
  if (capitan) { const en = enemigo(f, nosD, camND); E.pon("enemigo", { pose: en.pose, estilo: en.estilo, objetos: en.objetos, en: "nav", dy }); }
  TRIP_EN.forEach((_, i) => { const t = tripulante(i, f, camND, nosD); E.pon(`trip${i}`, { pose: t.pose, estilo: TRIP_EST[i], objetos: t.objetos, en: "nav", dy, contactos: t.contactos });
    if (t.jarra) { const j = E.ver("jarra"); j.position.set(t.jarra.pos[0] * ESCALA_D, (t.jarra.pos[1] + dy) * ESCALA_D - 0.04, t.jarra.pos[2] * ESCALA_D); j.rotation.set(...t.jarra.rot); } });
}

// ================= mundo que reacciona =================
type Mundo = { tubo: THREE.Mesh; tubo2: THREE.Mesh; peces: THREE.Group[]; fogonazo: THREE.Mesh; columna: THREE.Mesh; anillo: THREE.Mesh };
let M: Mundo | null = null;
const pez = (color: string, aleta: string) => {
  const g = new THREE.Group(), mc = new THREE.MeshStandardMaterial({ color, roughness: 0.45, emissive: new THREE.Color(color), emissiveIntensity: 0.12 }), ma = new THREE.MeshStandardMaterial({ color: aleta, roughness: 0.5, side: THREE.DoubleSide });
  const cuerpo = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), mc); cuerpo.scale.set(1.9, 1, 0.75); g.add(cuerpo);
  const cola = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(-0.13, 0.09), new THREE.Vector2(-0.1, 0), new THREE.Vector2(-0.13, -0.09)])), ma); cola.position.x = -0.15; g.add(cola);
  const dorsal = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.06, 0), new THREE.Vector2(0.04, 0), new THREE.Vector2(-0.07, 0.07)])), ma); dorsal.position.y = 0.08; g.add(dorsal);
  const ojo = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshBasicMaterial({ color: "#1a1a22" })); ojo.position.set(0.11, 0.025, 0.06); g.add(ojo);
  const ojo2 = ojo.clone(); ojo2.position.z = -0.06; g.add(ojo2);
  g.traverse((o) => { o.castShadow = false; }); g.visible = false; return g;
};
/** saltos de los peces que asoman a beber: [fotograma, desplazamiento desde el chorro (m, mundo x/z), rumbo] */
const SALTOS: [number, number, number, number][] = [[14, 0.5, 0.25, 0.4], [40, -0.45, 0.35, 2.8], [66, 0.3, 0.55, -0.6], [92, -0.35, 0.2, 2.2], [150, 0.4, 0.4, 0.9], [196, -0.4, 0.3, 2.5]];
const PORTA_AVISO = AVISO.fila * 30 + AVISO.k, PORTA_BATE = 1 * 30 + 19;
const portaMundo = (E: EscenaPI, f: number, k: number, fila: number) => { const s = 0.1 + (0.76 * k) / 29, x = -29 + s * 58, y = [2.55, 4.95, 7.35][fila];
  return new THREE.Vector3(x, y, E.navio.mediaManga(x) * 0.985 + 0.45).applyMatrix4(matNavio(E.mar, f)); };

export const TRAMO1: Tramo = {
  id: "T1", ini: 0, fin: 231,
  montar: (E) => {
    // (Fable vuelta 2, arreglo 1) ron ÁMBAR LUMINOSO y translúcido: núcleo con brillo propio + halo aditivo; se lee sin sonido contra el mar
    const mr = new THREE.MeshStandardMaterial({ color: "#ff9a28", emissive: new THREE.Color("#ee6e0c"), emissiveIntensity: 0.9, roughness: 0.06, metalness: 0.0, transparent: true, opacity: 0.8, depthWrite: false });
    const mh = new THREE.MeshBasicMaterial({ color: "#ffa23a", transparent: true, opacity: 0.2, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const tubo = new THREE.Mesh(new THREE.BufferGeometry(), mr), tubo2 = new THREE.Mesh(new THREE.BufferGeometry(), mh); tubo.renderOrder = 3; tubo2.renderOrder = 4; tubo.frustumCulled = tubo2.frustumCulled = false;
    const peces = [pez("#f08a2b", "#d9561c"), pez("#3fa7d6", "#2a6fa8"), pez("#f2c230", "#e08a1c")];
    // (Fable vuelta 2, arreglo 6) fogonazo = ESTRELLA de 8 puntas (2-3 f) de cara a la cámara, no una esfera amarilla
    const estrella = new THREE.Shape(); for (let j = 0; j <= 16; j++) { const a = (j / 16) * TAU, r = j % 2 ? 0.26 : j % 4 ? 0.7 : 1; const px = r * Math.sin(a), py = r * Math.cos(a); if (j) estrella.lineTo(px, py); else estrella.moveTo(px, py); }
    const fogonazo = new THREE.Mesh(new THREE.ShapeGeometry(estrella), new THREE.MeshBasicMaterial({ color: "#fff1a6", side: THREE.DoubleSide, transparent: true, opacity: 0.95, toneMapped: false, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    const columna = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.4, 1, 18, 6, true), new THREE.MeshStandardMaterial({ color: "#f4fbff", roughness: 0.6, transparent: true, opacity: 0.85, side: THREE.DoubleSide, emissive: new THREE.Color("#9fc7d8"), emissiveIntensity: 0.25 }));
    const anillo = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.0, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#f6fbff", transparent: true, opacity: 0.8, toneMapped: false, depthWrite: false }));
    for (const x of [tubo, tubo2, fogonazo, columna, anillo, ...peces]) { x.visible = false; E.root.add(x); }
    M = { tubo, tubo2, peces, fogonazo, columna, anillo };
    // partículas (registradas una vez, deterministas): gotas ámbar alrededor del chorro, salpicadura y espuma donde cae, humo y chispas del cañonazo, la columna de agua
    const fin = (t: number) => { const c = chorroMundo(E, Math.round(t * 30)); return [c.fin.x, c.fin.y + 0.02, c.fin.z] as PV3; };
    const boca = (t: number) => { const c = chorroMundo(E, Math.round(t * 30)); return [c.p0.x, c.p0.y, c.p0.z] as PV3; };
    E.fx.ron.chorro(-1, 7.75, boca, { ritmo: 34, dir: [0, -0.3, 1], seed: 11 });
    E.fx.agua.chorro(-1, 7.75, fin, { ritmo: 110, dir: [0, 1, 0.15], esc: 1.6, seed: 12 });
    E.fx.ron.chorro(-1, 7.75, fin, { ritmo: 30, dir: [0, 1, 0], seed: 13 });
    const pm = portaMundo(E, AVISO.f, AVISO.k, AVISO.fila), sa = ejeNav([0, 0, 0.8]), boc: PV3 = [pm.x + sa[0], pm.y, pm.z + sa[2]];
    // (7-dic, usuario: «el cañonazo más claro: la bola, el choque, todo») kit canonazo.ts: mecha 5 f antes, fogonazo con anillo de humo, bandazo del navío,
    // la bala en arco con estela (11 f) y el impacto: columna blanca, corona, rocío hacia nuestra cubierta y anillo de espuma
    // (7-dic, pasada final) «In»: la bala cae CORTA, a la vista del teleobjetivo (a media distancia, 1 m a un lado de la línea de la cámara): columna de agua con forma, corona de gotas
    // y anillo de espuma en cuadro; el humo de la boca, pequeño (antes se leía como una salpicadura plana)
    const caeA: PV3 = (() => { const k = 0.5, lx = boc[0] - AVISO_AGUA[0], lz = boc[2] - AVISO_AGUA[2], l = Math.hypot(lx, lz) || 1; return [AVISO_AGUA[0] + lx * k - (lz / l) * 0.8, 0, AVISO_AGUA[2] + lz * k + (lx / l) * 0.8]; })();
    E.canon.disparo(AVISO.f, boc, caeA, { salida: ejeNav([0, 0.12, 1]), casco: "nav", golpe: 0.035, esc: 2.2, escBoca: 0.5, arco: 9, vuelo: 9, seed: 21 });
  },
  pon: (F, E) => {
    BAR = E.barco; NAV = E.navio;
    const G = E.grupo.bal, camB = G.worldToLocal(E.cam.position.clone()), camBD: V3 = [camB.x, camB.y, camB.z];
    // ---- el barril RUM en las manos del capitán (cubierta local, m) ----
    const b = barrilEn(F), ron = E.ver("ron"); ron.position.copy(b.base); ron.quaternion.copy(b.q);
    { const hb = huecoBarrilRegala(b, E.barco, 1), cr = cimaRegala(E.barco, b.centro.x, 1), n = hb.apoyo.clone().sub(new THREE.Vector3(b.centro.x, cr.y - cr.rho, cr.z)).normalize();
      E.mancha?.("bal", hb.apoyo, n, 0.34, 0.55, new THREE.Vector3(1, 0, 0), 0.08); }   // la regala se oscurece bajo el barril
    // ---- capitán, grumete, espadachín, cocinero ----
    const cap = capitan(F, camBD);
    E.pon("capitan", { pose: cap.pose, estilo: CAPITAN.estilo, contactos: [{ mano: "D", sobre: "barril" }, { mano: "I", sobre: "barril" }] });
    E.pon("grumete", { pose: grumete(F, v3(cap.a.codoD), camBD), estilo: GRUMETE.estilo });
    for (const q of ["espadachin", "cocinero"] as const) { const r = lamento(F, q, camBD); E.pon(q, { pose: r.pose, estilo: r.estilo }); }
    // vigía en la cofa: otea con el catalejo (reposo aprobado), de pie en la cofa
    const vg = reposo("vigia", 0, F, { en: [T1P.vigia[0] * D, 0.75], giro: 0.4, cam: [camB.x, camB.y - COFA_Y * D, camB.z] });
    E.pon("vigia", { pose: vg.pose, estilo: vg.estilo, objetos: vg.objetos, dy: COFA_Y * D });
    // ---- el navío: capitán enemigo y su gente en la banqueta (dy = alto de la banqueta) ----
    const N = E.grupo.nav, dy = BANQUETA.alto * D, camN = N.worldToLocal(E.cam.position.clone()), camND: V3 = [camN.x, camN.y - dy, camN.z];
    const nos = N.worldToLocal(E.barco.cubierta.localToWorld(new THREE.Vector3(T1P.capitan[0], 1.4, T1P.capitan[1])));
    const en = enemigo(F, [nos.x, nos.y - dy, nos.z], camND);
    E.pon("enemigo", { pose: en.pose, estilo: en.estilo, objetos: en.objetos, en: "nav", dy });
    TRIP_EN.forEach((_, i) => { const t = tripulante(i, F, camND, [nos.x, nos.y - dy, nos.z]); E.pon(`trip${i}`, { pose: t.pose, estilo: TRIP_EST[i], objetos: t.objetos, en: "nav", dy, contactos: t.contactos });
      if (t.jarra) { const j = E.ver("jarra"); j.position.set(t.jarra.pos[0] * ESCALA_D, (t.jarra.pos[1] + dy) * ESCALA_D - 0.04, t.jarra.pos[2] * ESCALA_D); j.rotation.set(...t.jarra.rot); } });
    // ---- el chorro de ron (tubo que se rehace cada fotograma) y su espuma ----
    if (!M) return;
    const c = chorroMundo(E, F), curva = new THREE.CatmullRomCurve3(c.pts), rC = 0.07 + 0.012 * Math.max(0, b.sac);
    M.tubo.geometry.dispose(); M.tubo.geometry = new THREE.TubeGeometry(curva, 48, rC, 14); M.tubo.visible = true;
    M.tubo2.geometry.dispose(); M.tubo2.geometry = new THREE.TubeGeometry(curva, 40, rC * 1.75, 12); M.tubo2.visible = true;
    // (revisión, arreglo 7) mar limpio bajo el chorro: fuera la espuma del casco de la balandra (la primera de mundo.pon); espuma solo donde cae el ron
    E.mar.espuma = E.mar.espuma.slice(1); E.mar.espuma.push({ a: [c.fin.x, c.fin.z], b: [c.fin.x + 0.05, c.fin.z + 0.05], r: 0.4 + 0.08 * Math.sin(F * 0.5) });
    // ---- peces que asoman y saltan junto al chorro (arco de 16 f, giran con la trayectoria) ----
    M.peces.forEach((p) => (p.visible = false));
    SALTOS.forEach(([f0, dx, dz, rumbo], i) => { const u = (F - f0) / 16; if (u < 0 || u > 1) return; const p = M!.peces[i % 3]; p.visible = true;
      const base = c.fin.clone().add(new THREE.Vector3(dx, 0, dz)), dirH = new THREE.Vector3(Math.cos(rumbo), 0, -Math.sin(rumbo));
      p.position.copy(base).addScaledVector(dirH, 0.45 * (u - 0.5)).setY(base.y - 0.1 + 0.55 * Math.sin(Math.PI * u)); p.rotation.set(0, rumbo, 0.9 * Math.cos(Math.PI * u) * -1, "YXZ");
      p.scale.setScalar(0.9 + 0.2 * (i % 2)); });
    // ---- el cañonazo de aviso en «hunted»: la porta se abre (86-94), fogonazo de 4 f, humo y columna de agua (sube en 9 f y cae en 20) ----
    E.navio.portas((i) => (i === PORTA_AVISO ? fase(F, 84, 93) : i === PORTA_BATE ? (F >= 152 && F < 166 ? 0.85 - 0.6 * Math.max(0, Math.sin((Math.PI * (F - 152)) / 7)) : 0.85) : 0.85));
    const pm = portaMundo(E, F, AVISO.k, AVISO.fila), uf = (F - AVISO.f) / 6;
    const sf = F - AVISO.f; M.fogonazo.visible = false && sf >= 0 && sf < 3;   // (7-dic) el fogonazo lo pinta el kit del cañonazo
    if (M.fogonazo.visible) { M.fogonazo.position.copy(pm).add(new THREE.Vector3(...ejeNav([0, 0, 3 + 2 * sf], F))); M.fogonazo.quaternion.copy(E.cam.quaternion); M.fogonazo.rotateZ(0.3 * sf);
      M.fogonazo.scale.setScalar([13, 19, 15][sf]); /* a 118 m: estrella de ~15-20 % del ancho en 3 f */ (M.fogonazo.material as THREE.MeshBasicMaterial).opacity = [1, 0.95, 0.5][sf]; }
    const fc = F - (AVISO.f + 6);
    void fc;   // (7-dic) el anillo de espuma del impacto lo pinta el kit del cañonazo
  },
};
void enCabeza;
