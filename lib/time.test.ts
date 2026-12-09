import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addDays,
  formatDateWithWeekday,
  formatMinutes,
  isValidTimeZone,
  lastNDays,
  toLocalParts,
} from "./time.ts";

test("toLocalParts: UTC の時刻を東京のローカル日付・分に変換する", () => {
  // 2026-12-08T21:42:00Z は 東京で 12/9 6:42
  const ms = Date.UTC(2026, 11, 8, 21, 42);
  assert.deepEqual(toLocalParts(ms, "Asia/Tokyo"), { date: "2026-12-09", minutes: 6 * 60 + 42 });
  assert.deepEqual(toLocalParts(ms, "UTC"), { date: "2026-12-08", minutes: 21 * 60 + 42 });
});

test("toLocalParts: 0時台は 24 ではなく 0 として扱う", () => {
  const ms = Date.UTC(2026, 11, 8, 15, 5); // 東京で 12/9 0:05
  assert.deepEqual(toLocalParts(ms, "Asia/Tokyo"), { date: "2026-12-09", minutes: 5 });
});

test("addDays: 月・年をまたいで計算できる", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
  assert.equal(addDays("2028-03-01", -1), "2028-02-29");
});

test("lastNDays: 末尾を含めて古い順に並ぶ", () => {
  assert.deepEqual(lastNDays("2026-12-02", 3), ["2026-11-30", "2026-12-01", "2026-12-02"]);
});

test("formatMinutes / formatDateWithWeekday", () => {
  assert.equal(formatMinutes(6 * 60 + 5), "6:05");
  assert.equal(formatMinutes(412.4), "6:52");
  assert.equal(formatDateWithWeekday("2026-12-09"), "12/9(水)");
});

test("isValidTimeZone", () => {
  assert.equal(isValidTimeZone("Asia/Tokyo"), true);
  assert.equal(isValidTimeZone("Not/AZone"), false);
  assert.equal(isValidTimeZone(""), false);
  assert.equal(isValidTimeZone(123), false);
});
