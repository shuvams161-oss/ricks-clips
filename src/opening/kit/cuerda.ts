// KIT · CUERDA (6-dic, Piratas): cabos de jarcia en catenaria, adujas en espiral y flechates. Se juntan en UNA malla por material
// (una llamada de dibujo para toda la jarcia). El cabo lleva la torsión de los cordones pintada en el sombreador (rayas en hélice).
//   const C = new Cuerdas();  C.cabo(a, b, { flecha: 0.05, r: 0.012 });  C.aduja([x, y, z], 0.35, 6, 0.018);  grupo.add(C.malla(matCuerda("#c9a46a")))
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type P3 = [number, number, number] | THREE.Vector3;
const v3 = (p: P3) => (p instanceof THREE.Vector3 ? p.clone() : new THREE.Vector3(...p));

/** puntos de un cabo de a a b que cuelga `flecha` m en el centro (parábola, que a esta escala no se distingue de la catenaria) */
export const catenaria = (a: P3, b: P3, flecha = 0.05, n = 16) => { const A = v3(a), B = v3(b), out: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n; out.push(A.clone().lerp(B, t).add(new THREE.Vector3(0, -4 * flecha * t * (1 - t), 0))); } return out; };

/** material de cabo: rayas en hélice (cordones) sobre el color; uv.x = metros a lo largo, uv.y = vuelta */
/** (6-dic) reloj común del vaivén de los cabos (s): el plano pone tiempoCuerda.value = t en cada fotograma */
export const tiempoCuerda = { value: 0 };
/** vaiven = metros que se mece el centro de cada cabo (los extremos quedan quietos: atributo aS = sin(πu)) */
export const matCuerda = (color = "#c9a46a", o: { paso?: number; contraste?: number; rugo?: number; vaiven?: number } = {}) => {
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.rugo ?? 0.85 });
  const U = { uPaso: { value: o.paso ?? 0.03 }, uCon: { value: o.contraste ?? 0.35 }, uVai: { value: o.vaiven ?? 0 }, uTC: tiempoCuerda };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = "varying vec2 vUvC; attribute float aS; uniform float uVai, uTC;\n" + sh.vertexShader.replace("#include <uv_vertex>", "#include <uv_vertex>\n vUvC = uv;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed += vec3(sin(uTC * 1.3 + position.y * 0.35 + position.x * 0.2), 0.25 * sin(uTC * 0.9 + position.z), cos(uTC * 1.05 + position.x * 0.3)) * uVai * aS;");
    sh.fragmentShader = "varying vec2 vUvC; uniform float uPaso, uCon;\n" + sh.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
      { float h = fract(vUvC.x / uPaso + vUvC.y * 3.0); float cord = smoothstep(0.0, 0.18, h) * smoothstep(1.0, 0.7, h);
        diffuseColor.rgb *= mix(1.0 - uCon, 1.0, cord); }`);
  };
  m.customProgramCacheKey = () => "cuerda2";
  return m;
};

export class Cuerdas {
  private geos: THREE.BufferGeometry[] = [];
  /** cabo por una lista de puntos (o de a a b con flecha) de radio r */
  linea(pts: THREE.Vector3[], r = 0.012, lados = 6) {
    if (pts.length < 2) return this;
    const curva = new THREE.CatmullRomCurve3(pts), L = curva.getLength(), seg = Math.max(2, Math.min(360, Math.ceil(L / 0.25) + pts.length));
    const g = new THREE.TubeGeometry(curva, seg, r, lados, false), uv = g.attributes.uv;
    const aS = new Float32Array(uv.count); for (let i = 0; i < uv.count; i++) { aS[i] = Math.sin(Math.PI * uv.getX(i)); uv.setX(i, uv.getX(i) * L); }
    g.setAttribute("aS", new THREE.BufferAttribute(aS, 1));
    this.geos.push(g); return this;
  }
  cabo(a: P3, b: P3, o: { flecha?: number; r?: number } = {}) { return this.linea(catenaria(a, b, o.flecha ?? 0.04, 12), o.r ?? 0.012); }
  /** aduja: cabo enrollado plano en el suelo (centro c, radio exterior R, vueltas n, grosor r) con un chicote que sale */
  aduja(c: P3, R = 0.35, n = 6, r = 0.018) {
    const C = v3(c), pts: THREE.Vector3[] = [];
    for (let i = 0; i <= n * 24; i++) { const a = (i / 24) * Math.PI * 2, rr = R - (i / (n * 24)) * (R - 2.4 * r * 1.2) * 0.85;
      pts.push(new THREE.Vector3(C.x + Math.cos(a) * rr, C.y + r + 0.002 * Math.sin(i * 0.7) + (i % 48 < 24 ? 0 : 0.6 * r) * 0.3, C.z + Math.sin(a) * rr)); }
    pts.reverse(); const e = pts[pts.length - 1].clone(); pts.push(e.clone().add(new THREE.Vector3(R * 0.5, 0, R * 0.25)), e.clone().add(new THREE.Vector3(R * 1.05, 0, R * 0.15)));
    return this.linea(pts.reverse(), r, 7);
  }
  /** flechates: travesaños de cabo entre dos obenques (cada `paso` m de altura) */
  flechates(a0: THREE.Vector3, a1: THREE.Vector3, b0: THREE.Vector3, b1: THREE.Vector3, paso = 0.42, r = 0.008) {
    const n = Math.floor(a0.distanceTo(a1) / paso);
    for (let i = 1; i < n; i++) { const t = i / n; this.cabo(a0.clone().lerp(a1, t), b0.clone().lerp(b1, t), { flecha: 0.012, r }); }
    return this;
  }
  malla(mat: THREE.Material, sombra = true) {
    const m = new THREE.Mesh(this.geos.length ? mergeGeometries(this.geos, false) : new THREE.BufferGeometry(), mat);
    m.castShadow = sombra; m.receiveShadow = true; m.userData.sinTinta = true; this.geos = []; return m;   // sin línea de tinta: de lejos los flechates se empastan
  }
}
