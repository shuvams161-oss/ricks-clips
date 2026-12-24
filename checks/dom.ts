// (R, 5-dic) un `document` de mentira para que auditar_munecos.ts monte la plaza y los muñecos en node (texturas de canvas, imágenes y fuentes sin cargar).
// Va en su propio módulo para evaluarse ANTES que las importaciones de la plaza.
/* eslint-disable @typescript-eslint/no-explicit-any */
const nada: any = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : k === "width" || k === "height" ? 64 : k === "data" ? new Uint8ClampedArray(64 * 64 * 4) : nada), apply: () => nada, set: () => true });
const elem = () => ({ width: 64, height: 64, style: {}, getContext: () => nada, addEventListener: () => {}, removeEventListener: () => {}, setAttribute: () => {}, toDataURL: () => "" });
(globalThis as any).document = { createElement: elem, createElementNS: () => elem(), fonts: { add: () => {}, load: () => Promise.resolve(), ready: Promise.resolve() }, body: elem() };
(globalThis as any).FontFace = function () { return { load: () => Promise.resolve() }; };
(globalThis as any).window = globalThis; (globalThis as any).self = globalThis; (globalThis as any).remotion_inputProps = "{}";
(globalThis as any).Image = function () { return elem(); };
(globalThis as any).OffscreenCanvas = function () { return elem(); };
export {};
