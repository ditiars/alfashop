export const POINTS_EARN_MIN_SUBTOTAL = 25000;
export const POINTS_EARN_AMOUNT = 10;

export const POINTS_REDEEM_MIN_SUBTOTAL = 50000;
export const POINTS_REDEEM_UNIT = 1;
export const POINTS_REDEEM_VALUE_PER_UNIT = 20; // 1 poin = Rp 20

/**
 * Hitung poin yang diperoleh dari subtotal belanja website (tanpa ongkir).
 * Minimal subtotal Rp 25.000 mendapat flat 10 poin per transaksi.
 */
export function calculateEarnedPoints(subtotal: number): number {
  return Number(subtotal || 0) >= POINTS_EARN_MIN_SUBTOTAL
    ? POINTS_EARN_AMOUNT
    : 0;
}

/**
 * Hitung potongan Rupiah dari jumlah poin yang ditukarkan langsung di checkout.
 * Hanya berlaku untuk subtotal minimal Rp 50.000 dan setiap 1 poin bernilai Rp 20.
 */
export function calculatePointDiscount(
  pointsRequested: number,
  userAvailablePoints: number,
  subtotalAfterVoucher: number,
  rawSubtotal: number,
): { pointsUsed: number; discountRupiah: number; error?: string } {
  const req = Math.floor(Number(pointsRequested || 0));
  if (req <= 0) {
    return { pointsUsed: 0, discountRupiah: 0 };
  }

  if (Number(rawSubtotal || 0) < POINTS_REDEEM_MIN_SUBTOTAL) {
    return {
      pointsUsed: 0,
      discountRupiah: 0,
      error: `Penukaran poin langsung di checkout memerlukan minimal subtotal belanja Rp ${POINTS_REDEEM_MIN_SUBTOTAL.toLocaleString("id-ID")}.`,
    };
  }

  if (req > Number(userAvailablePoints || 0)) {
    return {
      pointsUsed: 0,
      discountRupiah: 0,
      error: `Saldo poin tidak mencukupi (saldo Anda: ${userAvailablePoints} poin).`,
    };
  }

  const maxUnitsByTagihan = Math.floor(
    Math.max(0, Number(subtotalAfterVoucher || 0)) / POINTS_REDEEM_VALUE_PER_UNIT,
  );
  const maxUnitsBySaldo = Math.floor(
    Math.max(0, Number(userAvailablePoints || 0)) / POINTS_REDEEM_UNIT,
  );
  const requestedUnits = Math.floor(req / POINTS_REDEEM_UNIT);
  const finalUnits = Math.min(requestedUnits, maxUnitsByTagihan, maxUnitsBySaldo);

  return {
    pointsUsed: finalUnits * POINTS_REDEEM_UNIT,
    discountRupiah: finalUnits * POINTS_REDEEM_VALUE_PER_UNIT,
  };
}
