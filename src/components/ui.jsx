import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Filler,
  Tooltip as ChartTooltip,
  Legend,
} from "chart.js";
import { Doughnut, Line, Bar } from "react-chartjs-2";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  ChevronRight,
  Download,
  FileText,
  Globe2,
  Info,
  Landmark,
  Layers3,
  LayoutDashboard,
  Lightbulb,
  LocateFixed,
  Map,
  MapPin,
  Medal,
  Menu,
  Minus,
  Mountain,
  PieChart,
  Plane,
  Plus,
  Search,
  Settings,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import {
  tourismService,
  formatInteger,
  formatPercent,
  formatDate,
  formatDateTimeWib,
} from "../services/tourismService.js";
import { MapCanvas } from "./MapCanvas.jsx";

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Filler,
  ChartTooltip,
  Legend
);

export function triggerFileDownload(content, filename, mime = "text/plain;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ==================== 1. SIDEBAR & APP SHELL ==================== */
const PRIMARY_NAV = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Sebaran kunjungan", href: "/sebaran-kunjungan", icon: MapPin },
  { label: "Analisis destinasi", href: "/analisis-destinasi", icon: Mountain },
  { label: "Tren wisata", href: "/tren-wisata", icon: BarChart3 },
];

export function AppShell({ activeNav, onNavigate, lastUpdated, children }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (e, href) => {
    e.preventDefault();
    setOpen(false);
    onNavigate(href);
  };

  return (
    <div className="dashboard-frame">
      {open && (
        <button
          type="button"
          className="sidebar-backdrop"
          aria-label="Tutup menu navigasi"
          onClick={() => setOpen(false)}
        />
      )}

      <aside className={`sidebar ${open ? "open" : ""}`} aria-label="Navigasi utama">
        <div className="sidebar-brand" onClick={() => onNavigate("/")}>
          <svg className="brand-mark" viewBox="0 0 100 48" aria-hidden="true">
            <path fill="currentColor" opacity=".36" d="M4 38 31 11l14 14L62 6l34 32H4Z" />
            <path fill="currentColor" opacity=".72" d="m5 38 18-15 15 7 23-15 34 23H5Z" />
            <path fill="currentColor" d="m4 38 27-27 11 11-10 8-10-4-10 12H4Z" />
          </svg>
          <h1 className="brand-title">
            Sistem Informasi
            <br />
            Pariwisata
          </h1>
          <p className="brand-subtitle">Kota Surakarta</p>
        </div>

        <nav className="nav-group" aria-label="Navigasi utama">
          {PRIMARY_NAV.map(({ label, href, icon: Icon }) => (
            <a
              key={label}
              href={href}
              className={`nav-link ${activeNav === label ? "active" : ""}`}
              onClick={(e) => go(e, href)}
            >
              <Icon />
              <span>{label}</span>
            </a>
          ))}
        </nav>

        <div className="nav-group">
          <div className="nav-label">Perencanaan</div>
          <a
            className={`nav-link ${activeNav === "Simulasi kebijakan" ? "active" : ""}`}
            href="/simulasi-kebijakan"
            onClick={(e) => go(e, "/simulasi-kebijakan")}
          >
            <FileText />
            <span>Simulasi kebijakan</span>
          </a>
          <a
            className={`nav-link ${activeNav === "Rekomendasi kebijakan" ? "active" : ""}`}
            href="/rekomendasi-kebijakan"
            onClick={(e) => go(e, "/rekomendasi-kebijakan")}
          >
            <MapPin />
            <span>Rekomendasi kebijakan</span>
          </a>
        </div>

        <div className="nav-group">
          <div className="nav-label">Dokumentasi</div>
          <a
            className={`nav-link ${activeNav === "Laporan" ? "active" : ""}`}
            href="/laporan"
            onClick={(e) => go(e, "/laporan")}
          >
            <FileText />
            <span>Laporan</span>
          </a>
        </div>

        <div className="nav-group">
          <div className="nav-label">Administrasi</div>
          <a
            className={`nav-link ${activeNav === "Admin" ? "active" : ""}`}
            href="/admin"
            onClick={(e) => go(e, "/admin")}
          >
            <Settings />
            <span>Manajemen data</span>
          </a>
        </div>

        <button
          type="button"
          className="updated-card"
          onClick={() => onNavigate("/admin")}
          title="Buka manajemen berkas CSV"
        >
          <div className="updated-label">Pembaruan data terakhir</div>
          <div className="updated-time">
            <span className="updated-dot" />
            <span>{lastUpdated ? formatDateTimeWib(lastUpdated) : "10 Nov 2026, 10.44 WIB"}</span>
            <ChevronRight size={13} />
          </div>
        </button>

        <button
          type="button"
          className="icon-button sidebar-close"
          aria-label="Tutup menu navigasi"
          onClick={() => setOpen(false)}
        >
          <X size={18} />
        </button>
      </aside>

      <main className="main-content">
        <button
          type="button"
          className="mobile-menu"
          aria-label="Buka menu navigasi"
          onClick={() => setOpen(true)}
        >
          <Menu size={20} />
        </button>
        <div className="content-width" id="overview">
          {children}
        </div>
      </main>
    </div>
  );
}

/* ==================== 2. DASHBOARD HEADER ==================== */
export function DashboardHeader({
  eyebrow = "Dinas Kebudayaan dan Pariwisata",
  title = "Ringkasan Kunjungan",
  subtitle = "Rekapitulasi jumlah pengunjung dan sebaran 24 objek wisata Kota Surakarta.",
  filters,
  onNavigate,
  onSelectDestination,
}) {
  const [query, setQuery] = useState("");
  const [openMenu, setOpenMenu] = useState(null);
  const [readNotif, setReadNotif] = useState(false);
  const inputRef = useRef(null);
  const actionsRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpenMenu("search");
        inputRef.current?.focus();
      } else if (e.key === "Escape") {
        setOpenMenu(null);
      }
    };
    const onClick = (e) => {
      if (actionsRef.current && !actionsRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, []);

  const results = query.trim() ? tourismService.globalSearch(query, filters) : [];
  const dash = tourismService.getDashboard(filters);
  const reviewCount = dash.destinations.filter((d) => d.status === "review").length;

  const handleQuickExport = () => {
    const { data } = tourismService.createReport({
      template: "tourism_overview",
      resource_id: "surakarta",
      period: filters?.period || "2026-ytd",
    });
    const exp = tourismService.buildReportExport(data.id, "html");
    triggerFileDownload(exp.content, exp.filename, exp.mime);
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div>
          <div className="eyebrow">{eyebrow}</div>
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">{subtitle}</p>
        </div>
      </div>

      <div className="top-actions" ref={actionsRef}>
        <div style={{ position: "relative" }}>
          <div
            className="search-control"
            onClick={() => {
              setOpenMenu("search");
              inputRef.current?.focus();
            }}
          >
            <Search size={16} />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onFocus={() => setOpenMenu("search")}
              onChange={(e) => {
                setQuery(e.target.value);
                setOpenMenu("search");
              }}
              placeholder="Cari objek wisata atau halaman..."
              aria-label="Cari objek wisata atau halaman"
            />
            <span className="key-hint">⌘ K</span>
          </div>

          {openMenu === "search" && query.trim() && (
            <div className="header-popover search-pop">
              <div className="pop-head">
                <span>Pencarian</span>
                <span>{results.length} hasil</span>
              </div>
              {results.length === 0 ? (
                <p style={{ padding: "10px", fontSize: 12, color: "var(--ink-secondary)", margin: 0 }}>
                  Tidak ditemukan hasil untuk "{query}".
                </p>
              ) : (
                results.map((r, idx) => (
                  <button
                    type="button"
                    key={`${r.title}-${idx}`}
                    className="pop-item"
                    onClick={() => {
                      setQuery("");
                      setOpenMenu(null);
                      if (r.destinationId && onSelectDestination) {
                        onSelectDestination(r.destinationId);
                      } else {
                        onNavigate(r.path);
                      }
                    }}
                  >
                    <div>
                      <strong>{r.title}</strong>
                      <small>{r.subtitle}</small>
                    </div>
                    <span className="data-table-count">{r.kind}</span>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          className="icon-button"
          aria-label="Pemberitahuan"
          onClick={() => {
            setOpenMenu(openMenu === "bell" ? null : "bell");
            setReadNotif(true);
          }}
        >
          <Bell size={17} />
          {!readNotif && <span className="notif-dot" />}
        </button>

        {openMenu === "bell" && (
          <div className="header-popover">
            <div className="pop-head">
              <span>Pemberitahuan</span>
              <span>Edisi {dash.provenance.datasetVersion}</span>
            </div>
            <button
              type="button"
              className="pop-item"
              onClick={() => {
                setOpenMenu(null);
                onNavigate("/analisis-destinasi");
              }}
            >
              <div>
                <strong>{reviewCount} objek wisata perlu dievaluasi</strong>
                <small>Periksa selisih kunjungan bulanan pada halaman Analisis Destinasi</small>
              </div>
            </button>
            <button
              type="button"
              className="pop-item"
              onClick={() => {
                setOpenMenu(null);
                onNavigate("/admin");
              }}
            >
              <div>
                <strong>{tourismService.getImports().length} berkas CSV tersimpan</strong>
                <small>{dash.provenance.sourceLabel}</small>
              </div>
            </button>
          </div>
        )}

        <button
          type="button"
          className="avatar"
          aria-label="Akun petugas"
          onClick={() => setOpenMenu(openMenu === "user" ? null : "user")}
        >
          RG
        </button>

        {openMenu === "user" && (
          <div className="header-popover">
            <div className="pop-head">
              <span>Raka Gunawan · Disbudpar</span>
              <span>Petugas</span>
            </div>
            <button
              type="button"
              className="pop-item"
              onClick={() => {
                setOpenMenu(null);
                onNavigate("/admin");
              }}
            >
              <div>
                <strong>Manajemen berkas CSV</strong>
                <small>Unggah atau periksa rekapitulasi bulanan</small>
              </div>
            </button>
            <button
              type="button"
              className="pop-item"
              onClick={() => {
                tourismService.resetAllData();
                setOpenMenu(null);
              }}
            >
              <div>
                <strong>Muat ulang data bawaan</strong>
                <small>Kembalikan rekapitulasi 2025 dan 2026 ke kondisi awal</small>
              </div>
            </button>
          </div>
        )}

        <button className="export-button" type="button" onClick={handleQuickExport}>
          <Download size={15} />
          Unduh ringkasan
        </button>
      </div>
    </header>
  );
}

/* ==================== 3. PROVENANCE BANNER, FILTER BAR, PANEL, KPI ==================== */
export function ProvenanceBanner({ provenance }) {
  if (!provenance) return null;
  return (
    <aside className="provenance-banner" role="status">
      <div className="provenance-main">
        <Info size={15} />
        {provenance.sourceLabel}
      </div>
      <div className="provenance-meta">
        Edisi {provenance.datasetVersion} · Pembaruan {formatDate(provenance.lastUpdated)}
      </div>
    </aside>
  );
}

export function FilterBar({ value, onChange, onReset }) {
  return (
    <div className="filter-bar" aria-label="Filter data kunjungan">
      <label className="sr-only" htmlFor="region">
        Wilayah
      </label>
      <select
        id="region"
        className="filter-select"
        value={value.regionId}
        onChange={(e) => onChange({ ...value, regionId: e.target.value })}
      >
        <option value="surakarta">Kota Surakarta</option>
      </select>

      <label className="sr-only" htmlFor="period">
        Periode
      </label>
      <select
        id="period"
        className="filter-select"
        value={value.period}
        onChange={(e) => onChange({ ...value, period: e.target.value })}
      >
        <option value="2026-ytd">Jan s.d. Nov 2026</option>
        <option value="2025-ytd">Jan s.d. Nov 2025</option>
      </select>

      <label className="sr-only" htmlFor="category">
        Kategori wisatawan
      </label>
      <select
        id="category"
        className={`filter-select ${value.visitorCategory === "all" ? "category-all" : ""}`}
        value={value.visitorCategory}
        onChange={(e) => onChange({ ...value, visitorCategory: e.target.value })}
      >
        <option value="all">Semua</option>
        <option value="domestic">Domestik</option>
        <option value="international">Mancanegara</option>
      </select>

      <button className="reset-button" type="button" onClick={onReset}>
        Atur ulang
      </button>
    </div>
  );
}

const PANEL_ICONS = {
  map: Map,
  trend: TrendingUp,
  rank: Medal,
  distribution: PieChart,
  status: BarChart3,
};

export function Panel({ title, action, onAction, icon = "status", children, className = "", flush = false }) {
  const Icon = PANEL_ICONS[icon] || BarChart3;
  return (
    <section className={`panel ${className}`}>
      <header className="panel-header">
        <h2 className="panel-title">
          <Icon size={17} strokeWidth={2.2} />
          {title}
        </h2>
        {action &&
          (onAction ? (
            <button type="button" className="panel-action panel-action-btn" onClick={onAction}>
              {action}
            </button>
          ) : (
            <span className="panel-action">{action}</span>
          ))}
      </header>
      <div className={`panel-body ${flush ? "flush" : ""}`}>{children}</div>
    </section>
  );
}

const KPI_ICONS = { visits: Users, destinations: MapPin, domestic: Plane, international: Globe2 };

export function KpiCard({ metric }) {
  const Icon = KPI_ICONS[metric.id] || Users;
  return (
    <article className="kpi-card">
      <div className="kpi-top">
        <div className="kpi-label">{metric.label}</div>
        <div className="kpi-icon">
          <Icon size={16} />
        </div>
      </div>
      <div className="kpi-value">{formatInteger(metric.value)}</div>
      <div className="kpi-footer">
        <span
          className={
            metric.trend === "up"
              ? "positive"
              : metric.trend === "down"
              ? "status-danger"
              : ""
          }
        >
          {metric.comparison}
        </span>
      </div>
      {metric.id === "visits" && (
        <svg className="kpi-spark" viewBox="0 0 90 38" fill="none" aria-hidden="true">
          <path
            d="M2 31c8-11 13-7 19-12 7-6 10 4 17-2 8-7 12-16 19-11 8 5 12-4 17-3 5 1 7 6 14-1"
            stroke="var(--accent-teal)"
            strokeWidth="2"
          />
        </svg>
      )}
    </article>
  );
}

export function InsightCard({ insight, provenance, onDetail }) {
  return (
    <aside className="insight-card">
      <div className="insight-head">
        <Lightbulb size={20} />
        Sorotan kunjungan
      </div>
      <h2 className="insight-title">{insight.title}</h2>
      <p className="insight-copy">{insight.body}</p>
      <button type="button" className="insight-link" onClick={onDetail}>
        Lihat rincian <ArrowRight size={14} />
      </button>
      <p className="insight-source">
        {insight.evidence} · Edisi {provenance.datasetVersion}
      </p>
    </aside>
  );
}

export function DestinationStatus({ items }) {
  return (
    <div className="status-grid">
      {items.map((item) => (
        <div className={`status-card ${item.status}`} key={item.id}>
          <div className="status-number">{formatPercent(item.percentage)}</div>
          <div className="status-label">{item.label}</div>
          <div className="status-bar" aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}

export function DestinationRanking({ destinations, limit = 4, onSelect }) {
  const shown = limit ? destinations.slice(0, limit) : destinations;
  return (
    <div>
      <table className="ranking-table">
        <caption className="sr-only">Peringkat destinasi Kota Surakarta</caption>
        <thead>
          <tr>
            <th>#</th>
            <th>Destinasi</th>
            <th>Kunjungan</th>
            <th>Pertumbuhan</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((d, index) => (
            <tr key={d.id} onClick={() => onSelect && onSelect(d)}>
              <td>{index + 1}</td>
              <td>
                <div className="destination-cell">
                  <span className="destination-thumb">
                    <Landmark size={14} />
                  </span>
                  <div>
                    <div>{d.name}</div>
                    {!limit && (
                      <div style={{ fontSize: 9.5, fontWeight: 400, color: "var(--ink-secondary)" }}>
                        {d.category}
                      </div>
                    )}
                  </div>
                </div>
              </td>
              <td className="font-data">{formatInteger(d.visits)}</td>
              <td
                className={
                  d.growth === null
                    ? "muted"
                    : d.growth >= 0
                    ? "positive"
                    : "status-danger"
                }
              >
                {d.growth === null ? (
                  "-"
                ) : (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                    <ArrowUpRight
                      size={12}
                      style={d.growth < 0 ? { transform: "rotate(90deg)" } : undefined}
                    />
                    {formatPercent(d.growth)}
                  </span>
                )}
              </td>
              <td>
                <span className={`status-pill ${d.status}`}>
                  {d.status === "good"
                    ? "Sangat baik"
                    : d.status === "attention"
                    ? "Perlu perhatian"
                    : "Perlu evaluasi"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="ranking-mobile">
        {shown.map((d, index) => (
          <div
            className="ranking-mobile-row"
            key={d.id}
            onClick={() => onSelect && onSelect(d)}
          >
            <div className="ranking-mobile-meta">
              <strong>{index + 1}.</strong>
              <span>{d.name}</span>
            </div>
            <span className={`status-pill ${d.status}`}>{formatInteger(d.visits)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ==================== 4. CHARTS (Trend, Distribution, Policy) ==================== */
export function TrendChart({ points }) {
  const [showTable, setShowTable] = useState(false);
  const hasData = points.some((p) => p.value !== null);
  if (!hasData) return <p className="empty-state">Belum ada catatan pada periode ini.</p>;

  const currentYear = points[0]?.year;
  const comparisonYear = currentYear ? String(Number(currentYear) - 1) : null;
  const hasComparison = points.some((p) => p.comparisonValue !== null);
  const comparisonLabel = comparisonYear ? `Tahun ${comparisonYear}` : "Tahun sebelumnya";

  const data = {
    labels: points.map((p) => p.label),
    datasets: [
      {
        label: currentYear ? `Tahun ${currentYear}` : "Kunjungan",
        data: points.map((p) => p.value),
        borderColor: "#168c8d",
        backgroundColor: "rgba(22, 140, 141, 0.12)",
        borderWidth: 3,
        pointRadius: 3.5,
        pointBackgroundColor: "#168c8d",
        tension: 0.36,
        fill: true,
      },
      ...(hasComparison
        ? [
            {
              label: comparisonLabel,
              data: points.map((p) => p.comparisonValue),
              borderColor: "#a7b9c2",
              borderDash: [5, 4],
              borderWidth: 2,
              pointRadius: 0,
              tension: 0.36,
              fill: false,
            },
          ]
        : []),
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: {
      legend: {
        position: "top",
        align: "end",
        labels: { boxWidth: 12, color: "#617184", font: { size: 10 } },
      },
      tooltip: {
        mode: "index",
        intersect: false,
        callbacks: {
          label: (ctx) => ` ${ctx.dataset.label}: ${formatInteger(ctx.raw)}`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: "#7b8995", font: { size: 10 } },
      },
      y: {
        grid: { color: "#edf1f1" },
        ticks: {
          maxTicksLimit: 4,
          color: "#7b8995",
          font: { size: 10 },
          callback: (val) => `${Math.round(Number(val) / 1000)}K`,
        },
      },
    },
  };

  return (
    <div className="chart-wrap">
      <p className="chart-summary">Jumlah pengunjung per bulan di Kota Surakarta</p>
      <div style={{ height: 205 }}>
        <Line data={data} options={options} />
      </div>
      <button
        className="table-toggle"
        type="button"
        onClick={() => setShowTable(!showTable)}
        aria-expanded={showTable}
      >
        <span className="table-toggle-icon" aria-hidden="true">
          {showTable ? "-" : "+"}
        </span>
        {showTable ? "Tutup tabel angka" : "Tampilkan tabel angka"}
      </button>
      {showTable && (
        <div className="data-table-panel">
          <div className="data-table-heading">
            <div>
              <strong>Angka kunjungan bulanan</strong>
              <span>Perbandingan bulan yang sama dengan tahun sebelumnya</span>
            </div>
            <span className="data-table-count">{points.length} bulan</span>
          </div>
          <div className="data-table-scroll">
            <table className="accessible-table">
              <thead>
                <tr>
                  <th>Bulan</th>
                  <th className="number-cell">{currentYear ? `Tahun ${currentYear}` : "Kunjungan"}</th>
                  <th className="number-cell">{comparisonLabel}</th>
                </tr>
              </thead>
              <tbody>
                {points.map((pt) => (
                  <tr key={pt.label}>
                    <td>{pt.label}</td>
                    <td className="number-cell font-data">{formatInteger(pt.value)}</td>
                    <td className="number-cell font-data table-muted">
                      {formatInteger(pt.comparisonValue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function DistributionChart({ items }) {
  const [showTable, setShowTable] = useState(false);
  const total = items.reduce((s, it) => s + (it.count ?? 0), 0);
  if (!total) return <p className="empty-state">Belum ada catatan komposisi pengunjung.</p>;

  const data = {
    labels: items.map((it) => it.label),
    datasets: [
      {
        data: items.map((it) => it.count),
        backgroundColor: items.map((it) => (it.color === "dark" ? "#102338" : "#c4d6d8")),
        borderWidth: 0,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    cutout: "66%",
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => ` ${ctx.label}: ${formatInteger(ctx.raw)}`,
        },
      },
    },
  };

  return (
    <div className="distribution-section">
      <div className="distribution-layout">
        <div className="distribution-chart-wrap">
          <Doughnut data={data} options={options} />
          <div className="donut-center-label">
            <strong>{formatPercent(items[0]?.percentage ?? 0)}</strong>
            <span>Domestik</span>
          </div>
        </div>
        <div className="distribution-list">
          {items.map((item) => (
            <div className="distribution-item" key={item.label}>
              <span className={`distribution-dot ${item.color}`} />
              <div>
                {item.label}
                <strong>
                  {formatInteger(item.count)}{" "}
                  <span className="font-data">({formatPercent(item.percentage)})</span>
                </strong>
              </div>
            </div>
          ))}
        </div>
      </div>

      <button
        className="table-toggle"
        type="button"
        onClick={() => setShowTable(!showTable)}
        aria-expanded={showTable}
      >
        <span className="table-toggle-icon" aria-hidden="true">
          {showTable ? "-" : "+"}
        </span>
        {showTable ? "Tutup tabel angka" : "Tampilkan tabel angka"}
      </button>

      {showTable && (
        <div className="data-table-panel">
          <div className="data-table-heading">
            <div>
              <strong>Komposisi wisatawan</strong>
              <span>Jumlah dan porsi tiap kelompok pengunjung</span>
            </div>
            <span className="data-table-count">{items.length} kelompok</span>
          </div>
          <div className="data-table-scroll">
            <table className="accessible-table">
              <thead>
                <tr>
                  <th>Kelompok</th>
                  <th className="number-cell">Jumlah</th>
                  <th className="number-cell">Porsi</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.label}>
                    <td>
                      <span className={`table-category-dot ${item.color}`} />
                      {item.label}
                    </td>
                    <td className="number-cell font-data">{formatInteger(item.count)}</td>
                    <td className="number-cell font-data">{formatPercent(item.percentage)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function SimulationComparisonChart({ result }) {
  const values = [
    result.baseline_visits,
    result.output.projected_visits_raw,
    result.output.projected_visits,
  ];
  const data = {
    labels: ["Kunjungan awal", "Hitung murni", "Proyeksi akhir"],
    datasets: [
      {
        data: values,
        backgroundColor: ["#a7b9c2", "#168c8d", "#0e6e73"],
        borderRadius: 5,
        barThickness: 38,
      },
    ],
  };
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: { label: (ctx) => ` ${formatInteger(ctx.raw)} kunjungan` },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: "#617184", font: { size: 10 } } },
      y: {
        beginAtZero: true,
        grid: { color: "#edf1f1" },
        ticks: {
          color: "#7b8995",
          font: { size: 10 },
          callback: (v) => `${Math.round(Number(v) / 1000)}K`,
        },
      },
    },
  };
  return (
    <div className="policy-chart">
      <div className="policy-chart-heading">
        <strong>Perbandingan kunjungan</strong>
        <span>Angka awal dibandingkan dengan hasil hitung dan batas daya tampung</span>
      </div>
      <div style={{ height: 205 }}>
        <Bar data={data} options={options} />
      </div>
    </div>
  );
}

export function RecommendationComparisonChart({ recommendation }) {
  const labelMap = {
    growth_opportunity: "Peluang tumbuh",
    cost_efficiency: "Efisiensi biaya",
    capacity_headroom: "Sisa daya tampung",
    data_quality: "Kelengkapan data",
  };
  const entries = Object.entries(recommendation.components);
  const data = {
    labels: entries.map(([k]) => labelMap[k] || k),
    datasets: [
      {
        data: entries.map(([, v]) => Number((v * 100).toFixed(1))),
        backgroundColor: "#168c8d",
        borderRadius: 4,
        barThickness: 20,
      },
    ],
  };
  const options = {
    indexAxis: "y",
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: (ctx) => ` ${ctx.raw}%` } },
    },
    scales: {
      x: {
        min: 0,
        max: 35,
        grid: { color: "#edf1f1" },
        ticks: { color: "#7b8995", font: { size: 10 }, callback: (v) => `${v}%` },
      },
      y: { grid: { display: false }, ticks: { color: "#617184", font: { size: 10 } } },
    },
  };
  return (
    <div className="policy-chart">
      <div className="policy-chart-heading">
        <strong>Rincian nilai per faktor</strong>
        <span>Sumbangan tiap faktor terhadap skor akhir usulan</span>
      </div>
      <div style={{ height: 205 }}>
        <Bar data={data} options={options} />
      </div>
    </div>
  );
}

/* ==================== 5. DESTINATION INFO & INTERACTIVE SURAKARTA MAP ==================== */
export function DestinationInfo({ point, provenance }) {
  const intensityLabel =
    point.intensity === "high" ? "Tinggi" : point.intensity === "medium" ? "Sedang" : "Rendah";

  return (
    <article className="destination-info" aria-label={`Profil ${point.name}`}>
      <header className="destination-info-header">
        <div className="destination-info-heading">
          <p className="destination-info-eyebrow">Profil objek wisata</p>
          <h3 className="destination-info-title">{point.name}</h3>
          <p className="destination-info-meta">
            {point.category ?? "Objek wisata"}
            {point.regionName ? ` · ${point.regionName}` : " · Kota Surakarta"}
          </p>
        </div>
        <span className={`destination-intensity ${point.intensity || "medium"}`}>
          {intensityLabel}
        </span>
      </header>

      <section className="destination-info-stat" aria-label="Statistik kunjungan">
        <div>
          <p className="destination-info-label">Total kunjungan</p>
          <p className="destination-info-value">{formatInteger(point.visits)}</p>
        </div>
        {point.periodLabel && <p className="destination-info-period">{point.periodLabel}</p>}
      </section>

      <section className="destination-info-section">
        <h4>Keterangan singkat</h4>
        <p>
          {point.overview ||
            "Terdaftar dalam katalog objek wisata Kota Surakarta."}
        </p>
      </section>

      {point.latitude !== undefined && (
        <section className="destination-info-section">
          <h4>Alamat dan koordinat</h4>
          {point.address && <p>{point.address}</p>}
          <p className="destination-info-coordinates">
            {Number(point.latitude).toFixed(5)}, {Number(point.longitude).toFixed(5)}
          </p>
        </section>
      )}

      <footer className="destination-info-context">
        <h4>Sumber pencatatan</h4>
        <p>{provenance?.sourceLabel ?? "Dinas Kebudayaan dan Pariwisata Kota Surakarta"}</p>
        {provenance?.lastUpdated && <p>Pembaruan {formatDate(provenance.lastUpdated)}.</p>}
      </footer>
    </article>
  );
}

export function Sheet({ open, onOpenChange, children }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[2000] md:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Profil objek wisata"
    >
      <button
        type="button"
        className="absolute inset-0 bg-[rgba(16,35,56,.35)] border-0"
        aria-label="Tutup profil"
        onClick={() => onOpenChange(false)}
      />
      <div className="absolute inset-x-0 bottom-0 max-h-[78vh] overflow-y-auto rounded-t-2xl border-t border-[var(--line)] bg-white p-2 shadow-2xl">
        <button
          type="button"
          className="destination-detail-close"
          aria-label="Tutup profil"
          onClick={() => onOpenChange(false)}
        >
          <X size={15} />
        </button>
        {children}
      </div>
    </div>
  );
}

function MapControlTooltip({ label, children }) {
  return (
    <span className="group relative inline-flex">
      <span className="sr-only">{label}</span>
      {children}
      <span
        role="tooltip"
        className="pointer-events-none absolute left-full top-1/2 z-[1100] ml-2 hidden -translate-y-1/2 whitespace-nowrap rounded-md bg-[var(--ink-primary)] px-2 py-1 text-[10px] font-semibold text-white shadow-md group-hover:block group-focus-within:block"
      >
        {label}
      </span>
    </span>
  );
}

export function MapPanel({ points, provenance }) {
  const [selectedId, setSelectedId] = useState(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [satellite, setSatellite] = useState(false);
  const mapRef = useRef(null);

  const selected = useMemo(
    () => points.find((point) => point.id === selectedId) ?? null,
    [points, selectedId]
  );

  const selectDestination = useCallback(
    (id) => {
      const point = points.find((item) => item.id === id);
      if (!point) return;
      setSelectedId(id);
      mapRef.current?.focusOn(point);
    },
    [points]
  );

  const clearSelection = useCallback(() => {
    setSelectedId(null);
    setDetailOpen(false);
  }, []);

  const openDetail = useCallback(() => setDetailOpen(true), []);

  return (
    <div className="map-panel-wrap">
      <div className="map-shell" data-testid="interactive-map">
        <div className="map-canvas">
          <MapCanvas
            ref={mapRef}
            points={points}
            selectedId={selectedId}
            onSelect={selectDestination}
            onClear={clearSelection}
            satellite={satellite}
            onOpenDetail={openDetail}
          />
          <div className="map-control-stack" aria-label="Kontrol peta">
            <MapControlTooltip label="Perbesar">
              <button
                type="button"
                className="ui-button ui-button-map ui-button-icon"
                aria-label="Perbesar peta"
                onClick={() => mapRef.current?.zoomIn()}
              >
                <Plus size={16} />
              </button>
            </MapControlTooltip>
            <MapControlTooltip label="Perkecil">
              <button
                type="button"
                className="ui-button ui-button-map ui-button-icon"
                aria-label="Perkecil peta"
                onClick={() => mapRef.current?.zoomOut()}
              >
                <Minus size={16} />
              </button>
            </MapControlTooltip>
            <MapControlTooltip label="Tampilan penuh">
              <button
                type="button"
                className="ui-button ui-button-map ui-button-icon"
                aria-label="Atur ulang tampilan peta"
                onClick={() => mapRef.current?.reset()}
              >
                <LocateFixed size={15} />
              </button>
            </MapControlTooltip>
            <MapControlTooltip label={satellite ? "Peta jalan" : "Peta topografi"}>
              <button
                type="button"
                className="ui-button ui-button-map ui-button-icon"
                aria-label={satellite ? "Gunakan peta jalan" : "Tampilkan peta topografi"}
                aria-pressed={satellite}
                onClick={() => setSatellite((value) => !value)}
              >
                <Layers3 size={15} />
              </button>
            </MapControlTooltip>
          </div>
          <div className="map-attribution-note">
            {satellite ? "© OpenTopoMap" : "© OpenStreetMap"}
          </div>
          <div className="map-legend-card" aria-label="Legenda tingkat kunjungan">
            <span>
              <i className="legend-dot low" />
              Rendah
            </span>
            <span>
              <i className="legend-dot medium" />
              Sedang
            </span>
            <span>
              <i className="legend-dot high" />
              Tinggi
            </span>
          </div>
        </div>
      </div>

      {selected && detailOpen && (
        <aside className="destination-detail-panel" aria-label="Profil objek wisata">
          <button
            type="button"
            className="destination-detail-close"
            aria-label="Tutup profil"
            onClick={() => setDetailOpen(false)}
          >
            <X size={16} />
          </button>
          <DestinationInfo point={selected} provenance={provenance} />
        </aside>
      )}
      <Sheet open={Boolean(selected) && detailOpen} onOpenChange={(o) => !o && setDetailOpen(false)}>
        {selected && <DestinationInfo point={selected} provenance={provenance} />}
      </Sheet>
      <p className="sr-only">
        Klik titik lokasi pada peta untuk melihat jumlah kunjungan dan alamat objek wisata.
      </p>

      <div className="map-list" aria-label="Daftar objek wisata Kota Surakarta">
        {points.map((point) => (
          <button
            className={`map-list-item ${selectedId === point.id ? "selected" : ""}`}
            key={point.id}
            type="button"
            onClick={() => selectDestination(point.id)}
            aria-pressed={selectedId === point.id}
          >
            <span>{point.name}</span>
            <strong className="font-data">{formatInteger(point.visits)}</strong>
          </button>
        ))}
      </div>
    </div>
  );
}
