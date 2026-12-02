---
name: threejs
description: Build interactive 3D web experiences with Three.js — scenes, product viewers, 3D hero sections, data visualizations in 3D, particle effects, shaders, GLTF model viewers, simple browser games and WebXR. Use this skill whenever the user mentions Three.js, three, WebGL, WebGPU, 3D on a website, a rotating/spinning model, a .glb/.gltf file, orbit controls, shaders, particles, or wants "something 3D" in the browser, even if they never name the library. Also use it to debug a black or blank canvas, stretched rendering, washed-out colors, or slow frame rates in an existing Three.js project.
---

# Three.js

Three.js (https://threejs.org) is the standard JavaScript library for 3D in the browser. It wraps WebGL (and, newer, WebGPU) in a scene graph: you build a `Scene` of `Mesh`es (geometry + material), light it, and draw it from a `Camera` with a `Renderer` every frame.

Latest release when this skill was written: **r187 (`three@0.187.0`)**. Pin an exact version in every import — the API shifts between releases, and an unpinned URL can break a working page overnight.

## Pick the setup first

| Situation | Setup |
|---|---|
| Single HTML file, demo, artifact, CodePen-style page | Import map + CDN (see `assets/starter.html`) |
| Existing npm/Vite/Next project | `npm install three@0.187.0` (+ `@types/three` for TS) |
| React project | `@react-three/fiber` + `@react-three/drei` — see `references/react-three-fiber.md` |

Addons (controls, loaders, post-processing) live under `three/addons/...` — **not** `three/examples/jsm/...` in new code (that old path still works but is legacy).

For a quick start, copy `assets/starter.html`: it has a working import map, resize handling, orbit controls, lights and an animation loop. Build on it rather than retyping boilerplate.

## The core skeleton (and why each line is there)

```js
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // cap: 3x phones would render 9x pixels
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 100);
camera.position.set(3, 2, 5);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; // needs controls.update() every frame

scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 2));
const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.position.set(5, 10, 7);
scene.add(sun);

const mesh = new THREE.Mesh(
  new THREE.BoxGeometry(1, 1, 1),
  new THREE.MeshStandardMaterial({ color: 0x4f8cff, roughness: 0.4 })
);
scene.add(mesh);

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = clock.getDelta();
  mesh.rotation.y += dt * 0.8; // time-based, so speed is the same at 60Hz and 144Hz
  controls.update();
  renderer.render(scene, camera);
});

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix(); // forgetting this = stretched image
  renderer.setSize(innerWidth, innerHeight);
});
```

Use `renderer.setAnimationLoop` instead of a hand-rolled `requestAnimationFrame` — it's required for WebXR and works the same otherwise.

When the canvas sits inside a container (not full-window), size from the container's `clientWidth/clientHeight` and use a `ResizeObserver` instead of the window resize event.

## Things that commonly go wrong

- **Black screen with a `MeshStandardMaterial`** → no lights, or lights too weak. Since r155 lighting is physically based; intensities around 1–3 for directional/hemisphere lights, and point/spot lights need much larger values (they decay with distance) — try 20–100 and adjust. `MeshBasicMaterial` ignores lights, handy to test geometry.
- **Nothing visible at all** → camera inside the object or looking away; object outside `near`/`far`; forgot `scene.add`. Add `new THREE.AxesHelper(2)` to orient yourself.
- **Washed-out or too-dark textures** → color textures need `texture.colorSpace = THREE.SRGBColorSpace`. Data maps (normal, roughness, metalness) must stay linear. GLTFLoader sets this correctly on its own.
- **Model loads but is huge/tiny/off-center** → frame it with `Box3`: compute `new THREE.Box3().setFromObject(model)`, recentre it, and place the camera from the box size. See `references/recipes.md`.
- **Realistic models look flat** → give PBR materials an environment: `scene.environment = pmrem.fromScene(new RoomEnvironment()).texture` (see recipes). This matters more than adding lights.
- **Jank / low FPS** → too many draw calls. Reuse geometries and materials, use `InstancedMesh` for many copies of the same thing, cap pixel ratio at 2, keep shadow maps small and few, and don't create objects inside the animation loop.
- **Memory leak in SPA/route changes** → call `.dispose()` on geometries, materials, textures and the renderer, and `setAnimationLoop(null)`.
- **CORS error loading a model/texture from `file://`** → serve the folder (`npx serve .` or `python3 -m http.server`); browsers block local file loads.

## Choosing pieces

- **Materials**: `MeshStandardMaterial` (default PBR choice), `MeshPhysicalMaterial` (glass, clearcoat, sheen — costlier), `MeshBasicMaterial` (unlit, UI/flat), `MeshToonMaterial` (cel-shaded), `ShaderMaterial` (custom GLSL).
- **Models**: use glTF/GLB (`GLTFLoader`). Compressed models need `DRACOLoader` or `KTX2Loader` / Meshopt set on the loader. Other formats (OBJ, FBX) work but convert to GLB when you can.
- **Controls**: `OrbitControls` (product viewers), `MapControls` (top-down maps), `PointerLockControls` (first-person), `TransformControls` (editors).
- **Picking/clicking objects**: `Raycaster` with normalized pointer coordinates.
- **Post-processing**: `EffectComposer` + `RenderPass` + passes such as `UnrealBloomPass`, then `OutputPass` last so tone mapping and color space are applied.
- **Text**: for labels, prefer HTML overlays or `CSS2DRenderer`; 3D text via `TextGeometry` needs a typeface JSON font.
- **WebGPU**: `import * as THREE from 'three/webgpu'` gives `WebGPURenderer` (falls back to WebGL2) and node materials / TSL instead of GLSL. Use it when the user asks for WebGPU or compute shaders; otherwise `WebGLRenderer` is the safer, better-documented default. Its `init()` is async — `await renderer.init()` before the first render if not using `setAnimationLoop`.

`references/recipes.md` has copy-ready code for: loading and framing a GLB, environment lighting, shadows, raycast clicking, instancing, particles, a custom shader, bloom, scroll-driven camera, and cleanup.

## Quality bar

- Respect `prefers-reduced-motion`: slow or stop auto-rotation.
- Keep the page usable without WebGL: put meaningful HTML content around the canvas, and show a fallback message if `WebGLRenderer` throws.
- On a page with other content, don't let the canvas steal page scroll on mobile unless the user wants that (`controls.enableZoom = false` or `touch-action` handling).
- Verify in a real browser before calling it done: open the page (Playwright is fine), check the console for errors, and take a screenshot to confirm something actually renders — a blank canvas produces no error. When taking the screenshot headless, launch Chromium with `--use-angle=swiftshader` or `--enable-unsafe-swiftshader` if WebGL fails to start.
- Only use models and textures you are allowed to use; say where each asset came from.
