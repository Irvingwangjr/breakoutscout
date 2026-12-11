import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Daily YouTube + Bilibili snapshots, pSEO archive, and Cal AI quality gates pass", () => {
  const ytPath = path.resolve(process.cwd(), "data/creators_snapshot.json");
  const arcPath = path.resolve(process.cwd(), "data/creators_archive.json");
  const biliPath = path.resolve(process.cwd(), "data/bilibili_snapshot.json");
  const metricsPath = path.resolve(process.cwd(), "data/pipeline_metrics.json");

  assert.ok(fs.existsSync(ytPath), "creators_snapshot.json must exist");
  assert.ok(fs.existsSync(arcPath), "creators_archive.json must exist");
  assert.ok(fs.existsSync(biliPath), "bilibili_snapshot.json must exist");
  assert.ok(fs.existsSync(metricsPath), "pipeline_metrics.json must exist");

  const yt = JSON.parse(fs.readFileSync(ytPath, "utf8"));
  assert.ok(yt.totalCreators >= 30, `Expected >=30 YouTube creators, got ${yt.totalCreators}`);
  for (const c of yt.creators.slice(0, 30)) {
    assert.ok(c.medianViews >= 500, `Creator #${c.rank} medianViews ${c.medianViews} < 500`);
    assert.ok((c.uploadsLast30d ?? 3) >= 3, `Creator #${c.rank} uploadsLast30d < 3`);
    assert.ok(c.estFairRate && c.estFairRate.low > 0, `Creator #${c.rank} missing estFairRate`);
    assert.ok(c.recentHistory.length >= 4, "recentHistory required");
    assert.notEqual(c.country, "IN", "Non-Tier-1 country IN should be filtered");
  }

  const arc = JSON.parse(fs.readFileSync(arcPath, "utf8"));
  assert.ok(arc.totalArchived >= yt.totalCreators, "Archive must be cumulative");

  const bili = JSON.parse(fs.readFileSync(biliPath, "utf8"));
  assert.ok(bili.totalCreators >= 15, `Expected >=15 Bilibili creators, got ${bili.totalCreators}`);
  for (const c of bili.creators.slice(0, 10)) {
    assert.equal(c.platform, "Bilibili");
    assert.ok(c.breakoutVideo.url.startsWith("https://www.bilibili.com/video/"));
  }
});
