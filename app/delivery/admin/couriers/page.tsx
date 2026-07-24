'use client';

import { useEffect, useState } from 'react';
import { Bike, Plus, Star } from 'lucide-react';
import { authFetch } from '@/lib/clientAuth';

type Courier = {
  id: string;
  name: string;
  phone: string;
  status: string;
  vehicleType: string;
  zone: string;
  rating: number;
  totalDeliveries: number;
};

const VEHICLE_MN: Record<string, string> = {
  motorbike: 'Мотоцикл',
  car: 'Машин',
  foot: 'Явган',
};

export default function AdminCouriersPage() {
  const [couriers, setCouriers] = useState<Courier[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [form, setForm] = useState({
    name: '',
    phone: '',
    password: '',
    vehicleType: 'motorbike',
    zone: 'Улаанбаатар',
  });

  async function load() {
    setLoading(true);
    try {
      const res = await authFetch('/api/delivery/admin/couriers');
      const data = await res.json();
      setCouriers(data.couriers || []);
    } catch {
      setCouriers([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setOk('');
    setSaving(true);
    try {
      const res = await authFetch('/api/delivery/admin/couriers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Амжилтгүй');
        return;
      }
      setOk(
        data.upgraded
          ? 'Одоо байсан хэрэглэгчийг хүргэгч болголоо'
          : 'Шинэ хүргэгч амжилттай үүслээ'
      );
      setForm({
        name: '',
        phone: '',
        password: '',
        vehicleType: 'motorbike',
        zone: 'Улаанбаатар',
      });
      await load();
    } catch {
      setError('Сүлжээний алдаа');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="px-4 py-5 lg:px-8 lg:py-8">
      <p className="text-[12px] font-semibold text-[var(--ios-brand)]">Staff</p>
      <h1 className="mt-1 text-[32px] font-bold tracking-tight">Хүргэгчид</h1>
      <p className="mt-1 max-w-xl text-[14px] text-[var(--ios-secondary)]">
        Шинэ хүргэлтийн ажилтан үүсгэх эсвэл дэлгүүрийн хэрэглэгчийг хүргэгч болгох
      </p>

      <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <form
          onSubmit={onCreate}
          className="rounded-[20px] border border-black/[0.06] bg-white p-5 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-[12px] bg-gradient-to-br from-[#FF7A45] to-[#FF4500] text-white">
              <Plus className="h-4 w-4" />
            </div>
            <p className="text-[16px] font-bold">Шинэ хүргэгч</p>
          </div>

          <label className="mt-5 block">
            <span className="text-[12px] font-semibold text-[var(--ios-secondary)]">Нэр</span>
            <input
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="mt-1.5 h-12 w-full rounded-[14px] border border-black/[0.08] bg-[#f5f5f7] px-3 text-[15px] outline-none focus:border-[var(--ios-brand)]"
              placeholder="Жишээ: Батбаяр Д."
            />
          </label>
          <label className="mt-3 block">
            <span className="text-[12px] font-semibold text-[var(--ios-secondary)]">Утас</span>
            <input
              required
              inputMode="tel"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              className="mt-1.5 h-12 w-full rounded-[14px] border border-black/[0.08] bg-[#f5f5f7] px-3 text-[15px] outline-none focus:border-[var(--ios-brand)]"
              placeholder="99112233"
            />
          </label>
          <label className="mt-3 block">
            <span className="text-[12px] font-semibold text-[var(--ios-secondary)]">Нууц үг</span>
            <input
              required
              type="password"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              className="mt-1.5 h-12 w-full rounded-[14px] border border-black/[0.08] bg-[#f5f5f7] px-3 text-[15px] outline-none focus:border-[var(--ios-brand)]"
              placeholder="Нэвтрэх нууц үг"
            />
          </label>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12px] font-semibold text-[var(--ios-secondary)]">Тээвэр</span>
              <select
                value={form.vehicleType}
                onChange={(e) => setForm((f) => ({ ...f, vehicleType: e.target.value }))}
                className="mt-1.5 h-12 w-full rounded-[14px] border border-black/[0.08] bg-[#f5f5f7] px-3 text-[15px] outline-none"
              >
                <option value="motorbike">Мотоцикл</option>
                <option value="car">Машин</option>
                <option value="foot">Явган</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[12px] font-semibold text-[var(--ios-secondary)]">Бүс</span>
              <input
                value={form.zone}
                onChange={(e) => setForm((f) => ({ ...f, zone: e.target.value }))}
                className="mt-1.5 h-12 w-full rounded-[14px] border border-black/[0.08] bg-[#f5f5f7] px-3 text-[15px] outline-none"
              />
            </label>
          </div>

          {error && <p className="mt-3 text-[13px] font-medium text-[var(--ios-red)]">{error}</p>}
          {ok && <p className="mt-3 text-[13px] font-medium text-[var(--ios-green)]">{ok}</p>}

          <button
            type="submit"
            disabled={saving}
            className="ios-btn-primary mt-5 !h-12"
          >
            {saving ? 'Үүсгэж байна…' : 'Хүргэгч үүсгэх'}
          </button>
        </form>

        <div className="rounded-[20px] border border-black/[0.06] bg-white shadow-sm">
          <div className="border-b border-black/[0.06] px-5 py-4">
            <p className="text-[16px] font-bold">Жагсаалт · {couriers.length}</p>
          </div>
          {loading ? (
            <div className="flex justify-center py-16">
              <div className="ios-spinner" />
            </div>
          ) : couriers.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <Bike className="mx-auto h-8 w-8 text-[var(--ios-tertiary)]" />
              <p className="mt-3 text-sm text-[var(--ios-secondary)]">Хүргэгч бүртгэгдээгүй</p>
            </div>
          ) : (
            <ul className="max-h-[70vh] overflow-y-auto">
              {couriers.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center gap-3 border-b border-black/[0.05] px-5 py-3.5 last:border-0"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#f2f2f7] text-[13px] font-bold">
                    {(c.name || '?').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{c.name}</p>
                    <p className="text-[12px] text-[var(--ios-secondary)]">
                      {c.phone} · {VEHICLE_MN[c.vehicleType] || c.vehicleType} · {c.zone}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[var(--ios-secondary)]">
                      <Star className="h-3 w-3 fill-[var(--ios-brand)] text-[var(--ios-brand)]" />
                      {c.rating} · {c.totalDeliveries} хүргэлт
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      c.status === 'OFFLINE'
                        ? 'bg-black/5 text-black/40'
                        : c.status === 'ON_DELIVERY'
                          ? 'bg-[rgba(255,69,0,0.12)] text-[var(--ios-brand)]'
                          : 'bg-[rgba(48,209,88,0.15)] text-[#1b8f3d]'
                    }`}
                  >
                    {c.status === 'OFFLINE'
                      ? 'Offline'
                      : c.status === 'ON_DELIVERY'
                        ? 'Замд'
                        : 'Бэлэн'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
