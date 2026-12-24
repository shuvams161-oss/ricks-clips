// «Piratas» — KIT DEL CAÑONAZO (7-dic, orden del usuario: «el cañonazo más claro: la bola, el choque, todo»), como en RicksClips.
// Un disparo es una función pura del fotograma. Se registra UNA vez en `montar` y el armazón (o el tramo) llama a `pon` en cada fotograma.
//   const K = new Canonazos(E.root);                                              // una vez
//   const i = K.disparo(f0, origen, destino, { casco: "nav", rocioHacia: [x,y,z] }) // en montar; origen: punto de mundo (o función del fotograma) en la boca
//   K.pon(F, cam, altoPx, (x, z) => mar.altura(x, z, t))                        // cada fotograma
//   K.bala(F, i) → { pos, ve }   K.retroceso(F, i) → 0-1 (mueve el cañón hacia atrás)   sacudida(casco, F) (marcha.ts) → balance extra del casco
// Fases (f0 = fogonazo):
//   1. ANTICIPACIÓN: humo y chispas de la mecha desde f0 − mecha (5 f).
//   2. FOGONAZO: estrella amarilla y blanca de 4 f, halo y anillo de humo blanco que se expande alrededor de la boca, más una bocanada gruesa hacia delante.
//      El cañón retrocede y el casco da un bandazo (GOLPES de marcha.ts).
//   3. LA BALA: esfera oscura con estela de humo gris que vuela en arco de f0 a f0 + vuelo. Nunca mide menos de ~4 px a 1080, para que se lea contra el cielo.
//   4. IMPACTO en el agua: columna blanca opaca de bolas de agua (sube y cae), corona de gotas, bruma, rocío que va hacia `rocioHacia`
//      (p. ej. nuestra cubierta) y anillo de espuma que se abre en el mar. Con impacto «madera»: astillas y polvo (balas de T4).
import * as THREE from "three";
import { Emisor } from "../../kit/particulas";
import { GOLPES } from "./marcha";

type V3 = [number, number, number];
export type OpcCanonazo = {
  /** fotogramas de vuelo de la bala (por defecto, según la distancia: ~10 m/f, mínimo 8) */ vuelo?: number;
  /** flecha del arco (m); por defecto el 12 % de la distancia */ arco?: number;
  /** escala del impacto y de la bala (1 = columna de ~7 m) */ esc?: number;
  /** escala de lo de la boca (mecha, fogonazo, humo); por defecto esc. Lejos (100 m) conviene 3 para que el humo sea como el de RC (una bola del alto del casco) */ escBoca?: number;
  /** dirección de salida de la boca (mundo); por defecto hacia el destino */ salida?: V3;
  impacto?: "agua" | "madera" | "nada";
  /** casco que da el bandazo al disparar y cuánto (rad de balance) */ casco?: "nav" | "bal"; golpe?: number;
  /** hacia dónde sale el rocío del impacto (p. ej. nuestra cubierta) */ rocioHacia?: V3;
  /** fotogramas de mecha antes del fogonazo */ mecha?: number;
  seed?: number;
};
type Tiro = { f0: number; org: (F: number) => V3; dst: V3; vuelo: number; arco: number; esc: number; eb: number; sal: V3; o: OpcCanonazo; bala: THREE.Mesh; anillo: THREE.Mesh; estrella: THREE.Sprite; halo: THREE.Sprite };

const lienzo = (n: number, pinta: (g: CanvasRenderingContext2D, n: number) => void) => { const c = document.createElement("canvas"); c.width = c.height = n; pinta(c.getContext("2d")!, n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
let TEX: { estrella: THREE.Texture; halo: THREE.Texture; anillo: THREE.Texture } | null = null;
const texturas = () => TEX ??= {
  // estrella de 10 puntas desiguales: núcleo blanco, amarillo y borde naranja (como el fogonazo de RC)
  estrella: lienzo(256, (g, n) => { const c = n / 2; g.translate(c, c); g.beginPath();
    for (let j = 0; j <= 20; j++) { const a = (j / 20) * Math.PI * 2, r = j % 2 ? 0.22 : [0.98, 0.7, 0.88, 0.62, 0.94, 0.66, 0.9, 0.72, 0.96, 0.6][(j / 2) % 10] ; const x = Math.sin(a) * r * c, y = -Math.cos(a) * r * c; if (j) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath(); g.fillStyle = "#ff8a1e"; g.fill(); g.scale(0.72, 0.72); g.fillStyle = "#ffd23a"; g.fill(); g.scale(0.6, 0.6); g.fillStyle = "#fff8d8"; g.fill(); }),
  halo: lienzo(128, (g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); r.addColorStop(0, "rgba(255,240,190,1)"); r.addColorStop(0.3, "rgba(255,190,90,0.55)"); r.addColorStop(1, "rgba(255,150,60,0)"); g.fillStyle = r; g.fillRect(0, 0, n, n); }),
  // anillo de espuma roto (blanco con huecos)
  anillo: lienzo(256, (g, n) => { const c = n / 2, h = (i: number, k: number) => { const x = Math.sin(i * 91.7 + k * 47.3) * 43758.5453; return x - Math.floor(x); };   // determinista (cada pestaña del render pinta la misma)
    for (let i = 0; i < 220; i++) { const a = h(i, 1) * Math.PI * 2, r = c * (0.62 + 0.3 * h(i, 2)), s = 3 + 9 * h(i, 3);
      g.fillStyle = `rgba(255,255,255,${0.5 + 0.5 * h(i, 4)})`; g.beginPath(); g.ellipse(c + Math.cos(a) * r, c + Math.sin(a) * r, s * 1.8, s, a + Math.PI / 2, 0, Math.PI * 2); g.fill(); } }),
};

export class Canonazos {
  tiros: Tiro[] = []; private g = new THREE.Group();
  humo: Emisor; mecha: Emisor; chispas: Emisor; estela: Emisor; columna: Emisor; gotas: Emisor; bruma: Emisor; astillas: Emisor;
  private mBala = new THREE.MeshStandardMaterial({ color: "#1d1d24", roughness: 0.35, metalness: 0.4 });
  constructor(parent: THREE.Object3D) { parent.add(this.g);
    this.humo = new Emisor(this.g, "humo", { max: 700, def: { color: "#fbf8f2", color2: "#c9c6c2", alfa: 0.92, tam: [2.2, 5.5], vida: [2.2, 3.6], vel: [3.5, 8.5], freno: 1.9, grav: 0.35, turb: 0.25 } });
    this.mecha = new Emisor(this.g, "humo", { max: 120, def: { color: "#e9e4dc", color2: "#9a9ca2", alfa: 0.6, tam: [0.1, 0.7], vida: [0.8, 1.3], vel: [0.6, 1.2] } });
    this.chispas = new Emisor(this.g, "chispas", { max: 260, def: { vel: [4, 9], vida: [0.25, 0.55], tam: [0.06, 0.02] } });
    this.estela = new Emisor(this.g, "humo", { max: 400, def: { color: "#cfcac4", color2: "#9a9ca2", alfa: 0.7, tam: [0.4, 1.6], vida: [0.5, 0.9], vel: [0.05, 0.2], freno: 2, grav: 0.2, turb: 0.06 } });
    this.columna = new Emisor(this.g, "salpicadura", { max: 700, def: { color: "#ffffff", color2: "#e6f4f8", alfa: 0.97, tam: [0.75, 0.45], vida: [1.0, 1.6], vel: [6.5, 12], abre: 0.16, grav: -9.8, freno: 0.15, estela: 0, duro: 0.75, brillo: 1.05 } });
    this.gotas = new Emisor(this.g, "salpicadura", { max: 900, def: { color: "#ffffff", color2: "#d6eef4", alfa: 0.95, tam: [0.14, 0.06], vida: [0.8, 1.4], vel: [3.5, 7.5], abre: 0.75, grav: -9.8, freno: 0.2, estela: 2 } });
    this.bruma = new Emisor(this.g, "vaho", { max: 220, def: { color: "#f4fafc", alfa: 0.26, tam: [0.8, 2.6], vida: [1.6, 2.6], vel: [0.6, 1.6], dir: [0, 1, 0], abre: 0.9, grav: 0.05 } });
    this.astillas = new Emisor(this.g, "salpicadura", { max: 400, def: { color: "#b07a42", color2: "#6e4524", alfa: 1, tam: [0.09, 0.05], vida: [0.7, 1.2], vel: [4, 9], abre: 0.8, grav: -9.8, duro: 1, estela: 1 } });
  }
  /** registra un disparo (en `montar`); devuelve su índice */
  disparo(f0: number, origen: V3 | ((F: number) => V3), destino: V3, o: OpcCanonazo = {}) {
    const org = typeof origen === "function" ? origen : () => origen, p0 = new THREE.Vector3(...org(f0)), p1 = new THREE.Vector3(...destino), dist = p0.distanceTo(p1);
    const esc = o.esc ?? 1, eb = o.escBoca ?? esc, vuelo = o.vuelo ?? Math.max(8, Math.round(dist / 10)), arco = o.arco ?? dist * 0.12, s = (o.seed ?? this.tiros.length * 37 + 11);
    const sal = new THREE.Vector3(...(o.salida ?? p1.clone().sub(p0).normalize().toArray() as V3)).normalize(), T = (F: number) => F / 30, i = this.tiros.length;
    // 1. mecha
    const m = o.mecha ?? 5, sobre = (F: number): V3 => { const q = org(F); return [q[0] - sal.x * 0.6 * eb, q[1] + 0.35 * eb, q[2] - sal.z * 0.6 * eb]; };
    this.mecha.chorro(T(f0 - m), T(f0 + 1), sobre, { ritmo: 30, dir: [0, 1, 0], esc: eb, seed: s }); this.chispas.chorro(T(f0 - m), T(f0), sobre, { ritmo: 45, dir: [0, 1, 0], esc: eb * 0.4, seed: s + 1 });
    // 2. fogonazo: bocanada hacia delante, anillo de humo alrededor del eje de la boca, chispas
    const boca = (F: number): V3 => { const q = org(F); return [q[0] + sal.x * 1.2 * eb, q[1] + sal.y * 1.2 * eb, q[2] + sal.z * 1.2 * eb]; };
    this.humo.rafaga(T(f0), 70, boca(f0), { dir: sal.toArray() as V3, esc: eb, seed: s + 2 });
    const e1 = new THREE.Vector3().crossVectors(sal, new THREE.Vector3(0, 1, 0)).normalize(), e2 = new THREE.Vector3().crossVectors(e1, sal);
    for (let j = 0; j < 12; j++) { const a = (j / 12) * Math.PI * 2, d = e1.clone().multiplyScalar(Math.cos(a)).addScaledVector(e2, Math.sin(a)).addScaledVector(sal, 0.35).normalize();
      this.humo.rafaga(T(f0 + 1), 5, boca(f0), { dir: d.toArray() as V3, esc: eb * 0.75, seed: s + 10 + j }); }
    this.chispas.rafaga(T(f0), 70, boca(f0), { dir: sal.toArray() as V3, esc: eb * 1.4, seed: s + 3 });
    // 3. la bala y su estela
    const bala = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), this.mBala); bala.visible = false; bala.castShadow = true; this.g.add(bala);
    const tiro: Tiro = { f0, org, dst: destino, vuelo, arco, esc, eb, sal: sal.toArray() as V3, o, bala, anillo: null as unknown as THREE.Mesh, estrella: null as unknown as THREE.Sprite, halo: null as unknown as THREE.Sprite };
    this.tiros.push(tiro);
    this.estela.chorro(T(f0 + 1), T(f0 + vuelo), (t) => this.bala(t * 30, i).pos, { ritmo: 120, dir: [0, 1, 0], esc: esc * 0.8, seed: s + 4 });
    // 4. impacto
    const fi = f0 + vuelo, imp = o.impacto ?? "agua";
    if (imp === "agua") { const base: V3 = [destino[0], 0.2, destino[2]];
      this.columna.rafaga(T(fi), Math.round(120 * esc), base, { dir: [0, 1, 0], esc, seed: s + 5 });
      this.columna.rafaga(T(fi + 2), Math.round(50 * esc), base, { dir: [0, 1, 0], esc: esc * 0.7, seed: s + 6 });
      this.gotas.rafaga(T(fi + 1), Math.round(260 * esc), [destino[0], 0.5 * esc, destino[2]], { dir: [0, 1, 0], esc, seed: s + 7 });
      this.bruma.rafaga(T(fi + 5), 9, [destino[0], 2.5 * esc, destino[2]], { esc, seed: s + 8 });   // (7-dic, director) poca bruma: 26 vahos se fundían en una mancha blanca plana; la forma la dan las bolas de la columna, las gotas y el anillo de espuma
      if (o.rocioHacia) { const r = new THREE.Vector3(...o.rocioHacia).sub(new THREE.Vector3(...destino)); r.y = 0; r.normalize(); r.y = 1.1; r.normalize();
        this.gotas.rafaga(T(fi + 4), Math.round(90 * esc), [destino[0], 3 * esc, destino[2]], { dir: r.toArray() as V3, esc: esc * 1.3, seed: s + 9 }); }
      const an = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: texturas().anillo, transparent: true, depthWrite: false, color: "#ffffff" }));
      an.rotation.x = -Math.PI / 2; an.position.set(destino[0], 0.06, destino[2]); an.visible = false; an.renderOrder = 2; this.g.add(an); tiro.anillo = an; }
    else if (imp === "madera") { this.astillas.rafaga(T(fi), Math.round(90 * esc), destino, { dir: sal.toArray() as V3, esc, seed: s + 5 });
      this.mecha.rafaga(T(fi), 18, destino, { dir: [0, 1, 0], esc: esc * 2, color: "#c9a882", seed: s + 6 }); }
    // sprites del fogonazo
    const est = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturas().estrella, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    const hal = new THREE.Sprite(new THREE.SpriteMaterial({ map: texturas().halo, transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: THREE.AdditiveBlending }));
    est.renderOrder = hal.renderOrder = 7; est.visible = hal.visible = false; this.g.add(est, hal); tiro.estrella = est; tiro.halo = hal;
    if (o.casco) GOLPES.push({ casco: o.casco, f: f0, A: o.golpe ?? 0.03 });
    return i;
  }
  /** posición de la bala en F (mundo) y si se ve (en vuelo) */
  bala(F: number, i: number): { pos: V3; ve: boolean } {
    const t = this.tiros[i], u = (F - t.f0) / t.vuelo, uc = Math.min(1, Math.max(0, u)), a = t.org(t.f0), b = t.dst;
    const pos: V3 = [a[0] + (b[0] - a[0]) * uc, a[1] + (b[1] - a[1]) * uc + 4 * t.arco * uc * (1 - uc), a[2] + (b[2] - a[2]) * uc];
    return { pos, ve: u > 0 && u < 1 };
  }
  /** retroceso del cañón 0-1: atrás en 2 f y vuelve en 18 f */
  retroceso(F: number, i: number) { const u = F - this.tiros[i].f0; if (u < 0) return 0; if (u < 2) return u / 2; return Math.max(0, 1 - (u - 2) / 18) ** 2; }
  pon(F: number, cam: THREE.PerspectiveCamera, altoPx: number, nivelMar: (x: number, z: number) => number = () => 0) {
    const t = F / 30, pxM = altoPx / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
    this.tiros.forEach((s, i) => {
      // bala: nunca menos de ~4 px de diámetro a 1080 (2 px de radio)
      const b = this.bala(F, i); s.bala.visible = b.ve; if (b.ve) { s.bala.position.set(...b.pos); const d = s.bala.position.distanceTo(cam.position); s.bala.scale.setScalar(Math.max(0.16 * s.esc, (2.6 * d) / pxM)); }
      // fogonazo: 4 f de estrella que gira y crece, halo de 3 f
      const u = F - s.f0, q = s.org(s.f0), bo = new THREE.Vector3(q[0] + s.sal[0] * 1.6 * s.eb, q[1] + s.sal[1] * 1.6 * s.eb, q[2] + s.sal[2] * 1.6 * s.eb);
      s.estrella.visible = u >= 0 && u < 4; s.halo.visible = u >= 0 && u < 3;
      if (s.estrella.visible) { s.estrella.position.copy(bo); s.estrella.scale.setScalar([5.2, 8, 6.6, 3.2][u] * s.eb); (s.estrella.material as THREE.SpriteMaterial).rotation = 0.35 * u + 0.2; (s.estrella.material as THREE.SpriteMaterial).opacity = [1, 1, 0.85, 0.45][u]; }
      if (s.halo.visible) { s.halo.position.copy(bo); s.halo.scale.setScalar([12, 15, 9][u] * s.eb); (s.halo.material as THREE.SpriteMaterial).opacity = [0.9, 0.7, 0.35][u]; }
      // anillo de espuma del impacto: se abre de 1 a 9 m en 3 s y se borra
      if (s.anillo) { const k = (F - s.f0 - s.vuelo) / 90; s.anillo.visible = k > 0 && k < 1; if (s.anillo.visible) { const r = (1.5 + 8 * Math.sqrt(k)) * s.esc; s.anillo.scale.set(r * 2, r * 2, 1);
        s.anillo.position.y = nivelMar(s.dst[0], s.dst[2]) + 0.06; (s.anillo.material as THREE.MeshBasicMaterial).opacity = 0.95 * (1 - k) ** 1.5; } }
    });
    for (const e of [this.humo, this.mecha, this.chispas, this.estela, this.columna, this.gotas, this.bruma, this.astillas]) e.update(t, cam, altoPx);
  }
}
