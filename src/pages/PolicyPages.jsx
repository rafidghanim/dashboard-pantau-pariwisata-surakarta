import { useState, useMemo } from "react";
import { BarChart3, Play } from "lucide-react";
import {
  tourismService,
  formatInteger,
} from "../services/tourismService.js";
import {
  DashboardHeader,
  ProvenanceBanner,
  SimulationComparisonChart,
  RecommendationComparisonChart,
} from "../components/ui.jsx";

const RATE_OPTIONS = [
  ["0", "Tidak ada"],
  ["0.1", "Rendah (10%)"],
  ["0.2", "Sedang (20%)"],
  ["0.3", "Tinggi (30%)"],
];

const COST_OPTIONS = [
  ["50000000", "Rp50 juta"],
  ["100000000", "Rp100 juta"],
  ["250000000", "Rp250 juta"],
  ["500000000", "Rp500 juta"],
];

const COMPONENT_LABELS = {
  growth_opportunity: "Peluang tumbuh",
  cost_efficiency: "Efisiensi biaya",
  capacity_headroom: "Sisa daya tampung",
  data_quality: "Kelengkapan data",
};

const PRIORITY_LABELS = {
  high: "Prioritas tinggi",
  medium: "Prioritas sedang",
  review: "Perlu ditinjau",
};

const percentFmt = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });
const rupiahFmt = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

function buildCapacityPresets(baseline) {
  const b = Math.max(10000, Number(baseline) || 20000);
  const roundTo = (v) => Math.ceil(v / 5000) * 5000;
  return Array.from(
    new Set([roundTo(b * 1.1), roundTo(b * 1.25), roundTo(b * 1.5), roundTo(b * 2)])
  );
}

/* ==================== SIMULASI KEBIJAKAN (/simulasi-kebijakan) ==================== */
export function SimulationPage({ filters, onNavigate }) {
  const data = tourismService.getDashboard(filters);
  const savedScenarios = tourismService.getScenarios();
  const initialDest = data.destinations[0];

  const [destName, setDestName] = useState(initialDest?.name ?? "");
  const [period, setPeriod] = useState("2027");
  const [baseline, setBaseline] = useState(initialDest?.visits ?? 20000);
  const [promotion, setPromotion] = useState("0.2");
  const [access, setAccess] = useState("0.1");
  const [eventRate, setEventRate] = useState("0.2");
  const capacityOptions = useMemo(() => buildCapacityPresets(baseline), [baseline]);
  const [capacity, setCapacity] = useState(() => buildCapacityPresets(initialDest?.visits)[1]);
  const [cost, setCost] = useState("100000000");
  const [result, setResult] = useState(() => savedScenarios[0] ?? null);
  const [error, setError] = useState("");

  const handleDestinationInput = (nextName) => {
    setDestName(nextName);
    const matched = data.destinations.find(
      (d) => d.name.toLowerCase() === nextName.trim().toLowerCase()
    );
    if (matched) {
      setBaseline(matched.visits);
      setCapacity(buildCapacityPresets(matched.visits)[1]);
    }
  };

  const handleBaselineSelect = (visitsStr) => {
    const v = Number(visitsStr);
    setBaseline(v);
    setCapacity(buildCapacityPresets(v)[1]);
    const matched = data.destinations.find((d) => d.visits === v);
    if (matched) setDestName(matched.name);
  };

  function submit(e) {
    e.preventDefault();
    setError("");
    try {
      const capVal =
        Number(capacity) >= Number(baseline)
          ? Number(capacity)
          : buildCapacityPresets(baseline)[0];
      const response = tourismService.createScenario({
        destination_name: destName || initialDest?.name || "Destinasi Surakarta",
        period,
        input_dataset_version_id: data.provenance.datasetVersion,
        baseline_visits: Number(baseline),
        promotion_rate: Number(promotion),
        access_rate: Number(access),
        event_rate: Number(eventRate),
        promotion_elasticity: 0.4,
        access_elasticity: 0.25,
        event_elasticity: 0.3,
        capacity_limit: capVal,
        intervention_cost: Number(cost),
      });
      setResult(response.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Simulasi gagal dihitung.");
    }
  }

  return (
    <>
      <DashboardHeader
        eyebrow="Perencanaan"
        title="Simulasi Kebijakan"
        subtitle="Perkirakan tambahan kunjungan dari rencana promosi, perbaikan akses, acara, dan anggaran."
        filters={filters}
        onNavigate={onNavigate}
      />
      <ProvenanceBanner provenance={data.provenance} />

      <div className="scenario-layout">
        <form className="scenario-form policy-form" onSubmit={submit}>
          <div className="eyebrow">Parameter rencana</div>
          <h2>Sasaran program</h2>

          <label>
            Objek wisata sasaran
            <input
              name="destination_name"
              type="search"
              list="simulation-destinations"
              value={destName}
              onChange={(e) => handleDestinationInput(e.target.value)}
              placeholder="Ketik nama objek wisata..."
              autoComplete="off"
            />
            <datalist id="simulation-destinations">
              {data.destinations.map((d) => (
                <option key={d.id} value={d.name} />
              ))}
            </datalist>
            <small className="form-help">
              Pilih satu dari {data.destinations.length} objek wisata Kota Surakarta.
            </small>
          </label>

          <label>
            Tahun target
            <select value={period} onChange={(e) => setPeriod(e.target.value)}>
              <option value="2027">2027</option>
              <option value="2028">2028</option>
              <option value="2029">2029</option>
            </select>
          </label>

          <label>
            Kunjungan awal
            <select
              value={baseline}
              onChange={(e) => handleBaselineSelect(e.target.value)}
              disabled={!data.destinations.length}
            >
              {data.destinations.map((d) => (
                <option key={d.id} value={d.visits}>
                  {formatInteger(d.visits)} kunjungan · {d.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Tingkat promosi
            <select value={promotion} onChange={(e) => setPromotion(e.target.value)}>
              {RATE_OPTIONS.map(([val, lbl]) => (
                <option key={val} value={val}>
                  {lbl}
                </option>
              ))}
            </select>
          </label>

          <label>
            Perbaikan aksesibilitas
            <select value={access} onChange={(e) => setAccess(e.target.value)}>
              {RATE_OPTIONS.map(([val, lbl]) => (
                <option key={val} value={val}>
                  {lbl}
                </option>
              ))}
            </select>
          </label>

          <label>
            Penyelenggaraan acara
            <select value={eventRate} onChange={(e) => setEventRate(e.target.value)}>
              {RATE_OPTIONS.map(([val, lbl]) => (
                <option key={val} value={val}>
                  {lbl}
                </option>
              ))}
            </select>
          </label>

          <label>
            Batas daya tampung
            <select
              value={capacityOptions.includes(Number(capacity)) ? capacity : capacityOptions[0]}
              onChange={(e) => setCapacity(Number(e.target.value))}
            >
              {capacityOptions.map((cap) => (
                <option key={cap} value={cap}>
                  {formatInteger(cap)} kunjungan
                </option>
              ))}
            </select>
          </label>

          <label>
            Anggaran program
            <select value={cost} onChange={(e) => setCost(e.target.value)}>
              {COST_OPTIONS.map(([val, lbl]) => (
                <option key={val} value={val}>
                  {lbl}
                </option>
              ))}
            </select>
          </label>

          <p className="form-help">
            Ubah parameter di atas untuk membandingkan perkiraan kunjungan dengan daya tampung lokasi.
          </p>

          <button className="export-button" type="submit" disabled={!data.destinations.length}>
            <Play size={14} />
            Hitung simulasi
          </button>

          {error && (
            <p role="alert" className="admin-error">
              {error}
            </p>
          )}
        </form>

        <div className="scenario-result">
          {result ? (
            <>
              <div className="action-icon">
                <BarChart3 size={18} />
              </div>
              <h2>
                {result.destination_name} ({result.period})
              </h2>
              <div className="policy-metrics">
                <span>
                  <small>Proyeksi kunjungan</small>
                  <strong>{formatInteger(result.output.projected_visits)}</strong>
                </span>
                <span>
                  <small>Tambahan kunjungan</small>
                  <strong>+{formatInteger(result.output.incremental_visits)}</strong>
                </span>
                <span>
                  <small>Kenaikan sebelum batas kapasitas</small>
                  <strong>+{percentFmt.format(result.output.impact * 100)}%</strong>
                </span>
                <span>
                  <small>Rasio terhadap anggaran</small>
                  <strong>
                    {formatInteger(result.output.cost_efficiency * 1_000_000)} kunjungan / Rp1 jt
                  </strong>
                </span>
                <span>
                  <small>Biaya per pengunjung tambahan</small>
                  <strong>
                    {result.output.cost_per_incremental_visit == null
                      ? "Tidak ada tambahan"
                      : rupiahFmt.format(result.output.cost_per_incremental_visit)}
                  </strong>
                </span>
              </div>

              <SimulationComparisonChart result={result} />

              <p style={{ marginBottom: 0 }}>
                {result.output.capacity_constrained
                  ? `Angka proyeksi tertahan pada batas daya tampung ${formatInteger(
                      result.capacity_limit
                    )} kunjungan.`
                  : "Angka proyeksi masih berada di bawah batas daya tampung yang ditetapkan."}{" "}
                {result.output.methodology}
              </p>
            </>
          ) : (
            <>
              <h2>Belum ada skenario yang dihitung</h2>
              <p>
                Pilih objek wisata beserta perkiraan promosi, akses, acara, dan anggaran di sebelah
                kiri, lalu tekan tombol hitung.
              </p>
            </>
          )}
        </div>
      </div>
    </>
  );
}

/* ==================== REKOMENDASI KEBIJAKAN (/rekomendasi-kebijakan) ==================== */
export function RecommendationPage({ filters, onNavigate }) {
  const data = tourismService.getDashboard(filters);
  const scenarios = tourismService.getScenarios();
  const [scenarioId, setScenarioId] = useState(scenarios[0]?.id ?? "");
  const [title, setTitle] = useState("Promosi terarah");
  const [risk, setRisk] = useState("sedang");
  const [recommendation, setRecommendation] = useState(() => {
    const existing = tourismService.getRecommendations();
    return existing[0] ?? null;
  });
  const [error, setError] = useState("");

  function submit(e) {
    e.preventDefault();
    setError("");
    try {
      const response = tourismService.createRecommendation({
        scenario_id: scenarioId,
        title,
        risk,
      });
      setRecommendation(response.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghitung rekomendasi");
    }
  }

  return (
    <>
      <DashboardHeader
        eyebrow="Perencanaan"
        title="Rekomendasi Kebijakan"
        subtitle="Penilaian prioritas usulan program berdasarkan hasil simulasi yang tersimpan."
        filters={filters}
        onNavigate={onNavigate}
      />
      <ProvenanceBanner provenance={data.provenance} />

      <div className="recommendation-list">
        <form className="recommendation-card policy-form" onSubmit={submit}>
          <div className="eyebrow">Penilaian usulan</div>
          <h2>Susun rekomendasi</h2>

          <label>
            Skenario simulasi
            <select
              required
              value={scenarioId}
              onChange={(e) => setScenarioId(e.target.value)}
            >
              {scenarios.length === 0 && (
                <option value="" disabled>
                  Buat simulasi terlebih dahulu
                </option>
              )}
              {scenarios.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.destination_name} ({sc.period}) · +
                  {formatInteger(sc.output.incremental_visits)} kunjungan
                </option>
              ))}
            </select>
          </label>

          <label>
            Bentuk program
            <select value={title} onChange={(e) => setTitle(e.target.value)}>
              <option>Promosi terarah</option>
              <option>Peningkatan aksesibilitas destinasi</option>
              <option>Kalender event pariwisata</option>
              <option>Paket intervensi terpadu</option>
            </select>
          </label>

          <label>
            Perkiraan risiko pelaksanaan
            <select value={risk} onChange={(e) => setRisk(e.target.value)}>
              <option value="sedang">Sedang</option>
              <option value="rendah">Rendah</option>
              <option value="tinggi">Tinggi</option>
            </select>
          </label>

          <p className="form-help">
            Skor dihitung dari empat faktor: peluang tumbuh (35%), efisiensi biaya (25%), sisa daya
            tampung (20%), dan kelengkapan data (20%).
          </p>

          <button className="export-button" type="submit" disabled={!scenarioId}>
            Hitung skor usulan
          </button>

          {error && (
            <p role="alert" className="admin-error">
              {error}
            </p>
          )}
        </form>

        <article className="recommendation-card">
          {recommendation ? (
            <>
              <span className="recommendation-status">
                {PRIORITY_LABELS[recommendation.priority] || recommendation.priority} ·{" "}
                {recommendation.status}
              </span>
              <h2>{recommendation.title}</h2>
              <p style={{ minHeight: 0, marginBottom: 10 }}>
                Lokasi: <strong>{recommendation.destination_name || "Kota Surakarta"}</strong> ·
                Skor akhir: <strong>{(recommendation.score * 100).toFixed(1)}%</strong>
              </p>
              <div className="evidence-row">
                {Object.entries(recommendation.components).map(([key, value]) => (
                  <span key={key}>
                    {COMPONENT_LABELS[key] || key}: {(value * 100).toFixed(1)}%
                  </span>
                ))}
              </div>
              <RecommendationComparisonChart recommendation={recommendation} />
            </>
          ) : (
            <>
              <div className="eyebrow">Hasil penilaian</div>
              <h2>Pilih skenario lalu tekan tombol hitung</h2>
              <p>
                Rincian skor tiap faktor beserta kategori prioritas usulan akan ditampilkan pada
                panel ini.
              </p>
            </>
          )}
        </article>
      </div>
    </>
  );
}
