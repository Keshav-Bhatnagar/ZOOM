import { ClockCard } from "@/components/ClockCard";
import { MeetingActions } from "@/components/MeetingActions";
import { MeetingList } from "@/components/MeetingList";

export default function DashboardPage() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 font-sans">
      <h1 className="sr-only">Home</h1>

      <div className="rounded-3xl border border-indigo-100 bg-[#f0f2ff] px-3 pt-9 pb-7 sm:px-8 sm:pt-14 sm:pb-10">
        <ClockCard />
        <MeetingActions />
      </div>

      <div id="meetings" className="grid scroll-mt-24 items-start gap-4 lg:grid-cols-2">
        <MeetingList kind="upcoming" />
        <MeetingList kind="recent" />
      </div>
    </div>
  );
}
