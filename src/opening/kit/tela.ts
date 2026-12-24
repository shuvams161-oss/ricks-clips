// KIT · TELA (6-dic, Piratas): velas y banderas con viento. Cuatro esquinas en el plano XY local (z = vientre), dibujo en canvas
// (paños con costura, rizos, relinga y lo que se pinte encima), tejido de foto (normales de `rough_linen`) y onda de viento en el sombreador.
//   const v = tela({ esquinas: [[0,0],[6,0],[5.4,8],[0,7]], dibujo: dibujoVela({ ...}), vientre: 0.9 });  v.pon(t, sol, solCol, cam)
// Con el sol DETRÁS de la tela (visto desde la cámara) la tela brilla: luz que la atraviesa (las velas de RicksClips al atardecer).
import * as THREE from "three";
import { juegoPBR } from "./materiales";

export type Dibujo = (g: CanvasRenderingContext2D, W: number, H: number) => void;
export type Tela = THREE.Mesh & { pon: (t: number, sol: THREE.Vector3, solCol: THREE.Color, cam: THREE.Camera, fuerza?: number) => void };

/** vela de paños: crema con costuras verticales cada `pano` (fracción del ancho), tono distinto por paño, rizos, relinga y suciedad abajo */
export const dibujoVela = (o: { color?: string; costura?: string; panos?: number; rizos?: number[]; encima?: Dibujo; encimaAlfa?: number; /** jirones (vela rota): número de rotos transparentes */ rotos?: number } = {}): Dibujo => (g, W, H) => {
  const n = o.panos ?? 10, col = new THREE.Color(o.color ?? "#efe2c4");
  for (let i = 0; i < n; i++) { const k = 0.94 + 0.09 * Math.abs(Math.sin(i * 12.9898) * 1.7 % 1); const c = col.clone().multiplyScalar(k); g.fillStyle = `#${c.getHexString()}`; g.fillRect((i * W) / n, 0, W / n + 1, H); }
  // sombra suave de abajo y borde (suciedad de uso), sin manchas sucias
  const gr = g.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, "rgba(120,90,50,0.16)"); gr.addColorStop(0.25, "rgba(120,90,50,0)"); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.strokeStyle = o.costura ?? "rgba(150,120,80,0.55)"; g.lineWidth = Math.max(2, W / 400);
  for (let i = 1; i < n; i++) { const x = (i * W) / n; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); g.beginPath(); g.moveTo(x + 5, 0); g.lineTo(x + 5, H); g.stroke(); }
  for (const r of o.rizos ?? [0.2, 0.32]) { const y = H * (1 - r); g.strokeStyle = "rgba(150,120,80,0.6)"; g.lineWidth = W / 300; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
    g.fillStyle = "#c7a46a"; for (let x = W / 24; x < W; x += W / 12) { g.fillRect(x - 3, y - 2, 6, H / 30); } }
  // (7-dic) arrugas pintadas: pliegues blandos que salen de los puños (sombra a un lado y luz al otro) y un remiendo cosido
  for (let k = 0; k < 7; k++) { const h = (i: number) => { const v = Math.sin((k + 1) * 57.3 + i * 9.1) * 43758.5; return v - Math.floor(v); };
    const izq = k % 2 === 0, x0 = izq ? 0 : W, y0 = H * (k < 4 ? 1 : 0), x1 = W * (izq ? 0.25 + 0.5 * h(1) : 0.75 - 0.5 * h(1)), y1 = H * (k < 4 ? 0.85 - 0.6 * h(2) : 0.15 + 0.5 * h(2));
    for (const [dx, col] of [[0, "rgba(120,88,52,0.13)"], [W / 110, "rgba(255,250,235,0.2)"]] as const) { g.strokeStyle = col; g.lineWidth = W / 130; g.lineCap = "round"; g.beginPath(); g.moveTo(x0 + dx, y0);
      g.quadraticCurveTo((x0 + x1) / 2 + dx + W * 0.06 * (h(3) - 0.5), (y0 + y1) / 2 + H * 0.05, x1 + dx, y1); g.stroke(); } }
  { const px = W * 0.58, py = H * 0.52, pw = W * 0.11, ph = H * 0.07; g.fillStyle = "rgba(196,170,128,0.55)"; g.fillRect(px, py, pw, ph); g.strokeStyle = "rgba(120,88,52,0.7)"; g.lineWidth = Math.max(2, W / 350); g.setLineDash([W / 90, W / 120]); g.strokeRect(px, py, pw, ph); g.setLineDash([]); }
  if (o.encima) { g.save(); g.globalAlpha = o.encimaAlfa ?? 0.4; o.encima(g, W, H); g.restore(); }
  // rotos: desgarrones irregulares con el borde deshilachado (transparentes; el material usa alphaTest)
  for (let k = 0; k < (o.rotos ?? 0); k++) { const h = (i: number) => { const v = Math.sin((k + 1) * 91.7 + i * 12.3) * 43758.5; return v - Math.floor(v); };
    const cx = W * (0.15 + 0.7 * h(1)), cy = H * (0.1 + 0.6 * h(2)), rx = W * (0.08 + 0.12 * h(3)), ry = H * (0.12 + 0.25 * h(4));
    g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath();
    for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2, j = 0.55 + 0.45 * h(10 + i); const x = cx + Math.cos(a) * rx * j, y = cy + Math.sin(a) * ry * (0.6 + 0.4 * h(40 + i)) * (a > Math.PI ? 1.6 : 1); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
    g.closePath(); g.fill(); g.restore();
    g.strokeStyle = "rgba(150,115,70,0.9)"; g.lineWidth = W / 220; g.beginPath(); for (let i = 0; i < 18; i++) { const a = h(70 + i) * Math.PI * 2; g.moveTo(cx + Math.cos(a) * rx * 0.9, cy + Math.sin(a) * ry * 0.9); g.lineTo(cx + Math.cos(a) * rx * 1.15, cy + Math.sin(a) * ry * 1.3); } g.stroke(); }
  g.strokeStyle = "rgba(140,105,60,0.85)"; g.lineWidth = W / 90; g.strokeRect(0, 0, W, H);
};

/** tela con esquinas [abajo-izq, abajo-der, arriba-der, arriba-izq] (m, plano XY local). vientre = embolsado máx (m, +z), viento 0-1 = cuánto flamea */
export const tela = (o: { esquinas: [number, number][]; dibujo?: Dibujo; vientre?: number; viento?: number; seg?: [number, number]; px?: [number, number]; /** relinga: cabo cosido en el borde (da grosor), radio en m; 0 = sin */ relinga?: number; /** recorta lo transparente del dibujo (velas rotas) */ recorte?: boolean; caida?: number; lado?: THREE.Side }): Tela => {
  const [A, B, C, D] = o.esquinas, [nu, nv] = o.seg ?? [24, 24], pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv;
    const x0 = A[0] + (B[0] - A[0]) * u, y0 = A[1] + (B[1] - A[1]) * u, x1 = D[0] + (C[0] - D[0]) * u, y1 = D[1] + (C[1] - D[1]) * u;
    pos.push(x0 + (x1 - x0) * v, y0 + (y1 - y0) * v, 0); uv.push(u, v); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const ancho = Math.max(Math.hypot(B[0] - A[0], B[1] - A[1]), Math.hypot(C[0] - D[0], C[1] - D[1])), alto = Math.max(Math.hypot(D[0] - A[0], D[1] - A[1]), Math.hypot(C[0] - B[0], C[1] - B[1]));
  const [W, H] = o.px ?? [1024, Math.round(1024 * Math.min(2, alto / ancho))], cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d")!; (o.dibujo ?? dibujoVela())(g, W, H);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const J = juegoPBR("rough_linen"), nor = J.nor.clone(); nor.repeat.set(ancho / 0.6, alto / 0.6); nor.needsUpdate = true;
  const mat = new THREE.MeshStandardMaterial({ map, normalMap: nor, roughness: 0.92, alphaTest: o.recorte ? 0.5 : 0, side: o.lado ?? THREE.DoubleSide, shadowSide: THREE.DoubleSide });
  mat.normalScale.setScalar(0.15);   // (6-dic) tela lisa como RC: el tejido apenas se nota
  const U = { uT: { value: 0 }, uVi: { value: o.vientre ?? 0.6 }, uVt: { value: o.viento ?? 0.5 }, uW: { value: ancho }, uH: { value: alto }, uTrans: { value: new THREE.Color(0, 0, 0) }, uCaida: { value: o.caida ?? 0 } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = "uniform float uT, uVi, uVt, uW, uH, uCaida;\n" + sh.vertexShader
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
        float su = uv.x, sv = uv.y;   // PI ya es macro de three
        float ola = 1.0 + uVt * 0.07 * sin(uT * 1.6 + su * 4.0 + sv * 2.0);
        float fl = uVt * 0.05 * sin(uT * 8.5 - su * 14.0 + sv * 5.0) * pow(su, 3.0);
        float zz = uVi * sin(PI * su) * sin(PI * mix(0.15, 1.0, sv)) * ola + fl;
        float dzu = uVi * PI * cos(PI * su) * sin(PI * mix(0.15, 1.0, sv)) * ola + uVt * 0.05 * (-14.0 * cos(uT * 8.5 - su * 14.0 + sv * 5.0) * pow(su, 3.0));
        float dzv = uVi * PI * 0.85 * sin(PI * su) * cos(PI * mix(0.15, 1.0, sv)) * ola;
        objectNormal = normalize(vec3(-dzu / uW, -dzv / uH, 1.0));`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        transformed.z += zz; transformed.y -= uCaida * zz * 0.3;`);
    sh.fragmentShader = "uniform vec3 uTrans;\n" + sh.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        totalEmissiveRadiance += uTrans * diffuseColor.rgb;`);
  };
  mat.customProgramCacheKey = () => "tela";
  const m = new THREE.Mesh(geo, mat) as unknown as Tela; m.castShadow = true; m.receiveShadow = true;
  if (o.relinga) { // borde con la misma forma que el vientre (sin la onda del viento): izquierda, abajo (embolsado), derecha y arriba
    const vi = o.vientre ?? 0.6, P = (u: number, v: number) => { const x0 = A[0] + (B[0] - A[0]) * u, y0 = A[1] + (B[1] - A[1]) * u, x1 = D[0] + (C[0] - D[0]) * u, y1 = D[1] + (C[1] - D[1]) * u;
      return new THREE.Vector3(x0 + (x1 - x0) * v, y0 + (y1 - y0) * v, vi * Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.15 + 0.85 * v))); };
    const pts: THREE.Vector3[] = []; for (let i = 0; i <= 12; i++) pts.push(P(0, 1 - i / 12)); for (let i = 1; i <= 24; i++) pts.push(P(i / 24, 0)); for (let i = 1; i <= 12; i++) pts.push(P(1, i / 12)); for (let i = 1; i <= 23; i++) pts.push(P(1 - i / 24, 1));
    const rel = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 140, o.relinga, 6, true), new THREE.MeshStandardMaterial({ color: "#b8955f", roughness: 0.9 })); rel.castShadow = true; m.add(rel); }
  const n = new THREE.Vector3(), wp = new THREE.Vector3(), q = new THREE.Quaternion(), vc = new THREE.Vector3();
  m.pon = (t, sol, solCol, cam, fuerza = 0.5) => {
    U.uT.value = t;
    m.getWorldPosition(wp); m.getWorldQuaternion(q); n.set(0, 0, 1).applyQuaternion(q);
    const lc = Math.sign(n.dot(vc.copy(cam.position).sub(wp))), ls = n.dot(sol);
    // sol al otro lado de la tela que la cámara: la tela se enciende (más cuanto más de cara)
    const k = lc * ls < 0 ? Math.abs(ls) * fuerza : 0; U.uTrans.value.copy(solCol).multiplyScalar(k);
  };
  return m;
};
