"use client";

import { usePathname } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { PulseStrip } from "@/components/layout/pulse-strip";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex">
      <Sidebar />
      <Topbar pathname={pathname} />
      <PulseStrip />
      <main className="ml-[250px] mt-[112px] min-h-[calc(100vh-112px)] p-6 w-full">
        {children}
      </main>
    </div>
  );
}
