import { Config } from "@remotion/cli/config";
// WebGL in headless Chrome: "angle" works on most Windows/Mac machines; try "swangle" or "egl" if renders come out black.
Config.setChromiumOpenGlRenderer("angle");
Config.setVideoImageFormat("jpeg");
// assets/ is the public folder: deck.glb, sky_pano.jpg, deck_info.json and the cast art (staticFile("deck.glb"))
Config.setPublicDir("./assets");
