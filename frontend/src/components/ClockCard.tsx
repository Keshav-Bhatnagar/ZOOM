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
    <section aria-label="Local date and time" className="text-center">
      <time
        dateTime={now?.toISOString()}
        className="block text-[44px] font-semibold leading-tight tracking-tight tabular-nums text-[#232333] sm:text-[52px]"
      >
        {now ? clockFormat.format(now) : "--:--"}
      </time>
      <p className="mt-1 min-h-5 text-sm font-normal text-[#667080]">
        {now ? dateFormat.format(now) : ""}
      </p>
    </section>
  );
}
