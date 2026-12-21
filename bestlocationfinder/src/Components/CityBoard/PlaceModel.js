import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import MapBoundary from "../MapBoundary";
import { prefersReducedMotion } from "../../hooks";
import { modelFor } from "./Scene";

const GROUND = {
  stay: ["#4d9184", "#5aa392", "#438173"],
  eat: ["#e8d3a0", "#dfc78c", "#f0dfb6"],
  see: ["#7fb08a", "#8dbb93", "#72a57f"],
};
const HEX = 0.62;

function Turntable({ kind, description, drag, reducedMotion }) {
  const group = useRef();
  const tiles = useMemo(() => {
    const ring = Array.from({ length: 6 }, (_, index) => {
      const angle = (index * Math.PI) / 3;
      return [Math.cos(angle) * HEX * Math.sqrt(3), Math.sin(angle) * HEX * Math.sqrt(3)];
    });
    return [[0, 0], ...ring];
  }, []);

  useFrame(({ camera, clock, size }) => {
    camera.position.set(0, 2.5, Math.max(5.4, 5.2 / (size.width / size.height)));
    camera.lookAt(0, 0.32, 0);
    const sway = reducedMotion ? -0.4 : Math.sin(clock.elapsedTime * 0.4) * 0.55;
    group.current.rotation.y = sway + drag.current.turn;
  });

  return (
    <group ref={group}>
      {tiles.map(([x, z], index) => (
        <mesh key={index} position={[x, -0.15 - (index % 3) * 0.04, z]} receiveShadow castShadow>
          <cylinderGeometry args={[HEX * 0.97, HEX * 0.97, 0.3, 6]} />
          <meshStandardMaterial color={GROUND[kind][index % 3]} roughness={0.9} flatShading />
        </mesh>
      ))}
      <group scale={1.7}>
        {modelFor(kind, { description: kind === "see" ? "Monument" : description }, 1)}
      </group>
    </group>
  );
}

// A turning model of the kind of place, for pages that have no real photo.
function PlaceModel({ kind, description }) {
  const stage = useRef();
  const drag = useRef({ turn: 0, from: null });
  const [visible, setVisible] = useState(true);
  const [reducedMotion] = useState(prefersReducedMotion);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  const release = () => { drag.current.from = null; };

  return (
    <div
      className="place-model"
      ref={stage}
      aria-hidden="true"
      onPointerDown={(event) => {
        drag.current.from = { x: event.clientX, turn: drag.current.turn };
      }}
      onPointerMove={(event) => {
        const { from } = drag.current;
        if (from) drag.current.turn = from.turn + (event.clientX - from.x) * 0.01;
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
    >
      <MapBoundary>
        <Canvas shadows="percentage" dpr={[1, 1.75]} frameloop={visible ? "always" : "never"} camera={{ fov: 34 }}>
          <hemisphereLight args={["#ffffff", GROUND[kind][2], kind === "stay" ? 1.5 : 1.6]} />
          <directionalLight
            position={[-3, 5, 4]}
            intensity={2.3}
            color={kind === "stay" ? "#cddcff" : "#fff1d8"}
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-normalBias={0.02}
          />
          <Turntable kind={kind} description={description} drag={drag} reducedMotion={reducedMotion} />
        </Canvas>
      </MapBoundary>
    </div>
  );
}

export default PlaceModel;
