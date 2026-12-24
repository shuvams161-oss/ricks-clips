// muneco3 · construir: redibuja el muñeco entero a la medida de la pose (manual 15 d: «encima se dibuja el 2D entero en cada fotograma»).
// Cabeza = bola blanca sin cuello; torso = alubia estrecha de sección circular barrida por la espina, con la ropa en una textura alrededor
// (el contorno no cambia al girar y el dibujo se desliza); brazos y piernas = trazos curvos de tinta por las articulaciones del IK;
// manos = bolitas oscuras; pies = gancho del mismo trazo; pañuelo y nudo = volúmenes; cara = capa que se desliza dentro del círculo (k = 0,5).
import * as THREE from "three";
import { MED, resolver, type Articulaciones, type Pose3, type V3 } from "./esqueleto";
import { MANO, aplicarLuzSitio, matPintura, matTinta, puntaPuro, texCara, texPanuelo, texRayas, texRopa, texSombra, TINTA, type Capa, type LuzSitio, type Marca } from "./pintura";
import { atras, geoBorde, geoCapa, hacerGorro, hacerPelo, type Gorro, type Pelo } from "./gorros";
import { espada, garfio } from "./atrezo3";

/** Objeto 3D pegado al torso, que gira con él: s = altura (D), ang = vuelta (rad, + = izquierda del muñeco), fuera = separación, el = elevación del mango, az = apertura hacia fuera. */
export interface Colgado { t: "espada"; vaina: string; mango: string; s: number; ang: number; fuera: number; el: number; az?: number }

export interface Estilo3 {
  rayaA: string; rayaB: string;       // camiseta (ficha §8)
  panuelo: string; lunar: string;
  piel: string; sombraPiel: [number, number, number];
  boton?: string;                      // marca de prueba para la tira de giro
  ancho?: number;                      // escala del ancho de la alubia (1 = 0,73 D)
  ropa?: Capa[];                       // ropa por capas en la textura del torso (si falta: camiseta de rayas)
  gorro?: Gorro | null;                // si falta: pañuelo de lunares; null = sin gorro
  pelo?: Pelo;
  marca?: Marca;
  semilla?: number;                    // forma «de mano» de cabeza y torso; si falta sale del propio estilo
                        // como mucho una marca en la cara
  colgados?: Colgado[];
  // --- («parche», 7-dic) piezas nuevas; si faltan, el muñeco es el de siempre ---
  cuelloPiel?: { color: string; s?: number; grosor?: number };            // cuello de piel con volumen alrededor de los hombros (abrigo de piel)
  garfio?: { color?: string };                                             // la mano izquierda es un garfio 3D (gira con pose.garfio)
  pelos?: number;                                                          // calvo con n pelos sueltos en la coronilla (se mecen con cabeza.cuelga)
  faldon?: { color: string; forro?: string; largo?: number };              // abrigo largo abierto por delante: faldón que cuelga de la cintura, sigue a las piernas y vuela con pose.abrigo
  aro?: { lado: 1 | -1; color?: string };                                  // pendiente de aro en la oreja (lado −1 = izquierda de la imagen con la cara de frente)
  talla?: number;                                                          // escala del muñeco entero desde los pies (1,07 = un 7 % más alto)
  coleta?: { color: string; cinta: string; az?: number; largo?: number };  // coleta trenzada que sale de la nuca hacia az (rad; 0 = la cara) y se mece con cabeza.cuelga
}
export const PIRATA_ROJO: Estilo3 = { rayaA: "#E54826", rayaB: "#F9F0E7", panuelo: "#E13525", lunar: "#FBEDE6", piel: "#FBF6F1", sombraPiel: [0.916, 0.89, 0.946] };
export const PIRATA_AZUL: Estilo3 = { rayaA: "#384786", rayaB: "#F5ECE8", panuelo: "#2C8ADC", lunar: "#F4F4FB", piel: "#FDF8F5", sombraPiel: [0.9, 0.885, 0.95], ancho: 1.04 };

export interface Entorno { clothTurn?: number; cam: V3; luz: V3; suelo?: number; sombra?: string; sombraFuerza?: number; sombraLargo?: number; sitio?: LuzSitio } // sitio: color de la luz principal y luces puntuales (neutro si falta) // sombraLargo > 1: luz baja de tarde, la mancha se alarga en contra de la luz

// ---------- perfil de la alubia: (s, r) por parámetro q, con normal analítica ----------
function perfil(q: number): { s: number; r: number } {
  const M = MED;
  if (q < 0.3) { const a = (-Math.PI / 2) * (1 - q / 0.3); return { s: M.sb * (1 + Math.sin(a)), r: M.rmax * Math.pow(Math.cos(a), 0.72) }; }
  if (q < 0.75) { const t = (q - 0.3) / 0.45, e = (1 - Math.cos(Math.PI * t)) / 2; return { s: M.sb + (M.st - M.sb) * t, r: M.rmax + (M.rtop - M.rmax) * e }; }
  const a = ((q - 0.75) / 0.25) * (Math.PI / 2);
  return { s: M.st + (M.LT - M.st) * Math.sin(a), r: M.rtop * Math.cos(a) };
}
const QS: number[] = [];
for (let i = 0; i <= 8; i++) QS.push((0.3 * i) / 8);
for (let i = 1; i <= 14; i++) QS.push(0.3 + (0.45 * i) / 14);
for (let i = 1; i <= 6; i++) QS.push(0.75 + (0.25 * i) / 6);
const SEG_A = 32;

/** Alubia barrida por la espina. extra > 0 = casco de tinta (se pinta por dentro). Secciones circulares: el contorno no depende del giro. */
function geoAlubia(art: Articulaciones, extra: number, ancho = 1, haciaCam?: THREE.Vector3, sem = 0): THREE.BufferGeometry {
  // Forma y línea medidas en RicksClips (rc_piloto_A): vista desde la cámara, la alubia no es simétrica (el lado derecho de la imagen más curvo, el izquierdo más recto)
  // y el contorno mide 0,066 D a la derecha, 0,023 D a la izquierda y 0,072 D abajo. Se calcula respecto a la cámara: no gira con el cuerpo y la ropa se desliza dentro.
  const lat = new THREE.Vector3(), rad = new THREE.Vector3(), ampForma = haciaCam ? 0.04 + 0.02 * azarS(sem, 4) : 0;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), n = new THREE.Vector3(), p = new THREE.Vector3();
  QS.forEach((q) => {
    const pf = (t: number) => { const o = perfil(t); return { s: o.s, r: o.r * ancho }; };
    const a0 = pf(Math.max(0, q - 1e-3)), a1 = pf(Math.min(1, q + 1e-3)), a = pf(q);
    let ds = a1.s - a0.s, dr = a1.r - a0.r; const l = Math.hypot(ds, dr) || 1; ds /= l; dr /= l;
    const nr = ds, nt = -dr; // normal del perfil en (radial, tangente)
    const { p: c, tan } = art.espina(a.s / MED.LT);
    e1.copy(art.frente).addScaledVector(tan, -art.frente.dot(tan)).normalize();
    e2.crossVectors(tan, e1);
    if (haciaCam) lat.crossVectors(tan, haciaCam).normalize();
    const curva = ampForma * Math.sin(Math.PI * Math.min(1, Math.max(0, (q - 0.08) / 0.62))), fondo = q < 0.3 ? Math.pow(1 - q / 0.3, 1.5) : 0;
    for (let j = 0; j <= SEG_A; j++) {
      const ang = (j / SEG_A - 0.5) * Math.PI * 2, co = Math.cos(ang), si = Math.sin(ang);
      n.set(0, 0, 0).addScaledVector(e1, co * nr).addScaledVector(e2, si * nr).addScaledVector(tan, nt);
      const lado = haciaCam ? rad.set(0, 0, 0).addScaledVector(e1, co).addScaledVector(e2, si).dot(lat) : 0; // +1 = borde derecho de la imagen
      const r = a.r * (1 + lado * curva), gro = haciaCam ? (1 + 0.48 * lado) * (1 - fondo) + 1.62 * fondo : 1;
      p.copy(c).addScaledVector(e1, co * r).addScaledVector(e2, si * r).addScaledVector(n, extra * gro * (1 + (haciaCam ? 0.08 : 0.2) * Math.sin(q * 13 + 1)));
      pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(j / SEG_A, a.s / MED.LT);
    }
  });
  const W = SEG_A + 1;
  for (let i = 0; i < QS.length - 1; i++) for (let j = 0; j < SEG_A; j++) {
    const a = i * W + j, b = a + 1, c = a + W, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

// ---------- piezas fijas (se crean una vez) ----------
const cache = new Map<string, unknown>();
function una<T>(clave: string, f: () => T): T { if (!cache.has(clave)) cache.set(clave, f()); return cache.get(clave) as T; }
const esfera = (r: number, sy = 1) => { const g = new THREE.SphereGeometry(r, 48, 32); if (sy !== 1) { g.scale(1, sy, 1); g.computeVertexNormals(); } return g; };

const CAP_R = 0.508, CAP_RY = 0.462, CAP_TETA = 1.47, CAP_Y = 0.012, CAP_INCL = -0.1;
/** Borde del pañuelo: delante y a los lados como siempre (CAP_TETA); por detrás baja hasta la nuca (CAP_NUCA). */
const CAP_NUCA = 2.5, limPan = (fi: number) => CAP_TETA + (CAP_NUCA - CAP_TETA) * atras(fi), limPanU = (u: number) => limPan(u * 2 * Math.PI - Math.PI / 2);
function geoCasquete(extra: number): THREE.BufferGeometry {
  return geoCapa(CAP_R, CAP_RY, limPan, { extra, mas: extra > 0 ? 0.05 : 0, seg: 96, filas: 28, fi0: -Math.PI / 2, vTot: 2 * CAP_TETA, bajo: extra > 0 ? [1.55, 1.8, 0.008] : undefined });
}

/** Marco del torso a la altura s. */
function marco(art: Articulaciones, s: number) {
  const { p, tan } = art.espina(s / MED.LT), e1 = art.frente.clone().addScaledVector(tan, -art.frente.dot(tan)).normalize();
  return { p, tan, e1, e2: new THREE.Vector3().crossVectors(tan, e1) };
}
function ejeColgado(art: Articulaciones, c: Colgado, ancho: number) {
  const m = marco(art, c.s), rad = m.e1.clone().multiplyScalar(Math.cos(c.ang)).addScaledVector(m.e2, Math.sin(c.ang)), az = c.az ?? 0;
  const base = m.p.clone().addScaledVector(rad, MED.rmax * ancho + c.fuera);
  const dir = m.e1.clone().multiplyScalar(Math.cos(c.el) * Math.cos(az)).addScaledVector(rad, Math.cos(c.el) * Math.sin(az)).addScaledVector(m.tan, Math.sin(c.el)).normalize();
  return { base, dir };
}
/** Punto del mango de un colgado donde se posa la mano-bola. */
export function mangoDe(art: Articulaciones, c: Colgado, ancho = 1): THREE.Vector3 { const { base, dir } = ejeColgado(art, c, ancho); return base.addScaledVector(dir, 0.42); }

/** Semilla fija por personaje: la forma «de mano» no tiembla entre fotogramas. */
function semillaDe(est: Estilo3): number {
  if (est.semilla !== undefined) return est.semilla;
  const t = JSON.stringify([est.panuelo, est.rayaA, est.ropa ?? 0, est.gorro ?? 0, est.pelo ?? 0]); let h = 7;
  for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 9973;
  return h;
}
function azarS(s: number, i: number): number { const v = Math.sin(s * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); }
/** Forma de la cabeza vista desde la cámara (no gira con el cuerpo): óvalo algo irregular, de 0,973 a 1,007 del radio. */
const formaCabeza = (a: number, s: number) => 0.99 + 0.01 * Math.cos(2 * a - 6.283 * azarS(s, 1)) + 0.007 * Math.cos(3 * a - 6.283 * azarS(s, 2));
/** Grosor del contorno de la cabeza como el medido en RicksClips (rc_piloto_A, en D): 0,055 a la derecha, 0,023 a la izquierda y 0,075 en la barbilla. */
const grosorCabeza = (a: number, s: number) => {
  const ab = Math.pow(Math.max(0, -Math.sin(a)), 1.3);
  return 0.039 + 0.016 * Math.cos(a - 0.3 * (azarS(s, 3) - 0.5)) + 0.036 * ab * (1 + 0.45 * Math.cos(a)) + 0.003 * Math.sin(3 * a + 0.7) + 0.002 * Math.sin(5 * a + 2.1);
};
/** Piel de la cabeza: bola con la forma irregular, orientada a la cámara. */
function geoPiel(s: number): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(1, 48, 32), q = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), m = formaCabeza(Math.atan2(y, x), s); q.setXYZ(i, x * m * MED.cabezaR, y * m * MED.cabezaR * MED.cabezaAlto, q.getZ(i) * MED.cabezaR); }
  g.computeVertexNormals(); return g;
}
/** Anillo de tinta de la cabeza: sigue la forma irregular y su grosor es asimétrico (más gordo a la derecha de la imagen y abajo). */
function geoAnillo(s = 0): THREE.BufferGeometry {
  const N = 96, pos: number[] = [0, 0, 0], idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2, t = grosorCabeza(a, s), f = formaCabeza(a, s);
    pos.push((MED.cabezaR * f + t) * Math.cos(a), (MED.cabezaR * MED.cabezaAlto * f + t) * Math.sin(a), 0);
    if (i > 0) idx.push(0, i, i + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); return g;
}
/** Brazo en J (ficha §4): casi recto del hombro al codo y curva cerrada, sin pico, hacia la mano. */
function curvaJ(h: THREE.Vector3, c: THREE.Vector3, m: THREE.Vector3): THREE.Vector3[] {
  const p1 = h.clone().lerp(c, 0.7), p2 = c.clone().lerp(m, 0.5), out: THREE.Vector3[] = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12, u = 1 - t; out.push(h.clone().multiplyScalar(u * u * u).addScaledVector(p1, 3 * u * u * t).addScaledVector(p2, 3 * u * t * t).addScaledVector(m, t * t * t)); }
  return out;
}

/** Trazo de tinta curvo por raíz → articulación → punta (curva suave, nunca un pico), con extremos redondos. */
function trazo(g: THREE.Group, basura: THREE.BufferGeometry[], pts: THREE.Vector3[], radio: number, mat: THREE.Material) {
  const curva = new THREE.CatmullRomCurve3(pts, false, "centripetal");
  const geo = new THREE.TubeGeometry(curva, pts.length > 2 ? 28 : 6, radio, 8, false);
  basura.push(geo); g.add(new THREE.Mesh(geo, mat));
  const bola = una("bola", () => new THREE.SphereGeometry(1, 12, 8));
  for (const p of [pts[0], pts[pts.length - 1]]) { const m = new THREE.Mesh(bola, mat); m.position.copy(p); m.scale.setScalar(radio); g.add(m); }
}

void esfera;
export function construirMuneco(pose: Pose3, est: Estilo3, ent: Entorno): THREE.Group {
  const M = MED, g = new THREE.Group(), basura: (THREE.BufferGeometry | THREE.Texture | THREE.Material)[] = [];
  const cam = new THREE.Vector3(...ent.cam);
  const haciaCam0 = cam.clone().sub(new THREE.Vector3(pose.cadera[0], pose.cadera[1] + 1.5, pose.cadera[2])).normalize();
  const art = resolver(pose, haciaCam0);
  const kl = ent.luz.join(","), sem = semillaDe(est);
  const tinta = una("tinta", () => matTinta(TINTA)), tintaDentro = una("tintaD", () => matTinta(TINTA, THREE.BackSide)), mano = una("mano", () => matTinta(MANO));

  // --- torso: alubia con la camiseta alrededor ---
  const matRopa = est.ropa
    ? una(`ropa3|${JSON.stringify(est.ropa)}|${kl}`, () => matPintura({ mapa: texRopa(est.ropa!, M.LT), sombra: [0.64, 0.56, 0.76], brillo: 0.06, filo: 0.14, pint: 0.6, luz: ent.luz }))
    : una(`ropa|${est.rayaA}|${est.rayaB}|${est.boton}|${kl}`, () => matPintura({ mapa: texRayas(est.rayaA, est.rayaB, M.LT, est.boton), sombra: [0.84, 0.78, 0.88], brillo: 0.04, filo: 0.1, pint: 0.5, luz: ent.luz }));
  const gT = geoAlubia(art, 0, est.ancho ?? 1, haciaCam0, sem), gTh = geoAlubia(art, M.tintaTorso, est.ancho ?? 1, haciaCam0, sem); basura.push(gT, gTh);
  // Studio turn control adds to the authored turn without moving the silhouette or the hands.
  if (ent.clothTurn) {
    const uv = gT.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) - ent.clothTurn / (2 * Math.PI));
  }
  g.add(new THREE.Mesh(gT, matRopa), new THREE.Mesh(gTh, tintaDentro));

  // --- brazos y piernas: trazo de 0,06 D por las articulaciones; manos-bola; pies-gancho ---
  const gt = g as THREE.Group, bg = basura as THREE.BufferGeometry[];
  // (8-dic) brazo de goma: trazo un punto más grueso del hombro por los puntos dados; la mano-bola va al último
  const gD = pose.goma?.D?.length ? [art.hombroD, ...pose.goma.D.map((q) => new THREE.Vector3(...q))] : null, gI = pose.goma?.I?.length ? [art.hombroI, ...pose.goma.I.map((q) => new THREE.Vector3(...q))] : null;
  if (gD) art.manoD = gD[gD.length - 1].clone(); if (gI) art.manoI = gI[gI.length - 1].clone();
  trazo(gt, bg, gD ?? curvaJ(art.hombroD, art.codoD, art.manoD), gD ? M.trazo * (pose.goma?.r ?? 1.12) : M.trazo, tinta);
  trazo(gt, bg, gI ?? curvaJ(art.hombroI, art.codoI, art.manoI), gI ? M.trazo * (pose.goma?.r ?? 1.12) : M.trazo, tinta);
  // colgados: objetos 3D pegados al torso (giran con él)
  for (const c of est.colgados ?? []) {
    const { base, dir } = ejeColgado(art, c, est.ancho ?? 1), o = espada(c.vaina, c.mango, ent.luz);
    o.position.copy(base); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); g.add(o);
  }
  trazo(gt, bg, [art.caderaD, art.rodillaD, art.tobilloD], M.trazo, tinta);
  trazo(gt, bg, [art.caderaI, art.rodillaI, art.tobilloI], M.trazo, tinta);
  trazo(gt, bg, [art.tobilloD, art.puntaD], M.trazo * 1.1, tinta);
  trazo(gt, bg, [art.tobilloI, art.puntaI], M.trazo * 1.1, tinta);
  const bola = una("bola", () => new THREE.SphereGeometry(1, 12, 8)), bolaFina = una("bolaF", () => new THREE.SphereGeometry(1, 24, 16));
  for (const p of est.garfio ? [art.manoD] : [art.manoD, art.manoI]) { const m = new THREE.Mesh(bolaFina, mano); m.position.copy(p); m.scale.setScalar(M.mano * ((p === art.manoD && gD) || (p === art.manoI && gI) ? pose.goma?.puno ?? 1 : 1)); g.add(m); }   // («parche») puño de goma más grande si se pide
  if (est.garfio) {   // garfio: sale del antebrazo y su curva queda de plano a la cámara
    const o = garfio(ent.luz, est.garfio.color), ey = art.manoI.clone().sub(art.codoI).normalize(), ez = haciaCam0.clone().addScaledVector(ey, -haciaCam0.dot(ey)).normalize(), ex = new THREE.Vector3().crossVectors(ey, ez);
    o.position.copy(art.manoI); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(ex, ey, ez)); o.rotateY(pose.garfio ?? 0); g.add(o);
  }
  const vuelo = pose.abrigo ?? 0;
  if (est.faldon) {   // faldón del abrigo: media campana abierta por delante, de la cintura a media pierna; el bajo sigue a las rodillas y vuela
    const fa = est.faldon, m0 = marco(art, 0.34), L = fa.largo ?? 0.78, R0 = M.rmax * (est.ancho ?? 1) + 0.012, A0 = 0.62, NA = 26, NR = 5;
    const rod = art.rodillaD.clone().add(art.rodillaI).multiplyScalar(0.5), bajo = m0.p.clone(); bajo.y -= L; bajo.x += (rod.x - m0.p.x) * 0.55; bajo.z += (rod.z - m0.p.z) * 0.55; bajo.addScaledVector(m0.e2, 0.16 * vuelo).addScaledVector(m0.e1, -0.05 - 0.05 * Math.abs(vuelo));
    const hacer = (extra: number) => { const pos: number[] = [], idx: number[] = [];
      for (let j = 0; j <= NR; j++) { const t = j / NR, c = m0.p.clone().lerp(bajo, t), cmb = 0.06 * Math.sin(Math.PI * t);
        for (let i = 0; i <= NA; i++) { const a = A0 + ((2 * Math.PI - 2 * A0) * i) / NA, r = R0 * (1 + 0.42 * t + 0.035 * t * Math.sin(a * 5 + sem)) + cmb + extra, p = c.clone().addScaledVector(m0.e1, Math.cos(a) * r).addScaledVector(m0.e2, Math.sin(a) * r); if (j === NR) p.y -= extra + 0.02 * Math.sin(a * 3 + 1); if (j === 0) p.y += extra; pos.push(p.x, p.y, p.z); } }
      for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      const ge = new THREE.BufferGeometry(); ge.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex(idx); ge.computeVertexNormals(); basura.push(ge); return ge; };
    const matF = una(`faldon|${fa.color}|${kl}`, () => matPintura({ color: fa.color, sombra: [0.6, 0.56, 0.74], brillo: 0.07, filo: 0.2, pint: 0.8, luz: ent.luz }));
    const matFo = una(`faldonF|${fa.forro ?? fa.color}|${kl}`, () => matPintura({ color: fa.forro ?? fa.color, sombra: [0.6, 0.54, 0.7], brillo: 0.03, filo: 0.05, pint: 0.8, luz: ent.luz, lado: THREE.BackSide }));
    const gf = hacer(0); g.add(new THREE.Mesh(gf, matF), new THREE.Mesh(gf, matFo), new THREE.Mesh(hacer(0.03), tintaDentro));
  }
  if (est.cuelloPiel) {   // cuello de piel (7-dic, ref. del usuario): grande, sobre los hombros, de MECHONES EN PUNTA (conos con casco de tinta) en dos filas; más bajo por delante
    const cp = est.cuelloPiel, mc = marco(art, cp.s ?? 1.0), R = M.rtop * (est.ancho ?? 1) + 0.04, gr = cp.grosor ?? 0.17;
    const matP = una(`piel3|${cp.color}|${kl}`, () => matPintura({ color: cp.color, sombra: [0.8, 0.66, 0.62], brillo: 0.05, filo: 0.14, pint: 1, luz: ent.luz }));
    const cono = una("conoPiel", () => new THREE.ConeGeometry(1, 1, 9, 1).translate(0, 0.5, 0)), Yv = new THREE.Vector3(0, 1, 0);
    for (let fila = 0; fila < 2; fila++) { const n = fila ? 15 : 12;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + 0.28 + fila * 0.21, del = Math.max(0, Math.cos(a)), r = gr * (0.84 + 0.3 * azarS(sem, 20 + i + fila * 17)) * (fila ? 0.82 : 1);
        const rad = mc.e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(mc.e2, Math.sin(a));
        const p = mc.p.clone().addScaledVector(rad, R + fila * 0.1).addScaledVector(mc.tan, 0.03 * Math.sin(i * 2.3) - 0.1 * del - fila * 0.13);
        const b = new THREE.Mesh(bolaFina, matP); b.position.copy(p); b.scale.setScalar(r); const h = new THREE.Mesh(bolaFina, tintaDentro); h.position.copy(p); h.scale.setScalar(r + 0.03); g.add(b, h);
        const dir = rad.clone().multiplyScalar(0.9).addScaledVector(mc.tan, (fila ? -0.75 : 0.1) + 0.35 * (azarS(sem, 60 + i + fila * 31) - 0.5)).addScaledVector(mc.e2, 0.3 * Math.sin(i * 1.9 + fila) - 0.22 * vuelo).normalize(), q = new THREE.Quaternion().setFromUnitVectors(Yv, dir), lar = r * (1.75 + 0.7 * azarS(sem, 90 + i + fila * 13));
        const c1 = new THREE.Mesh(cono, matP); c1.position.copy(p).addScaledVector(dir, r * 0.35); c1.quaternion.copy(q); c1.scale.set(r * 0.74, lar, r * 0.74);
        const c2 = new THREE.Mesh(cono, tintaDentro); c2.position.copy(p).addScaledVector(dir, r * 0.35 - 0.012); c2.quaternion.copy(q); c2.scale.set(r * 0.74 + 0.028, lar + 0.07, r * 0.74 + 0.028); g.add(c1, c2);
      } }
  }
  void bola;

  // --- cabeza: bola blanca, adelantada hacia la cámara para que tape el arranque del torso (anillo de tinta cerrado, sin cuello) ---
  const haciaCam = cam.clone().sub(art.cabeza); const dist = haciaCam.length(); haciaCam.normalize();
  const SESGO = 0.42, kc = 1 - SESGO / dist;
  const cab = new THREE.Group();
  cab.position.copy(art.cabeza).addScaledVector(haciaCam, SESGO); cab.scale.setScalar(kc);
  const giroCab = pose.cabeza?.giro ?? pose.giro;
  cab.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), art.ejeCabeza).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), giroCab));
  const matPiel = una(`piel|${est.piel}|${kl}`, () => matPintura({ color: est.piel, sombra: est.sombraPiel, brillo: 0.012, filo: 0.0, pint: 0.3, luz: ent.luz }));
  // anillo de tinta: disco que mira a cámara en el plano del centro de la cabeza, por delante del torso (anillo cerrado, ficha §1);
  // va 0,013 D más abajo: la línea es 1,5 veces más gruesa en la barbilla (ficha §3)
  const yf0 = art.ejeCabeza.clone().addScaledVector(haciaCam, -art.ejeCabeza.dot(haciaCam)).normalize(), xf0 = new THREE.Vector3().crossVectors(yf0, haciaCam);
  const anillo = new THREE.Mesh(una(`gAnillo3|${sem}`, () => geoAnillo(sem)), tinta);
  anillo.position.copy(cab.position); anillo.scale.setScalar(kc);
  anillo.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xf0, yf0, haciaCam)); g.add(anillo);
  // piel: bola de forma irregular que mira a la cámara (el contorno de la cabeza no gira con el cuerpo)
  const piel = new THREE.Mesh(una(`gPiel|${sem}`, () => geoPiel(sem)), matPiel); piel.position.copy(cab.position); piel.scale.setScalar(kc); piel.quaternion.copy(anillo.quaternion); g.add(piel);
  // pañuelo: casquete con lunares, degradado y veta de brillo; borde de tinta; nudo detrás
  if (est.pelo) cab.add(hacerPelo(est.pelo, ent.luz));
  if (est.gorro) { const o = hacerGorro(est.gorro, ent.luz); o.position.y += pose.cabeza?.gorroY ?? 0; o.rotation.x += pose.cabeza?.gorroIncl ?? 0; cab.add(o); }
  if (est.gorro === undefined) {
    const matPan = una(`pan|${est.panuelo}|${kl}`, () => matPintura({ mapa: texPanuelo(est.panuelo, est.lunar, CAP_R, CAP_TETA, limPanU), sombra: [0.72, 0.56, 0.62], brillo: 0.04, filo: 0.1, veta: 0.5, pint: 1, luz: ent.luz }));
    const matPanLiso = una(`panL|${est.panuelo}|${kl}`, () => matPintura({ color: est.panuelo, sombra: [0.72, 0.56, 0.62], brillo: 0.04, filo: 0.1, pint: 1, luz: ent.luz }));
    const pan = new THREE.Group(); pan.position.y = CAP_Y + (pose.cabeza?.gorroY ?? 0); pan.rotation.x = CAP_INCL + (pose.cabeza?.gorroIncl ?? 0); cab.add(pan);
    pan.add(new THREE.Mesh(una("gCap3", () => geoCasquete(0)), matPan), new THREE.Mesh(una("gCapH3", () => geoCasquete(0.042)), tintaDentro));
    const yb = CAP_RY * Math.cos(CAP_TETA), rb = CAP_R * Math.sin(CAP_TETA);
    pan.add(new THREE.Mesh(una("gAro3", () => geoBorde(CAP_R, CAP_RY, limPan, { extra: 0.004, radio: 0.027, n: 192 })), tinta)); // borde de tinta: sigue al pañuelo hasta la nuca
    const az = 2.3, nx = Math.sin(az) * (rb + 0.07), nz = Math.cos(az) * (rb + 0.07);
    const pieza = (x: number, y: number, z: number, sx: number, sy: number, sz: number, rz: number) => {
      const grupo = new THREE.Group(); grupo.position.set(x, y, z); grupo.rotation.set(0.25, 0, rz);
      const a = new THREE.Mesh(bolaFina, matPanLiso); a.scale.set(sx, sy, sz);
      const b = new THREE.Mesh(bolaFina, tintaDentro); b.scale.set(sx + 0.03, sy + 0.03, sz + 0.03);
      grupo.add(a, b); pan.add(grupo);
    };
    pieza(nx, yb + 0.0, nz, 0.062, 0.062, 0.06, 0);
    pieza(nx + 0.09, yb - 0.12, nz - 0.05, 0.05, 0.14, 0.022, 0.65); // lazos planos del nudo
    pieza(nx - 0.03, yb - 0.15, nz - 0.08, 0.046, 0.13, 0.022, -0.2);
  }
  // --- («parche») pelos sueltos, coleta y cinta del parche: cuelgan de la cabeza y giran con ella ---
  const cuelga = pose.cabeza?.cuelga ?? 0;
  if (est.pelos) for (let i = 0; i < est.pelos; i++) {
    const a = (i - (est.pelos - 1) / 2) * 0.34, d = i % 2 ? 1 : -1, x0 = Math.sin(a) * 0.2, y0 = 0.455 * Math.cos(a * 0.9), L = 0.2 + 0.1 * azarS(sem, 30 + i);
    trazo(cab, bg, [new THREE.Vector3(x0, y0 - 0.03, 0.05), new THREE.Vector3(x0 + d * 0.02, y0 + L * 0.7, 0.05), new THREE.Vector3(x0 + d * (0.1 + 0.25 * L) + cuelga * 0.1, y0 + L, 0.05), new THREE.Vector3(x0 + d * (0.2 + 0.5 * L) + cuelga * 0.2, y0 + L * 0.55 - Math.abs(cuelga) * 0.03, 0.05)], 0.0125, tinta);
  }
  if (est.aro) {   // pendiente: aro de oro pequeño colgado del lado de la cabeza
    const ar = est.aro, gA = una("aroG", () => new THREE.TorusGeometry(0.052, 0.015, 8, 20)), gAh = una("aroGh", () => new THREE.TorusGeometry(0.052, 0.027, 8, 20));
    const mA = una(`aro|${ar.color ?? "#F2B92E"}|${kl}`, () => matPintura({ color: ar.color ?? "#F2B92E", sombra: [0.8, 0.6, 0.46], brillo: 0.12, filo: 0.16, pint: 1, luz: ent.luz }));
    const p = new THREE.Vector3(ar.lado * 0.468, -0.2 - 0.008 * Math.abs(cuelga), 0.1), a1 = new THREE.Mesh(gA, mA), a2 = new THREE.Mesh(gAh, tintaDentro);
    for (const o of [a1, a2]) { o.position.copy(p); o.rotation.set(0, ar.lado * 0.5, 0.25 * cuelga); cab.add(o); }
  }
  if (est.coleta) {   // (7-dic, director) trenza alquitranada: negra, FINA, con lazo; cae pegada a la nuca y se mece con la cabeza
    const co = est.coleta, az = co.az ?? -2.3, L = co.largo ?? 0.44, h = new THREE.Vector3(Math.sin(az), 0, Math.cos(az)), lat = new THREE.Vector3(Math.cos(az), 0, -Math.sin(az));
    const p0 = new THREE.Vector3(0.455 * Math.sin(az), -0.2, 0.455 * Math.cos(az)), N = 9; let fin = p0;
    const matC = una(`coleta|${co.color}|${kl}`, () => matPintura({ color: co.color, sombra: [0.6, 0.6, 0.78], brillo: 0.14, filo: 0.22, pint: 1, luz: ent.luz }));
    const matL = una(`coletaL|${co.cinta}|${kl}`, () => matPintura({ color: co.cinta, sombra: [0.7, 0.58, 0.64], brillo: 0.04, filo: 0.1, pint: 1, luz: ent.luz }));
    const pt = (t: number) => p0.clone().addScaledVector(h, 0.035 + 0.03 * Math.sin(Math.PI * Math.min(1, t * 1.6))).addScaledVector(lat, cuelga * 0.26 * t * t).add(new THREE.Vector3(0, -0.03 - L * t + 0.05 * Math.abs(cuelga) * t * t, 0));
    for (let i = 0; i < N; i++) {   // eslabones de la trenza, alternados a un lado y a otro
      const t = i / (N - 1), r = 0.036 - 0.014 * t, p = pt(t).addScaledVector(lat, (i % 2 ? 1 : -1) * 0.011 * (1 - t));
      const b = new THREE.Mesh(bolaFina, matC); b.position.copy(p); b.scale.set(r, r * 1.5, r); const hh = new THREE.Mesh(bolaFina, tintaDentro); hh.position.copy(p); hh.scale.set(r + 0.02, r * 1.5 + 0.02, r + 0.02); cab.add(b, hh); fin = p;
    }
    const nudo = pt(0.04);   // lazo: nudo y dos orejas, con dos puntas que cuelgan
    for (const [dx2, dy2, sx, sy] of [[0, 0, 0.03, 0.03], [-0.06, 0.012, 0.045, 0.028], [0.06, 0.012, 0.045, 0.028], [-0.028, -0.06, 0.016, 0.04], [0.028, -0.06, 0.016, 0.04]] as const) {
      const p = nudo.clone().addScaledVector(lat, dx2).addScaledVector(h, 0.012).add(new THREE.Vector3(0, dy2, 0));
      const b = new THREE.Mesh(bolaFina, matL); b.position.copy(p); b.scale.set(sx, sy, 0.022); b.lookAt(p.clone().add(h)); const hh = new THREE.Mesh(bolaFina, tintaDentro); hh.position.copy(p); hh.scale.set(sx + 0.018, sy + 0.018, 0.04); hh.quaternion.copy(b.quaternion); cab.add(b, hh);
    }
    g.userData.coleta = fin.clone().multiplyScalar(kc).applyQuaternion(cab.quaternion).add(cab.position);   // punta de la coleta en el mundo (para atarla)
  }
  if (pose.cara.parche) {   // la cinta del parche por detrás: arco sobre el pelo que continúa la línea del lienzo de la cara
    const q = pose.cara.parche, px = (q.p * 0.285) / 2, py = (pose.cara.ojosY ?? 0) - (q.sube ?? 0) + 0.004, k = 0.64 * Math.max(-1, Math.min(1, q.p)), pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const fi = 2.05 + ((2 * Math.PI - 4.1) * i) / 16; let R = 0.55, y = 0;
      for (let j = 0; j < 3; j++) { y = -(py + k * (R * Math.sin(fi) - px)); R = 0.56 * Math.sqrt(Math.max(0.06, 1 - (y / 0.53) * (y / 0.53))); }
      pts.push(new THREE.Vector3(R * Math.sin(fi), y, R * Math.cos(fi)));
    }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.014, 6, false); basura.push(geo); cab.add(new THREE.Mesh(geo, una("cinta", () => matTinta("#1F1A22"))));
  }
  g.add(cab);

  // --- cara: capa que mira a cámara; los rasgos se deslizan k·t y se comprimen 1 − k·|t| (k = 0,5); de espaldas no hay cara ---
  const azCam = Math.atan2(haciaCam.x, haciaCam.z);
  let rel = giroCab - azCam; rel = Math.atan2(Math.sin(rel), Math.cos(rel));
  const a = Math.abs(rel), sg = Math.sign(rel);
  if (a < 2.6) {
    const K = 0.5;
    const G60 = Math.PI / 3, G90 = Math.PI / 2;
    const des = a <= G60 ? K * Math.sin(a) : a <= G90 ? 0.433 + 0.42 * ((a - G60) / (G90 - G60)) : 0.853 + 0.17 * ((a - G90) / (Math.PI / 4)); // en R: k·sin hasta 60°, luego al borde
    const comp = Math.max(0.3, 1 - K * Math.min(1, a <= Math.PI / 2 ? Math.sin(a) : 1 + (a - Math.PI / 2)));
    const tex = texCara(pose.cara, (sg * des) / 2, pose.cabeza?.caraY ?? 0, comp, est.piel, est.marca); basura.push(tex);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false }); basura.push(mat);
    // (7-dic, Piratas «teeth») con la cámara a menos de ~1,2 D de la cabeza la capa de la cara quedaba a <0,05 m del objetivo y el plano cercano la recortaba:
    //  la cara desaparecía. Ahora la capa nunca baja de 0,2 D (0,1 m) de la cámara, sin pasar por detrás del frente de la cabeza (≈ kc·(dist − 0,52)); el tamaño en pantalla no cambia.
    const ADEL = 0.57, dCam = Math.max(dist - (SESGO + ADEL), Math.min(0.2, 0.6 * kc * (dist - 0.52))), kf = dCam / dist;
    const cara = new THREE.Mesh(una("gCara", () => new THREE.PlaneGeometry(1.05, 1.05)), mat);
    cara.position.copy(art.cabeza).addScaledVector(haciaCam, dist - dCam); cara.scale.setScalar(kf);
    const yf = art.ejeCabeza.clone().addScaledVector(haciaCam, -art.ejeCabeza.dot(haciaCam)).normalize(), xf = new THREE.Vector3().crossVectors(yf, haciaCam);
    cara.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xf, yf, haciaCam));
    cara.renderOrder = 5; g.add(cara);
    if (pose.cara.puro && (pose.cara.puro.nariz ?? 0) > 0.01) {   // («parche») humo que sale por la nariz: dos chorros que bajan y se abren
      const pu = pose.cara.puro, nz = pu.nariz!, th = una("texSombra", () => texSombra()), b0 = cara.position.clone().addScaledVector(xf, ((sg * des) / 2) * kf).addScaledVector(yf, -((pose.cara.ojosY ?? 0) + (pose.cabeza?.caraY ?? 0) + 0.125) * kf);
      for (const l of [-1, 1]) for (let i = 0; i < 4; i++) {
        const e = (((pu.t / 16 + i / 4) % 1) + 1) % 1, mh = new THREE.MeshBasicMaterial({ map: th, color: "#F4F0EA", transparent: true, opacity: 0.62 * Math.min(1, e * 6) * (1 - e) * nz, depthWrite: false, toneMapped: false }); basura.push(mh);
        const m = new THREE.Mesh(una("gHumo", () => new THREE.PlaneGeometry(1, 1)), mh);
        m.position.copy(b0).addScaledVector(xf, l * (0.025 + 0.2 * e) * kf).addScaledVector(yf, -(0.02 + 0.2 * e - 0.16 * e * e) * kf); m.scale.setScalar((0.05 + 0.17 * e) * kf); m.quaternion.copy(cara.quaternion); m.renderOrder = 7; g.add(m);
        const mo = new THREE.MeshBasicMaterial({ map: th, color: "#7A7390", transparent: true, opacity: 0.5 * mh.opacity, depthWrite: false, toneMapped: false }); basura.push(mo);
        const m2 = new THREE.Mesh(m.geometry, mo); m2.position.copy(m.position); m2.scale.copy(m.scale).multiplyScalar(1.22); m2.quaternion.copy(m.quaternion); m2.renderOrder = 6; g.add(m2);
      }
    }
    if (pose.cara.puro) {   // («parche») humo del puro: bocanadas blandas que suben desde la punta, en el plano de la cara
      const pu = pose.cara.puro, pp = puntaPuro(pose.cara, (sg * des) / 2, pose.cabeza?.caraY ?? 0, comp), arr = new THREE.Vector3(0, 1, 0).addScaledVector(haciaCam, -haciaCam.y).normalize();
      const base = cara.position.clone().addScaledVector(xf, pp[0] * kf).addScaledVector(yf, -pp[1] * kf), th = una("texSombra", () => texSombra());
      for (let i = 0; i < 5; i++) {
        const e = (((pu.t / 34 + i / 5) % 1) + 1) % 1, mh = new THREE.MeshBasicMaterial({ map: th, color: "#F4F0EA", transparent: true, opacity: 0.6 * Math.min(1, e * 7) * (1 - e) * (pu.humo ?? 1), depthWrite: false, toneMapped: false }); basura.push(mh);
        const m = new THREE.Mesh(una("gHumo", () => new THREE.PlaneGeometry(1, 1)), mh);
        m.position.copy(base).addScaledVector(arr, (0.05 + 0.75 * e) * kf).addScaledVector(xf, (0.07 * Math.sin(e * 6 + i * 2.1) + 0.12 * e) * kf);
        m.scale.setScalar((0.08 + 0.22 * e) * kf); m.quaternion.copy(cara.quaternion); m.renderOrder = 7; g.add(m);
        const mo = new THREE.MeshBasicMaterial({ map: th, color: "#7A7390", transparent: true, opacity: 0.55 * mh.opacity, depthWrite: false, toneMapped: false }); basura.push(mo);   // cerco malva: el humo se lee también sobre cielo claro
        const m2 = new THREE.Mesh(m.geometry, mo); m2.position.copy(m.position); m2.scale.copy(m.scale).multiplyScalar(1.22); m2.quaternion.copy(m.quaternion); m2.renderOrder = 6; g.add(m2);
      }
    }
  }

  // --- sombra de contacto: mancha bajo el cuerpo, corrida al lado contrario a la luz, y una más prieta bajo cada pie apoyado ---
  const y0 = ent.suelo ?? 0, ts = una("texSombra", () => texSombra());
  const matS = una(`sombra|${ent.sombra}|${ent.sombraFuerza}`, () => new THREE.MeshBasicMaterial({ map: ts, color: ent.sombra ?? "#3A2018", transparent: true, opacity: ent.sombraFuerza ?? 0.42, depthWrite: false, toneMapped: false }));
  const plano = una("gPlano", () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const mancha = (x: number, z: number, sx: number, sz: number, orden: number) => { const m = new THREE.Mesh(plano, matS); m.position.set(x, y0 + 0.004 * orden, z); m.scale.set(sx, 1, sz); m.renderOrder = -2 + orden; g.add(m); };
  const lx = -ent.luz[0], lz = -ent.luz[2], ll = Math.hypot(lx, lz) || 1, alto = Math.max(0, pose.cadera[1] - y0);
  const mx = (art.tobilloD.x + art.tobilloI.x) / 2 * 0.5 + pose.cadera[0] * 0.5, mz = (art.tobilloD.z + art.tobilloI.z) / 2 * 0.5 + pose.cadera[2] * 0.5, largo = ent.sombraLargo ?? 1;
  if (largo > 1) { // luz baja: mancha alargada y girada en contra de la luz
    const m = new THREE.Mesh(plano, matS); m.position.set(mx + (lx / ll) * 0.36 * largo, y0 + 0.004, mz + (lz / ll) * 0.36 * largo); m.scale.set(1.05, 1, 1.1 * largo); m.rotation.y = Math.atan2(lx, lz); m.renderOrder = -1; g.add(m);
  } else mancha(mx + (lx / ll) * 0.22, mz + (lz / ll) * 0.22, 1.5 - alto * 0.15, 0.8, 1);
  for (const [t, p] of [[art.tobilloD, art.puntaD], [art.tobilloI, art.puntaI]] as const) {
    const h = t.y - y0; if (h > 0.3) continue;
    mancha((t.x + p.x) / 2, (t.z + p.z) / 2, 0.5 * (1 - h), 0.3 * (1 - h), 2);
  }
  if (est.talla && est.talla !== 1) {   // más alto desde los pies: el suelo no se mueve
    const ys = Math.min(art.tobilloD.y, art.tobilloI.y, art.puntaD.y, art.puntaI.y) - M.trazo * 1.1, k = est.talla;
    g.scale.setScalar(k); g.position.set(pose.cadera[0] * (1 - k), ys * (1 - k), pose.cadera[2] * (1 - k)); g.userData.talla = { k, pivote: [pose.cadera[0], ys, pose.cadera[2]] };
  }
  aplicarLuzSitio(g, ent.sitio); // también sin sitio: deja neutros los materiales compartidos de la caché
  g.userData.basura = basura; g.userData.art = art;
  return g;
}

export function liberar(g: THREE.Object3D) {
  for (const b of (g.userData.basura ?? []) as { dispose: () => void }[]) b.dispose();
}
