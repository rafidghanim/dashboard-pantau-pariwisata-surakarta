import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { tourismService } from "../src/services/tourismService.js";

// 1. Dataset & filter assertions
const dash26 = tourismService.getDashboard({
  regionId: "surakarta",
  period: "2026-ytd",
  visitorCategory: "all",
});
assert.equal(dash26.destinations.length, 24);
assert.equal(dash26.mapPoints.length, 24);
assert.equal(dash26.kpis.totalVisits, 2274812 + 635980);
assert.equal(dash26.provenance.datasetVersion, "2026.11");
assert.equal(dash26.trend.length, 11);

// 2. Policy simulation & recommendation calculator
const sim = tourismService.createScenario({
  destination_name: "Keraton Kasunanan Surakarta",
  period: "2027",
  baseline_visits: 100000,
  promotion_rate: 0.2,
  access_rate: 0.1,
  event_rate: 0.2,
  promotion_elasticity: 0.4,
  access_elasticity: 0.25,
  event_elasticity: 0.3,
  capacity_limit: 110000,
  intervention_cost: 100000000,
});
assert.equal(Number(sim.data.output.impact.toFixed(4)), 0.165);
assert.equal(sim.data.output.projected_visits, 110000);

const rec = tourismService.createRecommendation({
  scenario_id: sim.data.id,
  title: "Promosi terarah",
  risk: "sedang",
});
assert.ok(rec.data.score > 0 && rec.data.score <= 1);

// 3. Report export formats
const rep = tourismService.createReport({
  template: "tourism_overview",
  resource_id: "surakarta",
  period: "2026-ytd",
});
for (const fmt of ["html", "csv", "json"]) {
  const exported = tourismService.buildReportExport(rep.data.id, fmt);
  assert.ok(exported.content.length > 50);
}

// 4. Scan all frontend source files for banned AI-slop characters & phrases
const root = path.resolve("tourism-dashboard");
const filesToScan = [
  "index.html",
  "src/App.jsx",
  "src/components/ui.jsx",
  "src/components/MapCanvas.jsx",
  "src/pages/OverviewPage.jsx",
  "src/pages/AnalyticsPages.jsx",
  "src/pages/PolicyPages.jsx",
  "src/pages/AdminPages.jsx",
  "src/mocks/seedData.js",
  "src/mocks/surakartaData.js",
  "src/services/tourismService.js",
];

const bannedPatterns = [
  /\u2014/, // em-dash —
  /\u2013/, // en-dash –
  /[\u201C\u201D]/, // curly quotes “ ”
  /\u2192/, // decorative arrow →
  /demonstrasi/i,
  /landscape/i,
  /Planning studio/i,
  /Decision studio/i,
  /Regional intelligence/i,
  /Destination insight/i,
  /immutable/i,
  /fixture/i,
  /standalone/i,
  /ikonik/i,
  /di jantung/i,
  /lintas generasi/i,
];

for (const rel of filesToScan) {
  const full = path.join(root, rel);
  const text = fs.readFileSync(full, "utf8");
  for (const pat of bannedPatterns) {
    assert.ok(!pat.test(text), `Found banned AI-slop pattern ${pat} in ${rel}`);
  }
}

tourismService.resetAllData();
console.log("All service and humanizer copy checks passed.");
