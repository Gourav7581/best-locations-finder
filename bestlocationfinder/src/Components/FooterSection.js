import { Link } from "react-router-dom";
import { ArrowUp } from "lucide-react";
import { heightAt } from "./IndiaMap/terrain";

const popularCities = ["Jaipur", "Varanasi", "Mumbai", "Kochi", "Leh", "Shillong"];

// The land in profile along 77.3° E, from Kanyakumari north to the Karakoram.
const PROFILE_BARS = 96;
const profile = Array.from({ length: PROFILE_BARS }, (_, index) =>
  heightAt(77.3, 8.2 + (index / (PROFILE_BARS - 1)) * 27.6)
);
const tallest = Math.max(...profile);
const profilePath = `M0 10${profile
  .map((height, index) => `V${(10 - (height / tallest) * 9.8).toFixed(2)}H${index + 1}`)
  .join("")}V10Z`;

function FooterSection() {
  return (
    <footer className="site-footer">
      <svg className="footer-profile" viewBox={`0 0 ${PROFILE_BARS} 10`} preserveAspectRatio="none" aria-hidden="true">
        <path d={profilePath} />
      </svg>

      <div className="footer-body">
        <div className="footer-main">
          <div className="footer-intro">
            <Link to="/" className="brand">ExplorePlace</Link>
            <p>Sights, stays and places to eat around any city in India, on one map.</p>
          </div>
          <nav aria-labelledby="footer-cities">
            <h2 id="footer-cities">Start with a city</h2>
            <ul className="footer-cities">
              {popularCities.map((city) => (
                <li key={city}><Link to="/" state={{ openCity: city }}>{city}</Link></li>
              ))}
            </ul>
          </nav>
          <nav aria-labelledby="footer-site">
            <h2 id="footer-site">ExplorePlace</h2>
            <ul>
              <li><Link to="/">Explore the map</Link></li>
              <li><Link to="/about">About</Link></li>
              <li><Link to="/contact">Contact</Link></li>
            </ul>
          </nav>
        </div>
        <div className="footer-end">
          <span>© {new Date().getFullYear()} ExplorePlace</span>
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            Back to top <ArrowUp size={17} />
          </button>
        </div>
      </div>
    </footer>
  );
}

export default FooterSection;
