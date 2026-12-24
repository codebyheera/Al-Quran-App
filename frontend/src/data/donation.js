/**
 * donation.js: the accounts donations go to. The support page and the support
 * popup both read from here, so a number is only ever changed in one place.
 *
 * public/images/hbl-raast-qr.svg (shown) and .png (saved to the gallery) carry
 * the HBL IBAN: replace both if the account changes.
 */

export const ACCOUNT_NAME = 'Subhan Naeem';

export const HBL = {
  account: '50347000949861',
  iban: 'PK08HABB0050347000949861',
  swift: 'HABBPKKA',
  bank: 'Habib Bank Limited (HBL), Pakistan',
  qr: '/images/hbl-raast-qr.svg',
  qrDownload: '/images/hbl-raast-qr.png',
};

export const SADAPAY_ID = '03201494772';

/** Counts copies and QR saves, to see where people get to. Never the amount or the person. */
export function trackDonation(event, params) {
  try { window.gtag?.('event', event, params); } catch { /* analytics is optional */ }
}
