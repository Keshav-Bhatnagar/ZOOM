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
    <section aria-label="Local date and time" className="mb-7 mt-4 text-center sm:mt-6">
      <time
        dateTime={now?.toISOString()}
        className="block text-[40px] font-semibold leading-[40px] tracking-[0.37px] tabular-nums text-[#232333]"
      >
        {now ? clockFormat.format(now) : "--:--"}
      </time>
      <p className="mt-2 min-h-5 text-base font-normal leading-5 text-[#040413]/56">
        {now ? dateFormat.format(now) : ""}
      </p>
    </section>
  );
}
