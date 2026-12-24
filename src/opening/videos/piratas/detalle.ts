// «Piratas» — DETALLE Y AMBIENTE de la cubierta (7-dic, dirección de arte; lo que RicksClips tiene y nos faltaba: DECORADO_RC.md).
//   const D = new DetalleCubierta(barco, root);            // una vez, ANTES de entintar (así sus piezas llevan línea)
//   cada fotograma:  D.pon(F, cam, altoPx, { sol, solCol, kN })
// Todo va donde no pisa ni se apoya nadie: pintado a ras de la tablazón (enjaretado, hollín, manchas, sombras de contacto), pegado a los cañones
// (bragueros), detrás de las cajas y los barriles (adujas colgadas), en el techo de la cocina (red con corchos) y en el aire (rayos, motas, chispas).
// La cima de la regala y los barriles (contactos.ts) no se tocan.
import * as THREE from "three";
import { Emisor } from "../../kit/particulas";
import { Cuerdas, matCuerda } from "../../kit/cuerda";
import { maderaPintada, metalPintado } from "../../kit/madera_pintada";
import type { Barco } from "./barco";

const hs = (i: number, s: number) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const lienzo = (W: number, H: number, pinta: (g: CanvasRenderingContext2D) => void, srgb = true) => { const c = document.createElement("canvas"); c.width = W; c.height = H; pinta(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
let _blob: THREE.Texture | null = null;
const blob = () => (_blob ??= lienzo(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 6, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.55, "rgba(255,255,255,0.55)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }));
let _rayo: THREE.Texture | null = null;
/** haz de sol: franja blanda a lo ancho que nace arriba y se apaga hacia abajo, con dos o tres vetas */
const rayoTex = () => (_rayo ??= lienzo(128, 256, (g) => { const im = g.createImageData(128, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) { const u = x / 127, v = y / 255, lado = Math.sin(Math.PI * u) ** 1.6, veta = 0.72 + 0.28 * Math.sin(u * 19 + 1.3) * Math.sin(u * 7.1), largo = Math.sin(Math.PI * Math.min(1, v * 1.15)) ** 0.8;
    const a = lado * veta * largo, i = (y * 128 + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(255 * a); }
  g.putImageData(im, 0, 0); }));

/** mancha pintada a ras de cubierta (oscurece: hollín, humedad, sombra de contacto) */
const mancha = (C: THREE.Object3D, x: number, z: number, rx: number, rz: number, k: number, color = "#24120a", ry = 0, y = 0.007) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * rx, 2 * rz), new THREE.MeshBasicMaterial({ color, alphaMap: blob(), transparent: true, opacity: k, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, fog: true }));
  m.rotation.set(-Math.PI / 2, 0, ry); m.position.set(x, y, z); m.renderOrder = 1; m.userData.sinTinta = true; C.add(m); return m; };

/** enjaretado (escotilla de rejilla) pintado: marco de madera con canto claro y rejilla de huecos oscuros; a ras de la tablazón */
const enjaretado = (w = 1.3, d = 1.05) => {
  const t = lienzo(512, 416, (g) => { const W = 512, H = 416, b = 44;
    g.fillStyle = "#9a5f30"; g.fillRect(0, 0, W, H); g.fillStyle = "#b97a42"; g.fillRect(6, 6, W - 12, H - 12);
    g.fillStyle = "rgba(255,236,205,0.35)"; g.fillRect(6, 6, W - 12, 7); g.fillStyle = "#3b1f10"; g.fillRect(b - 6, b - 6, W - 2 * b + 12, H - 2 * b + 12);
    g.fillStyle = "#c98a4c"; g.fillRect(b, b, W - 2 * b, H - 2 * b);
    const nx = 9, ny = 7, cw = (W - 2 * b) / nx, ch = (H - 2 * b) / ny;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = b + i * cw, y = b + j * ch; g.fillStyle = "#2a150b"; g.fillRect(x + cw * 0.2, y + ch * 0.2, cw * 0.6, ch * 0.6);
      g.fillStyle = "rgba(255,232,196,0.4)"; g.fillRect(x + cw * 0.2, y + ch * 0.8, cw * 0.6, 3); }
    g.strokeStyle = "#2e180c"; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6);
    for (const [x, y] of [[20, 20], [W - 20, 20], [20, H - 20], [W - 20, H - 20]]) { g.fillStyle = "#3a2416"; g.beginPath(); g.arc(x, y, 6, 0, 6.3); g.fill(); } });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; m.userData.sinTinta = true; return m; };

/** red de pesca con corchos: malla de rombos con transparencia (plano doblado que cae por un borde) */
const red = (w: number, cae: number, encima: number) => {
  const t = lienzo(512, 512, (g) => { g.clearRect(0, 0, 512, 512); g.strokeStyle = "#5c4a36"; g.lineWidth = 5; const n = 12, p = 512 / n;
    for (let i = -n; i <= 2 * n; i++) { g.beginPath(); g.moveTo(i * p, 0); g.lineTo(i * p + 512, 512); g.stroke(); g.beginPath(); g.moveTo(i * p, 0); g.lineTo(i * p - 512, 512); g.stroke(); }
    g.strokeStyle = "#8a6a44"; g.lineWidth = 12; g.strokeRect(6, 6, 500, 500); });
  const geo = new THREE.PlaneGeometry(w, cae + encima, 14, 10), P = geo.attributes.position;
  // v de 0 (borde que cuelga) a 1: el tramo `encima` va tumbado sobre el techo y el resto cae con pliegues
  for (let i = 0; i < P.count; i++) { const u = P.getX(i) / w + 0.5, s = P.getY(i) + (cae + encima) / 2, ond = 0.035 * Math.sin(u * 17) + 0.02 * Math.sin(u * 41 + 1);
    if (s > cae) P.setXYZ(i, P.getX(i), 0.02 + 0.5 * Math.abs(ond), -(s - cae)); else P.setXYZ(i, P.getX(i), -(cae - s), 0.03 + ond * (1 + (cae - s) * 1.5)); }
  geo.computeVertexNormals();
  const g = new THREE.Group(), m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.9 })); m.castShadow = true; g.add(m);
  const mc = new THREE.MeshStandardMaterial({ color: "#d9843a", roughness: 0.7 });
  for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mc); c.scale.set(1, 0.7, 1); c.position.set(-w / 2 + (i + 0.5) * (w / 5), -cae + 0.03, 0.07 + 0.02 * Math.sin(i * 2.3)); c.castShadow = true; g.add(c); }
  return g; };

export class DetalleCubierta {
  rayos: { m: THREE.Mesh; base: THREE.Vector3; largo: number; ancho: number; fase: number }[] = []; motas: Emisor; chispas: Emisor; private g = new THREE.Group();
  constructor(private barco: Barco, root: THREE.Object3D) {
    const C = barco.cubierta, o = barco.o, gros = 0.12, borda = o.borda, zB = (x: number, lado: number) => lado * (barco.mediaManga(x) - gros);
    const xS = (s: number) => -o.eslora / 2 + s * o.eslora, Cd = new Cuerdas(), mHi = metalPintado("#4a4e56");
    const hierros: THREE.Mesh[] = [];
    // ---- cañones: braguero (cabo gordo de la cureña a dos cáncamos de la amurada), hollín en la tablazón y sombra de contacto ----
    for (const c of o.canones ?? []) { const x = xS(c.s), zc = c.lado * (barco.mediaManga(x) - gros - 0.55), zb = zB(x, c.lado) - c.lado * 0.02;
      for (const sx of [-1, 1]) { Cd.linea([new THREE.Vector3(x + sx * 0.27, 0.3, zc - c.lado * 0.3), new THREE.Vector3(x + sx * 0.45, 0.16, zc - c.lado * 0.05), new THREE.Vector3(x + sx * 0.66, 0.2, (zc + zb) / 2 + c.lado * 0.12), new THREE.Vector3(x + sx * 0.74, 0.36, zb)], 0.017, 7);
        const an = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 14), mHi); an.position.set(x + sx * 0.74, 0.36, zb); an.rotation.y = Math.PI / 2; hierros.push(an); }
      mancha(C, x, zc - c.lado * 0.05, 0.75, 0.62, 0.42); mancha(C, x, zc - c.lado * 0.75, 0.5, 0.4, 0.3, "#15100c"); }
    // ---- adujas colgadas de cabillas en la amurada (detrás de las cajas y del balde, a estribor; y a proa de los barriles, a babor) ----
    const colgada = (x: number, lado: number, sem: number) => { const z = zB(x, lado) - lado * 0.035, y0 = borda - 0.16;
      const cab = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.2, 8), mHi); cab.position.set(x, y0 + 0.04, z + lado * 0.0); hierros.push(cab);
      for (let k = 0; k < 4; k++) { const pts: THREE.Vector3[] = [], rx = 0.085 + 0.025 * hs(sem, k), ry = 0.2 + 0.05 * hs(sem, k + 5), dx = (hs(sem, k + 9) - 0.5) * 0.05;
        for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2 + Math.PI / 2; pts.push(new THREE.Vector3(x + dx + Math.cos(a) * rx, y0 - ry + Math.sin(a) * ry, z - lado * (0.012 + 0.012 * k))); }
        Cd.linea(pts, 0.011, 6); } };
    colgada(-0.75, 1, 1); colgada(0.35, 1, 2); colgada(2.2, 1, 3); colgada(5.6, -1, 4); colgada(5.9, 1, 5); colgada(-5.2, -1, 6);
    // una aduja más en el suelo junto a la cocina y un cabo que cruza hasta el pie del palo (como RC [0])
    Cd.aduja([xS(0.25) + 1.35, 0, -0.75], 0.3, 5, 0.017); Cd.linea([new THREE.Vector3(xS(0.25) + 1.6, 0.02, -0.6), new THREE.Vector3(xS(0.45) - 0.6, 0.02, -0.42), new THREE.Vector3(xS(0.45) - 0.12, 0.25, -0.1), new THREE.Vector3(xS(0.45) - 0.13, 1.2, -0.02)], 0.014, 6);
    const cuerdas = Cd.malla(matCuerda("#c9a46a")); C.add(cuerdas);
    hierros.forEach((h) => { h.castShadow = true; C.add(h); });
    // ---- enjaretado pintado a ras, a proa del palo ----
    { const e = enjaretado(); e.position.set(xS(0.45) + 1.25, 0.005, 0.15); C.add(e); }
    // ---- red con corchos en el techo de la cocina, asomando por el alero de estribor (no cuelga: por ahí pasa el cocinero) ----
    if (o.cocina) { const r = red(1.5, 0.14, 1.0); r.position.set(xS(o.cocina.s) - 0.1, 2.03, 1.27); C.add(r); }
    // ---- mazo de escoba y lampazo apoyados en la esquina de la cocina (a proa, babor) ----
    if (o.cocina) { const mP = maderaPintada({ base: "#b98850", metros: 1, ancho: 0.3, largo: 0, clavos: false, veta: 0.4 }), x = xS(o.cocina.s) + 1.02, z = -0.95;
      const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.5, 8), mP); palo.position.set(x + 0.1, 0.74, z); palo.rotation.z = 0.14; palo.castShadow = true; C.add(palo);
      const tr = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshStandardMaterial({ color: "#d8cdb4", roughness: 0.95 })); tr.scale.set(1.3, 0.5, 1); tr.position.set(x + 0.2, 0.06, z); tr.castShadow = true; C.add(tr); }
    // ---- sombras de contacto y humedad bajo el atrezo fijo (barriles, cajas, balde, balas, adujas, pie del palo, cocina) ----
    for (const [x, z, rx, rz, k] of [[3.9, -0.45, 0.42, 0.42, 0.55], [4.15, -1.35, 0.42, 0.42, 0.55], [4.95, -0.15, 0.42, 0.42, 0.55], [-0.3, 1.45, 0.75, 0.6, 0.5], [2.55, 1.55, 0.3, 0.3, 0.5], [-1.45, -1.55, 0.3, 0.3, 0.45], [1.55, -1.65, 0.3, 0.3, 0.45],
      [2.85, 0.8, 0.5, 0.5, 0.18], [4.4, 1.52, 0.55, 0.5, 0.5], [-1.0, 1.68, 0.5, 0.4, 0.5], [3.68, 1.68, 0.5, 0.4, 0.5], [0.6, -1.64, 0.5, 0.4, 0.5], [2.42, -1.62, 0.3, 0.3, 0.5], [5.0, 0.95, 0.42, 0.42, 0.18], [-2.2, 1.0, 0.45, 0.45, 0.18], [xS(0.45), 0, 0.5, 0.5, 0.5], [xS(0.07) + 0.2, 0, 0.5, 0.6, 0.45]] as number[][]) mancha(C, x, z, rx, rz, k);
    if (o.cocina) { const x = xS(o.cocina.s); for (const dz of [-1.2, 1.2]) mancha(C, x, dz, 1.3, 0.35, 0.5); for (const dx of [-1.0, 1.0]) mancha(C, x + dx, 0, 0.35, 1.3, 0.5); }
    mancha(C, 2.75, 1.35, 0.6, 0.45, 0.16, "#3a2a1c"); mancha(C, -4.2, -1.3, 0.8, 0.5, 0.12, "#3a2a1c");   // agua derramada junto al balde y a popa
    // sombra de contacto a lo largo de las dos amuradas (franja oscura al pie)
    for (const lado of [1, -1]) for (let x = -6.6; x <= 6.4; x += 1.3) mancha(C, x, zB(x, lado) - lado * 0.05, 0.95, 0.3, 0.38);
    // ---- rayos de sol entre la jarcia (aditivos, sin tono): nacen arriba y cruzan la cubierta en la dirección del sol ----
    root.add(this.g);
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: rayoTex(), color: "#ffc27a", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, opacity: 0 }));
      m.renderOrder = 5; m.frustumCulled = false; m.userData.sinTinta = true; this.g.add(m);
      this.rayos.push({ m, base: new THREE.Vector3(-4.5 + i * 2.4 + hs(i, 1), 0.4, (hs(i, 2) - 0.5) * 2.6), largo: 9 + 4 * hs(i, 3), ancho: 0.7 + 1.1 * hs(i, 4), fase: hs(i, 5) * 6.28 }); }
    // ---- motas doradas flotando en la luz (día) y chispas de la chimenea (noche) ----
    this.motas = new Emisor(root, "nieve", { max: 90, def: { color: "#fff0c8", color2: "#ffd89a", tam: [0.012, 0.03], alfa: 0.7, brillo: 1.5, duro: 0.25 } });
    this.chispas = new Emisor(barco.g, "chispas", { max: 90, def: { color: "#ffd27a", color2: "#ff7a2a", tam: [0.03, 0.012], vida: [0.9, 1.8], vel: [0.7, 1.5], abre: 0.35, brillo: 2.2, grav: 0.5, freno: 0.4, estela: 0, turb: 0.6 } });
    if (o.cocina) this.chispas.chorro(-10, 1200, [xS(o.cocina.s) + 0.45, o.puntal + 3.0, 0.5], { ritmo: 16, dir: [-0.35, 1, 0.1], seed: 77 });
  }
  /** F fotograma; sol = dirección hacia el sol (mundo); kN 0-1 noche */
  pon(F: number, cam: THREE.PerspectiveCamera, altoPx: number, o: { sol: THREE.Vector3; solCol: THREE.Color; kN: number }) {
    const t = F / 30, dia = 1 - o.kN, M = this.barco.cubierta.matrixWorld, bajo = 1 - THREE.MathUtils.smoothstep(o.sol.y, 0.3, 0.6);
    // rayos: eje = dirección del sol; el plano gira sobre su eje para dar la cara a la cámara
    const eje = o.sol.clone().normalize(), ex = new THREE.Vector3(), ez = new THREE.Vector3(), mm = new THREE.Matrix4();
    for (const r of this.rayos) { const pie = r.base.clone().applyMatrix4(M), c = pie.clone().addScaledVector(eje, r.largo * 0.5);
      ex.crossVectors(eje, cam.position.clone().sub(c)).normalize(); ez.crossVectors(ex, eje).normalize();
      mm.makeBasis(ex.clone().multiplyScalar(r.ancho), eje.clone().multiplyScalar(r.largo), ez); mm.setPosition(c); r.m.matrixAutoUpdate = false; r.m.matrix.copy(mm); r.m.matrixWorldNeedsUpdate = true;
      const mat = r.m.material as THREE.MeshBasicMaterial; mat.color.copy(o.solCol); mat.opacity = 0.34 * dia * bajo * (0.7 + 0.3 * Math.sin(t * 0.6 + r.fase)); r.m.visible = mat.opacity > 0.01; }
    // motas: caja alrededor del centro de la cubierta, deriva lenta hacia popa y arriba
    const c = new THREE.Vector3(0.5, 1.5, 0).applyMatrix4(M);
    this.motas.caidaEnvuelta([c.x, c.y, c.z], [11, 3.2, 5], -0.05, dia * 0.9, [-0.25, 0.02, 0.08]); this.motas.update(t, cam, altoPx);
    this.chispas.points.visible = o.kN > 0.3; this.chispas.update(t, cam, altoPx);
  }
}
