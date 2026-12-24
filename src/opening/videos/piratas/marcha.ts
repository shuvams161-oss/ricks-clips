// «Piratas» — LA MARCHA (7-dic, mundo en movimiento). Los barcos navegan en persecución durante todo el vídeo con MOVIMIENTO RELATIVO:
// en T1-T4 y T8 la referencia es la balandra. El agua, la espuma, los pilares, las nubes y la bruma fluyen a −x (contra su rumbo, que es +x) a VEL m/s,
// y los barcos se quedan en su sistema, así que las anclas y los contactos de los muñecos no cambian.
// En T5-T7 (f1016-1856) la referencia es el AGUA: el barril queda quieto y no fluye nada. Ahí los barcos avanzan de verdad con sus poses
// (BALANDRA_POSE / NAVIO_POSE, que son del agente de T5-T8) y su estela sale de su velocidad respecto al agua (velCasco).
// Todo es una función pura del fotograma y corre en node: sin THREE ni DOM.
//
//   deriva(F)       → cuánto se ha desplazado el agua en x en el fotograma F (m). El mar la resta en su sombreador (Mar.deriva) y el fondo la suma
//                      a su posición (pilares, montañas, nubes y bruma, con su propio paralaje). En el bucle f1947 → f0 vuelve a 0 sin salto.
//   flujo(F)        → velocidad del agua en el mundo (m/s, [vx, vz]): [−VEL, 0] en T1-T4 y T8, [0, 0] en T5-T7.
//   acerca(F)       → cuánto se ha acercado el navío por la línea entre los dos barcos (m): de 0 en f0 a ACERCA_M en f1015, y luego fijo.
//   velCasco(pose, F) → velocidad del casco RESPECTO AL AGUA a lo largo de su proa (m/s). La da la pose por fotograma menos el flujo.
//                      Úsala en T5-T7 para que un casco que avanza por el agua lleve su estela coherente: Mar.estelas[i].vel = velCasco(BALANDRA_POSE, F).
//   estela(pose, L, B, vel) → la entrada de Mar.estelas de un casco: bigote de proa, brazos de la V que se abren y se borran, estela turbulenta
//                      detrás de la popa y espuma del costado. Con vel = 0, el casco solo lleva su anillo.
//   balanceo        → cuánto se amplifica el cabeceo y el balance de las olas (Mar.flotar). Lo comparten mundo.pon, matBalandra y matNavio,
//                      así que las partículas, los muñecos y la cámara montada van con el mismo casco.

export type P2 = [number, number];
/** velocidad de la persecución (m/s, ~6 nudos) */
export const VEL = 3.2;
/** acercamiento total del navío en T1-T4 (m, por la línea navío → balandra) */
export const ACERCA_M = 20;
/** cabeceo y balance: ×1,7 sobre lo que dan las olas (con el oleaje de fondo tranquilo, la ola sola apenas mueve la balandra) */
export const BALANCEO = 1.7;
const N = 1948, T5 = 1016, T8 = 1857;
const wrap = (F: number) => ((F % N) + N) % N;
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

/** ¿el agua fluye en F? (T1-T4 y T8 sí; T5-T7 no) */
export const fluye = (F: number) => { const f = wrap(F); return f < T5 || f >= T8; };
/** desplazamiento del agua en x (m) en el fotograma F (con decimales): T1-T4 baja desde 0; T5-T7 vale 0; T8 llega a 0 en f1948 = f0 (bucle sin salto) */
export const deriva = (F: number): number => { const f = wrap(F); if (f < T5) return (-VEL * f) / 30; if (f < T8) return 0; return (VEL * (N - f)) / 30; };
/** velocidad del agua en el mundo (m/s) */
export const flujo = (F: number): P2 => (fluye(F) ? [-VEL, 0] : [0, 0]);
/** acercamiento del navío (m): arranca y acaba suave y se queda fijo desde f1015 */
export const acerca = (F: number): number => { const f = wrap(F); if (f >= T5) return ACERCA_M; const u = f / (T5 - 1); return ACERCA_M * (0.85 * u + 0.15 * sm(u)); };

export type Pose = { pos: [number, number, number]; ry: number };
/** dirección de la proa de una pose en el plano (x, z): three rota +x local con ry a (cos ry, −sin ry) */
export const proa = (ry: number): P2 => [Math.cos(ry), -Math.sin(ry)];
/** velocidad del casco respecto al agua a lo largo de su proa (m/s), en una pose por fotograma */
export const velCasco = (pose: (F: number) => Pose, F: number): number => {
  const a = pose(F - 1).pos, b = pose(F + 1).pos, w = flujo(F), h = proa(pose(F).ry);
  const vx = ((b[0] - a[0]) * 30) / 2 - w[0], vz = ((b[2] - a[2]) * 30) / 2 - w[1];
  return vx * h[0] + vz * h[1];
};
/** velocidad con la que se pinta la estela en las tomas con el agua fluyendo. El navío no va paralelo (está de costado para enseñar las portas):
 *  se le pinta la marcha de la persecución a lo largo de su proa, así se lee que nos sigue */
export const velPersecucion = (F: number, pose: (F: number) => Pose) => (fluye(F) ? VEL : Math.max(0, velCasco(pose, F)));

export type Estela = { c: P2; dir: P2; L: number; B: number; vel: number };
/** entrada de Mar.estelas para un casco de eslora L y manga B en una pose, a vel m/s respecto al agua */
export const estela = (p: Pose, L: number, B: number, vel: number): Estela => ({ c: [p.pos[0], p.pos[2]], dir: proa(p.ry), L, B, vel });

/** BANDAZOS de los cascos (cañonazos: canonazo.ts los registra en `montar`): casco, fotograma y amplitud (rad de balance) */
export const GOLPES: { casco: "nav" | "bal"; f: number; A: number }[] = [];
/** balance extra del casco en F por los bandazos: sube en ~7 f y se amortigua en ~2 s (lo suman mundo.pon, matBalandra y matNavio) */
export const sacudida = (casco: "nav" | "bal", F: number) => { let r = 0;
  for (const g of GOLPES) { if (g.casco !== casco) continue; const t = (F - g.f) / 30; if (t > 0 && t < 4) r += g.A * Math.sin((2 * Math.PI * t) / 1.0) * Math.exp(-t / 0.7); } return r; };
