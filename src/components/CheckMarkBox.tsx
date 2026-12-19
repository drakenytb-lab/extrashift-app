import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

/** Purple rounded checkbox. Checked state always shows a white checkmark. */
export function CheckMarkBox({ checked, size = 22 }: { checked: boolean; size?: number }) {
  return (
    <View style={[styles.box, { width: size, height: size, borderRadius: Math.round(size * 0.32) }, checked && styles.on]}>
      {checked ? <Ionicons name="checkmark" size={Math.round(size * 0.72)} color="#FFFFFF" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 2,
    borderColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  on: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
});
