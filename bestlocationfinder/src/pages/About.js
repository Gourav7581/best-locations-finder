import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import NavbarSection from "../Components/NavbarSection";
import FooterSection from "../Components/FooterSection";
import CityBoard from "../Components/CityBoard";

const unsplash = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=800&q=80`;
const HAWA_MAHAL = unsplash("photo-1477587458883-47145ed94245");

const photos = [
  ["Amber Fort, Jaipur", unsplash("photo-1599661046289-e31897846e41")],
  ["Hawa Mahal, Jaipur", HAWA_MAHAL],
  ["Taj Mahal, Agra", unsplash("photo-1524492412937-b28074a5d7da")],
];

const sampleCity = { name: "Jaipur", latitude: 26.9196, longitude: 75.7878 };
const sample = (id, description, latitude, longitude) => ({ id, description, latitude, longitude });
const samplePlaces = [
  sample("hawa-mahal", "Monument", 26.9239, 75.8267),
  sample("albert-hall", "Monument", 26.9118, 75.8195),
  sample("nahargarh", "Monument", 26.9373, 75.8155),
  sample("jal-mahal", "Monument", 26.9534, 75.8462),
  sample("rambagh", "Hotel", 26.8981, 75.8083),
  sample("rajputana", "Hotel", 26.9198, 75.7937),
  sample("lmb", "Restaurant", 26.9208, 75.8237),
  sample("rawat", "Restaurant", 26.9215, 75.7945),
  sample("coffee-house", "Cafe", 26.9165, 75.811),
];
const noPlaces = [];
const ignore = () => {};

const steps = [
  { title: "You choose a city", text: "Type a name or tap the map. ExplorePlace turns it into an exact point, for big cities and small towns alike." },
  { title: "It looks around that point", text: "Named sights, hotels and places to eat within 10 km are gathered and set out where they really are. If one data server is busy, the next one is asked." },
  { title: "The well-known rise to the top", text: "Places with a history, an encyclopedia entry or full contact details come first, so you are not left scrolling past leftovers." },
  { title: "Each photo is checked", text: "A photo is matched to the place’s own location. If there is no photo to trust, the card says nothing rather than showing you somewhere else." },
];

function HowItWorks() {
  const list = useRef();
  const [step, setStep] = useState(0);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setStep(Number(entry.target.dataset.step));
      });
    }, { rootMargin: "-55% 0px -40% 0px" });
    [...list.current.children].forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  return (
    <section className="how">
      <h2>What happens when you search</h2>
      <div className="how-layout">
        <div className="how-stage">
          <CityBoard
            kind="mixed"
            items={step === 0 ? noPlaces : samplePlaces}
            city={sampleCity}
            activeId={step >= 2 ? "hawa-mahal" : null}
            onActivate={ignore}
            onOpen={ignore}
          />
          <figure className={step === 3 ? "is-shown" : ""} aria-hidden={step !== 3}>
            <img src={HAWA_MAHAL} alt="Hawa Mahal in Jaipur" />
            <figcaption>1. Hawa Mahal</figcaption>
          </figure>
        </div>
        <ol ref={list}>
          {steps.map(({ title, text }, index) => (
            <li key={title} data-step={index} className={index === step ? "is-current" : ""}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function About() {
  useEffect(() => {
    if (window.location.hash === "#credits") document.getElementById("credits")?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, []);

  return (
    <>
      <NavbarSection />
      <main className="about">
        <section className="about-head">
          <div className="page-head">
            <h1>Every city has more than its postcard</h1>
            <p>ExplorePlace shows what is around a city in India, from its famous fort to a café two streets away. It is free, and there is nothing to sign up for.</p>
            <Link to="/" className="button-primary">Explore the map <ArrowRight size={18} /></Link>
          </div>
          <div className="photo-fan">
            {photos.map(([name, url]) => (
              <figure key={name}><img src={url} alt={name} /><figcaption>{name}</figcaption></figure>
            ))}
          </div>
        </section>

        <HowItWorks />

        <section className="about-model">
          <div>
            <h2>A country you can turn with your hand</h2>
            <p>The map on the first page is built from more than two thousand small columns. The Himalaya, the Western Ghats, the Deccan and the Aravalli hills all stand where they should, drawn taller than life so you can see them.</p>
          </div>
          <Link to="/" className="button-primary">Try it <ArrowRight size={18} /></Link>
        </section>

        <section className="about-credits" id="credits">
          <h2>Data and photo credits</h2>
          <p>
            Places © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>.
            City search by <a href="https://www.geonames.org" target="_blank" rel="noreferrer">GeoNames</a>.
            Place photos from <a href="https://commons.wikimedia.org" target="_blank" rel="noreferrer">Wikimedia Commons</a>, with their source linked on each place page.
            Photos on this page from <a href="https://unsplash.com" target="_blank" rel="noreferrer">Unsplash</a>.
            The 3D map is an artistic model and not a guide to boundaries.
          </p>
        </section>
      </main>
      <FooterSection />
    </>
  );
}

export default About;
