import { Suspense, lazy } from "react";
import Select from "react-select";
import AsyncSelect from "react-select/async";
import { ArrowDown, RotateCcw } from "lucide-react";

const IndiaMap = lazy(() => import("./IndiaMap"));

const selectStyles = {
  control: (base) => ({ ...base, border: "none", boxShadow: "none", background: "transparent", minHeight: 30, cursor: "pointer" }),
  valueContainer: (base) => ({ ...base, padding: 0 }),
  input: (base) => ({ ...base, color: "#10302f", margin: 0, padding: 0 }),
  placeholder: (base) => ({ ...base, color: "#5d7a76", margin: 0 }),
  singleValue: (base) => ({ ...base, color: "#10302f", fontWeight: 600, margin: 0 }),
  indicatorSeparator: () => ({ display: "none" }),
  dropdownIndicator: (base) => ({ ...base, color: "#5d7a76", padding: 2 }),
  menu: (base) => ({ ...base, borderRadius: 12, overflow: "hidden", boxShadow: "0 18px 44px rgba(16,48,47,.22)" }),
  menuPortal: (base) => ({ ...base, zIndex: 1000 }),
  option: (base, state) => ({
    ...base,
    padding: "10px 14px",
    background: state.isSelected ? "#10302f" : state.isFocused ? "#e3efec" : "#fff",
    color: state.isSelected ? "#fff" : "#10302f",
    cursor: "pointer",
  }),
};

function HeroSection({
  states, selectedState, selectedCity, setSelectedState, setSelectedCity,
  loadCities, onMapSelect, loading, resultCount,
}) {
  const stateOptions = states.map((state) => ({ value: state, label: state }));

  return (
    <section className="hero">
      <Suspense fallback={<div className="map-stage" />}>
        <IndiaMap selectedCity={selectedCity} onSelect={onMapSelect} />
      </Suspense>

      <div className="hero-copy">
        <h1>Where in India to next?</h1>
        <p>Search for a city, or tap one on the map, to find its sights, stays and places to eat.</p>

        <div className="search-panel">
          <div className="search-field">
            <label htmlFor="state-select">State</label>
            <Select
              inputId="state-select"
              options={stateOptions}
              placeholder="Choose a state"
              value={stateOptions.find((item) => item.value === selectedState)}
              onChange={(option) => setSelectedState(option?.value || "")}
              menuPortalTarget={document.body}
              menuPosition="fixed"
              styles={selectStyles}
            />
          </div>
          <div className="search-field">
            <label htmlFor="city-select">City</label>
            <AsyncSelect
              inputId="city-select"
              key={selectedState}
              cacheOptions
              loadOptions={loadCities}
              isDisabled={!selectedState}
              placeholder="Type a city name"
              noOptionsMessage={({ inputValue }) =>
                inputValue.length < 2 ? "Type at least 2 letters" : "No city found in this state"}
              value={selectedCity}
              onChange={setSelectedCity}
              menuPortalTarget={document.body}
              menuPosition="fixed"
              styles={selectStyles}
            />
          </div>
        </div>

        <div className="hero-status" aria-live="polite">
          {selectedCity && loading && <span className="is-loading">Looking around {selectedCity.name}…</span>}
          {selectedCity && !loading && resultCount > 0 && (
            <button
              type="button"
              className="button-primary"
              onClick={() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth" })}
            >
              See {resultCount} places in {selectedCity.name} <ArrowDown size={18} />
            </button>
          )}
          {selectedCity && (
            <button type="button" className="button-quiet" onClick={() => setSelectedCity(null)}>
              <RotateCcw size={16} /> Whole map
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
