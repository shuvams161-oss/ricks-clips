// CAMBIO 4-dic (aspecto): al final del archivo hay piezas «de maqueta» nuevas juntadas por material (Armador): camionMaqueta,
// rueda, ventanaArco, canalon, farola, vallaEstacas (instancias), pale, cajon, pilaCajas, bancoTrabajo. Uso: ver la cabecera
// de esa sección. Pintura plana (material("liso")) en vehículos y objetos; las texturas de foto van en materialPBR.
// KIT (e) ATREZO reutilizable: modelos CC0 cargados (Quaternius) repintados con la paleta, y piezas por código con borde
// redondeado para el PRIMER TÉRMINO cortado por el borde del plano (bidón con aros, pila de neumáticos, poste con cadena).
//   const pinos = await cargarModelos([staticFile("varilla/pinos/Pine_1.gltf"), ...]);   bosque(padre, pinos, puntos)
//   primerTermino(toma, dist, lado) -> [x, z] en el suelo a `dist` m delante de la cámara y `lado` m a su derecha
import * as THREE from "three";
import { material, cajaRedonda } from "./materiales";
import type { Toma } from "./camara";

const h1 = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

export const cargarModelos = async (urls: string[]) => {
  const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
  const L = new GLTFLoader();
  return Promise.all(urls.map(async (u) => (await L.loadAsync(u)).scene));
};
/** repinta un modelo descargado: color de la paleta por material (por nombre), sombra, nieve encima por color */
export const repintar = (o: THREE.Object3D, tinte: (nombre: string, m: THREE.MeshStandardMaterial) => void) => {
  o.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true;
    const mats = (Array.isArray(m.material) ? m.material : [m.material]) as THREE.MeshStandardMaterial[];
    mats.forEach((mm) => { if ((mm as THREE.MeshStandardMaterial).isMeshStandardMaterial) tinte(mm.name ?? "", mm); }); });
};
/** pinos nevados: copias de los modelos en los puntos dados, con escala y giro variados; hojas teñidas hacia verde frío */
export const bosque = (padre: THREE.Object3D, modelos: THREE.Object3D[], puntos: [number, number, number?][], o: { hoja?: string; nieve?: number } = {}) => {
  const g = new THREE.Group(); padre.add(g);
  modelos.forEach((m) => repintar(m, (n, mm) => { if (/leaf|pine|hoja/i.test(n + (mm.map?.name ?? ""))) { mm.color = new THREE.Color(o.hoja ?? "#9fc0b8"); mm.roughness = 0.9; }
    else { mm.color = new THREE.Color("#a88a78"); } }));
  puntos.forEach(([x, z, s], i) => { const c = modelos[i % modelos.length].clone(); const k = (s ?? 1) * (0.8 + 0.5 * h1(i, 3));
    c.position.set(x, 0, z); c.scale.setScalar(k); c.rotation.y = h1(i, 5) * 6.28; g.add(c); });
  return g;
};

/** bidón de 200 l con aros y tapa, pintura con desconchones, gorro de nieve */
export const bidon = (color = "#3f6f8a", nieve?: THREE.Material) => {
  const g = new THREE.Group(), pint = material("chapa", color, { brillo: 0.55 });
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.88, 28), pint); c.position.y = 0.44; c.castShadow = c.receiveShadow = true; g.add(c);
  for (const y of [0.06, 0.3, 0.58, 0.82]) { const a = new THREE.Mesh(new THREE.TorusGeometry(0.292, 0.014, 6, 32), pint); a.rotation.x = Math.PI / 2; a.position.y = y; g.add(a); }
  if (nieve) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), nieve); s.scale.y = 0.35; s.position.y = 0.88; s.castShadow = true; g.add(s); }
  return g;
};
/** pila de neumáticos viejos (goma mate, nieve en el de arriba) */
export const neumaticos = (n = 3, nieve?: THREE.Material) => {
  const g = new THREE.Group(), goma = material("liso", "#23262b", { brillo: 0.15 });
  for (let i = 0; i < n; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.13, 12, 28), goma); t.rotation.x = Math.PI / 2; t.position.set(0.03 * Math.sin(i * 2), 0.13 + i * 0.25, 0.03 * Math.cos(i * 3)); t.castShadow = t.receiveShadow = true; g.add(t); }
  if (nieve) { const s = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.1, 8, 28), nieve); s.rotation.x = Math.PI / 2; s.scale.z = 0.5; s.position.y = 0.13 + (n - 1) * 0.25 + 0.1; g.add(s); }
  return g;
};
/** caja de madera de listones con borde redondeado (repetida y apilada en vez de modelar distinto) */
export const cajaListones = (w = 0.7, h = 0.55, d = 0.55, color = "#b9743c", nieve?: THREE.Material) => {
  const g = new THREE.Group(), mad = material("madera", color);
  const b = new THREE.Mesh(cajaRedonda(w, h, d, 0.03), mad); b.position.y = h / 2; b.castShadow = b.receiveShadow = true; g.add(b);
  for (const s of [-1, 1]) for (const y of [0.12, h - 0.12]) { const l = new THREE.Mesh(cajaRedonda(w + 0.02, 0.07, 0.03, 0.01), material("madera", "#8f5a2e")); l.position.set(0, y, s * (d / 2 + 0.005)); g.add(l); }
  if (nieve) { const s = new THREE.Mesh(cajaRedonda(w * 0.96, 0.06, d * 0.96, 0.03), nieve); s.position.y = h + 0.02; g.add(s); }
  return g;
};
/** poste de valla con cadena colgando (primer término vertical) */
export const posteCadena = (alto = 1.4, nieve?: THREE.Material) => {
  const g = new THREE.Group(), hierro = material("chapa", "#4a525c", { brillo: 0.4 });
  const p = new THREE.Mesh(cajaRedonda(0.12, alto, 0.12, 0.02), hierro); p.position.y = alto / 2; p.castShadow = true; g.add(p);
  for (let i = 0; i < 9; i++) { const e = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 12), hierro); const u = i / 8; e.position.set(0.06 + u * 0.9, alto - 0.15 - 0.35 * Math.sin(u * Math.PI), 0); e.rotation.y = i % 2 ? Math.PI / 2 : 0; g.add(e); }
  if (nieve) { const s = new THREE.Mesh(cajaRedonda(0.15, 0.06, 0.15, 0.03), nieve); s.position.y = alto + 0.02; g.add(s); }
  return g;
};
/** punto del suelo a `dist` m delante de la cámara y `lado` m a su derecha (para colocar el primer término de una toma) */
export const primerTermino = (t: Toma, dist: number, lado: number): [number, number] => {
  const dx = t.mira[0] - t.pos[0], dz = t.mira[2] - t.pos[2], L = Math.hypot(dx, dz) || 1, fx = dx / L, fz = dz / L;
  return [t.pos[0] + fx * dist - fz * lado, t.pos[2] + fz * dist + fx * lado];
};

// =====================================================================================================================
// CAMBIO 4-dic (aspecto): PIEZAS «DE MAQUETA» modeladas y juntadas en una malla por material (Armador), a la manera de la
// referencia: vehículos de PLANCHAS con canto redondeado, parrilla de barras sueltas, faros con aro, ruedas con llanta, cubo
// y tornillos, lona con costillas; ventanas en arco con marco y parteluces; canalones con abrazaderas; valla de estacas por
// instancias; farola con brazo; banco con cajones, tiradores y tornillo de banco; palés y pilas de cajas. Pintura plana.
//   const c = camionMaqueta({ pintura: "#6f7d3c", numero: "407", nieve });  c.g -> Group (clonar para la fila)
//   const A = new Armador(); A.caja(...); ventanaArco(A, ...); canalon(A, ...); padre.add(A.fin());
//   vallaEstacas([[x, z], ...], { madera, nieve })   farola(5.2, { nieve })   bancoTrabajo({ madera, nieve })   pale(madera)
// =====================================================================================================================
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type T3 = [number, number, number];
const osc = (c: string, k: number) => "#" + new THREE.Color(c).multiplyScalar(k).getHexString();

/** ARMADOR: junta muchas piezas (cajas redondeadas, cilindros, perfiles) en UNA malla por material: cientos de piezas con
 *  sombra propia cuestan lo que 6-8 mallas. `en(p, r, s, fn)` monta un subconjunto colocado (rueda, ventana…). */
export class Armador {
  private lotes = new Map<THREE.Material, THREE.BufferGeometry[]>();
  private T = new THREE.Object3D();
  private base = new THREE.Matrix4();
  pon(g: THREE.BufferGeometry, m: THREE.Material, p: T3 = [0, 0, 0], r: T3 = [0, 0, 0], s: number | T3 = 1) {
    const T = this.T; T.position.set(...p); T.rotation.set(...r); if (typeof s === "number") T.scale.setScalar(s); else T.scale.set(...s); T.updateMatrix();
    const q = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(q.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") q.deleteAttribute(k);
    if (!q.attributes.normal) q.computeVertexNormals();
    if (!q.attributes.uv) q.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
    q.clearGroups(); q.applyMatrix4(new THREE.Matrix4().multiplyMatrices(this.base, T.matrix));
    const l = this.lotes.get(m); if (l) l.push(q); else this.lotes.set(m, [q]);
    return this;
  }
  en(p: T3, r: T3, s: number | T3, fn: () => void) {
    const T = this.T, prev = this.base.clone(); T.position.set(...p); T.rotation.set(...r); if (typeof s === "number") T.scale.setScalar(s); else T.scale.set(...s); T.updateMatrix();
    this.base = prev.clone().multiply(T.matrix); fn(); this.base = prev; return this;
  }
  /** caja de borde redondeado (r = 0: caja simple, para piezas pequeñas o lejanas) */
  caja(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, r = 0.02, rot: T3 = [0, 0, 0]) {
    return this.pon(r > 0 ? cajaRedonda(w, h, d, r) : new THREE.BoxGeometry(w, h, d), m, [x, y, z], rot); }
  /** cilindro de eje Y (girar con rot: [0,0,PI/2] = eje X, [PI/2,0,0] = eje Z); r2 = radio de arriba */
  cil(r: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, rot: T3 = [0, 0, 0], n = 16, r2?: number) {
    return this.pon(new THREE.CylinderGeometry(r2 ?? r, r, h, n), m, [x, y, z], rot); }
  bola(r: number, m: THREE.Material, x = 0, y = 0, z = 0, s: T3 = [1, 1, 1]) { return this.pon(new THREE.SphereGeometry(r, 14, 10), m, [x, y, z], [0, 0, 0], s); }
  fin(sombra = true) {
    const g = new THREE.Group();
    this.lotes.forEach((gs, m) => { const me = new THREE.Mesh(mergeGeometries(gs, false), m); me.castShadow = sombra; me.receiveShadow = true; g.add(me); });
    this.lotes.clear();
    return g;
  }
}
/** sector de anillo extruido (guardabarros, costilla de lona, marco de arco): en el plano XY, grosor a lo largo de Z */
export const arco = (r0: number, r1: number, a0: number, a1: number, fondo: number, seg = 20) => {
  const s = new THREE.Shape(); s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: fondo, bevelEnabled: false, curveSegments: seg }); g.translate(0, 0, -fondo / 2); return g;
};
/** polígono extruido (estaca con punta, llave, hastial): puntos en XY, grosor en Z */
export const perfil = (pts: [number, number][], fondo: number, bisel = 0) => {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: fondo, bevelEnabled: bisel > 0, bevelSize: bisel, bevelThickness: bisel, bevelSegments: 1 });
  g.translate(0, 0, -fondo / 2); return g;
};
const formaArco = (w: number, h: number) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.lineTo(-w / 2, 0); return s; };
const rotulo = (txt: string, w: number, h: number, tinta: string, font: string, fondo?: string) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!;
  if (fondo) { g.fillStyle = fondo; g.fillRect(0, 0, w, h); }
  g.fillStyle = tinta; g.font = font; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, w / 2, h / 2 + h * 0.04);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

/** RUEDA de camión: neumático con hombros redondos y tacos sueltos, llanta pintada, cubo y 6 tornillos. Eje a lo largo de Z;
 *  `lado` = hacia dónde mira la cara de fuera (+1 = +z). `doble` añade la gemela por dentro. */
export const rueda = (A: Armador, x: number, y: number, z: number, lado: number, M: { goma: THREE.Material; llanta: THREE.Material; hierro: THREE.Material }, R = 0.46, doble = false) => {
  const k = R / 0.46, pf = ([[0.27, -0.125], [0.4, -0.135], [0.445, -0.11], [0.46, -0.06], [0.46, 0.06], [0.445, 0.11], [0.4, 0.135], [0.27, 0.125]] as [number, number][]).map(([r, a]) => new THREE.Vector2(r, a));
  const neum = new THREE.LatheGeometry(pf, 28), taco = new THREE.BoxGeometry(0.035, 0.055, 0.1);
  const una = (dz: number) => A.en([x, y, z + dz], [0, 0, 0], k, () => {
    A.pon(neum, M.goma, [0, 0, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2; A.pon(taco, M.goma, [Math.cos(a) * 0.462, Math.sin(a) * 0.462, i % 2 ? 0.055 : -0.055], [0, 0, a + (i % 2 ? 0.25 : -0.25)]); }
    A.cil(0.275, 0.2, M.llanta, 0, 0, 0, [Math.PI / 2, 0, 0], 24);
    A.pon(new THREE.TorusGeometry(0.262, 0.02, 8, 28), M.llanta, [0, 0, lado * 0.105]);
    A.cil(0.19, 0.03, M.hierro, 0, 0, lado * 0.09, [Math.PI / 2, 0, 0], 20);
    A.cil(0.085, 0.12, M.llanta, 0, 0, lado * 0.13, [Math.PI / 2, 0, 0], 14); A.cil(0.045, 0.04, M.hierro, 0, 0, lado * 0.2, [Math.PI / 2, 0, 0], 10);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; A.cil(0.02, 0.035, M.hierro, Math.cos(a) * 0.14, Math.sin(a) * 0.14, lado * 0.115, [Math.PI / 2, 0, 0], 6); }
  });
  una(0); if (doble) una(-lado * 0.29);
};

export type CamionM = { g: THREE.Group; gorroCapo: THREE.Mesh; num: THREE.Mesh[] };
/** CAMIÓN de los años 40 de maqueta, morro a +x, ~5,9 m: bastidor, capó de planchas con rejillas, parrilla de barras,
 *  faros con aro, guardabarros curvos, cabina con puertas en relieve y número pintado, caja de tablas con lona de costillas
 *  y cuerdas, ruedas gemelas detrás. Pintura plana y saturada. `nieve` = material de la nieve de encima (o nada). */
export const camionMaqueta = (o: { pintura?: string; lona?: string; numero?: string; nieve?: THREE.Material; faros?: number } = {}): CamionM => {
  const col = o.pintura ?? "#6f7d3c";
  const P = material("liso", col, { brillo: 0.5 }), P2 = material("liso", osc(col, 0.62), { brillo: 0.4 }), hierro = material("liso", "#23272d", { brillo: 0.35 }), goma = material("liso", "#17181b", { brillo: 0.1 }),
    cromo = material("liso", "#d5dbe0", { brillo: 0.9 }), lona = material("liso", o.lona ?? "#a9a276", { brillo: 0 }), tabla = material("liso", osc(col, 0.8), { brillo: 0.15 }), cuerda = material("liso", "#d9c9a0", { brillo: 0 });
  cromo.metalness = 0.6;
  const vidrio = new THREE.MeshStandardMaterial({ color: new THREE.Color("#16202e"), roughness: 0.08, metalness: 0.5 });
  const lente = new THREE.MeshStandardMaterial({ color: new THREE.Color("#fff3cf"), emissive: new THREE.Color("#ffd27a"), emissiveIntensity: o.faros ?? 0.9, roughness: 0.2 });
  const A = new Armador(), N = o.nieve, X: T3 = [0, 0, Math.PI / 2], Z: T3 = [Math.PI / 2, 0, 0];
  // bastidor, ejes, depósito, escape
  for (const s of [-1, 1]) A.caja(5.5, 0.15, 0.09, hierro, -0.15, 0.74, s * 0.42, 0.015);
  for (const x of [-2.7, -1.5, -0.3, 1.0, 2.3]) A.caja(0.1, 0.1, 0.84, hierro, x, 0.72, 0, 0);
  A.cil(0.05, 1.75, hierro, 2.0, 0.46, 0, Z, 10); A.cil(0.06, 1.75, hierro, -1.5, 0.46, 0, Z, 10); A.bola(0.19, hierro, -1.5, 0.46, 0, [1, 1, 0.8]);
  A.cil(0.035, 2.6, hierro, -0.2, 0.52, 0, X, 8);
  for (const [x, s] of [[2.0, 1], [2.0, -1], [-1.5, 1], [-1.5, -1]] as [number, number][]) for (let i = 0; i < 3; i++) A.caja(0.9 - i * 0.2, 0.025, 0.07, hierro, x, 0.6 + i * 0.028, s * 0.42, 0);
  A.cil(0.19, 0.9, P2, -0.25, 0.56, 0.74, X, 16); for (const dx of [-0.3, 0.3]) A.pon(new THREE.TorusGeometry(0.195, 0.014, 6, 20), hierro, [-0.25 + dx, 0.56, 0.74], [0, Math.PI / 2, 0]);
  A.cil(0.04, 0.05, cromo, -0.4, 0.76, 0.74, [0, 0, 0], 10);
  A.cil(0.035, 2.4, hierro, -0.9, 0.44, -0.66, X, 8); A.cil(0.085, 0.5, hierro, -0.4, 0.44, -0.66, X, 12);
  // ruedas: una delante por lado, gemelas detrás
  const MR = { goma, llanta: P, hierro };
  for (const s of [-1, 1]) { rueda(A, 2.0, 0.46, s * 0.86, s, MR, 0.46); rueda(A, -1.5, 0.46, s * 0.9, s, MR, 0.46, true); }
  // guardabarros delanteros curvos + estribo + aleta trasera
  for (const s of [-1, 1]) {
    A.pon(arco(0.56, 0.6, 0.2, Math.PI * 1.02, 0.4, 22), P, [2.0, 0.48, s * 0.87]);
    A.caja(0.5, 0.04, 0.4, P, 2.62, 0.62, s * 0.87, 0.015, [0, 0, -0.5]);
    A.caja(1.25, 0.045, 0.32, P2, 0.78, 0.66, s * 0.98, 0.015); for (const x of [0.3, 1.2]) A.caja(0.04, 0.12, 0.3, hierro, x, 0.7, s * 0.9, 0);
    A.caja(1.25, 0.03, 0.6, P2, -1.5, 1.02, s * 0.84, 0.01); A.caja(0.03, 0.34, 0.5, goma, -2.16, 0.82, s * 0.84, 0);
  }
  // capó de planchas: cuerpo, dos hojas con bisagra central, laterales con rejillas, tapón del radiador
  A.caja(1.42, 0.5, 0.94, P, 1.93, 1.17, 0, 0.07);
  for (const s of [-1, 1]) { A.caja(1.38, 0.022, 0.5, P, 1.93, 1.445, s * 0.245, 0.01, [s * 0.16, 0, 0]);
    A.caja(1.3, 0.36, 0.02, P, 1.93, 1.17, s * 0.478, 0.01); for (let i = 0; i < 9; i++) A.caja(0.022, 0.26, 0.03, P2, 1.4 + i * 0.13, 1.17, s * 0.49, 0, [0, s * 0.5, 0]);
    A.caja(0.06, 0.03, 0.03, cromo, 1.6, 1.36, s * 0.492, 0); A.caja(0.06, 0.03, 0.03, cromo, 2.3, 1.36, s * 0.492, 0); }
  A.cil(0.016, 1.4, cromo, 1.93, 1.488, 0, X, 8); A.cil(0.04, 0.07, cromo, 2.56, 1.5, 0, [0, 0, 0], 10);
  // parrilla: marco, fondo oscuro y barras sueltas
  A.caja(0.12, 0.78, 1.0, P, 2.64, 1.13, 0, 0.05); A.caja(0.05, 0.62, 0.82, hierro, 2.69, 1.13, 0, 0);
  for (let i = 0; i < 9; i++) A.cil(0.014, 0.62, cromo, 2.725, 1.13, -0.36 + i * 0.09, [0, 0, 0], 8);
  A.cil(0.014, 0.84, cromo, 2.728, 1.13, 0, Z, 8);
  // faros con aro, parachoques con soportes y ganchos, matrícula
  for (const s of [-1, 1]) { A.bola(0.13, P, 2.42, 1.14, s * 0.7, [1.25, 1, 1]); A.cil(0.022, 0.26, hierro, 2.42, 0.98, s * 0.7, [0, 0, 0], 8);
    A.pon(new THREE.TorusGeometry(0.125, 0.016, 8, 22), cromo, [2.56, 1.14, s * 0.7], [0, Math.PI / 2, 0]); A.cil(0.115, 0.02, lente, 2.565, 1.14, s * 0.7, X, 20);
    A.caja(0.34, 0.05, 0.06, hierro, 2.72, 0.62, s * 0.42, 0); A.pon(new THREE.TorusGeometry(0.05, 0.014, 6, 12), hierro, [2.95, 0.62, s * 0.6], [Math.PI / 2, 0, 0]); }
  A.caja(0.07, 0.15, 2.1, hierro, 2.88, 0.62, 0, 0.02);
  // cabina: cuerpo, puertas en relieve con tirador y bisagras, montantes, cristales, techo y visera, espejos
  A.caja(1.2, 0.78, 1.9, P, 0.65, 1.19, 0, 0.06); A.caja(0.07, 0.7, 1.86, P, 0.085, 1.9, 0, 0.02); A.caja(1.34, 0.1, 1.96, P, 0.68, 2.29, 0, 0.045);
  for (const s of [-1, 0, 1]) A.caja(0.06, 0.68, 0.06, P, 1.215, 1.9, s * 0.91, 0.015);
  for (const s of [-1, 1]) { A.caja(0.02, 0.6, 0.84, vidrio, 1.2, 1.9, s * 0.455, 0); A.caja(1.02, 0.6, 0.02, vidrio, 0.66, 1.9, s * 0.925, 0); A.caja(1.1, 0.05, 0.05, P, 0.66, 1.585, s * 0.94, 0);
    A.caja(0.92, 0.66, 0.025, P, 0.62, 1.2, s * 0.955, 0.012); A.cil(0.014, 0.15, cromo, 0.3, 1.44, s * 0.985, X, 8);
    for (const y of [1.0, 1.4]) A.cil(0.018, 0.08, hierro, 1.1, y, s * 0.97, [0, 0, 0], 6);
    A.cil(0.01, 0.34, hierro, 1.3, 1.82, s * 1.08, [s * 0.9, 0, 0], 6); A.cil(0.075, 0.015, hierro, 1.3, 1.92, s * 1.22, X, 14); }
  A.caja(0.4, 0.28, 0.02, vidrio, 0.05, 1.95, 0, 0, [0, Math.PI / 2, 0]);
  A.caja(0.3, 0.025, 1.84, P2, 1.36, 2.2, 0, 0.01, [0, 0, -0.32]);
  // caja de carga: suelo, travesaños, tablas con huecos, estacas, portón con bisagras
  A.caja(3.05, 0.07, 2.12, tabla, -1.55, 0.95, 0, 0.01); for (let i = 0; i < 5; i++) A.caja(0.08, 0.1, 2.0, hierro, -2.9 + i * 0.68, 0.87, 0, 0);
  for (const s of [-1, 1]) { for (let j = 0; j < 3; j++) A.caja(3.05, 0.17, 0.04, tabla, -1.55, 1.09 + j * 0.19, s * 1.04, 0.012);
    for (let i = 0; i < 5; i++) A.caja(0.07, 0.66, 0.05, P2, -2.95 + i * 0.7, 1.26, s * 1.075, 0.01); }
  for (const x of [-0.045, -3.055]) for (let j = 0; j < 3; j++) A.caja(0.04, 0.17, 2.04, tabla, x, 1.09 + j * 0.19, 0, 0.012);
  for (const s of [-1, 1]) A.caja(0.02, 0.5, 0.06, hierro, -3.085, 1.24, s * 0.6, 0);
  // lona en arco con costillas y cuerdas en zigzag
  const yL = 1.58, rL = 1.02;
  A.pon(arco(rL - 0.02, rL, 0, Math.PI, 3.0, 26), lona, [-1.55, yL, 0], [0, Math.PI / 2, 0], [1, 0.86, 1]);
  for (let i = 0; i < 6; i++) A.pon(arco(rL - 0.005, rL + 0.03, 0, Math.PI, 0.06, 26), lona, [-3.02 + i * 0.588, yL, 0], [0, Math.PI / 2, 0], [1, 0.86, 1]);
  for (const x of [-3.04, -0.06]) A.pon(new THREE.CircleGeometry(rL - 0.01, 24, 0, Math.PI), lona, [x, yL, 0], [0, x < -1 ? -Math.PI / 2 : Math.PI / 2, 0], [1, 0.86, 1]);
  for (const s of [-1, 1]) { A.caja(3.0, 0.09, 0.03, lona, -1.55, yL - 0.03, s * (rL - 0.01), 0);
    for (let i = 0; i < 10; i++) { const x0 = -3.0 + i * 0.3; A.cil(0.008, 0.36, cuerda, x0 + 0.075, 1.42, s * 1.07, [0, 0, (i % 2 ? 1 : -1) * 0.42], 5); } }
  if (N) { // nieve encima: lona, techo de la cabina, guardabarros, estribos
    A.pon(arco(rL + 0.005, rL + 0.075, Math.PI * 0.27, Math.PI * 0.73, 2.96, 18), N, [-1.55, yL, 0], [0, Math.PI / 2, 0], [1, 0.86, 1]);
    for (let i = 0; i < 5; i++) A.bola(0.3, N, -2.7 + i * 0.6, yL + 0.86 * rL + 0.01, 0.2 * Math.sin(i * 2.1), [1.5, 0.22, 1.6]);
    A.caja(1.28, 0.1, 1.9, N, 0.66, 2.37, 0, 0.05); A.bola(0.5, N, 0.6, 2.4, 0, [1.1, 0.12, 1.7]);
    for (const s of [-1, 1]) { A.pon(arco(0.6, 0.655, Math.PI * 0.3, Math.PI * 0.7, 0.36, 12), N, [2.0, 0.48, s * 0.87]); A.caja(1.0, 0.04, 0.26, N, 0.8, 0.7, s * 0.99, 0.02); A.caja(1.2, 0.05, 0.56, N, -1.5, 1.055, s * 0.84, 0.025); }
    A.caja(0.1, 0.05, 1.9, N, 2.88, 0.71, 0, 0.02);
  }
  const g = A.fin();
  // número pintado en las puertas (calcomanía) y nieve del capó aparte (salta con la palmada)
  const num: THREE.Mesh[] = [];
  if (o.numero) { const tm = new THREE.MeshStandardMaterial({ map: rotulo(o.numero, 256, 128, "#f2f0e6", "bold 96px Arial"), alphaTest: 0.5, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.28), tm); m.position.set(0.62, 1.2, s * 0.972); if (s < 0) m.rotation.y = Math.PI; m.receiveShadow = true; g.add(m); num.push(m); } }
  const gorroCapo = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), N ?? P);
  gorroCapo.scale.set(1.3, 0.1, 0.92); gorroCapo.position.set(1.93, 1.47, 0); gorroCapo.castShadow = true; gorroCapo.receiveShadow = true; gorroCapo.visible = !!N; g.add(gorroCapo);
  return { g, gorroCapo, num };
};

/** VENTANA EN ARCO sobre un muro que mira a +z: cristal oscuro (o encendido), marco, parteluces, alféizar con nieve y arco de
 *  dovelas en relieve. (x, y0) = centro de la base; w ancho, h alto total. */
export const ventanaArco = (A: Armador, x: number, y0: number, z: number, w: number, h: number, M: { marco: THREE.Material; vidrio: THREE.Material; piedra: THREE.Material; dovela: THREE.Material; nieve?: THREE.Material }) => {
  const ex = (s: THREE.Shape, d: number) => { const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 16 }); return g; };
  A.en([x, y0, z], [0, 0, 0], 1, () => {
    A.pon(ex(formaArco(w, h), 0.03), M.vidrio, [0, 0, 0.0]);
    const fr = formaArco(w + 0.22, h + 0.11); fr.holes.push(formaArco(w - 0.06, h - 0.03) as unknown as THREE.Path); A.pon(ex(fr, 0.16), M.marco, [0, -0.0, 0.0]);
    const yA = h - w / 2;
    for (const k of [-1, 1]) A.caja(0.07, yA, 0.08, M.marco, k * w / 6, yA / 2, 0.07, 0);
    for (let j = 1; j * 0.75 < yA; j++) A.caja(w, 0.06, 0.08, M.marco, 0, j * 0.75, 0.07, 0);
    A.caja(w, 0.08, 0.09, M.marco, 0, yA, 0.07, 0);
    for (const a of [Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) A.caja(w / 2, 0.06, 0.08, M.marco, Math.cos(a) * w / 4, yA + Math.sin(a) * w / 4, 0.07, 0, [0, 0, a]);
    A.pon(arco(w / 2 + 0.11, w / 2 + 0.5, 0, Math.PI, 0.12, 18), M.dovela, [0, yA + 0.05, 0.06]);
    A.caja(0.34, 0.5, 0.2, M.piedra, 0, yA + w / 2 + 0.36, 0.08, 0.02);
    A.caja(w + 0.6, 0.16, 0.42, M.piedra, 0, -0.08, 0.16, 0.03);
    if (M.nieve) A.caja(w + 0.5, 0.1, 0.34, M.nieve, 0, 0.04, 0.2, 0.05);
  });
};
/** CANALÓN de bajada con abrazaderas, embudo arriba y codo abajo, pegado a un muro que mira a +z */
export const canalon = (A: Armador, x: number, y0: number, y1: number, z: number, m: THREE.Material) => {
  A.cil(0.07, y1 - y0 - 0.3, m, x, (y0 + y1) / 2 + 0.15, z + 0.12, [0, 0, 0], 12);
  A.cil(0.09, 0.3, m, x, y1 - 0.15, z + 0.12, [0, 0, 0], 12, 0.17);
  A.cil(0.07, 0.34, m, x, y0 + 0.2, z + 0.24, [0.9, 0, 0], 12);
  for (let y = y0 + 0.9; y < y1 - 0.5; y += 1.5) { A.cil(0.088, 0.07, m, x, y, z + 0.12, [0, 0, 0], 12); A.caja(0.05, 0.05, 0.14, m, x, y, z + 0.05, 0); }
};
/** FAROLA de patio: poste cónico con collarines, brazo curvo, pantalla de chapa y bombilla encendida */
export const farola = (alto = 5.2, o: { nieve?: THREE.Material; color?: string; luz?: number } = {}) => {
  const A = new Armador(), h = material("liso", o.color ?? "#2f3b46", { brillo: 0.4 });
  A.cil(0.13, 0.5, h, 0, 0.25, 0, [0, 0, 0], 12, 0.09); A.cil(0.075, alto, h, 0, alto / 2, 0, [0, 0, 0], 12, 0.05);
  for (const y of [0.55, alto * 0.5, alto - 0.1]) A.cil(0.085, 0.07, h, 0, y, 0, [0, 0, 0], 12);
  const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, alto - 0.15, 0), new THREE.Vector3(0.1, alto + 0.55, 0), new THREE.Vector3(0.85, alto + 0.35, 0));
  A.pon(new THREE.TubeGeometry(c, 14, 0.03, 8), h);
  A.cil(0.02, 0.6, h, 0.35, alto + 0.15, 0, [0, 0, -0.9], 6);
  A.cil(0.32, 0.2, h, 0.85, alto + 0.24, 0, [0, 0, 0], 18, 0.07); A.cil(0.07, 0.1, h, 0.85, alto + 0.38, 0, [0, 0, 0], 10);
  if (o.nieve) A.bola(0.3, o.nieve, 0.85, alto + 0.33, 0, [1, 0.3, 1]);
  const g = A.fin();
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshStandardMaterial({ color: new THREE.Color("#fff3d0"), emissive: new THREE.Color("#ffc878"), emissiveIntensity: o.luz ?? 2.6 }));
  b.position.set(0.85, alto + 0.12, 0); g.add(b);
  return g;
};
/** VALLA DE ESTACAS con punta (instancias) sobre postes y dos largueros, siguiendo una línea de puntos [x, z].
 *  Las estacas dejan hueco: al sol hacen rayas de sombra en el suelo. */
export const vallaEstacas = (pts: [number, number][], o: { alto?: number; paso?: number; madera: THREE.Material; nieve?: THREE.Material; seed?: number }) => {
  const alto = o.alto ?? 1.05, paso = o.paso ?? 0.155, A = new Armador(), mats: THREE.Matrix4[] = [], T = new THREE.Object3D(), sd = o.seed ?? 1;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(-(z1 - z0), x1 - x0), np = Math.max(1, Math.round(L / 1.9));
    for (let k = 0; k <= np; k++) { if (k === 0 && i > 0) continue; const u = k / np, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u;
      A.caja(0.12, alto + 0.14, 0.12, o.madera, x, (alto + 0.14) / 2, z, 0.015, [0, ang, 0]); A.pon(perfil([[-0.07, 0], [0.07, 0], [0, 0.08]], 0.12), o.madera, [x, alto + 0.14, z], [0, ang, 0]);
      if (o.nieve) A.bola(0.1, o.nieve, x, alto + 0.2, z, [1, 0.55, 1]); }
    for (const hy of [0.28, 0.76]) A.caja(L, 0.07, 0.045, o.madera, (x0 + x1) / 2, hy * alto, (z0 + z1) / 2, 0, [0, ang, 0]);
    const n = Math.floor(L / paso), nx = -Math.sin(ang), nz = -Math.cos(ang);
    for (let k = 0; k < n; k++) { const u = (k + 0.5) / n, j = i * 977 + k;
      T.position.set(x0 + (x1 - x0) * u + nx * 0.04, -0.02, z0 + (z1 - z0) * u + nz * 0.04); T.rotation.set(0, ang, (h1(j, sd) - 0.5) * 0.09); T.scale.set(1, 0.93 + 0.12 * h1(j, sd + 1), 1); T.updateMatrix(); mats.push(T.matrix.clone()); }
  }
  const g = A.fin();
  const im = new THREE.InstancedMesh(perfil([[-0.046, 0], [0.046, 0], [0.046, alto - 0.07], [0, alto], [-0.046, alto - 0.07]], 0.024), o.madera, mats.length);
  mats.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; g.add(im);
  return g;
};
/** PALÉ de madera (3 largueros y 7 tablas) y PILA DE CAJAS de listones con asa de cuerda */
export const pale = (madera: THREE.Material, nieve?: THREE.Material) => {
  const A = new Armador();
  for (const z of [-0.45, 0, 0.45]) A.caja(1.2, 0.1, 0.1, madera, 0, 0.05, z, 0.01);
  for (let i = 0; i < 7; i++) A.caja(0.14, 0.025, 1.0, madera, -0.53 + i * 0.177, 0.113, 0, 0.006);
  if (nieve) A.caja(1.1, 0.06, 0.9, nieve, 0, 0.15, 0, 0.03);
  return A.fin();
};
export const cajon = (A: Armador, w: number, h: number, d: number, madera: THREE.Material, liston: THREE.Material, x: number, y: number, z: number, ry = 0) => A.en([x, y, z], [0, ry, 0], 1, () => {
  A.caja(w, h, d, madera, 0, h / 2, 0, 0.012);
  for (const s of [-1, 1]) { for (const yy of [0.07, h - 0.07]) { A.caja(w + 0.03, 0.08, 0.025, liston, 0, yy, s * (d / 2 + 0.008), 0.006); A.caja(0.025, 0.08, d + 0.03, liston, s * (w / 2 + 0.008), yy, 0, 0.006); }
    for (const xx of [-w / 2 + 0.05, w / 2 - 0.05]) A.caja(0.08, h, 0.025, liston, xx, h / 2, s * (d / 2 + 0.008), 0.006); }
});
export const pilaCajas = (madera: THREE.Material, liston: THREE.Material, nieve?: THREE.Material, seed = 1) => {
  const A = new Armador();
  cajon(A, 0.8, 0.55, 0.6, madera, liston, 0, 0, 0, 0.05); cajon(A, 0.8, 0.55, 0.6, madera, liston, 0.84, 0, 0.04, -0.06); cajon(A, 0.74, 0.5, 0.56, madera, liston, 0.4, 0.55, 0.02, 0.18 * (h1(seed, 2) - 0.5) + 0.1);
  if (nieve) { A.caja(0.7, 0.07, 0.52, nieve, 0.4, 1.07, 0.02, 0.03, [0, 0.1, 0]); A.caja(0.3, 0.05, 0.5, nieve, -0.2, 0.57, 0, 0.025); A.caja(0.35, 0.05, 0.5, nieve, 1.05, 0.57, 0.04, 0.025); }
  return A.fin();
};
/** BANCO DE TRABAJO (tablero a 0,92 m, 1,74 x 0,70): patas, faldón, balda, cajonera con tiradores de latón, caja de
 *  herramientas roja, tornillo de banco azul con husillo y manivela (mordazas en x = 0,05, z = 0,1), llave, destornillador */
export const bancoTrabajo = (o: { madera: THREE.Material; maderaOsc: THREE.Material; nieve?: THREE.Material; acento?: string }) => {
  const A = new Armador(), W = o.madera, D = o.maderaOsc, laton = material("liso", "#d9a441", { brillo: 0.8 }), acero = material("liso", "#b9c1c9", { brillo: 0.8 }), azul = material("liso", "#2b7f95", { brillo: 0.5 }),
    rojo = material("liso", o.acento ?? "#c62828", { brillo: 0.5 }), negro = material("liso", "#23272d", { brillo: 0.3 });
  laton.metalness = 0.5; acero.metalness = 0.5;
  A.caja(1.74, 0.07, 0.66, W, 0, 0.885, 0, 0.015);
  for (const [x, z] of [[-0.78, -0.27], [0.78, -0.27], [-0.78, 0.27], [0.78, 0.27]]) A.caja(0.085, 0.85, 0.085, W, x, 0.425, z, 0.012);
  for (const s of [-1, 1]) { A.caja(1.48, 0.13, 0.03, W, 0, 0.785, s * 0.285, 0.008); A.caja(0.03, 0.13, 0.48, W, s * 0.795, 0.785, 0, 0.008); A.caja(1.48, 0.05, 0.05, W, 0, 0.2, s * 0.27, 0.008); }
  A.caja(1.5, 0.03, 0.5, D, 0, 0.24, 0, 0.006);
  // cajonera (derecha) mirando a +z
  A.caja(0.5, 0.56, 0.58, W, 0.5, 0.57, 0, 0.012);
  for (const y of [0.71, 0.45]) { A.caja(0.44, 0.22, 0.03, D, 0.5, y, 0.292, 0.012); A.bola(0.022, laton, 0.5, y, 0.322); }
  // caja de herramientas roja en la balda
  A.caja(0.52, 0.2, 0.24, rojo, -0.32, 0.355, 0.05, 0.02); A.caja(0.54, 0.04, 0.26, rojo, -0.32, 0.47, 0.05, 0.015); A.pon(arco(0.07, 0.085, 0, Math.PI, 0.02, 10), negro, [-0.32, 0.49, 0.05]);
  A.caja(0.05, 0.04, 0.012, acero, -0.32, 0.43, 0.175, 0);
  // tornillo de banco: base, cuerpo, mordazas con placa de acero, corredera, husillo y manivela con bolas
  A.en([0.05, 0.92, 0.1], [0, 0, 0], 1, () => {
    A.caja(0.2, 0.03, 0.2, azul, 0, 0.015, -0.02, 0.008); A.caja(0.11, 0.1, 0.1, azul, 0, 0.075, -0.07, 0.015);
    A.caja(0.15, 0.085, 0.04, azul, 0, 0.145, -0.036, 0.008); A.caja(0.15, 0.085, 0.04, azul, 0, 0.145, 0.036, 0.008);
    A.caja(0.15, 0.03, 0.008, acero, 0, 0.172, -0.013, 0); A.caja(0.15, 0.03, 0.008, acero, 0, 0.172, 0.013, 0);
    A.caja(0.06, 0.05, 0.2, azul, 0, 0.085, 0.07, 0.008); A.cil(0.013, 0.2, acero, 0, 0.085, 0.2, [Math.PI / 2, 0, 0], 8);
    A.cil(0.007, 0.17, acero, 0, 0.07, 0.29, [0, 0, 0.5], 6); A.bola(0.014, acero, -0.04, 0.145, 0.29); A.bola(0.014, acero, 0.04, -0.005, 0.29);
    for (const [x, z] of [[-0.08, -0.1], [0.08, -0.1], [-0.08, 0.06], [0.08, 0.06]]) A.cil(0.012, 0.012, acero, x, 0.034, z, [0, 0, 0], 6);
  });
  // herramientas sobre el tablero: llave fija, destornillador, alicates (dos barras), aceitera
  A.en([0.42, 0.925, -0.12], [0, 0.5, 0], 1, () => { A.caja(0.2, 0.01, 0.028, acero, 0, 0, 0, 0); for (const s of [-1, 1]) A.pon(new THREE.TorusGeometry(0.024, 0.009, 6, 12, Math.PI * 1.5), acero, [s * 0.115, 0, 0], [Math.PI / 2, 0, s > 0 ? 0 : Math.PI]); });
  A.en([0.66, 0.935, 0.2], [0, -0.9, 0], 1, () => { A.cil(0.016, 0.1, rojo, 0, 0, 0, [0, 0, Math.PI / 2], 10); A.cil(0.005, 0.14, acero, 0.12, 0, 0, [0, 0, Math.PI / 2], 6); });
  A.en([-0.2, 0.925, -0.2], [0, 0, 0], 1, () => { A.cil(0.045, 0.07, laton, 0, 0.035, 0, [0, 0, 0], 14); A.cil(0.045, 0.05, laton, 0, 0.095, 0, [0, 0, 0], 14, 0.008); A.cil(0.006, 0.16, laton, 0.07, 0.14, 0, [0, 0, -1.0], 6); });
  if (o.nieve) { A.caja(0.34, 0.05, 0.6, o.nieve, -0.68, 0.94, 0, 0.025); A.caja(0.9, 0.04, 0.12, o.nieve, 0.3, 0.935, -0.29, 0.02); }
  return A.fin();
};
