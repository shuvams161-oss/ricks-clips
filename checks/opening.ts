/* eslint-disable @typescript-eslint/no-explicit-any */
import "./dom";

import * as THREE from "three";
import { type Barco } from "../src/opening/videos/piratas/barco";
import { montarMundo } from "../src/opening/videos/piratas/mundo";
import { ESCALA_D } from "../src/opening/videos/piratas/luces";
import { art } from "../src/opening/videos/piratas/anim3";
import { camPI } from "../src/opening/videos/piratas/camara";
import { aEscena, BANQUETA, ESCALON, BAL } from "../src/opening/videos/piratas/plan";
import { montarBanqueta, matBalandra, matNavio, montada, TRAMOS, type EscenaPI, type Puesto } from "../src/opening/videos/piratas/PiratasShort";
import { barrilEn } from "../src/opening/videos/piratas/Piratas1";
import { HUECO_MAX, MORDIDA_MAX, AIRE_BARRIL, distBarril, huecoBarrilRegala, huecoManoBarril, huecoManoRegala } from "../src/opening/videos/piratas/contactos";

const F0 = 0, F1 = 149;
// el MISMO mundo que pinta el armazón (mundo.ts con su atrezo) + la banqueta; el renderizador es de mentira (no se pinta nada)
const glN: any = new Proxy({ domElement: { height: 1920 } }, { get: (t: any, k) => (k in t ? t[k] : () => glN), set: () => true });
const MW = montarMundo(new THREE.Scene(), glN, { navio: true, cubierta: true });
const root = MW.root, mar = MW.mar, barco = MW.barco, navio = MW.navio!; montarBanqueta(navio);
const gB = new THREE.Group(), gN = new THREE.Group(); gB.scale.setScalar(ESCALA_D); gN.scale.setScalar(ESCALA_D); barco.cubierta.add(gB); navio.cubierta.add(gN);

// ---- cajas del atrezo en el espacio de cada cubierta (m), pieza a pieza (mallas pequeñas; lo grande —velas, jarcia— no se pisa) ----
type Caja = { n: string; b: THREE.Box3 };
const GRANDES: string[] = [];
/** (7-dic) mallas de > 3 m (tubos de los cañones fundidos en una, etc.): se parten en ISLAS (trozos conexos) y cada isla da su caja, con el mismo filtro que las piezas sueltas.
 *  Islas que son cabos en diagonal o paños (caja mucho mayor que su contenido) no cuentan: se exige que la isla sea compacta (≤ 1,6 m en planta). */
function islas(m: THREE.Mesh, M: THREE.Matrix4): THREE.Box3[] { const g = m.geometry, P = g.attributes.position, n = P.count, par = new Int32Array(n).map((_, i) => i);
  const raiz = (i: number): number => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; }, une = (a: number, b: number) => { a = raiz(a); b = raiz(b); if (a !== b) par[a] = b; };
  const h = new Map<string, number>(); for (let i = 0; i < n; i++) { const k = `${Math.round(P.getX(i) * 2000)},${Math.round(P.getY(i) * 2000)},${Math.round(P.getZ(i) * 2000)}`, j = h.get(k); if (j === undefined) h.set(k, i); else une(i, j); }
  const I = g.index; const nt = (I ? I.count : n) / 3; for (let t = 0; t < nt; t++) { const a = I ? I.getX(3 * t) : 3 * t, b = I ? I.getX(3 * t + 1) : 3 * t + 1, c = I ? I.getX(3 * t + 2) : 3 * t + 2; une(a, b); une(b, c); }
  const cj = new Map<number, THREE.Box3>(), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { const r = raiz(i); let b = cj.get(r); if (!b) cj.set(r, (b = new THREE.Box3())); b.expandByPoint(v.fromBufferAttribute(P, i).applyMatrix4(M)); }
  return [...cj.values()].filter((b) => { const s = b.getSize(new THREE.Vector3()); return !(b.max.y < 0.1 || b.min.y > 2.6 || Math.max(s.x, s.z) > 1.6 || (s.x < 0.02 && s.z < 0.02) || s.x * s.y * s.z < 1e-5); }); }
function cajas(B: Barco, sin: Set<THREE.Object3D>): Caja[] { const L: Caja[] = [], inv = new THREE.Matrix4(); root.updateMatrixWorld(true); inv.copy(B.cubierta.matrixWorld).invert();
  B.g.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh || sin.has(x) || B.costado.includes(m)) return; let p: THREE.Object3D | null = x; while (p) { if (sin.has(p)) return; p = p.parent; }
    if ((m.material as THREE.Material).transparent) return; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox!.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    const s = b.getSize(new THREE.Vector3()); if (b.max.y < 0.1 || b.min.y > 2.6 || (s.x < 0.02 && s.z < 0.02)) return;   // la tablazón, lo alto (velas, cofa) y los cabos finos no cuentan
    if (Math.max(s.x, s.z) > 3) { GRANDES.push(`${m.name || m.parent?.name || "?"} ${s.x.toFixed(1)}x${s.y.toFixed(1)}x${s.z.toFixed(1)} y ${b.min.y.toFixed(2)}..${b.max.y.toFixed(2)} v ${m.geometry.attributes.position.count}`);
      for (const ib of islas(m, new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld))) L.push({ n: `${m.name || m.parent?.name || "malla grande"}#isla@${ib.getCenter(new THREE.Vector3()).toArray().map((v) => v.toFixed(1)).join(",")}`, b: ib }); return; }
    L.push({ n: m.name || (m.parent?.name ?? "") || `pieza@${b.getCenter(new THREE.Vector3()).toArray().map((v) => v.toFixed(1)).join(",")}`, b }); }); return L; }
const sinB = new Set<THREE.Object3D>([gB]), sinN = new Set<THREE.Object3D>([gN]);
const CB = cajas(barco, sinB), CN = cajas(navio, sinN);
// el mástil va en una malla con la botavara (> 3 m): se añade a mano (r 0,16 m, de la tablazón a la cofa)
CB.push({ n: "mástil", b: new THREE.Box3(new THREE.Vector3(BAL.mastilX - 0.16, 0, -0.16), new THREE.Vector3(BAL.mastilX + 0.16, 2.6, 0.16)) });
// las cajas de la banqueta y el escalón del navío: son SUELO para quien va en ellas (dy) y se comprueban aparte
const esSueloNav = (c: Caja) => Math.abs(c.b.max.y - BANQUETA.alto) < 0.02 && c.b.max.x - c.b.min.x > 10 || Math.abs(c.b.max.y - BANQUETA.alto - ESCALON.alto) < 0.02 && c.b.max.x - c.b.min.x < 0.5;
const CNo = CN.filter((c) => !esSueloNav(c));

// ---- borda: cara interior a la altura y (m, cubierta local), por sección del casco ----
function bordaZ(B: Barco, x: number, y: number, lado: number): number { root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(B.cubierta.matrixWorld).invert();
  const s = B.seccion(x, 24).map((p) => p.clone().applyMatrix4(B.g.matrixWorld).applyMatrix4(inv)).filter((p) => p.z * lado > 0).sort((a, c) => c.y - a.y);
  const gros = B.o.eslora > 30 ? 0.35 : 0.12;
  for (let i = 0; i < s.length - 1; i++) if (y <= s[i].y && y >= s[i + 1].y) { const u = (y - s[i + 1].y) / (s[i].y - s[i + 1].y); return Math.abs(s[i + 1].z + u * (s[i].z - s[i + 1].z)) - gros * 0.5; }
  return y > (s[0]?.y ?? 0) ? Infinity : Math.abs(s[s.length - 1]?.z ?? 0) - gros * 0.5; }   // por encima de la regala: libre
const tapaY = (B: Barco, x: number) => { const inv = new THREE.Matrix4().copy(B.cubierta.matrixWorld).invert(); return Math.max(...B.seccion(x, 24).map((p) => p.clone().applyMatrix4(B.g.matrixWorld).applyMatrix4(inv).y)); };

const cam = new THREE.PerspectiveCamera(50, 1080 / 1920, 0.05, 2500), fxN: any = new Proxy({}, { get: () => () => fxN });
const registro: Puesto[] = [];
const E: EscenaPI = { F: 0, t: 0, cam, altoPx: 1920, root, L: null as any, mar, barco, navio, amb: null as any, o: { ron: new THREE.Group(), jarra: new THREE.Group() } as any,
  fx: { ron: fxN, agua: fxN, humo: fxN, chispas: fxN }, columnas: fxN, canon: fxN, luz: { sol: new THREE.Vector3(0.4, 0.5, 0.3).normalize(), muneco: { puntuales: [] } } as any,
  grupo: { bal: gB, nav: gN }, registro, pon: () => {}, ver: (k) => { const x = (E.o as any)[k]; x.visible = true; return x; } };
E.pon = (q, s) => { registro.push({ q, pose: s.pose, en: s.en ?? "bal", dy: s.dy ?? 0, objetos: s.objetos ?? [], contactos: s.contactos }); };
for (const t of TRAMOS) t.montar?.(E);
/** (7-dic) PIES QUE PATINAN: un pie apoyado (tobillo a ras de suelo en dos fotogramas seguidos) no puede moverse > 4 mm/f */
const piesAntes = new Map<string, { F: number; D: number[]; I: number[] }>(); let pasosPie = 0, peorPatin = 0;
const ENC = ((globalThis as any).process.env.ENC ?? "").split(",").filter(Boolean).map(Number);
const RITMO = !!(globalThis as any).process.env.RITMO, TOPE_CAB = 0.1, TOPE_MANO = 0.24;   // D/f: cabeza RC pico 0,05-0,10 (ANIMACION_RC §2.3); mano: 1,5 D en ≥ 10 f con frenada
const ritAntes = new Map<string, { F: number; cab: THREE.Vector3; mD: THREE.Vector3; mI: THREE.Vector3 }>(), ritAb = new Map<string, { q: string; n: string; f0: number; f1: number; max: number }>(), ritmo: { q: string; n: string; f0: number; f1: number; max: number }[] = [], ritHist = new Map<string, number[]>(); let ritN = 0;
type Caso = { quien: string; contra: string; f0: number; f1: number; max: number; det: string };
const casos: Caso[] = [], abiertos = new Map<string, Caso>();
const apunta = (quien: string, contra: string, F: number, d: number, det: string) => { const k = `${quien}|${contra}`, c = abiertos.get(k);
  if (c && c.f1 >= F - 2) { c.f1 = F; if (d > c.max) { c.max = d; c.det = `f${F} ${det}`; } } else { const n = { quien, contra, f0: F, f1: F, max: d, det: `f${F} ${det}` }; abiertos.set(k, n); casos.push(n); } };
let vistos = 0;
const DIAG = ((globalThis as any).process.env.DIAG ?? "").split(",").filter(Boolean).map(Number);
type Medida = { quien: string; que: string; f0: number; f1: number; peor: number; n: number };
const contactos: Medida[] = [], abiertosC = new Map<string, Medida>(); let medidos = 0;
/** apunta un apoyo cuyo hueco pasa de HUECO_MAX o se mete más de MORDIDA_MAX (o el punto de apoyo cae fuera de la pieza) */
const medir = (quien: string, que: string, F: number, hueco: number, fuera: boolean) => { medidos++; if (hueco <= HUECO_MAX && hueco >= -MORDIDA_MAX && !fuera) return;
  const k = `${quien}|${que}`, c = abiertosC.get(k), v = fuera ? 9 : hueco;
  if (c && c.f1 >= F - 1) { c.f1 = F; c.n++; if (Math.abs(v) > Math.abs(c.peor)) c.peor = v; } else { const n = { quien, que, f0: F, f1: F, peor: v, n: 1 }; abiertosC.set(k, n); contactos.push(n); } };
const HUELGO = 0.05, n2 = (v: number) => v.toFixed(2);
const meteCaja = (b: THREE.Box3, p: THREE.Vector3, r: number) => { const q = p.clone().clamp(b.min, b.max), d = q.distanceTo(p); return d > 0 ? r - d : r + Math.min(p.x - b.min.x, b.max.x - p.x, p.y - b.min.y, b.max.y - p.y, p.z - b.min.z, b.max.z - p.z); };
// autoprueba: un punto en el centro de cada pieza tiene que salir «dentro» (si no, el auditor está ciego)
const ciegas = [...CB, ...CNo].filter((c) => meteCaja(c.b, c.b.getCenter(new THREE.Vector3()), 0.05) <= 0.05).length;

for (let frame = F0; frame <= F1; frame++) {
  const F = aEscena(frame);
  const tr = TRAMOS.find(t => F >= t.ini && F < t.fin + 1);
  if (!tr) throw new Error("Missing direction at frame " + frame);
  matBalandra(mar, F).decompose(barco.g.position, barco.g.quaternion, barco.g.scale); matNavio(mar, F).decompose(navio.g.position, navio.g.quaternion, navio.g.scale); root.updateMatrixWorld(true);
  const tm = camPI(F), mo = montada(mar, F, tm.pos, tm.mira); cam.position.copy(mo.pos); cam.up.copy(mo.up); cam.lookAt(mo.mira);   /* (7-dic) la cámara va MONTADA en el casco, como en el render */ cam.rotateZ(THREE.MathUtils.degToRad(tm.giro)); cam.fov = tm.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  E.F = F; E.t = F / 30; registro.length = 0; (E.o as any).ron.visible = false;
  tr.pon(F, E);
  const cuerpos: { q: string; en: string; cad: THREE.Vector3; cab: THREE.Vector3 }[] = [];
  const partes = new Map<string, { en: string; pts: [string, THREE.Vector3, number][] }>();
  const vistosF = new Map<string, { a: ReturnType<typeof art>; m: (v: THREE.Vector3 | number[]) => THREE.Vector3; suelo: (x: THREE.Vector3) => number }>();
  for (const p of registro) { const B = p.en === "nav" ? navio : barco, G = p.en === "nav" ? gN : gB, S = ESCALA_D, dyM = p.dy * S;
    const camL = G.worldToLocal(cam.position.clone()); const a = art(p.pose, [camL.x - p.pose.cadera[0], camL.y - p.dy - p.pose.cadera[1], camL.z - p.pose.cadera[2]]);
    const m = (v: THREE.Vector3 | number[]) => { const w = Array.isArray(v) ? new THREE.Vector3(v[0], v[1], v[2]) : v.clone(); return new THREE.Vector3(w.x * S, w.y * S + dyM, w.z * S); };   // D → m de la cubierta
    const cad = m(p.pose.cadera), cab = m(a.cabeza), pecho = m(a.espina(0.55).p);
    // ¿en cuadro?
    const vis = [cad, cab].some((x) => { const n = B.cubierta.localToWorld(x.clone()).project(cam); return n.z < 1 && Math.abs(n.x) < 1.1 && Math.abs(n.y) < 1.1; });
    if (!vis) continue;
    cuerpos.push({ q: p.q, en: p.en, cad, cab }); vistos++;
    vistosF.set(p.q, { a, m, suelo: (x: THREE.Vector3) => { if (p.en !== "nav" || p.dy <= 0) return 0; let su = x.x >= BANQUETA.x0 && x.x <= BANQUETA.x1 ? BANQUETA.alto : 0;
      if (Math.abs(x.x - ESCALON.x) <= ESCALON.ancho / 2 && Math.abs(x.z - ESCALON.z) <= ESCALON.fondo / 2 + 0.03) su = BANQUETA.alto + ESCALON.alto; return su; } });
    const puntos: [string, THREE.Vector3, number][] = [["cadera", cad, 0.18], ["pecho", pecho, 0.18], ["cabeza", cab, 0.25], ["rodD", m(a.rodillaD), 0.07], ["rodI", m(a.rodillaI), 0.07],
      ["pieD", m(a.tobilloD), 0.06], ["pieI", m(a.tobilloI), 0.06], ["manoD", m(a.manoD), 0.05], ["manoI", m(a.manoI), 0.05], ["codoD", m(a.codoD), 0.04], ["codoI", m(a.codoI), 0.04]];
    partes.set(p.q, { en: p.en, pts: puntos });
    // atrezo (la mano con apoyo declarado en este fotograma no cuenta: se mide aparte)
    for (const c of p.en === "nav" ? CNo : CB) for (const [n, x, r] of puntos) { const d = meteCaja(c.b, x, r); if (d > HUELGO) apunta(p.q, c.n, F, d, `${n} (${n2(x.x)},${n2(x.y)},${n2(x.z)})`); }
    // borda (por dentro, con su caída)
    for (const [n, x, r] of puntos) { if (x.y > tapaY(B, x.x) + 0.05) continue; const lim = bordaZ(B, x.x, x.y, Math.sign(x.z) || 1), d = Math.abs(x.z) + r - lim; if (d > HUELGO) apunta(p.q, "borda", F, d, `${n} (${n2(x.x)},${n2(x.y)},${n2(x.z)}) cara interior z ${n2(lim)}`); }
    // suelo: pies sobre la cubierta, la banqueta o el escalón (nada en el aire ni hundido > 4 cm)
    for (const pie of [p.pose.pieD, p.pose.pieI]) { if (!pie) continue; const x = m(pie.p as number[]); let suelo = 0;
      if (p.en === "nav" && p.dy > 0) { const enBq = x.x >= BANQUETA.x0 && x.x <= BANQUETA.x1; suelo = enBq ? BANQUETA.alto : 0;
        if (Math.abs(x.x - ESCALON.x) <= ESCALON.ancho / 2 && Math.abs(x.z - ESCALON.z) <= ESCALON.fondo / 2 + 0.03) suelo = BANQUETA.alto + ESCALON.alto;
        const zmin = navio.mediaManga((BANQUETA.x0 + BANQUETA.x1) / 2) - 0.75 - BANQUETA.fondo; if (x.z < zmin - 0.05 && suelo === BANQUETA.alto) apunta(p.q, "fuera de la banqueta", F, zmin - x.z, `pie (${n2(x.x)},${n2(x.y)},${n2(x.z)})`); }
      const d = x.y - 0.017 - suelo; if (pie.punta === undefined || (pie.punta ?? 0) < 0.5) { if (d < -0.04) apunta(p.q, "pie hundido", F, -d, `(${n2(x.x)},${n2(x.y)},${n2(x.z)}) suelo ${n2(suelo)}`); } }
  }
  // ---- (7-dic) manos, codos, rodillas y pies de uno DENTRO del cuerpo de otro (cabeza, pecho, cadera) ----
  for (const [qa, A] of partes) for (const [qb, B] of partes) { if (qa === qb || A.en !== B.en) continue;
    for (const [n, x, r] of A.pts) { if (n === "cadera" || n === "pecho" || n === "cabeza") continue; for (const [nb, y, rb] of B.pts) { if (nb !== "cadera" && nb !== "pecho" && nb !== "cabeza") continue;
      const d = r + rb - x.distanceTo(y); if (d > HUELGO + 0.03) apunta(qa, `${qb} (${nb})`, F, d, n); } } }
  // ---- (7-dic) pies que patinan ----
  for (const p of registro) { const D_ = p.pose.pieD?.p as number[] | undefined, I_ = p.pose.pieI?.p as number[] | undefined; if (!D_ || !I_ || !vistosF.has(p.q)) { piesAntes.delete(p.q); continue; } const a = piesAntes.get(p.q);
    if (a && a.F === frame - 1) for (const [n, u, w] of [["pieD", a.D, D_], ["pieI", a.I, I_]] as const) { if (u[1] > 0.036 || w[1] > 0.036) continue; pasosPie++; const d = Math.hypot(u[0] - w[0], u[2] - w[2]) * ESCALA_D; if (d > peorPatin) peorPatin = d;
      if (d > 0.004) apunta(p.q, "PATINA (pie apoyado que se mueve)", F, d, `${n} ${(d * 1000).toFixed(0)} mm/f`); }
    piesAntes.set(p.q, { F: frame, D: [...D_], I: [...I_] }); }
  // ---- (7-dic, adenda) RITMO: velocidad de la cabeza y de las manos RESPECTO A LA CADERA (D/f): gestos a prisa ----
  if (RITMO) for (const [q, c] of partes) { const cad = c.pts[0][1], rel = (i: number) => c.pts[i][1].clone().sub(cad), now = { F: frame, cab: rel(2), mD: rel(7), mI: rel(8) }, a = ritAntes.get(q);
    if (a && a.F === frame - 1) for (const [n, u, w, tope] of [["cabeza", a.cab, now.cab, TOPE_CAB], ["manoD", a.mD, now.mD, TOPE_MANO], ["manoI", a.mI, now.mI, TOPE_MANO]] as const) { const v = u.distanceTo(w) / ESCALA_D; ritN++;
      const k = `${q}|${n}`; let h = ritHist.get(k); if (!h) ritHist.set(k, (h = [])); h.push(v);
      if (v > tope) { const r = ritAb.get(k); if (r && r.f1 >= F - 2) { r.f1 = F; r.max = Math.max(r.max, v); } else { const nn = { q, n, f0: F, f1: F, max: v }; ritAb.set(k, nn); ritmo.push(nn); } } }
    ritAntes.set(q, now); }
  if (ENC.includes(F)) { const o: string[] = []; for (const [q, c] of partes) { const B = c.en === "nav" ? navio : barco, cab = c.pts[2][1], pr = (x: THREE.Vector3) => B.cubierta.localToWorld(x.clone()).project(cam);
      const top = pr(cab.clone().add(new THREE.Vector3(0, 0.27, 0))), pie = pr(new THREE.Vector3(cab.x, Math.min(c.pts[5][1].y, c.pts[6][1].y) - 0.03, cab.z)), h = pr(cab);
      const wc = B.cubierta.localToWorld(cab.clone()); o.push(`${q} cab(${Math.round(50 + 50 * h.x)},${Math.round(50 - 50 * h.y)}) alto ${Math.round(50 * (top.y - pie.y))}% @${cab.x.toFixed(2)},${cab.z.toFixed(2)} pies y ${Math.round(50 - 50 * pie.y)}${q === "enemigo" ? ` cab-mira (${(wc.x - tm.mira[0]).toFixed(2)},${(wc.y - tm.mira[1]).toFixed(2)},${(wc.z - tm.mira[2]).toFixed(2)}) cab-cam (${(wc.x - tm.pos[0]).toFixed(2)},${(wc.y - tm.pos[1]).toFixed(2)},${(wc.z - tm.pos[2]).toFixed(2)})` : ""}`); }
    console.log(`enc f${F} fov ${tm.fov.toFixed(0)}: ${o.join(" · ")}`); }
  // ---- CONTACTOS MEDIDOS (6-dic): barril en la regala (todo T1), manos declaradas (barril/regala), pies plantados: hueco ≤ 1 cm y sin atravesar ----
  if (F <= 231) { const hb = huecoBarrilRegala(barrilEn(F), barco, 1); medir("barril RUM", "regala", F, hb.hueco, hb.fuera); }
  for (const p of registro) { const c = vistosF.get(p.q); if (!c) continue; const B = p.en === "nav" ? navio : barco;
    for (const k of p.contactos ?? []) { const h = c.m(k.mano === "D" ? c.a.manoD : c.a.manoI);
      if (k.sobre === "barril") { const r = huecoManoBarril(h, barrilEn(F)); medir(p.q, `mano${k.mano} en barril`, F, r.hueco, r.fuera); }
      else { const r = huecoManoRegala(h, B, k.lado ?? 1); medir(p.q, `mano${k.mano} en regala`, F, r.hueco, false); } }
    for (const [pie, t] of [[p.pose.pieD, c.a.tobilloD], [p.pose.pieI, c.a.tobilloI]] as const) { if (!pie || pie.punta !== undefined) continue;
      medir(p.q, "pie plantado", F, c.m(t).y - 0.017 - c.suelo(c.m(t)), false); } }
  // ---- BARRIL contra muñecos (usuario, 6-dic): cabeza, cuerpo y sombrero con ≥ 3 cm de aire; cualquier solape falla ----
  if (F <= 231) { const bb = barrilEn(F); for (const p of registro) { const c = vistosF.get(p.q); if (!c || p.en !== "bal") continue;
    const cab = c.m(c.a.cabeza), arr = c.m(c.a.ejeCabeza.clone().add(c.a.cabeza)).sub(cab).normalize();
    const pts: [string, THREE.Vector3, number][] = [["cabeza", cab, 0.25], ["pecho", c.m(c.a.espina(0.55).p), 0.18], ["cadera", c.m(p.pose.cadera), 0.18], ["copa", cab.clone().addScaledVector(arr, 0.22), 0.2]];
    const ala = cab.clone().addScaledVector(arr, 0.13), e1 = new THREE.Vector3(1, 0, 0).cross(arr).normalize(), e2 = arr.clone().cross(e1).normalize();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; pts.push([`ala del sombrero`, ala.clone().addScaledVector(e1, 0.38 * Math.cos(a)).addScaledVector(e2, 0.38 * Math.sin(a)), 0]); }
    let peor = Infinity, que = ""; for (const [n, x, r] of pts) { const d = distBarril(x, bb) - r; if (d < peor) { peor = d; que = n; } }
    if (peor < AIRE_BARRIL) apunta(p.q, "barril (aire < 30 mm)", F, AIRE_BARRIL - peor, `${que}, aire ${Math.round(peor * 1000)} mm`); } }
  if (DIAG.includes(F)) for (const p of registro) { const c = vistosF.get(p.q); if (!c || (p.q !== "capitan" && p.q !== "enemigo")) continue; const f3 = (v: THREE.Vector3) => `(${n2(v.x)},${n2(v.y)},${n2(v.z)})`;
    console.log(`diag f${F} ${p.q}: hombroD ${f3(c.m(c.a.hombroD))} manoD ${f3(c.m(c.a.manoD))} objetivo ${f3(c.m(p.pose.manoD as any))} · hombroI ${f3(c.m(c.a.hombroI))} manoI ${f3(c.m(c.a.manoI))} objetivo ${f3(c.m(p.pose.manoI as any))} · cabeza ${f3(c.m(c.a.cabeza))}`); }
  // muñeco contra muñeco (misma cubierta): caderas a < 0,36 m o cabezas a < 0,45 m
  for (let i = 0; i < cuerpos.length; i++) for (let j = i + 1; j < cuerpos.length; j++) { const A = cuerpos[i], B = cuerpos[j]; if (A.en !== B.en) continue;
    const dc = 0.36 - Math.hypot(A.cad.x - B.cad.x, A.cad.z - B.cad.z), dh = 0.45 - A.cab.distanceTo(B.cab), d = Math.max(dc, dh); if (d > HUELGO) apunta(A.q, B.q, F, d, dc > dh ? "caderas" : "cabezas"); }
}
const L = casos.filter((c) => c.f1 - c.f0 >= 1 || c.max > 0.08 || c.contra.startsWith("barril") || c.contra.startsWith("PATINA"));   // contra el barril y pies que patinan, ni un fotograma   // contra el barril, ni un fotograma
if ((globalThis as any).process.env.LISTA) { for (const g of GRANDES) console.log(g); for (const c of CB.filter((x) => x.n.includes("#isla"))) console.log(c.n, c.b.getSize(new THREE.Vector3()).toArray().map((v) => v.toFixed(2)).join("x")); }
console.log(`autoprueba: ${ciegas} piezas ciegas · ${vistos} muñecos-fotograma en cuadro comprobados · mástil ${CB.some((c) => c.b.min.x < -0.6 && c.b.max.x > -0.9 && c.b.max.y > 1.5) ? "sí" : "NO"}`);
console.log(`auditar_munecos piratas f${F0}-${F1}: atrezo balandra ${CB.length} piezas · navío ${CNo.length}; ${L.length} casos (${casos.length - L.length} roces de 1 f descartados)`);
for (const c of L.slice(0, 40)) console.log(`  f${c.f0}-${c.f1} · ${c.quien} dentro de ${c.contra} · hasta ${Math.round(c.max * 100)} cm · peor ${c.det}`);
console.log(`pies apoyados medidos: ${pasosPie} pies-fotograma; peor desliz ${(peorPatin * 1000).toFixed(1)} mm/f (tope 4)`);
console.log(`contactos medidos: ${medidos} apoyos-fotograma; ${contactos.length} fuera de [−${MORDIDA_MAX * 1000} mm, +${HUECO_MAX * 1000} mm]`);
for (const c of contactos.slice(0, 30)) console.log(`  f${c.f0}-${c.f1} · ${c.quien} · ${c.que} · peor ${c.peor === 9 ? "fuera de la pieza" : `${(c.peor * 1000).toFixed(0)} mm`}`);
if (RITMO) { console.log(`RITMO (velocidad respecto a la cadera, D/f; topes cabeza ${TOPE_CAB} · mano ${TOPE_MANO}): ${ritmo.length} tramos por encima · ${ritN} medidas`);
  for (const [k, h] of ritHist) { const o = [...h].sort((x, y) => x - y); console.log(`  ${k}: mediana ${o[o.length >> 1].toFixed(3)} · p90 ${o[Math.floor(o.length * 0.9)].toFixed(3)} · máx ${o[o.length - 1].toFixed(2)}`); }
  for (const r of ritmo) console.log(`  rit f${r.f0}-${r.f1} · ${r.q} ${r.n} · pico ${r.max.toFixed(2)} D/f`); }
if (!pasosPie || !vistos || !medidos || ciegas || L.length || contactos.length) {
  throw new Error("Opening collision audit failed");
}
console.log("NO COLLISIONS in 150 output frames (TRAMO1)");
