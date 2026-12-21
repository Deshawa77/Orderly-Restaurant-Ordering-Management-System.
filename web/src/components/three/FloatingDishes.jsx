import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils } from "three";
import { Burger, Donut, Coffee, PizzaSlice, Tomato, Leaf, Olive } from "./Dishes.jsx";

const RING_RADIUS = 1.6;
const CAMERA_Z = 6; // must match the camera position in RestaurantScene

// The four main dishes sit on a ring. Each page turns the ring so a
// different dish faces the camera: burger for sign in, pizza for sign up,
// coffee once you're logged in.
const DISHES = [
  { name: "burger", angle: 0, Model: Burger, scale: 1 },
  // The slice is flat, so it is tilted towards the camera and barely spins
  { name: "pizza", angle: Math.PI / 2, Model: PizzaSlice, scale: 1.35, tilt: 1.15, spin: 0.05 },
  { name: "donut", angle: Math.PI, Model: Donut, scale: 1.05 },
  { name: "coffee", angle: Math.PI * 1.5, Model: Coffee, scale: 1 },
];

const FRONT_DISH = {
  login: "burger",
  signup: "pizza",
  forgot: "donut",
  home: "coffee",
  profile: "donut",
};

// On the profile page the content needs the space, so the dishes
// shrink into the top-left corner
const COMPACT_MODES = ["profile"];

// Small garnish that drifts around the ring the other way
const GARNISH = [
  { Model: Tomato, position: [1.9, 1.0, 0.6] },
  { Model: Tomato, position: [-2.1, -0.5, 0.2] },
  { Model: Leaf, position: [-1.4, 1.25, 1.0] },
  { Model: Leaf, position: [1.2, -0.7, 1.1] },
  { Model: Olive, position: [0.3, 1.4, -1.2] },
  { Model: Olive, position: [-0.6, -0.8, 0.9] },
];

// Gently bobs and spins whatever is inside it
function Bobbing({ offset, speed = 1, spin = 0.25, reducedMotion, children, ...props }) {
  const group = useRef();

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime * speed + offset;
    group.current.position.y = Math.sin(t) * 0.12;
    group.current.rotation.y = t * spin;
    group.current.rotation.z = Math.sin(t * 0.7) * 0.08;
  });

  return (
    <group {...props}>
      <group ref={group}>{children}</group>
    </group>
  );
}

export default function FloatingDishes({ mode, pointer, reducedMotion }) {
  const root = useRef();
  const ring = useRef();
  const garnish = useRef();
  const invalidate = useThree((state) => state.invalidate);

  // In reduced-motion mode the canvas only redraws on demand
  useEffect(() => {
    invalidate();
  }, [mode, invalidate]);

  useFrame((state, delta) => {
    const { viewport, size } = state;
    const isWide = size.width >= 960;

    // Where the dishes should be: upper half of the left panel on desktop,
    // a smaller version at the top of the screen on phones.
    // The dish at the front of the ring is closer to the camera (z = ring
    // radius), so perspective pushes it outwards. Dividing by that factor
    // puts the front dish where we actually want it on screen.
    const compact = COMPACT_MODES.includes(mode);
    let scale;
    let x;
    let y;
    if (isWide) {
      if (compact) {
        scale = Math.min(viewport.width / 22, viewport.height / 10);
        x = -viewport.width * 0.33;
      } else {
        scale = Math.min(viewport.width / 12, viewport.height / 6.2);
        x = -viewport.width * 0.25;
      }
      y = compact ? viewport.height * 0.16 : viewport.height * 0.2;
    } else {
      scale = compact
        ? Math.min(viewport.width / 7, viewport.height / 14)
        : Math.min(viewport.width / 4.6, viewport.height / 9);
      x = 0;
      // Compact pages: sit in the gap between the top bar and the content
      y = compact ? viewport.height * 0.26 : viewport.height * 0.32;
    }
    const perspective = CAMERA_Z / (CAMERA_Z - RING_RADIUS * scale);
    const target = { x: x / perspective, y: y / perspective, scale };

    const front = DISHES.find((dish) => dish.name === FRONT_DISH[mode]) || DISHES[0];
    const ringAngle = -front.angle + pointer.current.x * 0.35;
    const tiltX = -pointer.current.y * 0.18 + 0.12;

    if (reducedMotion) {
      // No easing - jump straight to the final pose
      root.current.position.set(target.x, target.y, 0);
      root.current.scale.setScalar(target.scale);
      ring.current.rotation.y = -front.angle;
      return;
    }

    root.current.position.x = MathUtils.damp(root.current.position.x, target.x, 3, delta);
    root.current.position.y = MathUtils.damp(root.current.position.y, target.y, 3, delta);
    root.current.scale.setScalar(MathUtils.damp(root.current.scale.x, target.scale, 3, delta));

    ring.current.rotation.y = MathUtils.damp(ring.current.rotation.y, ringAngle, 2.5, delta);
    root.current.rotation.x = MathUtils.damp(root.current.rotation.x, tiltX, 2.5, delta);
    garnish.current.rotation.y -= delta * 0.12;
  });

  return (
    <group ref={root}>
      <group ref={ring}>
        {DISHES.map(({ name, angle, Model, scale, tilt = 0.25, spin = 0.25 }, i) => (
          <Bobbing
            key={name}
            offset={i * 1.7}
            spin={spin}
            reducedMotion={reducedMotion}
            position={[Math.sin(angle) * RING_RADIUS, 0, Math.cos(angle) * RING_RADIUS]}
          >
            <Model scale={scale} rotation={[tilt, 0, 0]} />
          </Bobbing>
        ))}
      </group>

      <group ref={garnish}>
        {GARNISH.map(({ Model, position }, i) => (
          <Bobbing key={i} offset={i * 0.9} speed={1.4} spin={0.8} reducedMotion={reducedMotion} position={position}>
            <Model />
          </Bobbing>
        ))}
      </group>
    </group>
  );
}
