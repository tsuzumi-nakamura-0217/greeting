"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { recordWakeAction, undoWakeAction } from "@/app/actions";
import { formatMinutes } from "@/lib/time";

type Props = {
  /** 今日の起床時刻（分）。まだなら null */
  todayMinutes: number | null;
  name: string;
};

export function WakeButton({ todayMinutes, name }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // 押した直後に結果を見せるための楽観的な状態
  const [recorded, setRecorded] = useState<number | null | undefined>(undefined);
  const minutes = recorded === undefined ? todayMinutes : recorded;

  const wake = () =>
    startTransition(async () => {
      setError(null);
      try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const res = await recordWakeAction(tz);
        setRecorded(res.minutes);
        router.refresh();
      } catch {
        setError("記録できませんでした。もう一度お試しください。");
      }
    });

  const undo = () =>
    startTransition(async () => {
      setError(null);
      try {
        await undoWakeAction();
        setRecorded(null);
        router.refresh();
      } catch {
        setError("取り消せませんでした。");
      }
    });

  return (
    <section className="rounded-2xl border border-line bg-surface p-8 text-center">
      {minutes === null ? (
        <>
          <p className="text-ink-2">{name}さん、おはようございます</p>
          <button
            type="button"
            onClick={wake}
            disabled={pending}
            className="mt-6 inline-flex h-40 w-40 items-center justify-center rounded-full bg-accent text-2xl font-bold text-white shadow-lg shadow-orange-500/20 transition hover:scale-105 hover:bg-accent-hover active:scale-95 disabled:opacity-60 sm:h-48 sm:w-48"
          >
            {pending ? "記録中…" : "起きた！"}
          </button>
          <p className="mt-6 text-sm text-ink-2">押した時刻が今日の起床時刻として記録されます</p>
        </>
      ) : (
        <>
          <p className="text-ink-2">今日の起床時刻</p>
          <p className="mt-2 text-6xl font-bold">{formatMinutes(minutes)}</p>
          <p className="mt-4 text-good">記録しました。今日もいい一日を！</p>
          <button
            type="button"
            onClick={undo}
            disabled={pending}
            className="mt-6 text-sm text-ink-2 underline underline-offset-4 hover:text-ink disabled:opacity-60"
          >
            押し間違えたので取り消す
          </button>
        </>
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}
