// muneco3 · atrezo mínimo del piloto: barril y jarra dorada, pintados con el mismo degradado y casco de tinta que el muñeco.
import * as THREE from "three";
import { matPintura, matTinta, TINTA } from "./pintura";
import type { V3 } from "./esqueleto";

const hecho = new Map<string, THREE.Object3D>();

function texBarril(): THREE.Texture {
  const W = 512, H = 256, c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d")!;
  const tonos = ["#8A5730", "#7C4D29", "#935F35", "#84522C"];
  const n = 18; for (let i = 0; i < n; i++) { x.fillStyle = tonos[(i * 7) % 4]; x.fillRect((i * W) / n, 0, W / n + 1, H); }
  x.fillStyle = "#4E2E1C"; for (let i = 0; i < n; i++) x.fillRect((i * W) / n - 1.5, 0, 3, H);
  x.fillStyle = "#4A4954"; for (const v of [0.2, 0.8]) x.fillRect(0, H * (1 - v) - 9, W, 18);
  x.fillStyle = TINTA; for (const v of [0.2, 0.8]) { x.fillRect(0, H * (1 - v) - 11, W, 3); x.fillRect(0, H * (1 - v) + 8, W, 3); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

/** Barril de pie con la base en el origen. */
export function barril(radio: number, alto: number, luz: V3): THREE.Object3D {
  const k = `barril|${radio}|${alto}|${luz}`; const y = hecho.get(k); if (y) return y.clone();
  const g = new THREE.Group(), pts: THREE.Vector2[] = [], ptsH: THREE.Vector2[] = [], T = 0.04;
  for (let i = 0; i <= 16; i++) { const v = i / 16, r = radio * (0.84 + 0.16 * Math.sin(Math.PI * v)); pts.push(new THREE.Vector2(r, v * alto)); ptsH.push(new THREE.Vector2(r + T, v * alto + (v - 0.5) * 2 * T)); }
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 40), matPintura({ mapa: texBarril(), sombra: [0.72, 0.66, 0.7], brillo: 0.05, filo: 0.06, luz })));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(ptsH, 40), matTinta(TINTA, THREE.BackSide)));
  const tapa = new THREE.Mesh(new THREE.CircleGeometry(radio * 0.84 - 0.05, 40).rotateX(-Math.PI / 2), matTinta("#5B3A22")); tapa.position.y = alto - 0.06; g.add(tapa);
  const boca = new THREE.Mesh(new THREE.TorusGeometry(radio * 0.84 - 0.02, 0.045, 8, 48).rotateX(Math.PI / 2), matPintura({ color: "#9A6638", sombra: [0.75, 0.7, 0.72], luz })); boca.position.y = alto - 0.02; g.add(boca);
  hecho.set(k, g); return g.clone();
}

/** Jarra dorada. El origen es el punto del asa donde se posa la mano-bola; el cuerpo queda hacia −x. */
export function jarra(luz: V3): THREE.Object3D {
  const k = `jarra|${luz}`; const y = hecho.get(k); if (y) return y.clone();
  const g = new THREE.Group(), oro = matPintura({ color: "#F2B425", sombra: [0.78, 0.6, 0.45], brillo: 0.06, filo: 0.12, veta: 0.3, luz }), dentro = matTinta(TINTA, THREE.BackSide);
  const R = 0.17, A = 0.4, T = 0.035;
  const cuerpo = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.92, A, 28), oro); cuerpo.position.set(-(R + 0.13), 0, 0);
  const cuerpoH = new THREE.Mesh(new THREE.CylinderGeometry(R + T, R * 0.92 + T, A + 2 * T, 28), dentro); cuerpoH.position.copy(cuerpo.position);
  const espuma = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.02, R - 0.02, 0.03, 24), matTinta("#FFF3DC")); espuma.position.set(cuerpo.position.x, A / 2 + 0.002, 0);
  const asa = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.04, 10, 28), oro); asa.position.set(-0.115, 0, 0);
  const asaH = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.04 + T, 10, 28), dentro); asaH.position.copy(asa.position);
  g.add(asaH, asa, cuerpoH, cuerpo, espuma);
  hecho.set(k, g); return g.clone();
}

// ---------- atrezo del reparto: piezas de revolución con casco de tinta ----------
const cil = (g: THREE.Object3D, rAbajo: number, rArriba: number, largo: number, y: number, mat: THREE.Material, T = 0.03) => {
  const a = new THREE.Mesh(new THREE.CylinderGeometry(rArriba, rAbajo, largo, 20), mat); a.position.y = y;
  const b = new THREE.Mesh(new THREE.CylinderGeometry(rArriba + T, rAbajo + T, largo + 2 * T, 20), matTinta(TINTA, THREE.BackSide)); b.position.y = y;
  g.add(b, a);
};
/** Espada envainada, 1,03 D de punta a punta. Eje +y: vaina de −0,56 a 0,12, guarda en 0,14 y mango hasta 0,46. El origen es donde cruza el fajín. */
export function espada(vaina: string, mango: string, luz: V3): THREE.Object3D {
  const k = `espada|${vaina}|${mango}|${luz}`; const y = hecho.get(k); if (y) return y.clone();
  const g = new THREE.Group(), p = (color: string, veta = 0) => matPintura({ color, sombra: [0.7, 0.64, 0.72], brillo: 0.05, filo: 0.1, veta, pint: veta ? 1 : 0.5, luz });
  cil(g, 0.03, 0.038, 0.68, -0.22, p(vaina)); cil(g, 0.072, 0.072, 0.03, 0.14, p("#F2B92E", 0.4), 0.024); cil(g, 0.034, 0.034, 0.3, 0.305, p(mango));
  hecho.set(k, g); return g.clone();
}
/** Sartén. El origen es el punto del mango donde se posa la mano; el mango va hacia +x. */
export function sarten(luz: V3): THREE.Object3D {
  const k = `sarten|${luz}`; const y = hecho.get(k); if (y) return y.clone();
  const g = new THREE.Group(), hierro = matPintura({ color: "#4B4A5E", sombra: [0.66, 0.62, 0.72], brillo: 0.06, filo: 0.14, veta: 0.4, pint: 1, luz });
  const mango = new THREE.Group(); mango.rotation.z = -Math.PI / 2; cil(mango, 0.035, 0.035, 0.46, 0.2, matPintura({ color: "#8A5730", sombra: [0.7, 0.64, 0.7], luz })); g.add(mango);
  const plato = new THREE.Group(); plato.position.x = 0.72; cil(plato, 0.25, 0.31, 0.08, 0, hierro);
  const fondo = new THREE.Mesh(new THREE.CircleGeometry(0.275, 32).rotateX(-Math.PI / 2), matTinta("#33313F")); fondo.position.y = 0.042; plato.add(fondo); g.add(plato);
  hecho.set(k, g); return g.clone();
}
/** Catalejo de tres tramos a lo largo de +y; la mano se posa en el origen. */
/** cristal del catalejo (compartido por todos los clones): azul noche liso; un vídeo puede ponerle `map` (reflejo) */
export const MAT_LENTE = new THREE.MeshBasicMaterial({ color: "#4a78d8", side: THREE.DoubleSide, toneMapped: false });
export function catalejo(luz: V3): THREE.Object3D {
  const k = `catalejo|${luz}`; const y = hecho.get(k); if (y) return y.clone();
  const g = new THREE.Group(), laton = matPintura({ color: "#F2B92E", sombra: [0.78, 0.6, 0.45], brillo: 0.06, filo: 0.12, veta: 0.4, pint: 1, luz }), cuero = matPintura({ color: "#7A4326", sombra: [0.7, 0.62, 0.68], luz });
  cil(g, 0.05, 0.05, 0.32, -0.02, laton); cil(g, 0.064, 0.064, 0.26, 0.26, cuero); cil(g, 0.08, 0.08, 0.2, 0.48, laton);
  // (7-dic) la LENTE va en la boca del tubo (objetivo): aro de latón y cristal. El vídeo puede darle un reflejo con MAT_LENTE.map
  { const cajas = new THREE.Box3().setFromObject(g), yb = cajas.max.y, aro = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.014, 8, 30), laton); aro.rotation.x = Math.PI / 2; aro.position.y = yb;
    const cristal = new THREE.Mesh(new THREE.CircleGeometry(0.098, 30), MAT_LENTE); cristal.rotation.x = Math.PI / 2; cristal.position.y = yb + 0.004; cristal.name = "lente"; g.add(aro, cristal); }
  hecho.set(k, g); return g.clone();
}
/** Cuchara de palo a lo largo de +y; la mano se posa en el origen y el cazo queda en +0,5. */
export function cuchara(luz: V3): THREE.Object3D {
  const k = `cuchara|${luz}`; const y = hecho.get(k); if (y) return y.clone();
  const g = new THREE.Group(), palo = matPintura({ color: "#C98B4E", sombra: [0.74, 0.64, 0.66], brillo: 0.05, filo: 0.1, veta: 0.3, pint: 1, luz });
  cil(g, 0.02, 0.024, 0.52, 0.15, palo, 0.024);
  const cazo = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), palo); cazo.scale.set(0.075, 0.105, 0.035); cazo.position.y = 0.5;
  const cazoH = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), matTinta(TINTA, THREE.BackSide)); cazoH.scale.set(0.1, 0.13, 0.06); cazoH.position.y = 0.5;
  g.add(cazoH, cazo);
  hecho.set(k, g); return g.clone();
}

/** («parche») Garfio de oro. El origen es la muñeca; +y sale del antebrazo; el gancho se curva en el plano x-y, hacia +x. Alto 0,36 D. */
export function garfio(luz: V3, color = "#F2B92E"): THREE.Object3D {
  const k = `garfio|${color}|${luz}`; const y = hecho.get(k); if (y) return y.clone();
  const g = new THREE.Group(), oro = matPintura({ color, sombra: [0.78, 0.58, 0.42], brillo: 0.07, filo: 0.14, veta: 0.45, pint: 1, luz }), dentro = matTinta(TINTA, THREE.BackSide);
  cil(g, 0.085, 0.1, 0.13, 0, oro, 0.026);   // copa sobre el muñón
  const pts = [[0, 0.06], [0, 0.17], [0.035, 0.27], [0.12, 0.335], [0.215, 0.31], [0.265, 0.22], [0.25, 0.13], [0.2, 0.075]].map(([a, b]) => new THREE.Vector3(a, b, 0));
  const cur = new THREE.CatmullRomCurve3(pts, false, "centripetal"), fin = pts[pts.length - 1], tan = cur.getTangent(1).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(cur, 40, 0.034, 10, false), oro), new THREE.Mesh(new THREE.TubeGeometry(cur, 40, 0.06, 10, false), dentro));
  const punta = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.1, 10), oro); punta.position.copy(fin).addScaledVector(tan, 0.05); punta.quaternion.copy(q);
  const puntaH = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.17, 10), dentro); puntaH.position.copy(fin).addScaledVector(tan, 0.058); puntaH.quaternion.copy(q);
  g.add(punta, puntaH);
  hecho.set(k, g); return g.clone();
}
/** («parche») Anillo de oro de pie (eje z). El origen es su centro; radio 0,075 D. */
export function anillo(luz: V3): THREE.Object3D {
  const k = `anillo|${luz}`; const y = hecho.get(k); if (y) return y.clone();
  const g = new THREE.Group(), oro = matPintura({ color: "#FFC62E", sombra: [0.78, 0.58, 0.42], brillo: 0.08, filo: 0.16, veta: 0.5, pint: 1, luz });
  g.add(new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.046, 10, 32), matTinta(TINTA, THREE.BackSide)), new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.024, 10, 32), oro));
  hecho.set(k, g); return g.clone();
}
