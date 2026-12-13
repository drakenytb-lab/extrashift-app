import React, { useEffect, useRef, useState } from 'react';
import { Image, PanResponder, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { JOB_CATEGORIES } from './jobCategories';
import { open9292 } from './placeLinks';

export type PlaceHit = { name: string; lat: number; lng: number };

function Tile({ lat, lng }: { lat: number; lng: number }) {
  const zoom = 12;
  const n = 2 ** zoom;
  const x = Math.floor(((lng + 180) / 360) * n);
  const rad = (lat * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n);
  return (
    <Image
      source={{ uri: `https://tile.openstreetmap.org/${zoom}/${x}/${y}.png` }}
      style={styles.map}
    />
  );
}

function Track({
  value,
  min,
  max,
  step,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (next: number) => void;
}) {
  const [width, setWidth] = useState(260);
  const widthRef = useRef(260);
  const snap = (pageRatio: number) => {
    const raw = min + Math.max(0, Math.min(1, pageRatio)) * (max - min);
    const steps = Math.round((raw - min) / step);
    const next = Math.min(max, Math.max(min, min + steps * step));
    onChange(Number(next.toFixed(step < 1 ? 1 : 2)));
  };
  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (event) => snap((event.nativeEvent.locationX) / widthRef.current),
      onPanResponderMove: (event) => snap(event.nativeEvent.locationX / widthRef.current),
    })
  ).current;
  const ratio = (value - min) / (max - min);
  return (
    <View
      style={styles.track}
      onLayout={(event) => {
        const next = event.nativeEvent.layout.width;
        widthRef.current = next;
        setWidth(next);
      }}
      {...responder.panHandlers}
    >
      <View style={[styles.trackFill, { width: Math.max(12, ratio * width) }]} />
      <View style={[styles.thumb, { left: Math.max(0, ratio * width - 12) }]} />
    </View>
  );
}

export function LocationFinder({
  place,
  radius,
  onPlace,
  onRadius,
  onApply,
}: {
  place: PlaceHit;
  radius: number;
  onPlace: (place: PlaceHit) => void;
  onRadius: (km: number) => void;
  onApply: () => void;
}) {
  const [query, setQuery] = useState(place.name);
  const [hits, setHits] = useState<PlaceHit[]>([]);

  useEffect(() => {
    const text = query.trim();
    if (text.length < 2) {
      setHits([]);
      return;
    }
    const handle = setTimeout(() => {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=nl&limit=6&q=${encodeURIComponent(text)}`;
      fetch(url, { headers: { Accept: 'application/json', 'User-Agent': 'ExtraShift/1.0 (location search)' } })
        .then((response) => response.json())
        .then((rows: Array<{ display_name?: string; lat?: string; lon?: string }>) => {
          setHits(
            (rows || [])
              .map((row) => ({
                name: (row.display_name || '').split(',').slice(0, 2).join(',').trim(),
                lat: Number(row.lat),
                lng: Number(row.lon),
              }))
              .filter((row) => row.name && Number.isFinite(row.lat))
          );
        })
        .catch(() => setHits([]));
    }, 350);
    return () => clearTimeout(handle);
  }, [query]);

  return (
    <View style={{ gap: 10 }}>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Search any place in the Netherlands"
        placeholderTextColor="#8A8799"
        style={styles.search}
      />
      <Tile lat={place.lat} lng={place.lng} />
      <Text style={styles.mapNote}>© OpenStreetMap</Text>
      {hits.map((hit) => (
        <Pressable
          key={`${hit.lat}-${hit.lng}`}
          onPress={() => {
            onPlace(hit);
            setQuery(hit.name);
            setHits([]);
          }}
          style={styles.hit}
        >
          <Text style={styles.hitText}>{hit.name}</Text>
        </Pressable>
      ))}
      <Text style={styles.label}>Distance · {radius.toFixed(1).replace('.', ',')} km</Text>
      <Track value={radius} min={0.1} max={350} step={0.1} onChange={onRadius} />
      <Pressable onPress={onApply} style={styles.apply}>
        <Text style={styles.applyText}>Apply location</Text>
      </Pressable>
    </View>
  );
}

export function FilterPanel({
  minRate,
  maxRate,
  onMinRate,
  travel,
  onTravel,
  address,
  categories,
  onToggle,
  sort,
  onSort,
}: {
  minRate: number;
  maxRate: number;
  onMinRate: (value: number) => void;
  travel: 'any' | 'walk' | 'bike' | 'car' | '9292';
  onTravel: (value: 'any' | 'walk' | 'bike' | 'car' | '9292') => void;
  address?: string;
  categories: string[];
  onToggle: (id: string) => void;
  sort: 'recommended' | 'pay' | 'distance' | 'start';
  onSort: (value: 'recommended' | 'pay' | 'distance' | 'start') => void;
}) {
  return (
    <ScrollView style={{ maxHeight: 460 }} showsVerticalScrollIndicator={false}>
      <Text style={styles.label}>Minimum rate · €{minRate.toFixed(2).replace('.', ',')}</Text>
      <Track value={minRate} min={14.99} max={Math.max(14.99, maxRate)} step={0.01} onChange={onMinRate} />
      <Text style={styles.label}>Travel</Text>
      <View style={styles.wrap}>
        {([
          ['any', 'Any'],
          ['walk', 'Walk'],
          ['bike', 'Bike'],
          ['car', 'Car'],
          ['9292', '9292'],
        ] as const).map(([key, label]) => (
          <Pressable
            key={key}
            onPress={() => {
              onTravel(key);
              if (key === '9292' && address) open9292(address);
            }}
            style={[styles.chip, travel === key && styles.chipOn]}
          >
            <Text style={[styles.chipText, travel === key && styles.chipTextOn]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.label}>Categories</Text>
      <View style={styles.wrap}>
        {JOB_CATEGORIES.map((item) => {
          const on = categories.includes(item.id);
          return (
            <Pressable key={item.id} onPress={() => onToggle(item.id)} style={[styles.chip, on && styles.chipOn]}>
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{item.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.label}>Sort</Text>
      <View style={styles.wrap}>
        {([
          ['recommended', 'For you'],
          ['pay', 'Pay'],
          ['distance', 'Closest'],
          ['start', 'Start'],
        ] as const).map(([key, label]) => (
          <Pressable key={key} onPress={() => onSort(key)} style={[styles.chip, sort === key && styles.chipOn]}>
            <Text style={[styles.chipText, sort === key && styles.chipTextOn]}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  search: { backgroundColor: '#F7F5FB', borderRadius: 14, paddingHorizontal: 14, minHeight: 46, fontFamily: 'Poppins_500Medium', color: '#15131F' },
  map: { height: 140, width: '100%', borderRadius: 16, backgroundColor: '#E7F0E4' },
  mapNote: { fontFamily: 'Poppins_400Regular', fontSize: 10, color: '#8A8799', marginTop: -6 },
  hit: { paddingVertical: 8 },
  hitText: { fontFamily: 'Poppins_600SemiBold', color: '#15131F' },
  label: { marginTop: 8, fontFamily: 'Poppins_700Bold', fontSize: 13, color: '#15131F' },
  track: { height: 36, justifyContent: 'center' },
  trackFill: { position: 'absolute', left: 0, height: 6, borderRadius: 3, backgroundColor: '#7C3AED' },
  thumb: { position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: '#fff', borderWidth: 3, borderColor: '#7C3AED' },
  apply: {
    marginTop: 8,
    backgroundColor: '#7C3AED',
    borderRadius: 16,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7C3AED',
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  applyText: { color: '#fff', fontFamily: 'Poppins_700Bold', fontSize: 16 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, backgroundColor: '#F4F0FE' },
  chipOn: { backgroundColor: '#7C3AED' },
  chipText: { fontFamily: 'Poppins_600SemiBold', fontSize: 12.5, color: '#5B21B6' },
  chipTextOn: { color: '#fff' },
});
