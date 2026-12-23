import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Sidebar } from "@/components/layout/sidebar";
import { BottomNav } from "@/components/layout/bottom-nav";
import { TopBar } from "@/components/layout/top-bar";
import { CommandPalette } from "@/components/ui/command-palette";
import { PageTransition } from "@/components/layout/page-transition";
import { RevealOverlay } from "@/components/mural/reveal-overlay";

// Second auth check (proxy.ts is the first). Runs inside <Suspense> so it never
// holds the page: a top-level await here blocked every navigation on a Supabase round trip.
async function AuthGate() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }
  return null;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="pc-zoom min-h-screen flex" style={{ background: "transparent" }}>
      <Suspense fallback={null}>
        <AuthGate />
      </Suspense>

      {/* Desktop sidebar */}
      <Sidebar />

      {/* Content column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile top bar */}
        <TopBar />

        {/* Page content — padded bottom on mobile for bottom nav */}
        <main className="flex-1 overflow-y-auto pb-16 md:pb-0">
          <PageTransition>{children}</PageTransition>
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <BottomNav />

      {/* Global Ctrl+K command palette */}
      <CommandPalette />

      <RevealOverlay />
    </div>
  );
}
