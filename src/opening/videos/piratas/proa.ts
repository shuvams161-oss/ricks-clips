// «Piratas» — OLA DE PROA en relieve (7-dic, dirección de arte): lo que hace que un casco se lea NAVEGANDO aunque el plano sea fijo.
// Dos lomos de agua que nacen en la roda, se abren por las amuras y se deshacen hacia popa; cima y borde de espuma blanca, cuerpo turquesa.
// Laten con el tiempo (la ola sube, rompe y corre a popa) y crecen con la velocidad respecto al agua. Cuelga del grupo del casco (cabecea con él).
//   const P = new OlaProa(barco);  cada fotograma:  P.pon(t, vel, cresta, espuma)      // vel en m/s (marcha.VEL = 3,2 → tamaño completo)
import * as THREE from "three";
import type { Barco } from "./barco";

const NU = 28, NV = 7;
export class OlaProa {
  mesh: THREE.Mesh; private pos: THREE.BufferAttribute; private col: THREE.BufferAttribute; private L: number; private B: number;
  constructor(barco: Barco) {
    this.L = barco.o.eslora; this.B = barco.o.manga;
    const n = 2 * NU * NV, geo = new THREE.BufferGeometry(), idx: number[] = [];
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3); this.col = new THREE.BufferAttribute(new Float32Array(n * 4), 4);
    geo.setAttribute("position", this.pos); geo.setAttribute("color", this.col);
    for (let l = 0; l < 2; l++) for (let i = 0; i < NU - 1; i++) for (let j = 0; j < NV - 1; j++) { const a = l * NU * NV + i * NV + j, b = a + NV; if (l) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1); }
    geo.setIndex(idx);
    this.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true, transparent: true, depthWrite: false }));
    this.mesh.frustumCulled = false; this.mesh.userData.sinTinta = true; this.mesh.renderOrder = 0; barco.g.add(this.mesh);
  }
  /** media manga en la flotación a d metros a popa de la roda */
  private hw(d: number) { const s = 1 - d / this.L; const a = s < 0.62 ? 0.84 + 0.16 * Math.sin((s / 0.62) * Math.PI / 2) : Math.pow(Math.max(0, Math.cos(((s - 0.62) / 0.38) * Math.PI / 2)), 0.72); return (this.B / 2) * a * 0.86; }
  pon(t: number, vel: number, cresta: THREE.Color, espuma: THREE.Color) {
    const s = Math.min(1.5, Math.max(0, vel / 3.2)); this.mesh.visible = s > 0.05; if (!this.mesh.visible) return;
    const L = this.L, B = this.B, xb = L / 2 * 0.985, Lr = 0.46 * L, H = (0.125 * B + 0.12) * s, P = this.pos, C = this.col, c = new THREE.Color();
    for (let l = 0; l < 2; l++) { const lado = l ? -1 : 1;
      for (let i = 0; i < NU; i++) { const u = i / (NU - 1), d = u * Lr, x = xb + 0.02 * L * (1 - u) * (1 - u) - d;
        // el lomo late: trenes que nacen en la roda y corren a popa; cada banda con su fase
        const late = 1 + 0.2 * Math.sin(11 * u - 3.4 * t + l * 1.7) + 0.1 * Math.sin(23 * u - 5.1 * t + l);
        const h = H * Math.pow(1 - u, 1.25) * (0.55 + 0.45 * Math.min(1, u / 0.07)) * late, wd = (0.3 + 0.13 * B) * (0.55 + 1.5 * u) * (0.7 + 0.3 * s), z0 = this.hw(d) - 0.05;
        for (let j = 0; j < NV; j++) { const v = j / (NV - 1), pf = Math.sin(Math.PI * Math.pow(v, 0.62)), k = (l * NU + i) * NV + j;
          const riz = 0.06 * h * Math.sin(40 * u + 9 * v - 6 * t);
          P.setXYZ(k, x - 0.25 * wd * v, -0.12 + h * pf + riz * pf, lado * (z0 + wd * v));
          const blanco = Math.max(THREE.MathUtils.smoothstep(pf * (1 - 0.4 * u), 0.42, 0.8), THREE.MathUtils.smoothstep(v, 0.55, 0.75) * (0.5 + 0.5 * Math.sin(31 * u - 4 * t)), u < 0.06 ? 1 : 0);
          c.copy(cresta).lerp(espuma, Math.min(1, blanco)); C.setXYZW(k, c.r, c.g, c.b, THREE.MathUtils.smoothstep(pf, 0.02, 0.4) * (1 - THREE.MathUtils.smoothstep(u, 0.7, 1)) * (0.55 + 0.45 * Math.min(1, blanco))); } } }   // alfa: el pie y la cola se funden con el mar
    P.needsUpdate = true; C.needsUpdate = true;
  }
}
