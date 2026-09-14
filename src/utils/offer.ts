// utils/offer.ts

import { doc } from "firebase/firestore";
import { db } from "../firebase/firebase";

/* =========================================================
   OFFER
   One document, settings/offer, read by every guest and
   written only from the admin page. Keeping the maths here
   means the tray, the checkout, the saved order and the
   kitchen's view all agree on the discount.
========================================================= */

export type Offer = {
  /** Banner and discount only show when this is on */
  enabled: boolean;
  /** 0–100 */
  percent: number;
  /** What guests read in the banner, e.g. "Weekend special" */
  label: string;
  /** Subtotal must reach this before the discount applies. 0 = always. */
  minOrder: number;
};

export const DEFAULT_OFFER: Offer = {
  enabled: false,
  percent: 10,
  label: "",
  minOrder: 0,
};

export const offerRef = () => doc(db, "settings", "offer");

/** Firestore data → Offer, tolerant of a missing or half-filled doc */
export const parseOffer = (data: Record<string, unknown> | undefined): Offer => {
  if (!data) return DEFAULT_OFFER;

  const percent = Number(data.percent);
  const minOrder = Number(data.minOrder);

  return {
    enabled: Boolean(data.enabled),
    percent: Number.isFinite(percent) ? clamp(percent, 0, 100) : 0,
    label: data.label ? String(data.label) : "",
    minOrder: Number.isFinite(minOrder) && minOrder > 0 ? minOrder : 0,
  };
};

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/** Is the offer live for a tray of this size? */
export const offerApplies = (offer: Offer, subtotal: number): boolean =>
  offer.enabled && offer.percent > 0 && subtotal > 0 && subtotal >= offer.minOrder;

/** Rupees off. Rounded to the nearest rupee so the bill has no paise. */
export const discountFor = (offer: Offer, subtotal: number): number =>
  offerApplies(offer, subtotal)
    ? Math.round((subtotal * offer.percent) / 100)
    : 0;

/** Short sentence for the banner: "10% off every order" / "20% off orders above ₹500" */
export const offerHeadline = (offer: Offer): string => {
  const base = `${offer.percent}% off`;

  return offer.minOrder > 0
    ? `${base} orders above ₹${offer.minOrder}`
    : `${base} every order`;
};