// «Piratas» — ROCAS por código (DECORADOS_FICHA §4): pilares de roca con verde arriba (lejanía de todo el vídeo, RC [3] [7]) y bloques
// del arrecife. Cilindro o esfera deformados con ruido de crestas y caras de fractura; foto de Poly Haven (rock_face_03 / cliff_side) llevada a la paleta.
//   root.add(pilar({ alto: 45, radio: 9, semilla: 3 }))     root.add(bloque({ alto: 6, radio: 4, semilla: 1 }))
import * as THREE from "three";
import { piedraPintada } from "../../kit/madera_pintada";

const hs = (x: number, y: number, z: number, s: number) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.3) * 43758.5453; return v - Math.floor(v); };
const ns = (x: number, y: number, z: number, s: number) => { const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
  const u = (t: number) => t * t * (3 - 2 * t), a = u(fx), b = u(fy), c = u(fz), L = (p: number, q: number, t: number) => p + (q - p) * t;
  return L(L(L(hs(ix, iy, iz, s), hs(ix + 1, iy, iz, s), a), L(hs(ix, iy + 1, iz, s), hs(ix + 1, iy + 1, iz, s), a), b), L(L(hs(ix, iy, iz + 1, s), hs(ix + 1, iy, iz + 1, s), a), L(hs(ix, iy + 1, iz + 1, s), hs(ix + 1, iy + 1, iz + 1, s), a), b), c); };
const fbm = (x: number, y: number, z: number, s: number) => { let v = 0, a = 0.5, f = 1; for (let i = 0; i < 4; i++) { v += a * ns(x * f, y * f, z * f, s + i); f *= 2.1; a *= 0.5; } return v; };

const mats = new Map<string, THREE.Material>();
const mat = (k: string, f: () => THREE.Material) => { let m = mats.get(k); if (!m) { m = f(); mats.set(k, m); } return m; };

/** pilar de roca de alto H y radio R (m), un poco más ancho abajo, con estratos, grietas verticales y una tapa verde */
export const pilar = (o: { alto: number; radio: number; semilla?: number; verde?: boolean; tinte?: string; /** (7-dic) 0-1: cuánto se marcan los estratos (1 = como antes) */ estratos?: number; /** grietas verticales pintadas (14 por defecto) */ grietas?: number }) => {
  const s = o.semilla ?? 1, H = o.alto, R = o.radio, geo = new THREE.CylinderGeometry(R * 0.86, R * 1.08, H, 48, 40, false), p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const y = (v.y + H / 2) / H, a = Math.atan2(v.z, v.x), rr = Math.hypot(v.x, v.z);
    if (rr < 1e-3) { p.setY(i, v.y + (y > 0.5 ? fbm(v.x * 0.2, 0, v.z * 0.2, s) * R * 0.25 : 0)); continue; }
    const grieta = Math.pow(Math.abs(Math.sin(a * 5 + fbm(0, y * 3, 0, s) * 3)), 0.25), estrato = 0.04 * (o.estratos ?? 1) * Math.sin(y * H * 0.9 + fbm(a, 0, 0, s) * 3);
    const k = 1 + 0.28 * (fbm(Math.cos(a) * 1.6, y * H / R * 0.5, Math.sin(a) * 1.6, s) - 0.5) + estrato - 0.07 * (1 - grieta) - 0.12 * Math.pow(Math.max(0, y - 0.85) / 0.15, 2);
    p.setXYZ(i, v.x * k, v.y, v.z * k); }
  geo.computeVertexNormals();
  const g = new THREE.Group(), m = new THREE.Mesh(geo, mat("roca" + (o.tinte ?? "") + (o.grietas ?? ""), () => piedraPintada({ base: o.tinte ?? "#d8a27e", metros: 14, semilla: 5, grietas: o.grietas })));
  m.position.y = H / 2 - 1; m.castShadow = true; m.receiveShadow = true; g.add(m);
  if (o.verde !== false) { // tapa de vegetación: bultos verdes que rebosan por el borde (RC [3] [7])
    const mv = mat("verde", () => new THREE.MeshStandardMaterial({ color: "#5f8f3e", roughness: 0.95 })), mv2 = mat("verde2", () => new THREE.MeshStandardMaterial({ color: "#7aa64a", roughness: 0.95 }));
    for (let i = 0; i < 26; i++) { const a = hs(i, 1, 0, s) * Math.PI * 2, r = R * 0.86 * Math.sqrt(hs(i, 2, 0, s)) * 0.95, b = new THREE.Mesh(new THREE.IcosahedronGeometry(R * (0.18 + 0.14 * hs(i, 3, 0, s)), 1), i % 3 ? mv : mv2);
      b.scale.set(1, 0.55, 1); b.position.set(Math.cos(a) * r, H - 1 - R * 0.1 + R * 0.12 * hs(i, 4, 0, s), Math.sin(a) * r); b.castShadow = true; g.add(b); }
    for (let i = 0; i < 10; i++) { const a = hs(i, 6, 0, s) * Math.PI * 2, b = new THREE.Mesh(new THREE.IcosahedronGeometry(R * 0.09, 1), mv); b.scale.set(1, 2.2, 1);   // lianas que cuelgan
      b.position.set(Math.cos(a) * R * 0.88, H - 1 - R * 0.35 - R * 0.3 * hs(i, 7, 0, s), Math.sin(a) * R * 0.88); g.add(b); }
  }
  return g;
};

/** bloque del arrecife (radio R, alto H): esfera aplastada con caras de fractura y (la franja mojada se hace con el arrecife) */
export const bloque = (o: { alto: number; radio: number; semilla?: number; tinte?: string }) => {
  const s = o.semilla ?? 1, geo = new THREE.IcosahedronGeometry(1, 5), p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = fbm(v.x * 1.4, v.y * 1.4, v.z * 1.4, s), facet = Math.round(n * 5) / 5; const k = 0.75 + 0.45 * (0.6 * n + 0.4 * facet);
    p.setXYZ(i, v.x * k * o.radio, Math.max(-0.3, v.y) * k * o.alto, v.z * k * o.radio); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat("bloque" + (o.tinte ?? ""), () => piedraPintada({ base: o.tinte ?? "#8f877e", metros: 6, semilla: 4, grietas: 10 }))); m.castShadow = true; m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m);
  // (franja mojada: en el sombreador del arrecife, fase del amanecer)
  return g;
};

/** MONTAÑAS lejanas (6-dic, revisión: «fondo lleno como RC 44 s»): silueta dentada en el plano XY (ancho × alto, base en y = 0), color de arriba que
 *  baja a la bruma del horizonte. Sin niebla ni luz (es pintura de fondo): colocar a 1200-2000 m mirando a la cámara (rotation.y = hacia la cámara). */
export const montanas = (o: { ancho: number; alto: number; semilla?: number; color: string; bruma: string; picos?: number }) => {
  const n = 90, s = o.semilla ?? 1, pk = o.picos ?? 5, h = (i: number) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };
  const pts: THREE.Vector2[] = [new THREE.Vector2(-o.ancho / 2, -o.alto * 0.1)];
  for (let i = 0; i <= n; i++) { const u = i / n, x = (u - 0.5) * o.ancho;
    let y = 0; for (let k = 0; k < pk; k++) { const c = h(k + 1), w = 0.08 + 0.12 * h(k + 20), a = 0.45 + 0.55 * h(k + 40); y = Math.max(y, a * Math.pow(Math.max(0, 1 - Math.abs(u - c) / w), 1.3)); }
    y = y * o.alto * (0.92 + 0.08 * Math.sin(u * 97 + s)) + o.alto * 0.06 * (0.5 + 0.5 * Math.sin(u * 23 + s * 3)); pts.push(new THREE.Vector2(x, y)); }
  pts.push(new THREE.Vector2(o.ancho / 2, -o.alto * 0.1));
  const geo = new THREE.ShapeGeometry(new THREE.Shape(pts), 1), p = geo.attributes.position, col = new Float32Array(p.count * 3), A = new THREE.Color(o.color), B = new THREE.Color(o.bruma), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const k = Math.min(1, Math.max(0, p.getY(i) / o.alto)); c.copy(B).lerp(A, Math.pow(k, 0.6)); col.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })); m.renderOrder = -7; return m;
};
