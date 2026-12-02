// engine/3d/viewer-source.js: the 3D product viewer used by the "model3d" block on extra pages.
//
// This is the SOURCE. Sites use the bundled copy, engine/assets/viewer3d.js, made with:
//   node tools/build_3d_viewer.js
// which bundles this file with Three.js 0.187.0 (MIT licence, see engine/assets/licences/three-MIT.txt)
// into one small file, so a site never loads anything from another server.
//
// How it behaves (see docs/07-3d-viewer.md):
//  - Nothing loads until the visitor taps "View in 3D". Until then they see an ordinary photo.
//  - The visitor drags to turn the model and pinches or scrolls to zoom. There is no constant
//    animation: the picture only redraws when the visitor moves it, which saves battery.
//  - If anything goes wrong (an old phone, no 3D support, a missing file), the photo stays and a
//    short plain message explains why.

import { WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, Box3, Vector3, SRGBColorSpace, ACESFilmicToneMapping } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Shows a short message under the viewer, in place of the help text.
function showMessage(figure, text) {
  const help = figure.querySelector('.viewer3d-help');
  if (help) help.textContent = text;
}

// Places the camera so the whole model fits, whatever size the file was made at.
function frameModel(model, camera, controls) {
  const box = new Box3().setFromObject(model);
  const size = box.getSize(new Vector3()).length() || 1;   // the model's widest measurement
  const centre = box.getCenter(new Vector3());
  model.position.sub(centre);
  // Step back far enough that a sphere around the whole model fits the view, with a margin.
  const distance = (size / 2) / Math.sin((camera.fov * Math.PI) / 360) * 1.15;
  camera.near = size / 100;
  camera.far = size * 100;
  camera.position.copy(new Vector3(0.5, 0.3, 0.8).normalize().multiplyScalar(distance));
  camera.updateProjectionMatrix();
  controls.target.set(0, 0, 0);
  controls.minDistance = size * 0.3;
  controls.maxDistance = distance * 2;
  controls.update();
}

// Turns one <figure class="viewer3d"> into a live 3D view of the model at modelUrl.
export async function mount(figure, modelUrl) {
  const stage = figure.querySelector('.viewer3d-stage');
  let renderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    showMessage(figure, 'This phone or browser can’t show 3D, so here is a photo instead.');
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.domElement.setAttribute('aria-label', figure.dataset.label || '3D view');

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;   // soft studio light
  const camera = new PerspectiveCamera(35, 1, 0.01, 100);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enablePan = false;

  const draw = () => renderer.render(scene, camera);
  const fit = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  };
  controls.addEventListener('change', draw);   // redraw only when the visitor moves the model

  showMessage(figure, 'Loading the 3D model…');
  try {
    const gltf = await new GLTFLoader().loadAsync(modelUrl);
    scene.add(gltf.scene);
    frameModel(gltf.scene, camera, controls);
  } catch {
    showMessage(figure, 'The 3D model couldn’t be loaded, so here is a photo instead.');
    renderer.dispose();
    return;
  }

  stage.appendChild(renderer.domElement);
  figure.classList.add('viewer3d--live');
  new ResizeObserver(fit).observe(stage);
  fit();
  showMessage(figure, 'Drag to turn it. Pinch or scroll to zoom.');
}
