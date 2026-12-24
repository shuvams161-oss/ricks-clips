// «Piratas» — PIEZAS DE LOS SITIOS de la segunda mitad (DECORADOS_FICHA §4-§6; PUESTA §2 golpes 12-20), en metros:
//   llama(alto)                      llama pintada (núcleo + manto + halo, sin tono): l.tiembla(t, k)
//   velaCandil()                     vela de cera en su platillo (golpe 15: «a 0,4 m del ojo»); .llama
//   balsaHoguera()                   balsa de troncos con hoguera, chispas y humo (golpe 15: «a 300 m»); .pon(t, cam, altoPx)
//   lineaDiscontinua(a, b)           línea de visión de tiza dibujada en el mundo; .dibujar(k 0-1)
//   arrecife({ semilla })            rocas negras del arrecife + cápsulas de espuma (.espuma en local) (golpe 17)
//   buquePartido()                   el navío partido en dos sobre el arrecife (golpe 18): mitades recortadas y escoradas, cuadernas,
//                                    astillas, tapa oscura de la bodega, velas rotas, barriles; .pon(t, cam, altoPx) (recorte y ron que mana)
//   cieloNoche()                     estrellas tenues + luna con halo; .pon(cam, dirLuna, k)
// Todo es función pura del fotograma (llamas y chispas desde t).
import * as THREE from "three";
import { Emisor } from "../../kit/particulas";
import { maderaPintada, piedraPintada, lisoPintado } from "../../kit/madera_pintada";
import { Cuerdas, matCuerda } from "../../kit/cuerda";
import { texHalo } from "./luces";
import { bloque } from "./rocas";
import { construirBarco, NAVIO, barril, type Barco } from "./barco";

const hs = (i: number, s: number) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const msh = (g: THREE.BufferGeometry, m: THREE.Material, sombra = true) => { const me = new THREE.Mesh(g, m); me.castShadow = sombra; me.receiveShadow = true; return me; };
const halo = (color: string, esc: number) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHalo(), color, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, transparent: true }));
  s.scale.setScalar(esc); s.renderOrder = 6; return s; };

// ---------------- llama ----------------
export type Llama = THREE.Group & { tiembla: (t: number, k?: number) => void };
const gota = (h: number, r: number) => new THREE.LatheGeometry([[0, 0], [r * 0.7, h * 0.08], [r, h * 0.25], [r * 0.8, h * 0.5], [r * 0.4, h * 0.78], [0, h]].map(([x, y]) => new THREE.Vector2(x, y)), 14);
export const llama = (alto: number, o: { halo?: number; semilla?: number } = {}): Llama => {
  const g = new THREE.Group() as Llama, s = o.semilla ?? 1;
  const mM = new THREE.MeshBasicMaterial({ color: "#ff8a2a", toneMapped: false, transparent: true, opacity: 0.9, fog: false, depthWrite: false });
  const mN = new THREE.MeshBasicMaterial({ color: "#fff1b0", toneMapped: false, fog: false });
  const manto = new THREE.Mesh(gota(alto, alto * 0.3), mM), nucleo = new THREE.Mesh(gota(alto * 0.55, alto * 0.15), mN); nucleo.position.y = alto * 0.02; nucleo.renderOrder = 7; manto.renderOrder = 6;
  const h = halo("#ffa64a", alto * (o.halo ?? 9)); h.position.y = alto * 0.4; g.add(manto, nucleo, h);
  g.tiembla = (t, k = 1) => { const f = 1 + 0.14 * Math.sin(t * 13 + s) * Math.sin(t * 7.1 + 2 * s) + 0.06 * Math.sin(t * 23 + 3 * s), w = 1 / Math.sqrt(f);
    g.visible = k > 0.01; manto.scale.set(w * k, f * k, w * k); nucleo.scale.set(w * k, f * k, w * k); manto.rotation.z = 0.09 * Math.sin(t * 5.3 + s); nucleo.rotation.z = manto.rotation.z * 0.6;
    (h.material as THREE.SpriteMaterial).opacity = 0.75 * k * (0.85 + 0.15 * f); };
  g.tiembla(0); return g;
};

// ---------------- vela de cera ----------------
export const velaCandil = () => {
  const g = new THREE.Group(), cera = lisoPintado("#f1e6cc", 0.6), lat = new THREE.MeshStandardMaterial({ color: "#c9a04a", roughness: 0.35, metalness: 0.7 });
  g.add(msh(new THREE.CylinderGeometry(0.05, 0.055, 0.012, 24), lat).translateY(0.006)); g.add(msh(new THREE.CylinderGeometry(0.06, 0.05, 0.008, 24), lat).translateY(0.016));
  g.add(msh(new THREE.CylinderGeometry(0.016, 0.017, 0.1, 18), cera).translateY(0.07));
  for (let i = 0; i < 4; i++) { const a = i * 1.7, d = msh(new THREE.CapsuleGeometry(0.004, 0.02 + 0.02 * hs(i, 2), 3, 6), cera); d.position.set(Math.cos(a) * 0.016, 0.1 - 0.015 - 0.01 * hs(i, 3), Math.sin(a) * 0.016); g.add(d); }
  g.add(msh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.012, 5), new THREE.MeshBasicMaterial({ color: "#2a1a10" })).translateY(0.126));
  const l = llama(0.032, { halo: 7, semilla: 2 }); l.position.y = 0.128; g.add(l);
  return Object.assign(g, { llama: l });
};

// ---------------- balsa con hoguera ----------------
export const balsaHoguera = () => {
  const g = new THREE.Group(), mT = maderaPintada({ base: "#8a5a32", metros: 1.2, ancho: 0.3, largo: 0, vertical: true, clavos: false, veta: 0.8 }), mQ = lisoPintado("#2a1a14", 0.9);
  for (let i = 0; i < 7; i++) { const t = msh(new THREE.CylinderGeometry(0.16, 0.17, 3.2, 12), mT); t.rotation.z = Math.PI / 2; t.position.set(0, 0.05, (i - 3) * 0.34); g.add(t); }
  const C = new Cuerdas(); for (const x of [-1.2, 1.2]) { const pts: THREE.Vector3[] = []; for (let i = 0; i <= 14; i++) { const z = -1.2 + (i / 14) * 2.4; pts.push(new THREE.Vector3(x, 0.22 + 0.03 * Math.abs(Math.sin(i * 1.6)), z)); } C.linea(pts, 0.025); }
  g.add(C.malla(matCuerda("#b08a55", { paso: 0.04 })));
  // anillo de piedras y pira de leña cruzada
  const pied = piedraPintada({ base: "#6d6660", metros: 2 });
  for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2, p = msh(new THREE.IcosahedronGeometry(0.16, 0), pied); p.scale.set(1.2, 0.7, 1); p.position.set(Math.cos(a) * 0.62, 0.3, Math.sin(a) * 0.62); g.add(p); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI, l = msh(new THREE.CylinderGeometry(0.06, 0.07, 1.1, 8), i % 2 ? mT : mQ); l.rotation.set(0.5, a, Math.PI / 2 - 0.35); l.position.set(0, 0.5, 0); g.add(l); }
  const brasas = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 8), new THREE.MeshBasicMaterial({ color: "#ff6a1a", toneMapped: false, fog: false })); brasas.scale.y = 0.35; brasas.position.y = 0.32; g.add(brasas);
  const llamas = [[0, 0, 1.6], [0.25, 0.1, 1.1], [-0.22, -0.12, 1.2], [0.05, 0.28, 0.9], [-0.1, -0.3, 0.85]].map(([x, z, h], i) => { const l = llama(h, { halo: i ? 3 : 6, semilla: i * 3 + 1 }); l.position.set(x, 0.35, z); g.add(l); return l; });
  const luz = new THREE.PointLight("#ff9a40", 30, 14, 2); luz.position.set(0, 1.4, 0); g.add(luz);
  const chispas = new Emisor(g, "chispas", { max: 90 }), humo = new Emisor(g, "humo", { max: 60, def: { tam: [0.4, 2.6], alfa: 0.4, vida: [2.4, 3.6], color: "#4a4440", color2: "#25252c", vel: [0.8, 1.2] } });
  chispas.chorro(-5, 600, [0, 1.0, 0], { ritmo: 14, dir: [0.1, 1, 0], color: "#ffb040", seed: 7 }); humo.chorro(-5, 600, [0, 2.0, 0], { ritmo: 5, dir: [0.25, 1, 0.05], seed: 9 });
  return Object.assign(g, { llamas, luz, pon: (t: number, cam: THREE.PerspectiveCamera, altoPx: number) => {
    llamas.forEach((l) => l.tiembla(t)); luz.intensity = 30 * (0.85 + 0.15 * Math.sin(t * 11) * Math.sin(t * 6.3)); chispas.update(t, cam, altoPx); humo.update(t, cam, altoPx); } });
};

// ---------------- línea de visión discontinua ----------------
/** trazos de tiza de a a b (mundo); el grosor crece con la distancia a `a` (r0 cerca, r1 lejos) para que se lea en todo el recorrido */
export const lineaDiscontinua = (a: THREE.Vector3, b: THREE.Vector3, o: { trazo?: number; hueco?: number; r0?: number; r1?: number; color?: string; n?: number } = {}) => {
  const L = a.distanceTo(b), n = o.n ?? 60, geo = new THREE.CylinderGeometry(1, 1, 1, 6), mat = new THREE.MeshBasicMaterial({ color: o.color ?? "#fff8e6", toneMapped: false, fog: false });
  const im = new THREE.InstancedMesh(geo, mat, n), dir = b.clone().sub(a).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir), M = new THREE.Matrix4();
  // trazos con paso que crece en progresión geométrica (cerca, cortos; lejos, largos): se ven iguales en pantalla desde a
  const k = Math.pow(L / 0.05, 1 / n), fr = (o.trazo ?? 0.6);
  for (let i = 0; i < n; i++) { const d0 = 0.05 * Math.pow(k, i), d1 = 0.05 * Math.pow(k, i + 1), l = (d1 - d0) * fr, c = d0 + l / 2, r = (o.r0 ?? 0.002) + ((o.r1 ?? 0.5) - (o.r0 ?? 0.002)) * (c / L);
    M.compose(a.clone().addScaledVector(dir, c), q, new THREE.Vector3(r, l, r)); im.setMatrixAt(i, M); }
  im.frustumCulled = false; im.count = n;
  return Object.assign(im, { dibujar: (kk: number) => { im.count = Math.round(n * Math.min(1, Math.max(0, kk))); im.visible = im.count > 0; } });
};

// ---------------- arrecife ----------------
export const arrecife = (o: { semilla?: number; n?: number } = {}) => {
  const g = new THREE.Group(), s = o.semilla ?? 1, n = o.n ?? 9, espuma: { a: [number, number]; b: [number, number]; r: number }[] = [];
  for (let i = 0; i < n; i++) { const a = -0.9 + (i / (n - 1)) * 1.8 + (hs(i, s) - 0.5) * 0.2, R = 26 + 6 * hs(i, s + 1), x = Math.cos(a) * R, z = Math.sin(a) * R;
    const H = (1.0 + 3.0 * hs(i, s + 2)) * (i % 3 === 0 ? 1.5 : 1), rad = 2.5 + 3.5 * hs(i, s + 3), b = bloque({ alto: H, radio: rad, semilla: s * 10 + i, tinte: "#4b4a50" });
    b.position.set(x, -0.6, z); b.rotation.y = hs(i, s + 4) * 6.28; g.add(b);
    if (espuma.length < 6 && i % 2 === 0) espuma.push({ a: [x - rad * 0.6, z], b: [x + rad * 0.6, z], r: rad * 1.05 }); }
  return Object.assign(g, { espuma });
};

// ---------------- buque partido ----------------
export type Partido = THREE.Group & { proa: Barco; popa: Barco; pon: (t: number, cam: THREE.PerspectiveCamera, altoPx: number, ron?: number) => void; espuma: { a: [number, number]; b: [number, number]; r: number }[] };
export const buquePartido = (o: { corte?: number } = {}): Partido => {
  const g = new THREE.Group() as Partido, xc = o.corte ?? 2, opc = { ...NAVIO, velasRotas: 3, faroles: NAVIO.faroles };
  const proa = construirBarco(opc), popa = construirBarco(opc);
  const planos = [new THREE.Plane(), new THREE.Plane()], loc = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -xc - 0.2), new THREE.Plane(new THREE.Vector3(-1, 0, 0), xc - 0.2)];
  [proa, popa].forEach((b, i) => { b.portas(() => 0.6 + 0.4 * hs(i, 5)); b.g.traverse((m) => { const mm = (m as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; if (!mm) return;
    for (const x of Array.isArray(mm) ? mm : [mm]) { if ((x as THREE.ShaderMaterial).isShaderMaterial) continue; x.clippingPlanes = [planos[i]]; x.clipShadows = true; x.side = THREE.DoubleSide; } }); });
  // proa encabritada y escorada; popa hundida de culo (como un huevo partido)
  proa.g.position.set(5, -1.6, 0); proa.g.rotation.set(0.16, 0, 0.2, "XYZ"); popa.g.position.set(-5, -2.2, 0.6); popa.g.rotation.set(-0.2, 0.08, -0.16, "XYZ"); g.add(proa.g, popa.g);
  // en cada mitad: tapa oscura de la bodega, cuadernas al aire y astillas en el borde del corte
  const mBod = lisoPintado("#26170f", 0.95), mCua = maderaPintada({ base: "#a8743e", metros: 1, ancho: 0.3, largo: 0, clavos: false, veta: 0.6 }), mAst = maderaPintada({ base: "#c79a5c", metros: 1, ancho: 0.25, largo: 0, clavos: false });
  [proa, popa].forEach((b, i) => { const sg = i ? -1 : 1, sec = b.seccion(xc, 12);
    const sh = new THREE.Shape(sec.map((p) => new THREE.Vector2(p.z, p.y))); const tapa = msh(new THREE.ShapeGeometry(sh), mBod); tapa.rotation.y = Math.PI / 2 * sg; tapa.position.x = xc + sg * 1.4; b.g.add(tapa);
    for (const dx of [0.3, 1.0]) { const s2 = b.seccion(xc + sg * dx, 12).map((p) => p.multiplyScalar(0.96).setX(xc + sg * dx)); b.g.add(msh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(s2), 60, 0.16, 6, false), mCua)); }
    sec.forEach((p, k) => { if (k % 2) return; const n = 2 + Math.floor(hs(k, i + 3) * 3); for (let j = 0; j < n; j++) { const l = 1.2 + 2.6 * hs(k * 7 + j, i + 8), a = msh(new THREE.BoxGeometry(l, 0.14 + 0.16 * hs(j, k), 0.32), j % 2 ? mAst : mCua);
      a.position.set(xc - sg * 0.1 + sg * l * 0.4, p.y + (hs(j, k + 2) - 0.5) * 0.5, p.z * 0.97); a.rotation.set((hs(j, k) - 0.5) * 0.6, (hs(j, k + 1) - 0.5) * 0.8, (hs(k, j) - 0.5) * 0.7); b.g.add(a); } }); });
  // rocas del arrecife bajo el casco y entre las dos mitades (el buque está ENCIMA, no flotando)
  for (const [x, z, H, R, sm] of [[0, 0, 7.5, 6.5, 1], [1.5, -5.5, 4.5, 4, 2], [-2, 6, 5, 4.5, 3], [18, 8.5, 3, 4, 4], [-20, -8, 3.4, 4.5, 5], [24, -7, 2.2, 3, 6], [-26, 7, 2.6, 3.5, 7], [9, 10, 1.8, 2.5, 8], [-10, -10.5, 2, 3, 9]] as [number, number, number, number, number][]) {
    const b = bloque({ alto: H, radio: R, semilla: 40 + sm, tinte: "#4b4a50" }); b.position.set(x, -1.2, z); b.rotation.y = sm; g.add(b); }
  // barriles: unos en la grieta, otros flotando alrededor
  const barriles: THREE.Object3D[] = [];
  for (let i = 0; i < 9; i++) { const br = barril({ rotulo: i % 3 ? "RUM" : "POWDER", alto: 1.1, color: i % 2 ? "#a06a3a" : "#8a5a32" }); br.scale.setScalar(1.3);
    if (i < 3) br.position.set((hs(i, 2) - 0.5) * 4, 4 + 2 * hs(i, 3), (hs(i, 4) - 0.5) * 6); else br.position.set((hs(i, 2) - 0.5) * 50, -0.5, 10 + 14 * hs(i, 3) * (i % 2 ? 1 : -1.5));
    br.rotation.set(hs(i, 5) * 3, hs(i, 6) * 3, hs(i, 7) * 1.4); g.add(br); barriles.push(br); }
  // ron que mana de la grieta al mar (golpe 19)
  const ron = new Emisor(g, "salpicadura", { max: 220, def: { color: "#d98a2a", color2: "#a8541a" } as never });
  for (const [z, y] of [[-4, 3], [2, 2], [5, 4.5]]) ron.chorro(-2, 600, [0, y, z], { ritmo: 26, dir: [0.15, -0.2, z > 0 ? 1 : -1], seed: 13 + z });
  Object.assign(g, { proa, popa, espuma: [{ a: [-30, 0], b: [32, 0], r: 10 }, { a: [-4, -6], b: [4, 6], r: 8 }] });
  g.pon = (t, cam, altoPx, ron_ = 1) => { g.updateMatrixWorld(true);
    [proa, popa].forEach((b, i) => { planos[i].copy(loc[i]).applyMatrix4(b.g.matrixWorld); b.tic(t, new THREE.Vector3(0, 1, 0), new THREE.Color(1, 1, 1), cam); });
    ron.points.visible = ron_ > 0.01; ron.update(t, cam, altoPx); };
  return g;
};

// ---------------- cielo de noche ----------------
export const cieloNoche = () => {
  const g = new THREE.Group(), n = 420, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = hs(i, 1) * Math.PI * 2, e = Math.asin(0.08 + 0.92 * Math.pow(hs(i, 2), 0.8)), r = 820; pos.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3);
    const b = 0.35 + 0.65 * Math.pow(hs(i, 3), 3); col.set([b * 0.9, b * 0.95, b], i * 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const est = new THREE.Points(geo, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, fog: false, depthWrite: false, toneMapped: false }));
  est.renderOrder = -8; est.frustumCulled = false; g.add(est);
  const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!; x.fillStyle = "#f4f1e4"; x.beginPath(); x.arc(64, 64, 60, 0, 6.29); x.fill();
  x.fillStyle = "rgba(170,175,190,0.45)"; for (const [cx, cy, r] of [[44, 50, 14], [80, 70, 10], [60, 88, 8], [86, 40, 7]]) { x.beginPath(); x.arc(cx, cy, r, 0, 6.29); x.fill(); }
  const tl = new THREE.CanvasTexture(c); tl.colorSpace = THREE.SRGBColorSpace;
  const luna = new THREE.Sprite(new THREE.SpriteMaterial({ map: tl, fog: false, toneMapped: false, depthWrite: false, transparent: true })), hl = halo("#a9c4ff", 1);
  luna.renderOrder = -7; hl.renderOrder = -7; g.add(luna, hl);
  return Object.assign(g, { pon: (cam: THREE.Camera, dir: THREE.Vector3, k: number) => { g.visible = k > 0.02; g.position.copy(cam.position);
    (est.material as THREE.PointsMaterial).opacity = k * 0.9; const d = dir.clone().normalize().multiplyScalar(780); luna.position.copy(d); hl.position.copy(d);
    luna.scale.setScalar(26); hl.scale.setScalar(190); (luna.material as THREE.SpriteMaterial).opacity = k; (hl.material as THREE.SpriteMaterial).opacity = 0.45 * k; } });
};

// ---------------- barril con el farol dentro (golpes 9-17) ----------------
/** el barril RUM con el farol encendido dentro: luz ámbar por las rendijas entre duelas y por la tapa, halo y luz puntual; .brillo(t, k) */
export const barrilFarol = (o: { alto?: number; rotulo?: string } = {}) => {
  const H = o.alto ?? 0.75, R = H * 0.34, g = barril({ rotulo: o.rotulo ?? "RUM", alto: H }), mR = new THREE.MeshBasicMaterial({ color: "#ffb24a", toneMapped: false, fog: false, transparent: true });
  const n = 12, rend = new THREE.Group(); rend.position.y = H / 2; g.add(rend);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.17, h = H * (0.22 + 0.25 * hs(i, 4)), b = new THREE.Mesh(new THREE.BoxGeometry(0.018, h, 0.018), mR); b.rotation.y = -a;
    b.position.set(Math.cos(a) * R * 1.005, (hs(i, 5) - 0.5) * H * 0.25, Math.sin(a) * R * 1.0); rend.add(b); }
  const tapa = new THREE.Mesh(new THREE.RingGeometry(R * 0.78, R * 0.85, 28), mR); tapa.rotation.x = -Math.PI / 2; tapa.position.y = H + 0.004; g.add(tapa);
  const hl = halo("#ffa040", H * 8); hl.position.y = H + 0.08; g.add(hl);   // encima de la tapa: dentro del barril lo tapaban las duelas
  // reflejo en el agua: estela ámbar alargada hacia la cámara que tiembla (se orienta en brillo(t, k, cam); va en el mundo, no en el barril que cabecea)
  const refl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texHalo(), color: "#ff9a38", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  refl.renderOrder = 7; (refl.material as THREE.MeshBasicMaterial).depthTest = false;
  const luz = new THREE.PointLight("#ffa040", 1.5, 4, 2); luz.position.y = H * 0.6; g.add(luz);
  return Object.assign(g, { reflejo: refl, brillo: (t: number, k = 1, cam?: THREE.Camera) => { const f = 0.85 + 0.15 * Math.sin(t * 11.3) * Math.sin(t * 5.7 + 1);
    if (!refl.parent && g.parent) g.parent.add(refl);
    refl.visible = k > 0.01; if (cam && refl.visible) { const p = g.getWorldPosition(new THREE.Vector3()), d = cam.position.clone().sub(p).setY(0), dl = d.length() || 1; d.divideScalar(dl);
      // estela vertical en pantalla bajo el barril (con la cámara rasante un plano tumbado se ve de canto): plano de cara a la cámara, delante del barril, sin prueba de fondo
      const Lr = Math.min(1.6, 0.7 + dl * 0.1); refl.position.set(p.x + d.x * (R + 0.25), 0.05, p.z + d.z * (R + 0.25)); refl.rotation.set(0, Math.atan2(d.x, d.z), 0);
      refl.scale.set(H * (1.6 + 0.3 * Math.sin(t * 7.1)), Lr, 1); (refl.material as THREE.MeshBasicMaterial).opacity = 1.0 * k * f * (0.8 + 0.2 * Math.sin(t * 13.7)); }
    mR.opacity = k * f; rend.visible = tapa.visible = k > 0.01; (hl.material as THREE.SpriteMaterial).opacity = Math.min(1, 1.0 * k * f); luz.intensity = 1.5 * k * f; } });
};

// ---------------- columnas de agua de las balas (T4, frase 10) ----------------
/** cada `disparo(t0, x, z, alto)` levanta una columna de agua de 6-9 m: tronco blanco que sube y se desploma, corona de gotas con gravedad,
 *  bruma que queda flotando y un anillo de espuma que se abre en el agua. Función pura de t (se puede saltar a cualquier fotograma). */
export class ColumnasAgua {
  g = new THREE.Group(); gotas: Emisor; bruma: Emisor; tiros: { t0: number; x: number; z: number; alto: number; tronco: THREE.Mesh; anillo: THREE.Mesh }[] = [];
  private mT = new THREE.MeshStandardMaterial({ color: "#f6fcfe", emissive: "#a9d6ea", emissiveIntensity: 0.5, roughness: 0.6, transparent: true });   // (7-dic) agua blanca OPACA con forma (antes, traslúcida: de noche se leía como una losa fantasma)
  private mA = new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, depthWrite: false, side: THREE.DoubleSide });
  constructor(parent: THREE.Object3D) { parent.add(this.g);
    this.gotas = new Emisor(this.g, "salpicadura", { max: 900, def: { vida: [1.0, 1.7], tam: [0.16, 0.05], color: "#ffffff", color2: "#cfe9f0", alfa: 0.92, grav: -9.8, freno: 0.12, vel: [7.5, 12.5], abre: 0.2, estela: 3 } });
    this.bruma = new Emisor(this.g, "vaho", { max: 200, def: { vida: [1.8, 2.8], tam: [0.8, 3.6], color: "#f2f8fa", alfa: 0.42, grav: 0.04, freno: 1.2, vel: [0.6, 1.5], dir: [0, 1, 0], abre: 0.9 } }); }
  disparo(t0: number, x: number, z: number, alto = 7, nBruma = 28 /* (7-dic) de noche la bruma blanca sin luz deslumbra: pedir menos */) {
    const tronco = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [1.0, 0], [0.72, 0.06], [0.5, 0.2], [0.4, 0.45], [0.36, 0.66], [0.47, 0.8], [0.5, 0.88], [0.36, 0.96], [0.1, 1]].map(([r, y]) => new THREE.Vector2(r, y)), 28), this.mT.clone());
    const anillo = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.0, 40), this.mA.clone()); anillo.rotation.x = -Math.PI / 2;
    tronco.position.set(x, 0, z); anillo.position.set(x, 0.05, z); this.g.add(tronco, anillo);
    const e = alto / 7; this.gotas.rafaga(t0, Math.round(260 * e), [x, 0.3, z], { dir: [0, 1, 0], esc: e, seed: this.tiros.length * 31 + 5 });
    this.bruma.rafaga(t0 + 0.15, nBruma, [x, alto * 0.35, z], { esc: e, seed: this.tiros.length * 17 + 3 });
    this.tiros.push({ t0, x, z, alto, tronco, anillo }); return this;
  }
  update(t: number, cam: THREE.PerspectiveCamera, altoPx: number, nivelMar: (x: number, z: number) => number = () => 0) {
    for (const s of this.tiros) { const k = t - s.t0, sube = Math.min(1, Math.max(0, k / 0.35)), cae = Math.min(1, Math.max(0, (k - 0.5) / 0.9));
      const h = s.alto * (1 - Math.pow(1 - sube, 2)) * (1 - cae * cae), y0 = nivelMar(s.x, s.z), w = (0.7 + 0.5 * sube + 0.8 * cae) * s.alto / 7;
      s.tronco.visible = k > 0 && h > 0.05; s.tronco.scale.set(w, Math.max(0.01, h), w); s.tronco.position.y = y0 - 0.2; (s.tronco.material as THREE.Material).opacity = 0.95 * (1 - cae * cae);
      const ka = Math.min(1, Math.max(0, k / 3)); s.anillo.visible = k > 0 && ka < 1; s.anillo.scale.setScalar(1 + 6 * ka * s.alto / 7); s.anillo.position.y = y0 + 0.05; (s.anillo.material as THREE.Material).opacity = 0.85 * (1 - ka); }
    this.gotas.update(t, cam, altoPx); this.bruma.update(t, cam, altoPx);
  }
}
