import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, BedDouble, Check, Globe, Heart, Landmark, Mail, Phone, Share2, Utensils } from "lucide-react";
import NavbarSection from "../Components/NavbarSection";
import FooterSection from "../Components/FooterSection";
import { prefersReducedMotion, useSavedPlaces } from "../hooks";
import {
  distanceKm, fetchPhotoCredit, fetchPlace, fetchSummary, formatOpeningHours, kindOf,
} from "../services/placesService";

const PlaceModel = lazy(() => import("../Components/CityBoard/PlaceModel"));

const KIND_ICONS = { see: Landmark, stay: BedDouble, eat: Utensils };

const readSession = (key) => {
  try {
    return JSON.parse(sessionStorage.getItem(key));
  } catch {
    return null;
  }
};

const hasLocation = (item) => Number.isFinite(item.latitude) && Number.isFinite(item.longitude);

const mapEmbedUrl = ({ latitude, longitude }) => {
  const box = [longitude - 0.006, latitude - 0.004, longitude + 0.006, latitude + 0.004].join(",");
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(box)}&layer=mapnik&marker=${latitude}%2C${longitude}`;
};

const capitalize = (value) => value && value[0].toUpperCase() + value.slice(1);
const tidy = (value) => capitalize(value?.replace(/_/g, " "));

const awayLabel = (distance) =>
  distance < 1 ? `${Math.max(10, Math.round(distance * 100) * 10)} m away` : `${distance.toFixed(1)} km away`;

// Wikimedia serves the same photo at a seventh of the size, to show while the large one loads.
const previewOf = (image) => {
  const small = image.replace("/960px-", "/330px-");
  return small === image ? undefined : { backgroundImage: `url("${small}")` };
};

// The closest places from the search this page was opened from.
const findNearby = (item) => {
  const search = readSession("exploreplace-discovery-v2");
  if (!search || !hasLocation(item)) return [];
  return [...(search.places || []), ...(search.hotels || []), ...(search.cafes || [])]
    .filter((other) => other.id !== item.id && hasLocation(other))
    .map((other) => ({ ...other, away: distanceKm(item, other) }))
    .filter(({ away }) => away < 12)
    .sort((a, b) => a.away - b.away)
    .slice(0, 6);
};

function PlaceHero({ item, saved, onSave }) {
  const navigate = useNavigate();
  const location = useLocation();
  const photo = useRef();
  const [photoFailed, setPhotoFailed] = useState(false);
  const [photoLoaded, setPhotoLoaded] = useState(false);
  const [shared, setShared] = useState(false);
  const showPhoto = item.image && !photoFailed;
  const kind = kindOf(item);

  const lookAround = (event) => {
    if (!photo.current || event.pointerType !== "mouse" || prefersReducedMotion()) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    photo.current.style.transform = `scale(1.07) translate(${(-x * 3).toFixed(2)}%, ${(-y * 3).toFixed(2)}%)`;
  };

  const share = async () => {
    const link = { title: item.name, url: window.location.href };
    try {
      if (navigator.share) await navigator.share(link);
      else {
        await navigator.clipboard.writeText(link.url);
        setShared(true);
      }
    } catch (error) {
      if (error.name !== "AbortError") window.prompt("Copy this link:", link.url);
    }
  };

  return (
    <section
      className={`place-hero is-${kind}${showPhoto ? " has-photo" : ""}`}
      style={showPhoto ? previewOf(item.image) : undefined}
      onPointerMove={lookAround}
    >
      {showPhoto ? (
        <img
          ref={photo}
          className={photoLoaded ? "is-loaded" : ""}
          onLoad={() => setPhotoLoaded(true)}
          src={item.image}
          alt={item.imageNearby ? `Near ${item.name}` : item.name}
          onError={() => setPhotoFailed(true)}
        />
      ) : (
        <Suspense fallback={null}><PlaceModel kind={kind} description={item.description} /></Suspense>
      )}
      <div className="place-hero-tools">
        <button
          type="button"
          className="button-quiet"
          onClick={() => (location.key === "default" ? navigate("/") : navigate(-1))}
        >
          <ArrowLeft size={18} /> {location.key === "default" ? "Explore the map" : "Back"}
        </button>
        <div>
          <button type="button" className="button-quiet" onClick={share} aria-live="polite">
            {shared ? <Check size={18} /> : <Share2 size={18} />} <span>{shared ? "Link copied" : "Share"}</span>
          </button>
          <button type="button" className="button-quiet" aria-pressed={saved} onClick={onSave}>
            <Heart size={18} fill={saved ? "currentColor" : "none"} /> <span>{saved ? "Saved" : "Save"}</span>
          </button>
        </div>
      </div>
      <div className="place-hero-title">
        <h1>{item.name}</h1>
        <p>{[item.description, item.cityName].filter(Boolean).join(" in ")}</p>
      </div>
    </section>
  );
}

function PhotoCredit({ item }) {
  const [credit, setCredit] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetchPhotoCredit(item.image)
      .then((result) => { if (!cancelled) setCredit(result); })
      .catch(() => {}); // The source link below still leads to the licence.
    return () => { cancelled = true; };
  }, [item.image]);

  const source = credit?.source || item.imageCredit;
  if (!source) return null;

  return (
    <p className="photo-credit">
      {item.imageNearby && "Photo taken close to this place. "}
      {credit?.artist && `Photo by ${credit.artist}. `}
      {credit?.license && (credit.licenseUrl
        ? <><a href={credit.licenseUrl} target="_blank" rel="noreferrer">{credit.license}</a>. </>
        : `${credit.license}. `)}
      <a href={source} target="_blank" rel="noreferrer">Photo source</a>
    </p>
  );
}

function Nearby({ item }) {
  const navigate = useNavigate();
  const [places] = useState(() => findNearby(item));
  if (!places.length) return null;

  const open = (place) => {
    const { away, ...details } = place;
    const next = { ...details, cityName: item.cityName };
    try {
      sessionStorage.setItem(`exploreplace-detail-${place.id}`, JSON.stringify(next));
    } catch {
      // Navigation still works when browser storage is unavailable.
    }
    navigate(`/details/${encodeURIComponent(place.id)}`, { state: { item: next } });
  };

  return (
    <section className="nearby">
      <h2>Close by</h2>
      <ul>
        {places.map((place) => {
          const kind = kindOf(place);
          const Icon = KIND_ICONS[kind];
          return (
            <li key={place.id}>
              <span className={`nearby-picture is-${kind}`}>
                {place.image ? <img src={place.image} alt="" loading="lazy" /> : <Icon size={30} strokeWidth={1.6} />}
              </span>
              <div>
                <button type="button" className="card-link" onClick={() => open(place)}>{place.name}</button>
                <span>{place.description}</span>
                <strong>{awayLabel(place.away)}</strong>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function PlacePage({ item }) {
  const [summary, setSummary] = useState(null);
  const [saved, toggleSaved] = useSavedPlaces();

  useEffect(() => {
    window.scrollTo(0, 0);
    const title = document.title;
    document.title = `${item.name} | ExplorePlace`;
    return () => { document.title = title; };
  }, [item]);

  useEffect(() => {
    if (!item.wikiTitle) return undefined;
    let cancelled = false;
    fetchSummary(item.wikiTitle)
      .then((text) => { if (!cancelled) setSummary(text); })
      .catch(() => {}); // The page is complete without the extra text.
    return () => { cancelled = true; };
  }, [item]);

  const hours = formatOpeningHours(item.openingHours);
  const facts = [
    ["Cuisine", tidy(item.cuisine)],
    ["Entry fee", tidy(item.fee)],
    ["Hotel stars", item.stars],
    ["Rooms", item.rooms],
    ["Wheelchair access", tidy(item.wheelchair)],
    ["Outdoor seating", tidy(item.outdoorSeating)],
    ["Takeaway", tidy(item.takeaway)],
    ["Delivery", tidy(item.delivery)],
    ["Internet", item.internetAccess === "wlan" ? "Wi-Fi" : tidy(item.internetAccess)],
    ["Run by", item.operator],
  ].filter(([, value]) => value);

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    [item.name, item.address || item.cityName].filter(Boolean).join(", ")
  )}`;
  const about = summary || item.about || item.summary;

  return (
    <main className="detail">
      <PlaceHero item={item} saved={saved.has(item.id)} onSave={() => toggleSaved(item.id)} />
      {item.image && <PhotoCredit item={item} />}

      <div className="detail-body">
        <div>
          <p className="detail-about">
            {about || `${item.name} is on the map, but no one has written about it yet. Use the map to see where it is${item.phone ? ", or call ahead before you go" : ""}.`}
          </p>
          {facts.length > 0 && (
            <dl className="detail-facts">
              {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
            </dl>
          )}
          {item.wikiTitle && (
            <a className="detail-more" href={`https://en.wikipedia.org/wiki/${encodeURIComponent(item.wikiTitle)}`} target="_blank" rel="noreferrer">
              Read more on Wikipedia <ArrowUpRight size={17} />
            </a>
          )}
        </div>

        <aside className="visit-card">
          {hasLocation(item) && <iframe title={`Map of ${item.name}`} src={mapEmbedUrl(item)} loading="lazy" />}
          <div>
            <h2>Plan your visit</h2>
            {item.address && <p>{capitalize(item.address)}</p>}
            {hours && (
              <div className="visit-hours">
                <h3>Opening hours</h3>
                {hours.map((line) => <p key={line}>{line}</p>)}
              </div>
            )}
            <a className="button-primary" href={googleMapsUrl} target="_blank" rel="noreferrer">
              Open in Google Maps <ArrowUpRight size={18} />
            </a>
            {(item.phone || item.website || item.email) && (
              <ul>
                {item.phone && <li><Phone size={18} /><a href={`tel:${item.phone.split(";")[0]}`}>{item.phone.split(";")[0]}</a></li>}
                {item.website && <li><Globe size={18} /><a href={item.website} target="_blank" rel="noreferrer">Visit website</a></li>}
                {item.email && <li><Mail size={18} /><a href={`mailto:${item.email}`}>{item.email}</a></li>}
              </ul>
            )}
          </div>
        </aside>
      </div>

      <Nearby item={item} />
    </main>
  );
}

function Details() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const known = location.state?.item || readSession(`exploreplace-detail-${id}`);
  const isKnown = Boolean(known);
  const [fetched, setFetched] = useState({ id: null, item: null });

  // A shared link opens without a search before it, so look the place up.
  useEffect(() => {
    if (isKnown) return undefined;
    let cancelled = false;
    fetchPlace(id)
      .catch(() => null)
      .then((item) => { if (!cancelled) setFetched({ id, item }); });
    return () => { cancelled = true; };
  }, [id, isKnown]);

  const item = known || (fetched.id === id ? fetched.item : null);
  const loading = !item && fetched.id !== id;

  return (
    <>
      <NavbarSection />
      {item && <PlacePage key={id} item={item} />}
      {loading && <main className="page-message" aria-busy="true"><p className="is-loading">Finding this place…</p></main>}
      {!item && !loading && (
        <main className="page-message">
          <h1>We could not open this place</h1>
          <p>It may have been removed, or the map service is busy. Try again in a moment, or find it from the map.</p>
          <button type="button" className="button-primary" onClick={() => navigate("/")}>Explore the map</button>
        </main>
      )}
      <FooterSection />
    </>
  );
}

export default Details;
