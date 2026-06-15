'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import DashboardNavbar from '@/components/DashboardNavbar';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const hasToken = useSyncExternalStore(
    () => () => {},
    () => Boolean(localStorage.getItem('access_token')),
    () => false,
  );

  useEffect(() => {
    if (!hasToken) {
      router.replace('/login');
    }
  }, [hasToken, router]);

  if (!hasToken) {
    return (
      <div className="min-h-screen bg-[#526287] flex items-center justify-center text-white font-black uppercase tracking-widest">
        Carregando...
      </div>
    );
  }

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
