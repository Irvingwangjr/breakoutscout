import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Real YouTube creator snapshot exists and has valid outlier metrics", () => {
  const snapPath = path.resolve(process.cwd(), "data/creators_snapshot.json");
  assert.ok(fs.existsSync(snapPath), "creators_snapshot.json must exist");
  const snap = JSON.parse(fs.readFileSync(snapPath, "utf8"));
  assert.ok(snap.totalCreators >= 15, `Expected >=15 real creators, got ${snap.totalCreators}`);
  for (const c of snap.creators.slice(0, 15)) {
    assert.ok(c.subscribers >= 5000 && c.subscribers <= 85000, "Subscribers within 5k-85k band");
    assert.ok(c.outlierScore >= 2.0, "Outlier score >= 2.0x");
    assert.ok(c.breakoutVideo.url.startsWith("https://www.youtube.com/watch?v="));
  }
});
