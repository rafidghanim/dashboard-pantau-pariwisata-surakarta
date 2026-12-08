import {
  INITIAL_DESTINATIONS,
  INITIAL_IMPORTS,
  INITIAL_IMPORT_ROWS,
  DEMO_PROVENANCE,
  DESTINATION_PROFILES,
  FALLBACK_DEMO_DESTINATIONS,
  SOURCE_NOTE,
} from "../mocks/seedData.js";

const STORE_KEY = "tourism_surakarta_store_v2";
const SCENARIO_KEY = "tourism:scenarios_v2";
const MODEL_VERSION = "elastisitas-v1";

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];
const MONTHS_FULL = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

// shortcut: localStorage persists CSV batches, scenarios, recommendations & reports (~5MB limit), swap to live API endpoints when deploying backend
let memoryStore = null;
const subscribers = new Set();

function makeId(prefix = "id") {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function buildInitialState() {
  const defaultScenario = computeScenario({
    id: "scn-monumen-pers-2027",
    destination_name: "Monumen Pers Nasional",
    period: "2027",
    input_dataset_version_id: "2026.11",
    baseline_visits: 254694,
    promotion_rate: 0.2,
    access_rate: 0.1,
    event_rate: 0.2,
    promotion_elasticity: 0.4,
    access_elasticity: 0.25,
    event_elasticity: 0.3,
    capacity_limit: 300000,
    intervention_cost: 100000000,
    assumptions: ["Angka awal diambil dari total kunjungan tahun berjalan."],
    created_at: "2026-11-10T04:00:00Z",
  });

  const secondScenario = computeScenario({
    id: "scn-keraton-2027",
    destination_name: "Keraton Kasunanan Surakarta",
    period: "2027",
    input_dataset_version_id: "2026.11",
    baseline_visits: 162165,
    promotion_rate: 0.3,
    access_rate: 0.2,
    event_rate: 0.2,
    promotion_elasticity: 0.4,
    access_elasticity: 0.25,
    event_elasticity: 0.3,
    capacity_limit: 220000,
    intervention_cost: 250000000,
    assumptions: ["Angka awal diambil dari total kunjungan tahun berjalan."],
    created_at: "2026-11-09T09:30:00Z",
  });

  return {
    destinations: JSON.parse(JSON.stringify(INITIAL_DESTINATIONS)),
    imports: JSON.parse(JSON.stringify(INITIAL_IMPORTS)),
    importRows: JSON.parse(JSON.stringify(INITIAL_IMPORT_ROWS)),
    scenarios: [defaultScenario, secondScenario],
    recommendations: [],
    reports: [],
  };
}

function loadStore() {
  if (memoryStore) return memoryStore;
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      if (raw) {
        memoryStore = JSON.parse(raw);
        return memoryStore;
      }
    } catch {
      // ignore read errors
    }
  }
  memoryStore = buildInitialState();
  syncScenarioStorage(memoryStore.scenarios);
  return memoryStore;
}

function syncScenarioStorage(scenarios) {
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      window.localStorage.setItem(SCENARIO_KEY, JSON.stringify(scenarios.slice(0, 10)));
    } catch {
      // ignore
    }
  }
}

function saveStore(next) {
  memoryStore = next;
  if (typeof window !== "undefined" && window.localStorage) {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota
    }
  }
  syncScenarioStorage(next.scenarios);
  subscribers.forEach((fn) => fn());
}

export function subscribeStore(fn) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

/* ---------- Formatters ---------- */
export function formatInteger(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(Math.round(Number(value)));
}

export function formatPercent(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return "-";
  return `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(Number(value))}%`;
}

export function formatDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(d);
}

export function formatDateTimeWib(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  const parts = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Jakarta",
  }).formatToParts(d);
  const get = (t) => parts.find((p) => p.type === t)?.value || "";
  const mIdx = Math.max(0, Number(get("month")) - 1);
  return `${get("day")} ${MONTHS_FULL[mIdx]} ${get("year")}, ${get("hour")}.${get("minute")} WIB`;
}

/* ---------- Policy Calculator ---------- */
export function computeScenario(input) {
  const baseline_visits = Number(input.baseline_visits) || 0;
  const promotion_rate = Number(input.promotion_rate) || 0;
  const access_rate = Number(input.access_rate) || 0;
  const event_rate = Number(input.event_rate) || 0;
  const promotion_elasticity = Number(input.promotion_elasticity ?? 0.4);
  const access_elasticity = Number(input.access_elasticity ?? 0.25);
  const event_elasticity = Number(input.event_elasticity ?? 0.3);
  const capacity_limit = Number(input.capacity_limit) || 0;
  const intervention_cost = Number(input.intervention_cost) || 0;

  for (const [val, name] of [
    [promotion_rate, "Tingkat promosi"],
    [access_rate, "Perbaikan akses"],
    [event_rate, "Frekuensi acara"],
  ]) {
    if (!Number.isFinite(val) || val < 0 || val > 1) {
      throw new Error(`${name} harus bernilai antara 0 sampai 1.`);
    }
  }
  if (baseline_visits < 0 || capacity_limit <= 0) {
    throw new Error("Kunjungan awal dan batas kapasitas harus lebih besar dari nol.");
  }
  if (capacity_limit < baseline_visits) {
    throw new Error(
      `Batas kapasitas (${formatInteger(capacity_limit)}) tidak boleh lebih kecil dari kunjungan awal (${formatInteger(baseline_visits)}).`
    );
  }
  if (intervention_cost <= 0) {
    throw new Error("Anggaran program harus lebih besar dari nol.");
  }

  const impact =
    promotion_rate * promotion_elasticity +
    access_rate * access_elasticity +
    event_rate * event_elasticity;
  const raw = baseline_visits * (1 + impact);
  const projected = Math.min(raw, capacity_limit);
  const incremental = projected - baseline_visits;

  return {
    id: input.id || makeId("scn"),
    destination_name: String(input.destination_name || "").trim() || "Destinasi Surakarta",
    period: String(input.period || "2027"),
    input_dataset_version_id: input.input_dataset_version_id || "2026.11",
    baseline_visits,
    promotion_rate,
    access_rate,
    event_rate,
    capacity_limit,
    intervention_cost,
    assumptions: input.assumptions || [
      "Bobot elastisitas tetap: promosi 0,40; akses 0,25; acara 0,30.",
    ],
    created_at: input.created_at || new Date().toISOString(),
    output: {
      impact,
      projected_visits_raw: Math.round(raw),
      projected_visits: Math.round(projected),
      incremental_visits: Math.round(incremental),
      cost_efficiency: incremental / intervention_cost,
      cost_per_incremental_visit: incremental > 0 ? intervention_cost / incremental : null,
      capacity_constrained: raw > capacity_limit,
      data_class: "derived",
      model_version: MODEL_VERSION,
      coefficients: {
        promotion_elasticity,
        access_elasticity,
        event_elasticity,
      },
      warnings: [],
      methodology: "Perhitungan elastisitas linier dengan pembatasan daya tampung maksimum.",
    },
  };
}

export function computeRecommendation(scenario, { title, risk }) {
  const out = scenario.output;
  const headroom = Math.max(
    0,
    (scenario.capacity_limit - out.projected_visits) / Math.max(1, scenario.capacity_limit)
  );
  const metrics = {
    growth_opportunity: Math.min(1, out.incremental_visits / Math.max(1, scenario.baseline_visits)),
    cost_efficiency: Math.min(1, out.cost_efficiency * 100_000),
    capacity_headroom: headroom,
    data_quality: 0.7,
  };
  const weights = {
    growth_opportunity: 0.35,
    cost_efficiency: 0.25,
    capacity_headroom: 0.2,
    data_quality: 0.2,
  };
  const components = Object.fromEntries(
    Object.entries(metrics).map(([k, v]) => [k, v * weights[k]])
  );
  const score = Object.values(components).reduce((a, b) => a + b, 0);
  const priority = score >= 0.75 ? "high" : score >= 0.5 ? "medium" : "review";

  return {
    id: makeId("rec"),
    title: title || "Promosi terarah",
    risk: risk || "sedang",
    priority,
    score,
    components,
    status: "usulan",
    scenario_id: scenario.id,
    destination_name: scenario.destination_name,
    model_version: out.model_version,
    assumptions: scenario.assumptions,
    created_at: new Date().toISOString(),
  };
}

/* ---------- Dashboard Aggregation ---------- */
function findAcceptedImport(store, periodStart, periodEnd) {
  return [...store.imports]
    .filter(
      (imp) =>
        imp.status === "accepted" &&
        imp.period_start <= periodStart &&
        imp.period_end >= periodEnd
    )
    .sort((a, b) => b.created_at.localeCompare(a.created_at))[0] || null;
}

function getFallbackDemoDashboard(filters) {
  const categoryFactor = { all: 1, domestic: 0.82, international: 0.18 };
  const yearFactor = filters.period === "2025-ytd" ? 0.93 : 1;
  const factor = (categoryFactor[filters.visitorCategory] ?? 1) * yearFactor;

  const destinations = FALLBACK_DEMO_DESTINATIONS.map((d) => {
    const visits = Math.round(d.visits * factor);
    const visits2025 = Math.round(d.visits2025 * (categoryFactor[filters.visitorCategory] ?? 1));
    const growth = visits2025 > 0 ? ((visits - visits2025) / visits2025) * 100 : null;
    const profile = DESTINATION_PROFILES[d.id] || {};
    return {
      ...d,
      visits,
      visits2025,
      growth,
      overview: profile.overview,
      address: profile.address,
    };
  }).sort((a, b) => b.visits - a.visits);

  const total = destinations.reduce((s, d) => s + d.visits, 0);
  const domestic =
    filters.visitorCategory === "domestic"
      ? total
      : filters.visitorCategory === "international"
      ? 0
      : Math.round(total * 0.78);
  const international = total - domestic;

  const baseMonthly = [42, 48, 53, 49, 61, 67, 64, 72, 76, 81, 88];
  const activeYear = filters.period.startsWith("2025") ? "2025" : "2026";
  const trend = baseMonthly.map((val, idx) => {
    const value = Math.round(val * factor * 1000);
    return {
      label: MONTHS_SHORT[idx],
      year: activeYear,
      value,
      comparisonValue: Math.round(value * 0.88),
    };
  });

  const periodLabel = filters.period === "2025-ytd" ? "Jan s.d. Nov 2025" : "Jan s.d. Nov 2026";
  const topDest = destinations[0];
  const secondDest = destinations[1];
  const topShare = total && topDest ? ((topDest.visits / total) * 100).toFixed(1).replace(".", ",") : "0";

  return {
    provenance: DEMO_PROVENANCE,
    kpis: {
      totalVisits: total,
      items: [
        {
          id: "visits",
          label: "Total kunjungan",
          value: total,
          unit: "kunjungan",
          comparison: "+9,4% dari periode sebelumnya",
          trend: "up",
          note: "Rekapitulasi tahunan",
        },
        {
          id: "destinations",
          label: "Jumlah destinasi",
          value: destinations.length,
          unit: "destinasi terpantau",
          comparison: "5 kecamatan di Kota Surakarta",
          trend: "flat",
          note: "Objek wisata terdaftar",
        },
        {
          id: "domestic",
          label: "Wisatawan domestik",
          value: domestic,
          unit: `${total ? Math.round((domestic / total) * 100) : 0}% dari total`,
          comparison: `${total ? Math.round((domestic / total) * 100) : 0}% dari total kunjungan`,
          trend: "up",
          note: "Komposisi pengunjung",
        },
        {
          id: "international",
          label: "Wisatawan mancanegara",
          value: international,
          unit: `${total ? Math.round((international / total) * 100) : 0}% dari total`,
          comparison: `${total ? Math.round((international / total) * 100) : 0}% dari total kunjungan`,
          trend: "up",
          note: "Komposisi pengunjung",
        },
      ],
    },
    trend,
    distribution: [
      {
        label: "Domestik",
        count: domestic,
        percentage: total ? Math.round((domestic / total) * 100) : 0,
        color: "dark",
      },
      {
        label: "Mancanegara",
        count: international,
        percentage: total ? Math.round((international / total) * 100) : 0,
        color: "pale",
      },
    ],
    mapPoints: destinations.map((d, index) => ({
      id: d.id,
      name: d.name,
      category: d.category,
      regionName: "Kota Surakarta",
      periodLabel,
      latitude: d.latitude,
      longitude: d.longitude,
      visits: d.visits,
      intensity: index < 3 ? "high" : index < 12 ? "medium" : "low",
      overview: d.overview,
      address: d.address,
    })),
    destinations,
    statuses: [
      { id: "good", label: "Performa baik", percentage: 58, status: "good" },
      { id: "attention", label: "Perlu perhatian", percentage: 27, status: "attention" },
      { id: "review", label: "Perlu evaluasi", percentage: 15, status: "review" },
    ],
    insight: {
      title: topDest
        ? `${topDest.name} menyumbang ${topShare}% kunjungan`
        : "Ringkasan kunjungan Kota Surakarta",
      body:
        topDest && secondDest
          ? `Lokasi ini mencatat ${formatInteger(topDest.visits)} kunjungan pada ${periodLabel}, diikuti ${secondDest.name} sebanyak ${formatInteger(secondDest.visits)} kunjungan.`
          : "Data dihimpun dari rekapitulasi bulanan objek wisata Kota Surakarta.",
      evidence: SOURCE_NOTE,
    },
  };
}

/* ==================== PUBLIC SERVICE OBJECT ==================== */
export const tourismService = {
  getDashboard(filters = { regionId: "surakarta", period: "2026-ytd", visitorCategory: "all" }) {
    const store = loadStore();
    const year = filters.period?.startsWith("2025") ? "2025" : "2026";
    const prevYear = String(Number(year) - 1);
    const periodStart = `${year}-01-01`;
    const periodEnd = `${year}-11-30`;
    const prevStart = `${prevYear}-01-01`;
    const prevEnd = `${prevYear}-11-30`;

    const activeImport = findAcceptedImport(store, periodStart, periodEnd);
    if (!activeImport) {
      return getFallbackDemoDashboard(filters);
    }

    const prevImport = findAcceptedImport(store, prevStart, prevEnd);
    const rawRows = store.importRows[activeImport.id] || [];
    const prevRawRows = prevImport ? store.importRows[prevImport.id] || [] : [];

    const visibleDests = store.destinations.filter(
      (d) => d.public_visible !== 0 && (!filters.regionId || d.region_id === filters.regionId)
    );
    const destById = Object.fromEntries(visibleDests.map((d) => [d.id, d]));

    let totalDom = 0;
    let totalInt = 0;
    const visitsByDest = {};
    const monthlyByDest = {};
    const monthlyAgg = {};

    rawRows.forEach(([destId, cat, count, pStart, pEnd]) => {
      if (!destById[destId]) return;
      if (pStart < periodStart || pEnd > periodEnd) return;
      if (cat === "domestic") totalDom += count;
      if (cat === "international") totalInt += count;

      if (filters.visitorCategory !== "all" && cat !== filters.visitorCategory) return;

      visitsByDest[destId] = (visitsByDest[destId] || 0) + count;
      const ym = pStart.slice(0, 7);
      monthlyByDest[destId] = monthlyByDest[destId] || {};
      monthlyByDest[destId][ym] = (monthlyByDest[destId][ym] || 0) + count;
      monthlyAgg[ym] = (monthlyAgg[ym] || 0) + count;
    });

    const prevMonthlyAgg = {};
    let prevTotalFiltered = 0;
    prevRawRows.forEach(([destId, cat, count, pStart, pEnd]) => {
      if (!destById[destId]) return;
      if (pStart < prevStart || pEnd > prevEnd) return;
      if (filters.visitorCategory !== "all" && cat !== filters.visitorCategory) return;
      const monthPart = pStart.slice(5, 7);
      prevMonthlyAgg[monthPart] = (prevMonthlyAgg[monthPart] || 0) + count;
      prevTotalFiltered += count;
    });

    const total =
      filters.visitorCategory === "domestic"
        ? totalDom
        : filters.visitorCategory === "international"
        ? totalInt
        : totalDom + totalInt;

    const dispDom =
      filters.visitorCategory === "all"
        ? totalDom
        : filters.visitorCategory === "domestic"
        ? total
        : 0;
    const dispInt =
      filters.visitorCategory === "all"
        ? totalInt
        : filters.visitorCategory === "international"
        ? total
        : 0;

    const destinationItems = visibleDests
      .map((d) => {
        const visits = visitsByDest[d.id] || 0;
        const mMap = monthlyByDest[d.id] || {};
        const sortedMonths = Object.keys(mMap).sort();
        let growth = null;
        if (sortedMonths.length >= 2) {
          const first = mMap[sortedMonths[0]];
          const last = mMap[sortedMonths[sortedMonths.length - 1]];
          growth = first ? Number((((last - first) / first) * 100).toFixed(1)) : null;
        }
        const status =
          growth === null
            ? visits >= 120000
              ? "good"
              : visits >= 70000
              ? "attention"
              : "review"
            : growth >= 5
            ? "good"
            : growth >= 0
            ? "attention"
            : "review";
        const profile = DESTINATION_PROFILES[d.code] || {};
        return {
          id: d.id,
          code: d.code,
          name: d.name,
          category: d.category,
          latitude: d.latitude,
          longitude: d.longitude,
          visits,
          visits2025: null,
          growth,
          status,
          overview: profile.overview,
          address: profile.address,
        };
      })
      .sort((a, b) => b.visits - a.visits || a.name.localeCompare(b.name));

    const statusCounts = { good: 0, attention: 0, review: 0 };
    destinationItems.forEach((d) => {
      statusCounts[d.status] = (statusCounts[d.status] || 0) + 1;
    });
    const denom = destinationItems.length || 1;
    const statuses = [
      {
        id: "good",
        label: "Performa baik",
        percentage: Math.round((statusCounts.good / denom) * 100),
        status: "good",
      },
      {
        id: "attention",
        label: "Perlu perhatian",
        percentage: Math.round((statusCounts.attention / denom) * 100),
        status: "attention",
      },
      {
        id: "review",
        label: "Perlu evaluasi",
        percentage: Math.round((statusCounts.review / denom) * 100),
        status: "review",
      },
    ];

    const monthsList = Array.from({ length: 11 }, (_, idx) => {
      const mm = String(idx + 1).padStart(2, "0");
      const ym = `${year}-${mm}`;
      return {
        label: MONTHS_SHORT[idx],
        year,
        value: monthlyAgg[ym] ?? null,
        comparisonValue: prevImport ? prevMonthlyAgg[mm] ?? null : null,
      };
    });

    const yoyPct =
      prevTotalFiltered > 0
        ? (((total - prevTotalFiltered) / prevTotalFiltered) * 100).toFixed(1).replace(".", ",")
        : null;

    const provenance = {
      dataClass: "external_imported",
      sourceLabel: activeImport.source_label,
      datasetVersion: activeImport.dataset_version_id,
      lastUpdated: activeImport.created_at,
      availability: "available",
      isDemo: false,
      warnings: [],
    };

    const topDest = destinationItems[0];
    const secondDest = destinationItems[1];
    const maxVisits = topDest?.visits || 1;
    const topShare = total && topDest ? ((topDest.visits / total) * 100).toFixed(1).replace(".", ",") : "0";
    const periodLabel = `Jan s.d. Nov ${year}`;

    return {
      provenance,
      kpis: {
        totalVisits: total,
        items: [
          {
            id: "visits",
            label: "Total kunjungan",
            value: total,
            unit: "kunjungan",
            comparison: yoyPct
              ? `${Number(yoyPct.replace(",", ".")) >= 0 ? "+" : ""}${yoyPct}% dibanding ${prevYear}`
              : `Jan s.d. Nov ${year}`,
            trend: !yoyPct || Number(yoyPct.replace(",", ".")) >= 0 ? "up" : "down",
            note: "Rekapitulasi bulanan",
          },
          {
            id: "destinations",
            label: "Jumlah destinasi",
            value: destinationItems.length,
            unit: "destinasi terpantau",
            comparison: "5 kecamatan di Kota Surakarta",
            trend: "flat",
            note: "Objek wisata terdaftar",
          },
          {
            id: "domestic",
            label: "Wisatawan domestik",
            value: dispDom,
            unit: `${total ? Math.round((dispDom / total) * 100) : 0}% dari total`,
            comparison: `${total ? Math.round((dispDom / total) * 100) : 0}% dari total kunjungan`,
            trend: "up",
            note: "Komposisi pengunjung",
          },
          {
            id: "international",
            label: "Wisatawan mancanegara",
            value: dispInt,
            unit: `${total ? Math.round((dispInt / total) * 100) : 0}% dari total`,
            comparison: `${total ? Math.round((dispInt / total) * 100) : 0}% dari total kunjungan`,
            trend: "up",
            note: "Komposisi pengunjung",
          },
        ],
      },
      trend: monthsList,
      distribution: [
        {
          label: "Domestik",
          count: dispDom,
          percentage: total ? Math.round((dispDom / total) * 100) : 0,
          color: "dark",
        },
        {
          label: "Mancanegara",
          count: dispInt,
          percentage: total ? Math.round((dispInt / total) * 100) : 0,
          color: "pale",
        },
      ],
      mapPoints: destinationItems.map((d) => ({
        id: d.id,
        code: d.code,
        name: d.name,
        category: d.category,
        regionName: "Kota Surakarta",
        latitude: d.latitude,
        longitude: d.longitude,
        visits: d.visits,
        intensity:
          d.visits >= maxVisits * 0.68
            ? "high"
            : d.visits >= maxVisits * 0.42
            ? "medium"
            : "low",
        periodLabel,
        overview: d.overview,
        address: d.address,
      })),
      destinations: destinationItems,
      statuses,
      insight: {
        title: topDest
          ? `${topDest.name} menyumbang ${topShare}% kunjungan`
          : "Ringkasan kunjungan Kota Surakarta",
        body:
          topDest && secondDest
            ? `Sepanjang Jan s.d. Nov ${year}, lokasi ini dikunjungi ${formatInteger(
                topDest.visits
              )} orang, disusul ${secondDest.name} dengan ${formatInteger(
                secondDest.visits
              )} kunjungan.`
            : "Ringkasan dihitung dari rekapitulasi kunjungan bulanan.",
        evidence: activeImport.source_label,
      },
    };
  },

  /* --- Policy Scenarios --- */
  getScenarios() {
    return [...loadStore().scenarios];
  },

  createScenario(input) {
    const store = loadStore();
    const scenario = computeScenario(input);
    store.scenarios = [scenario, ...store.scenarios.filter((s) => s.id !== scenario.id)].slice(0, 15);
    saveStore({ ...store });
    return { data: scenario };
  },

  deleteScenario(id) {
    const store = loadStore();
    store.scenarios = store.scenarios.filter((s) => s.id !== id);
    saveStore({ ...store });
  },

  /* --- Policy Recommendations --- */
  getRecommendations() {
    return [...loadStore().recommendations];
  },

  createRecommendation({ scenario_id, title, risk }) {
    const store = loadStore();
    const scenario = store.scenarios.find((s) => s.id === scenario_id);
    if (!scenario) throw new Error("Pilih skenario simulasi terlebih dahulu.");
    const rec = computeRecommendation(scenario, { title, risk });
    store.recommendations = [rec, ...store.recommendations];
    saveStore({ ...store });
    return { data: rec };
  },

  /* --- Reports --- */
  createReport({ template, resource_id, period }) {
    const store = loadStore();
    const dash = this.getDashboard({
      regionId: "surakarta",
      period: String(period).startsWith("2025") ? "2025-ytd" : "2026-ytd",
      visitorCategory: "all",
    });

    const TEMPLATES = {
      tourism_overview: {
        label: "Ringkasan Kunjungan Pariwisata",
        subtitle: "Rekapitulasi jumlah kunjungan dan komposisi wisatawan Kota Surakarta.",
      },
      distribution: {
        label: "Laporan Sebaran Kunjungan",
        subtitle: "Sebaran kunjungan per destinasi wisata di Kota Surakarta.",
      },
      performance_analysis: {
        label: "Evaluasi Kinerja Destinasi",
        subtitle: "Perbandingan volume kunjungan dan perubahan bulanan antar-destinasi.",
      },
      policy_simulation: {
        label: "Hasil Simulasi Kebijakan",
        subtitle: "Rincian parameter, proyeksi kunjungan, dan efisiensi anggaran.",
      },
      policy_recommendation: {
        label: "Rekomendasi Program Pariwisata",
        subtitle: "Hasil pembobotan prioritas program berdasarkan simulasi kunjungan.",
      },
    };

    const def = TEMPLATES[template] || TEMPLATES.tourism_overview;
    let content;

    if (template === "policy_simulation") {
      const scn = store.scenarios.find((s) => s.id === resource_id) || store.scenarios[0];
      if (!scn) throw new Error("Jalankan simulasi terlebih dahulu.");
      content = {
        title: def.label,
        subtitle: def.subtitle,
        executive_summary: `Simulasi pada ${scn.destination_name} untuk tahun ${scn.period} menghasilkan proyeksi ${formatInteger(
          scn.output.projected_visits
        )} kunjungan (bertambah ${formatInteger(scn.output.incremental_visits)} dari angka awal).`,
        sections: [
          {
            title: "Sasaran simulasi",
            items: [
              { label: "Destinasi", value: scn.destination_name },
              { label: "Tahun target", value: scn.period },
              { label: "Metode hitung", value: scn.output.methodology },
            ],
          },
          {
            title: "Angka proyeksi",
            items: [
              { label: "Kunjungan awal", value: formatInteger(scn.baseline_visits) },
              { label: "Proyeksi akhir", value: formatInteger(scn.output.projected_visits) },
              { label: "Tambahan kunjungan", value: `+${formatInteger(scn.output.incremental_visits)}` },
              {
                label: "Rasio biaya",
                value: `${formatInteger(scn.output.cost_efficiency * 1_000_000)} kunjungan per Rp1 juta`,
              },
              {
                label: "Status daya tampung",
                value: scn.output.capacity_constrained
                  ? `Tertahan batas kapasitas (${formatInteger(scn.capacity_limit)})`
                  : "Masih di bawah batas kapasitas",
              },
            ],
          },
        ],
      };
    } else if (template === "policy_recommendation") {
      let rec = store.recommendations.find((r) => r.id === resource_id || r.scenario_id === resource_id);
      if (!rec && store.scenarios[0]) {
        rec = computeRecommendation(
          store.scenarios.find((s) => s.id === resource_id) || store.scenarios[0],
          { title: "Paket intervensi terpadu", risk: "sedang" }
        );
      }
      if (!rec) throw new Error("Belum ada skenario atau rekomendasi untuk dicetak.");
      content = {
        title: def.label,
        subtitle: def.subtitle,
        executive_summary: `Usulan "${rec.title}" pada ${rec.destination_name || "Kota Surakarta"} memperoleh skor ${(
          rec.score * 100
        ).toFixed(1)}% dengan tingkat prioritas ${rec.priority}.`,
        sections: [
          {
            title: "Ringkasan usulan",
            items: [
              { label: "Program", value: rec.title },
              { label: "Destinasi", value: rec.destination_name || "Kota Surakarta" },
              { label: "Prioritas", value: rec.priority },
              { label: "Tingkat risiko", value: rec.risk },
              { label: "Skor akhir", value: `${(rec.score * 100).toFixed(1)}%` },
            ],
          },
          {
            title: "Rincian bobot nilai",
            items: Object.entries(rec.components).map(([k, v]) => ({
              label: k,
              value: `${(v * 100).toFixed(1)}%`,
            })),
          },
        ],
      };
    } else {
      const top5 = dash.destinations.slice(0, 5);
      const periodText =
        period === "2025-ytd"
          ? "Jan s.d. Nov 2025"
          : period === "2026-ytd"
          ? "Jan s.d. Nov 2026"
          : String(period);
      content = {
        title: def.label,
        subtitle: def.subtitle,
        executive_summary: `Total kunjungan objek wisata Kota Surakarta periode ${periodText} tercatat ${formatInteger(
          dash.kpis.totalVisits
        )} kunjungan di ${dash.destinations.length} destinasi.`,
        sections: [
          {
            title: "Rekapitulasi umum",
            items: [
              { label: "Wilayah", value: "Kota Surakarta" },
              { label: "Periode", value: periodText },
              { label: "Total kunjungan", value: formatInteger(dash.kpis.totalVisits) },
              {
                label: "Rincian kategori",
                value: dash.distribution.map((d) => `${d.label}: ${formatInteger(d.count)} (${d.percentage}%)`),
              },
              { label: "Sumber berkas", value: dash.provenance.sourceLabel },
            ],
          },
          {
            title: "Lima destinasi dengan kunjungan tertinggi",
            items: top5.map((d, idx) => ({
              label: `${idx + 1}. ${d.name} (${d.category})`,
              value: `${formatInteger(d.visits)} kunjungan${
                d.growth !== null ? `, perubahan ${d.growth.toFixed(1)}%` : ""
              }`,
            })),
          },
        ],
      };
    }

    const createdAt = new Date().toISOString();
    const snapshot = {
      template,
      period: String(period || "2026-ytd"),
      resource_id: resource_id || "surakarta",
      created_at: createdAt,
      created_at_display: formatDateTimeWib(createdAt),
      content,
    };
    const report = {
      id: makeId("rep"),
      template,
      created_at: createdAt,
      snapshot,
    };
    store.reports = [report, ...store.reports];
    saveStore({ ...store });
    return { data: report };
  },

  buildReportExport(reportId, format = "html") {
    const store = loadStore();
    const rep = store.reports.find((r) => r.id === reportId);
    if (!rep) throw new Error("Berkas laporan tidak ditemukan.");
    const snap = rep.snapshot;
    const filename = `laporan-pariwisata-${snap.template}-${rep.id.slice(0, 8)}.${format}`;

    if (format === "json") {
      return {
        filename,
        mime: "application/json;charset=utf-8",
        content: JSON.stringify(snap, null, 2),
      };
    }
    if (format === "csv") {
      const rows = [
        ["bagian", "indikator", "nilai"],
        ["Identitas", "Judul", snap.content.title],
        ["Identitas", "Periode", snap.period],
        ["Identitas", "Tanggal cetak", snap.created_at_display],
        ["Ringkasan", "Keterangan", snap.content.executive_summary],
      ];
      snap.content.sections.forEach((sec) => {
        sec.items.forEach((it) => {
          const val = Array.isArray(it.value) ? it.value.join("; ") : String(it.value);
          rows.push([sec.title, it.label, val]);
        });
      });
      const csv = rows
        .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\n");
      return { filename, mime: "text/csv;charset=utf-8", content: csv };
    }

    const esc = (s) =>
      String(s ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    const sectionsHtml = snap.content.sections
      .map((sec) => {
        const trs = sec.items
          .map((it) => {
            const valHtml = Array.isArray(it.value)
              ? `<ul>${it.value.map((v) => `<li>${esc(v)}</li>`).join("")}</ul>`
              : esc(it.value);
            return `<tr><th>${esc(it.label)}</th><td>${valHtml}</td></tr>`;
          })
          .join("");
        return `<section><h2>${esc(sec.title)}</h2><table>${trs}</table></section>`;
      })
      .join("");

    const html = `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(snap.content.title)}</title><style>
:root { color-scheme: light; font-family: Inter, Arial, sans-serif; color: #102338; background: #f4f8f7; }
body { margin: 0; padding: 40px 20px; } .report { max-width: 920px; margin: auto; background: #fff; border: 1px solid #d7e7e4; box-shadow: 0 12px 36px #10233814; }
header { padding: 36px 42px 30px; color: #fff; background: linear-gradient(120deg,#102338,#0b5256); }
.eyebrow { margin: 0 0 10px; color: #a9ded6; font-size: 11px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
h1 { margin: 0; font-size: 30px; letter-spacing: -.04em; } .subtitle { margin: 10px 0 0; color: #d8efeb; }
.meta { display: flex; flex-wrap: wrap; gap: 8px 24px; margin-top: 22px; color: #d8efeb; font-size: 12px; } main { padding: 30px 42px 42px; }
.summary { padding: 18px 20px; color: #0b5256; background: #e9f5f2; border-left: 4px solid #168c8d; line-height: 1.6; }
section { margin-top: 28px; } h2 { margin: 0 0 11px; color: #0b5256; font-size: 17px; } table { width: 100%; border-collapse: collapse; font-size: 13px; } th,td { padding: 11px 13px; border-bottom: 1px solid #e7eeee; text-align: left; vertical-align: top; } th { width: 34%; color: #617184; font-weight: 600; background: #f7faf9; } td ul { margin: 0; padding-left: 18px; } td li + li { margin-top: 4px; }
footer { padding: 18px 42px; color: #617184; background: #f7faf9; border-top: 1px solid #e7eeee; font-size: 11px; }
@media print { body { padding: 0; background: #fff; } .report { border: 0; box-shadow: none; } }
</style></head><body><article class="report"><header><p class="eyebrow">${esc(SOURCE_NOTE)}</p><h1>${esc(
      snap.content.title
    )}</h1><p class="subtitle">${esc(snap.content.subtitle)}</p><div class="meta"><span>Periode: ${esc(
      snap.period
    )}</span><span>Dicetak: ${esc(snap.created_at_display)}</span></div></header><main><div class="summary"><strong>Ringkasan</strong><br>${esc(
      snap.content.executive_summary
    )}</div>${sectionsHtml}</main><footer>${esc(SOURCE_NOTE)} · Dicetak dari dasbor pemantauan kunjungan.</footer></article></body></html>`;

    return { filename, mime: "text/html;charset=utf-8", content: html };
  },

  /* --- Admin Data Management --- */
  getAdminDestinations() {
    return [...loadStore().destinations];
  },

  getImports() {
    return [...loadStore().imports].sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  getCsvTemplate() {
    const dests = loadStore().destinations.slice(0, 3);
    const lines = ["period_start,period_end,destination_id,visitor_category,visitor_count"];
    dests.forEach((d, i) => {
      lines.push(`2026-11-01,2026-11-30,${d.id},domestic,${4200 + i * 950}`);
      lines.push(`2026-11-01,2026-11-30,${d.id},international,${680 + i * 140}`);
    });
    return lines.join("\n");
  },

  createImportBatch({ source_label, dataset_version_id, period_start, period_end, rows }) {
    const store = loadStore();
    if (!rows || !rows.length) throw new Error("Berkas CSV belum berisi data kunjungan.");

    const destByKey = {};
    store.destinations.forEach((d) => {
      destByKey[d.id] = d;
      destByKey[d.code] = d;
    });

    const normalizedRows = [];
    let rejected = 0;
    rows.forEach((r) => {
      const dest = destByKey[r.destination_id];
      const validCat = ["domestic", "international"].includes(r.visitor_category);
      const count = Number(r.visitor_count);
      if (!dest || !validCat || !Number.isInteger(count) || count < 0) {
        rejected++;
        return;
      }
      normalizedRows.push([
        dest.id,
        r.visitor_category,
        count,
        r.period_start || period_start,
        r.period_end || period_end,
      ]);
    });

    if (normalizedRows.length === 0) {
      throw new Error(
        "Tidak ada baris yang cocok dengan kode atau ID destinasi Kota Surakarta."
      );
    }

    const batch = {
      id: makeId("imp"),
      dataset_version_id: dataset_version_id || "2026.12",
      source_label: source_label || "Unggahan CSV Operator",
      period_start,
      period_end,
      status: "received",
      total_rows: rows.length,
      accepted_rows: normalizedRows.length,
      rejected_rows: rejected,
      version: 1,
      created_at: new Date().toISOString(),
    };

    store.imports = [batch, ...store.imports];
    store.importRows[batch.id] = normalizedRows;
    saveStore({ ...store });
    return batch;
  },

  validateImportBatch(importId) {
    const store = loadStore();
    const imp = store.imports.find((x) => x.id === importId);
    if (!imp) throw new Error("Berkas CSV tidak ditemukan.");
    imp.status = "validated";
    imp.version += 1;
    saveStore({ ...store });
    return { ...imp };
  },

  acceptImportBatch(importId) {
    const store = loadStore();
    const imp = store.imports.find((x) => x.id === importId);
    if (!imp) throw new Error("Berkas CSV tidak ditemukan.");
    imp.status = "accepted";
    imp.version += 1;
    saveStore({ ...store });
    return { ...imp };
  },

  deleteImportBatch(importId) {
    const store = loadStore();
    store.imports = store.imports.filter((x) => x.id !== importId);
    delete store.importRows[importId];
    saveStore({ ...store });
  },

  resetAllData() {
    const fresh = buildInitialState();
    saveStore(fresh);
    return fresh;
  },

  /* --- Global Search --- */
  globalSearch(query, filters) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return [];
    const dash = this.getDashboard(filters);
    const out = [];

    const pages = [
      { label: "Dashboard", sub: "Ringkasan kunjungan Kota Surakarta", path: "/" },
      { label: "Sebaran kunjungan", sub: "Peta lokasi & proporsi wisatawan", path: "/sebaran-kunjungan" },
      { label: "Analisis destinasi", sub: "Daftar 24 objek wisata & pertumbuhan", path: "/analisis-destinasi" },
      { label: "Tren wisata", sub: "Grafik bulanan & perbandingan tahun lalu", path: "/tren-wisata" },
      { label: "Simulasi kebijakan", sub: "Perhitungan proyeksi kunjungan & biaya", path: "/simulasi-kebijakan" },
      { label: "Rekomendasi kebijakan", sub: "Pembobotan prioritas program", path: "/rekomendasi-kebijakan" },
      { label: "Laporan", sub: "Cetak laporan HTML, CSV, dan JSON", path: "/laporan" },
      { label: "Manajemen data", sub: "Unggah dan verifikasi berkas CSV", path: "/admin" },
    ];

    pages.forEach((p) => {
      if (p.label.toLowerCase().includes(q) || p.sub.toLowerCase().includes(q)) {
        out.push({ kind: "Halaman", title: p.label, subtitle: p.sub, path: p.path });
      }
    });

    dash.mapPoints.forEach((pt) => {
      if (
        pt.name.toLowerCase().includes(q) ||
        (pt.category || "").toLowerCase().includes(q)
      ) {
        out.push({
          kind: "Destinasi",
          title: pt.name,
          subtitle: `${pt.category} · ${formatInteger(pt.visits)} kunjungan`,
          path: "/analisis-destinasi",
          destinationId: pt.id,
        });
      }
    });

    return out.slice(0, 8);
  },
};
