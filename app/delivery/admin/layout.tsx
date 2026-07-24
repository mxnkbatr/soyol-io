'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Bell,
  Bike,
  LayoutDashboard,
  Map,
  Package,
  Radio,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { IOSSpinnerScreen } from '@/components/delivery/ios/primitives';
import '@/app/delivery/delivery.css';

const nav = [
  { href: '/delivery/admin', label: 'Самбар', icon: LayoutDashboard },
  { href: '/delivery/admin/orders', label: 'Хүргэлт гаргах', icon: Package },
  { href: '/delivery/admin/live', label: 'Live хяналт', icon: Map },
  { href: '/delivery/admin/couriers', label: 'Хүргэгчид', icon: Bike },
  { href: '/delivery/admin/notify', label: 'Мэдэгдэл', icon: Bell },
  { href: '/delivery/admin/analytics', label: 'Ашиг / статистик', icon: BarChart3 },
];

export default function DeliveryAdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isLoading, isAuthenticated, isAdmin } = useAuth();
  const isLive = !!pathname?.startsWith('/delivery/admin/live');

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace('/sign-in?as=admin');
      return;
    }
    if (!isAdmin) {
      router.replace('/welcome');
    }
  }, [isLoading, isAuthenticated, isAdmin, router]);

  if (isLoading || !isAuthenticated || !isAdmin) {
    return <IOSSpinnerScreen />;
  }

  return (
    <div className={`ios-root min-h-screen ${isLive ? 'bg-[#0c0f14]' : 'ios-canvas'}`}>
      <div
        className={`mx-auto flex min-h-screen ${
          isLive ? 'max-w-none' : 'max-w-7xl'
        } flex-col lg:flex-row`}
      >
        <aside
          className={`hidden shrink-0 p-4 lg:block ${isLive ? 'w-[220px] bg-[#0c0f14]' : 'w-[260px]'}`}
        >
          <div
            className={`sticky top-4 p-4 ${
              isLive
                ? 'rounded-[20px] border border-white/[0.08] bg-[#12161e]'
                : 'dl-card'
            }`}
          >
            {!isLive && <div className="dl-card-accent -mx-4 -mt-4 mb-4" />}
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-gradient-to-br from-[#ff6a33] to-[#ff4500] text-white shadow-md">
                <Radio className="h-4 w-4" strokeWidth={2.2} />
              </div>
              <div>
                <p
                  className={`text-[10px] font-bold uppercase tracking-[0.12em] ${
                    isLive ? 'text-[#ff6a33]' : 'text-[var(--ios-brand)]'
                  }`}
                >
                  Soyol Delivery
                </p>
                <h1
                  className={`text-[16px] font-bold tracking-tight ${
                    isLive ? 'text-white' : 'text-[var(--ios-label)]'
                  }`}
                >
                  Ops Center
                </h1>
              </div>
            </div>
            <nav className="mt-6 flex flex-col gap-1">
              {nav.map(({ href, label, icon: Icon }) => {
                const active =
                  href === '/delivery/admin' ? pathname === href : pathname?.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-[13px] font-semibold transition-colors ${
                      active
                        ? 'bg-gradient-to-r from-[#FF6B2C] to-[#FF4500] text-white shadow-md'
                        : isLive
                          ? 'text-white/45 hover:bg-white/[0.06] hover:text-white'
                          : 'text-[var(--ios-secondary)] hover:bg-black/[0.04]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {label}
                  </Link>
                );
              })}
            </nav>
            <Link
              href="/welcome"
              className={`mt-6 block text-center text-[12px] font-semibold ${
                isLive ? 'text-[#ff8a55]' : 'text-[var(--ios-brand)]'
              }`}
            >
              Үүрэг солих
            </Link>
          </div>
        </aside>

        <div
          className={`flex min-w-0 flex-1 flex-col ${
            isLive ? 'h-[100dvh] max-h-[100dvh] overflow-hidden lg:h-screen lg:max-h-screen' : ''
          }`}
        >
          <header
            className={`sticky top-0 z-40 border-b px-3 py-2.5 lg:hidden ${
              isLive
                ? 'border-white/[0.06] bg-[#12161e]'
                : 'border-black/[0.06] bg-white'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className={`text-[16px] font-bold ${isLive ? 'text-white' : ''}`}>
                Ops Center
              </p>
              <Link
                href="/welcome"
                className={`text-[12px] font-semibold ${
                  isLive ? 'text-[#ff8a55]' : 'text-[var(--ios-brand)]'
                }`}
              >
                Үүрэг
              </Link>
            </div>
            <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
              {nav.map(({ href, label }) => {
                const active =
                  href === '/delivery/admin' ? pathname === href : pathname?.startsWith(href);
                return (
                  <Link
                    key={href}
                    href={href}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold ${
                      active
                        ? 'bg-[var(--ios-brand)] text-white'
                        : isLive
                          ? 'bg-white/10 text-white/50'
                          : 'bg-[#f2f2f7] text-[var(--ios-secondary)]'
                    }`}
                  >
                    {label}
                  </Link>
                );
              })}
            </div>
          </header>
          <div className={`flex-1 ${isLive ? 'min-h-0 overflow-hidden' : ''}`}>{children}</div>
        </div>
      </div>
    </div>
  );
}
