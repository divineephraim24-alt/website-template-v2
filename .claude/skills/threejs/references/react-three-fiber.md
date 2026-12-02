# React: react-three-fiber + drei

In React projects, use `@react-three/fiber` (R3F) rather than wiring Three.js by hand — it maps the scene graph to JSX and handles the render loop, resizing and disposal.

```bash
npm install three @react-three/fiber @react-three/drei
```

Match R3F's major version to React: R3F v9 for React 19, v8 for React 18. Check the project's `react` version first.

```jsx
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Environment, useGLTF } from '@react-three/drei';
import { useRef, Suspense } from 'react';

function Spinner() {
  const ref = useRef();
  useFrame((_, dt) => { ref.current.rotation.y += dt; }); // mutate refs, never setState per frame
  return (
    <mesh ref={ref}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#4f8cff" />
    </mesh>
  );
}

function Model() {
  const { scene } = useGLTF('/model.glb');
  return <primitive object={scene} />;
}

export default function App() {
  return (
    <Canvas camera={{ position: [3, 2, 5], fov: 50 }} dpr={[1, 2]}>
      <Environment preset="city" />
      <Spinner />
      <Suspense fallback={null}><Model /></Suspense>
      <OrbitControls enableDamping />
    </Canvas>
  );
}
```

Notes:
- The `<Canvas>` fills its parent — give the parent a height.
- `Environment preset` fetches HDRs from a CDN; for offline/self-hosted use pass `files="/my.hdr"`.
- Useful drei helpers: `Center`, `Bounds` (auto-frame), `Html` (DOM labels), `Text`, `ContactShadows`, `Instances`, `useTexture`, `ScrollControls`.
- Next.js: the canvas component must be a client component (`'use client'`), and often loaded with `dynamic(..., { ssr: false })`.
- Effects: `@react-three/postprocessing` (`EffectComposer`, `Bloom`).
