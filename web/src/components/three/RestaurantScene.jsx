import { useState } from "react";
import { Canvas } from "@react-three/fiber";
import ContourBackground from "./ContourBackground.jsx";
import FloatingDishes from "./FloatingDishes.jsx";
import { usePointer } from "../../hooks/usePointer.js";

// The one and only WebGL canvas. It stays mounted while the user moves
// between pages, so the scene can animate from one page to the next
// instead of reloading. It is fixed behind the page and ignores clicks.
export default function RestaurantScene({ mode, reducedMotion }) {
  const pointer = usePointer();
  const [ready, setReady] = useState(false);

  // Cap the pixel ratio - a 3x phone screen would be far too expensive
  const dpr = window.innerWidth > 768 ? [1, 1.25] : [1, 2];

  return (
    <div className={ready ? "scene is-ready" : "scene"} aria-hidden="true">
      <Canvas
        dpr={dpr}
        camera={{ position: [0, 0, 6], fov: 40 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        frameloop={reducedMotion ? "demand" : "always"}
        onCreated={() => setReady(true)}
      >
        <ambientLight intensity={0.55} />
        <directionalLight position={[3, 4, 5]} intensity={2.2} color="#fff1dc" />
        <directionalLight position={[-4, 2, -3]} intensity={1.4} color="#ffb36b" />
        <pointLight position={[-3, -1.5, 2.5]} intensity={18} color="#f4a63a" />

        <ContourBackground mode={mode} pointer={pointer} reducedMotion={reducedMotion} />
        <FloatingDishes mode={mode} pointer={pointer} reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
}
