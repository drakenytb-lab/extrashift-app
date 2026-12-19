import type { ImageSourcePropType } from 'react-native';
import { companyCover } from './companyCovers';
import { SHIFT_PHOTOS } from './shiftPhotos';

const POSTNL_COVER = require('../../assets/postnl-cover-hd.png');

/** Same cover the Home listing uses, so Shift Detail matches the card. */
export function listingCover(company: string, variant?: string): ImageSourcePropType {
  const name = company.toLowerCase();
  if (variant === 'postnl' || name.includes('postnl')) return POSTNL_COVER;
  if (variant === 'mcdonalds' || name.includes('mcdonald')) return SHIFT_PHOTOS.hospitality_kitchen;
  return companyCover(company);
}
