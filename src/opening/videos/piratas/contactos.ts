// CONTACTOS MEDIDOS de Piratas (orden del usuario, 6-dic): cada apoyo (barril en la regala, manos en el barril o en la borda, pies en la cubierta)
// con un hueco ≤ 1 cm y sin atravesar. La regala se MIDE en la malla del casco (rayos contra barco.costado), no a ojo:
// el ancla `anclas.borda` de mundo.ts queda 13 cm baja y 15 cm por fuera en la balandra (35-45 cm y 65 cm en el navío), así que no vale para apoyar.
// Lo usan el tramo (para colocar), el armazón (manchas de contacto) y auditar_munecos.ts (para medir y fallar).
import * as THREE from "three";
import type { Barco } from "./barco";

/** hueco máximo y penetración tolerada en un apoyo (m) */
export const HUECO_MAX = 0.01, MORDIDA_MAX = 0.003;
/** radio de la mano-bola del muñeco (MED.mano 0,08 D × ESCALA_D 0,5) */
export const R_MANO = 0.04;

const cache = new Map<string, { y: number; z: number; rho: number }>();
/** cima de la regala a la altura x (cubierta local, m) en el lado `lado` (1 estribor +z, −1 babor): y de la cima, z del eje del pasamanos y su radio */
export function cimaRegala(B: Barco, x: number, lado: 1 | -1 = 1) {
  const k = `${B.o.eslora}|${lado}|${Math.round(x * 100)}`, c = cache.get(k); if (c) return c;
  B.g.updateMatrixWorld(true);
  const M = B.cubierta.matrixWorld, inv = new THREE.Matrix4().copy(M).invert(), rc = new THREE.Raycaster(), d = new THREE.Vector3(0, -1, 0).transformDirection(M);
  let best = { y: -9, z: 0 }; const m = B.mediaManga(x);
  for (let z = 0.5 * m; z <= m + 0.4; z += 0.004) { rc.set(new THREE.Vector3(x, 8, z * lado).applyMatrix4(M), d);
    const h = rc.intersectObjects(B.costado, false)[0]; if (h) { const p = h.point.clone().applyMatrix4(inv); if (p.y > best.y) best = { y: p.y, z: p.z }; } }
  const r = { y: best.y, z: best.z, rho: B.o.regalaR }; cache.set(k, r); return r;
}

/** radio del barril (barco.ts `barril`: perfil 0,86-1-0,86 R, R = 0,34 H) a la distancia t del centro por su eje */
export function radioBarril(t: number, H = 0.75) {
  const R = H * 0.34, u = THREE.MathUtils.clamp(t / H, -0.5, 0.5), P = [[-0.5, 0.86], [-0.3, 0.95], [0, 1], [0.3, 0.95], [0.5, 0.86]];
  for (let i = 0; i < P.length - 1; i++) if (u >= P[i][0] && u <= P[i + 1][0]) return R * (P[i][1] + ((P[i + 1][1] - P[i][1]) * (u - P[i][0])) / (P[i + 1][0] - P[i][0]));
  return R * 0.86;
}
export type BarrilPose = { centro: THREE.Vector3; eje: THREE.Vector3 };
/** hueco (m) entre el barril y el pasamanos de la regala en x = centro.x (negativo: se meten) y el punto de apoyo en la cima */
export function huecoBarrilRegala(b: BarrilPose, B: Barco, lado: 1 | -1 = 1, H = 0.75) {
  const cr = cimaRegala(B, b.centro.x, lado), Q = new THREE.Vector3(b.centro.x, cr.y - cr.rho, cr.z), v = Q.clone().sub(b.centro), t = v.dot(b.eje);
  const perp = v.clone().addScaledVector(b.eje, -t), hueco = perp.length() - radioBarril(t, H) - cr.rho;
  const apoyo = Q.clone().addScaledVector(perp.normalize().negate(), cr.rho);   // punto del pasamanos que toca el barril
  return { hueco, apoyo, t, fuera: Math.abs(t) > H / 2 - 0.03 };
}
/** sube o baja el barril (centro.y) hasta que descanse en la regala con `hueco` m (3 mm por defecto) */
export function apoyarBarril(b: BarrilPose, B: Barco, lado: 1 | -1 = 1, hueco = 0.003) {
  const s = Math.max(0.3, Math.sqrt(1 - b.eje.y * b.eje.y));
  for (let i = 0; i < 8; i++) { const h = huecoBarrilRegala(b, B, lado).hueco; b.centro.y += (hueco - h) / s; }
  return b;
}
/** punto de agarre en la superficie del barril: a t del centro por el eje, en la dirección n (perpendicular al eje); centro de la mano-bola */
export function agarreBarril(b: BarrilPose, t: number, n: THREE.Vector3) {
  const nn = n.clone().addScaledVector(b.eje, -n.dot(b.eje)).normalize();
  return b.centro.clone().addScaledVector(b.eje, t).addScaledVector(nn, radioBarril(t) + R_MANO + 0.002);
}
/** hueco (m) entre una mano-bola (centro p) y la superficie del barril; negativo = se mete */
export function huecoManoBarril(p: THREE.Vector3, b: BarrilPose) {
  const v = p.clone().sub(b.centro), t = v.dot(b.eje), perp = v.addScaledVector(b.eje, -t).length();
  return { hueco: perp - radioBarril(t) - R_MANO, fuera: Math.abs(t) > 0.375 };
}
/** hueco (m) entre una mano-bola (centro p, cubierta local) y la cima del pasamanos de la regala */
export function huecoManoRegala(p: THREE.Vector3, B: Barco, lado: 1 | -1 = 1) {
  const cr = cimaRegala(B, p.x, lado), c = new THREE.Vector3(p.x, cr.y - cr.rho, cr.z);
  return { hueco: p.distanceTo(c) - cr.rho - R_MANO, sobre: c.clone().add(p.clone().sub(c).setLength(cr.rho)) };
}
/** apoyo declarado por un tramo: la mano D/I del muñeco toca el barril o la regala de su barco este fotograma */
export type Contacto = { mano: "D" | "I"; sobre: "barril" | "regala"; lado?: 1 | -1 };

/** distancia (m) de un punto a la SUPERFICIE del barril (negativa dentro): duelas abombadas y tapas */
export function distBarril(p: THREE.Vector3, b: BarrilPose, H = 0.75) {
  const v = p.clone().sub(b.centro), t = v.dot(b.eje), perp = v.addScaledVector(b.eje, -t).length();
  if (Math.abs(t) <= H / 2) { const dl = perp - radioBarril(t, H), dt = Math.abs(t) - H / 2; return dl > 0 ? dl : Math.max(dl, dt); }
  const re = radioBarril(H / 2, H), sobra = Math.max(0, perp - re); return Math.hypot(sobra, Math.abs(t) - H / 2);
}
/** aire mínimo entre el barril y un muñeco (cabeza, cuerpo y sombrero), puntos en m de la cubierta */
export const AIRE_BARRIL = 0.03;
