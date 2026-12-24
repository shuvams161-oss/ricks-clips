// «Piratas» — LAS TRES LUCES del decorado (DECORADOS_FICHA §0-§2): atardecer, noche y amanecer, con la forma de PREAJUSTES_PLAZA
// más los colores del mar y lo que leen los muñecos. Un solo sitio, tres luces; los cambios de luz del guion son mezclas (golpes 6 y 12).
//   const L = montarLuces(scene, gl);  await L.cargar(urls)  (dentro de delayRender);  cada fotograma:  const e = L.mezcla("atardecer", "noche", k)
//   e.principal = { dir, color, fuerza } y e.puntuales (lo añade ambiente.ts) → lo que lee el muñeco (muneco3 lo hará el agente de muñecos)
// ESCALA: los muñecos (muneco3) están en D (ancho de la cabeza). 1 D = ESCALA_D m (fijado el 6-dic, ver DECORADOS_FICHA §0).
import * as THREE from "three";
import { paleta, montarLuz, cieloDoble, cielo as cieloPintado, type Luz, type CieloDoble, type Preajuste } from "../../kit/luz";
import type { ColMar } from "../../kit/mar";

/** 1 D = 0,5 m: el muñeco de pie mide ~3,3 D sin gorro = 1,65 m; la cadera (1,21 D) queda a 0,6 m y la borda (0,78 m) le llega a la cintura, como en RC [0] */
export const ESCALA_D = 0.5;

export type Hora = "atardecer" | "noche" | "amanecer";
export type PreajustePI = Preajuste & { tinteCielo: string; cieloCol: string; sueloCol: string; mar: ColMar; expo: number;
  /** cielo PINTADO (kit/luz cielo: degradado + halo del sol + nubes doradas) en lugar del HDRI de fondo; el HDRI sigue dando la luz de entorno. pinta 0-1 = cuánto */
  pintado: { alto: string; hor: string; pinta: number; halo: number };
  /** lo que lee el muñeco: color de la sombra de contacto, fuerza y largo; color del lado iluminado y del lado en sombra (aplicarLuzSitio) */
  muneco: { sombra: string; fuerza: number; largo: number; color: string; ambiente: string } };

export const PREAJUSTES_PIRATAS: Record<Hora, PreajustePI> = {
  /** (8-dic, 2.ª vuelta de dirección de arte) TARDE LIMPIA como RC: sol blanco cálido a 32°, relleno claro, cielo azul limpio, mar turquesa; el atardecer queda
   *  como ACENTO (franja crema en el horizonte, nubes con vientre melocotón). Sin velo naranja: la niebla es azul pálido. Tono: Neutral (mundo.ts) */
  atardecer: { hdr: "piratas/cielos/kloppenheim_06_puresky_2k.hdr", luz: { sol: [0.646, 0.62, -0.747], fuerza: 3.5, relleno: 1.45, calido: "#fff0d6", blando: 1.6 },
    env: 0.3, fondo: 1.0, desenfoque: 0, niebla: [140, 1700], nieblaColor: "#cfe3f2", sombra: "#3a4e9a", satur: 0.14, tinteCielo: "#ffffff", cieloCol: "#dbe6fa", sueloCol: "#f3dcbc", expo: 1.0,
    mar: { cerca: "#0a93ac", lejos: "#22bcc6", cresta: "#5fe6e0", cielo: "#3aa4e4", horizonte: "#a6e6ea", espuma: "#ffffff", trazo: 1, brilloSol: 0.7, niebla: "#c4e6ee", nieblaD: [320, 2200], calido: 0.12 },
    muneco: { sombra: "#2e3a78", fuerza: 0.5, largo: 1.5, color: "#fff0e0", ambiente: "#b4c2e2" }, pintado: { alto: "#3a8ee4", hor: "#ffe4c2", pinta: 1, halo: 0.9 } },
  /** (8-dic) NOCHE LUMINOSA como RC: luna azul fuerte, relleno azul alto, cielo azul profundo, mar azul con reflejos; el barco se lee entero y nada es negro.
   *  La luz cálida sale de los faroles (charcos). Luna baja delante a la izquierda del plano de aspecto */
  noche: { hdr: "piratas/cielos/rogland_moonlit_night_2k.hdr", luz: { sol: [-0.918, 0.42, -0.313], fuerza: 1.15, relleno: 1.0, calido: "#86a2ff", blando: 2.2 },
    env: 0.25, fondo: 0.5, desenfoque: 0, niebla: [60, 900], nieblaColor: "#2c4a96", sombra: "#18264a", satur: 0.1, tinteCielo: "#cfdcff", cieloCol: "#4670ea", sueloCol: "#263c8c", expo: 1.0,
    mar: { cerca: "#1450a8", lejos: "#1f5cb4", cresta: "#3f8fe0", cielo: "#3566c4", horizonte: "#5c8ee0", espuma: "#d6e6ff", trazo: 0.9, brilloSol: 1.3, niebla: "#3a5eb0", nieblaD: [160, 1500], calido: 0.3 },
    muneco: { sombra: "#0a1026", fuerza: 0.55, largo: 1.0, color: "#c6d2f6", ambiente: "#7284c0" }, pintado: { alto: "#14267a", hor: "#4a7ad8", pinta: 1, halo: 0 } },
  /** amanecer: sol bajo crema-rosa limpio desde la IZQUIERDA del plano, cielo azul claro con el horizonte rosado como acento */
  amanecer: { hdr: "piratas/cielos/spruit_sunrise_2k.hdr", luz: { sol: [-0.188, 0.36, 0.976], fuerza: 3.6, relleno: 1.35, calido: "#ffe6cc", blando: 1.8 },
    env: 0.25, fondo: 1.0, desenfoque: 0, niebla: [120, 1400], nieblaColor: "#e4ecf6", sombra: "#43529e", satur: 0.3, tinteCielo: "#ffffff", cieloCol: "#dce6fa", sueloCol: "#f6e0d0", expo: 1.0,
    mar: { cerca: "#12a2b4", lejos: "#3cc8cc", cresta: "#7cf0e4", cielo: "#62b4ea", horizonte: "#c4ecee", espuma: "#ffffff", trazo: 1, brilloSol: 0.6, niebla: "#dcecf2", nieblaD: [260, 1800], calido: 0.15 },
    muneco: { sombra: "#2e335c", fuerza: 0.5, largo: 2.0, color: "#fff0e6", ambiente: "#b0bce0" }, pintado: { alto: "#4f9ae8", hor: "#ffd9cc", pinta: 1, halo: 0.8 } },
};

export type LuzPuntual = { pos: [number, number, number]; color: string; fuerza: number; alcance: number };
/** lo que expone el decorado a los muñecos en cada fotograma (el agente de muñecos lo pasa a muneco3) */
export type LuzMuneco = { principal: { dir: [number, number, number]; color: string; fuerza: number }; puntuales: LuzPuntual[]; sombra: string; sombraFuerza: number; sombraLargo: number;
  /** para aplicarLuzSitio de muneco3: color del lado iluminado y del lado en sombra */ color: string; ambiente: string };

/** degradado radial suave para halos (sol, faroles): blanco en el centro, cola larga */
export const texHalo = (() => { let t: THREE.CanvasTexture | null = null; return () => { if (t) return t; const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.1, "rgba(255,255,255,0.62)"); gr.addColorStop(0.3, "rgba(255,255,255,0.26)"); gr.addColorStop(0.6, "rgba(255,255,255,0.08)"); gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }; })();
const mezC = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;
const mezN = (a: number, b: number, k: number) => a + (b - a) * k;

export type Luces = { luz: Luz; cielo: CieloDoble | null; /** halo del sol (sigue a scene.userData.camara) */ halo: THREE.Sprite; cargar: (url: (h: Hora) => string) => Promise<void>;
  mezcla: (a: Hora, b: Hora, k: number) => { mar: ColMar; sol: THREE.Vector3; solCol: THREE.Color; muneco: LuzMuneco; expo: number } };

export const montarLuces = (scene: THREE.Scene, gl: THREE.WebGLRenderer): Luces => {
  const P = paleta("#efe2c4", "#1fb3bd", "#ffb050"), A0 = PREAJUSTES_PIRATAS.atardecer;
  const luz = montarLuz(scene, gl, P, { ...A0.luz, mapa: 4096, cieloCol: A0.cieloCol, sueloCol: A0.sueloCol });
  scene.fog = new THREE.Fog(new THREE.Color(A0.nieblaColor), A0.niebla[0], A0.niebla[1]);
  let urlDe: (h: Hora) => string = () => "";
  const PP = paleta("#efe2c4", "#1fb3bd", "#ffb050"); PP.cieloAlto = new THREE.Color(A0.pintado.alto); PP.horizonte = new THREE.Color(A0.pintado.hor);
  const pint = cieloPintado(scene, PP, luz.solDir, { halo: A0.pintado.halo }); pint.renderOrder = -9;
  const pm = pint.material as THREE.ShaderMaterial; pm.transparent = true;
  pm.fragmentShader = pm.fragmentShader.replace("gl_FragColor = vec4(c, 1.0); }", "gl_FragColor = vec4(c, uPinta); }")
    // degradado en tres tramos (horizonte → crema dorada → azul claro → azul de arriba): la mezcla directa naranja-azul salía gris rosado (prohibido)
    .replace("vec3 c = mix(uH, uA, pow(h, 0.45));", "vec3 cr = mix(vec3(1.0, 0.95, 0.84), uH * 1.1, uNoche), az = mix(vec3(0.50, 0.77, 0.99), mix(uH, uA, 0.5), uNoche); vec3 c = h < 0.03 ? mix(uH, cr, h / 0.03) : (h < 0.13 ? mix(cr, az, smoothstep(0.03, 0.13, h)) : mix(az, uA, pow((h - 0.13) / 0.87, 0.75)));")
    // nubes rosa-oro limpias (no gris azulado)
    .replace("vec3(0.62, 0.68, 0.82)", "vec3(0.98, 0.82, 0.72)").replace("vec3(1.05, 1.02, 0.98)", "vec3(1.0, 0.99, 0.96)").replace("uniform float uK;", "uniform float uK; uniform float uPinta; uniform float uNoche;")
    // de noche: nubes azul oscuro y finas (nada de rosa-oro)
    .replace("c = mix(c, nube, m * 0.9);", "c = mix(c, mix(nube, uA * 2.2 + 0.02, uNoche), m * 0.9 * (1.0 - 0.45 * uNoche));")
    // halo del sol más recogido y anaranjado (el ancho blanqueaba medio cielo a contraluz)
    .replace("vec3(1.0, 0.85, 0.6) * (0.45 * pow(s, 6.0) + 0.9 * pow(s, 48.0))", "vec3(1.0, 0.72, 0.42) * (0.2 * pow(s, 12.0) + 0.55 * pow(s, 120.0))"); pm.uniforms.uPinta = { value: 1 }; pm.uniforms.uNoche = { value: 0 }; pm.needsUpdate = true;
  const envs: Partial<Record<Hora, { env: THREE.Texture; az: number }>> = {};
  // halo del sol: sprite aditivo sin tono ni niebla (el muñeco no pasa por ningún compositor)
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHalo(), color: "#ffb060", blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, transparent: true }));
  halo.renderOrder = -8; halo.frustumCulled = false; scene.add(halo);
  const L: Luces = { luz, cielo: null, halo,
    cargar: async (url) => { urlDe = url; const hs = ["atardecer"] as Hora[];
      L.cielo = await cieloDoble(scene, gl, hs.map(url), { topeEnv: 3 });
      // (6-dic) luz de entorno PROPIA de cada hora (antes salía siempre la del atardecer): una PMREM por cielo, sin el disco del sol
      const { RGBELoader } = await import("three/examples/jsm/loaders/RGBELoader.js");
      for (const h of hs) { const t = await new RGBELoader().setDataType(THREE.FloatType).loadAsync(url(h)); const img = t.image as unknown as { data: Float32Array; width: number; height: number };
        let best = -1, bi = 0; for (let i = 0; i < img.width * img.height; i++) { const l = img.data[i * 4] + img.data[i * 4 + 1] + img.data[i * 4 + 2]; if (l > best) { best = l; bi = i; } }
        const d2 = new Float32Array(img.data.length); for (let i = 0; i < d2.length; i++) d2[i] = Math.min(img.data[i], 3);
        const sin = new THREE.DataTexture(d2, img.width, img.height, THREE.RGBAFormat, THREE.FloatType); sin.mapping = THREE.EquirectangularReflectionMapping; sin.flipY = t.flipY; sin.minFilter = sin.magFilter = THREE.LinearFilter; sin.needsUpdate = true;
        const pm = new THREE.PMREMGenerator(gl); envs[h] = { env: pm.fromEquirectangular(sin).texture, az: (((bi % img.width) + 0.5) / img.width - 0.5) * 2 * Math.PI }; pm.dispose(); sin.dispose(); t.dispose(); } },
    mezcla: (a, b, k) => {
      const A = PREAJUSTES_PIRATAS[a], B = PREAJUSTES_PIRATAS[b];
      const sol = new THREE.Vector3(...A.luz.sol).normalize().lerp(new THREE.Vector3(...B.luz.sol).normalize(), k).normalize();
      luz.mover(sol); luz.sol.color.set(mezC(A.luz.calido, B.luz.calido, k)); luz.sol.intensity = mezN(A.luz.fuerza, B.luz.fuerza, k);
      luz.cielo.color.set(mezC(A.cieloCol, B.cieloCol, k)); luz.cielo.groundColor.set(mezC(A.sueloCol, B.sueloCol, k)); luz.cielo.intensity = mezN(A.luz.relleno, B.luz.relleno, k);
      scene.environmentIntensity = mezN(A.env, B.env, k);
      const f = scene.fog as THREE.Fog; f.color.set(mezC(A.nieblaColor, B.nieblaColor, k)); f.near = mezN(A.niebla[0], B.niebla[0], k); f.far = mezN(A.niebla[1], B.niebla[1], k);
      if (L.cielo) {
        L.cielo.poner({ url: urlDe(a), solDir: new THREE.Vector3(...A.luz.sol), fondo: A.fondo, tinte: new THREE.Color(A.tinteCielo) },
          { url: urlDe(b), solDir: new THREE.Vector3(...B.luz.sol), fondo: B.fondo, tinte: new THREE.Color(B.tinteCielo) }, k); }
      { const h = k < 0.5 ? a : b, E = envs[h]; if (E) { scene.environment = E.env; const P = PREAJUSTES_PIRATAS[h].luz.sol; scene.environmentRotation.set(0, E.az - Math.atan2(P[2], P[0]), 0); } }
      { const cam = scene.userData.camara as THREE.Camera | undefined, hk = mezN(A.pintado.halo, B.pintado.halo, k), lo = 1 - Math.min(1, Math.max(0, (sol.y - 0.12) / 0.4));
        halo.visible = !!cam && hk > 0.05; if (cam) { halo.position.copy(cam.position).addScaledVector(sol, 700); halo.scale.setScalar(700 * 0.22); }
        (halo.material as THREE.SpriteMaterial).opacity = Math.min(1, 0.3 * hk * (0.5 + 0.5 * lo)); (halo.material as THREE.SpriteMaterial).color.set(mezC(A.luz.calido, B.luz.calido, k)); }
      PP.cieloAlto.set(mezC(A.pintado.alto, B.pintado.alto, k)); PP.horizonte.set(mezC(A.pintado.hor, B.pintado.hor, k)); pm.uniforms.uK.value = mezN(A.pintado.halo, B.pintado.halo, k);
      pm.uniforms.uPinta.value = mezN(A.pintado.pinta, B.pintado.pinta, k); pm.uniforms.uNoche.value = mezN(a === "noche" ? 1 : 0, b === "noche" ? 1 : 0, k); pint.visible = pm.uniforms.uPinta.value > 0.01;
      const ma = A.mar, mb = B.mar;
      const mar: ColMar = { cerca: mezC(ma.cerca, mb.cerca, k), lejos: mezC(ma.lejos, mb.lejos, k), cresta: mezC(ma.cresta, mb.cresta, k), cielo: mezC(ma.cielo, mb.cielo, k), horizonte: mezC(ma.horizonte, mb.horizonte, k),
        espuma: mezC(ma.espuma, mb.espuma, k), trazo: mezN(ma.trazo, mb.trazo, k), brilloSol: mezN(ma.brilloSol, mb.brilloSol, k), niebla: mezC(ma.niebla, mb.niebla, k), nieblaD: [mezN(ma.nieblaD[0], mb.nieblaD[0], k), mezN(ma.nieblaD[1], mb.nieblaD[1], k)], calido: mezN(ma.calido ?? 0, mb.calido ?? 0, k) };
      const solCol = luz.sol.color.clone();
      const muneco: LuzMuneco = { principal: { dir: [sol.x, sol.y, sol.z], color: `#${solCol.getHexString()}`, fuerza: luz.sol.intensity }, puntuales: [],
        sombra: mezC(A.muneco.sombra, B.muneco.sombra, k), sombraFuerza: mezN(A.muneco.fuerza, B.muneco.fuerza, k), sombraLargo: mezN(A.muneco.largo, B.muneco.largo, k), color: mezC(A.muneco.color, B.muneco.color, k), ambiente: mezC(A.muneco.ambiente, B.muneco.ambiente, k) };
      return { mar, sol, solCol, muneco, expo: mezN(A.expo, B.expo, k) };
    } };
  return L;
};
/** las urls de los tres cielos (staticFile) para L.cargar y para que la cúpula sepa cuál es cuál */
export const urlsCielo = (sf: (p: string) => string) => (h: Hora) => sf(PREAJUSTES_PIRATAS[h].hdr);
