import { type Contacto, huecoManoRegala, radioBarril } from "./contactos";
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, cancelRender, continueRender, delayRender, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import { Mar } from "../../kit/mar";
import { maderaPintada } from "../../kit/madera_pintada";
import { Emisor } from "../../kit/particulas";
import { construirMuneco, liberar, type Estilo3, type Entorno } from "../../kit/muneco3/construir";
import { aplicarLuzSitio, type LuzSitio } from "../../kit/muneco3/pintura";
import type { Pose3, V3 } from "../../kit/muneco3/esqueleto";
import { ESCALA_D, type Luces } from "./luces";
import { BALANDRA, NAVIO, barril, type Barco } from "./barco";
import { AmbientePI } from "./ambiente";
import { ondear } from "./bandera";
import { hacerObjeto, type ObjetoMano } from "./poses3";
import { camPI } from "./camara";
import { N_F, N_OUT, aEscena, FPS, LUZ, LUZ_MUNECO, NAVIO_POSE, BALANDRA_POSE, BANQUETA, ESCALON, apagadoFarol, A_BORDO } from "./plan";
import { montarMundo, type Mundo } from "./mundo";
import { fluye, sacudida, velPersecucion } from "./marcha";
import { Canonazos } from "./canonazo";
import { ColumnasAgua } from "./sitios";
import { TRAMO1 } from "./Piratas1";

/** elevación (grados) del sol que proyecta las sombras de los muñecos sobre la cubierta (Fable vuelta 2: 25-30°) */
const SOMBRA_ELEV = 30;
/** objetos sueltos que se montan una vez (ocultos; el tramo los enseña con E.ver). Los de la balandra cuelgan de su cubierta (m), los del navío de la suya. */
const crearObjetos = () => {
  const ron = barril({ rotulo: "RUM", alto: 0.75 });
  // boca abierta: fuera la tapa de arriba (la de esta copia), dentro madera oscura y el ron
  ron.traverse((o) => { const m = o as THREE.Mesh; const gp = (m.geometry as THREE.CylinderGeometry | undefined)?.parameters as { height?: number } | undefined;
    if (m.isMesh && gp?.height !== undefined && gp.height < 0.03 && m.position.y > 0) m.visible = false; });
  const inner = ron.children[0], H = 0.75, R = H * 0.34 * 0.86;
  const fondo = new THREE.Mesh(new THREE.CircleGeometry(R * 0.98, 28), new THREE.MeshStandardMaterial({ color: "#2a160b", roughness: 0.9, side: THREE.DoubleSide })); fondo.rotation.x = -Math.PI / 2; fondo.position.y = H / 2 - 0.12; inner.add(fondo);
  const liquido = new THREE.Mesh(new THREE.CircleGeometry(R * 0.97, 28), new THREE.MeshStandardMaterial({ color: "#b8610f", emissive: new THREE.Color("#7a3204"), emissiveIntensity: 0.35, roughness: 0.15, metalness: 0.1 }));
  liquido.rotation.x = -Math.PI / 2; liquido.position.y = H / 2 - 0.1; liquido.name = "liquido"; inner.add(liquido);
  // la jarra de un marinero enemigo (cuelga de la cubierta del navío)
  const jarra = new THREE.Group(), mJ = new THREE.MeshStandardMaterial({ color: "#8a5a32", roughness: 0.7 }), mA = new THREE.MeshStandardMaterial({ color: "#c9cdd4", roughness: 0.4, metalness: 0.5 });
  const vaso = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.15, 16), mJ); vaso.position.y = 0.075; jarra.add(vaso);
  for (const y of [0.025, 0.125]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.006, 6, 20).rotateX(Math.PI / 2), mA); r.position.y = y; jarra.add(r); }
  const asa = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.01, 6, 14, Math.PI), mJ); asa.rotation.z = -Math.PI / 2; asa.position.set(0.06, 0.075, 0); jarra.add(asa);
  const espuma = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#fff6e0", roughness: 0.9 })); espuma.position.y = 0.15; jarra.add(espuma);
  return { ron, jarra };
};
export type Objetos = ReturnType<typeof crearObjetos>;

/** muñeco puesto en un fotograma (lo que el auditor lee) */
export type Puesto = { q: string; pose: Pose3; en: "bal" | "nav"; dy: number; objetos: ObjetoMano[]; contactos?: Contacto[] };
/** ESCENA COMPARTIDA que recibe cada tramo en `pon(F, E)` */
export type EscenaPI = {
  F: number; /** segundos (emisores) */ t: number; cam: THREE.PerspectiveCamera; altoPx: number;
  root: THREE.Group; L: Luces; mar: Mar; barco: Barco; navio: Barco; amb: AmbientePI; o: Objetos;
  /** salida de Luces.mezcla del fotograma (colores del mar, sol, luz del muñeco) */ luz: ReturnType<Luces["mezcla"]>;
  /** pone un muñeco este fotograma (pose en D, en la cubierta de la balandra «bal» o del navío «nav»; dy = D sobre la tablazón, p. ej. la banqueta) */
  pon: (q: string, s: { pose: Pose3; estilo: Estilo3; objetos?: ObjetoMano[]; en?: "bal" | "nav"; dy?: number; /** apoyos de las manos (se miden y llevan mancha) */ contactos?: Contacto[] }) => void;
  /** mancha de contacto oscura (cubierta local m de «bal»/«nav»: punto, normal, diámetro, opacidad); el auditor no la tiene */
  mancha?: (en: "bal" | "nav", p: THREE.Vector3, n: THREE.Vector3, d: number, a: number, eje?: THREE.Vector3, ancho?: number) => void;
  /** enseña un objeto suelto este fotograma (sin esto, oculto) y lo devuelve para colocarlo */
  ver: <K extends keyof Objetos>(k: K) => Objetos[K];
  /** grupos de los muñecos (unidad D) en cada cubierta, para pasar puntos de mundo ↔ D */ grupo: { bal: THREE.Group; nav: THREE.Group };
  /** partículas: ron (gotas ámbar), agua (salpicadura blanca), humo, chispas. Cuelgan de root (mundo); las ráfagas se registran en `montar` */
  fx: { ron: Emisor; agua: Emisor; humo: Emisor; chispas: Emisor };
  /** columnas de agua de los cañonazos (kit de los decorados, sitios.ts): `disparo(t0, x, z, alto)` en `montar`; el armazón las pone cada fotograma */ columnas: ColumnasAgua;
  /** (7-dic) CAÑONAZOS completos (canonazo.ts): mecha, fogonazo, anillo de humo, bala en arco con estela, impacto, bandazo del casco.
   *  `E.canon.disparo(f0, origen, destino, opc)` en `montar`; el armazón los pone cada fotograma; `E.canon.retroceso(F, i)` para mover el cañón */ canon: Canonazos;
  /** registro (auditor): si existe, E.pon solo apunta y no construye */ registro: Puesto[] | null;
  /** (7-dic) factor de exposición del fotograma que puede pedir el tramo (noche más luminosa en el navío); vuelve a 1 cada fotograma */ expoK?: number;
};
export type Tramo = { id: string; ini: number; fin: number; montar?: (E: EscenaPI) => void; pon: (F: number, E: EscenaPI) => void;
  /** (T5-T8) capa 2D encima del lienzo en el fotograma F (catalejo, tiza, fundido): función pura de F */ capa?: (F: number, /** fotograma de SALIDA exacto (voz v2) */ o?: number) => React.ReactNode };
export const TRAMOS: Tramo[] = [TRAMO1];
export const tramoEn = (F: number) => TRAMOS.find((t) => F >= t.ini && F < t.fin + 1) ?? null;   // (7-dic) F fraccionario (voz v2) entre dos tramos: sigue en el anterior (antes: un fotograma SIN muñecos ni objetos, p. ej. salida 690 = F 723,6)

/** matriz de mundo de cada barco en el fotograma f (la misma que pone el armazón): para fuentes de partículas y puntos de mundo puros del fotograma */
export const matBalandra = (mar: Mar, f: number) => { const p = BALANDRA_POSE(f), fb = mar.flotar(p.pos[0], p.pos[2], p.ry, BALANDRA.eslora, BALANDRA.manga, 3 + f / FPS);
  return new THREE.Matrix4().compose(new THREE.Vector3(p.pos[0], fb.y - 0.05, p.pos[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(fb.rx + sacudida("bal", f), p.ry, fb.rz, "YXZ")), new THREE.Vector3(1, 1, 1)); };
/** igual que mundo.ts pon: el navío flota con el 60 % del oleaje */
export const matNavio = (mar: Mar, f: number) => { const p = NAVIO_POSE(f), fn = mar.flotar(p.pos[0], p.pos[2], p.ry, NAVIO.eslora, NAVIO.manga, 3 + f / FPS);
  return new THREE.Matrix4().compose(new THREE.Vector3(p.pos[0], fn.y * 0.6 - 0.1, p.pos[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(fn.rx * 0.4 + sacudida("nav", f), p.ry, fn.rz * 0.4, "YXZ")), new THREE.Vector3(1, 1, 1)); };
/** (7-dic) CÁMARA MONTADA EN EL CASCO: con el agua fluyendo (T1-T4 y T8, marcha.fluye), la cámara que va a bordo cabecea, balancea y sube con su barco
 *  (la balandra si está a < 9-13 m de su centro, el navío a < 32-40 m): la cubierta queda quieta en cuadro y se mueve el horizonte.
 *  En T5-T7 la referencia es el agua y no se monta. Función pura del fotograma (matBalandra / matNavio). */
export const montada = (mar: Mar, f: number, pos: V3, mira: V3) => {
  const P = new THREE.Vector3(...pos), Mi = new THREE.Vector3(...mira), up = new THREE.Vector3(0, 1, 0);
  if (!fluye(f) && !A_BORDO(f)) return { pos: P, mira: Mi, up };   // (T5-T8) A_BORDO: tomas a bordo con el agua de referencia
  const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const pb = BALANDRA_POSE(f), pn = NAVIO_POSE(f);
  const wB = 1 - ss(9, 13, Math.hypot(P.x - pb.pos[0], P.z - pb.pos[2])), wN = (1 - wB) * (1 - ss(32, 40, Math.hypot(P.x - pn.pos[0], P.z - pn.pos[2])));
  const reposo = (p: { pos: V3; ry: number }, y: number) => new THREE.Matrix4().compose(new THREE.Vector3(p.pos[0], y, p.pos[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, p.ry, 0)), new THREE.Vector3(1, 1, 1));
  const mueve = (Mc: THREE.Matrix4, Mr: THREE.Matrix4, w: number) => { if (w < 1e-3) return; const D = Mc.clone().multiply(Mr.clone().invert());
    P.lerp(P.clone().applyMatrix4(D), w); Mi.lerp(Mi.clone().applyMatrix4(D), w); up.lerp(up.clone().transformDirection(D), w).normalize(); };
  mueve(matBalandra(mar, f), reposo(pb, -0.05), wB); mueve(matNavio(mar, f), reposo(pn, -0.1), wN);
  return { pos: P, mira: Mi, up };
};
const q2 = (v: THREE.Vector3): V3 => { const n = v.clone().normalize(); const r = (x: number) => Math.round(x * 20) / 20; const w = new THREE.Vector3(r(n.x), r(n.y), r(n.z)).normalize(); return [w.x, w.y, w.z]; };
const mezC = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;

/** lo que el armazón añade al mundo de los decorados: la banqueta de tiro y el escalón del navío (+z local, hacia la balandra), en madera pintada (lo usa también el auditor) */
export function montarBanqueta(navio: Barco) {
  const mB = maderaPintada({ base: "#9a6a3e", ancho: 0.2, metros: 1.2 }), bq = new THREE.Mesh(new THREE.BoxGeometry(BANQUETA.x1 - BANQUETA.x0, BANQUETA.alto, BANQUETA.fondo), mB);
  bq.position.set((BANQUETA.x0 + BANQUETA.x1) / 2, BANQUETA.alto / 2, navio.mediaManga((BANQUETA.x0 + BANQUETA.x1) / 2) - 0.75 - BANQUETA.fondo / 2); bq.castShadow = bq.receiveShadow = true; navio.cubierta.add(bq);
  const e = new THREE.Mesh(new THREE.BoxGeometry(ESCALON.ancho, ESCALON.alto, ESCALON.fondo), maderaPintada({ base: "#7a4e2e", ancho: 0.15, metros: 0.8 }));
  e.position.set(ESCALON.x, BANQUETA.alto + ESCALON.alto / 2, ESCALON.z); e.castShadow = e.receiveShadow = true; navio.cubierta.add(e);
}

class EscenaShort {
  bodyTurn = 0;
  root: THREE.Group; E: EscenaPI; construidos: THREE.Object3D[] = []; vistos = new Set<string>(); private frustum = new THREE.Frustum(); 
  M: Mundo;
  constructor(scene: THREE.Scene, gl: THREE.WebGLRenderer) {
    // EL MUNDO lo monta el kit de los decorados (mundo.ts, DECORADOS_FICHA §10.2): luces, mar, balandra con su atrezo, navío, pilares, montañas, arrecife, partido, balsa y vela lejana
    const M = montarMundo(scene, gl, { navio: true, cubierta: true, arrecife: true, partido: true, balsa: true, velaLejana: true });
    this.M = M; this.root = M.root;
    const L = M.L, mar = M.mar, barco = M.barco, navio = M.navio!, amb = M.amb;
    montarBanqueta(navio);
    amb.fijarApagado(apagadoFarol, N_F);   // golpe 6: faroles que se apagan (plan.FAROLES_APAGA)
    const columnas = new ColumnasAgua(M.root), canon = new Canonazos(M.root);
    // grupos de muñecos (D) en cada cubierta
    const gB = new THREE.Group(), gN = new THREE.Group(); gB.scale.setScalar(ESCALA_D); gN.scale.setScalar(ESCALA_D); barco.cubierta.add(gB); navio.cubierta.add(gN);
    const o = crearObjetos(); for (const [n, x] of Object.entries(o)) { x.visible = false; (n === "jarra" ? navio.cubierta : barco.cubierta).add(x); }
    o.ron.traverse((x) => { if ((x as THREE.Mesh).isMesh) x.castShadow = true; });
    const fx = { ron: new Emisor(this.root, "salpicadura", { max: 500, def: { color: "#d98a1e", color2: "#a8520c", tam: [0.03, 0.014], vida: [0.35, 0.6] } }),
      agua: new Emisor(this.root, "salpicadura", { max: 900, def: { color: "#f4fbff", color2: "#cfe9f2", tam: [0.06, 0.025], vida: [0.5, 1.0] } }),
      humo: new Emisor(this.root, "humo", { max: 220, def: { color: "#ece7df", color2: "#9a9ca3", tam: [0.4, 3.2], vida: [1.6, 2.8], alfa: 0.55 } }),
      chispas: new Emisor(this.root, "chispas", { max: 200 }) };
    this.root.traverse((x) => { if ((x as THREE.Mesh).isMesh && !(x as THREE.Mesh).receiveShadow) (x as THREE.Mesh).receiveShadow = true; });
    const cam0 = new THREE.PerspectiveCamera();
    this.E = { F: 0, t: 0, cam: cam0, altoPx: 1920, root: this.root, L, mar, barco, navio, amb, o, fx, luz: L.mezcla("atardecer", "atardecer", 0), grupo: { bal: gB, nav: gN }, registro: null, columnas, canon,
      pon: (q, s) => this.ponMuneco(q, s), mancha: (en, p, n, d, a, eje, ancho) => this.mancha(en === "nav" ? this.E.navio : this.E.barco, p, n, d, a, eje, ancho), ver: (k) => { this.vistos.add(k as string); const x = o[k]; x.visible = true; return x; } };
    for (const t of TRAMOS) t.montar?.(this.E);
  }
  /** construye el muñeco del fotograma (si se ve) con la cámara y la luz del sitio en el espacio de su grupo */
  ponMuneco(q: string, s: { pose: Pose3; estilo: Estilo3; objetos?: ObjetoMano[]; en?: "bal" | "nav"; dy?: number; contactos?: Contacto[] }) {
    const E = this.E, en = s.en ?? "bal", dy = s.dy ?? 0;
    if (E.registro) { E.registro.push({ q, pose: s.pose, en, dy, objetos: s.objetos ?? [], contactos: s.contactos }); return; }
    const G = E.grupo[en], c = s.pose.cadera, w = G.localToWorld(new THREE.Vector3(c[0], c[1] + dy + 0.6, c[2]));
    if (!this.frustum.intersectsSphere(new THREE.Sphere(w, 1.6))) return;   // fuera de cuadro: no se construye
    const qi = G.getWorldQuaternion(new THREE.Quaternion()).invert(), camL = G.worldToLocal(E.cam.position.clone()); camL.y -= dy;
    const luzL = q2(E.luz.sol.clone().applyQuaternion(qi)), lm = E.luz.muneco, sitio = this.sitio(G, dy, w);
    // mancha de contacto: de día con tinte cálido del atardecer (revisión de Fable, arreglo 3), de noche la de la luz
    const lzM = LUZ(E.F), calida = (lzM.a === "noche" ? 0 : 1 - (lzM.b === "noche" ? lzM.k : 0));
    const ent: Entorno = { clothTurn: q === "capitan" ? this.bodyTurn * 1.4 : 0, cam: [camL.x, camL.y, camL.z], luz: luzL, sombra: mezC(lm.sombra, "#2e140b", calida), sombraFuerza: Math.max(lm.sombraFuerza ?? 0.45, 0.72 * calida), sombraLargo: 1, sitio }; // la sombra larga ya la proyecta el sol: aquí solo la mancha oscura bajo los pies
    const g = construirMuneco(s.pose, s.estilo, ent), cont = new THREE.Group(); cont.position.y = dy; cont.add(g); cont.userData.m = g;
    for (const ob of s.objetos ?? []) { const x = hacerObjeto(ob, luzL); aplicarLuzSitio(x, sitio); cont.add(x); }
    // sombra PROYECTADA en la cubierta (revisión de Fable 6-dic, arreglo 3): el cuerpo y lo que lleva la arrojan con el sol; la mancha de contacto (transparente) no
    // las tarjetas son de una cara: la pasada de sombra de three pinta la cara de atrás (shadowSide) y no las vería → DoubleSide
    cont.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh) return; const mt = Array.isArray(m.material) ? m.material[0] : m.material; m.castShadow = !mt.transparent; if (m.castShadow) mt.shadowSide = THREE.DoubleSide; });
    G.add(cont); this.construidos.push(cont);
    // SOMBRA DE CONTACTO de cada apoyo declarado (orden del 6-dic): la madera se oscurece bajo la mano (regala o duela del barril)
    for (const k of s.contactos ?? []) { const A = g.userData.art as { manoD: THREE.Vector3; manoI: THREE.Vector3 } | undefined; if (!A) continue;
      const B = en === "nav" ? E.navio : E.barco, h = (k.mano === "D" ? A.manoD : A.manoI).clone().add(new THREE.Vector3(0, dy, 0)).multiplyScalar(ESCALA_D);
      let p: THREE.Vector3, n: THREE.Vector3;
      let eje: THREE.Vector3 | undefined, ancho: number | undefined;
      if (k.sobre === "regala") { const r = huecoManoRegala(h, B, k.lado ?? 1); p = r.sobre; n = h.clone().sub(p).normalize(); eje = new THREE.Vector3(1, 0, 0); ancho = Math.min(0.11, B.o.regalaR * 1.1); }
      else { const ron = E.o.ron, ax = new THREE.Vector3(0, 1, 0).applyQuaternion(ron.quaternion), c = ron.position.clone().addScaledVector(ax, 0.375), v = h.clone().sub(c), t = v.dot(ax);
        n = v.addScaledVector(ax, -t).normalize(); p = c.clone().addScaledVector(ax, t).addScaledVector(n, radioBarril(t)); }
      this.mancha(B, p, n, 0.11, 0.5, eje, ancho); }
  }
  /** luz del sitio del muñeco: la de los decorados (e.muneco) con el naranja del atardecer en las caras (orden del 6-dic) según el peso del atardecer en LUZ */
  luzMuneco() { const { a, b, k } = LUZ(this.E.F), w = (a === "atardecer" ? 1 - k : 0) + (b === "atardecer" ? k : 0), m = this.E.luz.muneco;
    return { ...m, color: mezC(m.color, LUZ_MUNECO.atardecer.color, w), ambiente: mezC(m.ambiente, LUZ_MUNECO.atardecer.ambiente, w) }; }
  /** (7-dic, adenda 4: «la llama ilumina de verdad la cara y las manos») las luces puntuales de e.muneco (faroles vivos + las que añade el tramo: cerilla, brasa, vela, farol
   *  en la mano o en el barril; mundo, m) llegan AL MUÑECO: las 2 que más le dan en su sitio `w`. Solo de noche (peso de «noche» en LUZ): de día el aspecto no cambia. */
  sitio(_G: THREE.Group, _dy: number, w?: THREE.Vector3): LuzSitio { const m = this.luzMuneco(), { a, b, k } = LUZ(this.E.F), noche = (a === "noche" ? 1 - k : 0) + (b === "noche" ? k : 0);
    const da = (l: { pos: [number, number, number]; fuerza: number; alcance: number }) => { const r = w ? Math.hypot(l.pos[0] - w.x, l.pos[1] - w.y, l.pos[2] - w.z) : 0, t = Math.min(1, r / l.alcance), at = 1 - t * t * (3 - 2 * t); return l.fuerza * at * at; };
    const pl = noche > 0.02 && w ? (m.puntuales ?? []).map((l) => ({ l, v: da(l) })).filter((x) => x.v > 0.01).sort((x, y) => y.v - x.v).slice(0, 2).map((x) => ({ ...x.l, fuerza: x.l.fuerza * noche })) : [];
    return { color: m.color, ambiente: m.ambiente, puntuales: pl }; }
  private manchas: THREE.Mesh[] = []; private nManchas = 0; private texMancha: THREE.Texture | null = null;
  /** mancha oscura blanda sobre una superficie (cubierta local de B, m): p punto, n normal, d diámetro, a opacidad */
  mancha(B: Barco, p: THREE.Vector3, n: THREE.Vector3, d: number, a: number, eje?: THREE.Vector3, ancho?: number) {
    if (!this.texMancha) { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!, gr = x.createRadialGradient(32, 32, 2, 32, 32, 31);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.75)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); this.texMancha = new THREE.CanvasTexture(c); }
    let m = this.manchas[this.nManchas]; if (!m) { m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.texMancha, color: "#2a140a", transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 })); m.renderOrder = 2; this.manchas.push(m); }
    this.nManchas++; B.cubierta.add(m); m.position.copy(p).addScaledVector(n, 0.002);
    m.up.copy(eje ? eje.clone().transformDirection(B.cubierta.matrixWorld) : new THREE.Vector3(0, 1, 0)); m.lookAt(B.cubierta.localToWorld(p.clone().add(n))); m.scale.set(eje ? (ancho ?? d) : d, d, 1); (m.material as THREE.MeshBasicMaterial).opacity = a; m.visible = true;
  }
  posar(F: number, cam: THREE.PerspectiveCamera, altoPx: number, gl: THREE.WebGLRenderer) {
    const f = ((F % N_F) + N_F) % N_F, E = this.E, t = 3 + f / FPS;   // (7-dic) fraccionario: viene de aEscena (voz v2)
    E.F = f; E.t = f / FPS; E.cam = cam; E.altoPx = altoPx;
    // cámara del vídeo (mundo.pon la necesita ya puesta)
    const tm = camPI(f), rc = montada(E.mar, f, tm.pos, tm.mira); cam.position.copy(rc.pos); cam.up.copy(rc.up); cam.lookAt(rc.mira); cam.rotateZ(THREE.MathUtils.degToRad(tm.giro));
    cam.fov = tm.fov; cam.near = 0.05; cam.far = 2500; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.userData.ojo = tm.ojo ?? 0;
    this.frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    // el mundo del fotograma (barcos que flotan, luz por hora, mar, ambiente, sombras alrededor de la cámara)
    const lz = LUZ(f);
    E.luz = this.M.pon(f, cam, lz, { balandra: BALANDRA_POSE(f), navio: NAVIO_POSE(f), altoPx, vel: { bal: velPersecucion(f, BALANDRA_POSE), nav: velPersecucion(f, NAVIO_POSE) } }); gl.toneMappingExposure = E.luz.expo;
    // SOL QUE PROYECTA SOMBRA (Fable vuelta 2, arreglo 2): el sol que tiñe (e.sol: mar, cascos, caras) va rasante y tiraba las sombras
    // fuera de la cubierta; la luz direccional que proyecta sube a SOMBRA_ELEV con el mismo rumbo (caen hacia la cámara/de lado, ~2 alturas)
    // y baja su fuerza para que la cubierta iluminada no cambie de brillo (raíz: los lados al sol pierden poco)
    { const Lz = this.M.L.luz, d0 = Lz.solDir.clone(), el0 = Math.asin(THREE.MathUtils.clamp(d0.y, -1, 1)), elS = THREE.MathUtils.degToRad(SOMBRA_ELEV);
      if (el0 < elS) { const h = Math.hypot(d0.x, d0.z) || 1;
        Lz.mover(new THREE.Vector3((d0.x / h) * Math.cos(elS), Math.sin(elS), (d0.z / h) * Math.cos(elS)));
        Lz.sol.intensity *= Math.sqrt(Math.max(Math.sin(el0), 0.05) / Math.sin(elS)); Lz.ajustar(cam, 26, 14); } }
    // muñecos y objetos del fotograma anterior fuera
    for (const c of this.construidos) { c.parent?.remove(c); liberar(c.userData.m); }
    for (const m of this.manchas) { m.visible = false; m.parent?.remove(m); } this.nManchas = 0;
    this.construidos = []; this.vistos.clear(); for (const x of Object.values(E.o)) x.visible = false;
    E.expoK = 1; cam.userData.onda = null; tramoEn(f)?.pon(f, E); gl.toneMappingExposure = E.luz.expo * (E.expoK ?? 1);   // el tramo: muñecos, objetos, golpes del mundo (puede cambiar portas y la espuma del mar)
    // luz del sitio sobre los muñecos y sus objetos (mundo.luzSitio: color, ambiente y los 2 faroles más cercanos)
    const eM = { ...E.luz, muneco: this.luzMuneco() }; this.M.luzSitio(E.grupo.bal, eM); this.M.luzSitio(E.grupo.nav, eM);
    E.mar.pon(t, cam, { ...E.luz.mar, sol: E.luz.sol, solCol: E.luz.solCol });   // otra vez: con la espuma que haya puesto el tramo
    E.columnas.update(E.t, cam, altoPx, (x, z) => E.mar.altura(x, z, t)); E.canon.pon(f, cam, altoPx, (x, z) => E.mar.altura(x, z, t));
    for (const e of Object.values(E.fx)) e.update(E.t, cam, altoPx);
    ondear(this.root, f);
  }
}

// ---------------- ojo de pez: copia del lienzo pintado y barril (kit/lente FRAG_OJO) ----------------
const FRAG = /* glsl */ `uniform sampler2D tMapa; uniform float k; uniform vec2 res; uniform vec4 onda; varying vec2 vUv;
void main() { vec2 c = vUv - 0.5; c.x *= res.x / res.y; float r2 = dot(c, c); vec2 d = c * (1.0 + k * r2) / (1.0 + k * 0.32); d.x /= res.x / res.y; vec2 uv = d + 0.5;
  if (onda.w > 0.0) {   // (7-dic, haki) ANILLO DE CHOQUE: el aire se dobla en una banda alrededor del radio onda.z (centro onda.xy, en uv; radio en altos de cuadro) y el rojo se separa un poco
    vec2 q = vUv - onda.xy; q.x *= res.x / res.y; float r = length(q), b = exp(-pow((r - onda.z) / 0.045, 2.0)); vec2 n = q / max(r, 1e-4); n.x /= res.x / res.y;
    vec2 o1 = n * onda.w * b; gl_FragColor = vec4(texture2D(tMapa, uv - o1 * 1.5).r, texture2D(tMapa, uv - o1).g, texture2D(tMapa, uv - o1 * 0.7).b, 1.0); return; }
  gl_FragColor = texture2D(tMapa, uv); }`;
const VERT = /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
class PasadaOjo {
  escena = new THREE.Scene(); cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); tex: THREE.FramebufferTexture | null = null; mat: THREE.ShaderMaterial;
  constructor() { this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { tMapa: { value: null }, k: { value: 0 }, res: { value: new THREE.Vector2(1080, 1920) }, onda: { value: new THREE.Vector4(0.5, 0.5, 0, 0) } }, depthTest: false, depthWrite: false, toneMapped: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); m.frustumCulled = false; this.escena.add(m); }
  pintar(gl: THREE.WebGLRenderer, k: number, onda?: [number, number, number, number] | null) {
    const s = gl.getDrawingBufferSize(new THREE.Vector2());
    if (!this.tex || this.tex.image.width !== s.x || this.tex.image.height !== s.y) { this.tex?.dispose(); this.tex = new THREE.FramebufferTexture(s.x, s.y); this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter; }
    gl.copyFramebufferToTexture(this.tex); this.mat.uniforms.tMapa.value = this.tex; this.mat.uniforms.k.value = k; (this.mat.uniforms.onda.value as THREE.Vector4).set(...(onda ?? [0.5, 0.5, 0, 0])); (this.mat.uniforms.res.value as THREE.Vector2).copy(s);
    gl.render(this.escena, this.cam);
  }
}

type OpeningProps = {bodyTurn: number};
const Inner: React.FC<OpeningProps> = ({bodyTurn}) => {
  const F = aEscena((((useCurrentFrame()) % N_OUT) + N_OUT) % N_OUT);   // salida (voz v2) -> escena
  const { camera, scene, gl, advance } = useThree(), cam = camera as THREE.PerspectiveCamera;
  const esc = useMemo(() => new EscenaShort(scene, gl), [scene, gl]);
  const ojo = useMemo(() => new PasadaOjo(), []);
  const [h] = useState(() => delayRender("cielos y texturas"));
  useEffect(() => { (async () => { try { await esc.M.cargar(); } catch (e) { cancelRender(e as Error); return; }
    advance(performance.now()); requestAnimationFrame(() => { advance(performance.now()); continueRender(h); }); })(); }, [esc, h, advance]);
  esc.bodyTurn = bodyTurn;
  esc.posar(F, cam, gl.domElement.height, gl);
  useFrame(({ gl: r, scene: s, camera: c }) => { r.setRenderTarget(null); r.render(s, c); const k = (c.userData.ojo as number) ?? 0, on = c.userData.onda as [number, number, number, number] | null | undefined; if (k > 0.002 || on) ojo.pintar(r, k, on); }, 1);
  return null;   // el mundo ya cuelga de la escena (montarMundo)
};


export const Opening: React.FC<OpeningProps> = ({bodyTurn}) => (
    <AbsoluteFill style={{ backgroundColor: "#f2c99c" }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: true, stencil: false, powerPreference: "high-performance", preserveDrawingBuffer: true }} camera={{ fov: 90, near: 0.05, far: 2500 }}>
        <Inner bodyTurn={bodyTurn} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 50% 48%, rgba(0,0,0,0) 62%, rgba(16,18,22,0.15) 100%)", pointerEvents: "none" }} />
    </AbsoluteFill>
);
