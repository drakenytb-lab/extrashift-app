import type { ImageSourcePropType } from 'react-native';
import type { SectorId, ShiftPhotoKey } from '../types';

/* eslint-disable @typescript-eslint/no-require-imports */
export const SHIFT_PHOTOS: Record<ShiftPhotoKey, ImageSourcePropType> = {
  delivery_bike: require('../../assets/shifts/delivery-bike.jpg'),
  parcel_warehouse: require('../../assets/shifts/parcel-warehouse.jpg'),
  ept_forklift: require('../../assets/shifts/ept-forklift.jpg'),
  warehouse_labeling: require('../../assets/shifts/warehouse-labeling.jpg'),
  fast_food: require('../../assets/shifts/fast-food.jpg'),
  barista: require('../../assets/shifts/barista.jpg'),
  hospitality_kitchen: require('../../assets/shifts/hospitality-kitchen.jpg'),
  bakery_food: require('../../assets/shifts/bakery-food.jpg'),
  delivery_van: require('../../assets/shifts/delivery-van.jpg'),
  grocery_picking: require('../../assets/shifts/grocery-picking.jpg'),
  cleaning: require('../../assets/shifts/cleaning.jpg'),
  engineering: require('../../assets/shifts/engineering.jpg'),
  retail: require('../../assets/shifts/retail.jpg'),
  events: require('../../assets/shifts/events.jpg'),
  catering: require('../../assets/shifts/catering.jpg'),
  hotel: require('../../assets/shifts/hotel.jpg'),
};
/* eslint-enable @typescript-eslint/no-require-imports */

export const SECTOR_DEFAULT_PHOTO: Record<SectorId, ShiftPhotoKey> = {
  logistics: 'parcel_warehouse',
  production: 'warehouse_labeling',
  food: 'bakery_food',
  cleaning: 'cleaning',
  hospitality: 'fast_food',
  engineering: 'engineering',
  transport: 'delivery_bike',
};
