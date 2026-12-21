import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import MapBoundary from "../MapBoundary";
import { prefersReducedMotion } from "../../hooks";
import { placeOnBoard } from "./layout";
import Scene from "./Scene";

function CityBoard({ kind, items, city, activeId, onActivate, onOpen }) {
  const stage = useRef();
  const labels = useRef([]);
  const [visible, setVisible] = useState(false);
  const [started, setStarted] = useState(false);
  const [reducedMotion] = useState(prefersReducedMotion);
  const tiles = useMemo(() => placeOnBoard(items, city), [items, city]);

  // Start on first sight, then draw only while on screen.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting) setStarted(true);
    }, { threshold: 0.1 });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="board-stage" ref={stage}>
      {started && (
        <MapBoundary>
          <Canvas
            aria-hidden="true"
            shadows="percentage"
            dpr={[1, 1.5]}
            frameloop={visible ? "always" : "never"}
            camera={{ fov: 34, near: 1, far: 60 }}
          >
            <Scene
              kind={kind}
              items={items}
              tiles={tiles}
              labels={labels}
              activeId={activeId}
              reducedMotion={reducedMotion}
            />
          </Canvas>
          {/* The cards beside the board offer the same links to keyboards. */}
          <div className="board-labels" aria-hidden="true">
            {items.map((item, index) => (
              <button
                type="button"
                tabIndex={-1}
                key={item.id}
                ref={(node) => { labels.current[index] = node; }}
                className={item.id === activeId ? "is-active" : ""}
                onPointerEnter={() => onActivate(item.id)}
                onPointerLeave={() => onActivate(null)}
                onClick={() => onOpen(item)}
              >
                <span>{index + 1}</span>
              </button>
            ))}
          </div>
        </MapBoundary>
      )}
    </div>
  );
}

export default CityBoard;
