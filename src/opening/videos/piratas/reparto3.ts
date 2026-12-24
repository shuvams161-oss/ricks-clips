// Reparto de Piratas sobre el muñeco nuevo (kit muneco3). Solo datos: la forma del muñeco es la del kit (la de RicksClips) y aquí va NUESTRO tema.
// Regla (ficha §7 y §12): 2-4 formas grandes y saturadas por muñeco, reconocible por el gorro o el pelo y una o dos prendas; como mucho UNA marca en la cara.
// Diseños propios que evocan: sin nombres, logotipos ni símbolos de ninguna serie.
import type { Estilo3 } from "../../kit/muneco3/construir";
import type { Cara } from "../../kit/muneco3/esqueleto";

const PIEL = "#FFF3E3", CAMISA = "#F8EEDF"; // piel teñida por la luz de tarde (ficha §8: la luz del sitio la tiñe entera)
const BASE = { rayaA: "#E54826", rayaB: "#F9F0E7", panuelo: "#E13525", lunar: "#FBEDE6", piel: PIEL, sombraPiel: [0.82, 0.78, 0.94] as [number, number, number] };
const ROJO = "#E3352B", AMARILLO = "#F7C531", AZUL = "#2F62C9", VERDE = "#1F7A4C", GRANATE = "#A32246", MARINO = "#27409A", ORO = "#F2B92E";

export type Objeto3 = "sarten" | "catalejo" | null;
export interface Personaje3 { id: string; rotulo: string; estilo: Estilo3; cara: Cara; objeto: Objeto3 }

export const CAPITAN: Personaje3 = {
  id: "capitan", rotulo: "1 · Capitán", objeto: null,
  estilo: {
    ...BASE,
    // chaleco rojo abierto (pecho al aire), fajín amarillo con cabo y pantalón corto azul
    ropa: [{ t: "liso", color: ROJO }, { t: "abierto", s0: 0.44, s1: 1.28, a0: 0.24, a1: 0.66, dentro: PIEL }, { t: "banda", s0: 0.27, s1: 0.47, color: AMARILLO }, { t: "banda", s0: 0, s1: 0.27, color: AZUL }, { t: "cabo", ang: 0.8, s0: 0.05, s1: 0.3, ancho: 0.14, color: AMARILLO }],
    gorro: { t: "paja", color: "#F2C85B", cinta: "#DB2F27" },
    pelo: { color: "#2B2430", teta: 0.99, amp: 0.12, picos: 9 },
    marca: { t: "cicatriz", lado: 1 },
  },
  cara: { ojos: "arco", boca: "dientes", bocaGiro: -0.06, cejas: { ang: 0.14, alto: 0.05 }, ojosY: 0.035 },
};

export const ESPADACHIN: Personaje3 = {
  id: "espadachin", rotulo: "2 · Espadachín", objeto: null,
  estilo: {
    ...BASE,
    // túnica verde oscuro abierta en pico y faja granate con cabo
    ropa: [{ t: "liso", color: VERDE }, { t: "abierto", s0: 0.6, s1: 1.28, a0: 0, a1: 0.52, dentro: PIEL }, { t: "banda", s0: 0.33, s1: 0.57, color: GRANATE }, { t: "cabo", ang: -0.5, s0: 0.04, s1: 0.36, ancho: 0.11, color: GRANATE }],
    gorro: null,
    pelo: { color: "#3DB45A", teta: 0.97, amp: 0.09, picos: 7, mechones: 6, vol: 0.03 },
    marca: { t: "tajo", lado: 1 },
    // tres espadas en la cadera izquierda: vaina blanca, negra y roja (la primera es la que agarra)
    colgados: [
      { t: "espada", vaina: "#F3EEE6", mango: "#F3EEE6", s: 0.46, ang: 1.3, fuera: 0.11, el: 0.42, az: -0.7 },
      { t: "espada", vaina: "#3A3340", mango: "#6C3BA0", s: 0.43, ang: 1.36, fuera: 0.09, el: 0.33, az: -0.66 },
      { t: "espada", vaina: "#C22B30", mango: "#C22B30", s: 0.4, ang: 1.42, fuera: 0.07, el: 0.24, az: -0.62 },
    ],
  },
  cara: { ojos: "luna", parpado: 0.5, boca: "raya", bocaGiro: 0.08, cejas: { ang: -0.28, alto: -0.035 }, ojosY: 0.03 },
};

export const ENEMIGO: Personaje3 = {
  id: "enemigo", rotulo: "3 · Capitán enemigo", objeto: "catalejo",
  estilo: {
    ...BASE, ancho: 1.14,
    // casaca azul marino con la pechera clara, botones dorados medianos y fajín rojo
    ropa: [{ t: "liso", color: MARINO }, { t: "abierto", s0: 0.46, s1: 1.28, a0: 0.1, a1: 0.3, dentro: CAMISA }, { t: "botones", ang: 0.5, s0: 0.62, s1: 0.94, n: 3, r: 0.04, color: ORO }, { t: "botones", ang: -0.5, s0: 0.62, s1: 0.94, n: 3, r: 0.04, color: ORO }, { t: "banda", s0: 0.28, s1: 0.46, color: ROJO }],
    gorro: { t: "tricornio", color: "#22306B", ribete: ORO },
    pelo: { color: "#3B2A26", teta: 0.75 }, // de frente queda dentro del tricornio; por detrás cubre la cabeza hasta la nuca
    marca: { t: "bigote" },
  },
  cara: { ojos: "luna", parpado: 0.42, boca: "dientes", bocaGiro: -0.12, bocaEsc: 1.05, cejas: { ang: -0.14, alto: 0 }, ojosY: 0.035 },
};

export const COCINERO: Personaje3 = {
  id: "cocinero", rotulo: "4 · Cocinero", objeto: "sarten",
  estilo: {
    ...BASE,
    // traje oscuro con pico de camisa y mandil blanco; pelo rubio que tapa un ojo
    // mandil (6-dic): más estrecho, con la cinta que da la vuelta a la cintura y un bolsillo con su tinta, para que no se lea como barriga
    // semilla fija = la que salía con el mandil viejo: la forma «de mano» de cabeza y torso no cambia
    semilla: 2862,
    ropa: [{ t: "liso", color: "#2F3A6E" }, { t: "abierto", s0: 0.72, s1: 1.28, a0: 0, a1: 0.42, dentro: CAMISA }, { t: "panel", s0: 0.0, s1: 0.6, a: 0.8, color: "#F1EADF" }, { t: "banda", s0: 0.57, s1: 0.63, color: "#F1EADF" }, { t: "panel", s0: 0.17, s1: 0.36, a: 0.32, color: "#E3D8C6" }],
    gorro: null,
    pelo: { color: "#F4C63D", teta: 1.02, amp: 0.05, picos: 5, cae: { fi: 0.42, ancho: 0.8, largo: 0.85 } },
    marca: { t: "sinOjo", lado: 1 },
  },
  cara: { ojos: "luna", parpado: 0.6, boca: "sonrisa", bocaGiro: -0.16, bocaX: -0.03, cejas: { ang: 0, alto: 0 }, ojosY: 0.03 },
};

export const GRUMETE: Personaje3 = {
  id: "grumete", rotulo: "5 · Grumete", objeto: null,
  estilo: { ...BASE, rayaA: AZUL, rayaB: "#F7F0E8", panuelo: "#F5B72A", lunar: "#FFF6E2" },
  cara: { ojos: "O", boca: "sonrisa", ojosY: 0.02 },
};

export const VIGIA: Personaje3 = {
  id: "vigia", rotulo: "6 · Vigía", objeto: "catalejo",
  estilo: { ...BASE, rayaA: "#E54826", rayaB: "#F9F0E7", panuelo: "#149AA6", lunar: "#F2FBFA", marca: { t: "parche", lado: -1 } },
  cara: { ojos: "luna", parpado: 0.9, boca: "o", cejas: { ang: 0.16, alto: 0.04 }, ojosY: 0.02 },
};

export const REPARTO3: Personaje3[] = [CAPITAN, ESPADACHIN, ENEMIGO, COCINERO, GRUMETE, VIGIA];
