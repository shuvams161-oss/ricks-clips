// «Why Pirates Poured Out Their Rum» — LA CÁMARA DEL VÍDEO ENTERO (6-dic, PUESTA §2). camPI(F) -> Toma (mundo, m)   F = 0…1947, en bucle.
// Ocho TOMAS de viaje continuo (kit/camara `viaje`: curva por claves, sin paradas) separadas por 7 cortes, los de PUESTA §2:
//   A 0-341 gancho, burla, cañones y portas (barrido de 6 f por el mar en 116-122; corte tapado por el mástil en 342)
//   B 342-684 espadachín, cocinero, la gota, los faroles y la cerilla      · corte 2 en «slapped» (destello)
//   C 685-974 el vuelo del cocinero, el susurro, el barril sellado, las balas · corte 3 ojo con ojo
//   D 975-1015 OP de los dientes del enemigo                                   · corte 4 a nuestra borda
//   E 1016-1204 el barril al agua y el buque que pasa                          · corte 5 al círculo del catalejo
//   F 1205-1577 catalejo, mar de noche, vela y hoguera, la tiza, el enemigo   · corte 6 al barril en el agua
//   G 1578-1856 el barril a la deriva, el arrecife y el buque partido, peces  · corte 7 al encuadre del gancho
//   H 1857-1947 el mismo encuadre que f0: empalma con el fotograma 0 (bucle)
// OP = ojo de pez (fov vertical 97-112° + barril `ojo`); base = 87,7°. Inclinación (giro) ≤ 8° y siempre en rampa. Un pulso de cámara en mano
// muy pequeño (1-2 cm) en todas las tomas: nunca quieta. T2-T8 son PROVISIONALES (anclas de plan.ts): cada tramo afina su tramo y vuelve a pasar camara_check.ts.
import { viaje, type Toma, type Clave } from "../../kit/camara";
import { N_F, enBal, enNav, ejeNav, NAVIO_EN, ENEMIGO_EN, BANQUETA, CHORRO, T1P, enB, type V3, BARRIL6, BALSA, P6, W7, BARRIL7, COFA_Y } from "./plan";

const k = (f: number, pos: V3, mira: V3, fov: number, o: Partial<Clave> = {}): Clave => ({ f, pos, mira, fov, giro: 0, ojo: 0, ...o });
const OP = (o: Partial<Clave> = {}) => ({ ojo: 0.32, ...o });
const mas = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** mira a `lejos` pero con el punto a `d` m de la cámara (la curva de la mirada no se dispara con puntos a 100 m) */
const hacia = (pos: V3, lejos: V3, d = 9): V3 => { const v = [lejos[0] - pos[0], lejos[1] - pos[1], lejos[2] - pos[2]], l = Math.hypot(v[0], v[1], v[2]); return [pos[0] + (v[0] * d) / l, pos[1] + (v[1] * d) / l, pos[2] + (v[2] * d) / l]; };

// ---------------- anclas que usa la cámara ----------------
const BOCA = enBal(...CHORRO.boca), CAP = enBal(T1P.capitan[0], 0, T1P.capitan[1]);
/** cara del enemigo de pie en la banqueta (mundo, F) */
const CARA_EN = (F: number): V3 => enNav(ENEMIGO_EN[0], BANQUETA.alto + 1.38, ENEMIGO_EN[1], F);
const BARRIL_MAR: V3 = [-1.0, 0.25, -3.2];          // donde cae el barril en T5 (provisional)
const OJO_VELA: V3 = enNav(23, 15.2 - 9.1, 0, 1400); // ojo del capitán enemigo en el castillo (DECORADOS_FICHA §10.2: local 23, 15,2, 0), golpe 15, provisional
const ARRECIFE: V3 = [-48, 0, -38];                  // buque partido sobre el arrecife (golpe 18, provisional)
const derivaBarril = (F: number): V3 => { const u = Math.min(1, Math.max(0, (F - 1578) / 200)); return [BARRIL_MAR[0] - 40 * u, 0.25, BARRIL_MAR[2] - 26 * u]; };

// ================= 0-1015 (animador jefe + DF, 7-dic): CÁMARA SUAVE Y MÁS LEJOS =================
// Corrección del usuario (ANIMACION_RC, última sección + «Reglas 7-dic»): la cámara no pega tirones y no vive en primer plano.
//  · `suaveCam`: las claves NO son paradas; la toma es la interpolación lineal de las claves pasada por un filtro triangular de ±w fotogramas
//    (w por clave, 7-16): velocidad continua, aceleración acotada (salto < 4 px/f² a 540), nunca clavada (deriva entre claves casi iguales).
//  · El actor ocupa ~30-45 % del alto con cuerpo y manos; primer plano solo en los golpes de GANCHO (f0, risa, guiño, susurro, dedo, ojos, dientes).
//  · Cambios de sitio que no caben sin tirón: VUELO con la mirada fija en el destino (118-150 al navío; 231-266 de vuelta, de espaldas) u ÓRBITA
//    alrededor del actor (518-556). Donde la geografía se da la vuelta (la puerta de la cocina está en la cara de POPA; el cocinero sentado mira a proa)
//    hay CORTE: 406, 443 y 635 (10 cortes en total = tope de camara_check).
//  · Gancho f0-118 (voz v2: He 0 · last 21 · rum 28 · overboard 38 · ninety-gun 70 · warship 85 · closing 100): UNA órbita por fuera de la regala de babor
//    que baja con el chorro al mar y sube hasta el navío; sin barridos ni cortinilla del sombrero.
type ClaveS = { f: number; pos: V3; mira: V3; fov: number; giro: number; ojo: number; w?: number };
const S = (f: number, pos: V3, mira: V3, fov: number, o: Partial<ClaveS> = {}): ClaveS => ({ f, pos, mira, fov, giro: 0, ojo: fov >= 97 ? 0.32 : 0, ...o });
const b = enBal, c = (x: number, y: number, z: number): V3 => mas(CAP, [x, y, z]);
const enF = (d: V3, F: number): V3 => mas(CARA_EN(F), ejeNav(d, F));
/** toma suave por claves: tabla cada 1/4 de fotograma de la interpolación lineal filtrada (triángulo de ±w f); F fraccionario (voz v2) interpola la tabla */
const suaveCam = (K0: ClaveS[], f0: number, f1: number, wDef = 12) => {
  const K = [...K0].sort((x, y) => x.f - y.f), n = K.length, PASO = 4; f1 += 1; let T: Float64Array | null = null;
  const vec = (k: ClaveS) => [...k.pos, ...k.mira, k.fov, k.giro, k.ojo];
  const lin = (f: number, out: number[]) => { let i = 0; while (i < n - 2 && f >= K[i + 1].f) i++; const A = K[i], B = K[Math.min(i + 1, n - 1)], u = Math.min(1, Math.max(0, (f - A.f) / Math.max(1e-6, B.f - A.f))), a = vec(A), q = vec(B);
    for (let j = 0; j < 9; j++) out[j] = a[j] + (q[j] - a[j]) * u; return (A.w ?? wDef) + ((B.w ?? wDef) - (A.w ?? wDef)) * u; };
  const tabla = () => { const N = (f1 - f0) * PASO + 1, t = new Float64Array(N * 9), tmp = new Array(9).fill(0), ac = new Array(9).fill(0);
    for (let i = 0; i < N; i++) { const f = f0 + i / PASO, w = lin(f, tmp); let sw = 0; ac.fill(0);
      for (let tau = -w; tau <= w; tau += 0.5) { const p = 1 - Math.abs(tau) / w; if (p <= 0) continue; lin(f + tau, tmp); sw += p; for (let j = 0; j < 9; j++) ac[j] += p * tmp[j]; }
      for (let j = 0; j < 9; j++) t[i * 9 + j] = ac[j] / sw; }
    return t; };
  const ev = (F: number) => { T ??= tabla(); const x = Math.min((f1 - f0) * PASO, Math.max(0, (F - f0) * PASO)), i = Math.min((f1 - f0) * PASO - 1, Math.floor(x)), u = x - i, g = (j: number) => T![i * 9 + j] + (T![(i + 1) * 9 + j] - T![i * 9 + j]) * u;
    return { pos: [g(0), g(1), g(2)] as V3, mira: [g(3), g(4), g(5)] as V3, fov: g(6), giro: g(7), ojo: g(8) }; };
  const dir = (t: { pos: V3; mira: V3 }) => { const d = [t.mira[0] - t.pos[0], t.mira[1] - t.pos[1], t.mira[2] - t.pos[2]], l = Math.hypot(d[0], d[1], d[2]) || 1; return [d[0] / l, d[1] / l, d[2] / l]; };
  return (F: number): Toma => { const t = ev(F), a = dir(t), q = dir(ev(F - 1)), g = (Math.acos(Math.min(1, a[0] * q[0] + a[1] * q[1] + a[2] * q[2])) * 180) / Math.PI;
    return { ...t, barrido: Math.min(1, Math.max(0, (g - 4) / 6)) }; };
};
/** VUELO con la mirada puesta: n claves entre fa y fb cuya distancia al punto mirado va en progresión geométrica (el sujeto crece a ritmo constante: sin tirón al llegar) */
const vuelo = (fa: number, fb: number, pa: V3, pb: V3, ma: (f: number) => V3, mb: (f: number) => V3, fovA: number, fovB: number, n: number, o: Partial<ClaveS> = {}, kMira = 1): ClaveS[] => {
  const r: ClaveS[] = []; for (let i = 0; i <= n; i++) { const s = i / n, f = fa + (fb - fa) * s, m0 = ma(f), m1 = mb(f), e = s * s * (3 - 2 * s), dA0 = Math.hypot(pa[0] - m0[0], pa[1] - m0[1], pa[2] - m0[2]), dB0 = Math.hypot(pb[0] - m1[0], pb[1] - m1[1], pb[2] - m1[2]), em = kMira < 0 ? (dA0 * Math.pow(dB0 / dA0, s) - dA0) / (dB0 - dA0 || 1) : Math.pow(e, kMira), m: V3 = [m0[0] + (m1[0] - m0[0]) * em, m0[1] + (m1[1] - m0[1]) * em, m0[2] + (m1[2] - m0[2]) * em];
    const dA = Math.hypot(pa[0] - m0[0], pa[1] - m0[1], pa[2] - m0[2]), dB = Math.hypot(pb[0] - m1[0], pb[1] - m1[1], pb[2] - m1[2]), d = dA * Math.pow(dB / dA, s), k = (d - dA) / (dB - dA || 1);
    r.push(S(f, [pa[0] + (pb[0] - pa[0]) * k, pa[1] + (pb[1] - pa[1]) * k, pa[2] + (pb[2] - pa[2]) * k], m, fovA + (fovB - fovA) * s, o)); }
  return r; };
const TELE: V3 = c(2.6, 2.3, 0.9);
/** f0 y su continuación (las usa la toma H para empalmar el bucle) */
const C0 = k(0, c(1.02, 1.38, -0.06), c(0.0, 1.13, 0.02), 100, OP({ giro: 4, ojo: 0.36 })), C22 = k(10, mas(CAP, [0.85, 1.34, -0.1]), mas(CAP, [0.0, 1.12, 0.04]), 100, OP({ giro: 3, ojo: 0.36, para: true }));   // (la de siempre: la toma H no cambia)
const OPg = { ojo: 0.34 };
// ---------------- A 0-341: gancho (órbita + chorro + navío), vuelo al enemigo, burla, vuelo de vuelta, cañones y portas ----------------
const P150 = (F: number): V3 => enF([0.42, -0.32, 1.65], F), P262: V3 = b(4.95, 1.7, 0.9);
const A: ClaveS[] = [
  S(-14, c(1.02 - 0.21, 1.38 - 0.047, -0.06 - 0.537), c(0.14, 1.153, 0.16), 98.8, { giro: 6.3, ojo: 0.383, w: 7 }),   // en línea con f0 → f12: la toma filtrada pasa EXACTA por C0 en f0 (bucle con H)
  S(0, c(1.02, 1.38, -0.06), c(0.0, 1.13, 0.02), 100, { giro: 4, ojo: 0.36, w: 7 }),                 // «He»: la CARA, el barril en las manos y el chorro
  S(12, c(1.2, 1.42, 0.4), c(-0.12, 1.11, -0.1), 101, { giro: 2, ojo: 0.34, w: 7 }),
  S(22, c(1.55, 1.46, 0.3), c(-0.5, 1.06, -0.55), 104, { giro: 0, ...OPg, w: 8 }),                    // «last»: se abre: la tripulación en horror detrás de él y el barril RUM delante
  S(30, c(1.6, 1.4, 0.75), c(-0.3, 1.0, -0.2), 103, { giro: 1, ...OPg, w: 8 }),                       // «rum»
  S(40, c(1.38, 0.95, 1.65), c(0.3, 0.8, 0.75), 101, { giro: 2, ...OPg, w: 8 }),                      // «overboard»: baja por el barril…
  S(50, c(1.32, 0.1, 2.35), c(0.38, -0.5, 1.28), 102, { giro: -1, ...OPg, w: 8 }),                    // …y cae con el chorro
  S(58, c(1.3, -0.3, 2.55), c(0.25, -1.0, 1.4), 102, { giro: -3, ...OPg, w: 8 }),                     // revienta en el mar; salta el pez (66)
  S(68, c(1.36, -0.22, 2.53), c(0.2, -0.8, 1.4), 101, { giro: -3, ...OPg, w: 8 }),
  S(79, c(1.75, 0.5, 2.3), c(-0.2, 0.25, 0.95), 92, { giro: -2, ojo: 0.28, w: 8 }),   // «ninety-gun»: sube del mar por el casco
  S(88, c(2.35, 1.8, 1.4), hacia(c(2.35, 1.8, 1.4), enNav(9, 7, 6, 88), 3), 62, { giro: -1, ojo: 0.12, w: 8 }),
  S(97, TELE, hacia(TELE, enNav(9, 7, 6, 97), 3), 38, { giro: -1, ojo: 0.04, w: 8 }),               // «warship»: el navío llena el cuadro (teleobjetivo); dispara en «closing» (98)
  S(108, mas(TELE, [0.3, 0.3, -0.2]), hacia(mas(TELE, [0.3, 0.3, -0.2]), enF([0, -1.5, 0], 108), 3), 27, { giro: 0, ojo: 0.04, w: 9 }),
  // VUELO por el mar (108-150) con la mirada en el capitán enemigo: del teleobjetivo a su borda; plano medio con su tripulación
  ...vuelo(112, 150, mas(TELE, [0.4, 0.4, -0.3]), P150(150), (f) => enF([0, -1.2, 0], f), (f) => enF([0, 0.05, 0], f), 28, 100, 9, { giro: 2, ojo: 0.2, w: 10 }),
  S(158, enF([0.41, -0.31, 1.63], 158), enF([0.01, 0.05, 0.0], 158), 100, { giro: 2, ojo: 0.27, w: 11 }),
  S(170, enF([0.4, -0.3, 1.6], 170), enF([0.02, 0.05, 0.0], 170), 100, { giro: 2, ojo: 0.27 }),
  S(192, enF([0.38, -0.28, 1.55], 192), enF([0.1, 0.02, 0.1], 192), 99, { giro: 0, ojo: 0.27 }),
  S(210, enF([0.36, -0.24, 1.43], 210), enF([0.16, -0.02, 0.2], 210), 98, { giro: -2, ojo: 0.26 }),    // la carcajada: empuje al golpe
  S(219, enF([0.34, -0.21, 1.33], 219), enF([0.22, -0.06, 0.3], 219), 98, { giro: -2, ojo: 0.26, w: 10 }),
  // VUELO DE VUELTA, de espaldas (231-264): el navío se aleja y entran por abajo nuestra borda, el cañón y el grumete; «four cannons» con el navío detrás
  ...vuelo(221, 249, enF([0.34, -0.21, 1.33], 221), P262, (f) => enF([0.24, -0.08, 0.32], f), (f) => enF([0.24, -29, 0.32], f), 98, 79, 8, { giro: 1, ojo: 0.1, w: 10 }, -1).slice(1),
  S(258, b(4.95, 1.7, 0.9), enF([0.24, -29, 0.32], 258), 79, { giro: 1 }),
  S(266, b(4.94, 1.7, 0.88), enF([0.24, -29, 0.32], 266), 79, { giro: 1 }),                         // (7-dic) llega ANTES de la palmada (263-280) y más lejos: grumete ≈ 45 %
  S(278, b(4.92, 1.69, 0.85), enF([0.24, -31, 0.32], 278), 79, { giro: 1 }),                          // el grumete, su cañón y el navío detrás: la palmada
  // (7-dic, pasada final) «ninety»: ZUM de teleobjetivo en progresión geométrica (sin tirón) desde el final de la palmada: las tres hileras de cañones llenan el cuadro (antes, fov 45-52: el buque lejos)
  ...[[286, 77], [292, 73], [298, 65], [304, 54], [310, 43], [316, 34], [322, 27], [328, 21.5], [334, 17.5], [340, 15.5]].map(([f, fov]) => { const u = (f - 286) / 54; return S(f, b(4.9 - 0.7 * u, 1.69 + 0.95 * u, 0.83 - 1.1 * u), hacia(b(4.25, 2.6, -0.1), enNav(-7 + 9 * u, 7.2 - 9.1, 7.6, f), 105), fov, { giro: 1 }); }),
  S(352, b(4.1, 2.68, -0.36), hacia(b(4.1, 2.68, -0.36), enNav(4.0, 7.2 - 9.1, 7.6, 352), 105), 15, { giro: 1 }),
];
// ---------------- B 342-405: el espadachín corre a la borda y desenvaina (desde la amura de estribor; empuje al golpe de la espada en la boca) ----------------
const B: ClaveS[] = [
  S(330, b(4.62, 1.52, 0.0), b(1.7, 0.98, 0.4), 76, { giro: 1 }),
  S(342, b(4.6, 1.5, -0.1), b(1.82, 0.98, 0.05), 76, { giro: 1 }),
  S(354, b(4.55, 1.48, -0.3), b(2.05, 1.0, -0.8), 75, { giro: 0 }),
  S(366, b(4.5, 1.45, -0.4), b(2.15, 1.0, -1.15), 74),
  S(380, b(4.42, 1.42, -0.42), b(2.15, 1.03, -1.18), 75),
  S(394, b(4.3, 1.38, -0.45), b(2.15, 1.05, -1.2), 73),                                               // «three… swords»: ≈ 48 % del alto
  S(412, b(4.26, 1.37, -0.47), b(2.15, 1.05, -1.2), 72),
];
// ---------------- B2 406-442 (corte): el cocinero sale por la puerta de la cocina (cara de popa) y coge la sartén ----------------
const B2: ClaveS[] = [
  S(396, b(-6.45, 1.4, 1.75), b(-4.9, 0.92, 0.1), 86, { giro: -1 }),
  S(406, b(-6.4, 1.39, 1.7), b(-4.92, 0.93, 0.12), 86, { giro: -1 }),
  S(430, b(-6.27, 1.35, 1.55), b(-4.98, 0.96, 0.15), 84, { giro: -1, w: 22 }),
  S(442, b(-6.15, 1.35, 1.62), b(-5.2, 0.98, 0.45), 84, { giro: 0 }),                                 // acompaña al cocinero que echa a andar
  S(452, b(-6.05, 1.35, 1.68), b(-5.3, 1.0, 0.7), 84),
];
// ---------------- B3 443-634 (corte): la última gota · el guiño · «weirder» en ojo de pez · ÓRBITA por fuera de babor · anda soplando faroles de perfil · descuelga el último ----------------
const B3: ClaveS[] = [
  S(432, b(4.5, 1.37, 1.3), b(2.0, 0.95, 1.55), 70, { giro: 1 }),
  S(443, b(4.45, 1.36, 1.33), b(2.0, 0.95, 1.55), 70, { giro: 1 }),
  S(462, b(4.35, 1.32, 1.36), b(2.0, 0.93, 1.6), 69, { giro: 1 }),                                      // las tres sacudidas
  S(480, b(4.0, 1.1, 1.3), b(2.0, 0.72, 1.45), 66, { giro: 2 }),                                     // «drops»: baja a la gota; el pez salta por la borda
  S(490, b(3.96, 1.08, 1.29), b(2.0, 0.7, 1.44), 65, { giro: 2 }),
  S(505, b(4.1, 1.27, 1.3), b(2.0, 1.0, 1.75), 66, { giro: 0 }),                                      // planta el barril (497) y guiña a cámara (505)
  S(512, b(4.05, 1.3, 1.5), b(2.0, 1.0, 1.7), 70, { giro: 0 }),
  // ÓRBITA por fuera de la regala de babor (512-548): «weirder» con los cuatro de fondo; entra por popa del capitán y se queda DELANTE de él, sobre las cajas
  S(520, b(3.5, 1.5, 2.9), b(1.9, 1.0, 1.5), 84, { giro: -1, ojo: 0.1 }),
  S(527, b(2.3, 1.65, 3.5), b(1.7, 1.0, 1.3), 92, { giro: -1, ojo: 0.2 }),
  S(534, b(1.0, 1.75, 2.7), b(1.5, 1.0, 1.4), 96, { giro: 0, ojo: 0.28 }),
  S(541, b(0.1, 1.62, 1.7), b(1.75, 1.0, 1.7), 98, { giro: 0, ojo: 0.32 }),
  S(556, b(-0.3, 1.55, 1.2), b(1.6, 1.0, 1.7), 98, { giro: 1, ojo: 0.34 }),
];
// ---------------- B5 546-634 (corte en «Then he walks», 7-dic): desde dentro de la cubierta, de cara a la banda de babor: el capitán anda ENTERO soplando faroles y descuelga el último ----------------
// (antes la cámara iba sobre la pila de cajas y le tapaba el cuerpo; el grumete (1,97; 0,72) y la pila (−0,3; 1,45) quedan fuera, a los lados)
const B5: ClaveS[] = [
  S(536, b(1.05, 1.3, 0.35), b(1.55, 1.0, 1.75), 98, { giro: 0, ojo: 0.32 }),
  S(546, b(1.0, 1.3, 0.3), b(1.5, 1.0, 1.7), 98, { giro: 0, ojo: 0.32 }),
  S(575, b(0.75, 1.28, -0.3), b(1.0, 1.02, 1.3), 98, { giro: 0, ojo: 0.32 }),                        // 2.º soplo
  S(600, b(0.75, 1.28, -0.2), b(0.9, 1.03, 1.45), 98, { giro: 0, ojo: 0.32 }),                       // el soplo gigante
  S(618, b(0.55, 1.3, 0.25), b(0.42, 1.12, 1.85), 95, { giro: -1, ojo: 0.3 }),                        // «except one»: descuelga el farol 2
  S(634, b(0.5, 1.3, 0.3), b(0.42, 1.12, 1.86), 94, { giro: -1, ojo: 0.3 }),
  S(646, b(0.49, 1.3, 0.32), b(0.42, 1.12, 1.86), 94, { giro: -1, ojo: 0.3 }),
];
// ---------------- C 635-974 (corte en «But»): la pipa · el vuelo · el susurro · el farol al barril y los tres martillazos · las balas cada vez más cerca · «he waits» · los ojos ----------------
const C: ClaveS[] = [
  // (7-dic) la PIPA entera, de frente al cocinero (desde la amura de babor: el espadachín queda detrás del capitán, sin espadas cruzando caras) y, SIN CORTE, el manotazo
  S(623, b(3.5, 1.32, 1.45), b(1.82, 0.74, -0.51), 76, { giro: 1 }),
  S(635, b(3.45, 1.3, 1.4), b(1.82, 0.74, -0.51), 76, { giro: 1 }),
  S(652, b(3.38, 1.26, 1.32), b(1.83, 0.77, -0.54), 75, { giro: 1 }),                                  // raspa la cerilla (650)
  S(668, b(3.3, 1.22, 1.25), b(1.86, 0.82, -0.6), 74, { giro: 1 }),                                   // chupa: empuje lento
  S(682, b(3.28, 1.22, 1.24), b(1.9, 0.84, -0.66), 76, { giro: 0 }),                                  // el capitán entra por la derecha con el farol
  S(690, b(3.65, 1.5, 1.55), b(1.45, 0.7, 0.0), 100, { giro: -1, ojo: 0.34 }),                           // «slapped»: se abre con el manotazo
  S(712, b(3.62, 1.5, 1.55), b(1.1, 0.62, 0.8), 100, { giro: -1, ojo: 0.34 }),                          // el vuelo, el choque (699) y el grumete que caza la pipa
  S(725, b(3.9, 1.45, 1.35), b(1.7, 0.95, 1.6), 82, { giro: 0, ojo: 0.1 }),
  S(736, b(4.0, 1.42, 1.25), b(2.0, 1.1, 1.8), 66, { giro: 0 }),                                       // «Not one spark»: el susurro (GOLPE: cara, dedo y farol), plano medio corto
  S(764, b(3.95, 1.41, 1.27), b(2.0, 1.1, 1.8), 66, { giro: 0 }),
  S(784, b(4.45, 1.5, 1.2), b(2.0, 0.85, 1.25), 72, { giro: 0 }),                                       // (7-dic) se ABRE: capitán entero, barril y manos para todo el farol al barril
  S(812, b(4.4, 1.5, 1.0), b(2.0, 0.84, 1.23), 72, { giro: 0 }),                                       // mete el farol (806), la tapa (834)
  S(832, b(4.1, 1.48, 0.5), b(2.0, 0.84, 1.25), 72, { giro: 1 }),                                      // órbita lenta hacia su frente: las rendijas de luz dan a cámara
  S(852, b(3.95, 1.46, 0.4), b(2.0, 0.85, 1.3), 72, { giro: 1 }),                                     // martillazos (840, 850, 860)
  S(866, b(3.5, 1.38, 0.7), b(2.0, 0.95, 1.58), 68, { giro: 0 }),                                      // 3.º, en el dedo: empuje (golpe)
  S(882, b(2.8, 1.32, -0.1), b(1.6, 0.98, 1.82), 98, { giro: -2, ojo: 0.36 }),                         // «Cannonballs land closer and closer»: ojo de pez con la cadena y las columnas detrás
  S(930, b(2.72, 1.3, 0.0), b(1.62, 1.0, 1.82), 100, { giro: -2, ojo: 0.38 }),
  S(950, b(2.45, 1.25, 0.35), b(1.85, 1.06, 1.82), 100, { giro: -1, ojo: 0.38 }),                      // «but he waits»: impasible a cámara
  S(964, b(2.45, 1.25, 0.3), b(1.65, 1.06, 1.82), 100, { giro: -1, ojo: 0.38 }),                       // el grumete cuenta con el dedo
  S(978, b(2.02, 1.14, 1.12), b(2.0, 1.12, 1.8), 99, { giro: 0, ojo: 0.36 }),                          // los ojos fijos (el corte los iguala con los dientes)
  S(990, b(2.0, 1.13, 1.2), b(2.0, 1.12, 1.8), 99, { giro: 0, ojo: 0.36 }),
];
// ---------------- D 975-1015 (corte): ojo de pez de los dientes del capitán enemigo ----------------
const D: ClaveS[] = [
  S(965, enF([0.2, 0.02, 0.86], 975), enF([0.06, -0.02, 0.0], 975), 108, { giro: -5, ojo: 0.44 }),
  S(975, enF([0.2, 0.02, 0.84], 975), enF([0.06, -0.02, 0.0], 975), 108, { giro: -5, ojo: 0.44 }),
  S(1003, enF([0.24, 0.0, 0.74], 1003), enF([0.1, -0.03, 0.0], 1003), 108, { giro: -7, ojo: 0.46 }),
  S(1015, enF([0.26, -0.02, 0.7], 1015), enF([0.12, -0.04, 0.0], 1015), 109, { giro: -7, ojo: 0.46 }),
  S(1030, enF([0.27, -0.02, 0.68], 1015), enF([0.13, -0.04, 0.0], 1015), 109, { giro: -7, ojo: 0.46 }),
];
/** anchos de filtro afinados por out/piratas/anim_pro/ajusta_w.ts (0 tirones): W_AJ[toma][i] = w de la clave i */
const W_AJ: Record<string, number[]> = {A:[7,7,7,8,15,17,24,24,24,22,24,21,21,15,11,11,10,10,10,10,10,10,10,11,12,12,20,23,24,24,24,24,24,24,23,19,20,12,15,15,12,12,12],B:[12,12,12,12,12,12,12],B2:[12,12,22,12,12],B3:[12,12,12,12,12,12,12,12,12,12,12,12],B5:[12,12,12,12,12,12,12],C:[12,12,12,14,14,12,12,12,12,12,12,12,12,12,12,12,12,12,12,12,12],D:[12,12,12,12,12]};
export const _CLAVES_S: Record<string, { f0: number; f1: number; cl: ClaveS[] }> = {};
export const _suaveCam = suaveCam;
const tomaS = (id: string, f0: number, f1: number, cl: ClaveS[], que: string, w = 12): TomaPI => { const c2 = cl.map((k, i) => ({ ...k, w: W_AJ[id]?.[i] ?? k.w ?? w })); _CLAVES_S[id] = { f0, f1, cl: c2 }; return { id, f0, f1, cam: suaveCam(c2, f0, f1, w), que }; };

// ================= 1016-1947 (animador jefe + DF de T5-T8, 7-dic): CÁMARA SUAVE Y MÁS LEJOS, CON MENOS SALTOS =================
// Adenda del usuario (7-dic): «la cámara viajando más suave y planos algo más lejanos». Antes: 24 barridos de 4-8 f entre reposos secos (25 tirones).
// Ahora: `suaveCamF` (la misma toma filtrada de 0-1015, pero con claves ANCLADAS a un casco / al barril que se evalúan en su fotograma),
// VUELOS de ≥ 14 f entre sitios cercanos y solo 4 cortes secos (1016, 1208, 1463, 1857) + 2 CORTINILLAS tapadas (TAPADOS):
//   1352 apagón de «lantern» → la llama de la vela (de punto ámbar a punto ámbar)   ·   1578 iris sobre el farol-bombilla → el farol del barril.
// El actor ocupa ~30-45 % del alto; primer plano solo en los golpes (ojo en la lente, empapado, pez borracho, haki).
type AnclaF = (F: number) => { pos: V3; mira: V3 };
type ClaveSF = { f: number; at: AnclaF; fov: number; giro: number; ojo: number; w?: number };
const SF = (f: number, at: AnclaF, fov: number, o: Partial<ClaveSF> = {}): ClaveSF => ({ f, at, fov, giro: 0, ojo: fov >= 97 ? 0.32 : 0, ...o });
/** anclas: balandra (cubierta local, m) · cara del capitán enemigo (ejes del navío) · mundo · barril a la deriva de T7 (s, y, lat) */
const sB = (f: number, p: V3, m: V3, fov: number, o: Partial<ClaveSF> = {}) => SF(f, (F) => ({ pos: enB(p[0], p[1], p[2], F), mira: enB(m[0], m[1], m[2], F) }), fov, o);
const sN = (f: number, p: V3, m: V3, fov: number, o: Partial<ClaveSF> = {}) => SF(f, (F) => ({ pos: enF(p, F), mira: enF(m, F) }), fov, o);
const sW = (f: number, p: V3, m: V3, fov: number, o: Partial<ClaveSF> = {}) => SF(f, () => ({ pos: p, mira: m }), fov, o);
const sR = (f: number, d: V3, m: V3, fov: number, o: Partial<ClaveSF> = {}) => SF(f, (F) => { const q = BARRIL7(F); return { pos: W7(q[0] + d[0], q[1] + d[2], d[1]), mira: W7(q[0] + m[0], q[1] + m[2], m[1]) }; }, fov, o);
const s6 = (f: number, a: [number, number], y: number, q: [number, number], ym: number, fov: number, o: Partial<ClaveSF> = {}) => { const p = P6(a[0], a[1]), m = P6(q[0], q[1]); return sB(f, [p[0], y, p[1]], [m[0], ym, m[1]], fov, o); };
/** como suaveCam, con claves ancladas: cada muestra evalúa sus dos claves en SU fotograma (el filtro simétrico no retrasa un casco que avanza a velocidad constante) */
const suaveCamF = (K0: ClaveSF[], f0: number, f1: number, wDef = 12) => {
  const K = [...K0].sort((x, y) => x.f - y.f), n = K.length, PASO = 4; f1 += 1; let T: Float64Array | null = null;
  const lin = (f: number, out: number[]) => { let i = 0; while (i < n - 2 && f >= K[i + 1].f) i++; const A = K[i], B = K[Math.min(i + 1, n - 1)], u = Math.min(1, Math.max(0, (f - A.f) / Math.max(1e-6, B.f - A.f))), fe = Math.min(f1 - 1, Math.max(f0, f)), a = A.at(fe), q = B.at(fe);
    for (let j = 0; j < 3; j++) { out[j] = a.pos[j] + (q.pos[j] - a.pos[j]) * u; out[3 + j] = a.mira[j] + (q.mira[j] - a.mira[j]) * u; }
    out[6] = A.fov + (B.fov - A.fov) * u; out[7] = A.giro + (B.giro - A.giro) * u; out[8] = A.ojo + (B.ojo - A.ojo) * u; return (A.w ?? wDef) + ((B.w ?? wDef) - (A.w ?? wDef)) * u; };
  const tabla = () => { const N = (f1 - f0) * PASO + 1, t = new Float64Array(N * 9), tmp = new Array(9).fill(0), ac = new Array(9).fill(0);
    for (let i = 0; i < N; i++) { const f = f0 + i / PASO, w = lin(f, tmp); let sw = 0; ac.fill(0);
      for (let tau = -w; tau <= w; tau += 1) { const p = 1 - Math.abs(tau) / w; if (p <= 0) continue; lin(f + tau, tmp); sw += p; for (let j = 0; j < 9; j++) ac[j] += p * tmp[j]; }
      for (let j = 0; j < 9; j++) t[i * 9 + j] = ac[j] / sw; }
    return t; };
  const ev = (F: number) => { T ??= tabla(); const x = Math.min((f1 - f0) * PASO, Math.max(0, (F - f0) * PASO)), i = Math.min((f1 - f0) * PASO - 1, Math.floor(x)), u = x - i, g = (j: number) => T![i * 9 + j] + (T![(i + 1) * 9 + j] - T![i * 9 + j]) * u;
    return { pos: [g(0), g(1), g(2)] as V3, mira: [g(3), g(4), g(5)] as V3, fov: g(6), giro: g(7), ojo: g(8) }; };
  return (F: number): Toma => ({ ...ev(F), barrido: 0 });
};
const CAE5: V3 = (() => { const p = enB(2.0, 0, 2.82, 1051); return [p[0], 0, p[2]]; })();   // donde cae el barril (Piratas5.barril5: chapuzón en f1051)
// ---------------- E 1016-1207: el barril por la borda · baja con él al agua · VUELO a la popa (timón, bandazo) · se abre a los cuatro con el navío pasando ----------------
const E: ClaveSF[] = [
  sB(1004, [3.65, 1.52, 3.95], [1.65, 1.0, 1.65], 66, { giro: 1, w: 30 }),
  sB(1016, [3.6, 1.5, 3.9], [1.65, 1.0, 1.65], 66, { giro: 1, w: 30 }),                                    // la regala de estribor desde fuera: barril, capitán y grumete enteros
  sB(1036, [3.75, 1.52, 4.22], [1.75, 0.9, 1.9], 68, { w: 30 }),
  sB(1045, [3.6, 1.15, 4.3], [1.95, 0.25, 2.5], 76, { w: 30 }),                                               // «rolls»: acompaña al barril que rueda…
  sW(1056, mas(CAE5, [-2.6, 1.15, 2.3]), mas(CAE5, [0.3, 0.2, 0]), 82, { giro: -1, w: 30 }),       // …y baja con él al agua: el chapuzón (1051)
  // VUELO por fuera del costado hasta la aleta de estribor: el capitán al timón, «turns hard» y el bandazo (sin atravesar nada)
  sB(1070, [-8.2, 3.2, 5.2], [-5.4, 1.0, 0.4], 58, { giro: 0, w: 26 }),   // (7-dic, director) desde popa: la cocina queda DETRÁS de la gente (antes la tapaba y solo asomaban cabezas)                             // (7-dic, pasada final) «and»: se separa del casco y sube: la popa entera con el capitán llegando al timón (antes: 1066-1080 solo casco oscuro)
  sB(1086, [-8.6, 3.1, 3.9], [-5.45, 0.95, 0.3], 60, { giro: 1, w: 20 }),   // (7-dic, director) más alta: se ven los cuerpos por encima de la borda, no solo cabezas
  sB(1108, [-8.5, 3.0, 3.75], [-5.45, 0.95, 0.3], 60, { giro: 2, w: 30 }),
  // se abre: los cuatro aguantando la respiración y el navío, enorme, pasando por babor; empuje lento hasta soltar el aire
  sB(1126, [-7.95, 2.7, 2.95], [-5.45, 0.9, 0.3], 68, { w: 30 }),
  sB(1150, [-7.85, 2.6, 2.88], [-5.45, 0.93, 0.3], 67),
  sB(1196, [-7.6, 2.4, 2.7], [-5.4, 0.98, 0.28], 65),
  sB(1210, [-7.55, 2.18, 2.66], [-5.4, 1.0, 0.28], 65),
];
// ---------------- F 1208-1351 (corte): el capitán enemigo y su catalejo · el OJO en la lente · las portas · la burbuja · el vigía y su farol · se aleja: solo quedan los faroles ----------------
const F_: ClaveSF[] = [
  // (7-dic, pasada final) «So why would ninety cannons»: desde fuera y desde abajo: las TRES hileras de portas abiertas con sus bocas y él arriba, en la borda; se acerca a las bocas y sube hasta él
  sN(1196, [-3.7, -8.3, 9.8], [0.5, -4.0, 0.9], 80, { giro: 2, w: 15 }),
  sN(1208, [-3.5, -8.2, 9.5], [0.5, -4.0, 0.9], 80, { giro: 2, w: 15 }),                                    // «So why would ninety cannons»: a ras del costado: la ola de luz por las portas
  sN(1226, [-1.5, -5.6, 5.5], [1.0, -3.6, 0.9], 75, { giro: 1, w: 15 }),                              // «ninety»: las hileras, legibles
  sN(1245, [-0.5, -4.7, 4.6], [0.9, -2.7, 0.85], 74, { giro: 0, w: 15 }),                            // «cannons»: las bocas en fila, grandes, abajo; él arriba, en la borda
  sN(1258, [1.0, 0.3, 2.8], [0.3, 0.2, 0.55], 58, { giro: -1, w: 18 }),                         // sube hasta él, por el lado LIBRE de su cara: el catalejo de tres cuartos, hacia cámara
  sN(1264, [0.92, 0.22, 2.4], [0.32, 0.19, 0.55], 56, { giro: -2 }),                             // clac · clac · clac: el tubo crece hacia cámara; media cara y su ojo, iluminados
  sN(1283, [0.9, 0.2, 2.25], [0.33, 0.18, 0.55], 55, { giro: -2 }),                              // GOLPE «follow a barrel?»: la lucecita en la lente
  sN(1298, [4.2, -0.1, 2.5], [3.2, 0.3, 0.0], 58, { giro: 1 }),                                   // «at night»: recorre la borda hasta el vigía que bosteza junto a su farol (apagón)
  sN(1322, [4.1, -0.1, 2.4], [3.2, 0.3, 0.0], 57, { giro: 1 }),
  sN(1348, [11, 1.5, 21], [-1, -2.2, 0], 64, { w: 14 }),                                           // «nothing but its lantern»: se aleja: silueta y puntos ámbar
  sN(1358, [11.6, 1.6, 22.2], [-1, -2.2, 0], 64, { giro: 0 }),
];
// ---------------- F2 1352-1462 (cortinilla: del punto ámbar a la llama): la VELA cerca y la HOGUERA lejos, del mismo tamaño; «far away»: tras el hombro, la línea hasta la hoguera ----------------
const F2: ClaveSF[] = [
  s6(1340, [-1.72, 0.87], 1.44, [1.0, 0.1], 1.4, 100, { giro: 0 }),
  s6(1352, [-1.66, 0.86], 1.43, [1.0, 0.1], 1.4, 100, { giro: 0 }),
  s6(1400, [-1.5, 0.85], 1.42, [1.0, 0.1], 1.4, 100, { giro: 0 }),
  s6(1424, [-1.46, 0.85], 1.42, [1.0, 0.1], 1.4, 100, { giro: 0 }),
  s6(1448, [-1.2, 0.8], 1.5, [1.0, 0.32], 1.46, 97, { giro: -1 }),                               // «far away»: empuja hacia la hoguera; la línea de tiza
  s6(1470, [-1.16, 0.8], 1.5, [1.0, 0.32], 1.46, 97, { giro: -1 }),
];
// ---------------- F3 1463-1577 (corte): baja el catalejo, duda, vuelve a mirar; la burbuja: un resplandor… y la tiza le dibuja el barco; asiente ----------------
const F3: ClaveSF[] = [
  sN(1451, [2.12, -0.2, 2.62], [0.45, 0.4, 0.45], 62),
  sN(1463, [2.1, -0.2, 2.6], [0.45, 0.4, 0.45], 62),
  sN(1500, [2.0, -0.2, 2.5], [0.5, 0.42, 0.45], 62),
  sN(1550, [1.95, -0.18, 2.45], [0.5, 0.42, 0.45], 61, { giro: 1 }),
  sN(1577, [1.8, -0.15, 2.25], [0.45, 0.4, 0.45], 60, { giro: 1 }),
  sN(1590, [1.78, -0.15, 2.22], [0.45, 0.4, 0.45], 60, { giro: 1 }),
];
// ---------------- G 1578-1856 (iris): con el barril a ras del agua y el navío detrás · lo adelanta y lo sigue de costado entre las rocas (pinball) · el choque ·
//                  sube al cielo: AMANECE (cambio de luz limpio) · baja con la gaviota al buque partido · el empapado (OP) · el ron y los peces · el pez borracho ----------------
const G: ClaveSF[] = [
  sR(1566, [-3.0, 0.62, 1.35], [2.5, 1.2, -0.5], 84, { giro: 1 }),
  sR(1578, [-2.9, 0.6, 1.3], [2.5, 1.2, -0.5], 84, { giro: 1 }),                                   // «But the current…»: el barril delante, el navío enorme detrás
  sR(1604, [-2.7, 0.62, 1.5], [2.5, 0.95, -0.5], 84, { giro: -1, w: 22 }),
  sR(1624, [-2.2, 2.4, 4.6], [0.8, 0.3, -0.8], 80, { giro: 0, w: 24 }),                            // «straight onto»: se abre al costado y por encima: rocas, cartel y la proa detrás
  sR(1657, [-2.0, 2.3, 4.4], [1.0, 0.3, -0.8], 78, { giro: 1, w: 14 }),                             // el pinball (1622, 1634, 1646) y el choque (1656)
  sW(1688, W7(8, 20, 7.5), W7(1.5, 1, 4.2), 92, { giro: -1, w: 18 }),                             // «So by sunrise»: grúa hacia atrás y arriba, sin dejar de mirar el arrecife: amanece y los barriles saltan por delante
  sW(1706, W7(10, 35, 12), W7(0, 0, 5), 100, { giro: -2, w: 32 }),                                 // «the mighty warship»: baja con la gaviota: el buque partido como un huevo
  sW(1714, W7(10, 34.6, 11.8), W7(0, 0, 5), 100, { giro: -2, w: 32 }),
  sW(1736, W7(6.88, 2.82, 1.18), W7(6.5, 2.62, 1.0), 99, { giro: 1, ojo: 0.36, w: 32 }),           // GOLPE «like an egg»: el empapado, abrazado al barril (cara ≥ 45 %)
  sW(1768, W7(6.86, 2.81, 1.18), W7(6.5, 2.62, 1.0), 99, { giro: 1, ojo: 0.36, w: 32 }),
  sW(1790, W7(9.0, 4.1, 1.05), W7(5.4, 2.2, 1.9), 100, { giro: -1, w: 32 }),                                 // «Its rum pours out»: se abre: él delante, la grieta mana ron detrás, los peces saltan
  sW(1808, W7(8.9, 4.05, 1.05), W7(5.4, 2.2, 1.85), 100, { giro: -1, w: 32 }),
  sW(1832, W7(9.75, 5.05, 0.55), W7(8.6, 4.4, 0.36), 72, { giro: 2, w: 20 }),                      // «the fish finally get their drink»: el pez borracho, de frente; él, detrás
  sW(1868, W7(9.7, 5.0, 0.55), W7(8.6, 4.4, 0.37), 70, { giro: 2 }),
];
// ---------------- H 1857-1947 (corte): amanecer en nuestra cubierta; EL HAKI (1857-1890); sube al vigía; baja a la tripulación y entra en el encuadre de f0 (bucle) ----------------
const cW = (f: number, p: V3, m: V3, fov: number, o: Partial<ClaveSF> = {}) => sW(f, mas(CAP, p), mas(CAP, m), fov, o);
/** (7-dic, pasada final del haki) CORTE del plano del capitán al plano de los rivales: fotograma de escena (lo tapa un fotograma de impacto rojo y negro: TAPADOS) */
export const HAKI_CORTE = 1882, HAKI_CORTE_K = 1870;   // HAKI_CORTE_K: corte del plano general al plano del capitán, al empezar la carga (lo tapa un fotograma oscuro)
const H: ClaveSF[] = [
  cW(1845, [1.62, 1.55, -1.6], [-0.9, 1.42, 0.1], 100, { giro: 1 }),
  cW(1857, [1.5, 1.53, -1.48], [-0.9, 1.42, 0.1], 100, { giro: 1 }),                               // el capitán delante, de frente; detrás y arriba, la regala por la que abordan
  cW(1870, [1.36, 1.5, -1.34], [-0.86, 1.42, 0.1], 100, { giro: 1 }),
  cW(1882, [1.3, 1.49, -1.28], [-0.84, 1.42, 0.1], 100, { giro: 1 }),
];
// ---------------- HK 1870-1881 (corte tapado por el fotograma oscuro de la carga): EL CAPITÁN de cintura arriba, de frente y un poco desde abajo: carga y golpe; empuje lento ----------------
const HK_: ClaveSF[] = [
  cW(1858, [1.3, 1.22, -0.77], [0.0, 1.12, 0.0], 66, { giro: 0, ojo: 0 }),
  cW(1870, [1.24, 1.21, -0.73], [0.0, 1.12, 0.0], 64, { giro: 0, ojo: 0 }),
  cW(1878, [1.15, 1.19, -0.68], [0.0, 1.13, 0.0], 61, { giro: -1, ojo: 0 }),                       // GOLPE (o1846): suelta la onda
  cW(1894, [1.05, 1.17, -0.62], [0.0, 1.13, 0.0], 58, { giro: -1, ojo: 0 }),
];
// ---------------- H2 1882-1947 (corte tapado por el fotograma de impacto): los RIVALES a su altura, en fila sobre la regala (caída en cadena); se abre a la tripulación; bucle ----------------
const H2: ClaveSF[] = [
  cW(1870, [0.1, 2.33, -0.3], [-2.6, 2.26, 0.5], 99, { giro: -3 }),
  cW(1882, [-0.35, 2.32, -0.3], [-2.6, 2.26, 0.5], 99, { giro: -3 }),                              // ojo de pez a un palmo de sus caras: ojos en blanco, espuma
  cW(1899, [-1.85, 2.3, -0.2], [-3.8, 2.25, 0.45], 99, { giro: -2 }),                              // avanza por la fila con la onda
  cW(1906, [-0.6, 2.8, -1.2], [-2.3, 1.95, 0.3], 100, { giro: 0 }),                                // sube y pasa por ENCIMA de la tripulación (no cruza a nadie)
  cW(1914, [1.3, 1.48, -1.15], [-0.6, 1.25, 0.1], 100, { giro: 2 }),                               // «a warship hunts them»: se abre a la tripulación; gimen
  cW(1922, [1.05, 1.42, -0.95], [-0.05, 1.15, 0.12], 100, { giro: 5, w: 10 }),                         // «reaches»
  cW(N_F - 14, [1.02 - 0.21, 1.38 - 0.047, -0.06 - 0.537], [0.14, 1.153, 0.16], 98.8, { giro: 6.3, ojo: 0.383, w: 7 }),   // = A[0] (f −14): en línea con f0 → f12
  cW(N_F, [1.02, 1.38, -0.06], [0.0, 1.13, 0.02], 100, { giro: 4, ojo: 0.36, w: 7 }),              // = C0: el fotograma 0
  cW(N_F + 12, [1.2, 1.42, 0.4], [-0.12, 1.11, -0.1], 101, { giro: 2, ojo: 0.34, w: 7 }),          // = A[2]: sigue como la toma A (el filtro pasa exacto por C0)
];
/** anchos de filtro por clave de 1016-1947 (afinados con el medidor: out/piratas/anim_pro58/medir58.ts) */
const W58: Record<string, number[]> = {};
const tomaSF = (id: string, f0: number, f1: number, cl: ClaveSF[], que: string, w = 12): TomaPI => ({ id, f0, f1, cam: suaveCamF(cl.map((k, i) => ({ ...k, w: W58[id]?.[i] ?? k.w ?? w })), f0, f1, w), que });
/** cortinillas: cambios de sitio TAPADOS por la imagen (no son tirones ni cortes secos): fotograma en que cambia la toma */
export const TAPADOS = [1352, 1578, HAKI_CORTE_K, HAKI_CORTE];
const BARRIDOS_T58 = [{ f0: 1351, f1: 1352, que: "cortinilla: apagón de «lantern» → la llama de la vela" }, { f0: 1577, f1: 1578, que: "cortinilla: iris sobre el farol" }, { f0: HAKI_CORTE_K - 1, f1: HAKI_CORTE_K, que: "cortinilla: fotograma oscuro al empezar la carga del haki (del plano general al capitán)" }, { f0: HAKI_CORTE - 1, f1: HAKI_CORTE, que: "cortinilla: fotograma de impacto rojo y negro del haki (del capitán a los rivales)" },
  { f0: 1620, f1: 1660, que: "sigue al barril entre las rocas" }];

// ---------------- montaje ----------------
export type TomaPI = { id: string; f0: number; f1: number; cam: (F: number) => Toma; que: string };
export const TOMAS: TomaPI[] = [
  tomaS("A", 0, 341, A, "gancho: órbita, chorro al mar y navío; vuelo al enemigo y burla; vuelo de vuelta; cañones y portas"),
  tomaS("B", 342, 405, B, "el espadachín desenvaina"),
  tomaS("B2", 406, 442, B2, "el cocinero sale de la cocina con la sartén"),
  tomaS("B3", 443, 545, B3, "la última gota; el guiño; weirder; órbita"),
  tomaS("B5", 546, 634, B5, "anda soplando faroles; descuelga el último"),
  tomaS("C", 635, 974, C, "la pipa del cocinero; el cocinero vuela; el susurro; el barril sellado; las balas; los ojos fijos"),
  tomaS("D", 975, 1015, D, "OP de los dientes del enemigo"),
  tomaSF("E", 1016, 1207, E, "el barril por la borda; vuelo a la popa: timón y bandazo; los cuatro y el navío que pasa", 30),
  tomaSF("F", 1208, 1351, F_, "el enemigo y su catalejo; el ojo; las portas; la burbuja; el vigía; se aleja: solo faroles", 18),
  tomaSF("F2", 1352, 1462, F2, "la vela cerca y la hoguera lejos"),
  tomaSF("F3", 1463, 1577, F3, "un resplandor y la tiza: el barco entero; asiente"),
  tomaSF("G", 1578, 1856, G, "el barril a la deriva; pinball; amanece; buque partido; empapado; ron y peces", 17),
  tomaSF("H", 1857, HAKI_CORTE_K - 1, H, "amanecer en nuestra cubierta: abordan y el jefe salta"),
  tomaSF("HK", HAKI_CORTE_K, HAKI_CORTE - 1, HK_, "EL HAKI: el capitán de cintura arriba, carga y golpe"),
  tomaSF("H2", HAKI_CORTE, N_F - 1, H2, "los rivales a su altura: caída en cadena; se abre a la tripulación; el encuadre del gancho, que empalma con f0"),
];
/** cortes secos: el primer fotograma de cada toma salvo la primera (342 es el tapado por el mástil) */
export const CORTES = TOMAS.slice(1).map((t) => t.f0).filter((f) => !TAPADOS.includes(f));
/** barridos (unión rápida dentro de una toma) */
export const BARRIDOS = [/* 0-1015 (7-dic): sin barridos; solo los dos VUELOS suaves entre barcos (> 3 m/f, 0 tirones en el medidor) */ { f0: 106, f1: 130, que: "vuelo al navío con la mirada en el capitán enemigo" }, { f0: 236, f1: 270, que: "vuelo de vuelta, de espaldas, hasta nuestros cañones" },
  ...BARRIDOS_T58];

/** pulso de cámara en mano: 1-2 cm y 0,1° con ciclos de 2-5 s; el catalejo (golpe 13) tiembla más */
const pulso = (F: number, A_: number): V3 => [A_ * Math.sin(F * 0.071 + 1.3) + 0.5 * A_ * Math.sin(F * 0.173), 0.7 * A_ * Math.sin(F * 0.093 + 0.4), A_ * Math.sin(F * 0.057 + 2.1)];
export const camPI = (F: number): Toma => {
  const f = ((F % N_F) + N_F) % N_F, t = TOMAS.find((x) => f >= x.f0 && f < x.f1 + 1) ?? TOMAS[0]   /* (7-dic) F fraccionario (voz v2) entre dos tomas: sigue en la anterior hasta el corte */, c = t.cam(f);
  const catalejo = false, a = (catalejo ? 0.05 : 0.012) * Math.min(1, f / 24, (N_F - f) / 24) /* bucle: el pulso vale 0 en el empalme */, p = pulso(f, a), m = pulso(f + 400, a * (catalejo ? 12 : 1.5));
  return { ...c, pos: mas(c.pos, p), mira: mas(c.mira, m) };
};
/** ¿la cámara del fotograma F es ojo de pez? (fov vertical 97-112°) */
export const esOP = (t: Toma) => t.fov >= 97 && t.fov <= 112;
export { NAVIO_EN };
