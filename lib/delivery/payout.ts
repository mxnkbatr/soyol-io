/** Resolve courier pay from order fields (admin payout, else customer shipping fee). */

export function orderCourierPayout(o: {
  courierPayout?: unknown;
  shippingCost?: unknown;
  shippingFee?: unknown;
}): number {
  const explicit = Number(o.courierPayout);
  if (Number.isFinite(explicit) && explicit > 0) return Math.round(explicit);
  const fee = Number(o.shippingCost ?? o.shippingFee);
  if (Number.isFinite(fee) && fee > 0) return Math.round(fee);
  return 0;
}

export function orderCourierTotal(o: {
  courierPayout?: unknown;
  shippingCost?: unknown;
  shippingFee?: unknown;
  courierTip?: unknown;
  courierBonus?: unknown;
}): number {
  return (
    orderCourierPayout(o) +
    Math.max(0, Math.round(Number(o.courierTip) || 0)) +
    Math.max(0, Math.round(Number(o.courierBonus) || 0))
  );
}

export function formatMoneyMNT(n: number | null | undefined, empty = '—') {
  if (n == null || !Number.isFinite(n)) return empty;
  if (n <= 0) return empty;
  return `₮${Math.round(n).toLocaleString('mn-MN')}`;
}
