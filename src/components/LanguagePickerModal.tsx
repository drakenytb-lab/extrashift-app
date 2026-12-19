import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LANGUAGES } from '../i18n';
import { theme } from '../theme/tokens';
import type { LanguageCode } from '../types';
import { hapticSelection } from '../utils/haptics';

interface LanguagePickerModalProps {
  visible: boolean;
  activeLanguage: LanguageCode;
  title: string;
  onSelect: (code: LanguageCode) => void;
  onClose: () => void;
}

export const LanguagePickerModal: React.FC<LanguagePickerModalProps> = ({
  visible,
  activeLanguage,
  title,
  onSelect,
  onClose,
}) => {
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color={theme.colors.ink} />
            </Pressable>
          </View>

          <View style={styles.list}>
            {LANGUAGES.map((lang) => {
              const selected = lang.code === activeLanguage;
              return (
                <Pressable
                  key={lang.code}
                  onPress={() => {
                    hapticSelection();
                    onSelect(lang.code);
                    onClose();
                  }}
                  style={[styles.row, selected && styles.rowActive]}
                  testID={`lang-${lang.code}`}
                  accessibilityRole="button"
                  accessibilityLabel={lang.nativeName}
                >
                  <Text style={styles.flag}>{lang.flag}</Text>
                  <Text style={[styles.nativeName, selected && styles.nativeNameActive]}>
                    {lang.nativeName}
                  </Text>
                  <View style={[styles.codePill, selected && styles.codePillActive]}>
                    <Text style={[styles.codeText, selected && styles.codeTextActive]}>
                      {lang.shortCode}
                    </Text>
                  </View>
                  <View style={[styles.mark, selected && styles.markOn]} />
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.48)',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    paddingHorizontal: 2,
  },
  title: {
    fontSize: 18,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.formSurface,
    gap: 10,
  },
  rowActive: {
    backgroundColor: theme.colors.secondarySurface,
    borderColor: theme.colors.primary,
  },
  flag: {
    fontSize: 20,
  },
  nativeName: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.ink,
  },
  nativeNameActive: {
    color: theme.colors.primaryDark,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
  codePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  codePillActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  codeText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.inkSecondary,
  },
  codeTextActive: {
    color: theme.colors.white,
  },
  mark: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#D9D3E8',
    backgroundColor: '#fff',
  },
  markOn: {
    borderColor: '#7C3AED',
    backgroundColor: '#7C3AED',
  },
});
