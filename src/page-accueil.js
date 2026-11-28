// Écran d'accueil : deux boutons, aucune logique de jeu.
import { remplirConfig } from "./commun.js";
import { lancerScene } from "./scene.js";

remplirConfig();
lancerScene(document.querySelector("#scene"), { horizon: 0.6 });
