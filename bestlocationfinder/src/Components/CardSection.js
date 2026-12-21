import { Suspense, lazy, useState } from "react";
import { Heart } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { distanceKm } from "../services/placesService";

const CityBoard = lazy(() => import("./CityBoard"));

const canTilt = () =>
  window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches;

const tilt = (event) => {
  if (!canTilt()) return;
  const card = event.currentTarget;
  const box = card.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width - 0.5;
  const y = (event.clientY - box.top) / box.height - 0.5;
  card.style.setProperty("--tilt-x", `${(-y * 9).toFixed(2)}deg`);
  card.style.setProperty("--tilt-y", `${(x * 9).toFixed(2)}deg`);
};

const resetTilt = (event) => {
  event.currentTarget.style.removeProperty("--tilt-x");
  event.currentTarget.style.removeProperty("--tilt-y");
};

const distanceLabel = (item, city) => {
  if (item.latitude === null) return null;
  const distance = distanceKm(item, city);
  return distance < 1 ? "under 1 km from centre" : `${distance.toFixed(1)} km from centre`;
};

function SaveButton({ item, saved, onToggle }) {
  return (
    <button
      type="button"
      className={`save-button${saved ? " is-saved" : ""}`}
      onClick={() => onToggle(item.id)}
      aria-pressed={saved}
      aria-label={`Save ${item.name}`}
    >
      <Heart size={18} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}

// The mapped address without the city, which the page already names.
const streetLabel = (item, city) => {
  const parts = (item.address || "").split(", ").filter((part) => part && !part.startsWith(city.name));
  return parts.slice(0, 2).map((part) => part[0].toUpperCase() + part.slice(1)).join(", ");
};

function PlaceBoard({ kind, data, city, saved, onToggleSaved, onOpen }) {
  const [activeId, setActiveId] = useState(null);

  return (
    <div className={`place-board is-${kind}`}>
      <div className="board-panel">
        <Suspense fallback={<div className="board-stage" />}>
          <CityBoard
            kind={kind}
            items={data}
            city={city}
            activeId={activeId}
            onActivate={setActiveId}
            onOpen={onOpen}
          />
        </Suspense>
        <p>The coloured tile is the centre of {city.name}, with north at the top. Positions are approximate.</p>
      </div>
      <ol className="place-cards">
        {data.map((item, index) => (
          <li
            key={item.id}
            className={item.id === activeId ? "is-active" : ""}
            onPointerEnter={() => setActiveId(item.id)}
            onPointerLeave={() => setActiveId(null)}
            onFocus={() => setActiveId(item.id)}
            onBlur={() => setActiveId(null)}
          >
            <span className="place-number" aria-hidden="true">{index + 1}</span>
            <div>
              <button type="button" className="card-link" onClick={() => onOpen(item)}>{item.name}</button>
              <span>{[item.description, item.cuisine?.replace(/_/g, " ")].filter(Boolean).join(", ")}</span>
              <span>{streetLabel(item, city)}</span>
              <strong>{distanceLabel(item, city)}</strong>
            </div>
            <SaveButton item={item} saved={saved.has(item.id)} onToggle={onToggleSaved} />
          </li>
        ))}
      </ol>
    </div>
  );
}

function CardSection({ id, title, emptyText, data, city, saved, onToggleSaved, variant }) {
  const navigate = useNavigate();

  const openDetails = (item) => {
    const details = { ...item, cityName: city.name };
    try {
      sessionStorage.setItem(`exploreplace-detail-${item.id}`, JSON.stringify(details));
      sessionStorage.setItem("exploreplace-results-scroll-y", String(window.scrollY));
      sessionStorage.setItem("exploreplace-returning-from-details", "true");
    } catch {
      // Navigation still works when browser storage is unavailable.
    }
    navigate(`/details/${encodeURIComponent(item.id)}`, { state: { item: details } });
  };

  return (
    <section className="result-section" id={id}>
      <h3>{title}</h3>
      {data.length === 0 && <p className="result-empty">{emptyText}</p>}

      {variant === "photos" ? (
        <div className="photo-grid">
          {data.map((item) => (
            <article
              className={`photo-card${item.image ? "" : " no-photo"}`}
              key={item.id}
              onPointerMove={tilt}
              onPointerLeave={resetTilt}
            >
              {item.image && <img src={item.image} alt="" loading="lazy" />}
              <div className="photo-card-text">
                <button type="button" className="card-link" onClick={() => openDetails(item)}>{item.name}</button>
                <span>{[item.description, distanceLabel(item, city)].filter(Boolean).join(", ")}</span>
              </div>
              <SaveButton item={item} saved={saved.has(item.id)} onToggle={onToggleSaved} />
            </article>
          ))}
        </div>
      ) : (
        data.length > 0 && (
          <PlaceBoard
            kind={variant}
            data={data}
            city={city}
            saved={saved}
            onToggleSaved={onToggleSaved}
            onOpen={openDetails}
          />
        )
      )}
    </section>
  );
}

export default CardSection;
