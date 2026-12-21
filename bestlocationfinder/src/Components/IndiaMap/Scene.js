import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { HEX_RADIUS, buildColumns, heightAt, project } from "./terrain";

const DELHI = { latitude: 28.61, longitude: 77.21 };
const INTRO_SECONDS = 2.2;
const { damp, clamp, degToRad } = THREE.MathUtils;

const toWorld = ({ longitude, latitude }, lift = 0) => {
  const [x, z] = project(longitude, latitude);
  return new THREE.Vector3(x, heightAt(longitude, latitude) + lift, z);
};

const easeOut = (t) => 1 - (1 - t) ** 3;

// Hexagonal columns that rise from south to north, then lift under the pointer.
function Terrain({ pointer, reducedMotion }) {
  const mesh = useRef();
  const started = useRef(null);
  const settled = useRef(false);
  const columns = useMemo(buildColumns, []);
  const lifts = useMemo(() => new Float32Array(columns.length), [columns]);
  const geometry = useMemo(() => {
    const shape = new THREE.CylinderGeometry(HEX_RADIUS * 0.95, HEX_RADIUS * 0.95, 1, 6);
    shape.translate(0, 0.5, 0);
    return shape;
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    columns.forEach((column, index) => {
      matrix.makeScale(1, reducedMotion ? column.height : 0.001, 1);
      matrix.setPosition(column.x, 0, column.z);
      mesh.current.setMatrixAt(index, matrix);
      mesh.current.setColorAt(index, color.setRGB(...column.color, THREE.SRGBColorSpace));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.instanceColor.needsUpdate = true;
  }, [columns, reducedMotion]);

  useFrame(({ clock }, delta) => {
    if (reducedMotion || !mesh.current) return;
    if (started.current === null) started.current = clock.elapsedTime;
    const elapsed = clock.elapsedTime - started.current;
    const introDone = elapsed > INTRO_SECONDS;
    const hover = pointer.current.ground;
    if (introDone && !hover && settled.current) return;

    const { array } = mesh.current.instanceMatrix;
    const blend = 1 - Math.exp(-9 * Math.min(delta, 0.05));
    let moving = false;

    for (let i = 0; i < columns.length; i += 1) {
      const column = columns[i];
      let target = 0;
      if (hover) {
        const distance = (column.x - hover.x) ** 2 + (column.z - hover.z) ** 2;
        if (distance < 1) target = 0.3 * Math.exp(-distance * 6);
      }
      lifts[i] += (target - lifts[i]) * blend;
      if (lifts[i] > 0.002) moving = true;

      const delay = ((4.4 - column.z) / 9) * 1.3;
      const rise = introDone ? 1 : easeOut(clamp((elapsed - delay) / 0.9, 0, 1));
      // Element 5 of a column's matrix is its vertical scale.
      array[i * 16 + 5] = Math.max(0.001, column.height * rise + lifts[i]);
    }
    settled.current = introDone && !moving;
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[geometry, null, columns.length]} castShadow receiveShadow frustumCulled={false}>
      <meshStandardMaterial roughness={0.82} flatShading />
    </instancedMesh>
  );
}

// Lines of latitude and longitude on the sea, every five degrees.
function Graticule() {
  const geometry = useMemo(() => {
    const points = [];
    for (let longitude = 55; longitude <= 110; longitude += 5) {
      const [x, top] = project(longitude, 45);
      points.push(x, 0, top, x, 0, project(longitude, 0)[1]);
    }
    for (let latitude = 0; latitude <= 45; latitude += 5) {
      const [left, z] = project(55, latitude);
      points.push(left, 0, z, project(110, latitude)[0], 0, z);
    }
    const lines = new THREE.BufferGeometry();
    lines.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    return lines;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <lineSegments geometry={geometry} position={[0, -0.01, 0]}>
      <lineBasicMaterial color="#6fa39c" transparent opacity={0.28} />
    </lineSegments>
  );
}

function Pin({ city, reducedMotion }) {
  const pin = useRef();
  const ring = useRef();
  const age = useRef(0);
  const position = useMemo(() => toWorld(city), [city]);

  useEffect(() => { age.current = 0; }, [city]);

  useFrame((_, delta) => {
    age.current += Math.min(delta, 0.05);
    const drop = reducedMotion ? 1 : easeOut(clamp((age.current - 0.7) / 0.55, 0, 1));
    pin.current.position.y = (1 - drop) * 2.4;
    pin.current.visible = drop > 0;
    const pulse = reducedMotion ? 0.4 : (age.current * 0.55) % 1;
    ring.current.visible = drop === 1;
    ring.current.scale.setScalar(0.4 + pulse * 1.6);
    ring.current.material.opacity = (1 - pulse) * 0.85;
  });

  return (
    <group position={position}>
      <group ref={pin}>
        <mesh position={[0, 0.34, 0]} castShadow>
          <sphereGeometry args={[0.1, 24, 18]} />
          <meshStandardMaterial color="#c23f1f" roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.14, 0]} castShadow>
          <cylinderGeometry args={[0.018, 0.008, 0.3, 10]} />
          <meshStandardMaterial color="#10302f" roughness={0.4} />
        </mesh>
      </group>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.07, 0]}>
        <ringGeometry args={[0.16, 0.19, 48]} />
        <meshBasicMaterial color="#c23f1f" transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

// The journey from the previously viewed city to the new one.
function Route({ from, to, reducedMotion }) {
  const plane = useRef();
  const progress = useRef(0);
  const { curve, geometry } = useMemo(() => {
    const start = toWorld(from, 0.05);
    const end = toWorld(to, 0.05);
    const middle = start.clone().lerp(end, 0.5);
    middle.y = 0.9 + start.distanceTo(end) * 0.45;
    const path = new THREE.QuadraticBezierCurve3(start, middle, end);
    return { curve: path, geometry: new THREE.TubeGeometry(path, 80, 0.014, 6) };
  }, [from, to]);

  useEffect(() => {
    progress.current = reducedMotion ? 1 : 0;
    return () => geometry.dispose();
  }, [geometry, reducedMotion]);

  useFrame((_, delta) => {
    progress.current = Math.min(1, progress.current + Math.min(delta, 0.05) / 1.5);
    const t = easeOut(progress.current);
    geometry.setDrawRange(0, Math.floor(80 * t) * 36);
    curve.getPoint(t, plane.current.position);
    plane.current.lookAt(curve.getPoint(Math.min(1, t + 0.01)));
    plane.current.visible = progress.current < 1;
  });

  return (
    <>
      <mesh geometry={geometry}><meshBasicMaterial color="#10302f" transparent opacity={0.6} /></mesh>
      <group ref={plane}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <coneGeometry args={[0.045, 0.28, 10]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh castShadow><boxGeometry args={[0.32, 0.012, 0.075]} /><meshStandardMaterial color="#ffffff" /></mesh>
        <mesh position={[0, 0.045, -0.11]}><boxGeometry args={[0.012, 0.09, 0.05]} /><meshStandardMaterial color="#c23f1f" /></mesh>
      </group>
    </>
  );
}

function CameraRig({ city, pointer, reducedMotion }) {
  const view = useRef(null);
  const target = useMemo(() => (city ? toWorld(city) : new THREE.Vector3(0.1, 0, 0.1)), [city]);

  useFrame(({ camera, size }, delta) => {
    const wide = size.width >= 900;
    const aspect = size.width / size.height;
    const fitted = Math.max(14.2, 8.9 / (0.555 * aspect * (wide ? 0.6 : 1)));
    const goal = {
      distance: city ? (wide ? 5.6 : 6.4) : fitted,
      elevation: degToRad(city ? 36 : 54),
      // Shifts the picture so the map sits beside the text on wide screens.
      shift: wide ? 0.2 : 0,
    };

    if (!view.current) {
      view.current = { ...goal, x: target.x, y: target.y, z: target.z, turn: reducedMotion ? 0 : -0.5 };
    }
    const now = view.current;
    const step = Math.min(delta, 0.05);
    const ease = (key, value, speed = 2.4) => {
      now[key] = reducedMotion ? value : damp(now[key], value, speed, step);
    };
    ease("x", target.x);
    ease("y", target.y);
    ease("z", target.z);
    ease("distance", goal.distance, 1.9);
    ease("elevation", goal.elevation, 1.9);
    ease("turn", pointer.current.drag + (reducedMotion ? 0 : pointer.current.x * 0.1));

    const flat = Math.cos(now.elevation) * now.distance;
    camera.position.set(
      now.x + Math.sin(now.turn) * flat,
      now.y + Math.sin(now.elevation) * now.distance,
      now.z + Math.cos(now.turn) * flat
    );
    camera.lookAt(now.x, now.y, now.z);
    camera.setViewOffset(size.width, size.height, -size.width * goal.shift, 0, size.width, size.height);
    camera.updateMatrixWorld();
  }, -2);

  return null;
}

// Lowers the drawing resolution on devices that cannot keep the map smooth.
function QualityGuard() {
  const setDpr = useThree((state) => state.setDpr);
  const sample = useRef({ frames: 0, seconds: 0, level: 0 });

  useFrame((_, delta) => {
    const now = sample.current;
    // Long gaps come from a hidden tab or a pause, not from slow drawing.
    if (delta > 0.25 || now.level === 2) return;
    now.frames += 1;
    now.seconds += delta;
    if (now.seconds < 2) return;
    if (now.frames / now.seconds < 32) {
      now.level += 1;
      setDpr(now.level === 1 ? 1 : 0.7);
    }
    now.frames = 0;
    now.seconds = 0;
  });

  return null;
}

// Finds the point on the map under the pointer.
function PointerGround({ pointer }) {
  const { camera } = useThree();
  const tools = useMemo(() => ({
    ray: new THREE.Raycaster(),
    plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.15),
    screen: new THREE.Vector2(),
    hit: new THREE.Vector3(),
  }), []);

  useFrame(() => {
    if (!pointer.current.active) {
      pointer.current.ground = null;
      return;
    }
    tools.screen.set(pointer.current.x, pointer.current.y);
    tools.ray.setFromCamera(tools.screen, camera);
    pointer.current.ground = tools.ray.ray.intersectPlane(tools.plane, tools.hit);
  }, -1);

  return null;
}

// Moves the HTML labels to follow their places on the map.
function LabelTracker({ places, labels }) {
  const anchors = useMemo(() => places.map((place) => toWorld(place, 0.06)), [places]);
  const projected = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ camera, size }) => {
    anchors.forEach((anchor, index) => {
      const label = labels.current[index];
      if (!label) return;
      projected.copy(anchor).project(camera);
      const x = (projected.x * 0.5 + 0.5) * size.width;
      const y = (0.5 - projected.y * 0.5) * size.height;
      label.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    });
  });

  return null;
}

export default function Scene({ city, places, labels, pointer, reducedMotion }) {
  const previous = useRef(DELHI);
  const journey = useMemo(() => (city ? { from: previous.current, to: city } : null), [city]);

  useEffect(() => {
    if (city) previous.current = city;
  }, [city]);

  const travelled = journey &&
    Math.hypot(journey.from.latitude - journey.to.latitude, journey.from.longitude - journey.to.longitude) > 0.4;

  return (
    <>
      <hemisphereLight args={["#ffffff", "#8fb3a6", 1.5]} />
      <directionalLight
        position={[-6, 6.5, -2.5]}
        intensity={2.7}
        color="#fff1d8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0006}
        shadow-normalBias={0.02}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-camera-far={20}
      />
      <CameraRig city={city} pointer={pointer} reducedMotion={reducedMotion} />
      <PointerGround pointer={pointer} />
      <QualityGuard />
      <Graticule />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <shadowMaterial color="#10302f" opacity={0.24} />
      </mesh>
      <Terrain pointer={pointer} reducedMotion={reducedMotion} />
      {city && <Pin city={city} reducedMotion={reducedMotion} />}
      {travelled && <Route {...journey} reducedMotion={reducedMotion} />}
      <LabelTracker places={places} labels={labels} />
    </>
  );
}
