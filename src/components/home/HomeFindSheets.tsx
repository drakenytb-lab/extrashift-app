import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import { JOB_CATEGORIES } from './jobCategories';
import { open9292 } from './placeLinks';

export type PlaceHit = { name: string; lat: number; lng: number };

function money(value: number): string {
  return `€${value.toFixed(2).replace('.', ',')}`;
}

function FullSlider({
  value,
  min,
  max,
  step,
  format,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
  onChange: (next: number) => void;
}) {
  const [live, setLive] = useState(value);
  useEffect(() => setLive(value), [value]);
  return (
    <View style={styles.sliderBlock}>
      <Text style={styles.bubble}>{format(live)}</Text>
      <Slider
        style={{ width: '100%', height: 40 }}
        minimumValue={min}
        maximumValue={max}
        step={step}
        value={live}
        onValueChange={setLive}
        onSlidingComplete={onChange}
        minimumTrackTintColor="#7C3AED"
        maximumTrackTintColor="#E7E1F5"
        thumbTintColor="#7C3AED"
      />
      <View style={styles.endLabels}>
        <Text style={styles.endLabel}>{format(min)}</Text>
        <Text style={styles.endLabel}>{format(max)}</Text>
      </View>
    </View>
  );
}

function Section({ icon, title, extra, children }: { icon: keyof typeof Ionicons.glyphMap; title: string; extra?: React.ReactNode; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHead}>
        <Ionicons name={icon} size={16} color="#7C3AED" />
        <Text style={styles.sectionTitle}>{title}</Text>
        {extra}
      </View>
      {children}
    </View>
  );
}

function Chip({ label, on, icon, onPress }: { label: string; on: boolean; icon?: React.ReactNode; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, on ? styles.chipOn : styles.chipOff]}>
      {on ? <Ionicons name="checkmark" size={13} color="#fff" /> : null}
      {icon}
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

function MapTile({ lat, lng }: { lat: number; lng: number }) {
  const zoom = 12;
  const n = 2 ** zoom;
  const x = Math.floor(((lng + 180) / 360) * n);
  const rad = (lat * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n);
  return <Image source={{ uri: `https://tile.openstreetmap.org/${zoom}/${x}/${y}.png` }} style={styles.map} />;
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
  const [query, setQuery] = useState('');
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
                name: (row.display_name || '').split(',').slice(0, 2).join(', ').trim(),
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
    <View style={{ gap: 12 }}>
      <View style={styles.searchRow}>
        <Ionicons name="search" size={18} color="#7C3AED" />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search any place in the Netherlands"
          placeholderTextColor="#8A8799"
          style={styles.search}
        />
      </View>
      <View style={styles.mapCard}>
        <MapTile lat={place.lat} lng={place.lng} />
        <View style={styles.mapPin} />
        <Text style={styles.mapCaption} numberOfLines={1}>{place.name}</Text>
      </View>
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
          <Ionicons name="location" size={16} color="#7C3AED" />
          <Text style={styles.hitText}>{hit.name}</Text>
        </Pressable>
      ))}
      <Section icon="resize-outline" title="Distance">
        <FullSlider
          value={radius}
          min={0.1}
          max={350}
          step={0.1}
          format={(item) => `${item.toFixed(1).replace('.', ',')} km`}
          onChange={onRadius}
        />
      </Section>
      <Pressable onPress={onApply} style={styles.apply} testID="apply-location" accessibilityRole="button" accessibilityLabel="Apply location">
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
  const ceiling = Math.max(minRate + 0.5, maxRate);
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const popular = ['unskilled', 'logistics', 'hospitality', 'retail', 'cleaning', 'driving', 'kitchen', 'construction'];
  const searching = query.trim().length > 0;
  const shown = JOB_CATEGORIES.filter((item) => item.label.toLowerCase().includes(query.trim().toLowerCase()))
    .filter((item) => searching || showAll || popular.includes(item.id) || categories.includes(item.id));
  const hidden = JOB_CATEGORIES.length - JOB_CATEGORIES.filter((item) => popular.includes(item.id)).length;
  return (
    <View style={{ gap: 12, paddingBottom: 12 }}>
      <Section icon="cash-outline" title="Minimum rate">
        <FullSlider value={minRate} min={14.99} max={ceiling} step={0.01} format={money} onChange={onMinRate} />
      </Section>
      <Section icon="navigate-outline" title="Travel">
        <View style={styles.wrap}>
          <Chip label="Any" on={travel === 'any'} onPress={() => onTravel('any')} />
          <Chip label="Walk" on={travel === 'walk'} icon={<Ionicons name="walk" size={14} color={travel === 'walk' ? '#fff' : '#5B21B6'} />} onPress={() => onTravel('walk')} />
          <Chip label="Bike" on={travel === 'bike'} icon={<Ionicons name="bicycle" size={14} color={travel === 'bike' ? '#fff' : '#5B21B6'} />} onPress={() => onTravel('bike')} />
          <Chip label="Car" on={travel === 'car'} icon={<Ionicons name="car" size={14} color={travel === 'car' ? '#fff' : '#5B21B6'} />} onPress={() => onTravel('car')} />
          <Chip
            label="9292"
            on={travel === '9292'}
            icon={<Ionicons name="train" size={14} color={travel === '9292' ? '#fff' : '#5B21B6'} />}
            onPress={() => {
              onTravel('9292');
              if (address) open9292(address);
            }}
          />
        </View>
      </Section>
      <Section icon="grid-outline" title="Categories" extra={!searching && !showAll ? (
        <Pressable onPress={() => setShowAll(true)} style={styles.moreChip}>
          <Text style={styles.moreChipText}>{`+${hidden}`}</Text>
        </Pressable>
      ) : null}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search, for example AI work or moving"
          placeholderTextColor="#8A8799"
          style={styles.catSearch}
        />
        <View style={styles.wrap}>
          {shown.map((item) => (
            <Chip key={item.id} label={item.label} on={categories.includes(item.id)} onPress={() => onToggle(item.id)} />
          ))}
        </View>
      </Section>
      <Section icon="swap-vertical-outline" title="Sort">
        <View style={styles.wrap}>
          {([
            ['recommended', 'For you'],
            ['pay', 'Pay'],
            ['distance', 'Closest'],
            ['start', 'Start'],
          ] as const).map(([key, label]) => (
            <Chip key={key} label={label} on={sort === key} onPress={() => onSort(key)} />
          ))}
        </View>
      </Section>
    </View>
  );
}

const styles = StyleSheet.create({
  sliderBlock: { marginTop: 4 },
  bubble: { alignSelf: 'center', fontFamily: 'Poppins_700Bold', fontSize: 22, color: '#15131F', marginBottom: 8 },
  trackHit: { height: 36, justifyContent: 'center' },
  trackBg: { height: 8, borderRadius: 4, backgroundColor: '#E7E1F5' },
  trackFill: { position: 'absolute', left: 0, height: 8, borderRadius: 4, backgroundColor: '#7C3AED' },
  thumb: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    borderCurve: 'continuous',
    backgroundColor: '#fff',
    borderWidth: 3,
    borderColor: '#7C3AED',
  },
  endLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  endLabel: { fontFamily: 'Poppins_500Medium', fontSize: 12, color: '#8A8799' },
  section: { backgroundColor: '#fff', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#EFEBF8' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  sectionTitle: { flex: 1, fontFamily: 'Poppins_700Bold', fontSize: 15, color: '#15131F' },
  moreChip: { backgroundColor: '#F4F0FE', borderRadius: 16,
    borderCurve: 'continuous', paddingHorizontal: 10, paddingVertical: 4 },
  moreChipText: { fontFamily: 'Poppins_700Bold', fontSize: 13, color: '#5B21B6' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14 },
  chipOn: { backgroundColor: '#7C3AED' },
  chipOff: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#D9D0EE' },
  chipText: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, color: '#5B21B6' },
  chipTextOn: { color: '#fff' },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1, borderColor: '#E4D8FF', paddingHorizontal: 12, minHeight: 50 },
  search: { flex: 1, fontFamily: 'Poppins_500Medium', fontSize: 15, color: '#15131F' },
  catSearch: { backgroundColor: '#F7F5FB', borderRadius: 12, paddingHorizontal: 12, minHeight: 42, marginBottom: 10, fontFamily: 'Poppins_500Medium', color: '#15131F' },
  mapCard: { height: 160, borderRadius: 18, overflow: 'hidden', backgroundColor: '#E7F0E4' },
  map: { width: '100%', height: '100%' },
  mapPin: { position: 'absolute', left: '50%', top: '46%', width: 16, height: 16, marginLeft: -8, marginTop: -8, borderRadius: 8, backgroundColor: '#7C3AED', borderWidth: 3, borderColor: '#fff' },
  mapCaption: { position: 'absolute', left: 10, right: 10, bottom: 10, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, fontFamily: 'Poppins_600SemiBold', color: '#15131F', overflow: 'hidden' },
  hit: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 12, padding: 12 },
  hitText: { flex: 1, fontFamily: 'Poppins_600SemiBold', color: '#15131F' },
  apply: { backgroundColor: '#7C3AED', borderRadius: 16, minHeight: 52, alignItems: 'center', justifyContent: 'center' },
  applyText: { color: '#fff', fontFamily: 'Poppins_700Bold', fontSize: 16 },
});
