import { useEffect } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Catalog from "./pages/Catalog";
import ProductPage from "./pages/ProductPage";
import Admin from "./pages/Admin";
import Projects, { ProjectPage } from "./pages/Projects";
import Design from "./pages/Design";
import Mounting from "./pages/Mounting";
import Zones from "./pages/Zones";
import Privacy from "./pages/Privacy";
import { ImageViewerProvider } from "./components/ImageViewer";
import SEO from "./components/SEO";

export default function App() {
  // Legacy links from the HashRouter era (/#/catalog, /#/projects/slug, ...):
  // replace the hash with a clean path so BrowserRouter picks up the route.
  // In-page anchors like /mounting#calculator (no leading "/") stay untouched.
  useEffect(() => {
    const legacy = window.location.hash.match(/^#\/(.*)$/);
    if (legacy) window.location.replace(`/${legacy[1]}${window.location.search}`);
  }, []);

  return (
    <BrowserRouter>
      <SEO />
      <ImageViewerProvider>
        <Routes>
          <Route path="/admin" element={<Admin />} />
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/catalog" element={<Catalog />} />
            <Route path="/catalog/:id" element={<ProductPage />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:slug" element={<ProjectPage />} />
            <Route path="/design" element={<Design />} />
            <Route path="/zones" element={<Zones />} />
            <Route path="/mounting" element={<Mounting />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="*" element={<Home />} />
          </Route>
        </Routes>
      </ImageViewerProvider>
    </BrowserRouter>
  );
}
