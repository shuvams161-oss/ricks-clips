import * as THREE from "three";
import { matMundo } from "../../kit/luz";
const MATS = new Map<string, THREE.MeshStandardMaterial>();
/** material liso con caché (doble cara: los adornos van dentro de una tarjeta que se espeja con `lado`) */
export const mt = (c: string, brillo = 0, o: { trans?: number; map?: THREE.Texture } = {}) => {
  const k = `${c}|${brillo}|${o.trans ?? 1}|${o.map?.uuid ?? ""}`; let m = MATS.get(k);
  if (!m) { m = matMundo(c, { brillo, map: o.map ?? null }); m.side = THREE.DoubleSide; if (o.trans !== undefined && o.trans < 1) { m.transparent = true; m.opacity = o.trans; m.depthWrite = false; } MATS.set(k, m); }
  return m; };
export const COL = { madera: "#9a6a3e", maderaO: "#6e4526", maderaC: "#c49a62", hierro: "#5c6068", hierroC: "#9aa0a8", laton: "#d9a93e", oro: "#e8b63a", oroO: "#b0802a",
  ladrillo: "#b5533a", lino: "#efe6d0", rosa: "#f08fb0", nata: "#fbf6ec", guinda: "#c8202c", azul: "#2f5fb0", vidrio: "#9cc8c4", plomo: "#4a4c54", col: "#7fb34a", colO: "#4f8a32" };
