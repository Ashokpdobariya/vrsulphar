import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { site } from "../siteConfig.js";

export default function SiteLayout() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="site">
      <header className="site-head">
        <div className="wrap bar">
          <Link to="/" className="brand-s">
            <span className="dot" />
            {site.name}
          </Link>
          <button
            className="icon-btn menu-btn"
            aria-label="Menu"
            onClick={() => setOpen(!open)}
          >
            ☰
          </button>
          <nav className={open ? "open" : ""} onClick={() => setOpen(false)}>
            <NavLink to="/" end>
              Home
            </NavLink>
            <NavLink to="/about">About</NavLink>
            <NavLink to="/products">Products</NavLink>
            <NavLink to="/contact">Contact</NavLink>
            {user ? (
              <Link className="btn sm" to="/app">
                Open dashboard
              </Link>
            ) : (
              <>
                <Link className="btn ghost sm" to="/login">
                  Log in
                </Link>
                <Link className="btn sm" to="/register">
                  Register
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <Outlet />
      <footer className="site-foot">
        <div className="wrap foot-grid">
          <div>
            <b>{site.name}</b>
            <br />
            {site.tagline}
            <br />
            <b>Contact Us: </b>
            <br />
            {site.phone}
            <br />
            {site.email}
          </div>
          <div>
            <b> Factory Address:</b>
            <br /> {site.address}
            <br />
            {site.hours}
          </div>
          <div>
            <b> Office Address:</b>
            <br /> {site.office}
          </div>
        </div>
      </footer>
    </div>
  );
}
