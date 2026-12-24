// KIT · MAR (6-dic, Piratas; reutilizable en «puerto y mar», RUTA §7). Agua con oleaje, cielo reflejado, camino de sol o luna,
// trazos de ola PINTADOS como RicksClips (comas claras en la cresta y oscuras en el valle) sobre agua PBR, y espuma con máscaras
// (anillo alrededor de cascos y barriles, bigote de proa, estela). Todo en metros, y = 0 = mar en calma. Determinista por tiempo.
//   const mar = new Mar(root);  cada fotograma:  mar.pon(t, cam, { sol, solCol, ...COLMAR.atardecer })
//   mar.altura(x, z, t) = la misma ola que pinta el sombreador (para que floten barcos y barriles)
//   mar.espuma = [{ a: [x, z], b: [x, z], r, k }]  (cápsulas: casco = segmento proa-popa con r = media manga; barril = a = b)
import * as THREE from "three";

export type Ola = { ang: number; largo: number; alto: number; fase?: number };
/** olas largas (mueven la malla y los barcos): de mar de fondo tranquilo */
export const OLAS: Ola[] = [
  { ang: 0.35, largo: 23, alto: 0.2, fase: 0 }, { ang: -0.5, largo: 13.5, alto: 0.12, fase: 1.7 }, { ang: 1.2, largo: 8.2, alto: 0.07, fase: 4.1 }, { ang: -1.4, largo: 5.1, alto: 0.04, fase: 2.4 },
];
export type ColMar = { cerca: string; lejos: string; cresta: string; cielo: string; horizonte: string; espuma: string; trazo: number; brilloSol: number; niebla: string; nieblaD: [number, number];
  /** (6-dic) sol bajo: el mar hacia el sol se calienta (menos turquesa de día) y aparece el camino dorado pintado; 0 = nada */ calido?: number };
export type Espuma = { a: [number, number]; b: [number, number]; r: number; k?: number };
const MAXE = 8, MAXK = 4;

const VERT = /* glsl */ `
uniform float uT; uniform vec4 uOla[4]; uniform vec2 uCam, uDer;
varying vec3 vW; varying float vDist;
void main(){
  vec3 p = position; p.xz += uCam;
  float fade = 1.0 - smoothstep(120.0, 420.0, length(p.xz - uCam));
  float h = 0.0;
  for (int i = 0; i < 4; i++) { vec4 o = uOla[i]; vec2 d = vec2(cos(o.x), sin(o.x)); float k = 6.2831853 / o.y; h += o.z * sin(k * dot(d, p.xz - uDer) - sqrt(9.8 * k) * uT + o.w); }
  p.y = h * fade;
  vW = p; vDist = length(p.xz - uCam);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}`;
const FRAG = /* glsl */ `
uniform float uT; uniform vec4 uOla[4]; uniform vec3 uSol, uSolCol, uCerca, uLejos, uCresta, uCielo, uHor, uEsp, uNiebla; uniform float uTrazo, uBrillo, uCal; uniform vec2 uND;
uniform vec4 uE[${MAXE}]; uniform float uEk[${MAXE}]; uniform int uNE;
uniform vec2 uDer; uniform vec4 uK[${MAXK}]; uniform vec4 uKd[${MAXK}]; uniform int uNK;
varying vec3 vW; varying float vDist;
float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { v += a * ns(p); p = p * 2.07 + 3.1; a *= 0.5; } return v; }
// celdas de espuma: manchas grandes con agujeros redondos (burbujas)
float celdas(vec2 p){ vec2 i = floor(p), f = fract(p); float m = 9.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y); vec2 o = vec2(hs(i + g), hs(i + g + 7.3)); m = min(m, length(g + o - f)); } return m; }
float dSeg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0); return length(pa - ba * h); }
void main(){
  vec2 p = vW.xz; vec2 pw = p - uDer; float fade = 1.0 - smoothstep(120.0, 420.0, vDist);
  // normal: olas largas (analítica) + rizo fino que se apaga con la distancia antes de hacer dientes
  vec2 g = vec2(0.0);
  for (int i = 0; i < 4; i++) { vec4 o = uOla[i]; vec2 d = vec2(cos(o.x), sin(o.x)); float k = 6.2831853 / o.y; g += o.z * k * d * cos(k * dot(d, pw) - sqrt(9.8 * k) * uT + o.w); }
  g *= fade;
  float rz = 1.0 - smoothstep(25.0, 140.0, vDist);
  for (int i = 0; i < 6; i++) { float fi = float(i); float a = fi * 2.399 + 0.6; vec2 d = vec2(cos(a), sin(a)); float L = 0.55 + fi * 0.42; float k = 6.2831853 / L;
    g += 0.009 * k * d * cos(k * dot(d, pw) - sqrt(9.8 * k) * uT + fi * 1.3) * (0.35 + 0.65 * rz) * L * 0.6; }
  vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
  vec3 V = normalize(cameraPosition - vW);
  float cr = clamp(0.5 + 0.5 * (vW.y / 0.32), 0.0, 1.0);                 // 0 valle, 1 cresta
  vec3 base = mix(uCerca, uLejos, smoothstep(8.0, 260.0, vDist));
  // luz que atraviesa la cresta (turquesa claro hacia el sol)
  float tr = pow(max(dot(-V, -uSol) * 0.5 + 0.5, 0.0), 3.0) * cr * fade;
  base = mix(base, uCresta, 0.35 * cr + 0.4 * tr);
  float dif = 0.72 + 0.36 * max(dot(N, uSol), 0.0);
  vec3 c = base * dif;
  // cielo reflejado (fresnel)
  vec3 R = reflect(-V, N); R.y = abs(R.y);
  vec3 sky = mix(uHor, uCielo, pow(clamp(R.y, 0.0, 1.0), 0.55));
  float F = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
  c = mix(c, sky, clamp(F, 0.0, 0.16));
  // camino de sol o luna: destello estrecho + brillo ancho
  float sd = max(dot(R, uSol), 0.0);
  c += uSolCol * uBrillo * (2.2 * pow(sd, 900.0) + 0.16 * pow(sd, 60.0));
  // sol bajo (uCal): el agua que mira al sol toma su color y un camino dorado de trazos que baja del sol hacia la cámara
  if (uCal > 0.0) { vec2 vh = normalize(vW.xz - cameraPosition.xz), sh = normalize(uSol.xz + 1e-5); float az = max(dot(vh, sh), 0.0), bajo = 1.0 - smoothstep(0.15, 0.6, uSol.y);
    float cal = uCal * bajo * smoothstep(0.2, 0.97, az);
    c = mix(c, c * 0.7 + uSolCol * 0.2 + uHor * 0.05, cal * 0.4);
    float cam = pow(az, 260.0) * bajo * uCal; float gl = smoothstep(0.6, 0.95, cr + 0.35 * fbm(pw * vec2(0.9, 2.6) + uT * 0.15));
    c += uSolCol * uBrillo * cam * (0.06 + 0.55 * gl + 0.5 * pow(sd, 40.0)); }
  // trazos pintados de RicksClips: comas claras en la cresta y oscuras en el valle, alargadas a lo largo de la ola mayor
  // (7-dic) dos capas: cerca (comas de ~3 m) y lejos (3× más grandes, hasta 300 m); una de cada cuatro claras es cresta BLANCA de espuma, como RC
  vec2 d0 = vec2(cos(uOla[0].x), sin(uOla[0].x)), t0 = vec2(-d0.y, d0.x);
  for (int capa = 0; capa < 2; capa++) {
    float sc = capa == 0 ? 1.0 : 0.34;
    float tz = uTrazo * (capa == 0 ? 1.0 - smoothstep(25.0, 110.0, vDist) : smoothstep(30.0, 80.0, vDist) * (1.0 - smoothstep(180.0, 420.0, vDist)));
    if (tz <= 0.0) continue;
    vec2 q = vec2(dot(pw, t0) * 0.32, dot(pw, d0) * 1.25) * sc + vec2(fbm(pw * 0.21 * sc) * 2.0, 0.0) + float(capa) * 17.3;
    vec2 ci = floor(q); vec2 cf = fract(q) - 0.5; float rnd = hs(ci);
    vec2 off = vec2(hs(ci + 3.1) - 0.5, hs(ci + 5.7) - 0.5) * 0.45;
    vec2 e = (cf - off) * vec2(1.0, 4.2); e.y += 0.25 * e.x * e.x * 3.0;     // coma curvada
    float coma = 1.0 - smoothstep(0.16, 0.24, length(e) + 0.12 * abs(cf.x));
    float claro = coma * step(0.45, rnd) * smoothstep(0.38, 0.62, cr);
    float oscuro = coma * step(rnd, 0.38) * smoothstep(0.62, 0.36, cr);
    float blanco = claro * step(0.64, rnd) * (0.6 + 0.4 * sin(uT * 1.3 + rnd * 40.0));   // la cresta rompe y se va
    c = mix(c, uCresta * 1.35 + 0.08, claro * 0.85 * tz);
    c = mix(c, uEsp, clamp(blanco, 0.0, 1.0) * 0.95 * tz);
    c = mix(c, uCerca * 0.5, oscuro * 0.75 * tz);
  }
  // destellos del sol (o la luna) en el agua: chispas que se encienden y apagan en el camino de luz
  { vec2 sc3 = floor(pw * 2.2); float on = hs(sc3 + floor(uT * 7.0 + hs(sc3) * 7.0) * 1.37);
    float camino = pow(sd, 18.0) * (1.0 - smoothstep(20.0, 260.0, vDist));
    vec2 fc = fract(pw * 2.2) - 0.5; float pt = 1.0 - smoothstep(0.05, 0.2, length(fc));
    c += uSolCol * uBrillo * step(0.93, on) * pt * camino * 2.4; }
  float fo0 = smoothstep(uND.x, uND.y, vDist);
  // espuma: cápsulas (cascos, barril) con anillo, burbujas y estela; más espuma en la cresta
  float esp = 0.0;
  for (int i = 0; i < ${MAXE}; i++) { if (i >= uNE) break; vec4 e = uE[i]; float r = uEk[i];
    float d = dSeg(p, e.xy, e.zw) - r;
    float anillo = (1.0 - smoothstep(0.0, 0.55 + 0.25 * ns(p * 1.7 + uT), d)) * step(-0.4, d);
    esp = max(esp, anillo); }
  float cel = celdas(pw * 2.3 + vec2(uT * 0.05, 0.0)), cel2 = celdas(pw * 6.1 - vec2(0.0, uT * 0.08));
  float tex = smoothstep(0.15, 0.55, cel) * (0.55 + 0.45 * smoothstep(0.1, 0.4, cel2));
  float espCr = smoothstep(0.8, 1.0, cr) * smoothstep(0.5, 0.7, fbm(pw * 0.9 + uT * 0.1)) * fade * 0.9;
  // ESTELAS (7-dic): por casco, bigote de proa, brazos de la V que se abren y se borran, estela turbulenta tras la popa; el agua batida se aclara
  float wk = 0.0, agua = 0.0;
  float lejosT = smoothstep(35.0, 140.0, vDist), texW = mix(tex, 0.55 + 0.45 * smoothstep(0.35, 0.65, fbm(pw * 0.35)), lejosT);
  for (int i = 0; i < ${MAXK}; i++) { if (i >= uNK) break; vec4 k = uK[i], kd = uKd[i];
    float hL = kd.x, hB = kd.y, s = clamp(kd.z / 3.2, 0.0, 1.6), Lw = kd.w; if (s <= 0.01) continue;
    vec2 d = p - k.xy; float u = dot(d, k.zw), av = abs(dot(d, vec2(-k.w, k.z)));
    float du = hL - u; if (du < -0.15 * hL - 1.0 || du > Lw * 4.0 + 2.0 * hL) continue;
    float hw = hB * sqrt(clamp(1.0 - pow(clamp(u / hL, -1.0, 1.0), 2.0), 0.04, 1.0));     // media manga en u (casco en huso)
    // bigote de proa: banda que abraza la proa y se ensancha con la velocidad; colchón de espuma delante de la roda
    float bw = (0.35 + 0.15 * hB) * (0.6 + s) * (0.4 + 0.6 * smoothstep(-0.2 * hL, 0.9 * hL, u));
    float big = (1.0 - smoothstep(0.0, bw, av - hw)) * step(-0.3, av - hw) * smoothstep(-0.4 * hL, 0.6 * hL, u);
    float roda = (1.0 - smoothstep(0.0, 0.5 + 0.13 * hB, length(vec2(max(u - hL, 0.0), av)))) * step(0.85 * hL, u);
    // brazos de la V desde la proa: se abren a ~19° y se borran a lo largo de Lw
    float arm = abs(av - (0.25 * hB + 0.33 * du)), w = 0.2 + 0.045 * du + 0.08 * hB;
    float fA = exp(-du / Lw) * smoothstep(0.15 * hL, 0.6 * hL, du);
    float brazo = (1.0 - smoothstep(0.0, w, arm)) * fA * (0.55 + 0.45 * smoothstep(0.3, 0.7, fbm(pw * 0.6 + float(i) * 3.0)));
    // ondas de la V (crestas en diagonal dentro de los brazos), solo color
    float dentro = smoothstep(0.0, 0.6 * w, (0.25 * hB + 0.33 * du) - av) * fA;
    // estela turbulenta tras la popa
    float us = du - 2.0 * hL, ww = hB * 0.8 + 0.07 * max(us, 0.0);
    float turb = (1.0 - smoothstep(ww * 0.45, ww, av)) * exp(-max(us, 0.0) / (0.9 * Lw)) * smoothstep(-0.5 * hL, 0.0, us);
    // espuma en VETAS a lo largo del casco (no en lunares): celdas estiradas en los ejes de la proa, en coordenadas del agua (se van a popa)
    vec2 ql = vec2(dot(pw, k.zw) * 0.28, dot(pw, vec2(-k.w, k.z)) * 1.6);
    float tx = mix(smoothstep(0.1, 0.5, celdas(ql)) * (0.55 + 0.45 * smoothstep(0.08, 0.4, celdas(ql * 2.6 + 5.0))), 0.55 + 0.45 * smoothstep(0.35, 0.65, fbm(pw * 0.35)), lejosT);
    wk = max(wk, s * max(max(big * 1.2, roda), max(brazo, turb * 0.95)) * tx);
    agua = max(agua, s * max(turb, dentro * 0.5)); }
  c = mix(c, uCresta * 1.15 + 0.04, clamp(agua, 0.0, 1.0) * 0.35 * (1.0 - fo0));
  float E = clamp(esp * tex * 1.25 + espCr * tex + wk * 1.35, 0.0, 1.0);
  c = mix(c, uEsp * (0.75 + 0.35 * max(dot(N, uSol), 0.0)), E);
  // aire: lo lejano se funde con la niebla del cielo
  float fo = smoothstep(uND.x, uND.y, vDist);
  c = mix(c, uNiebla, fo);
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

const lin = (h: string) => new THREE.Color(h);

export class Mar {
  mesh: THREE.Mesh; mat: THREE.ShaderMaterial; espuma: Espuma[] = [];
  /** (7-dic) agua que fluye: desplazamiento del agua (m, [x, z]) en el tiempo t; las olas, la espuma y los trazos van con ella (movimiento relativo) */
  deriva: ((t: number) => [number, number]) | null = null;
  /** estelas de los cascos (piratas/marcha.ts estela): c centro, dir proa, L eslora, B manga, vel m/s respecto al agua */
  estelas: { c: [number, number]; dir: [number, number]; L: number; B: number; vel: number }[] = [];
  /** cabeceo y balance: ×balanceo sobre lo que dan las olas */
  balanceo = 1;
  constructor(parent: THREE.Object3D, private olas: Ola[] = OLAS, o: { anillos?: number; lados?: number; radio?: number } = {}) {
    // malla radial centrada en la cámara: densa cerca (anillos de ~0,25 m) y abierta hasta el horizonte
    const A = o.anillos ?? 260, S = o.lados ?? 256, R = o.radio ?? 3000, pos: number[] = [], idx: number[] = [];
    const rr = (i: number) => (i === 0 ? 0 : 0.25 * (Math.pow(R / 0.25, i / A)));
    for (let i = 0; i <= A; i++) for (let j = 0; j < S; j++) { const a = (j / S) * Math.PI * 2, r = rr(i); pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
    for (let i = 0; i < A; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + ((j + 1) % S), c = (i + 1) * S + j, d = (i + 1) * S + ((j + 1) % S); idx.push(a, c, b, b, c, d); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
    const U: Record<string, THREE.IUniform> = {
      uT: { value: 0 }, uCam: { value: new THREE.Vector2() }, uOla: { value: olas.slice(0, 4).map((w) => new THREE.Vector4(w.ang, w.largo, w.alto, w.fase ?? 0)) },
      uSol: { value: new THREE.Vector3(0, 1, 0) }, uSolCol: { value: new THREE.Color(1, 1, 1) }, uCerca: { value: new THREE.Color() }, uLejos: { value: new THREE.Color() }, uCresta: { value: new THREE.Color() },
      uCielo: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uEsp: { value: new THREE.Color() }, uNiebla: { value: new THREE.Color() }, uTrazo: { value: 1 }, uBrillo: { value: 1 }, uCal: { value: 0 }, uND: { value: new THREE.Vector2(200, 2000) },
      uE: { value: Array.from({ length: MAXE }, () => new THREE.Vector4()) }, uEk: { value: new Array(MAXE).fill(0) }, uNE: { value: 0 },
      uDer: { value: new THREE.Vector2() }, uK: { value: Array.from({ length: MAXK }, () => new THREE.Vector4()) }, uKd: { value: Array.from({ length: MAXK }, () => new THREE.Vector4()) }, uNK: { value: 0 },
    };
    this.mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat); this.mesh.frustumCulled = false; this.mesh.receiveShadow = false; this.mesh.renderOrder = -1;
    parent.add(this.mesh);
  }
  /** la ola en (x, z) en el tiempo t (s): la misma suma que el sombreador */
  altura(x: number, z: number, t: number) {
    const dr = this.deriva ? this.deriva(t) : [0, 0]; x -= dr[0]; z -= dr[1];
    let h = 0; for (const o of this.olas.slice(0, 4)) { const k = (Math.PI * 2) / o.largo; h += o.alto * Math.sin(k * (Math.cos(o.ang) * x + Math.sin(o.ang) * z) - Math.sqrt(9.8 * k) * t + (o.fase ?? 0)); } return h;
  }
  /** cabeceo y balance de un casco de eslora L y manga B centrado en (x, z) con rumbo ry: { y, rx, rz } */
  flotar(x: number, z: number, ry: number, L: number, B: number, t: number) {
    const c = Math.cos(ry), s = Math.sin(ry), h = (dx: number, dz: number) => this.altura(x + c * dx + s * dz, z - s * dx + c * dz, t);
    const proa = h(L / 2, 0), popa = h(-L / 2, 0), er = h(0, B / 2), ba = h(0, -B / 2);
    return { y: (proa + popa + er + ba) / 4, rz: this.balanceo * Math.atan2(proa - popa, L), rx: -this.balanceo * Math.atan2(er - ba, B) };
  }
  pon(t: number, cam: THREE.Camera, o: ColMar & { sol: THREE.Vector3; solCol: THREE.Color | string }) {
    const U = this.mat.uniforms; U.uT.value = t;
    U.uCam.value.set(Math.round(cam.position.x / 4) * 4, Math.round(cam.position.z / 4) * 4);
    U.uSol.value.copy(o.sol).normalize(); (U.uSolCol.value as THREE.Color).set(o.solCol as THREE.Color);
    (U.uCerca.value as THREE.Color).copy(lin(o.cerca)); (U.uLejos.value as THREE.Color).copy(lin(o.lejos)); (U.uCresta.value as THREE.Color).copy(lin(o.cresta));
    (U.uCielo.value as THREE.Color).copy(lin(o.cielo)); (U.uHor.value as THREE.Color).copy(lin(o.horizonte)); (U.uEsp.value as THREE.Color).copy(lin(o.espuma)); (U.uNiebla.value as THREE.Color).copy(lin(o.niebla));
    U.uTrazo.value = o.trazo; U.uBrillo.value = o.brilloSol; U.uCal.value = o.calido ?? 0; U.uND.value.set(...o.nieblaD);
    const dr = this.deriva ? this.deriva(t) : [0, 0]; U.uDer.value.set(dr[0], dr[1]);
    const K = this.estelas.slice(0, MAXK); U.uNK.value = K.length;
    K.forEach((k, i) => { (U.uK.value as THREE.Vector4[])[i].set(k.c[0], k.c[1], k.dir[0], k.dir[1]); (U.uKd.value as THREE.Vector4[])[i].set(k.L / 2, k.B / 2, k.vel, Math.max(6, k.L * 1.6)); });
    const E = this.espuma.slice(0, MAXE); U.uNE.value = E.length;
    E.forEach((e, i) => { (U.uE.value as THREE.Vector4[])[i].set(e.a[0], e.a[1], e.b[0], e.b[1]); (U.uEk.value as number[])[i] = e.r; });
  }
}
