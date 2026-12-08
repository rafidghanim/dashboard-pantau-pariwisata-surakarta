import { useState } from "react";
import { X } from "lucide-react";
import { tourismService } from "../services/tourismService.js";
import {
  DashboardHeader,
  ProvenanceBanner,
  FilterBar,
  KpiCard,
  Panel,
  MapPanel,
  TrendChart,
  InsightCard,
  DestinationRanking,
  DistributionChart,
  DestinationStatus,
  DestinationInfo,
  Sheet,
} from "../components/ui.jsx";

export function OverviewPage({ filters, onFiltersChange, onResetFilters, onNavigate }) {
  const [selectedDest, setSelectedDest] = useState(null);
  const dashboard = tourismService.getDashboard(filters);

  const handleSelectById = (destId) => {
    const found = dashboard.mapPoints.find((p) => p.id === destId || p.code === destId);
    if (found) setSelectedDest(found);
  };

  return (
    <>
      <DashboardHeader
        eyebrow="Dinas Kebudayaan dan Pariwisata"
        title="Ringkasan Kunjungan"
        subtitle="Rekapitulasi jumlah pengunjung dan sebaran 24 objek wisata Kota Surakarta."
        filters={filters}
        onNavigate={onNavigate}
        onSelectDestination={handleSelectById}
      />
      <ProvenanceBanner provenance={dashboard.provenance} />
      <FilterBar value={filters} onChange={onFiltersChange} onReset={onResetFilters} />

      <div className="kpi-grid" aria-label="Ringkasan indikator wisata">
        {dashboard.kpis.items.map((metric) => (
          <KpiCard key={metric.id} metric={metric} />
        ))}
      </div>

      <div className="primary-grid">
        <Panel title="Peta sebaran kunjungan" icon="map" action="Kota Surakarta">
          <MapPanel points={dashboard.mapPoints} provenance={dashboard.provenance} />
        </Panel>

        <Panel title="Tren kunjungan wisatawan" icon="trend" action="Bulanan">
          <TrendChart points={dashboard.trend} provenance={dashboard.provenance} />
        </Panel>

        <InsightCard
          insight={dashboard.insight}
          provenance={dashboard.provenance}
          onDetail={() => onNavigate("/analisis-destinasi")}
        />
      </div>

      <div className="supporting-grid">
        <Panel
          title="Peringkat destinasi"
          icon="rank"
          action="Lihat semua"
          onAction={() => onNavigate("/analisis-destinasi")}
        >
          <DestinationRanking
            destinations={dashboard.destinations}
            limit={4}
            onSelect={(d) => handleSelectById(d.id)}
          />
        </Panel>

        <Panel title="Distribusi wisatawan" icon="distribution">
          <DistributionChart items={dashboard.distribution} provenance={dashboard.provenance} />
        </Panel>

        <Panel title="Status destinasi" icon="status" action="24 lokasi">
          <DestinationStatus items={dashboard.statuses} />
        </Panel>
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
          <DestinationInfo point={selectedDest} provenance={dashboard.provenance} />
        </aside>
      )}
      <Sheet open={Boolean(selectedDest)} onOpenChange={(o) => !o && setSelectedDest(null)}>
        {selectedDest && <DestinationInfo point={selectedDest} provenance={dashboard.provenance} />}
      </Sheet>
    </>
  );
}
