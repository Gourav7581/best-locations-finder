import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CELL, boardCells } from "./layout";

const THEMES = {
  stay: { ground: ["#4d9184", "#5aa392", "#438173"], centre: "#e3b45c", active: "#e3b45c", key: "#cddcff", keyPower: 1.9, sky: "#a9c4e6", ambient: 1.5 },
  mixed: { ground: ["#7fb08a", "#8dbb93", "#72a57f"], centre: "#b23a1c", active: "#e3b45c", key: "#fff1d8", keyPower: 2.4, sky: "#ffffff", ambient: 1.4 },
  eat: { ground: ["#e8d3a0", "#dfc78c", "#f0dfb6"], centre: "#b23a1c", active: "#b23a1c", key: "#fff1d8", keyPower: 2.6, sky: "#ffffff", ambient: 1.5 },
};
// Buildings are modelled for a tile of radius 0.5.
const MODEL_SCALE = CELL / 0.5;
const { damp, clamp } = THREE.MathUtils;

// Overshoots slightly, so buildings pop up like a paper model.
const popOut = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

function Ground({ theme }) {
  const mesh = useRef();

  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    boardCells.forEach((cell, index) => {
      matrix.setPosition(cell.x, -0.16 + ((index * 7) % 5) * 0.012, cell.z);
      mesh.current.setMatrixAt(index, matrix);
      mesh.current.setColorAt(index, color.set(cell.centre ? theme.centre : theme.ground[(index * 5) % 3]));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.instanceColor.needsUpdate = true;
  }, [theme]);

  return (
    <instancedMesh ref={mesh} args={[null, null, boardCells.length]} receiveShadow frustumCulled={false}>
      <cylinderGeometry args={[CELL * 0.96, CELL * 0.96, 0.3, 6]} />
      <meshStandardMaterial roughness={0.9} flatShading />
    </instancedMesh>
  );
}

function Windows({ floors, width, depth }) {
  const panes = [];
  for (let floor = 0; floor < floors; floor += 1) {
    [-0.24, 0, 0.24].forEach((x, column) => {
      const lit = (floor * 3 + column) % 4 !== 1;
      panes.push(
        <mesh key={`${floor}-${column}`} position={[x * width * 1.2, 0.17 + floor * 0.2, depth / 2 + 0.004]}>
          <planeGeometry args={[width * 0.17, 0.1]} />
          <meshBasicMaterial color={lit ? "#ffd27a" : "#5b6f7c"} />
        </mesh>
      );
    });
  }
  return panes;
}

function Hotel({ floors }) {
  const height = floors * 0.2 + 0.1;
  return (
    <>
      <mesh position={[0, height / 2, 0]} castShadow>
        <boxGeometry args={[0.52, height, 0.42]} />
        <meshStandardMaterial color="#f3ede0" />
      </mesh>
      <mesh position={[0, height + 0.025, 0]} castShadow>
        <boxGeometry args={[0.58, 0.05, 0.48]} />
        <meshStandardMaterial color="#c9532f" />
      </mesh>
      <Windows floors={floors} width={0.52} depth={0.42} />
    </>
  );
}

function GuestHouse() {
  return (
    <>
      <mesh position={[0, 0.15, 0]} castShadow>
        <boxGeometry args={[0.46, 0.3, 0.4]} />
        <meshStandardMaterial color="#f3ede0" />
      </mesh>
      <mesh position={[0, 0.42, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.4, 0.26, 4]} />
        <meshStandardMaterial color="#c9532f" flatShading />
      </mesh>
      <Windows floors={1} width={0.46} depth={0.4} />
    </>
  );
}

function Cup() {
  return (
    <>
      <mesh position={[0, 0.03, 0]} castShadow>
        <cylinderGeometry args={[0.32, 0.25, 0.05, 28]} />
        <meshStandardMaterial color="#ffffff" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.22, 0.15, 0.3, 28]} />
        <meshStandardMaterial color="#2f7a70" roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.352, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.185, 28]} />
        <meshStandardMaterial color="#a5673a" />
      </mesh>
      <mesh position={[0.24, 0.21, 0]} castShadow>
        <torusGeometry args={[0.08, 0.024, 10, 20]} />
        <meshStandardMaterial color="#2f7a70" roughness={0.35} />
      </mesh>
    </>
  );
}

function Stall() {
  return (
    <>
      <mesh position={[0, 0.12, 0.02]} castShadow>
        <boxGeometry args={[0.54, 0.24, 0.34]} />
        <meshStandardMaterial color="#8a5a3a" />
      </mesh>
      <mesh position={[0, 0.27, -0.13]} castShadow>
        <boxGeometry args={[0.54, 0.54, 0.05]} />
        <meshStandardMaterial color="#6d4429" />
      </mesh>
      {[0, 1, 2, 3, 4].map((stripe) => (
        <mesh key={stripe} position={[-0.248 + stripe * 0.124, 0.52, 0.07]} rotation={[0.42, 0, 0]} castShadow>
          <boxGeometry args={[0.124, 0.03, 0.46]} />
          <meshStandardMaterial color={stripe % 2 ? "#ffffff" : "#c9432a"} />
        </mesh>
      ))}
    </>
  );
}

// A domed pavilion, standing in for forts, palaces and other sights.
function Monument() {
  return (
    <>
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.36, 0.4, 0.1, 8]} />
        <meshStandardMaterial color="#d98f6c" flatShading />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((pillar) => (
        <mesh
          key={pillar}
          position={[Math.cos((pillar * Math.PI) / 3) * 0.25, 0.26, Math.sin((pillar * Math.PI) / 3) * 0.25]}
          castShadow
        >
          <cylinderGeometry args={[0.032, 0.032, 0.34, 8]} />
          <meshStandardMaterial color="#efc6a8" />
        </mesh>
      ))}
      <mesh position={[0, 0.45, 0]} castShadow>
        <cylinderGeometry args={[0.36, 0.33, 0.05, 24]} />
        <meshStandardMaterial color="#d98f6c" />
      </mesh>
      <mesh position={[0, 0.47, 0]} castShadow>
        <sphereGeometry args={[0.27, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#efc6a8" />
      </mesh>
      <mesh position={[0, 0.8, 0]}>
        <coneGeometry args={[0.025, 0.16, 8]} />
        <meshStandardMaterial color="#e3b45c" />
      </mesh>
    </>
  );
}

export const modelFor = (kind, item, index) => {
  if (item.description === "Monument") return <Monument />;
  if (["Cafe", "Restaurant"].includes(item.description)) return item.description === "Cafe" ? <Cup /> : <Stall />;
  if (kind === "eat") return <Stall />;
  return ["Hotel", "Resort", "Motel"].includes(item.description)
    ? <Hotel floors={2 + (index % 3)} />
    : <GuestHouse />;
};

function Place({ kind, item, index, tile, active, theme, reducedMotion }) {
  const group = useRef();
  const base = useRef();
  const age = useRef(0);
  const lift = useRef(0);

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05);
    age.current += step;
    const grow = reducedMotion ? 1 : popOut(clamp((age.current - 0.15 - index * 0.06) / 0.5, 0, 1));
    const goal = active ? 1 : 0;
    lift.current = reducedMotion ? goal : damp(lift.current, goal, 10, step);
    group.current.scale.setScalar(Math.max(0.001, grow * MODEL_SCALE * (1 + lift.current * 0.3)));
    group.current.position.y = lift.current * 0.14;
    base.current.visible = lift.current > 0.02;
    base.current.scale.y = Math.max(0.01, lift.current);
  });

  return (
    <group position={[tile.x, 0.02, tile.z]}>
      <mesh ref={base} position={[0, 0.02, 0]}>
        <cylinderGeometry args={[CELL * 0.96, CELL * 0.96, 0.24, 6]} />
        <meshStandardMaterial color={theme.active} flatShading />
      </mesh>
      <group ref={group}>{modelFor(kind, item, index)}</group>
    </group>
  );
}

function Rig({ tiles, labels, reducedMotion }) {
  const anchor = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera, size, clock }) => {
    const turn = reducedMotion ? 0 : Math.sin(clock.elapsedTime * 0.25) * 0.16;
    const distance = Math.max(18.5, 23 / (size.width / size.height));
    camera.position.set(Math.sin(turn) * distance * 0.7, distance * 0.71, Math.cos(turn) * distance * 0.7);
    camera.lookAt(0, 0, 0.1);
    camera.updateMatrixWorld();

    tiles.forEach((tile, index) => {
      const label = labels.current[index];
      if (!label) return;
      anchor.set(tile.x, 0.05, tile.z + CELL * 0.72).project(camera);
      const x = (anchor.x * 0.5 + 0.5) * size.width;
      const y = (0.5 - anchor.y * 0.5) * size.height;
      label.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    });
  }, -1);

  return null;
}

export default function Scene({ kind, items, tiles, labels, activeId, reducedMotion }) {
  const theme = THEMES[kind];

  return (
    <>
      <hemisphereLight args={[theme.sky, theme.ground[2], theme.ambient]} />
      <directionalLight
        position={[-5, 8, 5]}
        intensity={theme.keyPower}
        color={theme.key}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-normalBias={0.03}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
      />
      <Rig tiles={tiles} labels={labels} reducedMotion={reducedMotion} />
      <Ground theme={theme} />
      {items.map((item, index) => (
        <Place
          key={item.id}
          kind={kind}
          item={item}
          index={index}
          tile={tiles[index]}
          active={item.id === activeId}
          theme={theme}
          reducedMotion={reducedMotion}
        />
      ))}
    </>
  );
}
