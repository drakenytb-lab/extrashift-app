import type { ImageSourcePropType } from 'react-native';
import { companyCover } from './companyCovers';
import { SHIFT_PHOTOS } from './shiftPhotos';

const POSTNL_COVER = require('../../assets/postnl-cover-hd.png');

/** Shift-card and Shift Detail cover. Company Profile uses companyCover instead. */
export function listingCover(company: string, variant?: string): ImageSourcePropType {
  const name = company.toLowerCase();
  if (variant === 'postnl' || name.includes('postnl')) return POSTNL_COVER;
  if (variant === 'mcdonalds' || name.includes('mcdonald')) return SHIFT_PHOTOS.hospitality_kitchen;
  if (name.includes('id logistics')) return SHIFT_PHOTOS.ept_forklift;
  return companyCover(company);
}
