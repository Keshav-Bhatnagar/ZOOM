import { ClockCard } from "@/components/ClockCard";
import { MeetingActions } from "@/components/MeetingActions";
import { MeetingList } from "@/components/MeetingList";

export default function DashboardPage() {
  return (
    <div className="mx-auto flex w-full max-w-[600px] flex-1 flex-col px-4 pt-12 pb-8 sm:px-0 sm:pt-16">
      <h1 className="sr-only">Zoom Workplace Home</h1>

      <ClockCard />
      <MeetingActions />
      <MeetingList />
    </div>
  );
}
