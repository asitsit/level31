// Petits utilitaires partagés par les pages.

import { CONFIG } from "../config.js";
import { lancerScene } from "./scene.js";

/** Fond discret des pages internes. */
export function sceneDiscrete() {
  lancerScene(document.querySelector("#scene"), { horizon: 0.8, soleil: false, opacite: 0.45 });
}

/** Remplit chaque élément [data-config="CLE"] avec la valeur de config.js. */
export function remplirConfig() {
  for (const el of document.querySelectorAll("[data-config]")) {
    el.textContent = CONFIG[el.dataset.config];
  }
}
