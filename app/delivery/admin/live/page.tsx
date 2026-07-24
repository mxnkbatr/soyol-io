'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bike,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  User,
  Navigation2,
  Clock,
} from 'lucide-react';
import DeliveryMap, { type OrderMapPin } from '@/components/delivery/DeliveryMap';
import { authFetch } from '@/lib/clientAuth';
import { VEHICLE_MN, type DeliveryVehicleType } from '@/lib/delivery/vehicles';
import { STEP_MN, type CourierFlowStep } from '@/lib/delivery/geo';

type LatLngAt = { lat: number; lng: number; updatedAt: string | null };

type LiveDelivery = {
  id: string;
  code: string;
  status: string;
  total: number;
  customerName: string;
  customerPhone: string;
  dropoffText: string;
  dropoff: { lat: number; lng: number };
  courierId: string | null;
  courierName: string | null;
  courierPhone: string | null;
  courierStatus: string | null;
  courierLocation: LatLngAt | null;
  courierFlowStep: CourierFlowStep | null;
  readyForDelivery: boolean;
  deliveryVehicleType: string | null;
  courierPayout: number | null;
  packageLabel: string;
  items: { name: string; qty: number; image: string | null }[];
  itemsCount: number;
  adminNote: string | null;
};

type LiveCourier = {
  id: string;
  name: string;
  phone: string;
  status: string;
  vehicleType: string;
  zone: string;
  rating: number;
  totalDeliveries: number;
  activeOrderId: string | null;
  lastLocation: LatLngAt | null;
  activeDelivery: {
    id: string;
    code: string;
    status: string;
    customerName: string;
    customerPhone: string;
    dropoffText: string;
    packageLabel: string;
    itemsCount: number;
  } | null;
};

type LiveSnapshot = {
  updatedAt: string;
  stats: {
    online: number;
    onDelivery: number;
    activeOrders: number;
    readyQueue: number;
    couriersTotal: number;
  };
  deliveries: LiveDelivery[];
  couriers: LiveCourier[];
};

const STATUS_MN: Record<string, string> = {
  confirmed: 'Баталгаажсан',
  processing: 'Бэлтгэж байна',
  shipped: 'Хүргэлтэнд',
  delivered: 'Хүргэгдсэн',
};

const COURIER_STATUS_MN: Record<string, string> = {
  OFFLINE: 'Offline',
  ONLINE: 'Бэлэн',
  ON_DELIVERY: 'Хүргэж байна',
};

type PanelTab = 'deliveries' | 'couriers';

function money(n: number) {
  return `₮${Number(n || 0).toLocaleString()}`;
}

function ageLabel(iso: string | null | undefined) {
  if (!iso) return null;
  const ms = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(ms) || ms < 0) return null;
  const sec = Math.floor(ms / 1000);
  if (sec < 60) return `${sec}с өмнө`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} мин өмнө`;
  return `${Math.floor(min / 60)} цаг өмнө`;
}

export default function DeliveryAdminLivePage() {
  const [data, setData] = useState<LiveSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<PanelTab>('deliveries');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedKind, setSelectedKind] = useState<'delivery' | 'courier'>('delivery');

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);
    try {
      const res = await authFetch('/api/delivery/admin/live');
      const json = await res.json();
      if (res.ok) setData(json);
    } catch {
      if (!silent) setData(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
    const t = setInterval(() => void load(true), 8000);
    return () => clearInterval(t);
  }, [load]);

  const deliveries = data?.deliveries || [];
  const couriers = data?.couriers || [];
  const stats = data?.stats;

  const selectedDelivery = useMemo(() => {
    if (selectedKind === 'delivery' && selectedId) {
      return deliveries.find((d) => d.id === selectedId) || null;
    }
    if (selectedKind === 'courier' && selectedId) {
      const c = couriers.find((x) => x.id === selectedId);
      if (c?.activeOrderId) return deliveries.find((d) => d.id === c.activeOrderId) || null;
    }
    return null;
  }, [selectedKind, selectedId, deliveries, couriers]);

  const selectedCourier = useMemo(() => {
    if (selectedKind === 'courier' && selectedId) {
      return couriers.find((c) => c.id === selectedId) || null;
    }
    if (selectedDelivery?.courierId) {
      return couriers.find((c) => c.id === selectedDelivery.courierId) || null;
    }
    return null;
  }, [selectedKind, selectedId, couriers, selectedDelivery]);

  // Auto-select first active delivery once
  useEffect(() => {
    if (selectedId || !deliveries.length) return;
    const withCourier = deliveries.find((d) => d.courierId) || deliveries[0];
    setSelectedId(withCourier.id);
    setSelectedKind('delivery');
  }, [deliveries, selectedId]);

  const orderPins: OrderMapPin[] = useMemo(() => {
    const pins: OrderMapPin[] = [];

    for (const c of couriers) {
      if (!c.lastLocation) continue;
      const isSel =
        (selectedKind === 'courier' && selectedId === c.id) ||
        (selectedDelivery?.courierId === c.id);
      pins.push({
        id: `c-${c.id}`,
        lat: c.lastLocation.lat,
        lng: c.lastLocation.lng,
        label: (c.name || '?').slice(0, 1).toUpperCase(),
        payLabel: isSel ? c.name : undefined,
        selected: isSel,
      });
    }

    for (const d of deliveries) {
      if (!d.dropoff) continue;
      const isSel = selectedKind === 'delivery' && selectedId === d.id;
      // Avoid duplicate if same as already selected courier pin focus
      pins.push({
        id: `d-${d.id}`,
        lat: d.dropoff.lat,
        lng: d.dropoff.lng,
        label: d.code.slice(-2),
        payLabel: isSel ? d.code : undefined,
        selected: isSel && !selectedDelivery?.courierLocation,
      });
    }

    return pins;
  }, [couriers, deliveries, selectedId, selectedKind, selectedDelivery]);

  const mapCourierPos =
    selectedDelivery?.courierLocation ||
    selectedCourier?.lastLocation ||
    null;
  const mapDropoffPos = selectedDelivery?.dropoff || null;

  const onPinClick = (pinId: string) => {
    if (pinId.startsWith('c-')) {
      setSelectedKind('courier');
      setSelectedId(pinId.slice(2));
      setTab('couriers');
    } else if (pinId.startsWith('d-')) {
      setSelectedKind('delivery');
      setSelectedId(pinId.slice(2));
      setTab('deliveries');
    }
  };

  return (
    <div className="admin-live flex h-full min-h-[calc(100dvh-5.5rem)] flex-col bg-[#0c0f14] lg:min-h-0">
      {/* Top ops bar */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.06] bg-[#12161e] px-3 py-2.5 lg:px-4">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#ff6a33]">
            Live Operations
          </p>
          <h1 className="truncate text-[17px] font-bold text-white lg:text-[18px]">
            Хүргэлтийн хяналт
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 sm:flex">
            <StatChip label="Онлайн" value={stats?.online ?? '—'} tone="green" />
            <StatChip label="Замд" value={stats?.onDelivery ?? '—'} tone="brand" />
            <StatChip label="Идэвхтэй" value={stats?.activeOrders ?? '—'} tone="neutral" />
            <StatChip label="Queue" value={stats?.readyQueue ?? '—'} tone="neutral" />
          </div>
          <button
            type="button"
            onClick={() => void load(true)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/15"
            aria-label="Шинэчлэх"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Map */}
        <section className="relative min-h-[42vh] flex-1 lg:min-h-0">
          <DeliveryMap
            mode="admin"
            className="h-full w-full"
            light
            hideOverlay
            courierPos={mapCourierPos}
            dropoffPos={mapDropoffPos}
            orderPins={orderPins}
            onOrderPinClick={onPinClick}
            overlayTitle="Улаанбаатар"
            overlaySubtitle="Live"
          />

          <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap gap-2 sm:hidden">
            <StatChip label="Онлайн" value={stats?.online ?? '—'} tone="green" />
            <StatChip label="Замд" value={stats?.onDelivery ?? '—'} tone="brand" />
            <StatChip label="Идэвхтэй" value={stats?.activeOrders ?? '—'} tone="neutral" />
          </div>

          {data?.updatedAt && (
            <div className="absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white/80 backdrop-blur-sm">
              {ageLabel(data.updatedAt) || 'Шинэчлэгдсэн'}
            </div>
          )}
        </section>

        {/* Side panel */}
        <aside className="flex w-full shrink-0 flex-col border-t border-white/[0.06] bg-[#12161e] lg:w-[420px] lg:border-l lg:border-t-0">
          <div className="flex gap-1 border-b border-white/[0.06] p-2">
            <TabBtn active={tab === 'deliveries'} onClick={() => setTab('deliveries')}>
              Хүргэлт ({deliveries.length})
            </TabBtn>
            <TabBtn active={tab === 'couriers'} onClick={() => setTab('couriers')}>
              Хүргэгч ({couriers.length})
            </TabBtn>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {loading && !data ? (
              <div className="flex justify-center py-16">
                <div className="ios-spinner" />
              </div>
            ) : tab === 'deliveries' ? (
              <ul>
                {deliveries.length === 0 ? (
                  <p className="px-4 py-10 text-center text-[13px] text-white/45">
                    Идэвхтэй хүргэлт алга
                  </p>
                ) : (
                  deliveries.map((d) => {
                    const active = selectedKind === 'delivery' && selectedId === d.id;
                    return (
                      <li key={d.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedKind('delivery');
                            setSelectedId(d.id);
                          }}
                          className={`w-full border-b border-white/[0.05] px-4 py-3.5 text-left transition ${
                            active ? 'bg-white/[0.07]' : 'hover:bg-white/[0.03]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-bold text-white">{d.code}</p>
                              <p className="mt-0.5 truncate text-[12px] text-white/50">
                                {d.customerName} · {d.dropoffText || 'Хаяг'}
                              </p>
                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                <span className="rounded-full bg-[#ff4500]/20 px-2 py-0.5 text-[10px] font-bold text-[#ff8a55]">
                                  {STATUS_MN[d.status] || d.status}
                                </span>
                                {d.courierName ? (
                                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                                    {d.courierName}
                                  </span>
                                ) : (
                                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white/40">
                                    Хүргэгчгүй
                                  </span>
                                )}
                              </div>
                            </div>
                            <p className="shrink-0 text-[13px] font-bold text-[#ff6a33]">
                              {money(d.total)}
                            </p>
                          </div>
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            ) : (
              <ul>
                {couriers.map((c) => {
                  const active = selectedKind === 'courier' && selectedId === c.id;
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedKind('courier');
                          setSelectedId(c.id);
                        }}
                        className={`w-full border-b border-white/[0.05] px-4 py-3.5 text-left transition ${
                          active ? 'bg-white/[0.07]' : 'hover:bg-white/[0.03]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-bold text-white">{c.name}</p>
                            <p className="mt-0.5 text-[12px] text-white/45">
                              {c.phone} ·{' '}
                              {VEHICLE_MN[c.vehicleType as DeliveryVehicleType] || c.vehicleType}
                            </p>
                            {c.activeDelivery && (
                              <p className="mt-1 truncate text-[11px] font-semibold text-[#ff8a55]">
                                {c.activeDelivery.code} → {c.activeDelivery.customerName}
                              </p>
                            )}
                          </div>
                          <span
                            className={`shrink-0 text-[11px] font-bold ${
                              c.status === 'OFFLINE'
                                ? 'text-white/30'
                                : c.status === 'ON_DELIVERY'
                                  ? 'text-[#ff6a33]'
                                  : 'text-emerald-400'
                            }`}
                          >
                            {COURIER_STATUS_MN[c.status] || c.status}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Detail drawer */}
          <AnimatePresence>
            {(selectedDelivery || selectedCourier) && (
              <motion.div
                initial={{ y: 24, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 24, opacity: 0 }}
                className="max-h-[46%] shrink-0 overflow-y-auto border-t border-white/[0.08] bg-[#0c0f14] px-4 py-4"
              >
                {selectedDelivery ? (
                  <DeliveryDetail
                    d={selectedDelivery}
                    courier={selectedCourier}
                  />
                ) : selectedCourier ? (
                  <CourierDetail c={selectedCourier} />
                ) : null}
              </motion.div>
            )}
          </AnimatePresence>
        </aside>
      </div>
    </div>
  );
}

function StatChip({
  label,
  value,
  tone,
}: {
  label: string;
  value: string | number;
  tone: 'green' | 'brand' | 'neutral';
}) {
  const bg =
    tone === 'green'
      ? 'bg-emerald-500/20 text-emerald-300'
      : tone === 'brand'
        ? 'bg-[#ff4500]/25 text-[#ffb199]'
        : 'bg-white/10 text-white/80';
  return (
    <div className={`rounded-[12px] px-2.5 py-1.5 ${bg}`}>
      <p className="text-[9px] font-bold uppercase tracking-wide opacity-70">{label}</p>
      <p className="text-[16px] font-bold leading-none">{value}</p>
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex-1 rounded-[10px] py-2 text-[12px] font-bold transition ${
        active ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/70'
      }`}
    >
      {children}
    </button>
  );
}

function DeliveryDetail({
  d,
  courier,
}: {
  d: LiveDelivery;
  courier: LiveCourier | null;
}) {
  const step = d.courierFlowStep
    ? STEP_MN[d.courierFlowStep] || d.courierFlowStep
    : null;
  const vehicle = d.deliveryVehicleType
    ? VEHICLE_MN[d.deliveryVehicleType as DeliveryVehicleType] || d.deliveryVehicleType
    : null;

  return (
    <div className="space-y-4">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#ff6a33]">
          Захиалга
        </p>
        <div className="mt-1 flex items-start justify-between gap-2">
          <h3 className="text-[18px] font-bold text-white">{d.code}</h3>
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold text-white/70">
            {STATUS_MN[d.status] || d.status}
          </span>
        </div>
        {step && (
          <p className="mt-1 flex items-center gap-1.5 text-[12px] font-semibold text-emerald-400">
            <Navigation2 className="h-3.5 w-3.5" />
            {step}
          </p>
        )}
      </div>

      <DetailBlock icon={User} title="Захиалагч">
        <p className="font-semibold text-white">{d.customerName}</p>
        {d.customerPhone && (
          <a
            href={`tel:${d.customerPhone}`}
            className="mt-1 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#ff8a55]"
          >
            <Phone className="h-3.5 w-3.5" />
            {d.customerPhone}
          </a>
        )}
        <p className="mt-2 flex items-start gap-1.5 text-[12px] leading-snug text-white/55">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#ff6a33]" />
          {d.dropoffText || 'Хаяг байхгүй'}
        </p>
      </DetailBlock>

      <DetailBlock icon={Bike} title="Хүргэгч">
        {courier || d.courierName ? (
          <>
            <p className="font-semibold text-white">
              {courier?.name || d.courierName}
            </p>
            <p className="mt-0.5 text-[12px] text-white/50">
              {(courier?.phone || d.courierPhone) ?? '—'}
              {vehicle ? ` · ${vehicle}` : ''}
            </p>
            <p className="mt-1 text-[11px] font-bold text-[#ff8a55]">
              {COURIER_STATUS_MN[courier?.status || d.courierStatus || ''] ||
                courier?.status ||
                'Олгосон'}
            </p>
            {(d.courierLocation?.updatedAt || courier?.lastLocation?.updatedAt) && (
              <p className="mt-1 flex items-center gap-1 text-[11px] text-white/40">
                <Clock className="h-3 w-3" />
                GPS{' '}
                {ageLabel(d.courierLocation?.updatedAt || courier?.lastLocation?.updatedAt)}
              </p>
            )}
          </>
        ) : (
          <p className="text-[13px] text-white/45">Хүргэгч олгоогүй</p>
        )}
      </DetailBlock>

      <DetailBlock icon={Package} title="Бараа / багц">
        <p className="text-[13px] font-semibold text-white">{d.packageLabel}</p>
        {d.items.length > 0 ? (
          <ul className="mt-2 space-y-1.5">
            {d.items.map((it, i) => (
              <li
                key={`${it.name}-${i}`}
                className="flex items-center justify-between gap-2 text-[12px]"
              >
                <span className="truncate text-white/70">{it.name}</span>
                <span className="shrink-0 font-bold text-white/90">×{it.qty}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-[12px] text-white/40">{d.itemsCount} бараа</p>
        )}
        <div className="mt-3 flex flex-wrap gap-3 text-[12px]">
          <span className="text-white/50">
            Нийт <strong className="text-white">{money(d.total)}</strong>
          </span>
          {d.courierPayout != null && (
            <span className="text-white/50">
              Хүргэгч <strong className="text-emerald-400">{money(d.courierPayout)}</strong>
            </span>
          )}
        </div>
        {d.adminNote && (
          <p className="mt-2 rounded-[10px] bg-white/5 px-2.5 py-2 text-[11px] text-white/55">
            {d.adminNote}
          </p>
        )}
      </DetailBlock>
    </div>
  );
}

function CourierDetail({ c }: { c: LiveCourier }) {
  return (
    <div className="space-y-3">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#ff6a33]">
          Хүргэгч
        </p>
        <h3 className="mt-1 text-[18px] font-bold text-white">{c.name}</h3>
        <p className="mt-0.5 text-[13px] text-white/50">
          {c.phone} · {VEHICLE_MN[c.vehicleType as DeliveryVehicleType] || c.vehicleType} ·{' '}
          {c.zone}
        </p>
        <p
          className={`mt-2 text-[12px] font-bold ${
            c.status === 'ON_DELIVERY'
              ? 'text-[#ff6a33]'
              : c.status === 'OFFLINE'
                ? 'text-white/35'
                : 'text-emerald-400'
          }`}
        >
          {COURIER_STATUS_MN[c.status] || c.status}
        </p>
      </div>

      {c.activeDelivery ? (
        <div className="rounded-[14px] border border-white/[0.08] bg-white/[0.04] p-3">
          <p className="text-[10px] font-bold uppercase tracking-wide text-white/40">
            Одоо хүргэж буй
          </p>
          <p className="mt-1 font-bold text-white">{c.activeDelivery.code}</p>
          <p className="mt-0.5 text-[12px] text-white/55">
            {c.activeDelivery.customerName} хүлээж байна
          </p>
          <p className="mt-1 text-[12px] text-white/45">{c.activeDelivery.dropoffText}</p>
          <p className="mt-2 text-[12px] font-semibold text-[#ff8a55]">
            {c.activeDelivery.packageLabel}
          </p>
        </div>
      ) : (
        <p className="text-[13px] text-white/40">Идэвхтэй хүргэлтгүй</p>
      )}

      <p className="text-[11px] text-white/35">
        Үнэлгээ {c.rating} · {c.totalDeliveries} хүргэлт
        {c.lastLocation?.updatedAt
          ? ` · GPS ${ageLabel(c.lastLocation.updatedAt)}`
          : ' · GPS байхгүй'}
      </p>
    </div>
  );
}

function DetailBlock({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof User;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[14px] border border-white/[0.08] bg-white/[0.03] p-3">
      <div className="mb-2 flex items-center gap-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-[8px] bg-white/10 text-white/80">
          <Icon className="h-3.5 w-3.5" />
        </div>
        <p className="text-[11px] font-bold uppercase tracking-wide text-white/45">{title}</p>
      </div>
      {children}
    </div>
  );
}
