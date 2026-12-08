import { useState } from "react";
import {
  tourismService,
  formatDate,
} from "../services/tourismService.js";
import {
  DashboardHeader,
  ProvenanceBanner,
  triggerFileDownload,
} from "../components/ui.jsx";

const BATCH_STATUS_LABELS = {
  pending: "Menunggu",
  received: "Diunggah",
  validated: "Tervalidasi",
  accepted: "Diterapkan",
};

/* ==================== LAPORAN (/laporan) ==================== */
export function ReportsPage({ filters, onNavigate }) {
  const data = tourismService.getDashboard(filters);
  const scenarios = tourismService.getScenarios();
  const [template, setTemplate] = useState("tourism_overview");
  const [period, setPeriod] = useState("2026-ytd");
  const [resourceId, setResourceId] = useState(scenarios[0]?.id ?? "");
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  function handlePreview(e) {
    e.preventDefault();
    try {
      const response = tourismService.createReport({
        template,
        resource_id: resourceId || "surakarta",
        period,
      });
      setReport(response.data);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyusun pratinjau laporan");
    }
  }

  function handleDownload(format) {
    if (!report) return;
    const out = tourismService.buildReportExport(report.id, format);
    triggerFileDownload(out.content, out.filename, out.mime);
  }

  return (
    <>
      <DashboardHeader
        eyebrow="Dokumentasi"
        title="Laporan"
        subtitle="Susun rekapitulasi kunjungan atau hasil simulasi, lalu unduh ke berkas HTML, CSV, atau JSON."
        filters={filters}
        onNavigate={onNavigate}
      />
      <ProvenanceBanner provenance={data.provenance} />

      <div className="scenario-layout">
        <form className="scenario-form policy-form" onSubmit={handlePreview}>
          <h2>Pengaturan laporan</h2>

          <label>
            Jenis laporan
            <select value={template} onChange={(e) => setTemplate(e.target.value)}>
              <option value="tourism_overview">Ringkasan kunjungan</option>
              <option value="distribution">Laporan sebaran</option>
              <option value="performance_analysis">Evaluasi kinerja destinasi</option>
              <option value="policy_simulation">Hasil simulasi kebijakan</option>
              <option value="policy_recommendation">Rekomendasi program</option>
            </select>
          </label>

          <label>
            Periode data
            <select value={period} onChange={(e) => setPeriod(e.target.value)}>
              <option value="2026-ytd">Jan s.d. Nov 2026</option>
              <option value="2025-ytd">Jan s.d. Nov 2025</option>
              <option value="2027">Tahun target 2027</option>
            </select>
          </label>

          <label>
            Skenario rujukan (khusus laporan simulasi & rekomendasi)
            <select value={resourceId} onChange={(e) => setResourceId(e.target.value)}>
              {scenarios.length === 0 && (
                <option value="">Belum ada skenario tersimpan</option>
              )}
              {scenarios.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.destination_name} ({sc.period})
                </option>
              ))}
            </select>
          </label>

          <button className="export-button" type="submit">
            Tampilkan pratinjau
          </button>

          {error && (
            <p role="alert" className="admin-error">
              {error}
            </p>
          )}
        </form>

        <div className="scenario-result">
          {report ? (
            <>
              <h2>{report.snapshot.content.title}</h2>
              <p style={{ maxWidth: "100%" }}>
                {report.snapshot.content.executive_summary}
              </p>

              <div className="policy-chart" style={{ marginBottom: 14 }}>
                {report.snapshot.content.sections.map((sec) => (
                  <div key={sec.title} style={{ marginBottom: 10 }}>
                    <strong style={{ fontSize: 11, display: "block", marginBottom: 4 }}>
                      {sec.title}
                    </strong>
                    {sec.items.slice(0, 5).map((it) => (
                      <div
                        key={it.label}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 10,
                          fontSize: 11,
                          padding: "3px 0",
                          borderBottom: "1px solid #edf1f1",
                        }}
                      >
                        <span style={{ color: "var(--ink-secondary)" }}>{it.label}</span>
                        <span className="font-data" style={{ textAlign: "right" }}>
                          {Array.isArray(it.value) ? it.value.join(" · ") : it.value}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              <div className="admin-form-actions">
                {["html", "csv", "json"].map((fmt) => (
                  <button
                    className="export-button"
                    type="button"
                    key={fmt}
                    onClick={() => handleDownload(fmt)}
                  >
                    Unduh {fmt.toUpperCase()}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <h2>Pratinjau isi laporan</h2>
              <p>
                Pilih jenis laporan dan periode di sebelah kiri, kemudian tekan{" "}
                <b>Tampilkan pratinjau</b> sebelum mengunduh berkas.
              </p>
            </>
          )}
        </div>
      </div>
    </>
  );
}

/* ==================== ADMIN DATA MANAGEMENT (/admin) ==================== */
function parseCsvLine(line) {
  const values = [];
  let value = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      value += '"';
      i++;
    } else if (ch === '"') {
      quoted = !quoted;
    } else if (ch === "," && !quoted) {
      values.push(value.trim());
      value = "";
    } else {
      value += ch;
    }
  }
  values.push(value.trim());
  return values;
}

function parseVisitsCsv(raw) {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new Error("Berkas CSV harus berisi baris judul kolom dan minimal satu baris angka.");
  }
  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const required = ["destination_id", "visitor_category", "visitor_count"];
  const missing = required.filter((h) => !headers.includes(h));
  if (missing.length > 0) {
    throw new Error(`Kolom wajib belum ada: ${missing.join(", ")}.`);
  }
  return lines.slice(1).map((line, idx) => {
    const vals = parseCsvLine(line);
    const row = Object.fromEntries(headers.map((h, i) => [h, vals[i] ?? ""]));
    const count = Number(row.visitor_count);
    if (
      !row.destination_id ||
      !["domestic", "international"].includes(row.visitor_category) ||
      !Number.isInteger(count) ||
      count < 0
    ) {
      throw new Error(`Baris ke-${idx + 2} tidak sesuai format.`);
    }
    if ((row.period_start && !row.period_end) || (!row.period_start && row.period_end)) {
      throw new Error("Tanggal mulai dan tanggal akhir periode harus diisi keduanya.");
    }
    return {
      destination_id: row.destination_id,
      visitor_category: row.visitor_category,
      visitor_count: count,
      ...(row.period_start ? { period_start: row.period_start, period_end: row.period_end } : {}),
    };
  });
}

export function AdminPage({ filters, onNavigate }) {
  const destinations = tourismService.getAdminDestinations();
  const importHistory = tourismService.getImports();

  const [importForm, setImportForm] = useState({
    source_label: "Rekapitulasi Bulanan Disbudpar",
    dataset_version_id: "2026.12",
    period_start: "2026-01-01",
    period_end: "2026-11-30",
  });
  const [csvText, setCsvText] = useState("");
  const [fileName, setFileName] = useState("");
  const [importResult, setImportResult] = useState(null);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFileName(f.name);
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result || ""));
    reader.readAsText(f);
  };

  const handleLoadSample = () => {
    const sample = tourismService.getCsvTemplate();
    setCsvText(sample);
    setFileName("rekap-november-surakarta.csv");
    setError(null);
    setMessage("Contoh berkas CSV telah diisikan. Tekan 'Unggah CSV' untuk memproses.");
  };

  const handleUpload = (e) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    if (!csvText.trim()) {
      setError("Pilih berkas CSV terlebih dahulu.");
      return;
    }
    try {
      const rows = parseVisitsCsv(csvText);
      const starts = rows.map((r) => r.period_start).filter(Boolean).sort();
      const ends = rows.map((r) => r.period_end).filter(Boolean).sort();
      const pStart = starts[0] || importForm.period_start;
      const pEnd = ends[ends.length - 1] || importForm.period_end;
      const batch = tourismService.createImportBatch({
        ...importForm,
        period_start: pStart,
        period_end: pEnd,
        rows,
      });
      setImportResult(batch);
      setMessage(
        `Berkas ${fileName || "kunjungan.csv"} diterima (${rows.length} baris). Lanjutkan dengan validasi.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membaca berkas CSV");
    }
  };

  const handleValidate = (id) => {
    try {
      const updated = tourismService.validateImportBatch(id);
      if (importResult?.id === id) setImportResult(updated);
      setError(null);
      setMessage("Pemeriksaan struktur baris selesai. Berkas siap diterapkan.");
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAccept = (id) => {
    try {
      const updated = tourismService.acceptImportBatch(id);
      if (importResult?.id === id) setImportResult(updated);
      setError(null);
      setMessage("Data kunjungan berhasil diterapkan ke dasbor.");
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = (id) => {
    tourismService.deleteImportBatch(id);
    if (importResult?.id === id) setImportResult(null);
    setError(null);
    setMessage("Berkas CSV dihapus dari daftar.");
  };

  return (
    <section className="admin-page">
      {onNavigate && (
        <DashboardHeader
          eyebrow="Administrasi"
          title="Manajemen Data CSV"
          subtitle="Unggah dan verifikasi berkas rekapitulasi kunjungan objek wisata Kota Surakarta."
          filters={filters}
          onNavigate={onNavigate}
        />
      )}

      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <p className="admin-success" role="status" style={{ margin: 0 }}>
          {destinations.length} objek wisata terdaftar dalam katalog Kota Surakarta
        </p>
        <button
          type="button"
          className="admin-refresh"
          onClick={() => {
            tourismService.resetAllData();
            setImportResult(null);
            setMessage("Rekapitulasi bawaan 2025 dan 2026 berhasil dimuat ulang.");
          }}
        >
          Muat ulang data bawaan
        </button>
      </div>

      <div className="admin-grid">
        <section className="admin-card csv-management-card" aria-labelledby="csv-management-title">
          <div className="admin-card-heading">
            <div>
              <h2 id="csv-management-title">Riwayat berkas CSV</h2>
              <p className="admin-card-subtitle">
                Daftar rekapitulasi kunjungan yang tersimpan beserta status pemeriksaannya.
              </p>
            </div>
            <span className="admin-count">{importHistory.length} berkas</span>
          </div>

          {importHistory.length === 0 ? (
            <p className="admin-note">
              Belum ada berkas CSV yang diterapkan. Dasbor memakai angka cadangan tahun berjalan.
            </p>
          ) : (
            <div className="csv-history-list">
              {importHistory.map((item) => (
                <div className="csv-history-item" key={item.id}>
                  <div>
                    <strong>{item.source_label}</strong>
                    <span>
                      Edisi {item.dataset_version_id} · {item.period_start} s.d. {item.period_end} ·{" "}
                      {formatDate(item.created_at)}
                    </span>
                  </div>
                  <div className="csv-history-meta">
                    <b>{BATCH_STATUS_LABELS[item.status] || item.status}</b>
                    <span>
                      {item.total_rows} baris ({item.accepted_rows} sesuai)
                    </span>
                    <div className="csv-history-actions">
                      {["pending", "received"].includes(item.status) && (
                        <button
                          type="button"
                          className="admin-edit"
                          onClick={() => handleValidate(item.id)}
                        >
                          Validasi
                        </button>
                      )}
                      {item.status === "validated" && (
                        <button
                          type="button"
                          className="export-button csv-history-action"
                          onClick={() => handleAccept(item.id)}
                        >
                          Terapkan
                        </button>
                      )}
                      <button
                        type="button"
                        className="admin-delete"
                        onClick={() => handleDelete(item.id)}
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <p className="form-help" style={{ marginTop: 14 }}>
            Tahapan berkas: diunggah, divalidasi, lalu diterapkan. Berkas terbaru yang berstatus
            diterapkan akan ditampilkan pada grafik dan peta.
          </p>
        </section>

        <form className="admin-card csv-import-card" onSubmit={handleUpload}>
          <div className="admin-card-heading">
            <div>
              <h2>Unggah kunjungan baru</h2>
              <p className="admin-card-subtitle">
                Masukkan berkas CSV berisi jumlah kunjungan per destinasi dan kelompok wisatawan.
              </p>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                type="button"
                className="admin-refresh"
                onClick={() =>
                  triggerFileDownload(
                    tourismService.getCsvTemplate(),
                    "contoh-format-kunjungan.csv",
                    "text/csv;charset=utf-8"
                  )
                }
              >
                Unduh format CSV
              </button>
              <button type="button" className="admin-refresh" onClick={handleLoadSample}>
                Isi contoh data
              </button>
            </div>
          </div>

          <label htmlFor="visits-csv">Berkas CSV</label>
          <input
            id="visits-csv"
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
          />
          <p className="form-help" style={{ marginBottom: 12 }}>
            Kolom wajib: <code>destination_id</code>, <code>visitor_category</code>,{" "}
            <code>visitor_count</code>. Kolom tanggal opsional: <code>period_start</code>,{" "}
            <code>period_end</code>.
          </p>

          <div className="coordinate-grid">
            <label htmlFor="visits-period-start">
              Tanggal mulai
              <input
                id="visits-period-start"
                required
                type="date"
                value={importForm.period_start}
                onChange={(e) =>
                  setImportForm({ ...importForm, period_start: e.target.value })
                }
              />
            </label>
            <label htmlFor="visits-period-end">
              Tanggal akhir
              <input
                id="visits-period-end"
                required
                type="date"
                value={importForm.period_end}
                onChange={(e) =>
                  setImportForm({ ...importForm, period_end: e.target.value })
                }
              />
            </label>
          </div>

          <label htmlFor="visits-source">
            Nama sumber berkas
            <input
              id="visits-source"
              required
              value={importForm.source_label}
              onChange={(e) =>
                setImportForm({ ...importForm, source_label: e.target.value })
              }
            />
          </label>

          <label htmlFor="visits-version">
            Kode edisi
            <input
              id="visits-version"
              required
              value={importForm.dataset_version_id}
              onChange={(e) =>
                setImportForm({ ...importForm, dataset_version_id: e.target.value })
              }
            />
          </label>

          <button className="export-button" type="submit">
            Unggah CSV
          </button>

          {importResult && (
            <div className="import-result" aria-live="polite">
              <strong>Status: {BATCH_STATUS_LABELS[importResult.status] || importResult.status}</strong>
              <span>
                {importResult.total_rows} baris dibaca · {importResult.accepted_rows} sesuai ·{" "}
                {importResult.rejected_rows} dilewati
              </span>
              <div className="admin-form-actions">
                {["pending", "received"].includes(importResult.status) && (
                  <button
                    type="button"
                    className="admin-edit"
                    onClick={() => handleValidate(importResult.id)}
                  >
                    Validasi berkas
                  </button>
                )}
                {importResult.status === "validated" && (
                  <button
                    type="button"
                    className="export-button"
                    onClick={() => handleAccept(importResult.id)}
                  >
                    Terapkan ke dasbor
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="csv-destination-reference">
            <strong>Contoh kode objek wisata untuk kolom destination_id</strong>
            {destinations.slice(0, 5).map((item) => (
              <span key={item.id}>
                <code>{item.code}</code> · {item.name}
              </span>
            ))}
            {destinations.length > 5 && <span>beserta {destinations.length - 5} objek wisata lainnya</span>}
          </div>
        </form>
      </div>

      {message && (
        <p role="status" className="admin-success">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="admin-error">
          {error}
        </p>
      )}
    </section>
  );
}
