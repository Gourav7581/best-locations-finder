import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import MapBoundary from "../MapBoundary";
import { prefersReducedMotion } from "../../hooks";
import { destinations } from "../../data/destinations";
import Scene from "./Scene";

function IndiaMap({ selectedCity, onSelect }) {
  const stage = useRef();
  const labels = useRef([]);
  const pointer = useRef({ x: 0, y: 0, active: false, ground: null, drag: 0, dragFrom: null });
  const [visible, setVisible] = useState(true);
  const [reducedMotion] = useState(prefersReducedMotion);

  const places = useMemo(() => {
    if (!selectedCity) return destinations;
    return [...destinations.filter((place) => place.name !== selectedCity.name), selectedCity];
  }, [selectedCity]);

  // Stop drawing while the map is scrolled out of view.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  const handleMove = (event) => {
    const box = stage.current.getBoundingClientRect();
    const state = pointer.current;
    state.x = ((event.clientX - box.left) / box.width) * 2 - 1;
    state.y = 1 - ((event.clientY - box.top) / box.height) * 2;
    state.active = event.pointerType === "mouse";
    if (state.dragFrom) {
      const turn = state.dragFrom.drag + (state.dragFrom.x - event.clientX) * 0.005;
      state.drag = Math.max(-0.9, Math.min(0.9, turn));
    }
  };
  const stopDrag = () => { pointer.current.dragFrom = null; };

  return (
    <div
      className={`map-stage${selectedCity ? " is-focused" : ""}`}
      ref={stage}
      onPointerMove={handleMove}
      onPointerDown={(event) => {
        pointer.current.dragFrom = { x: event.clientX, drag: pointer.current.drag };
      }}
      onPointerUp={stopDrag}
      onPointerCancel={stopDrag}
      onPointerLeave={() => {
        stopDrag();
        pointer.current.active = false;
      }}
    >
      <MapBoundary>
        <Canvas
          aria-hidden="true"
          shadows
          dpr={[1, 1.75]}
          frameloop={visible ? "always" : "never"}
          camera={{ fov: 31, near: 0.1, far: 80 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        >
          <Scene
            city={selectedCity}
            places={places}
            labels={labels}
            pointer={pointer}
            reducedMotion={reducedMotion}
          />
        </Canvas>
        <div className="map-labels">
          {places.map((place, index) => {
            const selected = place === selectedCity;
            return (
              <button
                type="button"
                key={place.name}
                ref={(node) => { labels.current[index] = node; }}
                className={`map-label${place.minor ? " is-minor" : ""}${selected ? " is-selected" : ""}`}
                tabIndex={selectedCity ? -1 : 0}
                onClick={() => !selected && onSelect(place)}
              >
                <span>{place.name}</span>
              </button>
            );
          })}
        </div>
      </MapBoundary>
    </div>
  );
}

export default IndiaMap;
