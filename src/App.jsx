import { useState, useEffect } from "react";
import { tourismService, subscribeStore } from "./services/tourismService.js";
import { AppShell } from "./components/ui.jsx";
import { OverviewPage } from "./pages/OverviewPage.jsx";
import {
  DistributionPage,
  AnalysisPage,
  TrendPage,
} from "./pages/AnalyticsPages.jsx";
import { SimulationPage, RecommendationPage } from "./pages/PolicyPages.jsx";
import { ReportsPage, AdminPage } from "./pages/AdminPages.jsx";

const INITIAL_FILTERS = {
  regionId: "surakarta",
  period: "2026-ytd",
  visitorCategory: "all",
};

function resolveRoute(pathname) {
  const clean = (pathname || "/").replace(/\/+$/, "") || "/";
  if (clean === "/sebaran-kunjungan" || clean === "/distribution") {
    return { key: "/sebaran-kunjungan", nav: "Sebaran kunjungan" };
  }
  if (clean === "/analisis-destinasi" || clean.startsWith("/destinations")) {
    return { key: "/analisis-destinasi", nav: "Analisis destinasi" };
  }
  if (clean === "/tren-wisata" || clean === "/trends") {
    return { key: "/tren-wisata", nav: "Tren wisata" };
  }
  if (clean === "/simulasi-kebijakan" || clean === "/simulations") {
    return { key: "/simulasi-kebijakan", nav: "Simulasi kebijakan" };
  }
  if (clean === "/rekomendasi-kebijakan" || clean === "/recommendations") {
    return { key: "/rekomendasi-kebijakan", nav: "Rekomendasi kebijakan" };
  }
  if (clean === "/laporan" || clean === "/reports") {
    return { key: "/laporan", nav: "Laporan" };
  }
  if (clean === "/admin" || clean === "/data-management") {
    return { key: "/admin", nav: "Admin" };
  }
  return { key: "/", nav: "Dashboard" };
}

export default function App() {
  const [path, setPath] = useState(() => window.location.pathname || "/");
  const [, setTick] = useState(0);
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  useEffect(() => subscribeStore(() => setTick((t) => t + 1)), []);

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname || "/");
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = (nextPath) => {
    if (nextPath !== window.location.pathname) {
      window.history.pushState({}, "", nextPath);
    }
    setPath(nextPath);
    window.scrollTo({ top: 0 });
  };

  const resetFilters = () => setFilters(INITIAL_FILTERS);
  const route = resolveRoute(path);
  const dash = tourismService.getDashboard(filters);

  let content;
  if (route.key === "/sebaran-kunjungan") {
    content = (
      <DistributionPage
        filters={filters}
        onFiltersChange={setFilters}
        onResetFilters={resetFilters}
        onNavigate={navigate}
      />
    );
  } else if (route.key === "/analisis-destinasi") {
    content = (
      <AnalysisPage
        filters={filters}
        onFiltersChange={setFilters}
        onResetFilters={resetFilters}
        onNavigate={navigate}
      />
    );
  } else if (route.key === "/tren-wisata") {
    content = (
      <TrendPage
        filters={filters}
        onFiltersChange={setFilters}
        onResetFilters={resetFilters}
        onNavigate={navigate}
      />
    );
  } else if (route.key === "/simulasi-kebijakan") {
    content = <SimulationPage filters={filters} onNavigate={navigate} />;
  } else if (route.key === "/rekomendasi-kebijakan") {
    content = <RecommendationPage filters={filters} onNavigate={navigate} />;
  } else if (route.key === "/laporan") {
    content = <ReportsPage filters={filters} onNavigate={navigate} />;
  } else if (route.key === "/admin") {
    content = <AdminPage filters={filters} onNavigate={navigate} />;
  } else {
    content = (
      <OverviewPage
        filters={filters}
        onFiltersChange={setFilters}
        onResetFilters={resetFilters}
        onNavigate={navigate}
      />
    );
  }

  return (
    <AppShell
      activeNav={route.nav}
      onNavigate={navigate}
      lastUpdated={dash.provenance.lastUpdated}
    >
      {content}
    </AppShell>
  );
}
