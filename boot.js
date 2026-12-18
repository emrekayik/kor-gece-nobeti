import { gpu } from "./gpu.js";
gpu();
import { services } from "./network.js";
services();
import { language } from "./language.js";
language();
import { init } from "./models.js";
const load = document.createElement("div");
load.style.cssText =
  "position:fixed;inset:0;background:#090f19;color:#f3dba9;display:grid;place-items:center;letter-spacing:4px;z-index:8";
load.textContent = "KOR  ·  YÜKLENİYOR";
document.body.append(load);
init()
  .then(() => import("./game.js"))
  .then(() => load.remove())
  .catch((err) => {
    load.textContent = "Yükleme hatası · " + err.message;
    console.error(err);
  });
