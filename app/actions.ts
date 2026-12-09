"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { deleteTodayWake, recordWake } from "@/lib/queries";
import { DEFAULT_TIME_ZONE, isValidTimeZone } from "@/lib/time";

/** 「起きた！」ボタン。ブラウザのタイムゾーンを受け取り、時刻はサーバー側で決める */
export async function recordWakeAction(timeZone: string) {
  const user = await requireUser();
  const tz = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIME_ZONE;
  const log = await recordWake(user, tz);
  revalidatePath("/", "layout");
  return { date: log.date, minutes: log.minutes };
}

/** 今日の記録を取り消す */
export async function undoWakeAction() {
  const user = await requireUser();
  await deleteTodayWake(user);
  revalidatePath("/", "layout");
}
