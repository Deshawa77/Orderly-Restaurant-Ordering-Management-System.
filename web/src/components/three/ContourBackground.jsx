import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, MathUtils, Vector2 } from "three";
import { getPointerSpeed } from "../../hooks/usePointer.js";
import vertexShader from "./shaders/fullscreen.vert.glsl?raw";
import fragmentShader from "./shaders/contour.frag.glsl?raw";

// Full-screen shader plane drawn behind everything else in the scene.
export default function ContourBackground({ mode, pointer, reducedMotion }) {
  const material = useRef();
  const smoothMouse = useRef({ x: 0, y: 0, speed: 0 });

  // Created once - the values are updated every frame in useFrame
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAspect: { value: 1 },
      uMouse: { value: new Vector2(0, 0) },
      uSpeed: { value: 0 },
      uGlowCenter: { value: new Vector2(0.27, 0.5) },
      uColorBg: { value: new Color("#14100c") },
      uColorLine: { value: new Color("#3b2d21") },
      uColorGlow: { value: new Color("#f4a63a") },
    }),
    []
  );

  useFrame((state, delta) => {
    const u = material.current.uniforms;
    const mouse = smoothMouse.current;
    const isWide = state.size.width >= 960;

    // Ease towards the real pointer so the lines move smoothly
    mouse.x = MathUtils.damp(mouse.x, pointer.current.x, 4, delta);
    mouse.y = MathUtils.damp(mouse.y, pointer.current.y, 4, delta);
    mouse.speed = MathUtils.damp(mouse.speed, getPointerSpeed(pointer.current), 2, delta);

    u.uTime.value = reducedMotion ? 0 : state.clock.elapsedTime;
    u.uAspect.value = state.size.width / state.size.height;
    u.uMouse.value.set(mouse.x, mouse.y);
    u.uSpeed.value = mouse.speed;
    // Glow follows the dishes: left panel on desktop, top of the screen on mobile
    if (mode === "profile" || mode === "admin") {
      u.uGlowCenter.value.set(isWide ? 0.17 : 0.5, isWide ? 0.68 : 0.88);
    } else {
      u.uGlowCenter.value.set(isWide ? 0.27 : 0.5, isWide ? 0.7 : 0.82);
    }
  });

  return (
    <mesh frustumCulled={false} renderOrder={-1}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={material}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  );
}
