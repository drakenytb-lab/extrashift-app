import React, { useEffect, useState } from 'react';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { HomeMockScreen } from './HomeMockScreen';
import { ScheduleScreen } from './ScheduleScreen';
import { ShiftsScreen } from './ShiftsScreen';
import type { MainTabParamList, ShiftsSegment } from '../navigation/types';

/** Worker home. Live board matches the approved mock. Find and booked stay reachable. */
export const ShiftsHomeScreen: React.FC = () => {
  const route = useRoute<RouteProp<MainTabParamList, 'Shifts'>>();
  const [segment, setSegment] = useState<ShiftsSegment>('live');

  useEffect(() => {
    if (route.params?.segment) setSegment(route.params.segment);
  }, [route.params?.segment]);

  if (segment === 'find') return <ShiftsScreen />;
  if (segment === 'booked') return <ScheduleScreen />;
  return <HomeMockScreen />;
};
