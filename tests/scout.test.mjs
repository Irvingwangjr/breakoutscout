import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Daily YouTube + Bilibili snapshots and pipeline metrics pass quality gate", () => {
  const ytPath = path.resolve(process.cwd(), "data/creators_snapshot.json");
  const biliPath = path.resolve(process.cwd(), "data/bilibili_snapshot.json");
  const metricsPath = path.resolve(process.cwd(), "data/pipeline_metrics.json");

  assert.ok(fs.existsSync(ytPath), "creators_snapshot.json must exist");
  assert.ok(fs.existsSync(biliPath), "bilibili_snapshot.json must exist");
  assert.ok(fs.existsSync(metricsPath), "pipeline_metrics.json must exist");

  const yt = JSON.parse(fs.readFileSync(ytPath, "utf8"));
  assert.ok(yt.totalCreators >= 30, `Expected >=30 YouTube creators, got ${yt.totalCreators}`);
  for (const c of yt.creators.slice(0, 30)) {
    assert.ok(c.breakoutVideo.titleZh, `Missing Chinese translation for #${c.rank}`);
    assert.ok(c.recentHistory.length >= 4, "recentHistory required");
  }

  const bili = JSON.parse(fs.readFileSync(biliPath, "utf8"));
  assert.ok(bili.totalCreators >= 15, `Expected >=15 Bilibili creators, got ${bili.totalCreators}`);
  for (const c of bili.creators.slice(0, 10)) {
    assert.equal(c.platform, "Bilibili");
    assert.ok(c.breakoutVideo.url.startsWith("https://www.bilibili.com/video/"));
  }
});
