// «Piratas» — EL MUNDO MONTADO (interfaz de los decorados para el armazón y la cámara; DECORADOS_FICHA §10).
//   const M = montarMundo(scene, gl, { navio: true, cubierta: true });        // una vez (useMemo)
//   await M.cargar();                                                          // dentro de delayRender (cielos + texturas)
//   cada fotograma (cámara ya colocada):  const e = M.pon(F, cam, { a: "atardecer", b: "noche", k }, { navio: { pos, ry } })
//   e.muneco → luz para muneco3 (aplicarLuzSitio con M.luzSitio(grupoMunecos, e)); M.anclas → puntos de la cubierta (m, local de la cubierta)
// Mundo en metros, y = 0 el mar. La balandra está en el origen con la proa hacia +x (estribor = +z). MAPA da dónde está cada cosa por tramo.
import * as THREE from "three";
import { staticFile } from "remotion";
import { baseTex, texturasListas } from "../../kit/materiales";
import { Mar } from "../../kit/mar";
import { Cuerdas, matCuerda } from "../../kit/cuerda";
import { aplicarLuzSitio } from "../../kit/muneco3/pintura";
import { montarLuces, urlsCielo, ESCALA_D, PREAJUSTES_PIRATAS, type Luces, type Hora } from "./luces";
import { construirBarco, BALANDRA, NAVIO, barril, cajaRotulo, balde, pilaBalas, saco, atacador, type Barco } from "./barco";
import { pilar, montanas } from "./rocas";
import { AmbientePI } from "./ambiente";
import { arrecife, buquePartido, balsaHoguera, cieloNoche, type Partido } from "./sitios";
import { deriva, estela, fluye, sacudida, BALANCEO, VEL } from "./marcha";
import { VidaMar } from "./vida_mar";
import { entintar, TINTA } from "../../kit/tinta";
import { DetalleCubierta } from "./detalle";
import { OlaProa } from "./proa";

type V3 = [number, number, number];
export type Pose = { pos: V3; ry: number };
// eje de referencia: el del plano de aspecto (cámara en la balandra mirando al navío)
const REF = new THREE.Vector3(5.7, 0, 1.45), DIR = new THREE.Vector3(-0.858, 0, -0.513).normalize(), LAT = new THREE.Vector3(-DIR.z, 0, DIR.x);
const enEje = (dist: number, off: number, y = 0): V3 => { const p = REF.clone().addScaledVector(DIR, dist).addScaledVector(LAT, off); return [p.x, y, p.z]; };

/** dónde está cada cosa (mundo, m). El navío de T1-T4 de costado a 118 m; en T5 lo mueve el plano (pasa junto al barril). */
export const MAPA = {
  balandra: { pos: [0, 0, 0], ry: 0 } as Pose,
  navio: { pos: [-92.4, 0, -64.2], ry: 1.03 } as Pose,
  arrecife: { pos: [-330, 0, 240], ry: 0.4 } as Pose,        // T7: rocas negras; el partido encima (T7-golpe 18)
  partido: { pos: [-304.2, 0, 229.1], ry: 0.4 + Math.PI / 2 } as Pose,    // sobre la línea de rocas (x local 28 del arrecife)
  balsa: { pos: [-92.4 + 300 * Math.cos(2.4), 0, -64.2 + 300 * Math.sin(2.4)], ry: 0 } as Pose,   // golpe 15: a 300 m de la proa del navío
  velaLejana: { pos: enEje(650, 90), ry: -0.6 } as Pose,
  arrecifeHorizonte: { pos: enEje(360, -50), ry: 1.2 } as Pose,   // T8: el arrecife (con el buque partido) en el horizonte del amanecer   // T8: «otra vela en el horizonte»
  pilares: [[230, -64, 36, 10, 6], [300, 92, 58, 15, 2], [360, -112, 50, 13, 1], [420, 30, 64, 16, 7], [470, -40, 44, 12, 8], [520, 160, 70, 17, 3], [600, -200, 58, 15, 4], [680, 250, 50, 13, 5], [760, -70, 74, 18, 9], [820, 120, 60, 15, 10],
    // detrás de la balandra y junto al arrecife (para los planos que miran al otro lado)
    [-260, -40, 54, 14, 11], [-330, 140, 66, 16, 12], [-420, -170, 48, 12, 13],
    // (7-dic) capa CERCANA, como RC: pilares grandes a 150-260 m detrás del navío y a los lados (fondo lleno en el gancho); derivan con el agua
    [150, -78, 78, 18, 21], [175, 62, 66, 16, 22], [205, -165, 96, 22, 23], [240, 135, 88, 20, 24], [265, -20, 112, 24, 25], [135, 170, 52, 13, 26]] as [number, number, number, number, number][],
};

export type OpcMundo = { /** rocas del arrecife a 360 m en el eje del plano (amanecer de T8) */ arrecifeHorizonte?: boolean; navio?: boolean; cubierta?: boolean; partido?: boolean; arrecife?: boolean; balsa?: boolean; velaLejana?: boolean; gaviotas?: number; zonaGaviotas?: { c: V3; r: number } };
export type Mundo = ReturnType<typeof montarMundo>;

export const montarMundo = (scene: THREE.Scene, gl: THREE.WebGLRenderer, o: OpcMundo = {}) => {
  baseTex(staticFile("piratas/tex/"));
  gl.toneMapping = THREE.NeutralToneMapping;   // (8-dic) Neutral: los colores pintados salen como se pintan (ACES los apagaba y agrisaba)
  gl.toneMappingExposure = 1.0; gl.localClippingEnabled = true;
  const root = new THREE.Group(), L: Luces = montarLuces(scene, gl), mar = new Mar(root), noche = cieloNoche(); scene.add(noche);
  // (7-dic) el agua fluye contra el rumbo (marcha.ts): las olas, la espuma y los trazos van con ella; los cascos cabecean y balancean más
  mar.deriva = (t) => [deriva((t - 3) * 30), 0]; mar.balanceo = BALANCEO;
  const vida = new VidaMar(root);
  const barco = construirBarco(BALANDRA); root.add(barco.g); barco.costado.forEach((m) => { m.castShadow = false; });
  let navio: Barco | null = null; if (o.navio) { navio = construirBarco(NAVIO); root.add(navio.g); navio.portas(() => 0.85); }
  const fondo: { o: THREE.Object3D; x: number }[] = [];   // lo que deriva con el agua (pilares y montañas): su x de partida
  for (const [dist, off, H, R, sem] of MAPA.pilares) { const cerca = sem >= 21, tinte = cerca ? "#dcc0a6" : undefined;   // la capa cercana: más clara (aire) y en grupos irregulares
    const p = pilar({ alto: H, radio: R, semilla: sem, tinte, ...(cerca ? { estratos: 0.2, grietas: 40 } : {}) }); p.position.set(...enEje(dist, off)); p.rotation.y = sem; root.add(p); fondo.push({ o: p, x: p.position.x });
    if (cerca) { p.scale.set(1, 1, 0.72); const q = pilar({ alto: H * (0.5 + 0.2 * ((sem * 7) % 3) / 2), radio: R * 0.68, semilla: sem + 40, tinte, estratos: 0.2, grietas: 40 }); q.position.set(R * 1.05, 0, R * 0.4 * (sem % 2 ? 1 : -1)); q.scale.set(1, 1, 1.3); p.add(q); } }
  const montes: THREE.Mesh[] = [];
  for (const [dist, off, W, H, sem, col] of [[1500, -250, 1400, 150, 1, "#9fb3d6"], [1750, 350, 1800, 210, 2, "#b3c2de"], [-1600, 0, 2200, 180, 3, "#a9bad8"]] as const) {
    const m = montanas({ ancho: W, alto: H, semilla: sem, color: col, bruma: "#dcebf6" }); montes.push(m); m.position.set(...enEje(dist, off, -2)); m.rotation.y = Math.atan2(-DIR.x, -DIR.z) + (dist < 0 ? Math.PI : 0); root.add(m); fondo.push({ o: m, x: m.position.x }); }
  // atrezo de la cubierta (local de la cubierta: y = 0 la tablazón)
  const C = barco.cubierta;
  if (o.cubierta !== false) { const pon = (ob: THREE.Object3D, x: number, z: number, ry = 0) => { ob.position.set(x, 0, z); ob.rotation.y = ry; C.add(ob); return ob; };
    pon(barril({ rotulo: "RUM", alto: 0.75 }), 3.9, -0.45, -0.8); pon(barril({ rotulo: "WATER" }), 4.15, -1.35, -2.0); pon(barril({ rotulo: "PORK", color: "#b97a38" }), 4.95, -0.15, -2.6);
    const sobre = barril({ rotulo: "POWDER", alto: 0.7, color: "#a86a32" }); sobre.position.set(4.15, 0.9, -1.35); sobre.rotation.set(0, -2.2, 0); C.add(sobre);
    pon(cajaRotulo("SHOT"), -0.3, 1.45, 0.25); pon(cajaRotulo("BISCUIT", 0.7, 0.5, 0.5), -0.25, 1.4, 0.1).position.y = 0.6; pon(balde(), 2.55, 1.55); pon(pilaBalas(3), -1.45, -1.55); pon(pilaBalas(3), 1.55, -1.65);
    // (8-dic, 2.ª vuelta) más atrezo con carácter pegado a las amuradas (RC: 3-5 objetos en primer término en cada encuadre): caja, sacos, barrilete tumbado, balde y atacador
    pon(cajaRotulo("LIMES", 0.62, 0.46, 0.5), 4.4, 1.52, 0.12); pon(saco(0.9), -1.02, 1.68, Math.PI); pon(saco(0.8), -1.0, 1.7, Math.PI + 0.2).position.y = 0.25; pon(saco(0.95), 3.68, 1.68, 0.1);
    { const k = barril({ rotulo: "RUM", alto: 0.62 }); k.rotation.set(0, 0, Math.PI / 2); k.position.set(0.9, 0.21, -1.64); C.add(k);
      for (const dz of [-0.2, 0.2]) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.09), new THREE.MeshStandardMaterial({ color: "#9a6232", roughness: 0.9 })); c.castShadow = true; c.position.set(0.59, 0.035, -1.64 + dz); C.add(c); } }
    pon(balde(), 2.42, -1.62); { const a = atacador(1.7); a.position.set(-0.15, 0.07, -1.82); a.rotation.set(0, 0, -Math.PI / 2); C.add(a); }   // tumbado al pie de la amurada de babor
    const Cd = new Cuerdas(); Cd.aduja([2.85, 0, 0.8], 0.42, 7, 0.02); Cd.aduja([5.0, 0, 0.95], 0.33, 6, 0.018); Cd.aduja([-2.2, 0, 1.0], 0.36, 6, 0.018); C.add(Cd.malla(matCuerda("#c9a46a"))); }
  const detalle = o.cubierta !== false ? new DetalleCubierta(barco, root) : null;
  let partido: Partido | null = null, rocas: ReturnType<typeof arrecife> | null = null, balsa: ReturnType<typeof balsaHoguera> | null = null, lejana: Barco | null = null;
  if (o.arrecife || o.partido) { rocas = arrecife({ semilla: 2 }); rocas.position.set(...MAPA.arrecife.pos); rocas.rotation.y = MAPA.arrecife.ry; root.add(rocas); }
  if (o.partido) { partido = buquePartido(); partido.position.set(...MAPA.partido.pos); partido.rotation.y = MAPA.partido.ry; root.add(partido); }
  if (o.arrecifeHorizonte) { const ah = arrecife({ semilla: 5 }); ah.scale.set(3, 2.2, 3); ah.position.set(...MAPA.arrecifeHorizonte.pos); ah.rotation.y = MAPA.arrecifeHorizonte.ry; root.add(ah); }
  if (o.balsa) { balsa = balsaHoguera(); balsa.position.set(...MAPA.balsa.pos); root.add(balsa); }
  if (o.velaLejana) { lejana = construirBarco(BALANDRA); lejana.g.scale.setScalar(1.6); lejana.g.position.set(...MAPA.velaLejana.pos); lejana.g.rotation.y = MAPA.velaLejana.ry; root.add(lejana.g); }
  const zg = o.zonaGaviotas ?? (() => { const c = REF.clone().addScaledVector(DIR, 26); return { c: [c.x, 7.5, c.z] as V3, r: 7 }; })();
  const amb = new AmbientePI(barco, root, { gaviotas: o.gaviotas ?? 7, zonaGaviotas: zg });
  const ambN = navio ? new AmbientePI(navio, root, { gaviotas: 0, luces: false }) : null;
  root.traverse((ob) => { if ((ob as THREE.Mesh).isMesh && !(ob as THREE.Mesh).receiveShadow) (ob as THREE.Mesh).receiveShadow = true; });
  const proas = { bal: new OlaProa(barco), nav: navio ? new OlaProa(navio) : null, lej: lejana ? new OlaProa(lejana) : null };
  // (7-dic, dirección de arte) LÍNEA de tinta en el decorado, como RC: cerca gruesa, lejos fina (kit/tinta.ts)
  entintar(barco.g, { grosor: 0.02, min: 3.2, max: 7 }); if (navio) entintar(navio.g, { grosor: 0.11, min: 2.6, max: 6 });
  fondo.forEach((q) => { if (!montes.includes(q.o as THREE.Mesh)) entintar(q.o, { grosor: 0.5, min: 2.2, max: 4.5 }); });
  for (const q of [partido, rocas, balsa]) if (q) entintar(q, { grosor: 0.09, min: 2.6, max: 6 });
  scene.add(root);

  // anclas de la cubierta de la balandra (m, local de barco.cubierta: y = 0 tablazón, x a proa, z a estribor)
  const xS = (s: number) => -BALANDRA.eslora / 2 + s * BALANDRA.eslora, gros = 0.12;
  const anclas = {
    /** punto encima de la regala en x (lado 1 estribor, -1 babor; los cañones y el navío están a babor) */
    borda: (x: number, lado: 1 | -1): V3 => [x, BALANDRA.borda + 0.04, lado * (barco.mediaManga(x) - gros * 0.5)],
    timon: { rueda: [xS(0.07) + 0.38, 1.0, 0] as V3, piloto: [xS(0.07) + 0.95, 0, 0] as V3 },
    faroles: (BALANDRA.faroles ?? []).map(([x, y, z]) => [x, y - BALANDRA.puntal, z] as V3),
    cocina: { puerta: [xS(0.25) - 0.97, 0, 0] as V3, salida: [xS(0.25) - 1.6, 0, 0] as V3, chimenea: [xS(0.25) + 0.45, 3.0, 0.5] as V3 },
    barril: [3.9, 0, -0.45] as V3,
    canones: (BALANDRA.canones ?? []).map((c) => { const x = xS(c.s); return [x, 0, c.lado * (barco.mediaManga(x) - gros - 0.55)] as V3; }),
    palo: [xS(0.45), 0, 0] as V3, cofa: [xS(0.45), 10.2, 0] as V3,
  };

  const ce = (b: Barco, Lb: number, Bb: number, sc = 1) => { const a = new THREE.Vector3(-Lb / 2, 0, 0).applyMatrix4(b.g.matrixWorld), c = new THREE.Vector3((Lb / 2) * 0.92, 0, 0).applyMatrix4(b.g.matrixWorld); return { a: [a.x, a.z] as [number, number], b: [c.x, c.z] as [number, number], r: Bb * 0.42 * sc }; };
  const loc = (g: THREE.Object3D, e: { a: [number, number]; b: [number, number]; r: number }) => { const a = new THREE.Vector3(e.a[0], 0, e.a[1]).applyMatrix4(g.matrixWorld), b = new THREE.Vector3(e.b[0], 0, e.b[1]).applyMatrix4(g.matrixWorld); return { a: [a.x, a.z] as [number, number], b: [b.x, b.z] as [number, number], r: e.r }; };

  return { root, L, mar, barco, navio, partido, rocas, balsa, lejana, amb, ambN, noche, anclas, vida,
    cargar: async () => { await L.cargar(urlsCielo(staticFile)); await texturasListas(); },
    /** coloca todo en el fotograma F con la cámara ya puesta; devuelve la mezcla de luz (e.muneco para los muñecos) */
    pon: (F: number, cam: THREE.PerspectiveCamera, h: { a: Hora; b?: Hora; k?: number }, x: { balandra?: Pose; navio?: Pose; ron?: number; altoPx?: number;
      /** (7-dic) velocidad de cada casco respecto al agua (m/s; marcha.velPersecucion o velCasco). Sin dar: VEL mientras el agua fluye, 0 si no */ vel?: { bal?: number; nav?: number } } = {}) => {
      const t = 3 + F / 30, altoPx = x.altoPx ?? gl.domElement.height, e = L.mezcla(h.a, h.b ?? h.a, h.k ?? 0);
      const kN = (h.a === "noche" ? 1 - (h.k ?? 0) : 0) + (h.b === "noche" ? (h.k ?? 0) : 0);
      const pb = x.balandra ?? MAPA.balandra, fb = mar.flotar(pb.pos[0], pb.pos[2], pb.ry, BALANDRA.eslora, BALANDRA.manga, t);
      barco.g.position.set(pb.pos[0], fb.y - 0.05, pb.pos[2]); barco.g.rotation.set(fb.rx + sacudida("bal", F), pb.ry, fb.rz, "YXZ");
      if (navio) { const pn = x.navio ?? MAPA.navio, fn = mar.flotar(pn.pos[0], pn.pos[2], pn.ry, NAVIO.eslora, NAVIO.manga, t); navio.g.position.set(pn.pos[0], fn.y * 0.6 - 0.1, pn.pos[2]); navio.g.rotation.set(fn.rx * 0.4 + sacudida("nav", F), pn.ry, fn.rz * 0.4, "YXZ"); }
      if (lejana) { const fl = mar.flotar(MAPA.velaLejana.pos[0], MAPA.velaLejana.pos[2], MAPA.velaLejana.ry, 15, 4.6, t); lejana.g.position.y = fl.y; }
      // el fondo deriva con el agua (pilares y montañas; las nubes, en vida)
      { const dx = deriva(F); for (const q of fondo) q.o.position.x = q.x + dx; }
      root.updateMatrixWorld(true);
      L.luz.ajustar(cam, 26, 14); scene.userData.camara = cam;
      const esp = [ce(barco, BALANDRA.eslora, BALANDRA.manga)]; if (navio) esp.push(ce(navio, NAVIO.eslora, NAVIO.manga));
      if (partido) esp.push(...partido.espuma.map((q) => loc(partido!, q))); if (rocas) esp.push(...rocas.espuma.map((q) => loc(rocas!, q)));
      mar.espuma = esp.slice(0, 8);
      { const v0 = fluye(F) ? VEL : 0, pn = x.navio ?? MAPA.navio; mar.estelas = [estela(pb, BALANDRA.eslora, BALANDRA.manga, x.vel?.bal ?? v0)];
        if (navio) mar.estelas.push(estela(pn, NAVIO.eslora, NAVIO.manga, x.vel?.nav ?? v0));
        if (lejana) mar.estelas.push(estela(MAPA.velaLejana, 15 * 1.6, 4.6 * 1.6, v0 * 0.8));
        const cr = new THREE.Color(e.mar.cresta).lerp(new THREE.Color(e.mar.cerca), 0.35), es = new THREE.Color(e.mar.espuma);
        if (kN > 0) { cr.multiplyScalar(1 - 0.35 * kN); es.multiplyScalar(1 - 0.45 * kN); }
        proas.bal.pon(t, x.vel?.bal ?? v0, cr, es); proas.nav?.pon(t, x.vel?.nav ?? v0, cr, es); proas.lej?.pon(t, v0 * 0.8, cr, es); }
      mar.pon(t, cam, { ...e.mar, sol: e.sol, solCol: e.solCol });
      barco.tic(t, e.sol, e.solCol, cam); navio?.tic(t, e.sol, e.solCol, cam); lejana?.tic(t, e.sol, e.solCol, cam);
      amb.pon(F + 90, cam, altoPx, e, kN > 0.5 ? 0 : 1); ambN?.pon(F + 90, cam, altoPx, { muneco: { ...e.muneco, puntuales: [] } }, 0);
      // de noche el navío es silueta con las portas y la galería encendidas (emisivo, sin luces vivas) y faroles con halo grande
      if (navio) { for (const q of (navio.g.userData.luzNoche ?? []) as { m: THREE.MeshStandardMaterial; dia: number; noche: number; col?: string; c0?: THREE.Color }[]) {
          q.c0 ??= q.m.emissive.clone(); q.m.emissiveIntensity = q.dia + (q.noche - q.dia) * kN; if (q.col) q.m.emissive.copy(q.c0).lerp(new THREE.Color(q.col), kN); }
        ambN?.halos.forEach((hs) => { hs.scale.setScalar(2.0 + 5.0 * kN); (hs.material as THREE.SpriteMaterial).opacity = 0.3 + 0.45 * kN; }); }
      partido?.pon(t, cam, altoPx, x.ron ?? 0); balsa?.pon(t, cam, altoPx);
      noche.pon(cam, new THREE.Vector3(...PREAJUSTES_PIRATAS.noche.luz.sol), kN);
      detalle?.pon(F, cam, altoPx, { sol: e.sol, solCol: e.solCol, kN });
      TINTA.color.set("#24120a").lerp(new THREE.Color("#070b1e"), kN);
      { const kA0 = (h.a === "amanecer" ? 1 - (h.k ?? 0) : 0) + (h.b === "amanecer" ? (h.k ?? 0) : 0); vida.pon(F, cam, altoPx, { kN, kA: kA0, bal: barco.g, nav: navio?.g }); }
      { const kA = (h.a === "amanecer" ? 1 - (h.k ?? 0) : 0) + (h.b === "amanecer" ? (h.k ?? 0) : 0), tm = new THREE.Color("#ffffff").lerp(new THREE.Color("#3d5aa8"), kN).lerp(new THREE.Color("#fff1e4"), kA);
        montes.forEach((m) => (m.material as THREE.MeshBasicMaterial).color.copy(tm)); }
      return e;
    },
    /** luz del sitio en un grupo de muñecos (escala ESCALA_D): color, sombra y los 2 faroles más cercanos, en D */
    luzSitio: (munecos: THREE.Object3D, e: ReturnType<Luces["mezcla"]>) => {
      const pts = e.muneco.puntuales.map((q) => { const p = munecos.worldToLocal(new THREE.Vector3(...q.pos)); return { pos: [p.x, p.y, p.z] as V3, color: q.color, fuerza: q.fuerza, alcance: q.alcance / ESCALA_D, d: p.length() }; })
        .sort((a, b) => a.d - b.d).slice(0, 2).map(({ d: _d, ...q }) => q);
      aplicarLuzSitio(munecos, { color: e.muneco.color, ambiente: e.muneco.ambiente, puntuales: pts }); },
  };
};
