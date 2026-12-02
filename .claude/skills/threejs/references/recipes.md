# Three.js recipes (r187)

All snippets assume `import * as THREE from 'three'` and an existing `scene`, `camera`, `renderer`, `controls`.

## Contents
1. Load and frame a GLB
2. Environment lighting
3. Shadows
4. Click / hover objects (raycasting)
5. Many copies (InstancedMesh)
6. Particles
7. Custom shader
8. Bloom post-processing
9. Scroll-driven camera
10. Cleanup / dispose

## 1. Load and frame a GLB
```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const draco = new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/libs/draco/gltf/');
const loader = new GLTFLoader().setDRACOLoader(draco);

const gltf = await loader.loadAsync('model.glb');
const model = gltf.scene;
scene.add(model);

// Center and frame
const box = new THREE.Box3().setFromObject(model);
const size = box.getSize(new THREE.Vector3()).length();
const center = box.getCenter(new THREE.Vector3());
model.position.sub(center);
camera.near = size / 100; camera.far = size * 100; camera.updateProjectionMatrix();
camera.position.set(size * 0.6, size * 0.4, size * 0.8);
controls.target.set(0, 0, 0); controls.update();

// Animations shipped in the file
const mixer = new THREE.AnimationMixer(model);
gltf.animations.forEach(clip => mixer.clipAction(clip).play());
// in the loop: mixer.update(dt);
```

## 2. Environment lighting
```js
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
```
For an HDR file: `import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'` (newer releases also ship `HDRLoader`), load it, set `texture.mapping = THREE.EquirectangularReflectionMapping`, assign to `scene.environment` (and `scene.background` if wanted).

## 3. Shadows
```js
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 30 });
mesh.castShadow = true;
ground.receiveShadow = true;
// GLB: model.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
```
Keep the shadow camera tight around the scene — a huge frustum gives blurry, blocky shadows.

## 4. Click / hover objects
```js
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
renderer.domElement.addEventListener('pointerdown', e => {
  const r = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(clickables, true)[0];
  if (hit) console.log(hit.object.name, hit.point);
});
```
Ignore clicks that were really drags (compare pointerdown/pointerup positions) when OrbitControls is on.

## 5. Many copies (InstancedMesh)
```js
const count = 5000;
const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05), new THREE.MeshStandardMaterial(), count);
const m = new THREE.Matrix4(), c = new THREE.Color();
for (let i = 0; i < count; i++) {
  m.setPosition((Math.random() - .5) * 10, (Math.random() - .5) * 10, (Math.random() - .5) * 10);
  inst.setMatrixAt(i, m);
  inst.setColorAt(i, c.setHSL(Math.random(), .7, .6));
}
inst.instanceMatrix.needsUpdate = true;
scene.add(inst);
```
One draw call instead of 5000.

## 6. Particles
```js
const n = 20000, pos = new Float32Array(n * 3);
for (let i = 0; i < pos.length; i++) pos[i] = (Math.random() - .5) * 20;
const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
const points = new THREE.Points(geo, new THREE.PointsMaterial({
  size: 0.05, color: 0x88ccff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
}));
scene.add(points);
```
Animate on the GPU (shader uniform `uTime`) rather than rewriting the array every frame when counts are large; if you do update it on the CPU, set `geo.attributes.position.needsUpdate = true`.

## 7. Custom shader
```js
const mat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0x4f8cff) } },
  vertexShader: /* glsl */`
    uniform float uTime; varying vec2 vUv;
    void main() {
      vUv = uv;
      vec3 p = position; p.z += sin(p.x * 4.0 + uTime) * 0.1;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: /* glsl */`
    uniform vec3 uColor; varying vec2 vUv;
    void main() { gl_FragColor = vec4(uColor * (0.5 + vUv.y), 1.0); }`
});
// loop: mat.uniforms.uTime.value = clock.getElapsedTime();
```
To tweak a built-in material instead, use `material.onBeforeCompile`.

## 8. Bloom
```js
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.8, 0.4, 0.85));
composer.addPass(new OutputPass());
// loop: composer.render() instead of renderer.render(); on resize: composer.setSize(w, h)
```

## 9. Scroll-driven camera
```js
let progress = 0;
addEventListener('scroll', () => {
  progress = scrollY / (document.body.scrollHeight - innerHeight);
}, { passive: true });
// loop: ease toward target instead of snapping
// camera.position.lerp(new THREE.Vector3(0, 1 - progress * 2, 5 - progress * 3), 0.08);
// camera.lookAt(0, 0, 0);
```
Use a fixed-position canvas behind normal HTML sections.

## 10. Cleanup
```js
renderer.setAnimationLoop(null);
scene.traverse(o => {
  o.geometry?.dispose();
  [].concat(o.material ?? []).forEach(m => {
    Object.values(m).forEach(v => v?.isTexture && v.dispose());
    m.dispose();
  });
});
controls.dispose();
renderer.dispose();
renderer.domElement.remove();
```
