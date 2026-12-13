// Low-poly food models made only from basic three.js shapes, so there are
// no model files to download. flatShading gives the faceted, stylised look.

function Part({ color, children, ...props }) {
  return (
    <mesh {...props}>
      {children}
      <meshStandardMaterial color={color} flatShading roughness={0.65} />
    </mesh>
  );
}

// Seeds placed around the top of a dome (bun radius 0.64, squashed to 0.75)
const SESAME_SEEDS = [0, 1, 2, 3, 4, 5, 6].map((i) => {
  const angle = (i / 7) * Math.PI * 2;
  const tilt = i % 2 === 0 ? 0.55 : 0.85;
  return [
    0.64 * Math.sin(tilt) * Math.cos(angle),
    0.64 * Math.cos(tilt) * 0.75 + 0.14,
    0.64 * Math.sin(tilt) * Math.sin(angle),
  ];
});

export function Burger(props) {
  return (
    <group {...props}>
      <Part color="#d9954a" position={[0, -0.32, 0]}>
        <cylinderGeometry args={[0.62, 0.56, 0.22, 20]} />
      </Part>
      <Part color="#5b3220" position={[0, -0.13, 0]}>
        <cylinderGeometry args={[0.68, 0.68, 0.18, 20]} />
      </Part>
      <Part color="#f7c548" position={[0, -0.02, 0]} rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[1.18, 0.05, 1.18]} />
      </Part>
      <Part color="#79b04a" position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.76, 0.72, 0.06, 10]} />
      </Part>
      <Part color="#e04f36" position={[0, 0.09, 0]}>
        <cylinderGeometry args={[0.6, 0.6, 0.07, 18]} />
      </Part>
      <Part color="#e3a556" position={[0, 0.14, 0]} scale={[1, 0.75, 1]}>
        <sphereGeometry args={[0.64, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </Part>
      {SESAME_SEEDS.map((position, i) => (
        <Part key={i} color="#fbf0d9" position={position} scale={[1, 0.5, 1.6]}>
          <sphereGeometry args={[0.035, 6, 4]} />
        </Part>
      ))}
    </group>
  );
}

const SPRINKLE_COLOURS = ["#fbf0d9", "#7cc6e8", "#f4a63a", "#9ad06f"];
const SPRINKLES = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2 + (i % 3) * 0.2;
  const radius = 0.38 + (i % 2) * 0.12;
  return {
    position: [Math.cos(angle) * radius, Math.sin(angle) * radius, 0.27],
    rotation: [0, 0, angle * 2.3],
    color: SPRINKLE_COLOURS[i % SPRINKLE_COLOURS.length],
  };
});

export function Donut(props) {
  return (
    <group {...props}>
      <Part color="#d39a5c">
        <torusGeometry args={[0.44, 0.22, 10, 24]} />
      </Part>
      {/* Icing: a slightly thinner torus pushed forward so only the front shows */}
      <Part color="#ef7fa8" position={[0, 0, 0.07]} scale={[1.02, 1.02, 0.8]}>
        <torusGeometry args={[0.44, 0.2, 10, 24]} />
      </Part>
      {SPRINKLES.map((sprinkle, i) => (
        <Part key={i} color={sprinkle.color} position={sprinkle.position} rotation={sprinkle.rotation}>
          <boxGeometry args={[0.09, 0.025, 0.025]} />
        </Part>
      ))}
    </group>
  );
}

export function Coffee(props) {
  return (
    <group {...props}>
      <Part color="#f5eee2" position={[0, -0.42, 0]}>
        <cylinderGeometry args={[0.62, 0.55, 0.05, 24]} />
      </Part>
      <Part color="#f5eee2">
        <cylinderGeometry args={[0.38, 0.29, 0.72, 20]} />
      </Part>
      <Part color="#4a2b19" position={[0, 0.355, 0]}>
        <cylinderGeometry args={[0.34, 0.34, 0.02, 20]} />
      </Part>
      <Part color="#f5eee2" position={[0.38, 0.02, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <torusGeometry args={[0.16, 0.05, 6, 12, Math.PI]} />
      </Part>
    </group>
  );
}

// A pizza slice is just a thin cylinder with a small thetaLength (a wedge).
// thetaLength = PI/4 gives a 45 degree slice.
const SLICE = Math.PI / 4;
const PEPPERONI = [
  [SLICE * 0.5, 0.42],
  [SLICE * 0.3, 0.72],
  [SLICE * 0.72, 0.68],
].map(([angle, radius]) => [Math.sin(angle) * radius, 0.06, Math.cos(angle) * radius]);

export function PizzaSlice(props) {
  return (
    <group {...props}>
      {/* Move the slice so it spins around its middle, not its tip */}
      <group position={[-0.22, 0, -0.55]}>
        <Part color="#c98638">
          <cylinderGeometry args={[1.06, 1.06, 0.12, 12, 1, false, 0, SLICE]} />
        </Part>
        <Part color="#f6c95d" position={[0, 0.04, 0]}>
          <cylinderGeometry args={[0.94, 0.94, 0.06, 12, 1, false, 0, SLICE]} />
        </Part>
        {PEPPERONI.map((position, i) => (
          <Part key={i} color="#b9332a" position={position}>
            <cylinderGeometry args={[0.1, 0.1, 0.03, 12]} />
          </Part>
        ))}
      </group>
    </group>
  );
}

export function Tomato(props) {
  return (
    <group {...props}>
      <Part color="#e2452f">
        <icosahedronGeometry args={[0.22, 1]} />
      </Part>
      <Part color="#5f9e3c" position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.02, 0.03, 0.1, 5]} />
      </Part>
    </group>
  );
}

export function Leaf(props) {
  return (
    <Part color="#6fae45" scale={[0.32, 0.06, 0.16]} {...props}>
      <sphereGeometry args={[1, 8, 6]} />
    </Part>
  );
}

export function Olive(props) {
  return (
    <Part color="#3a3a24" scale={[1, 0.8, 0.8]} {...props}>
      <icosahedronGeometry args={[0.13, 1]} />
    </Part>
  );
}
