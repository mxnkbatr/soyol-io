'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bike,
  Package,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { authFetch } from '@/lib/clientAuth';
import { useRouter } from 'next/navigation';

type Overview = {
  kpis: {
    activeDeliveries: number;
    readyQueue: number;
    awaitingRelease?: number;
    deliveredToday: number;
    deliveredWeek: number;
    cancelledWeek: number;
    couriersTotal: number;
    couriersOnline: number;
    couriersOnDelivery: number;
  };
  profit: {
    weekRevenue: number;
    weekOrders: number;
    weekShippingFees: number;
    weekCourierPayout: number;
    weekProfit: number;
    allTimeRevenue: number;
    allTimeDelivered: number;
    avgOrderValue: number;
  };
  volumeBars: number[];
};

function money(n: number) {
  return `₮${Number(n || 0).toLocaleString()}`;
}

export default function DeliveryAdminDashboard() {
  const { isLoading, isAuthenticated, isAdmin } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) router.replace('/sign-in?as=admin');
    else if (!isAdmin) router.replace('/welcome');
  }, [isLoading, isAuthenticated, isAdmin, router]);

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await authFetch('/api/delivery/admin/overview');
        const json = await res.json();
        if (!cancelled && res.ok) setData(json);
      } catch {
        if (!cancelled) setData(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  if (isLoading || !isAdmin) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="ios-spinner" />
      </div>
    );
  }

  const k = data?.kpis;
  const p = data?.profit;
  const bars = data?.volumeBars || [0, 0, 0, 0, 0, 0, 0];
  const maxBar = Math.max(...bars, 1);

  const cards = [
    {
      label: 'Гаргах хүлээгдэж буй',
      value: k?.awaitingRelease ?? '—',
      hint: 'Дэлгүүрийн баталгаажсан · тээвэр сонгоно',
      icon: Package,
      color: 'from-[#FF7A45] to-[#FF4500]',
      href: '/delivery/admin/orders',
    },
    {
      label: 'Хүргэгчийн жагсаалт',
      value: k?.readyQueue ?? '—',
      hint: `${k?.activeDeliveries ?? 0} идэвхтэй хүргэлт`,
      icon: Truck,
      color: 'from-[#34d7cf] to-[#00c7be]',
      href: '/delivery/admin/orders',
    },
    {
      label: 'Хүргэгч онлайн',
      value: k?.couriersOnline ?? '—',
      hint: `${k?.couriersOnDelivery ?? 0} замд · ${k?.couriersTotal ?? 0} нийт`,
      icon: Bike,
      color: 'from-[#5BC4EF] to-[#007AFF]',
      href: '/delivery/admin/live',
    },
    {
      label: '7 хоногийн ашиг',
      value: p ? money(p.weekProfit) : '—',
      hint: p ? `Орлого ${money(p.weekShippingFees)}` : '…',
      icon: Wallet,
      color: 'from-[#7B79F0] to-[#5856D6]',
      href: '/delivery/admin/analytics',
    },
  ];

  const shortcuts = [
    {
      href: '/delivery/admin/live',
      label: 'Live хяналт',
      desc: 'Том map · хүргэгч · захиалга',
    },
    { href: '/delivery/admin/orders', label: 'Хүргэлт гаргах', desc: 'Queue · release · manual' },
    { href: '/delivery/admin/couriers', label: 'Хүргэгчид', desc: 'Бүртгэл · статус' },
    { href: '/delivery/admin/analytics', label: 'Статистик', desc: 'Ашиг · эзлэхүүн' },
  ];

  return (
    <div className="px-4 py-5 lg:px-8 lg:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[12px] font-semibold text-[var(--ios-brand)]">Operations Center</p>
          <h1 className="mt-1 text-[32px] font-bold tracking-tight text-black">Самбар</h1>
          <p className="mt-1 text-[14px] text-[var(--ios-secondary)]">
            Хэн хаана ямар бараа хүргэж байгааг live map-аар хянана
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/delivery/admin/live"
            className="inline-flex h-11 items-center gap-2 rounded-[14px] bg-[#0f172a] px-4 text-[14px] font-semibold text-white shadow-md"
          >
            <Truck className="h-4 w-4" />
            Live map
          </Link>
          <Link
            href="/delivery/admin/couriers"
            className="inline-flex h-11 items-center gap-2 rounded-[14px] bg-[var(--ios-brand)] px-4 text-[14px] font-semibold text-white shadow-md"
          >
            + Хүргэгч үүсгэх
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="ios-spinner" />
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((c, i) => {
              const Icon = c.icon;
              return (
                <motion.div
                  key={c.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Link href={c.href} className="dl-card block p-4 transition hover:ring-2 hover:ring-[rgba(255,69,0,0.2)]">
                    <div className="flex items-start justify-between">
                      <p className="text-[12px] font-semibold text-[var(--ios-secondary)]">{c.label}</p>
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-[12px] bg-gradient-to-br ${c.color} text-white`}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                    </div>
                    <p className="mt-3 text-[28px] font-bold tracking-tight text-black">{c.value}</p>
                    <p className="mt-1 text-[12px] text-[var(--ios-secondary)]">{c.hint}</p>
                  </Link>
                </motion.div>
              );
            })}
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
            <div className="dl-card p-5">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[var(--ios-brand)]" />
                <p className="text-[14px] font-bold">7 хоногийн эзлэхүүн</p>
              </div>
              <div className="mt-6 flex h-36 items-end gap-2.5">
                {bars.map((h, i) => (
                  <div key={i} className="flex flex-1 flex-col items-center gap-2">
                    <motion.div
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ delay: 0.08 + i * 0.04, duration: 0.45 }}
                      className="origin-bottom w-full rounded-t-md bg-gradient-to-t from-[#FF4500] to-[#FF9F0A]"
                      style={{ height: `${Math.max(8, (h / maxBar) * 100)}%` }}
                    />
                    <span className="text-[10px] font-semibold text-[var(--ios-secondary)]">
                      {['Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя', 'Ня'][i]}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="dl-card p-5">
              <p className="text-[14px] font-bold">Ашиг (7 хоног)</p>
              <dl className="mt-4 space-y-3 text-[13px]">
                <div className="flex justify-between">
                  <dt className="text-[var(--ios-secondary)]">GMV</dt>
                  <dd className="font-semibold">{money(p?.weekRevenue || 0)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--ios-secondary)]">Хүргэлтийн орлого</dt>
                  <dd className="font-semibold">{money(p?.weekShippingFees || 0)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--ios-secondary)]">Хүргэгчид (тооцоо)</dt>
                  <dd className="font-semibold text-[var(--ios-red)]">
                    −{money(p?.weekCourierPayout || 0)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-black/[0.06] pt-3">
                  <dt className="font-bold">Цэвэр ашиг</dt>
                  <dd className="text-[18px] font-bold text-[var(--ios-green)]">
                    {money(p?.weekProfit || 0)}
                  </dd>
                </div>
              </dl>
              <Link
                href="/delivery/admin/analytics"
                className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--ios-brand)]"
              >
                Дэлгэрэнгүй <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {shortcuts.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                className="dl-card p-4 transition hover:ring-2 hover:ring-[rgba(255,69,0,0.2)]"
              >
                <p className="text-[15px] font-bold text-black">{s.label}</p>
                <p className="mt-1 text-[12px] text-[var(--ios-secondary)]">{s.desc}</p>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
