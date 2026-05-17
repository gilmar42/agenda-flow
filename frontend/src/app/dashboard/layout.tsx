'use client';

import DashboardNavbar from '@/components/DashboardNavbar';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen text-white relative z-0 flex flex-col">
      {/* Background Mesh for Dashboard */}
      <div className="mesh-bg" />

      {/* Top Navbar */}
      <DashboardNavbar />
      
      <main className="min-h-screen transition-all flex flex-col">
        <div className="flex-1 p-8 md:p-12 lg:p-20 pt-32 lg:pt-36 max-w-[1800px] mx-auto animate-in w-full">
          {children}
        </div>
      </main>
    </div>
  );
}
