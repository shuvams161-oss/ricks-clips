// KIT · TINTA (7-dic, Piratas; dirección de arte). La LÍNEA de RicksClips en el decorado: cada pieza (barril, cañón, regala, casco, pilar)
// lleva un contorno oscuro de trazo casi constante en pantalla, igual que los muñecos. Sin compositor: «casco invertido» — la misma malla
// pintada por dentro (BackSide) y empujada hacia fuera en pantalla a lo largo de una normal SUAVIZADA (media de las normales de los vértices
// que comparten posición, así las cajas de canto vivo no se abren por las esquinas).
//   entintar(barco.g, { grosor: 0.014 });                       // una vez, después de construir; lo añadido luego no se entinta
//   entintar(pilares, { grosor: 0.25, max: 3 });                // piezas lejanas: grosor en m, con tope en px
//   TINTA.color.set("#070a14")                                   // por hora (la comparten todos los contornos)
// Grosor: `grosor` m en el mundo, acotado entre `min` y `max` px (px de un cuadro de 1920 de alto; se escala con el lienzo).
// No se entinta: lo transparente, sprites, puntos, líneas, materiales de sombreador propio, ni lo marcado con userData.sinTinta (ni sus hijos).
import * as THREE from "three";

export const TINTA = { color: new THREE.Color("#2e1a10") };
/** `tono` (0-1, opcional; 9-dic boletos G18): la línea de cada malla tira hacia un tono OSCURO DE SU COLOR (color del material × su textura media × 0,35,
 *  en sRGB) mezclado con TINTA en esa proporción, como RicksClips (planta → verde oscuro, cartel → rojo oscuro). Sin `tono`, todo igual que antes. */
export type OpcTinta = { grosor?: number; min?: number; max?: number; filtro?: (m: THREE.Mesh) => boolean; tono?: number };

const VERT = /* glsl */ `attribute vec3 nTinta; uniform float uG, uMin, uMax; uniform vec2 uRes;
#include <common>
#include <fog_pars_vertex>
#include <clipping_planes_pars_vertex>
void main(){
  vec4 mvPosition = vec4(position, 1.0); vec3 n = nTinta;
  #ifdef USE_INSTANCING
    mvPosition = instanceMatrix * mvPosition; n = mat3(instanceMatrix) * n;
  #endif
  mvPosition = modelViewMatrix * mvPosition; n = normalMatrix * n;
  gl_Position = projectionMatrix * mvPosition;
  vec2 d = n.xy; float l = length(d); d = l > 1e-5 ? d / l : vec2(0.0);
  float k = uRes.y / 1920.0, px = clamp(uG * projectionMatrix[1][1] * uRes.y * 0.5 / max(gl_Position.w, 1e-3), uMin * k, uMax * k);
  gl_Position.xy += d * px * 2.0 / uRes * gl_Position.w;
  #include <clipping_planes_vertex>
  #include <fog_vertex>
}`;
const FRAG = /* glsl */ `uniform vec3 uColor;
#include <common>
#include <fog_pars_fragment>
#include <clipping_planes_pars_fragment>
void main(){
  #include <clipping_planes_fragment>
  gl_FragColor = vec4(uColor, 1.0);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

const hechas = new WeakSet<THREE.BufferGeometry>();
/** añade a la geometría el atributo nTinta: la normal media de todos los vértices que comparten posición */
export const normalesTinta = (g: THREE.BufferGeometry) => {
  if (hechas.has(g) || !g.attributes.position) return; hechas.add(g);
  if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position as THREE.BufferAttribute, nn = g.attributes.normal as THREE.BufferAttribute, N = p.count, out = new Float32Array(N * 3), mapa = new Map<string, number[]>();
  for (let i = 0; i < N; i++) { const k = `${Math.round(p.getX(i) * 2000)},${Math.round(p.getY(i) * 2000)},${Math.round(p.getZ(i) * 2000)}`; const a = mapa.get(k); if (a) a.push(i); else mapa.set(k, [i]); }
  for (const ids of mapa.values()) { let x = 0, y = 0, z = 0; for (const i of ids) { x += nn.getX(i); y += nn.getY(i); z += nn.getZ(i); }
    const l = Math.hypot(x, y, z) || 1; for (const i of ids) { out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l; } }
  g.setAttribute("nTinta", new THREE.BufferAttribute(out, 3));
};

const res = new THREE.Vector2();
const matTinta = (o: Required<Pick<OpcTinta, "grosor" | "min" | "max">>, planos: THREE.Plane[] | null) => {
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, fog: true, clipping: !!planos,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uColor: { value: TINTA.color }, uG: { value: o.grosor }, uMin: { value: o.min }, uMax: { value: o.max }, uRes: { value: res } } });
  if (planos) m.clippingPlanes = planos;
  return m;
};

const mediaTex = new Map<string, THREE.Color | null>();
/** color medio (lineal) de un material: su color × la media de su textura (si se puede leer; si no, solo el color) */
const colorMedio = (mt: THREE.Material) => { const q = mt as THREE.Material & { color?: THREE.Color; map?: THREE.Texture | null }, c = q.color ? q.color.clone() : new THREE.Color(1, 1, 1), map = q.map;
  if (map && map.image) { let a = mediaTex.get(map.uuid);
    if (a === undefined) { a = null; try { const cv = document.createElement("canvas"); cv.width = cv.height = 1; const x = cv.getContext("2d")!; x.drawImage(map.image as CanvasImageSource, 0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data;
        if (d[3] > 8) a = new THREE.Color().setRGB(d[0] / 255, d[1] / 255, d[2] / 255, THREE.SRGBColorSpace); } catch { a = null; } mediaTex.set(map.uuid, a); }
    if (a) c.multiply(a); }
  return c; };
const idPlanos = new Map<THREE.Plane[], number>();
/** entinta todas las mallas opacas de `root` (una vez). Devuelve los contornos creados (para apagarlos: c.visible = false) */
export const entintar = (root: THREE.Object3D, o: OpcTinta = {}) => {
  const cfg = { grosor: o.grosor ?? 0.014, min: o.min ?? 1.4, max: o.max ?? 5 }, mats = new Map<string, THREE.ShaderMaterial>(), lista: THREE.Mesh[] = [], out: THREE.Mesh[] = [];
  const tono = o.tono, oscuros = new Map<THREE.ShaderMaterial, THREE.Color>();
  const baja = (ob: THREE.Object3D) => { if (ob.userData.sinTinta || ob.userData.esTinta) return;
    const me = ob as THREE.Mesh; if (me.isMesh && !(ob as unknown as { isSprite?: boolean }).isSprite) lista.push(me); ob.children.forEach(baja); };
  baja(root);
  for (const me of lista) {
    const mt = (Array.isArray(me.material) ? me.material[0] : me.material) as THREE.Material & { isShaderMaterial?: boolean; isMeshBasicMaterial?: boolean };
    if (!mt || mt.transparent || mt.isShaderMaterial || mt.isMeshBasicMaterial || mt.side !== THREE.FrontSide || !me.visible) continue;
    if ((me as unknown as { isSkinnedMesh?: boolean }).isSkinnedMesh || (o.filtro && !o.filtro(me))) continue;
    normalesTinta(me.geometry);
    const pl = mt.clippingPlanes && mt.clippingPlanes.length ? mt.clippingPlanes : null;
    let osc: THREE.Color | null = null, clave = pl ? `p${idPlanos.get(pl) ?? (idPlanos.set(pl, idPlanos.size), idPlanos.size - 1)}` : "n";
    if (tono !== undefined) { const s = colorMedio(mt).convertLinearToSRGB().multiplyScalar(0.35); osc = new THREE.Color().setRGB(s.r, s.g, s.b, THREE.SRGBColorSpace); clave += `|${osc.getHexString()}`; }
    let m = mats.get(clave); if (!m) { m = matTinta(cfg, pl); if (osc) { m.uniforms.uColor = { value: TINTA.color.clone().lerp(osc, tono!) }; oscuros.set(m, osc); } mats.set(clave, m); }
    const mm = m, ac = () => { const k = oscuros.get(mm); if (k) (mm.uniforms.uColor.value as THREE.Color).copy(TINTA.color).lerp(k, tono!); };   // respeta el cambio de TINTA por hora
    const im = me as unknown as THREE.InstancedMesh;
    const c = im.isInstancedMesh ? (() => { const q = new THREE.InstancedMesh(me.geometry, m!, im.count); q.instanceMatrix = im.instanceMatrix; q.onBeforeRender = (r) => { q.count = im.count; r.getDrawingBufferSize(res); ac(); }; return q as THREE.Mesh; })() : new THREE.Mesh(me.geometry, m);
    if (!im.isInstancedMesh) c.onBeforeRender = (r) => { r.getDrawingBufferSize(res); ac(); };
    c.userData.esTinta = true; c.castShadow = false; c.receiveShadow = false; c.frustumCulled = me.frustumCulled; c.renderOrder = me.renderOrder; me.add(c); out.push(c);
  }
  return out;
};
