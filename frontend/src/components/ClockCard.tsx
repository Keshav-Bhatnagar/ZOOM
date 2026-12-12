"use client";

import { useEffect, useState } from "react";

const clockFormat = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});

const dateFormat = new Intl.DateTimeFormat(undefined, {
  weekday: "long",
  month: "long",
  day: "numeric",
});

export function ClockCard() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const updateClock = () => setNow(new Date());
    const initialUpdate = window.setTimeout(updateClock, 0);
    const timer = window.setInterval(updateClock, 1000);
    return () => {
      window.clearTimeout(initialUpdate);
      window.clearInterval(timer);
    };
  }, []);

  return (
    <section
      aria-label="Local date and time"
      className="text-center text-[#1c2441]"
    >
      <time dateTime={now?.toISOString()} className="text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl">
        {now ? clockFormat.format(now) : "--:--"}
      </time>
      <p className="mt-2 min-h-6 text-base text-slate-600">
        {now ? dateFormat.format(now) : ""}
      </p>
    </section>
  );
}
