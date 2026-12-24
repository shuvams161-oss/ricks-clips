// «Piratas» — KIT BARCO (DECORADOS_FICHA §1, §3, §6): un casco de cuadernas con parámetros sirve para la balandra del protagonista,
// el navío enemigo de 90 portas y (más adelante) el navío partido. Metros; x = eslora (proa +x), y = 0 flotación, z = manga.
//   const b = construirBarco(BALANDRA);  root.add(b.g);  cada fotograma:  b.tic(t, sol, solCol, cam)
//   b.cubierta = nodo a la altura de la cubierta (muñecos y atrezo cuelgan de aquí y cabecean con el barco)
//   b.portas(k => apertura 0-1)  abre las tapas (navío: en cadena)
// Materiales: madera y hierro PINTADOS por código (kit/madera_pintada.ts), como RicksClips; sin fotos en el barco.
import * as THREE from "three";
import { cajaRedonda } from "../../kit/materiales";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { maderaPintada, metalPintado, type OpcMadera } from "../../kit/madera_pintada";
import { Armador } from "../../kit/atrezo";
import { Cuerdas, matCuerda, catenaria } from "../../kit/cuerda";
import { tela, dibujoVela, type Tela, type Dibujo } from "../../kit/tela";
import { farol, pintaBandera, type Farol } from "./objetos";

// (6-dic, usuario: «que las texturas sean como las suyas») madera PINTADA por código en vez de foto. `mp` conserva la firma de
// materialPBR (nombre de la foto = orientación del tablón; tinte = color base) y `extra` afina tablón, testas, veta, canto…
const VERT = new Set(["weathered_planks", "brown_planks_03", "wood_planks_dirt", "old_planks_02", "wood_table_001"]);
type OP = { metros?: number; tinte?: string; caja?: boolean; [k: string]: unknown };
const mp = (nombre: string, o: OP, extra: Partial<OpcMadera> = {}): THREE.MeshStandardMaterial => nombre === "rusty_metal_02" ? metalPintado(extra.base ?? "#6c727c") :
  maderaPintada({ base: o.tinte ?? "#a8703c", metros: o.metros ?? 2, caja: o.caja, vertical: VERT.has(nombre), ancho: Math.min(0.3, Math.max(0.07, (o.metros ?? 2) / 6)), ...extra });

export type Palo = { s: number; alto: number; tipo: "cangreja" | "cruzado"; vergas?: number; /** bracear las vergas (rad): las velas cuadras se ven de tres cuartos desde el costado */ braza?: number };
export type OpcBarco = {
  eslora: number; manga: number; puntal: number; calado: number; borda: number; arrufo: number;
  casco: { pbr: string; tinte: string; mezcla: number; vertical?: boolean }; franjas: { y0: number; y1: number; color: string; mezcla?: number }[];
  bordaInt: string; regala: string; regalaR: number; vela: string;
  palos: Palo[]; bauprés: number; jarcia: number; /** cabos: radio */
  portas?: { filas: number[]; n: number; s0: number; s1: number; lado: 1 | -1; tam: number; interior: string; tapa: string };
  canones?: { s: number; lado: 1 | -1 }[]; cocina?: { s: number }; timon?: { s: number };
  faroles?: [number, number, number][]; farolEsc?: number; bandera?: "nuestra" | "corona"; popa?: { ventanas: number; alto: number };
  dibujoVela?: Dibujo;
  /** (6-dic) velas rotas (buque partido, golpe 18): número de desgarrones por vela */ velasRotas?: number;
};

export const BALANDRA: OpcBarco = {
  eslora: 15, manga: 4.6, puntal: 1.25, calado: 1.6, borda: 0.78, arrufo: 0.55,
  casco: { pbr: "weathered_planks", tinte: "#8a5630", mezcla: 0.45, vertical: true }, franjas: [{ y0: 1.68, y1: 1.86, color: "#b8402e", mezcla: 0.6 }, { y0: -0.05, y1: 0.32, color: "#3e5a45", mezcla: 0.55 }],
  bordaInt: "#c9583a", regala: "#d09a58", regalaR: 0.075, vela: "#efe2c4",
  palos: [{ s: 0.45, alto: 11.5, tipo: "cangreja" }], bauprés: 5, jarcia: 0.014,
  canones: [{ s: 0.33, lado: -1 }, { s: 0.47, lado: -1 }, { s: 0.72, lado: -1 }, { s: 0.83, lado: -1 }], cocina: { s: 0.25 }, timon: { s: 0.07 },
  faroles: [[-5.0, 1.75, 2.0], [-2.6, 1.75, -2.05], [0.2, 1.75, 2.1], [2.0, 1.75, -2.1], [3.8, 1.75, 1.95], [-6.9, 2.3, 0]], farolEsc: 1, bandera: "nuestra",
};
export const NAVIO: OpcBarco = {
  eslora: 58, manga: 15, puntal: 9.2, calado: 6, borda: 1.6, arrufo: 3.0,
  casco: { pbr: "weathered_planks", tinte: "#1a2a50", mezcla: 0.82, vertical: true },
  franjas: [{ y0: 1.95, y1: 3.15, color: "#c8962e", mezcla: 0.6 }, { y0: 4.35, y1: 5.55, color: "#c8962e", mezcla: 0.6 }, { y0: 6.75, y1: 7.95, color: "#c8962e", mezcla: 0.6 }, { y0: -0.2, y1: 0.55, color: "#3f7a62", mezcla: 0.6 }],
  bordaInt: "#7a3a2a", regala: "#c8962e", regalaR: 0.16, vela: "#ece4d0",
  palos: [{ s: 0.25, alto: 34, tipo: "cruzado", vergas: 3 }, { s: 0.52, alto: 40, tipo: "cruzado", vergas: 3 }, { s: 0.76, alto: 32, tipo: "cruzado", vergas: 3 }], bauprés: 16, jarcia: 0.05,
  portas: { filas: [2.55, 4.95, 7.35], n: 30, s0: 0.1, s1: 0.86, lado: 1, tam: 0.9, interior: "#3a1414", tapa: "#a8262c" },
  faroles: [[-28.5, 13.5, 0], [-28.2, 12.8, 3.5], [-28.2, 12.8, -3.5]], farolEsc: 3.2, bandera: "corona", popa: { ventanas: 8, alto: 3.4 },
};

/** marco de porta: cuatro listones biselados que sobresalen del casco (dan su sombra) */
const marcoPorta = (T: number) => { const b = 0.16, d = 0.16, gs = [[T + 2 * b, b, 0, (T + b) / 2], [T + 2 * b, b, 0, -(T + b) / 2], [b, T, (T + b) / 2, 0], [b, T, -(T + b) / 2, 0]].map(([w, h, x, y]) => { const ge = cajaRedonda(w, h, d, 0.03); ge.translate(x, y, d / 2 - 0.03); return ge; });
  return mergeGeometries(gs)!; };
const msh = (g: THREE.BufferGeometry, m: THREE.Material, sombra = true) => { const me = new THREE.Mesh(g, m); me.castShadow = sombra; me.receiveShadow = true; return me; };
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** enseña roja con corona (inventada, de ningún país) */
export const pintaCorona: Dibujo = (g, W, H) => { g.fillStyle = "#b3262c"; g.fillRect(0, 0, W, H); g.fillStyle = "#8f1d22"; g.fillRect(0, 0, W, H * 0.08); g.fillRect(0, H * 0.92, W, H * 0.08);
  const cx = W * 0.5, cy = H * 0.52, s = H * 0.34; g.fillStyle = "#f1c54a"; g.strokeStyle = "#6b3a10"; g.lineWidth = H * 0.025; g.beginPath();
  g.moveTo(cx - s, cy + s * 0.45); g.lineTo(cx - s * 1.05, cy - s * 0.55); g.lineTo(cx - s * 0.5, cy - s * 0.05); g.lineTo(cx, cy - s * 0.8); g.lineTo(cx + s * 0.5, cy - s * 0.05); g.lineTo(cx + s * 1.05, cy - s * 0.55); g.lineTo(cx + s, cy + s * 0.45); g.closePath(); g.fill(); g.stroke();
  g.fillRect(cx - s, cy + s * 0.45, 2 * s, s * 0.25); g.strokeRect(cx - s, cy + s * 0.45, 2 * s, s * 0.25);
  for (const [x, y] of [[cx - s * 1.05, cy - s * 0.6], [cx, cy - s * 0.86], [cx + s * 1.05, cy - s * 0.6]]) { g.beginPath(); g.arc(x, y, s * 0.12, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = "#c0392b"; for (const k of [-0.5, 0, 0.5]) { g.beginPath(); g.arc(cx + k * s, cy + s * 0.57, s * 0.07, 0, 7); g.fill(); } };

export type Barco = { g: THREE.Group; cubierta: THREE.Group; o: OpcBarco; velas: Tela[]; faroles: Farol[]; portas: (k: (i: number) => number) => void;
  /** sección del casco a la altura x (local): de la regala de babor a la quilla y a la regala de estribor (cuadernas del buque partido) */ seccion: (x: number, n?: number) => THREE.Vector3[];
  /** (navío) castillo y alcázar: tramo en x y altura de su tablazón (m, local del barco) */ cubiertasAltas: { x0: number; x1: number; y: number }[];
  /** casco, borda y regala: el plano los deja sin sombra si el sol rasante tapara la cubierta (`costado.forEach(m => m.castShadow = false)`) */ costado: THREE.Mesh[];
  /** borde de la cubierta: media manga (m) a la eslora x */ mediaManga: (x: number) => number; ancla: Record<string, THREE.Vector3>;
  tic: (t: number, sol: THREE.Vector3, solCol: THREE.Color, cam: THREE.Camera) => void };

export const construirBarco = (o: OpcBarco): Barco => {
  const L = o.eslora, B = o.manga, g = new THREE.Group(), cub = new THREE.Group(); cub.position.y = o.puntal; g.add(cub);
  // ---------- forma del casco ----------
  const anchoS = (s: number) => (s < 0.62 ? 0.84 + 0.16 * Math.sin((s / 0.62) * Math.PI / 2) : Math.pow(Math.max(0, Math.cos(((s - 0.62) / 0.38) * Math.PI / 2)), 0.72));
  const media = (s: number) => (B / 2) * anchoS(s);
  const yTop = (s: number) => o.puntal + o.borda + o.arrufo * Math.pow(2 * s - 1, 2) * (s > 0.5 ? 1.2 : 0.75) + (o.popa && s < 0.2 ? o.popa.alto * sm(0.2, 0.12, s) : 0);
  const yQ = (s: number) => -o.calado * (1 - 0.8 * Math.pow(Math.max(0, (s - 0.75) / 0.25), 1.5));
  const caida = L > 30 ? 0.14 : 0.07, fz = (t: number) => (t < 0.72 ? 1 - Math.pow(1 - t / 0.72, 2.3) : 1 - caida * Math.pow((t - 0.72) / 0.28, 2));   // caída de costado (navío: más)
  const xS = (s: number, t: number) => -L / 2 + s * L + sm(0.86, 1, s) * t * 0.07 * L - sm(0.05, 0, s) * t * 0.02 * L;
  const P = (s: number, t: number, lado: number, dentro = 0) => { const y = yQ(s) + t * (yTop(s) - yQ(s)); return new THREE.Vector3(xS(s, t), y, lado * Math.max(0, media(s) * fz(t) - dentro)); };
  const tDe = (s: number, y: number) => (y - yQ(s)) / (yTop(s) - yQ(s));
  const sDeX = (x: number) => Math.min(1, Math.max(0, (x + L / 2) / L));
  const mediaManga = (x: number) => { const s = sDeX(x); return media(s) * fz(tDe(s, o.puntal)); };

  /** piel: rejilla (s, t) → punto; uv en metros (u a lo largo, v en alto; `vertical` = la textura tiene la tabla en vertical) */
  const piel = (s0: number, s1: number, t0: (s: number) => number, t1: (s: number) => number, lado: number, nx: number, ny: number, dentro = 0, metros = 2, vertical = false, invertir = false) => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= nx; i++) { const s = s0 + ((s1 - s0) * i) / nx; for (let j = 0; j <= ny; j++) { const t = t0(s) + ((t1(s) - t0(s)) * j) / ny, p = P(s, t, lado, dentro);
      pos.push(p.x, p.y, p.z); const u = p.x / metros, v = p.y / metros; uv.push(vertical ? v : u, vertical ? u : v); } }
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * (ny + 1) + j, b = a + 1, c = a + ny + 1, d = c + 1; const fl = (lado > 0) !== invertir; if (fl) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
  };
  const NX = L > 30 ? 90 : 64, TR = L > 30 ? { ancho: 0.5, largo: 0, veta: 0.12, canto: 0.05, clavos: false, juntaAncho: 0.02, relieve: 1.2 } : { ancho: 0.25, largo: 3.2, veta: 0.6, canto: 0.16, juntaAncho: 0.012, relieve: 1.6 },
    mC = mp(o.casco.pbr, { caja: false, tinte: o.casco.tinte, metros: L > 30 ? 3 : 2 }, TR);
  const costado: THREE.Mesh[] = [];
  for (const lado of [1, -1]) { const m = msh(piel(0, 1, () => 0, () => 1, lado, NX, 22, 0, L > 30 ? 3 : 2, o.casco.vertical), mC); costado.push(m); g.add(m); }
  // franjas pintadas: tiras pegadas al casco (1,5 cm fuera)
  for (const f of o.franjas) { const mF = mp(o.casco.pbr, { caja: false, tinte: f.color, metros: L > 30 ? 3 : 2 }, { ...TR, veta: 0.2, semilla: 3 });
    for (const lado of [1, -1]) g.add(msh(piel(0.004, 0.996, (s) => Math.max(0, tDe(s, f.y0)), (s) => Math.min(1, tDe(s, f.y1)), lado, NX, 2, -0.015, L > 30 ? 3 : 2, o.casco.vertical), mF, false)); }
  // espejo de popa: cierra el casco en s = 0
  { const pts: THREE.Vector2[] = []; for (let j = 0; j <= 16; j++) { const p = P(0, j / 16, 1); pts.push(new THREE.Vector2(p.z, p.y)); } for (let j = 16; j >= 0; j--) { const p = P(0, j / 16, -1); pts.push(new THREE.Vector2(p.z, p.y)); }
    const ge = new THREE.ShapeGeometry(new THREE.Shape(pts)); ge.rotateY(-Math.PI / 2); ge.translate(-L / 2 - 0.01, 0, 0); g.add(msh(ge, mp(o.casco.pbr, { tinte: o.casco.tinte, mezcla: o.casco.mezcla, metros: 2 }))); }
  // cara interior de la borda y cubierta
  const mBI = mp("brown_planks_03", { caja: false, tinte: o.bordaInt, metros: 1.5 }, { ancho: 0.19, largo: 0, clavos: false }), gros = L > 30 ? 0.35 : 0.12;
  for (const lado of [1, -1]) { const m = msh(piel(0.004, 0.99, (s) => tDe(s, o.puntal), () => 1, lado, NX, 4, gros, 1.5, true, true), mBI); costado.push(m); g.add(m); }
  { const pts: THREE.Vector2[] = []; for (let i = 0; i <= 60; i++) { const s = i / 60, p = P(s, tDe(s, o.puntal), 1, gros * 0.5); pts.push(new THREE.Vector2(p.x, p.z)); }
    for (let i = 60; i >= 0; i--) { const s = i / 60, p = P(s, tDe(s, o.puntal), -1, gros * 0.5); pts.push(new THREE.Vector2(p.x, p.z)); }
    const gd = new THREE.ShapeGeometry(new THREE.Shape(pts)); gd.rotateX(-Math.PI / 2); gd.translate(0, o.puntal, 0);
    const deck = msh(gd, mp("wood_floor_deck", { metros: L > 30 ? 3.6 : 1.8 }, { base: "#dcb27a", ancho: L > 30 ? 0.3 : 0.24, largo: 2.6, veta: 1, variacion: 0.08, canto: 0.18, nudos: 3 }), false); g.add(deck); }
  // regala: pasamanos redondeado por encima de la borda
  { const mR = mp("weathered_brown_planks", { tinte: o.regala, metros: 1.2 }, { ancho: 0.15, largo: 0, clavos: false });
    for (const lado of [1, -1]) { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 40; i++) { const s = 0.005 + (i / 40) * 0.985; const p = P(s, 1, lado, gros * 0.5); p.y += o.regalaR * 0.4; pts.push(p); }
      const m = msh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, o.regalaR, 8, false), mR); costado.push(m); g.add(m); } }
  const A = new Armador(), mMad = mp("wood_table_001", { metros: 1.4, tinte: "#a8703c" }, { ancho: 0.35, largo: 0, clavos: false, veta: 0.7 }), mHierro = mp("rusty_metal_02", { metros: 0.8, tinte: "#2a2c30", mezcla: 0.9, rugo: 0.55, metal: 0.45, veta: 0.25, satur: 0.6 });
  // candeleros por dentro de la borda
  const paso = L > 30 ? 2.2 : 1.1;
  for (const lado of [1, -1]) for (let x = -L / 2 + paso; x < L / 2 - paso * 1.5; x += paso) { const s = sDeX(x), y0 = o.puntal, y1 = yTop(s), p = P(s, tDe(s, (y0 + y1) / 2), lado, gros + 0.04);
    A.caja(L > 30 ? 0.22 : 0.09, y1 - y0, L > 30 ? 0.2 : 0.08, mBI, p.x, (y0 + y1) / 2, p.z, 0.01); }
  // ---------- portas (navío) ----------
  let portas: (k: (i: number) => number) => void = () => {};
  if (o.portas) { const Po = o.portas, N = Po.filas.length * Po.n, T = Po.tam;
    const gIn = new THREE.PlaneGeometry(T, T), mIn = new THREE.MeshStandardMaterial({ color: Po.interior, roughness: 0.9, emissive: new THREE.Color(Po.interior), emissiveIntensity: 0.15 }); g.userData.luzNoche = [...(g.userData.luzNoche ?? []), { m: mIn, dia: 0.15, noche: 0.9, col: "#b8541a" }];
    const gTapa = cajaRedonda(T * 1.08, T * 1.08, 0.14, 0.03); gTapa.translate(0, -T * 0.54, 0.06);
    const mTapa = mp(o.casco.pbr, { tinte: Po.tapa, mezcla: 0.7, metros: 1.5 }), mMarco = mp(o.casco.pbr, { tinte: "#c8962e", mezcla: 0.6, metros: 1.5 });
    const gBoca = new THREE.CylinderGeometry(0.2, 0.24, 1.1, 12); gBoca.rotateX(Math.PI / 2); gBoca.translate(0, 0, 0.1);
    const iIn = new THREE.InstancedMesh(gIn, mIn, N), iTapa = new THREE.InstancedMesh(gTapa, mTapa, N), iBoca = new THREE.InstancedMesh(gBoca, mHierro, N), iMarco = new THREE.InstancedMesh(marcoPorta(T), mMarco, N);
    const base: THREE.Matrix4[] = [], M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    let i = 0; for (const y of Po.filas) for (let k = 0; k < Po.n; k++) { const s = Po.s0 + ((Po.s1 - Po.s0) * k) / (Po.n - 1), t = tDe(s, y);
      const p = P(s, t, Po.lado), p2 = P(s + 0.003, t, Po.lado), ry = Math.atan2(-(p2.z - p.z), p2.x - p.x) + (Po.lado > 0 ? 0 : Math.PI);
      const b = new THREE.Matrix4().compose(p, q.setFromEuler(e.set(0, ry, 0)), new THREE.Vector3(1, 1, 1)); base.push(b);
      iIn.setMatrixAt(i, M.copy(b).multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.02))); iMarco.setMatrixAt(i, M.copy(b).multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.01))); i++; }
    for (const im of [iIn, iTapa, iBoca, iMarco]) { im.castShadow = im !== iIn; im.receiveShadow = true; g.add(im); }
    portas = (kf) => { for (let j = 0; j < N; j++) { const k = Math.min(1, Math.max(0, kf(j))), b = base[j];
      iTapa.setMatrixAt(j, M.copy(b).multiply(new THREE.Matrix4().makeTranslation(0, T * 0.54, 0.05)).multiply(new THREE.Matrix4().makeRotationX(-1.35 * k)));
      iBoca.setMatrixAt(j, M.copy(b).multiply(new THREE.Matrix4().makeTranslation(0, -0.05, 0.35 * k - 0.4)).multiply(new THREE.Matrix4().makeScale(1, 1, k > 0.02 ? 1 : 0.001))); }
      iTapa.instanceMatrix.needsUpdate = true; iBoca.instanceMatrix.needsUpdate = true; };
    portas(() => 0);
  }
  // ---------- popa del navío: galería de ventanas cálidas ----------
  if (o.popa) { const mV = new THREE.MeshStandardMaterial({ color: "#ffd9a0", emissive: new THREE.Color("#ffb45a"), emissiveIntensity: 0.6, roughness: 0.3 }), _lv = (g.userData.luzNoche = [...(g.userData.luzNoche ?? []), { m: mV, dia: 0.6, noche: 2.4 }]), mMarc = mp(o.casco.pbr, { tinte: "#c8962e", mezcla: 0.6, metros: 1.2 });
    const y0 = o.puntal + 1.2, pT = P(0, tDe(0, y0), 1);
    for (let k = 0; k < o.popa.ventanas; k++) { const z = -pT.z * 0.85 + (k + 0.5) * (1.7 * pT.z / o.popa.ventanas); A.caja(0.1, 1.5, 0.95 * (1.7 * pT.z / o.popa.ventanas) * 0.8, mV, -L / 2 - 0.06, y0 + 0.9, z, 0); }
    A.caja(0.3, 0.35, pT.z * 2, mMarc, -L / 2 - 0.12, y0 + 1.85, 0, 0.05); A.caja(0.3, 0.35, pT.z * 2, mMarc, -L / 2 - 0.12, y0 - 0.05, 0, 0.05);
    for (const lado of [1, -1]) { const p = P(0.06, tDe(0.06, y0 + 0.8), lado); A.en([p.x, y0 + 1, p.z + lado * 0.5], [0, 0, 0], 1, () => { A.caja(3.2, 2.6, 1.0, mMarc, 0, 0, 0, 0.1);
      for (const dx of [-1, 0, 1]) A.caja(0.7, 1.3, 0.1, mV, dx * 0.95, 0.1, lado * 0.51, 0); }); } }
  const cubiertasAltas: { x0: number; x1: number; y: number }[] = [];
  // ---------- volumen del casco (6-dic, revisión: «el casco se lee como una caja plana») ----------
  { const fr = o.franjas.filter((f) => f.y0 > 0.5), rC = L > 30 ? 0.15 : 0.035, mCin = mp("weathered_brown_planks", { tinte: L > 30 ? "#b88a2c" : "#7a4a28", metros: 1.5 }, { ancho: 0.5, largo: 0, clavos: false, veta: 0.3 });
    // cintas: verdugones a lo largo de cada franja, sacan una línea de luz arriba y de sombra abajo
    for (const f of fr) for (const y of [f.y0, f.y1]) for (const lado of [1, -1]) { const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 48; i++) { const s = 0.006 + (i / 48) * 0.985; if (yTop(s) < y + 0.1) continue; pts.push(P(s, tDe(s, y), lado, -rC * 0.6)); }
      if (pts.length > 3) g.add(msh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, rC, 8, false), mCin)); }
    if (L > 30) {
      const mOro = metalPintado("#c9a03c", { rugo: 0.4, metal: 0.55 }), mOsc = maderaPintada({ base: "#16213f", metros: 2, ancho: 0.5, largo: 0, clavos: false, veta: 0.2 });
      // balaustrada tallada en alcázar y castillo: balaustres torneados dorados entre dos pasamanos
      const bal = new THREE.LatheGeometry([[0.07, 0], [0.11, 0.08], [0.06, 0.2], [0.12, 0.42], [0.06, 0.62], [0.09, 0.7]].map(([r, y]) => new THREE.Vector2(r, y)), 8);
      const tramos: [number, number][] = [[0.012, 0.21], [0.82, 0.975]], pos: THREE.Matrix4[] = [];
      for (const [a, b] of tramos) for (const lado of [1, -1]) { const pts: THREE.Vector3[] = [];
        for (let s = a; s <= b; s += 0.55 / L) { const p = P(s, 1, lado, gros * 0.5); p.y += o.regalaR * 0.8; pos.push(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)); pts.push(p.clone().setY(p.y + 0.72)); }
        g.add(msh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.09, 6, false), mOro)); }
      const ib = new THREE.InstancedMesh(bal, mOro, pos.length); pos.forEach((m, i) => ib.setMatrixAt(i, m)); ib.castShadow = true; g.add(ib);
      // castillo (proa) y alcázar (popa): cubiertas altas para que el capitán enemigo se asome por encima de la regala (golpes 2, 12, 16)
      const mCas = maderaPintada({ base: "#cf9f62", metros: 3.6, ancho: 0.3, largo: 2.6 }), mMam = maderaPintada({ base: "#7a3a2a", metros: 2, ancho: 0.3, largo: 0, vertical: true, clavos: false });
      for (const [a, b, y] of [[0.8, 0.995, yTop(0.9) - 0.9], [0.005, 0.2, yTop(0.1) - 1.0]] as [number, number, number][]) { const pts: THREE.Vector2[] = [];
        for (let i = 0; i <= 20; i++) { const s = a + ((b - a) * i) / 20, p = P(s, Math.min(1, tDe(s, y)), 1, gros * 0.5); pts.push(new THREE.Vector2(p.x, p.z)); }
        for (let i = 20; i >= 0; i--) { const s = a + ((b - a) * i) / 20, p = P(s, Math.min(1, tDe(s, y)), -1, gros * 0.5); pts.push(new THREE.Vector2(p.x, p.z)); }
        const gd = new THREE.ShapeGeometry(new THREE.Shape(pts)); gd.rotateX(-Math.PI / 2); gd.translate(0, y, 0); g.add(msh(gd, mCas, false));
        const xi = -L / 2 + (a < 0.5 ? b : a) * L, w = 2 * mediaManga(xi) - gros; A.caja(0.25, y - o.puntal, w, mMam, xi, (y + o.puntal) / 2, 0, 0.03);   // mamparo con su cara al combés
        cubiertasAltas.push({ x0: -L / 2 + a * L, x1: -L / 2 + b * L, y }); }
      // mesas de guarnición a la altura de cada palo, con cadenotes hacia abajo
      for (const pl of o.palos) { const x = -L / 2 + pl.s * L, s = sDeX(x), y = yTop(s) - 1.6;
        for (const lado of [1, -1]) { const p = P(s, tDe(s, y), lado, -0.5); A.caja(7, 0.2, 1.0, mOsc, x, y, p.z, 0.04);
          for (let k = 0; k < 7; k++) { const xx = x - 3 + k, pp = P(sDeX(xx), tDe(sDeX(xx), y - 1.1), lado, -0.12); A.caja(0.08, 2.2, 0.08, mHierro, xx, y - 1.1, pp.z, 0); A.bola(0.16, mOro, xx, y + 0.25, p.z + lado * 0.3); } } }
      // tajamar: espolón curvo de la proa, con canto dorado y mascarón sencillo
      { const ex: THREE.Vector2[] = [], inn: THREE.Vector2[] = [];
        for (let i = 0; i <= 20; i++) { const t = 0.12 + (i / 20) * 0.66, pp = P(1, t, 1), k = Math.pow(Math.sin(((t - 0.12) / 0.66) * Math.PI * 0.62), 0.9);
          inn.push(new THREE.Vector2(pp.x - 0.4, pp.y)); ex.push(new THREE.Vector2(pp.x + 5.2 * k, pp.y + 1.2 * k * k)); }
        const sh = new THREE.Shape([...inn, ...ex.reverse()]); const ge = new THREE.ExtrudeGeometry(sh, { depth: 0.7, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }); ge.translate(0, 0, -0.35);
        g.add(msh(ge, mOsc)); const cur = ex.slice().reverse().map((v) => new THREE.Vector3(v.x, v.y, 0)); g.add(msh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cur), 40, 0.13, 6, false), mOro));
        const pun = cur[cur.length - 1]; const masc = msh(new THREE.CapsuleGeometry(0.45, 1.3, 4, 10), mOro); masc.position.copy(pun).add(new THREE.Vector3(-0.4, 0.4, 0)); masc.rotation.z = -0.9; g.add(masc);
        for (const lado of [1, -1]) { const q = P(0.985, 0.82, lado, -0.1); const vol = msh(new THREE.TorusGeometry(0.5, 0.11, 6, 16, Math.PI * 1.4), mOro); vol.position.copy(q); vol.rotation.y = Math.PI / 2 * lado; g.add(vol); } }
      // galería de popa: balcón con balaustres y faroles grandes encima (los faroles van en o.faroles)
      if (o.popa) { const y0 = o.puntal + 1.2, pT = P(0, tDe(0, y0), 1), W = pT.z * 1.7;
        A.caja(1.3, 0.18, W, mOsc, -L / 2 - 0.65, y0 - 0.12, 0, 0.04); A.caja(0.16, 0.16, W, mOro, -L / 2 - 1.25, y0 + 0.75, 0, 0.03);
        for (let z = -W / 2 + 0.25; z <= W / 2 - 0.2; z += 0.42) A.pon(bal.clone().scale(1, 1.05, 1), mOro, [-L / 2 - 1.25, y0 - 0.03, z]);
        for (const lado of [1, -1]) A.caja(1.3, 0.14, 0.14, mOro, -L / 2 - 0.65, y0 + 0.75, lado * W / 2, 0.02);
        A.caja(0.3, 0.6, W * 0.9, mOro, -L / 2 - 0.1, y0 + 3.1, 0, 0.08); }   // friso tallado sobre las ventanas
    }
  }
  // ---------- palos, vergas, velas y jarcia ----------
  const velas: Tela[] = [], C = new Cuerdas(), r = o.jarcia, mPalo = mp("wood_table_001", { metros: 1.4, tinte: "#b07a45" }, { ancho: 0.35, largo: 0, clavos: false, veta: 0.8, juntaAncho: 0.003 });
  const dibV = o.dibujoVela ?? dibujoVela({ color: o.vela, rotos: o.velasRotas }), rec = !!o.velasRotas;
  for (const pl of o.palos) { const x = -L / 2 + pl.s * L, R0 = L > 30 ? 0.55 : 0.17, H = pl.alto, top = o.puntal + H;
    A.cil(R0 * 0.62, H, mPalo, x, o.puntal + H / 2, 0, [0, 0, 0], 14, R0); for (let k = 1; k <= 4; k++) A.cil(R0 * 1.08 - (k * R0 * 0.08), R0 * 0.25, mHierro, x, o.puntal + (H * k) / 6, 0, [0, 0, 0], 14);
    A.cil(R0 * 2.4, R0 * 0.35, mMad, x, o.puntal + H * 0.72, 0, [0, 0, 0], 14);   // cofa
    if (pl.tipo === "cangreja") {
      const gx = x - 0.2, botY = o.puntal + 2.45,   /* botavara alta: pasa por encima de la gente y de la cocina */ picoY = o.puntal + H * 0.66;
      A.cil(0.07, 6.6, mPalo, gx - 3.3, botY, 0, [0, 0, Math.PI / 2], 10);                                   // botavara
      A.en([gx, picoY, 0], [0, 0, Math.PI / 2 - 0.62], 1, () => A.cil(0.06, 6.2, mPalo, 0, 3.1, 0, [0, 0, 0], 10));   // pico
      const ang = 0.62, pX = gx - 6.2 * Math.cos(ang), pY = picoY + 6.2 * Math.sin(ang);
      const v = tela({ esquinas: [[0, 0], [-6.4, 0.05], [pX - gx, pY - botY], [0, picoY - botY]], dibujo: dibV, recorte: rec, vientre: 0.75, viento: 0.5, seg: [28, 28], relinga: 0.025 });
      v.position.set(gx - 0.12, botY + 0.1, 0.05); g.add(v); velas.push(v);
      // foque: del bauprés a la cofa
      const bx = L / 2 + o.bauprés * 0.9, by = yTop(1) + o.bauprés * 0.35;
      const d = bx - x - 0.4, hy = o.puntal + H * 0.66 - (by - 0.2);   // grátil por el estay: puño de amura en el bauprés, puño de driza arriba junto al palo, escota atrás y abajo
      const fo = tela({ esquinas: [[0, 0], [-d * 0.62, 0.9], [-d * 0.96, hy], [-d * 0.965, hy + 0.01]], dibujo: dibujoVela({ color: o.vela, panos: 6, rizos: [] }), vientre: 0.55, viento: 0.6, seg: [20, 20] });
      fo.position.set(bx - 0.3, by - 0.2, 0); g.add(fo); velas.push(fo);
      C.cabo([bx, by, 0], [x, o.puntal + H * 0.68, 0], { flecha: 0.04, r });   // estay
      C.cabo([gx - 6.4, botY, 0], [gx - 6.4, o.puntal, 0.6], { flecha: 0.02, r: r * 0.8 });   // escota
      C.cabo([pX, pY, 0], [x - 0.4, o.puntal + H * 0.9, 0], { flecha: 0.05, r: r * 0.8 });   // amantillo del pico
      C.cabo([x - 0.3, o.puntal + H * 0.7, 0.12], [x - 0.4, o.puntal + 0.9, 0.35], { flecha: 0.18, r: r * 0.9 });   // driza floja
    } else {
      const nV = pl.vergas ?? 3; let yv = o.puntal + H * 0.3, ancho = B * 1.25;
      for (let k = 0; k < nV; k++) { const yv1 = yv + H * (k === 0 ? 0.24 : 0.2), a1 = ancho * 0.8;
        const bz = pl.braza ?? 0.55; A.en([x, yv, 0], [0, bz, 0], 1, () => A.cil(R0 * 0.45, ancho + 1, mPalo, R0 * 1.4, 0, 0, [Math.PI / 2, 0, 0], 10));
        const v = tela({ esquinas: [[-ancho / 2, 0], [ancho / 2, 0], [a1 / 2, yv1 - yv - 0.4], [-a1 / 2, yv1 - yv - 0.4]], dibujo: dibV, recorte: rec, vientre: ancho * 0.17, viento: 0.35, seg: [20, 18], relinga: 0.07 });
        v.rotation.y = Math.PI / 2 + bz; v.position.set(x + R0 * 1.5 * Math.cos(bz), yv + 0.2, -R0 * 1.5 * Math.sin(bz));   // cuelga de la verga de arriba (yv1) a la de abajo (yv)
        g.add(v); velas.push(v);
        yv = yv1; ancho = a1; }
      { const bz = pl.braza ?? 0.55; A.en([x, yv, 0], [0, bz, 0], 1, () => A.cil(R0 * 0.4, ancho + 1, mPalo, R0 * 1.4, 0, 0, [Math.PI / 2, 0, 0], 10)); }
      if (pl.s < 0.4) { const v = tela({ esquinas: [[0, 0], [-L * 0.16, 0], [-L * 0.13, H * 0.3], [0, H * 0.36]], dibujo: dibV, recorte: rec, vientre: 1.6, viento: 0.4, seg: [20, 20], relinga: 0.07 });   // cangreja de mesana
        v.position.set(x - 0.6, o.puntal + 3, 0.3); g.add(v); velas.push(v); A.cil(0.3, L * 0.17, mPalo, x - L * 0.085, o.puntal + 3, 0, [0, 0, Math.PI / 2], 10); }
      if (pl.s > 0.7) { const bx = L / 2 + o.bauprés * 0.9, by = yTop(1) + o.bauprés * 0.35;
        const d = bx - x, hy = o.puntal + H * 0.6 - by;
        const fo = tela({ esquinas: [[0, 0], [-d * 0.6, 3], [-d * 0.95, hy], [-d * 0.96, hy + 0.01]], dibujo: dibujoVela({ color: o.vela, panos: 8, rizos: [] }), vientre: 1.6, viento: 0.5, seg: [20, 20] });
        fo.position.set(bx - 1, by, 0); g.add(fo); velas.push(fo); C.cabo([bx, by, 0], [x, o.puntal + H * 0.68, 0], { flecha: 0.2, r }); }
    }
    // obenques: 3-6 por banda, de la mesa de guarnición a la cofa, con flechates
    const nO = L > 30 ? 6 : 3;
    for (const lado of [1, -1]) { const tops: THREE.Vector3[] = [], bots: THREE.Vector3[] = [];
      for (let k = 0; k < nO; k++) { const xb = x - (L > 30 ? 1.2 : 0.35) * (k - 0.5), s = sDeX(xb), pb = P(s, 1, lado); pb.z += lado * (L > 30 ? 0.9 : 0.25); pb.y -= L > 30 ? 0.6 : 0.15;
        const pt = new THREE.Vector3(x, o.puntal + H * 0.7, lado * R0 * 1.5); C.cabo(pb, pt, { flecha: 0.01, r }); tops.push(pt); bots.push(pb);
        A.cil(r * 4, r * 6, mMad, pb.x, pb.y + 0.12 * (L > 30 ? 3 : 1), pb.z, [0, 0, 0], 8);   // vigota
        C.cabo(pb, new THREE.Vector3(pb.x, pb.y - (L > 30 ? 1.2 : 0.35), pb.z - lado * 0.04), { flecha: 0, r: r * 0.9 }); }
      C.flechates(bots[0], tops[0], bots[nO - 1], tops[nO - 1], L > 30 ? 1.1 : 0.4, r * 0.6); }
    // bandera del tope
    if (o.bandera === "nuestra" && pl === o.palos[o.palos.length - 1]) { const f = tela({ esquinas: [[0, 0], [1.5, 0], [1.5, 1.0], [0, 1.0]], dibujo: pintaBandera, vientre: 0.12, viento: 1, seg: [16, 8], px: [512, 340] });
      f.position.set(x, top + 0.05, 0); f.rotation.y = Math.PI; f.castShadow = false; g.add(f); velas.push(f); A.cil(0.025, 1.4, mPalo, x, top + 0.6, 0, [0, 0, 0], 8); }
  }
  if (o.bandera === "corona") { const xs = -L / 2 - 0.5, ys = yTop(0) + 1; A.cil(0.12, 7, mPalo, xs, ys + 2.5, 0, [0, 0, 0.5], 8);
    const f = tela({ esquinas: [[0, 0], [5.5, 0], [5.5, 3.4], [0, 3.4]], dibujo: pintaCorona, vientre: 0.4, viento: 1, seg: [18, 10], px: [512, 320] });
    f.position.set(xs - 1.6, ys + 2.4, 0); f.rotation.y = Math.PI; g.add(f); velas.push(f); }
  // bauprés
  { const bx = L / 2, by = yTop(1); A.en([bx - 0.4, by - 0.1, 0], [0, 0, -Math.PI / 2 + 0.33], 1, () => A.cil(L > 30 ? 0.45 : 0.1, o.bauprés, mPalo, 0, o.bauprés / 2, 0, [0, 0, 0], 10, L > 30 ? 0.3 : 0.07)); }
  g.add(C.malla(matCuerda("#a8845a", { paso: L > 30 ? 0.12 : 0.03, vaiven: L > 30 ? 0.25 : 0.05 })));
  // ---------- cubierta de la balandra: cañones, cocina, timón ----------
  if (o.canones) for (const c of o.canones) { const x = -L / 2 + c.s * L, zb = mediaManga(x) - gros - 0.55; A.en([x, o.puntal, c.lado * zb], [0, c.lado > 0 ? 0 : Math.PI, 0], 1, () => canon(A, mMad, mHierro));
    // porta en la borda: marco oscuro por dentro y por fuera
    const s = sDeX(x); for (const d of [gros + 0.012, -0.03]) { const p = P(s, tDe(s, o.puntal + 0.47), c.lado, d); A.caja(0.5, 0.42, 0.02, new THREE.MeshStandardMaterial({ color: "#3a1810", roughness: 1 }), p.x, p.y, p.z, 0); } }
  if (o.cocina) { const x = -L / 2 + o.cocina.s * L; cocina(A, x, o.puntal); }
  if (o.timon) { const x = -L / 2 + o.timon.s * L; A.en([x, o.puntal, 0], [0, Math.PI / 2, 0], 1, () => timon(A, mMad)); }
  g.add(A.fin());
  // faroles
  const faroles: Farol[] = (o.faroles ?? []).map(([x, y, z]) => { const e = o.farolEsc ?? 1, f = farol(true); f.scale.setScalar(e); f.position.set(x, y + 0.4 * e, z); g.add(f);
    // de dónde cuelga: pescante de hierro clavado a la borda (o candelero en crujía), nada flota
    const s = sDeX(x), enBorda = Math.abs(z) > 0.5, y0 = enBorda ? yTop(s) - 0.35 * e : o.puntal, yA = y + 0.55 * e, mP = new THREE.MeshStandardMaterial({ color: "#2b2a2c", roughness: 0.55, metalness: 0.4 });
    const zp = enBorda ? Math.sign(z) * (mediaManga(x) - gros * 0.5) : z - 0.25 * e;
    const poste = msh(new THREE.CylinderGeometry(0.02 * e, 0.025 * e, yA - y0, 8), mP); poste.position.set(x, (y0 + yA) / 2, zp); g.add(poste);
    const brazo = msh(new THREE.CylinderGeometry(0.016 * e, 0.016 * e, Math.abs(zp - z) + 0.04, 6), mP); brazo.rotation.x = Math.PI / 2; brazo.position.set(x, yA, (zp + z) / 2); g.add(brazo);
    const gancho = msh(new THREE.CylinderGeometry(0.008 * e, 0.008 * e, 0.16 * e, 6), mP); gancho.position.set(x, y + 0.475 * e, z); g.add(gancho);
    return f; });
  const ancla: Record<string, THREE.Vector3> = { proa: new THREE.Vector3(L / 2, yTop(1), 0), popa: new THREE.Vector3(-L / 2, yTop(0), 0) };
  const tic = (t: number, sol: THREE.Vector3, solCol: THREE.Color, cam: THREE.Camera) => { velas.forEach((v) => v.pon(t, sol, solCol, cam, 0.35)); };
  const seccion = (x: number, n = 14) => { const s = sDeX(x), out: THREE.Vector3[] = []; for (let i = n; i >= 0; i--) out.push(P(s, i / n, -1)); for (let i = 1; i <= n; i++) out.push(P(s, i / n, 1)); return out; };
  return { g, cubierta: cub, o, velas, faroles, portas, mediaManga, ancla, tic, costado, seccion, cubiertasAltas };
};

/** cañón de cubierta (RC [4] [22]; 8-dic, 2.ª vuelta): tubo de hierro oscuro con brillo, de perfil torneado SUAVE (48 lados, cascabel, faja de culata, astrágalos
 *  y brocal en el propio perfil), muñones con sobremuñoneras, y cureña de MADERA con veta: dos gualderas escalonadas con pernos, ejes y cuatro ruedas con cubo de hierro. Boca hacia +z local */
// un solo material para los tubos de todos los cañones (una malla, como en la 1.ª vuelta: auditar_munecos no la cuenta como pieza suelta y la mano del grumete puede apoyarse en el tubo)
let _mTubo: THREE.MeshStandardMaterial | null = null;
const canon = (A: Armador, mMad: THREE.Material, _mHi: THREE.Material) => {
  const mCur = maderaPintada({ base: "#b0602e", metros: 0.9, ancho: 0.15, largo: 0, clavos: false, veta: 1.6, canto: 0.16, variacion: 0.1, juntaAncho: 0.008 });
  const mTubo = (_mTubo ??= metalPintado("#687080", { rugo: 0.28, metal: 0.35 })), mFe = metalPintado("#2c2f38", { rugo: 0.45, metal: 0.3 });
  // perfil [radio, eje]: tramos lisos subdivididos (sin facetas) y resaltes vivos (fajas)
  const P: [number, number][] = []; const arco = (c: [number, number][], n = 8) => { const cv = new THREE.SplineCurve(c.map(([r, y]) => new THREE.Vector2(r, y))); for (let i = 0; i <= n; i++) { const q = cv.getPoint(i / n); P.push([Math.max(0, q.x), q.y]); } };
  arco([[0, -0.64], [0.05, -0.638], [0.1, -0.625], [0.138, -0.58], [0.152, -0.52]], 10);                      // culata en cúpula
  P.push([0.166, -0.52], [0.166, -0.47], [0.152, -0.47]);                                           // faja de culata
  arco([[0.152, -0.46], [0.146, -0.3], [0.138, -0.12]], 6); P.push([0.147, -0.12], [0.147, -0.085], [0.134, -0.085]);
  arco([[0.134, -0.08], [0.122, 0.2], [0.11, 0.43]], 8); P.push([0.119, 0.43], [0.119, 0.455], [0.11, 0.455]);
  arco([[0.11, 0.46], [0.114, 0.51], [0.132, 0.565], [0.14, 0.595], [0.132, 0.618]], 10);          // brocal
  P.push([0.08, 0.62], [0.074, 0.3]);                                                                 // ánima
  // misma caja que el tubo de la 1.ª vuelta (radio ≤ 0,155, eje −0,64…0,61): las manos que lo agarran siguen midiendo igual en auditar_munecos
  const tubo = new THREE.LatheGeometry(P.map(([r, y]) => new THREE.Vector2(r * 0.934, Math.min(0.61, y))), 48); tubo.rotateX(Math.PI / 2);
  A.pon(tubo, mTubo, [0, 0.5, 0.1], [-0.06, 0, 0]); A.cil(0.073, 0.02, new THREE.MeshStandardMaterial({ color: "#0c0b0c", roughness: 1 }), 0, 0.538, 0.45, [Math.PI / 2 - 0.06, 0, 0], 20);   // fondo negro del ánima
  A.cil(0.04, 0.46, mTubo, 0, 0.485, 0.06, [0, 0, Math.PI / 2], 14); A.cil(0.042, 0.06, mTubo, 0, 0.532, -0.565, [Math.PI / 2, 0, 0], 14); A.bola(0.058, mTubo, 0, 0.535, -0.625);   // cuello y cascabel                                   // muñones
  for (const sx of [-1, 1]) {
    A.pon(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-0.45, 0), new THREE.Vector2(0.35, 0), new THREE.Vector2(0.35, 0.42), new THREE.Vector2(0.05, 0.42), new THREE.Vector2(0.05, 0.3), new THREE.Vector2(-0.15, 0.3), new THREE.Vector2(-0.15, 0.2), new THREE.Vector2(-0.45, 0.2)]), { depth: 0.07, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }), mCur, [sx > 0 ? 0.232 : -0.162, 0.08, 0], [0, -Math.PI / 2, 0]);
    A.caja(0.08, 0.022, 0.17, mFe, sx * 0.197, 0.512, 0.06, 0.006);                                   // sobremuñonera
    for (const [z, y] of [[-0.38, 0.19], [-0.24, 0.19], [-0.07, 0.3], [0.13, 0.4], [0.29, 0.4], [0.29, 0.2], [0.02, 0.17]]) A.cil(0.017, 0.014, mFe, sx * 0.248, y, z, [0, 0, Math.PI / 2], 10);   // pernos
    for (const zz of [-0.32, 0.25]) { A.cil(0.115, 0.05, mMad, sx * 0.265, 0.115, zz, [0, 0, Math.PI / 2], 24); A.cil(0.042, 0.06, mFe, sx * 0.268, 0.115, zz, [0, 0, Math.PI / 2], 12); } }
  A.caja(0.5, 0.075, 0.075, mCur, 0, 0.115, -0.32, 0.01); A.caja(0.5, 0.075, 0.075, mCur, 0, 0.115, 0.25, 0.01); A.caja(0.36, 0.05, 0.5, mCur, 0, 0.2, -0.05, 0.01);   // ejes y solera
  A.pon(new THREE.TorusGeometry(0.035, 0.009, 6, 14), mFe, [0, 0.24, -0.46], [0, 0, 0]);             // argolla de retenida
  { const mBala = metalPintado("#2c2f38", { rugo: 0.45, metal: 0.3 }); for (const [x, z] of [[0.55, -0.5], [0.66, -0.36], [0.6, -0.62]]) A.bola(0.06, mBala, x, 0.06, z); }   // balas
};
/** cocina: caseta de tablas pintadas con puerta de cuarterón, portillo con luz y chimenea */
const cocina = (A: Armador, x: number, y0: number) => {
  const mT = mp("blue_painted_planks", { metros: 1.4, tinte: "#4a7f78" }, { ancho: 0.16, largo: 0, clavos: false }), mTe = mp("old_planks_02", { metros: 1.2, tinte: "#6e4526", mezcla: 0.45 }), mM = mp("wood_table_001", { metros: 1, tinte: "#6e4526", mezcla: 0.4 });
  const mLuz = new THREE.MeshStandardMaterial({ color: "#ffd9a0", emissive: new THREE.Color("#ffa040"), emissiveIntensity: 1.2 }), mHi = new THREE.MeshStandardMaterial({ color: "#2a2c30", roughness: 0.6, metalness: 0.3 });
  A.en([x, y0, 0], [0, 0, 0], 1, () => { A.caja(1.9, 1.9, 2.3, mT, 0, 0.95, 0, 0.03); A.caja(2.15, 0.12, 2.55, mTe, 0, 1.96, 0, 0.03);
    A.caja(0.08, 1.5, 0.78, mM, -0.97, 0.78, 0, 0.01); A.caja(0.03, 0.03, 0.12, mHi, -1.02, 0.83, 0.25, 0);   // puerta a popa (−x) y tirador (7-dic: corto como el de la hoja de Piratas2; el largo asomaba por el hueco abierto)
    for (const z of [-0.65, 0.65]) { A.cil(0.15, 0.05, mHi, -0.96, 1.35, z, [0, 0, Math.PI / 2], 16); A.cil(0.12, 0.02, mLuz, -0.985, 1.35, z, [0, 0, Math.PI / 2], 16); }
    for (const z of [-1.16, 1.16]) { A.cil(0.15, 0.05, mHi, 0.2, 1.3, z, [Math.PI / 2, 0, 0], 16); A.cil(0.12, 0.02, mLuz, 0.2, 1.3, z * 1.012, [Math.PI / 2, 0, 0], 16); }
    A.cil(0.13, 0.9, mHi, 0.45, 2.45, 0.5, [0, 0, 0], 12); A.cil(0.17, 0.12, mHi, 0.45, 2.92, 0.5, [0, 0, 0], 12); });
};
/** timón de 1,1 m con 8 cabillas sobre pedestal */
const timon = (A: Armador, mMad: THREE.Material) => {
  const mL = new THREE.MeshStandardMaterial({ color: "#c9a14a", roughness: 0.35, metalness: 0.8 });
  A.caja(0.3, 0.9, 0.3, mMad, 0, 0.45, 0, 0.03); A.cil(0.05, 0.35, mL, 0, 1.0, 0.2, [Math.PI / 2, 0, 0], 10);
  A.en([0, 1.0, 0.38], [0, 0, 0], 1, () => { A.pon(new THREE.TorusGeometry(0.45, 0.035, 8, 32), mMad); A.cil(0.08, 0.12, mL, 0, 0, 0, [Math.PI / 2, 0, 0], 12);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; A.en([0, 0, 0], [0, 0, a], 1, () => { A.cil(0.018, 0.9, mMad, 0, 0, 0, [0, 0, 0], 6); A.cil(0.028, 0.18, mMad, 0, 0.55, 0, [0, 0, 0], 8); }); } });
};

/** BARRIL de cubierta (0,9 m; 8-dic, 2.ª vuelta, como RC [16 s]): duelas con veta y junta oscura, panza torneada, cuatro aros de hierro con REMACHES,
 *  tapa con tablas y cartela amarilla con el rótulo pintado */
export const barril = (o: { rotulo?: string; alto?: number; color?: string; rendija?: number } = {}) => {
  const H = o.alto ?? 0.9, R = H * 0.34, g = new THREE.Group();
  const prof: THREE.Vector2[] = []; for (let i = 0; i <= 12; i++) { const y = -0.5 + i / 12; prof.push(new THREE.Vector2(R * (1 - 0.56 * y * y), y * H)); }
  const geo = new THREE.LatheGeometry(prof, 40), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 2 * Math.PI * R) / 0.9, (uv.getY(i) * H) / 0.9);
  const mD = mp("wood_planks_dirt", { caja: false, tinte: o.color ?? "#cc8c40", metros: 0.9 }, { ancho: 0.1, largo: 0, clavos: false, veta: 1.5, canto: 0.2, juntaAncho: 0.011, variacion: 0.11 });
  const mHi = metalPintado("#465060", { rugo: 0.36, metal: 0.3 }), mRem = metalPintado("#8f9aac", { rugo: 0.3, metal: 0.3 });
  g.add(msh(geo, mD));
  const rDe = (yy: number) => R * (1 - 0.56 * (yy / H) * (yy / H));
  // aros: flejes anchos pegados a la duela, con remaches
  const ys = [-0.42, -0.25, 0.25, 0.42], nR = 12, rem = new THREE.InstancedMesh(new THREE.SphereGeometry(0.011, 8, 6), mRem, ys.length * nR), T = new THREE.Object3D();
  ys.forEach((y, j) => { const y0 = y * H - 0.027, y1 = y * H + 0.027, fl = new THREE.CylinderGeometry(rDe(y1) + 0.008, rDe(y0) + 0.008, 0.054, 40, 1, true); g.add(msh(fl, mHi).translateY(y * H));
    for (let k = 0; k < nR; k++) { const a = (k / nR) * Math.PI * 2 + j * 0.37, r = rDe(y * H) + 0.004; T.position.set(Math.cos(a) * r, y * H, Math.sin(a) * r); T.updateMatrix(); rem.setMatrixAt(j * nR + k, T.matrix); } });
  rem.userData.sinTinta = true; rem.castShadow = false; g.add(rem);
  for (const s of [1, -1]) { const tp = new THREE.CylinderGeometry(R * 0.85, R * 0.85, 0.02, 28); const m = msh(tp, mp("wood_planks_dirt", { metros: 0.6, tinte: "#b87c3c" }, { ancho: 0.1, largo: 0, clavos: false, veta: 1.2 })); m.position.y = s * (H / 2 - 0.025); g.add(m); }
  if (o.rotulo) { const c = document.createElement("canvas"); c.width = 512; c.height = 256; const x = c.getContext("2d")!; x.clearRect(0, 0, 512, 256);
    const rr = (a: number, b: number, w: number, h: number, r: number) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); };
    const gr = x.createLinearGradient(0, 20, 0, 236); gr.addColorStop(0, "#ffd95a"); gr.addColorStop(0.55, "#f2b830"); gr.addColorStop(1, "#d99a22");
    rr(14, 22, 484, 212, 34); x.fillStyle = gr; x.fill(); x.lineWidth = 14; x.strokeStyle = "#2c1608"; x.stroke();
    rr(34, 42, 444, 172, 22); x.lineWidth = 5; x.strokeStyle = "rgba(120,70,20,0.75)"; x.stroke();
    let px = 150; x.textAlign = "center"; x.textBaseline = "middle"; do { x.font = `bold ${px}px Georgia, serif`; px -= 6; } while (x.measureText(o.rotulo).width > 400 && px > 40);
    x.fillStyle = "rgba(255,240,190,0.7)"; x.fillText(o.rotulo, 256, 135); x.fillStyle = "#3a1c0a"; x.fillText(o.rotulo, 256, 131);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const geoR = new THREE.CylinderGeometry(R * 1.012, R * 1.012, H * 0.3, 24, 1, true, -0.8, 1.6);
    const mr = new THREE.Mesh(geoR, new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); mr.rotation.y = Math.PI / 2; g.add(mr); }
  g.position.y = H / 2; const raiz = new THREE.Group(); raiz.add(g); return raiz;
};
/** caja de tablas con listones, cantoneras de hierro y letras de plantilla en las cuatro caras (RC [40 s]) */
export const cajaRotulo = (rot: string, w = 0.8, h = 0.6, d = 0.6) => { const g = new THREE.Group(), mM = mp("old_planks_02", { metros: 0.8, tinte: "#d6aa6a" }, { vertical: false, ancho: 0.135, largo: 0, veta: 1.3, juntaAncho: 0.01 }), mL = maderaPintada({ base: "#9a6232", metros: 0.8, ancho: 0.2, largo: 0, clavos: false, veta: 1 });
  const mFe = metalPintado("#465060", { rugo: 0.4, metal: 0.3 });
  g.add(msh(cajaRedonda(w, h, d, 0.02), mM).translateY(h / 2));
  for (const y of [0.05, h - 0.05]) { for (const z of [-1, 1]) g.add(msh(new THREE.BoxGeometry(w + 0.03, 0.075, 0.028), mL).translateY(y).translateZ(z * (d / 2 + 0.008))); for (const x of [-1, 1]) g.add(msh(new THREE.BoxGeometry(0.028, 0.075, d + 0.03), mL).translateY(y).translateX(x * (w / 2 + 0.008))); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) { g.add(msh(new THREE.BoxGeometry(0.06, h - 0.02, 0.06), mL).translateY(h / 2).translateX(x * (w / 2 - 0.012)).translateZ(z * (d / 2 - 0.012)));
    for (const y of [0.045, h - 0.045]) g.add(msh(new THREE.BoxGeometry(0.1, 0.1, 0.1), mFe).translateY(y).translateX(x * (w / 2 - 0.02)).translateZ(z * (d / 2 - 0.02))); }
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const x = c.getContext("2d")!; let px = 150; x.textAlign = "center"; x.textBaseline = "middle"; do { x.font = `bold ${px}px Georgia, serif`; px -= 6; } while (x.measureText(rot).width > 440 && px > 40);
  x.fillStyle = "#2c1608"; x.fillText(rot, 256, 132);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const mt = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const [ry, lado, off] of [[0, w, d], [Math.PI, w, d], [Math.PI / 2, d, w], [-Math.PI / 2, d, w]] as number[][]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(lado * 0.74, h * 0.42), mt); p.rotation.y = ry; p.position.set(Math.sin(ry) * (off / 2 + 0.003), h / 2, Math.cos(ry) * (off / 2 + 0.003)); g.add(p); }
  return g; };
/** saco de arpillera atado (para pilas junto a la amurada) */
export const saco = (s = 1) => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: "#d9bd86", roughness: 1 }), mC = new THREE.MeshStandardMaterial({ color: "#8a6a3c", roughness: 1 });
  const b = msh(new THREE.SphereGeometry(0.26 * s, 16, 12), m); b.scale.set(1.3, 0.6, 0.9); b.position.y = 0.155 * s; g.add(b);
  const n = msh(new THREE.ConeGeometry(0.07 * s, 0.16 * s, 8), m); n.rotation.z = -Math.PI / 2 - 0.3; n.position.set(0.36 * s, 0.2 * s, 0); g.add(n);
  const a = msh(new THREE.TorusGeometry(0.045 * s, 0.012 * s, 6, 12), mC); a.rotation.y = Math.PI / 2; a.rotation.z = -0.3; a.position.set(0.31 * s, 0.185 * s, 0); g.add(a); return g; };
/** atacador y lampazo de cañón: asta con taco de madera en una punta y borla de lana en la otra (para apoyar en la amurada) */
export const atacador = (largo = 1.9) => { const g = new THREE.Group(), mP = maderaPintada({ base: "#c79a5c", metros: 1, ancho: 0.3, largo: 0, clavos: false, veta: 0.6 });
  g.add(msh(new THREE.CylinderGeometry(0.02, 0.02, largo, 10), mP).translateY(largo / 2)); g.add(msh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 14), maderaPintada({ base: "#8a5a30", metros: 1, ancho: 0.3, largo: 0, clavos: false })).translateY(0.07));
  const l = msh(new THREE.SphereGeometry(0.085, 12, 10), new THREE.MeshStandardMaterial({ color: "#efe6cf", roughness: 1 })); l.scale.set(1, 1.5, 1); l.position.y = largo - 0.06; g.add(l); return g; };
/** balde de madera con asa */
export const balde = () => { const g = new THREE.Group(), mD = mp("wood_planks_dirt", { metros: 0.5, tinte: "#c88c46" }, { ancho: 0.08, largo: 0, clavos: false, veta: 1.2, juntaAncho: 0.008 }), mH = new THREE.MeshStandardMaterial({ color: "#465060", roughness: 0.4, metalness: 0.3 });
  g.add(msh(new THREE.CylinderGeometry(0.17, 0.14, 0.3, 18, 1, true), mD).translateY(0.15)); g.add(msh(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 18), mD).translateY(0.01));
  for (const y of [0.06, 0.24]) { const t = new THREE.TorusGeometry(0.14 + y * 0.1 + 0.006, 0.013, 6, 24); t.rotateX(Math.PI / 2); g.add(msh(t, mH).translateY(y)); }
  const asa = new THREE.TorusGeometry(0.16, 0.008, 6, 20, Math.PI); g.add(msh(asa, mH).translateY(0.3)); return g; };
/** pila de balas en pirámide */
export const pilaBalas = (n = 3) => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: "#2a2b2f", roughness: 0.45, metalness: 0.5 }), r = 0.065, geo = new THREE.SphereGeometry(r, 14, 10);
  for (let k = 0; k < n; k++) for (let i = 0; i < n - k; i++) for (let j = 0; j < n - k; j++) g.add(msh(geo, m).translateX((i - (n - k - 1) / 2) * 2 * r).translateZ((j - (n - k - 1) / 2) * 2 * r).translateY(r + k * r * 1.41));
  return g; };
export { catenaria };
