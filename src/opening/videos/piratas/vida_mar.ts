// «Piratas» — VIDA DEL MAR (7-dic, mundo en movimiento y ambiente). Lo que hace que se note que navegamos y que el mar está vivo, como en RicksClips:
//   · NUBES en capas: cúmulos pintados (cima clara, base en sombra, borde blando) a 700-1500 m que derivan con el agua (paralaje) y con el viento.
//     Se tiñen por hora: crema y oro al atardecer, azul oscuro de noche y rosa claro al amanecer, sin violeta.
//   · ROCIONES de proa: dos chorros de gotas blancas por casco que saltan del bigote y se van a popa con el agua (balandra y navío).
//   · GOTAS en el aire: una nube fina de gotitas alrededor de la cámara que el viento lleva a popa (de día, al atardecer y al amanecer).
// Es una función pura del fotograma: los chorros se registran una vez y su fuente lee la matriz del casco del fotograma que se está pintando.
//   const V = new VidaMar(root);  cada fotograma:  V.pon(F, cam, altoPx, { kN, kA, bal: barco.g, nav: navio?.g })
import * as THREE from "three";
import { Emisor } from "../../kit/particulas";
import { deriva, flujo, fluye, VEL } from "./marcha";

const hs = (i: number, s: number) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

/** cúmulo pintado en un lienzo: R = luz (1 cima al sol, 0 base en sombra), A = cobertura con borde blando */
const texNube = (sem: number) => {
  // (7-dic, dirección de arte) cúmulo de RicksClips: borde nítido en festón, tres tonos planos (base en sombra, medio, cima clara), base recta
  const W = 1024, H = 512, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!;
  const n = 7 + Math.floor(hs(sem, 1) * 5), bolas: [number, number, number][] = [];
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = W * (0.14 + 0.72 * u) + (hs(sem, i + 3) - 0.5) * 70, alto = Math.sin(Math.PI * u) ** 0.8;
    const r = 60 + 120 * alto * (0.6 + 0.6 * hs(sem, i + 9)); bolas.push([x, H * 0.82 - r * (0.5 + 0.45 * hs(sem, i + 17)), r]); }
  for (let i = 0; i < 3; i++) { const b = bolas[1 + Math.floor(hs(sem, i + 30) * (n - 2))]; bolas.push([b[0] + (hs(sem, i + 40) - 0.5) * 90, b[1] - b[2] * 0.62, b[2] * 0.66]); }
  g.filter = "blur(1.5px)";
  g.save(); g.beginPath(); g.rect(0, 0, W, H * 0.86); g.clip();
  const pasa = (v: number, kr: number, dx: number, dy: number) => { g.fillStyle = `rgb(${v},${v},${v})`; for (const [x, y, r] of bolas) { g.beginPath(); g.arc(x + dx * r, y + dy * r, r * kr, 0, Math.PI * 2); g.fill(); } };
  pasa(70, 1, 0, 0); pasa(178, 0.93, -0.03, -0.09); pasa(255, 0.8, -0.1, -0.2);
  g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t;
};
const VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = /* glsl */ `uniform sampler2D tMapa; uniform vec3 uLuz, uSom; uniform float uAlfa; varying vec2 vUv;
void main(){ vec4 t = texture2D(tMapa, vUv); float l = smoothstep(0.2, 0.95, t.r); vec3 c = mix(uSom, uLuz, l);
  gl_FragColor = vec4(c, t.a * uAlfa); if (gl_FragColor.a < 0.004) discard;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/** colores de las nubes por hora: [luz, sombra, alfa] */
const COL = { atardecer: ["#ffffff", "#f0c4a8", 0.97], noche: ["#93aef0", "#3c57a8", 0.8], amanecer: ["#ffffff", "#f4c8c0", 0.95] } as const;

export class VidaMar {
  nubes: { m: THREE.Mesh; base: THREE.Vector3; viento: number }[] = []; private mats: THREE.ShaderMaterial[] = [];
  rocion: Emisor; rocionN: Emisor; gotas: Emisor;
  private mB = new THREE.Matrix4(); private mN = new THREE.Matrix4(); private tNow = 0; private hayNav = false;
  constructor(root: THREE.Object3D) {
    // ---- nubes: 3 capas alrededor del horizonte (la cámara mira a todos lados) ----
    const capas: [number, number, number, number, number][] = [   // [n, dist, alto mín, alto máx, ancho]
      [10, 1500, 170, 600, 560], [8, 1100, 150, 500, 420], [7, 800, 190, 460, 300]];
    let i = 0;
    for (const [n, dist, y0, y1, anc] of capas) for (let j = 0; j < n; j++, i++) {
      const a = (j / n) * Math.PI * 2 + hs(i, 2) * 0.9, d = dist * (0.85 + 0.3 * hs(i, 3)), w = anc * (0.7 + 0.6 * hs(i, 4));
      const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: false,
        uniforms: { tMapa: { value: texNube(i * 7 + 1) }, uLuz: { value: new THREE.Color() }, uSom: { value: new THREE.Color() }, uAlfa: { value: 1 } } });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.5), mat); m.renderOrder = -5; m.frustumCulled = false;
      const base = new THREE.Vector3(Math.cos(a) * d, y0 + (y1 - y0) * hs(i, 5) + w * 0.18, Math.sin(a) * d);
      root.add(m); this.nubes.push({ m, base, viento: 1.5 + 2.5 * hs(i, 6) }); this.mats.push(mat);
    }
    // ---- rociones de proa (gotas blancas con gravedad) ----
    this.rocion = new Emisor(root, "salpicadura", { max: 260, def: { color: "#ffffff", color2: "#dff3f8", tam: [0.05, 0.02], vida: [0.45, 0.85], vel: [1.6, 3.2], abre: 0.45, brillo: 1.1 } });
    this.rocionN = new Emisor(root, "salpicadura", { max: 320, def: { color: "#ffffff", color2: "#e4f4f8", tam: [0.22, 0.1], vida: [0.6, 1.1], vel: [3.0, 5.5], abre: 0.5, brillo: 1.1, estela: 0 } });
    // proa: local del casco (x a proa, z a estribor); lado ±1; con el agua que fluye las gotas se van a popa
    const fuente = (mat: () => THREE.Matrix4, x: number, y: number, z: number) => (tb: number): [number, number, number] => {
      const p = new THREE.Vector3(x, y, z).applyMatrix4(mat()), w = flujo(tb * 30), a = this.tNow - tb; return [p.x + w[0] * a, p.y, p.z + w[1] * a]; };
    const dirL = (mat: () => THREE.Matrix4, z: number) => (): [number, number, number] => { const d = new THREE.Vector3(-0.35, 0.85, z).transformDirection(mat()); return [d.x, d.y, d.z]; };
    // las fuentes se registran por tramos con el agua fluyendo (T1-T4 y T8): t en s = F/30
    for (const [t0, t1] of [[-2, 1015 / 30], [1857 / 30, 1948 / 30 + 1]]) for (const s of [1, -1]) {
      this.rocion.chorro(t0, t1, fuente(() => this.mB, 7.0, 0.25, s * 0.35), { ritmo: 70, dir: dirL(() => this.mB, s * 0.9)(), seed: s > 0 ? 401 : 402 });
      this.rocionN.chorro(t0, t1, fuente(() => this.mN, 27.5, 0.6, s * 1.2), { ritmo: 90, dir: [0, 1, 0], seed: s > 0 ? 403 : 404 });
    }
    this.direcciones = [dirL(() => this.mB, 0.9), dirL(() => this.mB, -0.9), dirL(() => this.mN, 0.9), dirL(() => this.mN, -0.9)];
    // ---- gotas en el aire alrededor de la cámara (puntitos que cruzan a popa con el viento) ----
    this.gotas = new Emisor(root, "nieve", { max: 140, def: { color: "#ffffff", color2: "#e6f6fb", tam: [0.012, 0.022], alfa: 0.55, brillo: 1.15, duro: 0.4 } });
  }
  private direcciones: (() => [number, number, number])[] = [];
  /** F fotograma; kN 0-1 noche; kA 0-1 amanecer; bal / nav: grupos de los cascos ya colocados (matrixWorld al día) */
  pon(F: number, cam: THREE.PerspectiveCamera, altoPx: number, o: { kN: number; kA: number; bal: THREE.Object3D; nav?: THREE.Object3D | null }) {
    const t = F / 30, dx = deriva(F);
    // nubes: derivan con el agua (algo menos: están lejos y el viento las empuja a favor) y miran a la cámara
    const at = COL.atardecer, no = COL.noche, am = COL.amanecer, mez = (a: string, b: string, c: string) => new THREE.Color(a).lerp(new THREE.Color(b), o.kN).lerp(new THREE.Color(c), o.kA);
    const luz = mez(at[0], no[0], am[0]).multiplyScalar(1.15), som = mez(at[1], no[1], am[1]), alfa = at[2] + (no[2] - at[2]) * o.kN + (am[2] - at[2]) * o.kA;
    this.nubes.forEach((n, i) => { n.m.position.set(n.base.x + dx * 0.6 + n.viento * t, n.base.y, n.base.z); n.m.quaternion.copy(cam.quaternion);
      const u = this.mats[i].uniforms; (u.uLuz.value as THREE.Color).copy(luz); (u.uSom.value as THREE.Color).copy(som); u.uAlfa.value = alfa; });
    // rociones: matrices de los cascos de este fotograma
    this.mB.copy(o.bal.matrixWorld); this.hayNav = !!o.nav; if (o.nav) this.mN.copy(o.nav.matrixWorld); this.tNow = t;
    this.rocion.points.visible = true; this.rocionN.points.visible = this.hayNav;
    // dirección de salida: hacia fuera, arriba y a popa, en ejes del casco (se recalcula con el balance)
    const ops = (this.rocion as unknown as { ops: { dir?: [number, number, number] }[] }).ops, opsN = (this.rocionN as unknown as { ops: { dir?: [number, number, number] }[] }).ops;
    ops.forEach((op, j) => { op.dir = this.direcciones[j % 2](); }); opsN.forEach((op, j) => { op.dir = this.direcciones[2 + (j % 2)](); });
    this.rocion.update(t, cam, altoPx); this.rocionN.update(t, cam, altoPx);
    // gotas en el aire: caja de 12 m delante de la cámara; viento aparente de proa (a −x) cuando navegamos; de noche casi no se ven
    const fw = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), c = cam.position.clone().addScaledVector(fw, 5);
    const v = fluye(F) ? -VEL * 1.4 : -1.2;
    this.gotas.caidaEnvuelta([c.x, c.y, c.z], [12, 6, 12], 0.35, (1 - o.kN * 0.75) * 0.9, [v, 0, 0.4]);
    this.gotas.update(t, cam, altoPx);
  }
}
