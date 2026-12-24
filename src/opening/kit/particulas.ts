// KIT (b) PARTÍCULAS — cinco preajustes listos: "vaho", "humo", "chispas", "nieve" (cae o salta), "salpicadura".
// Todo es determinista (cada fotograma se calcula desde t, sin estado), así Remotion puede renderizar en cualquier orden.
// Uso:
//   const ch = new Emisor(scene, "chispas", { max: 160 });
//   ch.rafaga(t0, n, [x,y,z], { dir: [0,1,0], color: "#ff5a1e" })  // ráfaga de n partículas en t0 (s)
//   ch.chorro(t0, t1, () => [x,y,z], { ritmo: 40 })                // emisión continua entre t0 y t1 (fuente que se mueve)
//   ch.update(t, camara, altoPx) cada fotograma (altoPx = alto del lienzo en píxeles)
//   const copos = new Emisor(scene, "nieve", { max: 1500 }); copos.caida([cx,cy,cz], [20,9,20], 0.6) // nieve que cae en una caja
//   vaho: bocanadas que crecen y se desvanecen; humo: sube, crece y se ensucia; salpicadura: gotas con gravedad.
import * as THREE from "three";

export type V3 = [number, number, number];
export type Preset = "vaho" | "humo" | "chispas" | "nieve" | "salpicadura";
type Def = {
  vida: [number, number]; tam: [number, number]; color: string; color2?: string; alfa: number; suma: boolean; grav: number; freno: number;
  vel: [number, number]; abre: number; dir: V3; brillo: number; estela: number; turb: number; duro: number;
  /** altura de un suelo o mesa donde rebotan (chispas, gotas) */ suelo?: number;
};
export const PRESETS: Record<Preset, Def> = {
  vaho: { vida: [0.8, 1.3], tam: [0.05, 0.4], color: "#f4f8ff", alfa: 0.62, suma: false, grav: 0.06, freno: 2.2, vel: [0.5, 0.9], abre: 0.35, dir: [0, 0.1, 1], brillo: 1.05, estela: 0, turb: 0.05, duro: 0 },
  humo: { vida: [2.2, 3.4], tam: [0.35, 2.6], color: "#e8e6e4", color2: "#8f939c", alfa: 0.5, suma: false, grav: 0.55, freno: 0.6, vel: [0.3, 0.7], abre: 0.25, dir: [0, 1, 0], brillo: 1, estela: 0, turb: 0.35, duro: 0 },
  chispas: { vida: [0.18, 0.42], tam: [0.016, 0.006], color: "#ffd27a", color2: "#ff4a14", alfa: 1, suma: true, grav: -9.8, freno: 0.8, vel: [1.6, 3.6], abre: 0.85, dir: [0, 1, 0], brillo: 7, estela: 4, turb: 0, duro: 1 },
  nieve: { vida: [0.6, 1.1], tam: [0.05, 0.11], color: "#ffffff", alfa: 0.95, suma: false, grav: -7.5, freno: 1.4, vel: [1.2, 2.6], abre: 0.7, dir: [0, 1, 0], brillo: 1.15, estela: 0, turb: 0.02, duro: 0.6 },
  salpicadura: { vida: [0.35, 0.65], tam: [0.03, 0.015], color: "#d8a23a", alfa: 0.95, suma: false, grav: -9.8, freno: 0.4, vel: [1.4, 3], abre: 0.7, dir: [0, 1, 0], brillo: 1.2, estela: 2, turb: 0, duro: 0.8 },
};

const h1 = (i: number, s: number) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

type Op = { kind: "rafaga" | "chorro"; t0: number; t1: number; n: number; ritmo: number; src: (t: number) => V3; dir?: V3; color?: string; esc: number; seed: number };
type Caida = { c: V3; box: V3; vel: number };

export class Emisor {
  points: THREE.Points; def: Def; private ops: Op[] = []; private caidaD: Caida | null = null;
  private pos: Float32Array; private size: Float32Array; private alpha: Float32Array; private col: Float32Array; private max: number; private geo: THREE.BufferGeometry;
  private mat: THREE.ShaderMaterial;
  constructor(parent: THREE.Object3D, preset: Preset, o: { max?: number; def?: Partial<Def> } = {}) {
    this.def = { ...PRESETS[preset], ...(o.def ?? {}) };
    this.max = o.max ?? 200;
    const n = this.max;
    this.pos = new Float32Array(n * 3); this.size = new Float32Array(n); this.alpha = new Float32Array(n); this.col = new Float32Array(n * 3);
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute("aSize", new THREE.BufferAttribute(this.size, 1));
    this.geo.setAttribute("aAlpha", new THREE.BufferAttribute(this.alpha, 1));
    this.geo.setAttribute("aCol", new THREE.BufferAttribute(this.col, 3));
    this.mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: this.def.suma ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uScale: { value: 500 }, uDuro: { value: this.def.duro } },
      vertexShader: `attribute float aSize; attribute float aAlpha; attribute vec3 aCol; uniform float uScale; varying float vA; varying vec3 vC;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
          float px = aSize * uScale / max(-mv.z, 0.05); gl_PointSize = clamp(px, 0.0, 900.0); vA = aAlpha * clamp(px / 1.5, 0.0, 1.0); vC = aCol; }`,
      fragmentShader: `uniform float uDuro; varying float vA; varying vec3 vC;
        void main(){ vec2 d = gl_PointCoord * 2.0 - 1.0; float r = dot(d, d); if (r > 1.0) discard;
          float soft = exp(-3.2 * r) * (1.0 - r); float hard = 1.0 - smoothstep(0.55, 1.0, r);
          float a = mix(soft, hard, uDuro) * vA; gl_FragColor = vec4(vC, a); }`,
    });
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false; this.points.renderOrder = 5;
    parent.add(this.points);
  }
  /** n partículas a la vez en t0 */
  rafaga(t0: number, n: number, src: V3 | ((t: number) => V3), o: { dir?: V3; color?: string; esc?: number; seed?: number } = {}) {
    this.ops.push({ kind: "rafaga", t0, t1: t0, n, ritmo: 0, src: typeof src === "function" ? src : () => src, dir: o.dir, color: o.color, esc: o.esc ?? 1, seed: o.seed ?? this.ops.length * 17 + 3 });
    return this;
  }
  /** emisión continua (ritmo = partículas por segundo) */
  chorro(t0: number, t1: number, src: V3 | ((t: number) => V3), o: { ritmo?: number; dir?: V3; color?: string; esc?: number; seed?: number } = {}) {
    this.ops.push({ kind: "chorro", t0, t1, n: 0, ritmo: o.ritmo ?? 20, src: typeof src === "function" ? src : () => src, dir: o.dir, color: o.color, esc: o.esc ?? 1, seed: o.seed ?? this.ops.length * 17 + 5 });
    return this;
  }
  /** nieve que cae dentro de una caja centrada en c (tamaño box), velocidad m/s; usa todas las partículas */
  caida(c: V3, box: V3, vel = 0.7) { this.caidaD = { c, box, vel }; return this; }
  /** (5-dic, torre) caída ENVUELTA: copos fijos en el mundo (con paralaje) que siempre llenan una caja centrada en c (p. ej. delante de la cámara);
   *  mult = opacidad del fotograma (0 = nada), viento = deriva lateral en m/s. Llamar cada fotograma antes de update */
  envD: { c: V3; box: V3; vel: number; mult: number; viento: V3 } | null = null;
  caidaEnvuelta(c: V3, box: V3, vel = 0.7, mult = 1, viento: V3 = [0, 0, 0]) { this.envD = { c, box, vel, mult, viento }; return this; }

  update(t: number, cam: THREE.PerspectiveCamera, altoPx: number) {
    this.mat.uniforms.uScale.value = altoPx / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2));
    const D = this.def, cA = new THREE.Color(D.color), cB = new THREE.Color(D.color2 ?? D.color), tmp = new THREE.Color();
    let k = 0;
    const emit = (x: number, y: number, z: number, s: number, a: number, c: THREE.Color) => {
      if (k >= this.max || a <= 0.002) return;
      this.pos[k * 3] = x; this.pos[k * 3 + 1] = y; this.pos[k * 3 + 2] = z; this.size[k] = s; this.alpha[k] = a;
      this.col[k * 3] = c.r * D.brillo; this.col[k * 3 + 1] = c.g * D.brillo; this.col[k * 3 + 2] = c.b * D.brillo; k++;
    };
    if (this.caidaD) {
      const { c, box, vel } = this.caidaD;
      for (let i = 0; i < this.max; i++) {
        const fx = h1(i, 1), fy = h1(i, 2), fz = h1(i, 3), sp = vel * (0.7 + 0.6 * h1(i, 4));
        const y = c[1] + box[1] * (0.5 - (((fy + (t * sp) / box[1]) % 1) + 1) % 1);
        const sway = 0.18 * Math.sin(t * (1.1 + h1(i, 5)) + i), sway2 = 0.14 * Math.cos(t * (0.9 + h1(i, 6)) + i * 1.7);
        emit(c[0] + box[0] * (fx - 0.5) + sway, y, c[2] + box[2] * (fz - 0.5) + sway2, D.tam[0] + (D.tam[1] - D.tam[0]) * h1(i, 7), D.alfa * (0.6 + 0.4 * h1(i, 8)), cA);
      }
    }
    if (this.envD && this.envD.mult > 0.002) {
      const { c, box, vel, mult, viento } = this.envD, w = (v: number, L: number) => (((v % L) + L) % L) - L / 2;
      for (let i = 0; i < this.max; i++) {
        const sp = vel * (0.7 + 0.6 * h1(i, 4)), fall = t * sp, x0 = box[0] * 4 * h1(i, 1) + viento[0] * t, z0 = box[2] * 4 * h1(i, 3) + viento[2] * t, y0 = box[1] * 4 * h1(i, 2) - fall;
        const sway = 0.18 * Math.sin(t * (1.1 + h1(i, 5)) + i), sway2 = 0.14 * Math.cos(t * (0.9 + h1(i, 6)) + i * 1.7);
        emit(c[0] + w(x0 - c[0], box[0]) + sway, c[1] + w(y0 - c[1], box[1]), c[2] + w(z0 - c[2], box[2]) + sway2, D.tam[0] + (D.tam[1] - D.tam[0]) * h1(i, 7), mult * D.alfa * (0.6 + 0.4 * h1(i, 8)), h1(i, 9) < 0.5 ? cA : cB);
      }
    }
    const one = (op: Op, j: number, tb: number) => {
      const age = t - tb, s = op.seed * 31 + j;
      const life = D.vida[0] + (D.vida[1] - D.vida[0]) * h1(s, 1);
      if (age < 0 || age > life) return;
      const u = age / life;
      const d0 = new THREE.Vector3(...(op.dir ?? D.dir)).normalize();
      const th = 2 * Math.PI * h1(s, 2), ph = D.abre * Math.sqrt(h1(s, 3));
      const tA = Math.abs(d0.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      const e1 = new THREE.Vector3().crossVectors(d0, tA).normalize(), e2 = new THREE.Vector3().crossVectors(d0, e1);
      const dir = d0.clone().multiplyScalar(Math.cos(ph)).addScaledVector(e1, Math.sin(ph) * Math.cos(th)).addScaledVector(e2, Math.sin(ph) * Math.sin(th));
      const v = (D.vel[0] + (D.vel[1] - D.vel[0]) * h1(s, 4)) * op.esc;
      const p0 = op.src(tb);
      const at = (a: number) => {
        const f = D.freno > 0 ? (1 - Math.exp(-D.freno * a)) / D.freno : a;
        const tu = D.turb * op.esc;
        let y = p0[1] + dir.y * v * f + 0.5 * D.grav * a * a; if (D.suelo !== undefined && y < D.suelo) y = D.suelo + (D.suelo - y) * 0.3;
        return [p0[0] + dir.x * v * f + tu * Math.sin(a * 2.3 + s), y, p0[2] + dir.z * v * f + tu * Math.cos(a * 1.9 + s * 1.3)];
      };
      const sz = (D.tam[0] + (D.tam[1] - D.tam[0]) * Math.sqrt(u)) * op.esc * (0.75 + 0.5 * h1(s, 5));
      const fade = D.suma ? 1 - u * u : Math.min(1, u * 6) * (1 - u) ** 1.4;
      tmp.copy(cA).lerp(cB, u);
      if (op.color) tmp.lerp(new THREE.Color(op.color), 0.85);
      const p = at(age);
      emit(p[0], p[1], p[2], sz, D.alfa * fade, tmp);
      for (let e = 1; e <= D.estela; e++) { const q = at(Math.max(0, age - e * 0.008)); emit(q[0], q[1], q[2], sz * (1 - e / (D.estela + 2)), D.alfa * fade * (1 - e / (D.estela + 1)), tmp); }
    };
    for (const op of this.ops) {
      if (t < op.t0 - 0.01) continue;
      if (op.kind === "rafaga") { for (let j = 0; j < op.n; j++) one(op, j, op.t0 + 0.012 * h1(op.seed + j, 9)); continue; }
      const j0 = Math.max(0, Math.floor((t - D.vida[1] - op.t0) * op.ritmo)), j1 = Math.floor((Math.min(t, op.t1) - op.t0) * op.ritmo);
      for (let j = j0; j <= j1; j++) one(op, j, op.t0 + j / op.ritmo);
    }
    this.geo.setDrawRange(0, k);
    for (const n of ["position", "aSize", "aAlpha", "aCol"]) (this.geo.getAttribute(n) as THREE.BufferAttribute).needsUpdate = true;
  }
}
