// «Piratas» — AMBIENTE del decorado (DECORADOS_FICHA §1-§2): lo que se mueve solo y lo que leen los muñecos. Determinista por fotograma.
//   const amb = new AmbientePI(barco, root);  cada fotograma:  amb.pon(F, cam, altoPx, e)  → e.muneco.puntuales queda relleno
//   · humo de la chimenea de la cocina (columna gruesa, SZ [21]), que se inclina con el viento
//   · gaviotas: tarjetas con aleteo que planean en círculos sobre la verga (día y amanecer)
//   · faroles: se mecen con el barco (péndulo) y su llama tiembla, con halo (sprite aditivo, sin tono); `fijarApagado(fn, Fmax)` los apaga (golpe 6):
//     el humo de mecha se registra UNA vez como chorro por farol en sus fotogramas de apagado → función pura del fotograma (se puede saltar a cualquier F)
//   · gaviotas: `gaviotas: n` y `zonaGaviotas: { c: [x,y,z], r }` (mundo, m) para ponerlas donde mira el plano
//   · LUCES PARA LOS MUÑECOS: principal (sol o luna) + lista {pos, color, fuerza, alcance} de faroles encendidos, en metros del mundo
import * as THREE from "three";
import { Emisor } from "../../kit/particulas";
import type { Barco } from "./barco";
import { texHalo, type LuzMuneco, type LuzPuntual } from "./luces";
import { tiempoCuerda } from "../../kit/cuerda";

const hs = (i: number, s: number) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

/** gaviota: cuerpo blanco y alas con punta oscura; `aleteo` 0-1 */
const gaviota = () => {
  const g = new THREE.Group(), mB = new THREE.MeshStandardMaterial({ color: "#f6f4ef", roughness: 0.8 }), mN = new THREE.MeshStandardMaterial({ color: "#3a3d44", roughness: 0.8 }), mP = new THREE.MeshStandardMaterial({ color: "#f2a93b", roughness: 0.6 });
  const cuerpo = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), mB); cuerpo.scale.set(2.2, 0.85, 0.9); g.add(cuerpo);
  const cab = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), mB); cab.position.set(0.23, 0.05, 0); g.add(cab);
  const pico = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.09, 6), mP); pico.rotation.z = -Math.PI / 2; pico.position.set(0.32, 0.04, 0); g.add(pico);
  const ala = (lado: number) => { const s = new THREE.Shape([new THREE.Vector2(0.12, 0), new THREE.Vector2(-0.08, 0), new THREE.Vector2(-0.12, 0.38), new THREE.Vector2(-0.02, 0.62), new THREE.Vector2(0.08, 0.36)]);
    const geo = new THREE.ShapeGeometry(s); geo.rotateX(lado * Math.PI / 2); const piv = new THREE.Group(), m = new THREE.Mesh(geo, mB); m.material = mB; piv.add(m);
    const punta = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.12, 0.38), new THREE.Vector2(-0.02, 0.62), new THREE.Vector2(0.05, 0.42)])).rotateX(lado * Math.PI / 2), mN); punta.position.y = 0.002; piv.add(punta);
    (m.material as THREE.Material).side = THREE.DoubleSide; mN.side = THREE.DoubleSide; piv.position.set(0, 0.03, 0); g.add(piv); return piv; };
  const a1 = ala(1), a2 = ala(-1);
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  return { g, aleteo: (k: number) => { a1.rotation.x = -0.9 * k + 0.25; a2.rotation.x = 0.9 * k - 0.25; } };
};

export class AmbientePI {
  humo: Emisor; mecha: Emisor; gav: { g: THREE.Group; aleteo: (k: number) => void }[] = []; private chimenea: THREE.Vector3 | null = null;
  static MAX_LUCES = 4; halos: THREE.Sprite[] = []; charcos: THREE.Mesh[] = []; conLuz = true; zona: { c: [number, number, number]; r: number } | null;
  apagado: (i: number, F: number) => number = () => 0;
  /** apagado de los faroles (0 encendido → 1 apagado) por fotograma; registra el humo de mecha de cada farol en su tramo de apagado (determinista) */
  fijarApagado(fn: (i: number, F: number) => number, Fmax: number) { this.apagado = fn;
    this.barco.faroles.forEach((f, i) => { let a = -1; for (let F = 0; F <= Fmax + 1; F++) { const v = fn(i, F), en = v > 0.02 && v < 0.98;
      if (en && a < 0) a = F; if (!en && a >= 0) { const e = f.scale.y; this.mecha.chorro(a / 30, (F + 20) / 30, [f.position.x, f.position.y - 0.08 * e, f.position.z], { ritmo: 14, dir: [0.05, 1, 0], seed: 31 + i * 7 }); a = -1; } } }); }
  constructor(private barco: Barco, private root: THREE.Object3D, o: { gaviotas?: number; zonaGaviotas?: { c: [number, number, number]; r: number }; /** false: los faroles brillan (halo) pero no alumbran (barcos lejanos: ahorra luces en el sombreador) */ luces?: boolean } = {}) {
    this.conLuz = o.luces !== false;
    this.zona = o.zonaGaviotas ?? null;
    this.humo = new Emisor(barco.g, "humo", { max: 120, def: { tam: [0.2, 1.6], alfa: 0.55, vida: [2.6, 3.8], color: "#b9b2aa", color2: "#7d7f88", vel: [0.5, 0.9] } });
    this.mecha = new Emisor(barco.g, "humo", { max: 80, def: { tam: [0.02, 0.22], alfa: 0.5, vida: [1.0, 1.6], color: "#cfcac2", color2: "#6f7078", vel: [0.2, 0.35] } });
    const o_ = barco.o; if (o_.cocina) { const x = -o_.eslora / 2 + o_.cocina.s * o_.eslora; this.chimenea = new THREE.Vector3(x + 0.45, o_.puntal + 3.0, 0.5);
      this.humo.chorro(-10, 1200, [this.chimenea.x, this.chimenea.y, this.chimenea.z], { ritmo: 9, dir: [-0.45, 1, 0.15], seed: 3 }); }
    for (let i = 0; i < (o.gaviotas ?? 4); i++) { const gv = gaviota(); root.add(gv.g); this.gav.push(gv); }
    // halos de los faroles: aditivos, sin niebla ni tono (no hace falta compositor y el muñeco no pasa por el tono)
    for (const f of barco.faroles) { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHalo(), color: "#ffa850", blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, transparent: true }));
      h.scale.setScalar(2.0); h.position.set(0, -0.245, 0); h.renderOrder = 6; f.add(h); this.halos.push(h); }
    // charco de luz pintado en la cubierta bajo cada farol (aditivo, sin tono): de noche es el «pool» ámbar de RC [9]
    if (this.conLuz) barco.faroles.forEach((f) => { const e = f.scale.y, m = new THREE.Mesh(new THREE.PlaneGeometry(3.4 * e, 3.4 * e), new THREE.MeshBasicMaterial({ map: texHalo(), color: "#ff9a3a", blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4 }));
      m.rotation.x = -Math.PI / 2; m.position.set(f.position.x, barco.o.puntal + 0.012, f.position.z * 0.85); m.renderOrder = 3; barco.g.add(m); this.charcos.push(m); });
  }
  /** coloca todo en el fotograma F; e = salida de Luces.mezcla (su muneco.puntuales se rellena aquí) */
  pon(F: number, cam: THREE.PerspectiveCamera, altoPx: number, e: { muneco: LuzMuneco }, dia = 1) {
    const t = F / 30, b = this.barco; tiempoCuerda.value = t;
    // faroles: péndulo con el balanceo + llama que tiembla; apagado progresivo con humo de mecha
    const puntuales: LuzPuntual[] = [], wp = new THREE.Vector3();
    const cerca = b.faroles.map((f, i) => ({ i, d: f.getWorldPosition(wp).distanceTo(cam.position) })).sort((a, c) => a.d - c.d).slice(0, AmbientePI.MAX_LUCES).map((x) => x.i);
    b.faroles.forEach((f, i) => { const ap = this.apagado(i, F), parp = 0.92 + 0.08 * Math.sin(t * 13 + i * 2.1) * Math.sin(t * 7.3 + i);
      f.rotation.z = 0.06 * Math.sin(t * 0.9 + i * 0.7) - b.g.rotation.x * 0.6; f.rotation.x = 0.05 * Math.sin(t * 1.1 + i * 1.3) - b.g.rotation.z * 0.6;
      const kl = (1 - ap) * parp; f.encender(kl); (this.halos[i].material as THREE.SpriteMaterial).opacity = 0.55 * kl * (dia > 0.5 ? 0.5 : 1);
      // luz real solo en los MAX_LUCES faroles más cercanos a la cámara (cuenta fija: el sombreador no se recompila); el resto, charco pintado
      f.getWorldPosition(wp); const viva = this.conLuz && cerca.indexOf(i) >= 0;
      f.traverse((q) => { const pl = q as THREE.PointLight; if (pl.isPointLight) { pl.visible = viva; pl.intensity = 5.5 * f.scale.y * kl * (1 - 0.6 * dia); pl.distance = 5.2 * f.scale.y; pl.decay = 2; pl.color.set("#ffa64a"); } });
      if (this.charcos[i]) (this.charcos[i].material as THREE.MeshBasicMaterial).opacity = 0.75 * kl * (1 - dia * 0.9);
      if (ap < 0.98) { f.getWorldPosition(wp); puntuales.push({ pos: [wp.x, wp.y - 0.245 * f.scale.y, wp.z], color: "#ffb050", fuerza: 1.2 * (1 - ap) * parp, alcance: 4 * f.scale.y }); } });
    e.muneco.puntuales = puntuales;
    // gaviotas: planean en círculos sobre la verga, aletean a ratos (de noche no hay: dia = 0)
    this.gav.forEach((gv, i) => { gv.g.visible = dia > 0.5; if (!gv.g.visible) return;
      const Z = this.zona, R = Z ? Z.r * (0.6 + 0.5 * hs(i, 1)) : 7 + 5 * hs(i, 1), w = (0.18 + 0.06 * hs(i, 2)) * (Z ? 8 / Math.max(8, Z.r) + 0.4 : 1), a = t * w * (i % 2 ? 1 : -1) + hs(i, 3) * 6.28;
      const cx = Z ? Z.c[0] + (hs(i, 4) - 0.5) * Z.r * 0.5 : -2 + 6 * hs(i, 4), cz = Z ? Z.c[2] + (hs(i, 5) - 0.5) * Z.r * 0.5 : -6 - 8 * hs(i, 5), y = (Z ? Z.c[1] + (hs(i, 6) - 0.5) * Z.r * 0.3 : 13 + 5 * hs(i, 6)) + 0.6 * Math.sin(t * 0.7 + i);
      gv.g.position.set(cx + Math.cos(a) * R, y, cz + Math.sin(a) * R); gv.g.rotation.set(0, -a - (i % 2 ? Math.PI / 2 : -Math.PI / 2), (i % 2 ? -1 : 1) * 0.25);
      const fase = (t * 0.35 + hs(i, 7)) % 1; gv.aleteo(fase < 0.35 ? 0.5 + 0.5 * Math.sin(t * 15 + i) : 0.15); });
    this.humo.update(t, cam, altoPx); this.mecha.update(t, cam, altoPx);
  }
}
