import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X } from "lucide-react";

const links = [
  { name: "Explore", path: "/" },
  { name: "About", path: "/about" },
  { name: "Contact", path: "/contact" },
];

function NavbarSection() {
  const [open, setOpen] = useState(false);

  return (
    <header className="site-nav">
      <Link to="/" className="brand">ExplorePlace</Link>
      <button
        type="button"
        className="nav-toggle"
        aria-expanded={open}
        aria-controls="site-links"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((current) => !current)}
      >
        {open ? <X size={22} /> : <Menu size={22} />}
      </button>
      <nav id="site-links" className={open ? "is-open" : ""}>
        {links.map(({ name, path }) => (
          <NavLink key={path} end={path === "/"} to={path} onClick={() => setOpen(false)}>{name}</NavLink>
        ))}
      </nav>
    </header>
  );
}

export default NavbarSection;
