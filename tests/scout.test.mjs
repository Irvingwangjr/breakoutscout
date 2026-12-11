import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Daily Top 100 creator snapshot and pipeline metrics pass quality gate", () => {
  const snapPath = path.resolve(process.cwd(), "data/creators_snapshot.json");
  const metricsPath = path.resolve(process.cwd(), "data/pipeline_metrics.json");
  assert.ok(fs.existsSync(snapPath), "creators_snapshot.json must exist");
  assert.ok(fs.existsSync(metricsPath), "pipeline_metrics.json must exist");

  const snap = JSON.parse(fs.readFileSync(snapPath, "utf8"));
  assert.ok(snap.totalCreators >= 30, `Expected >=30 real creators, got ${snap.totalCreators}`);
  assert.ok(Array.isArray(snap.hookTrends) && snap.hookTrends.length > 0, "hookTrends must be populated");

  for (const c of snap.creators.slice(0, 30)) {
    assert.ok(c.rank >= 1, "rank must be >= 1");
    assert.ok(c.subscribers >= 3000 && c.subscribers <= 120000, "Subscribers within 3k-120k band");
    assert.ok(c.outlierScore >= 1.8, "Outlier score >= 1.8x");
    assert.ok(Array.isArray(c.recentHistory) && c.recentHistory.length >= 4, "recentHistory required for 12-vid chart");
    assert.ok(c.breakoutVideo.url.startsWith("https://www.youtube.com/watch?v="));
  }
});
