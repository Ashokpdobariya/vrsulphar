import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";
import { site } from "../siteConfig.js";

export default function Layout() {
  const { user, isStaff, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  const links = [
    ["/app", "Dashboard"],
    ...(isStaff
      ? [
          ["/app/users", "Customers & staff"],
          ["/app/products", "Products & stock"],
          ["/app/grinding", "Grinding batches"],
          ["/app/selling", "Selling"],
          ["/app/analysis", "Analysis"],
          [("/app/enquiries", "Enquiries")],
        ]
      : [["/app/company", "Company details"]]),
    ["/app/orders", "Orders"],
  ];

  return (
    <div className="shell">
      <header className="topbar">
        <button
          className="icon-btn"
          aria-label="Open menu"
          onClick={() => setOpen(true)}
        >
          ☰
        </button>
        <strong>{site.name}</strong>
      </header>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`side ${open ? "open" : ""}`}>
        <div className="brand">
          <span className="dot" />
          {site.name}
        </div>
        <nav>
          {links.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/app"}
              onClick={() => setOpen(false)}
            >
              {label}
            </NavLink>
          ))}
          <Link to="/" className="site-link">
            Visit website
          </Link>
        </nav>
        <div className="me">
          <div>
            <b>{user.name}</b>
            <small>{user.role === "user" ? "customer" : user.role}</small>
          </div>
          <button
            className="btn ghost"
            onClick={async () => {
              await signOut();
              nav("/");
            }}
          >
            Log out
          </button>
        </div>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
