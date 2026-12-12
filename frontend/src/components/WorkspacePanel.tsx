import type { ReactNode } from "react";

export const workspaceInput = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-indigo-600";
export const workspaceButton = "rounded-lg bg-indigo-700 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-800 disabled:opacity-50";

export function WorkspacePanel({ title, sidebar, children }: { title: string; sidebar: ReactNode; children: ReactNode }) {
  return (
    <section className="mx-auto grid max-w-7xl overflow-hidden rounded-3xl border border-indigo-100 bg-white md:min-h-[min(44rem,calc(100dvh-7.5rem))] md:grid-cols-[minmax(14rem,22%)_minmax(0,1fr)]">
      <aside className="border-b border-indigo-100 bg-indigo-50/60 p-4 md:border-r md:border-b-0 md:p-5">
        <h1 className="mb-4 text-xl font-semibold md:mb-5">{title}</h1>
        {sidebar}
      </aside>
      <div className="flex min-h-64 min-w-0 flex-col p-4 sm:p-6">{children}</div>
    </section>
  );
}
