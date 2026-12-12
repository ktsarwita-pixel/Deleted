/** Local, non-blocking Bali donation encounters. Money changes only on arrival. */
export const BALI_REPAIR_COST = 1_500_000;
export const BALI_DONATION_AMOUNT = 50_000;
export interface BaliDonor { x: number; y: number; fromX: number; age: number; paid: boolean; appearance: number }
export interface BaliDonationState { timer: number; donor: BaliDonor | null }
export const newBaliDonationState = (): BaliDonationState => ({ timer: 3, donor: null });
export function stepBaliDonations(state: BaliDonationState, dt: number, eligible: boolean, near: boolean, random: () => number = Math.random): boolean {
  const donor = state.donor;
  if (!eligible) { state.donor = null; state.timer = 3; return false; }
  if (!donor) {
    if (!near) return false;
    state.timer -= dt;
    if (state.timer <= 0) {
      state.timer = 8;
      if (random() < .5) {
        const fromX = random() < .5 ? 650 : 1100;
        state.donor = { x: fromX, y: 419, fromX, age: 0, paid: false, appearance: Math.floor(random() * 6) };
      }
    }
    return false;
  }
  donor.age += dt;
  const duration = Math.abs(donor.fromX - 858) / 48;
  const returning = donor.age > duration + 1.5;
  const u = returning ? Math.max(0, 1 - (donor.age - duration - 1.5) / duration) : Math.min(1, donor.age / duration);
  donor.x = donor.fromX + (858 - donor.fromX) * u;
  let paid = false;
  if (donor.age >= duration && !donor.paid) { donor.paid = true; paid = near; }
  if (donor.age >= 2 * duration + 1.5) { state.donor = null; state.timer = 8; }
  return paid;
}
