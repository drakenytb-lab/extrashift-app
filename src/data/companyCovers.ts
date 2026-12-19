import type { ImageSourcePropType } from 'react-native';
import { SHIFT_PHOTOS } from './shiftPhotos';

const POSTNL_COVER = require('../../assets/postnl-cover-hd.png');

/** Bundled workplace photos so listing heroes always load, online or offline. */
export function companyCover(company: string): ImageSourcePropType {
  const name = company.toLowerCase();
  if (name.includes('postnl')) return POSTNL_COVER;
  if (name.includes('mcdonald')) return SHIFT_PHOTOS.fast_food;
  if (name.includes('thuisbezorgd')) return SHIFT_PHOTOS.delivery_bike;
  if (name.includes('id logistics')) return SHIFT_PHOTOS.ept_forklift;
  if (name.includes('dp world')) return SHIFT_PHOTOS.warehouse_labeling;
  if (name.includes('albert') || name.includes('ah ')) return SHIFT_PHOTOS.grocery_picking;
  if (name.includes('dhl')) return SHIFT_PHOTOS.parcel_warehouse;
  if (name.includes('starbucks')) return SHIFT_PHOTOS.barista;
  if (name.includes('valk') || name.includes('hotel')) return SHIFT_PHOTOS.hotel;
  if (name.includes('hema') || name.includes('bakery')) return SHIFT_PHOTOS.bakery_food;
  if (name.includes('csu') || name.includes('clean')) return SHIFT_PHOTOS.cleaning;
  if (name.includes('brainport') || name.includes('tech')) return SHIFT_PHOTOS.engineering;
  if (name.includes('bol.com') || name.includes('coolblue') || name.includes('xpo')) return SHIFT_PHOTOS.parcel_warehouse;
  return SHIFT_PHOTOS.hospitality_kitchen;
}
