'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { CheckCircle2, ChevronRight, Clock3, MapPin, Package, Shield } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { authFetch } from '@/lib/clientAuth';
import {
  IOSLargeTitle,
  IOSScreen,
  IOSSpinnerScreen,
} from '@/components/delivery/ios/primitives';
import { CourierSnippet, type CustomerCourierInfo } from '@/components/delivery/CustomerCourierCard';

const STATUS_MN: Record<string, string> = {
  confirmed: 'Баталгаажсан',
  processing: 'Бэлтгэж байна',
  shipped: 'Хүргэлтэнд явж байна',
  delivered: 'Хүргэгдсэн',
};

type DeliveryItem = {
  name: string;
  qty: number;
  price: number | null;
  image: string | null;
};

type MyOrder = {
  id: string;
  code: string;
  status: string;
  statusLabel?: string;
  paidAt: string | null;
  total: number;
  deliveryOtp: string | null;
  shipping: { text: string };
  items: DeliveryItem[];
  courier?: CustomerCourierInfo | null;
};

type PendingOrder = {
  id: string;
  code: string;
  total: number;
  itemsCount: number;
  paymentMethod: string | null;
};

function OtpCard({ code, orderCode }: { code: string; orderCode: string }) {
  return (
    <div className="mx-4 mb-3 overflow-hidden rounded-[24px] bg-gradient-to-br from-[#111827] to-[#1f2937] p-5 text-white shadow-[0_16px_40px_rgba(17,24,39,0.25)]">
      <div className="flex items-center gap-2">
        <Shield className="h-4 w-4 text-[var(--ios-brand)]" />
        <p className="text-[12px] font-semibold text-white/55">
          Хүлээн авах код · {orderCode}
        </p>
      </div>
      <p className="mt-4 text-center text-[44px] font-bold tracking-[0.35em] tabular-nums">
        {code}
      </p>
      <p className="mt-2 text-center text-[12px] text-white/45">
        Хүргэгчид энэ 4 оронтой кодыг хэлнэ үү
      </p>
    </div>
  );
}

function OrderCard({ order }: { order: MyOrder }) {
  const preview = order.items.slice(0, 3);
  return (
    <Link
      href={`/customer/orders/${order.id}`}
      className="dl-card block transition-transform active:scale-[0.985]"
    >
      <div className="dl-card-accent" />
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[20px] font-bold tracking-tight">{order.code}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="dl-chip dl-chip-green">
                {order.statusLabel || STATUS_MN[order.status] || order.status}
              </span>
              {order.deliveryOtp && (
                <span className="rounded-full bg-black px-2.5 py-0.5 text-[11px] font-bold tracking-widest text-white">
                  {order.deliveryOtp}
                </span>
              )}
            </div>
          </div>
          <div className="dl-price-box shrink-0">
            <p className="text-[11px] font-semibold text-[var(--ios-secondary)]">Дүн</p>
            <p className="text-[18px] font-bold tabular-nums text-[var(--ios-brand)]">
              ₮{Number(order.total || 0).toLocaleString()}
            </p>
          </div>
        </div>

        <div className="dl-section-soft mt-3">
          <div className="flex gap-2">
            {preview.map((it, idx) => (
              <div
                key={idx}
                className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[12px] bg-white shadow-sm ring-1 ring-black/[0.04]"
              >
                {it.image ? (
                  <Image
                    src={it.image}
                    alt={it.name}
                    fill
                    className="object-cover"
                    sizes="56px"
                    unoptimized
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <Package className="h-5 w-5 text-[var(--ios-tertiary)]" />
                  </div>
                )}
                <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1 text-[9px] font-bold text-white">
                  ×{it.qty}
                </span>
              </div>
            ))}
            <div className="min-w-0 flex-1 self-center pl-1">
              <p className="truncate text-[13px] font-semibold">
                {order.items.map((i) => i.name).join(', ')}
              </p>
              <p className="mt-0.5 text-[12px] text-[var(--ios-secondary)]">
                {order.items.length} бараа
              </p>
            </div>
          </div>
        </div>

        <CourierSnippet courier={order.courier} statusLabel={order.statusLabel} />

        <div className="mt-3 flex items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-[var(--ios-brand)]" />
          <p className="min-w-0 flex-1 truncate text-[13px] text-[var(--ios-secondary)]">
            {order.shipping.text || 'Хаяг'}
          </p>
          <ChevronRight className="h-4 w-4 shrink-0 text-[var(--ios-tertiary)]" />
        </div>
      </div>
    </Link>
  );
}

export default function CustomerHomePage() {
  const { isLoading, isAuthenticated, isCourier, isAdmin } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<MyOrder[]>([]);
  const [pending, setPending] = useState<PendingOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) {
      router.replace('/sign-in?as=customer');
      return;
    }
    if (isCourier && !isAdmin) {
      void import('@/lib/delivery/onboarding').then(({ resolvePostAuthPath }) =>
        resolvePostAuthPath('courier').then((p) => router.replace(p))
      );
      return;
    }
    try {
      if (localStorage.getItem('soyol_onboard_customer_v1') !== '1') {
        router.replace('/onboarding/customer');
      }
    } catch {
      /* ignore */
    }
  }, [isLoading, isAuthenticated, isCourier, isAdmin, router]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;

    const fetchOrders = async (silent = false) => {
      if (!silent) setLoadingOrders(true);
      try {
        const res = await authFetch('/api/delivery/my-orders');
        if (!res.ok) throw new Error('failed');
        const data = await res.json();
        if (!cancelled) {
          setOrders(data.orders || []);
          setPending(data.pendingPayment || []);
        }
      } catch {
        if (!cancelled && !silent) {
          setOrders([]);
          setPending([]);
        }
      } finally {
        if (!cancelled && !silent) setLoadingOrders(false);
      }
    };

    fetchOrders();
    const t = setInterval(() => fetchOrders(true), 4000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [isAuthenticated]);

  if (isLoading || !isAuthenticated) return <IOSSpinnerScreen />;

  const active = orders.filter((o) => o.status !== 'delivered');
  const past = orders.filter((o) => o.status === 'delivered');
  const withOtp = active.filter((o) => o.deliveryOtp);

  return (
    <IOSScreen className="pb-28">
      <IOSLargeTitle
        eyebrow="Хэрэглэгч"
        title="Миний бараа"
        subtitle="Хүргэгч · чат · хүлээн авах код"
      />

      {withOtp[0] && (
        <OtpCard code={withOtp[0].deliveryOtp!} orderCode={withOtp[0].code} />
      )}

      <div className="dl-card mx-4 mb-4 flex items-start gap-3 px-4 py-3.5">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ios-green)]" />
        <p className="text-[13px] leading-snug text-[var(--ios-secondary)]">
          Хүргэгч томилогдвол нэр, утас харагдана. Залгаж · чатлаж болно. Ирэхэд 4 оронтой
          кодыг хэлнэ үү.
        </p>
      </div>

      {loadingOrders ? (
        <div className="flex justify-center py-16">
          <div className="ios-spinner" />
        </div>
      ) : (
        <div className="space-y-6 px-4">
          <section>
            <p className="ios-section-header !px-1">Баталгаажсан · хүргэлт</p>
            {active.length === 0 ? (
              <div className="dl-card px-5 py-12 text-center">
                <Package className="mx-auto h-9 w-9 text-[var(--ios-tertiary)]" />
                <p className="mt-3 text-[16px] font-bold">Одоогоор бараа алга</p>
                <p className="mt-1.5 text-[13px] text-[var(--ios-secondary)]">
                  Дэлгүүрээс захиалга хийж төлбөрөө төлсний дараа энд харагдана.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {active.map((o) => (
                  <OrderCard key={o.id} order={o} />
                ))}
              </div>
            )}
          </section>

          {pending.length > 0 && (
            <section>
              <p className="ios-section-header !px-1">Төлбөр хүлээгдэж буй</p>
              <div className="space-y-3">
                {pending.map((o) => (
                  <div key={o.id} className="dl-card flex items-center gap-3 p-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[rgba(245,158,11,0.15)] text-[var(--ios-orange)]">
                      <Clock3 className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-bold">{o.code}</p>
                      <p className="text-[12px] text-[var(--ios-secondary)]">
                        {o.itemsCount} бараа · төлбөр баталгаажаагүй
                      </p>
                    </div>
                    <p className="text-[14px] font-bold text-[var(--ios-brand)]">
                      ₮{Number(o.total || 0).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <p className="ios-section-header !px-1">Хүргэгдсэн</p>
            {past.length === 0 ? (
              <div className="dl-card px-5 py-8 text-center">
                <p className="text-[13px] text-[var(--ios-secondary)]">Хүргэгдсэн захиалга алга</p>
              </div>
            ) : (
              <div className="space-y-3">
                {past.map((o) => (
                  <Link
                    key={o.id}
                    href={`/customer/orders/${o.id}`}
                    className="dl-card flex items-center gap-3 p-4 active:scale-[0.99] transition-transform"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[15px] font-bold">{o.code}</p>
                      <p className="mt-0.5 truncate text-[12px] text-[var(--ios-secondary)]">
                        {o.items.map((i) => i.name).join(', ')}
                      </p>
                    </div>
                    <span className="dl-chip dl-chip-cyan">{STATUS_MN.delivered}</span>
                    <ChevronRight className="h-4 w-4 text-[var(--ios-tertiary)]" />
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </IOSScreen>
  );
}
