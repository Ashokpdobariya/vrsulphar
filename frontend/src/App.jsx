import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import Layout from "./components/Layout.jsx";
import SiteLayout from "./components/SiteLayout.jsx";
import Home from "./pages/site/Home.jsx";
import About from "./pages/site/About.jsx";
import PublicProducts from "./pages/site/PublicProducts.jsx";
import Contact from "./pages/site/Contact.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Users from "./pages/Users.jsx";
import Orders from "./pages/Orders.jsx";
import Products from "./pages/Products.jsx";
import Enquiries from "./pages/Enquiries.jsx";
import Company from "./pages/Company.jsx";
import Grinding from "./pages/Grinding.jsx";
import Selling from "./pages/Selling.jsx";
import Analysis from "./pages/Analysis.jsx";

function Guard({ children, staff }) {
  const { user, loading, isStaff } = useAuth();
  if (loading) return <p className="center-note">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (staff && !isStaff) return <Navigate to="/app" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      {/* Public website */}
      <Route element={<SiteLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="products" element={<PublicProducts />} />

        <Route path="contact" element={<Contact />} />
      </Route>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Logged-in area: customers and staff */}
      <Route
        path="/app"
        element={
          <Guard>
            <Layout />
          </Guard>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="orders" element={<Orders />} />
        <Route path="company" element={<Company />} />
        <Route
          path="users"
          element={
            <Guard staff>
              <Users />
            </Guard>
          }
        />
        <Route
          path="products"
          element={
            <Guard staff>
              <Products />
            </Guard>
          }
        />
        <Route
          path="grinding"
          element={
            <Guard staff>
              <Grinding />
            </Guard>
          }
        />
        <Route
          path="selling"
          element={
            <Guard staff>
              <Selling />
            </Guard>
          }
        />
        <Route
          path="analysis"
          element={
            <Guard staff>
              <Analysis />
            </Guard>
          }
        />
        <Route
          path="enquiries"
          element={
            <Guard staff>
              <Enquiries />
            </Guard>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
