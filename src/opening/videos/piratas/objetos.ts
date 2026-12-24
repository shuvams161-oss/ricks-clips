// «Piratas» — OBJETOS DE MANO en 3D (lo único que no va dibujado en el muñeco). Simples, con el estilo de videos/torre/objetos.ts: colores planos de `mt`,
// agarre en el origen y el objeto hacia +y (el farol cuelga hacia −y de su anilla). Se llevan con `m.llevar(obj, mano, giro, radio)`. SIN VER EN IMAGEN (5-dic).
import * as THREE from "three";
import { mt, COL } from "../torre/objetos";

const msh = (geo: THREE.BufferGeometry, mat: THREE.Material, p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0]) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); return m; };
const grupo = (...hijos: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...hijos); return g; };
const sombra = <T extends THREE.Object3D>(g: T) => { g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g; };
const cil = (r0: number, r1: number, h: number, n = 16, abierto = false) => new THREE.CylinderGeometry(r0, r1, h, n, 1, abierto);
const toro = (R: number, r: number, n = 24) => new THREE.TorusGeometry(R, r, 8, n);
const ACERO = "#dfe6ee";

/** ESPADA de hoja curva (0,76 m): empuñadura del color dado con vueltas doradas, guarda redonda y hoja de acero. Las tres del espadachín: blanca, negra y roja */
export const espada = (empunadura = "#26232b") => { const s = new THREE.Shape(); s.moveTo(-0.016, 0.085); s.quadraticCurveTo(-0.012, 0.45, 0.05, 0.76); s.quadraticCurveTo(0.03, 0.45, 0.016, 0.085); s.closePath();
  const gh = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false, curveSegments: 12 }); gh.translate(0, 0, -0.003);
  const O = mt(COL.oro, 0.8), vueltas = [0, 1, 2, 3].map((i) => msh(toro(0.017, 0.004, 12), O, [0, -0.085 + i * 0.045, 0], [Math.PI / 2, 0, 0]));
  return sombra(grupo(msh(gh, mt(ACERO, 0.9)), msh(cil(0.046, 0.046, 0.012, 18), O, [0, 0.08, 0]), msh(cil(0.015, 0.017, 0.2, 10), mt(empunadura), [0, -0.025, 0]), msh(cil(0.02, 0.02, 0.02, 10), O, [0, -0.135, 0]), ...vueltas)); };

/** FAROL de mano: cuelga de su anilla (origen) hacia abajo; `encender(k)` apaga o enciende el cristal (0-1). `conLuz` añade una luz puntual ámbar (cara: una por farol) */
export type Farol = THREE.Group & { encender: (k: number) => void };
export const farol = (conLuz = false): Farol => { const H = mt(COL.hierro, 0.6), llama = new THREE.MeshStandardMaterial({ color: "#ffd27a", emissive: new THREE.Color("#ff9a2a"), emissiveIntensity: 2.2, roughness: 0.6 });
  const barras = [0, 1, 2, 3].map((i) => msh(cil(0.005, 0.005, 0.2, 6), H, [0.062 * Math.cos(i * Math.PI / 2 + 0.78), -0.245, 0.062 * Math.sin(i * Math.PI / 2 + 0.78)]));
  const g = sombra(grupo(msh(cil(0.07, 0.085, 0.03, 12), H, [0, -0.36, 0]), msh(cil(0.03, 0.08, 0.06, 12), H, [0, -0.115, 0]), msh(toro(0.045, 0.006), H, [0, -0.04, 0]), ...barras)) as Farol;
  g.add(msh(cil(0.058, 0.058, 0.2, 12), llama, [0, -0.245, 0]));   // el cristal no hace sombra
  const luz = conLuz ? new THREE.PointLight("#ffb050", 1.2, 4, 2) : null; if (luz) { luz.position.y = -0.245; g.add(luz); }
  g.encender = (k: number) => { llama.emissiveIntensity = 2.2 * k; llama.color.set(k > 0.05 ? "#ffd27a" : "#5a544a"); if (luz) luz.intensity = 1.2 * k; }; return g; };

/** BARRIL PEQUEÑO de ron (0,34 m de alto), centrado en el origen: duelas con panza, dos aros de hierro y tapas */
export const barrilPequeno = () => { const perfil = [[0.11, -0.17], [0.135, -0.09], [0.145, 0], [0.135, 0.09], [0.11, 0.17]].map(([r, y]) => new THREE.Vector2(r, y)), M = mt(COL.madera), Hi = mt(COL.hierro, 0.6);
  return sombra(grupo(msh(new THREE.LatheGeometry(perfil, 20), M), msh(cil(0.108, 0.108, 0.012, 20), mt(COL.maderaC), [0, 0.164, 0]), msh(cil(0.108, 0.108, 0.012, 20), mt(COL.maderaO), [0, -0.164, 0]),
    ...[-0.105, 0.105].map((y) => msh(toro(0.132, 0.008), Hi, [0, y, 0], [Math.PI / 2, 0, 0])))); };

/** CATALEJO de tres tramos (0,46 m) con anillas de latón; se agarra por el tramo ancho */
export const catalejo = () => { const L = mt(COL.laton, 0.8), C = mt("#3a2a26");
  return sombra(grupo(msh(cil(0.022, 0.024, 0.16, 14), C, [0, 0.03, 0]), msh(cil(0.018, 0.02, 0.16, 14), L, [0, 0.18, 0]), msh(cil(0.014, 0.016, 0.14, 14), C, [0, 0.32, 0]),
    ...[-0.05, 0.11, 0.255, 0.39].map((y, i) => msh(cil(0.026 - i * 0.004, 0.026 - i * 0.004, 0.014, 14), L, [0, y, 0])))); };

/** SARTÉN de hierro con mango de madera (0,4 m): el fondo mira a la cámara */
export const sarten = () => { const Hi = mt(COL.plomo, 0.5);
  return sombra(grupo(msh(cil(0.012, 0.014, 0.2, 10), mt(COL.maderaO), [0, 0.04, 0]), msh(cil(0.008, 0.008, 0.06, 8), Hi, [0, 0.16, 0]), msh(cil(0.125, 0.105, 0.035, 22), Hi, [0, 0.3, 0], [Math.PI / 2, 0, 0]),
    msh(cil(0.108, 0.108, 0.004, 22), mt("#2a2c32", 0.3), [0, 0.3, 0.017], [Math.PI / 2, 0, 0]))); };

/** BANDERA propia (PERSONAJES §5; NO es el emblema del anime): paño negro con la cabeza de NUESTRO muñeco como calavera (disco redondo, cuencas redondas y sonrisa torcida
 *  de dientes), sombrero de paja con cinta roja y dos tibias. Origen en el centro del lado del mástil; cuelga hacia +x. `fase` (rad) mueve la onda: pásale 0,2 * F */
/** dibujo de NUESTRA bandera en un canvas de W×H (6-dic: separado para que la vela y la tela con viento del kit lo pinten) */
export const pintaBandera = (g: CanvasRenderingContext2D, W: number, H: number) => { g.save(); g.scale(W / 512, H / 340); { const W = 512, H = 340;
  const TIN = "#17151b", HUESO = "#f4efe2", cx = W / 2, cy = H * 0.57, R = 78; g.lineCap = "round"; g.lineJoin = "round";
  g.fillStyle = "#211f27"; g.fillRect(0, 0, W, H); g.strokeStyle = "#3a3742"; g.lineWidth = 6; g.strokeRect(9, 9, W - 18, H - 18);
  for (const s of [-1, 1]) { const x0 = cx - s * 150, y0 = cy + 92, x1 = cx + s * 150, y1 = cy - 58;
    for (const [col, lw, rr] of [[TIN, 40, 25], [HUESO, 26, 18]] as const) { g.strokeStyle = col; g.fillStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      for (const [x, y] of [[x0, y0], [x1, y1]]) for (const k of [-1, 1]) { g.beginPath(); g.arc(x + k * 5, y + k * s * 8, rr, 0, 7); g.fill(); } } }
  g.fillStyle = HUESO; g.strokeStyle = TIN; g.lineWidth = 9; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.stroke();
  g.fillStyle = TIN; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 30, cy - 2, 17, 20, 0, 0, 7); g.fill(); }
  g.save(); g.translate(cx + 3, cy + 38); g.rotate(-0.08); g.beginPath(); g.moveTo(-44, -8); g.quadraticCurveTo(0, 12, 46, -14); g.quadraticCurveTo(40, 22, 0, 24); g.quadraticCurveTo(-36, 22, -44, -8); g.closePath();
  g.fillStyle = "#fffdf6"; g.fill(); g.lineWidth = 6; g.stroke(); g.clip(); g.lineWidth = 4; for (const x of [-26, -9, 8, 25]) { g.beginPath(); g.moveTo(x, -14); g.lineTo(x, 26); g.stroke(); } g.restore();
  const hy = cy - R * 0.6; g.fillStyle = "#e3c36a"; g.lineWidth = 8; g.beginPath(); g.ellipse(cx, hy, 128, 22, 0, 0, 7); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(cx - 66, hy - 2); g.bezierCurveTo(cx - 62, hy - 92, cx + 62, hy - 92, cx + 66, hy - 2); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#b8322c"; g.beginPath(); g.moveTo(cx - 66, hy - 2); g.lineTo(cx - 64, hy - 24); g.quadraticCurveTo(cx, hy - 12, cx + 64, hy - 24); g.lineTo(cx + 66, hy - 2); g.quadraticCurveTo(cx, hy + 10, cx - 66, hy - 2); g.closePath(); g.fill(); g.lineWidth = 5; g.stroke();
  } g.restore(); };
export const bandera = (ancho = 1.2, fase = 0) => { const W = 512, H = 340, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!;
  pintaBandera(g, W, H);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(ancho, (ancho * H) / W, 18, 6); geo.translate(ancho / 2, 0, 0); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / ancho; p.setZ(i, Math.sin(u * 7 - fase) * 0.045 * ancho * u); } geo.computeVertexNormals();
  return sombra(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.92, metalness: 0 }))); };

export const CATALOGO_OBJ_PIRATAS = (): [string, THREE.Object3D][] => [["espada", espada()], ["espadaBlanca", espada("#f1ece0")], ["espadaRoja", espada("#a8262c")], ["farol", farol()], ["barrilPequeno", barrilPequeno()], ["catalejo", catalejo()], ["sarten", sarten()], ["bandera", bandera(0.36)]];
