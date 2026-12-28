/**
 * The Sphere Zone 3D viewer, written into the page frame as srcdoc.
 *
 * Generated from public/sphere-zone/viewer/index.html (Codex viewer, site
 * copy). A static .html page in a subfolder is unreliable on Cloudflare
 * Pages (pretty-URL redirects + the worker), so the page writes the
 * document itself; <base> points every relative file (viewer.js, css,
 * models, lettering JSON) at /sphere-zone/viewer/. The stylesheet and script are
 * absolute too: the browser's preload scan ignores <base> in srcdoc. The viewer reads its
 * options from self.LVGP_QUERY instead of the address.
 *
 * PRELOAD starts the viewer's files together instead of one discovering the
 * next. WHEEL hands the scroll wheel to the page: left alone, the browser
 * scrolled the page for a wheel over this frame while Lenis (which never saw
 * that wheel) pulled it back to its own position, so the page juddered and
 * seemed to resist being scrolled past the model.
 */
const THREE_DIR = "/sphere-zone/three/";
const VIEWER_DIR = "/sphere-zone/viewer/";
const PRELOAD = [
  ...["build/three.module.js", "build/three.core.js", ...["loaders/GLTFLoader", "loaders/DRACOLoader", "utils/BufferGeometryUtils", "controls/OrbitControls", "environments/RoomEnvironment", "postprocessing/EffectComposer", "postprocessing/RenderPass", "postprocessing/UnrealBloomPass", "postprocessing/OutputPass"].map((f) => `examples/jsm/${f}.js`)].map(
    (f) => `<link rel="modulepreload" href="${THREE_DIR}${f}">`,
  ),
  ...["lvgp.glb?v=draco-1", "stage-header.json", "track-path.json"].map(
    (f) => `<link rel="preload" as="fetch" crossorigin href="${VIEWER_DIR}${f}">`,
  ),
].join("");
const WHEEL = `<script>addEventListener("wheel",function(e){var f=frameElement;if(e.ctrlKey||!f||!parent.document.documentElement.classList.contains("lenis"))return;e.preventDefault();f.dispatchEvent(new parent.WheelEvent("wheel",{deltaX:e.deltaX,deltaY:e.deltaY,deltaMode:e.deltaMode,shiftKey:e.shiftKey,bubbles:true,cancelable:true}))},{passive:false})</script>`;

export const sphereZoneViewerDoc = (query: string) =>
  "<!doctype html><html lang=\"en\"><head><base href=\"/sphere-zone/viewer/\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>The Sphere Zone — Spatial study</title><link rel=\"stylesheet\" href=\"/sphere-zone/viewer/viewer.css?v=margins-1\"><script type=\"importmap\">{\"imports\":{\"three\":\"/sphere-zone/three/build/three.module.js\",\"three/addons/\":\"/sphere-zone/three/examples/jsm/\"}}</script>" + PRELOAD + WHEEL + "</head>\n<body><main><header><h1>THE SPHERE ZONE</h1><p>Formula 1: Las Vegas Grand Prix</p></header><section class=\"explorer\" aria-label=\"Interactive 3D model of The Sphere Zone\">\n<div id=\"stage\"><canvas aria-label=\"Drag to orbit the model. Select a scene marker to explore.\"></canvas><button id=\"lounge-marker\" class=\"marker\" aria-label=\"VIEWING LOUNGE\"><span class=\"marker-label\">VIEWING LOUNGE <svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"m9 5 7 7-7 7\"/></svg></span><span class=\"stem\"></span><span class=\"anchor\"></span></button><div id=\"loading\" role=\"status\">Preparing the scene…</div><div id=\"error\" hidden><p>The model couldn’t load.</p><button onclick=\"location.reload()\">Try again</button></div></div>\n<div class=\"navigation\"><button id=\"back\" hidden><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"m14 6-6 6 6 6\"/></svg>BACK TO SPHERE ZONE</button><button id=\"track\" aria-pressed=\"false\">FULL CIRCUIT</button><span class=\"divider\"></span><button id=\"context\" role=\"switch\" aria-checked=\"true\"><span class=\"switch\" aria-hidden=\"true\"></span>T-ZONE</button></div>\n<div class=\"bottom\"><div class=\"caption\"><h2 id=\"view-title\">SPHERE ZONE</h2><p id=\"view-description\">Explore the Sphere, stage, and viewing lounge.</p></div><div class=\"zoom\"><button id=\"out\" aria-label=\"Zoom out\" title=\"Zoom out\"><svg viewBox=\"0 0 16 16\" aria-hidden=\"true\"><circle cx=\"7\" cy=\"7\" r=\"5\"/><path d=\"M4.6 7h4.8M11 11l3.5 3.5\"/></svg></button><button id=\"reset\" aria-label=\"Reset camera\" title=\"Reset this view\"><svg viewBox=\"0 0 16 16\" aria-hidden=\"true\"><path d=\"M13 8A5 5 0 1 1 11.4 4.4\"/><path d=\"M13 3v3.5H9.5\"/></svg></button><button id=\"in\" aria-label=\"Zoom in\" title=\"Zoom in\"><svg viewBox=\"0 0 16 16\" aria-hidden=\"true\"><circle cx=\"7\" cy=\"7\" r=\"5\"/><path d=\"M7 4.6v4.8M4.6 7h4.8M11 11l3.5 3.5\"/></svg></button></div></div><p id=\"status\" class=\"hint\" aria-live=\"polite\">Drag to explore</p>\n</section></main><script>self.LVGP_QUERY=" + JSON.stringify(query) + "</script><script type=\"module\" src=\"/sphere-zone/viewer/viewer.js?v=fast-6\"></script></body></html>";
