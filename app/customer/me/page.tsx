'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, ChevronRight, MapPinned, Package } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  IOSLargeTitle,
  IOSScreen,
  IOSSpinnerScreen,
} from '@/components/delivery/ios/primitives';

export default function CustomerMePage() {
  const { user, isLoading, isAuthenticated, isCourier, logout } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (!isAuthenticated) router.replace('/sign-in?as=customer');
    if (isCourier) router.replace('/work');
  }, [isLoading, isAuthenticated, isCourier, router]);

  if (isLoading || !isAuthenticated) return <IOSSpinnerScreen />;

  return (
    <IOSScreen className="pb-28">
      <IOSLargeTitle eyebrow="Soyol Delivery" title="Профайл" />

      <div className="dl-card mx-4 mt-2 p-4">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#ff7a45] to-[#ff4500] text-[22px] font-bold text-white shadow-md">
            {(user?.name?.[0] || user?.phone?.[0] || 'U').toUpperCase()}
          </div>
          <div>
            <p className="text-[20px] font-bold">{user?.name || 'Хэрэглэгч'}</p>
            <p className="mt-0.5 text-[14px] text-[var(--ios-secondary)]">{user?.phone}</p>
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-3 px-4">
        <Link href="/customer" className="dl-card flex items-center gap-3 p-4">
          <div className="ios-icon-tile ios-icon-tile-indigo !h-10 !w-10 !rounded-[12px]">
            <Package className="h-4 w-4" />
          </div>
          <p className="flex-1 text-[15px] font-semibold">Миний захиалга</p>
          <ChevronRight className="h-5 w-5 text-[var(--ios-tertiary)]" />
        </Link>
        <Link href="/customer/track" className="dl-card flex items-center gap-3 p-4">
          <div className="ios-icon-tile ios-icon-tile-cyan !h-10 !w-10 !rounded-[12px]">
            <MapPinned className="h-4 w-4" />
          </div>
          <p className="flex-1 text-[15px] font-semibold">Хүргэлт track</p>
          <ChevronRight className="h-5 w-5 text-[var(--ios-tertiary)]" />
        </Link>
        <Link href="/notifications" className="dl-card flex items-center gap-3 p-4">
          <div className="ios-icon-tile ios-icon-tile-brand !h-10 !w-10 !rounded-[12px]">
            <Bell className="h-4 w-4" />
          </div>
          <p className="flex-1 text-[15px] font-semibold">Мэдэгдэл</p>
          <ChevronRight className="h-5 w-5 text-[var(--ios-tertiary)]" />
        </Link>
      </div>

      <div className="mt-8 px-4">
        <button type="button" onClick={() => logout()} className="ios-btn-secondary !text-[var(--ios-red)]">
          Гарах
        </button>
      </div>
    </IOSScreen>
  );
}
