import { useState } from "react";
import { ArrowRight, CheckCircle2, SlidersHorizontal, X } from "lucide-react";
import { tourismService, formatInteger } from "../services/tourismService.js";
import {
  DashboardHeader,
  ProvenanceBanner,
  FilterBar,
  Panel,
  MapPanel,
  DistributionChart,
  DestinationRanking,
  InsightCard,
  TrendChart,
  DestinationInfo,
  Sheet,
} from "../components/ui.jsx";

function ActionCard({ icon: Icon, title, copy, action, onClick }) {
  return (
    <article className="action-card">
      <div className="action-icon">
        <Icon size={18} />
      </div>
      <h2>{title}</h2>
      <p>{copy}</p>
      <button className="export-button" type="button" onClick={onClick}>
        {action}
        <ArrowRight size={14} />
      </button>
    </article>
  );
}

/* ==================== SEBARAN KUNJUNGAN (/sebaran-kunjungan) ==================== */
export function DistributionPage({ filters, onFiltersChange, onResetFilters, onNavigate }) {
  const dashboard = tourismService.getDashboard(filters);
  const domesticVal =
    dashboard.kpis.items.find((it) => it.id === "domestic")?.value ?? 0;
  const domShare = dashboard.kpis.totalVisits
    ? Math.round((domesticVal / dashboard.kpis.totalVisits) * 100)
    : 0;

  return (
    <>
      <DashboardHeader
        eyebrow="Pemantauan Wilayah"
        title="Sebaran Kunjungan"
        subtitle="Titik lokasi 24 objek wisata beserta porsi pengunjung domestik dan mancanegara."
        filters={filters}
        onNavigate={onNavigate}
      />
      <ProvenanceBanner provenance={dashboard.provenance} />
      <FilterBar value={filters} onChange={onFiltersChange} onReset={onResetFilters} />

      <div className="section-grid section-grid-wide">
        <Panel title="Peta sebaran kunjungan" icon="map" action="Kota Surakarta">
          <MapPanel points={dashboard.mapPoints} provenance={dashboard.provenance} />
        </Panel>
        <Panel title="Distribusi wisatawan" icon="distribution">
          <DistributionChart items={dashboard.distribution} provenance={dashboard.provenance} />
        </Panel>
      </div>

      <div className="metric-strip">
        <div>
          <strong>{dashboard.mapPoints.length}</strong>
          <span>lokasi terpetakan</span>
        </div>
        <div>
          <strong>{formatInteger(dashboard.kpis.totalVisits)}</strong>
          <span>total kunjungan</span>
        </div>
        <div>
          <strong>{domShare}%</strong>
          <span>porsi wisatawan domestik</span>
        </div>
      </div>
    </>
  );
}

/* ==================== ANALISIS DESTINASI (/analisis-destinasi) ==================== */
export function AnalysisPage({ filters, onFiltersChange, onResetFilters, onNavigate }) {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedDest, setSelectedDest] = useState(null);

  const data = tourismService.getDashboard(filters);
  const categories = Array.from(new Set(data.destinations.map((d) => d.category))).sort();

  const filteredDestinations = data.destinations.filter((d) => {
    if (search.trim() && !d.name.toLowerCase().includes(search.trim().toLowerCase())) {
      return false;
    }
    if (categoryFilter && d.category !== categoryFilter) return false;
    if (statusFilter && d.status !== statusFilter) return false;
    return true;
  });

  const handleSelect = (d) => {
    const pt = data.mapPoints.find((p) => p.id === d.id) || d;
    setSelectedDest(pt);
  };

  return (
    <>
      <DashboardHeader
        eyebrow="Evaluasi Kinerja"
        title="Analisis Destinasi"
        subtitle="Daftar kunjungan, perubahan bulanan, dan status tiap objek wisata di Kota Surakarta."
        filters={filters}
        onNavigate={onNavigate}
        onSelectDestination={(id) => {
          const found = data.mapPoints.find((p) => p.id === id);
          if (found) setSelectedDest(found);
        }}
      />
      <ProvenanceBanner provenance={data.provenance} />
      <FilterBar value={filters} onChange={onFiltersChange} onReset={onResetFilters} />

      <div className="filter-bar" aria-label="Saring daftar objek wisata">
        <input
          type="search"
          className="filter-input"
          placeholder="Cari nama objek wisata..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="filter-select"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="">Semua kategori</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          className="filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">Semua status ({data.destinations.length})</option>
          <option value="good">Sangat baik</option>
          <option value="attention">Perlu perhatian</option>
          <option value="review">Perlu evaluasi</option>
        </select>
        {(search || categoryFilter || statusFilter) && (
          <button
            type="button"
            className="reset-button"
            onClick={() => {
              setSearch("");
              setCategoryFilter("");
              setStatusFilter("");
            }}
          >
            Hapus saringan
          </button>
        )}
      </div>

      <div className="section-grid">
        <Panel
          title={`Daftar objek wisata (${filteredDestinations.length})`}
          icon="rank"
          action="Klik baris untuk profil"
        >
          {filteredDestinations.length === 0 ? (
            <p className="empty-state">Tidak ada objek wisata yang cocok dengan saringan.</p>
          ) : (
            <DestinationRanking
              destinations={filteredDestinations}
              limit={0}
              onSelect={handleSelect}
            />
          )}
        </Panel>
        <InsightCard
          insight={data.insight}
          provenance={data.provenance}
          onDetail={() => onNavigate("/simulasi-kebijakan")}
        />
      </div>

      <div className="analysis-cards">
        <ActionCard
          icon={SlidersHorizontal}
          title="Uji proyeksi kunjungan"
          copy="Hitung perkiraan tambahan pengunjung dari rencana promosi, perbaikan akses, atau acara baru."
          action="Buka simulasi"
          onClick={() => onNavigate("/simulasi-kebijakan")}
        />
        <ActionCard
          icon={CheckCircle2}
          title="Perbarui berkas kunjungan"
          copy="Unggah rekapitulasi CSV bulanan terbaru atau periksa riwayat berkas yang sudah masuk."
          action="Kelola berkas CSV"
          onClick={() => onNavigate("/admin")}
        />
      </div>

      {selectedDest && (
        <aside className="destination-detail-panel" aria-label="Profil objek wisata">
          <button
            type="button"
            className="destination-detail-close"
            aria-label="Tutup profil"
            onClick={() => setSelectedDest(null)}
          >
            <X size={16} />
          </button>
          <DestinationInfo point={selectedDest} provenance={data.provenance} />
        </aside>
      )}
      <Sheet open={Boolean(selectedDest)} onOpenChange={(o) => !o && setSelectedDest(null)}>
        {selectedDest && <DestinationInfo point={selectedDest} provenance={data.provenance} />}
      </Sheet>
    </>
  );
}

/* ==================== TREN WISATA (/tren-wisata) ==================== */
export function TrendPage({ filters, onFiltersChange, onResetFilters, onNavigate }) {
  const data = tourismService.getDashboard(filters);
  const validPoints = data.trend.filter((it) => it.value !== null);
  const firstPt = validPoints[0];
  const lastPt = validPoints[validPoints.length - 1];
  const growth =
    firstPt?.value && lastPt?.value
      ? ((lastPt.value - firstPt.value) / firstPt.value) * 100
      : null;

  return (
    <>
      <DashboardHeader
        eyebrow="Catatan Bulanan"
        title="Tren Wisata"
        subtitle="Perkembangan jumlah pengunjung bulanan sepanjang Januari sampai November."
        filters={filters}
        onNavigate={onNavigate}
      />
      <ProvenanceBanner provenance={data.provenance} />
      <FilterBar value={filters} onChange={onFiltersChange} onReset={onResetFilters} />

      <div className="section-grid section-grid-wide">
        <Panel title="Tren kunjungan wisatawan" icon="trend" action="Bulanan">
          <TrendChart points={data.trend} provenance={data.provenance} />
        </Panel>
        <Panel title="Perubahan awal ke akhir periode" icon="status">
          <div className="trend-summary">
            <strong
              style={
                growth !== null && growth < 0
                  ? { color: "var(--status-danger)" }
                  : undefined
              }
            >
              {growth === null ? "-" : `${growth >= 0 ? "+" : ""}${growth.toFixed(1)}%`}
            </strong>
            <span>selisih bulan pertama terhadap bulan terakhir</span>
            <hr />
            <p>
              {firstPt && lastPt
                ? `Kunjungan bergerak dari ${formatInteger(firstPt.value)} pada bulan ${firstPt.label} menjadi ${formatInteger(lastPt.value)} pada bulan ${lastPt.label}.`
                : "Belum cukup data bulanan untuk menghitung selisih periode."}
            </p>
          </div>
        </Panel>
      </div>
    </>
  );
}
