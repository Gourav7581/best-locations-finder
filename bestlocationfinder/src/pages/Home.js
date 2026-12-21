import { useEffect, useLayoutEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import NavbarSection from "../Components/NavbarSection";
import HeroSection from "../Components/HeroSection";
import CardSection from "../Components/CardSection";
import FooterSection from "../Components/FooterSection";
import { destinations } from "../data/destinations";
import { indiaStates } from "../data/indiaStates";
import { searchCities, searchPlaces } from "../services/placesService";
import { useSavedPlaces } from "../hooks";

const DISCOVERY_CACHE_KEY = "exploreplace-discovery-v2";
const RETURN_MARKER_KEY = "exploreplace-returning-from-details";
const SCROLL_POSITION_KEY = "exploreplace-results-scroll-y";

const readDiscoveryCache = () => {
  try {
    const saved = JSON.parse(sessionStorage.getItem(DISCOVERY_CACHE_KEY));
    if (!saved || typeof saved !== "object") return null;

    return {
      selectedState: typeof saved.selectedState === "string" ? saved.selectedState : "Rajasthan",
      selectedCity:
        saved.selectedCity?.name &&
        Number.isFinite(Number(saved.selectedCity.latitude)) &&
        Number.isFinite(Number(saved.selectedCity.longitude))
          ? saved.selectedCity
          : null,
      places: Array.isArray(saved.places) ? saved.places : [],
      hotels: Array.isArray(saved.hotels) ? saved.hotels : [],
      cafes: Array.isArray(saved.cafes) ? saved.cafes : [],
    };
  } catch {
    sessionStorage.removeItem(DISCOVERY_CACHE_KEY);
    return null;
  }
};

function Home() {
  const [initialCache] = useState(readDiscoveryCache);
  const [selectedState, setSelectedState] = useState(initialCache?.selectedState || "Rajasthan");
  const [selectedCity, setSelectedCity] = useState(initialCache?.selectedCity || null);
  const [places, setPlaces] = useState(initialCache?.places || []);
  const [hotels, setHotels] = useState(initialCache?.hotels || []);
  const [cafes, setCafes] = useState(initialCache?.cafes || []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saved, toggleSaved] = useSavedPlaces();
  const navigate = useNavigate();
  const { openCity } = useLocation().state || {};

  // City links in the footer arrive here with the city to open.
  useEffect(() => {
    const place = destinations.find(({ name }) => name === openCity);
    if (!place) return;
    setSelectedState(place.state);
    setSelectedCity(place);
    window.scrollTo(0, 0);
    navigate("/", { replace: true, state: null });
  }, [openCity, navigate]);
  const restoredCity =
    initialCache?.places.length || initialCache?.hotels.length || initialCache?.cafes.length
      ? initialCache.selectedCity
      : null;

  useEffect(() => {
    try {
      sessionStorage.setItem(DISCOVERY_CACHE_KEY, JSON.stringify({
        selectedState,
        selectedCity,
        places,
        hotels,
        cafes,
      }));
    } catch {
      // Storage can be unavailable or full; discovery continues in memory.
    }
  }, [selectedState, selectedCity, places, hotels, cafes]);

  useLayoutEffect(() => {
    let isReturning = false;
    let savedScrollY = 0;

    try {
      isReturning = sessionStorage.getItem(RETURN_MARKER_KEY) === "true";
      savedScrollY = Number(sessionStorage.getItem(SCROLL_POSITION_KEY));
    } catch {
      return;
    }

    if (!isReturning) return;

    const firstFrame = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (Number.isFinite(savedScrollY)) window.scrollTo(0, savedScrollY);
        try {
          sessionStorage.removeItem(RETURN_MARKER_KEY);
          sessionStorage.removeItem(SCROLL_POSITION_KEY);
        } catch {
          // Scroll restoration already completed; storage cleanup is optional.
        }
      });
    });

    return () => window.cancelAnimationFrame(firstFrame);
  }, []);

  const loadCities = async (inputValue) => {
    if (!selectedState || inputValue.trim().length < 2) return [];

    try {
      const cities = await searchCities(inputValue, selectedState);
      setError("");

      return cities.map((city) => ({
        value: city.placeId,
        label: city.label,
        name: city.name,
        latitude: city.latitude,
        longitude: city.longitude,
      }));
    } catch {
      setError("Cities could not be loaded. Please try again in a moment.");
      return [];
    }
  };

  useEffect(() => {
    if (!selectedState || !selectedCity?.name) {
      setLoading(false);
      setPlaces([]);
      setHotels([]);
      setCafes([]);
      return;
    }

    // Results for this city were already restored from the session.
    if (selectedCity === restoredCity) return;

    let cancelled = false;

    const fetchPlaces = async () => {
      setLoading(true);
      setError("");
      setPlaces([]);
      setHotels([]);
      setCafes([]);

      try {
        const results = await searchPlaces(selectedCity.latitude, selectedCity.longitude);
        // The user may have picked another city while this one was loading.
        if (cancelled) return;

        setPlaces(results.places);
        setHotels(results.hotels);
        setCafes(results.cafes);
      } catch {
        if (!cancelled) setError("Places could not be loaded. Please try again in a moment.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchPlaces();
    return () => {
      cancelled = true;
    };
  }, [selectedState, selectedCity, restoredCity]);

  const resultCount = places.length + hotels.length + cafes.length;
  const sections = [
    { id: "see", title: "Things to see", variant: "photos", data: places, emptyText: "No named sights are mapped within 10 km." },
    { id: "stay", title: "Places to stay", variant: "stay", data: hotels, emptyText: "No hotels or guest houses are mapped within 10 km." },
    { id: "eat", title: "Places to eat", variant: "eat", data: cafes, emptyText: "No restaurants or cafés are mapped within 10 km." },
  ];

  return (
    <>
      <NavbarSection />
      <main>
        <HeroSection
          states={indiaStates}
          selectedState={selectedState}
          selectedCity={selectedCity}
          setSelectedState={(state) => {
            setSelectedState(state);
            setSelectedCity(null);
          }}
          setSelectedCity={setSelectedCity}
          onMapSelect={(place) => {
            setSelectedState(place.state);
            setSelectedCity(place);
          }}
          loadCities={loadCities}
          loading={loading}
          resultCount={resultCount}
        />

        {error && <p className="notice" role="alert">{error}</p>}

        {selectedCity && (
          <div className="results" id="results" aria-busy={loading}>
            <div className="results-head">
              <h2>{selectedCity.name}</h2>
              {resultCount > 0 && (
                <nav aria-label="Result types">
                  {sections.map(({ id, title, data }) => <a key={id} href={`#${id}`}>{title} <span>{data.length}</span></a>)}
                </nav>
              )}
            </div>

            {loading && (
              <div className="photo-grid" aria-hidden="true">
                {Array.from({ length: 5 }, (_, index) => <div className="photo-card is-placeholder" key={index} />)}
              </div>
            )}
            {!loading && !error && resultCount === 0 && (
              <p className="result-empty">Nothing is mapped around {selectedCity.name} yet. Try a larger town nearby.</p>
            )}
            {resultCount > 0 && sections.map((section) => (
              <CardSection key={section.id} {...section} city={selectedCity} saved={saved} onToggleSaved={toggleSaved} />
            ))}
            {resultCount > 0 && (
              <p className="data-credit">
                Places © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>.{" "}
                <Link to="/about#credits">All credits</Link>
              </p>
            )}
          </div>
        )}
      </main>
      <FooterSection />
    </>
  );
}

export default Home;
