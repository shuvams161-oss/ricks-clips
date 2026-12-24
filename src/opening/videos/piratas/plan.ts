// «Why Pirates Poured Out Their Rum» — PLAN COMÚN del vídeo (6-dic): fotogramas, palabras, luz por fotograma y ANCLAS del mundo.
// Lo leen el armazón (PiratasShort), la cámara (camara.ts), los tramos (Piratas1…8) y los comprobadores. Sin THREE ni DOM: corre en node.
// Mundo en metros (DECORADOS_FICHA §0): y = 0 es el mar en calma; la balandra centrada en el origen con la proa hacia +x; el navío a estribor (−z).
// Lo que manda: proyectos/piratas/PUESTA.md §1-§2 (tabla de fotogramas y puesta por frase). Aquí NO se cambia ningún rango.
import WORDS from "./words_en.json";
import { acerca } from "./marcha";

export type V3 = [number, number, number];
export const FPS = 30, N_F = 1948;

/** palabras de la voz en fotogramas (voz/words_en.json) */
export const PAL = (WORDS as { words: { w: string; t0: number; t1: number }[] }).words.map((x) => ({ w: x.w, f0: Math.round(x.t0 * FPS), f1: Math.round(x.t1 * FPS) }));
/** fotograma en que EMPIEZA la n-ésima (desde 1) palabra que contiene `w` (sin mayúsculas ni signos) */
export const W = (w: string, n = 1): number => { const k = w.toLowerCase(); let c = 0;
  for (const p of PAL) if (p.w.toLowerCase().replace(/[^a-z']/g, "") === k && ++c === n) return p.f0;
  throw new Error(`plan.W: no hay «${w}» n.º ${n}`); };
// ---------------- VOZ v2 (7-dic): el vídeo se oye con la voz nueva y dura N_OUT fotogramas de SALIDA ----------------
// La escena (tramos, cámara, PAL, W, FRASES, TRAMOS_F) sigue en el tiempo de la voz v1 (N_F). aEscena(F salida) da el fotograma de escena
// (fraccionario, liso y monótono, velocidad 0,79-1,28; proyectos/piratas/voz/retime/mapa2.py). Subtítulos con PAL_VOZ (voz v2, en salida).
// Para renderizar un tramo con PiratasShort, { desde, hasta } van en fotogramas de SALIDA: usa aSalida(ini/fin de escena).
import MAPA_VOZ from "./mapa_voz.json";
import WORDS_V2 from "./words_en_v2.json";
export const N_OUT: number = (MAPA_VOZ as { N_OUT: number }).N_OUT;
const TAB: number[] = (MAPA_VOZ as { aEscena: number[] }).aEscena;
export const aEscena = (F: number): number => { const f = Math.max(0, Math.min(N_OUT - 1, F)), i = Math.floor(f), u = f - i;
  return i + 1 < TAB.length ? TAB[i] + (TAB[i + 1] - TAB[i]) * u : TAB[TAB.length - 1]; };
/** inverso: fotograma de escena -> fotograma de salida (redondeado) */
export const aSalida = (Fe: number): number => { let lo = 0, hi = N_OUT - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (TAB[m] < Fe) lo = m + 1; else hi = m; } return lo; };
export const PAL_VOZ = (WORDS_V2 as { words: { w: string; t0: number; t1: number }[] }).words.map((x) => ({ w: x.w, f0: Math.round(x.t0 * FPS), f1: Math.round(x.t1 * FPS) }));
/** frases de PUESTA §1 [f0, f1] */
export const FRASES: [number, number][] = [[0, 116], [123, 221], [232, 338], [347, 436], [443, 524], [533, 631], [635, 716], [724, 772], [785, 869], [869, 1009],
  [1016, 1109], [1115, 1200], [1208, 1271], [1277, 1349], [1358, 1459], [1463, 1576], [1578, 1649], [1657, 1763], [1763, 1855], [1857, 1940]];
/** tabla única de tramos (PUESTA §1) */
export const TRAMOS_F: Record<string, [number, number]> = { T1: [0, 231], T2: [232, 442], T3: [443, 723], T4: [724, 1015], T5: [1016, 1207], T6: [1208, 1577], T7: [1578, 1856], T8: [1857, 1947] };

// ---------------- luz por fotograma ----------------
export type Hora = "atardecer" | "noche" | "amanecer";
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** atardecer → noche en f533-631 (golpe 6, mismo encuadre) y noche → amanecer en f1640-1662 (golpe 17); el bucle vuelve al atardecer en f1857 por el corte 7
 *  (T8 es «amanecer en nuestra cubierta»: amanecer hasta el final; el corte 7 a f0 cambia a atardecer con el corte del bucle) */
export const LUZ = (F: number): { a: Hora; b: Hora; k: number } => {
  const f = ((Math.round(F) % N_F) + N_F) % N_F;
  if (f < 533) return { a: "atardecer", b: "atardecer", k: 0 };
  if (f <= 631) return { a: "atardecer", b: "noche", k: sm(533, 631, f) };
  if (f < 1666) return { a: "noche", b: "noche", k: 0 };
  if (f <= 1692) return { a: "noche", b: "amanecer", k: sm(1666, 1692, f) };   // (7-dic) amanece mirando al cielo: cambio de luz limpio
  if (f < 1894) return { a: "amanecer", b: "amanecer", k: 0 };
  // (7-dic, integración) BUCLE: tras el haki la mañana se calienta hasta la luz de f0 (atardecer), despacio, para que el último fotograma empalme con f0 sin salto de luz
  return { a: "amanecer", b: "atardecer", k: sm(1894, 1936, f) };
};
/** luz del sitio en el muñeco por hora (LuzLab, 6-dic; el atardecer, más cálido en la sombra: orden del 6-dic «el naranja del atardecer en sus caras») */
export const LUZ_MUNECO: Record<Hora, { color: string; ambiente: string }> = {
  atardecer: { color: "#FFAC72", ambiente: "#E9B9A2" }, noche: { color: "#8EA6F0", ambiente: "#3E4775" }, amanecer: { color: "#FFDDB8", ambiente: "#D9CDE8" } };

// ---------------- barcos ----------------
/** medidas que usa el plan (copiadas de barco.ts BALANDRA / NAVIO; el armazón usa las del kit en vivo) */
export const BAL = { eslora: 15, manga: 4.6, puntal: 1.25, borda: 0.78, mastilX: -0.75, cocinaX: -3.75, timonX: -6.45, canonesX: [-2.55, -0.45, 3.3, 4.95], canonZ: -1.6 };
export const NAV = { eslora: 58, manga: 15, puntal: 9.2, borda: 1.6 };
/** altura del agua bajo la cubierta en reposo: la cubierta de la balandra queda a ~1,2 m y la del navío a ~9,1 m (flotan: ± cabeceo) */
export const Y_CUB = 1.2, Y_CUB_NAV = 9.1;
export type PoseB = { pos: V3; ry: number };
/** dónde está el navío por fotograma (mundo.ts MAPA, copiado aquí para que plan corra en node). T1-T4: de costado a 118 m, ry 1,03 (su +z local mira a la balandra);
 *  T5: se acerca a la pose del ejemplo de DECORADOS_FICHA §10.2 (provisional, lo afina T5) */
const NAV_T1: PoseB = { pos: [-92.4, 0, -64.2], ry: 1.03 };
/** (7-dic, marcha.ts) en T1-T4 el navío ACORTA DISTANCIA: avanza ACERCA_M (20 m) por la línea navío → balandra, suave, y se queda fijo desde f1015;
 *  T5 sale de esa pose. Las cámaras que lo encuadran de cerca usan enNav(…, F) / CARA_EN(F) y le siguen */
const U_ACERCA = (() => { const dx = -NAV_T1.pos[0], dz = -NAV_T1.pos[2], l = Math.hypot(dx, dz); return [dx / l, dz / l]; })();
const navAcerca = (f: number): PoseB => { const a = acerca(f); return { pos: [NAV_T1.pos[0] + U_ACERCA[0] * a, 0, NAV_T1.pos[2] + U_ACERCA[1] * a], ry: NAV_T1.ry }; };
/** T1-T4: navAcerca; T5-T8: bloque del animador de T5-T8 (al final de este archivo) */
export const NAVIO_POSE = (F: number): PoseB => { const f = ((F % N_F) + N_F) % N_F; return f < 1016 ? navAcerca(f) : navT58(f); };
export const NAVIO_EN = (F: number): V3 => NAVIO_POSE(F).pos;
/** la balandra: quieta en el origen en T1-T4 y T8 (el agua fluye); en T5-T7 navega de verdad (bloque T5-T8) */
export const BALANDRA_POSE = (F: number): PoseB => { const f = ((F % N_F) + N_F) % N_F; return f < 1016 || f >= 1857 ? { pos: [0, 0, 0], ry: 0 } : balT58(f); };
export const BALANDRA_EN = (F: number): V3 => BALANDRA_POSE(F).pos;

// ---------------- anclas del mundo (m) ----------------
/** cubierta local de la balandra (m, y = 0 la tablazón) → mundo, con el barco en reposo */
export const enBal = (x: number, y: number, z: number, F = 0): V3 => { const b = BALANDRA_EN(F); return [b[0] + x, Y_CUB + y, b[2] + z]; };
/** cubierta local del navío (m) → mundo, en reposo */
export const enNav = (x: number, y: number, z: number, F = 0): V3 => { const n = NAVIO_POSE(F), c = Math.cos(n.ry), sn = Math.sin(n.ry); return [n.pos[0] + x * c + z * sn, Y_CUB_NAV + y, n.pos[2] - x * sn + z * c]; };
/** un desplazamiento en los ejes del navío (x a su proa, z hacia su estribor = hacia la balandra en T1-T4) pasado a mundo */
export const ejeNav = (d: V3, F = 0): V3 => { const r = NAVIO_POSE(F).ry, c = Math.cos(r), sn = Math.sin(r); return [d[0] * c + d[2] * sn, d[1], -d[0] * sn + d[2] * c]; };

/** T1: dónde está cada uno (cubierta local de la balandra, m) */
export const T1P = {
  capitan: [2.0, 1.85] as [number, number],       // en la borda de babor (+z), vuelca el barril hacia fuera
  grumete: [1.3, 1.45] as [number, number],        // a su derecha, le tira de la manga
  espadachin: [1.6, 0.7] as [number, number],      // a su izquierda (revisión de Fable: los cuatro juntos, a ~2 m de la cámara)
  cocinero: [0.85, 0.95] as [number, number],
  vigia: [BAL.mastilX, 0] as [number, number],     // en la cofa (y = COFA_Y)
};
export const COFA_Y = 8.33;   // tablazón de la cofa sobre la cubierta (0,72 de 11,5 m + grueso)
/** boca del barril volcado y punto donde cae el chorro (cubierta local de la balandra, m) */
export const CHORRO = { boca: [2.4, 0.92, 2.72] as V3, mar: [2.45, -1.2, 3.1] as V3 };   // barril a la izquierda del capitán, a la altura del pecho
/** navío: la banqueta de tiro junto a la borda de estribor del navío (+z local) desde x 1 a 13,5; alto 1,25 m. El enemigo se asoma en x = 7 */
export const BANQUETA = { x0: 1, x1: 13.5, alto: 1.25, fondo: 1.3 };   // 1,25: la regala (1,81 m en x = 7) les queda a la cintura y se ven brazos y risa
export const ENEMIGO_EN: [number, number] = [7.0, 5.85];   // de pie SOBRE la banqueta; la borda (con su caída) pasa a z ≈ 6,4-6,6 a la altura del pecho y su regala queda 0,86 m sobre la banqueta (sonda 6-dic)
/** el escalón donde el enemigo sube el pie: cajón de 0,3 m contra la borda (navío local, m: centro x, z; alto sobre la banqueta) */
export const ESCALON = { x: 7.18, z: 6.12, alto: 0.3, ancho: 0.45, fondo: 0.3 };
/** tripulación enemiga en la banqueta (navío local, m) */
export const TRIP_EN: [number, number][] = [[4.8, 5.95], [6.2, 6.0], [7.85, 6.0], [8.8, 5.9], [10.0, 5.95], [3.7, 5.95]];   // (vuelta 2) 1 y 2 más cerca del capitán: enteros en el plano de la burla   // junto al capitán: dos a cada lado entran en el plano medio
/** porta del cañonazo de aviso (fila, índice) y fotograma del disparo («hunted») */
export const AVISO = { fila: 0, k: 22, f: 98 };
/** punto del agua donde cae la bala de aviso (mundo) */
export const AVISO_AGUA: V3 = [-1.0, 0, -4.2];   // a ~8 m de nuestra borda de babor, en la línea del navío (revisión: columna ≥ 15 % del alto)

/** fotogramas clave de T1 (palabras) */
export const T1F = { last: W("last"), rum: W("rum"), warship: W("warship"), hunted: W("hunted"), running: W("running"), drink: W("drink"), enemy: W("enemy"), laughs: W("laughs") };

/** golpe 6 (T3, f533-631, PLAN_T2_T4.md): el capitán sopla el 4 (541) y el 3 (563); el soplo GIGANTE apaga en cadena el 1 (591), el 0 (597) y el 5 de popa (603).
 *  Respeta el 2 (0,2; 2,1): lo descuelga en «one» y se lo lleva (T3-T4, dentro del barril desde 782); de 1016 a 1856 no existe (lo oculta Piratas2.instalarEstado).
 *  El armazón lo pasa a AmbientePI.fijarApagado; el humo de mecha sale solo en la rampa de `dura` fotogramas. */
// (7-dic, GANCHO_ESTRUCTURA fila 6) el 4 se apaga con el primer soplo (546), SE VUELVE A ENCENDER solo a su espalda (553) y el capitán lo apaga de un manotazo de aire (565);
// el 3 lo apaga el estornudo del grumete (594); el soplo gigante se lleva el 1, el 0 y el 5 (600-606).
// (7-dic, adenda «no a prisa: mejor pocas acciones claras») el 4 ya NO se vuelve a encender (se quita el manotazo de aire); el soplo gigante, 3 f antes
export const FAROLES_APAGA = { orden: [4, 3, 1, 0, 5], f: [546, 594, 598, 601, 604], dura: 3, rebrote: { i: 4, on: 99999, off: 99999 } };
export const apagadoFarol = (i: number, F: number): number => {
  if (i === 2) return F >= 1016 && F < 1857 ? 1 : 0;   // el que se lleva el capitán: sin humo de mecha (escalón)
  const k = FAROLES_APAGA.orden.indexOf(i); if (k < 0) return 0; const r = FAROLES_APAGA.rebrote;
  if (i === r.i && F >= r.on) return F < r.off ? Math.max(0, 1 - (F - r.on) / 2) : Math.min(1, (F - r.off) / FAROLES_APAGA.dura);
  return Math.min(1, Math.max(0, (F - FAROLES_APAGA.f[k]) / FAROLES_APAGA.dura)); };

// =====================================================================================================================
// BLOQUE T5-T8 (animador de T5-T8, 7-dic): f1016-1947. En T5-T7 la referencia es el AGUA (marcha.ts): los barcos navegan con estas poses.
// =====================================================================================================================
/** giro de un vector local (x a proa, z a estribor) de un casco con rumbo ry → mundo (three: +x local va a (cos ry, −sin ry)) */
export const girar = (ry: number, x: number, z: number): [number, number] => [x * Math.cos(ry) + z * Math.sin(ry), -x * Math.sin(ry) + z * Math.cos(ry)];
/** cubierta local de la balandra (m) → mundo en reposo, CON su rumbo (enBal solo traslada: vale en T1-T4) */
export const enB = (x: number, y: number, z: number, F: number): V3 => { const b = BALANDRA_POSE(F), g = girar(b.ry, x, z); return [b.pos[0] + g[0], Y_CUB + y, b.pos[2] + g[1]]; };
/** T5 · la balandra: sigue a +x a 3,2 m/s (la marcha de T1-T4), vira «hard» a babor (+z) en f1078-1100 acelerando hasta 8 m/s («into the dark»),
 *  endereza y se queda al pairo, a oscuras, paralela a la derrota del navío (f1140 →). Integrado fotograma a fotograma (tabla). */
let TB5: PoseB[] | null = null;
const tablaBal5 = () => { if (TB5) return TB5; TB5 = []; let x = 0, z = 0;
  for (let f = 1016; f <= 1207; f++) { const ry = f < 1112 ? -1.25 * sm(1074, 1112, f) : -1.25 + 0.715 * sm(1112, 1152, f), v = f < 1082 ? 3.2 : f < 1114 ? 3.2 + 4.8 * sm(1082, 1104, f) : 8 - 7.4 * sm(1114, 1148, f);   // (7-dic) virada más larga: sin tirón de fondo
    TB5.push({ pos: [x, 0, z], ry }); x += (v / 30) * Math.cos(ry); z -= (v / 30) * Math.sin(ry); }
  return TB5; };
/** T6 · la balandra (viñeta de la vela, frase 15): a 300 m de la balsa de la hoguera, con la hoguera por la aleta de estribor del capitán; deriva 0,4 m/s */
const BAL_T6: PoseB = { pos: [-128.8, 0, -98.5], ry: -0.149 };
function balT58(f: number): PoseB {
  if (f <= 1207) { const T = tablaBal5(), x = Math.max(0, Math.min(T.length - 1, f - 1016)), i = Math.min(T.length - 2, Math.floor(x)), u = x - i, p = T[i], q = T[i + 1];   // f fraccionario (voz v2): interpola
    return { pos: [p.pos[0] + (q.pos[0] - p.pos[0]) * u, 0, p.pos[2] + (q.pos[2] - p.pos[2]) * u], ry: p.ry + (q.ry - p.ry) * u }; }
  const u = (0.4 * (f - 1208)) / 30, d = girar(BAL_T6.ry, 1, 0); return { pos: [BAL_T6.pos[0] + d[0] * u, 0, BAL_T6.pos[2] + d[1] * u], ry: BAL_T6.ry };
}
/** T5 · el navío pasa «right past»: paralelo a la balandra al pairo, a NAV5_Z m por su babor (−z local), a 9 m/s; su proa entra en cuadro en «warship» (1123) */
export const NAV5_Z = -19, RY5 = -0.535;
const navLinea5 = (f: number): PoseB => { const b = tablaBal5()[1160 - 1016], g = girar(RY5, -38 + (9 * (f - 1123)) / 30, NAV5_Z); return { pos: [b.pos[0] + g[0], 0, b.pos[2] + g[1]], ry: RY5 }; };
/** T6 · el navío: el ojo del capitán enemigo (en la banqueta) a 300 m de la balsa y a 150 m del barril, que le queda 50° por la amura de estribor; avanza 1,5 m/s */
const NAV_T6: PoseB = { pos: [-26.7, 0, 27.9], ry: -1.467 };
/** barril con el farol en el agua (mundo, m): T5 donde cae (lo afina Piratas5 con la borda medida), T6 a 150 m del ojo, T7 lo lleva la corriente (BARRIL7) */
export const BARRIL6: V3 = [-136.1, 0, 143.4];
/** balsa de la hoguera (mundo.MAPA.balsa) y el buque partido (MAPA.partido) */
export const BALSA: V3 = [-92.4 + 300 * Math.cos(2.4), 0, -64.2 + 300 * Math.sin(2.4)], PARTIDO: V3 = [-304.2, 0, 229.1], RY_PARTIDO = 0.4 + Math.PI / 2;
/** T7 · ejes del arrecife: s = m ANTES del punto del naufragio por la derrota del navío (viene de +s), lat = m hacia mar abierto */
const UA7: [number, number] = [Math.cos(RY_PARTIDO) * -1, Math.sin(RY_PARTIDO)], UN7: [number, number] = [UA7[1], -UA7[0]];
export const W7 = (s: number, lat: number, y = 0): V3 => [PARTIDO[0] + UA7[0] * s + UN7[0] * lat, y, PARTIDO[2] + UA7[1] * s + UN7[1] * lat];
/** T7 · el navío a toda vela tras el barril (12 m/s): su proa llega a las rocas (s ≈ 23) en f1649; desde f1655 no existe (lo sustituye el buque partido) */
export const NAV7_S = (f: number) => 81 - (10.9 * (Math.min(f, 1657) - 1578)) / 30;   // (7-dic) choca en 1656
function navT58(f: number): PoseB {
  if (f >= 1857) return NAV_T1;                                   // T8: el «otro» navío, donde el del gancho (el bucle empalma con f0)
  if (f >= 1578) { const p = W7(NAV7_S(f), -2); return { pos: p, ry: RY_PARTIDO }; }
  if (f >= 1208) { const u = (1.5 * (f - 1208)) / 30, d = girar(NAV_T6.ry, 1, 0); return { pos: [NAV_T6.pos[0] + d[0] * u, 0, NAV_T6.pos[2] + d[1] * u], ry: NAV_T6.ry }; }
  const A = navAcerca(1015), L = navLinea5(f), k = sm(1016, 1105, f);   // de su puesto de T4 a la derrota (fuera de cuadro)
  return { pos: [A.pos[0] + (L.pos[0] - A.pos[0]) * k, 0, A.pos[2] + (L.pos[2] - A.pos[2]) * k], ry: A.ry + (L.ry - A.ry) * k };
}
/** ¿la cámara va MONTADA en el casco aunque el agua no fluya? (PiratasShort.montada): toda la cubierta de T5, T6 entero (enemigo, catalejo, viñeta de la vela)
 *  y el primer plano del enemigo de T7. Lejos de los cascos (> 13 m de la balandra, > 40 m del navío) no cambia nada. */
export const A_BORDO = (F: number) => { const f = ((F % N_F) + N_F) % N_F; return f >= 1016 && f <= 1577; };
/** palabras de T5-T8 (fotograma en que empiezan) */
export const W5 = { then: 1016, rolls: 1032, barrel: 1046, overboard: 1052, and: 1064, turns: 1075, hard: 1082, into: 1092, dark: 1103, and2: 1115, warship: 1123, sails: 1135, right: 1143, past: 1153, chasing: 1172, little: 1187, light: 1192 };
export const W6 = { so: 1208, why: 1212, would: 1220, ninety: 1225, cannons: 1235, follow: 1248, barrel: 1264, because: 1277, night: 1287, ship: 1309, nothing: 1320, but: 1329, lantern: 1341,
  your: 1358, eyes: 1363, cannot: 1371, tell: 1381, candle: 1392, up: 1398, close: 1405, from: 1413, bonfire: 1427, far: 1441, away: 1449, so2: 1463, captain: 1472, sees: 1480, one: 1488, glow: 1498,
  brain: 1521, draws: 1530, whole: 1542, ship2: 1550, around: 1559, it: 1568 };
export const W7F = { but: 1578, current: 1586, carries: 1594, barrel: 1611, straight: 1619, onto: 1630, rocks: 1643, so: 1657, sunrise: 1668, mighty: 1691, warship: 1699, sits: 1712, cracked: 1719, reef: 1739, like: 1744, egg: 1755,
  its: 1763, rum: 1773, pours: 1782, out: 1794, fish: 1816, finally: 1822, get: 1835, drink: 1847 };
export const W8 = { so: 1857, next: 1869, time: 1874, warship: 1885, hunts: 1895, them: 1901, he: 1908, reaches: 1916, the: 1931, rum: 1934 };

/** mundo → cubierta local de la balandra (x, z en m) en el fotograma F */
export const aLocB = (w: V3, F: number): [number, number] => { const b = BALANDRA_POSE(F), dx = w[0] - b.pos[0], dz = w[2] - b.pos[2], c = Math.cos(b.ry), s = Math.sin(b.ry); return [dx * c - dz * s, dx * s + dz * c]; };
/** T6 golpe 15: el capitán en la regala de estribor con la vela; U6 = dirección (local) hacia la balsa de la hoguera, V6 = su perpendicular */
export const CAP6: [number, number] = [2.0, 1.3];
export const U6: [number, number] = (() => { const b = aLocB(BALSA, 1400), d: [number, number] = [b[0] - CAP6[0], b[1] - CAP6[1]], l = Math.hypot(d[0], d[1]); return [d[0] / l, d[1] / l]; })();
export const V6: [number, number] = [U6[1], -U6[0]];
/** punto local de la balandra: capitán + a·U6 + b·V6 */
export const P6 = (a: number, b: number): [number, number] => [CAP6[0] + a * U6[0] + b * V6[0], CAP6[1] + a * U6[1] + b * V6[1]];
/** T6: el vigía enemigo, de pie en la banqueta (x, z local del navío) y el náufrago en la balsa (desplazamiento en m desde BALSA) */
export const VIGIA_N: [number, number] = [10.2, 5.8];
export const NAUFRAGO: V3 = [-1.05, 0.22, 0.45];
/** T7 · el barril a la deriva hacia las rocas: [s, lat] (W7) en el fotograma f. Tres carambolas de pinball (1625, 1634, 1643) y reposo en (6,5, 2,6) */
export const TOQUES7 = [1622, 1634, 1646];   // (7-dic) más despacio: que se lea
export const BARRIL7 = (f: number): [number, number] => {
  const K: [number, number, number][] = [[1578, 34, 3.0], [1622, 27.2, 3.0], [1634, 18.4, -0.2], [1646, 11.0, 1.2], [1658, 6.5, 2.6]];
  if (f <= K[0][0]) return [K[0][1], K[0][2]]; if (f >= K[4][0]) return [K[4][1], K[4][2]];
  let i = 0; while (f > K[i + 1][0]) i++;
  const u = (f - K[i][0]) / (K[i + 1][0] - K[i][0]), e = i === 0 ? u * u * (0.4 + 0.6 * u) + 0.0 : i === 3 ? 1 - (1 - u) * (1 - u) : u;   // llega acelerando; rebota a velocidad constante; frena al final
  return [K[i][1] + (K[i + 1][1] - K[i][1]) * e, K[i][2] + (K[i + 1][2] - K[i][2]) * e];
};
/** T7 · donde flota el capitán enemigo abrazado al barril (W7) y donde asoma el pez borracho */
export const NAUFRAGIO7: [number, number] = [6.5, 2.6], PEZ7: [number, number] = [8.6, 4.4];
