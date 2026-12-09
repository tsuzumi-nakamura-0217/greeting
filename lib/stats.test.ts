import { test } from "node:test";
import assert from "node:assert/strict";
import { computeStats, toDailySeries } from "./stats.ts";

const at = (h: number, m: number) => h * 60 + m;

test("記録が無ければ全部空", () => {
  assert.deepEqual(computeStats([], "2026-12-09"), {
    streak: 0,
    avg7: null,
    avg30: null,
    earliest30: null,
    total: 0,
  });
});

test("今日を含む連続記録を数える", () => {
  const s = computeStats(
    [
      { date: "2026-12-07", minutes: at(6, 0) },
      { date: "2026-12-08", minutes: at(7, 0) },
      { date: "2026-12-09", minutes: at(8, 0) },
      { date: "2026-12-05", minutes: at(5, 0) }, // 12/6 が抜けているので連続に含まれない
    ],
    "2026-12-09",
  );
  assert.equal(s.streak, 3);
  assert.equal(s.total, 4);
  assert.equal(s.avg7, at(6, 30));
  assert.equal(s.earliest30, at(5, 0));
});

test("今日まだ押していなくても昨日までの連続は維持される", () => {
  const s = computeStats(
    [
      { date: "2026-12-07", minutes: at(6, 0) },
      { date: "2026-12-08", minutes: at(6, 0) },
    ],
    "2026-12-09",
  );
  assert.equal(s.streak, 2);
});

test("昨日も今日も無ければ連続は 0", () => {
  const s = computeStats([{ date: "2026-12-07", minutes: at(6, 0) }], "2026-12-09");
  assert.equal(s.streak, 0);
});

test("7日平均は直近7日だけ、30日平均は直近30日だけを使う", () => {
  const s = computeStats(
    [
      { date: "2026-12-09", minutes: at(6, 0) },
      { date: "2026-12-02", minutes: at(8, 0) }, // 8日前: 7日平均の対象外
      { date: "2026-11-09", minutes: at(4, 0) }, // 31日前: 30日平均の対象外
    ],
    "2026-12-09",
  );
  assert.equal(s.avg7, at(6, 0));
  assert.equal(s.avg30, at(7, 0));
  assert.equal(s.earliest30, at(6, 0));
});

test("toDailySeries: 欠けた日は null で埋める", () => {
  assert.deepEqual(
    toDailySeries(
      [
        { date: "2026-12-07", minutes: at(6, 0) },
        { date: "2026-12-09", minutes: at(7, 0) },
        { date: "2026-11-01", minutes: at(5, 0) }, // 範囲外
      ],
      "2026-12-09",
      3,
    ),
    [
      { date: "2026-12-07", minutes: at(6, 0) },
      { date: "2026-12-08", minutes: null },
      { date: "2026-12-09", minutes: at(7, 0) },
    ],
  );
});
