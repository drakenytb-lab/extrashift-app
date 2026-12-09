import React from 'react';
import {
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { brandConfig } from '../config/brand';
import { formatTimestampTime } from '../i18n';
import { useApp } from '../state/AppContext';
import { CompanyLogo } from '../components/CompanyLogo';
import { EmptyState } from '../components/EmptyState';
import type { RootStackParamList } from '../navigation/types';
import { theme } from '../theme/tokens';

export const MessagesScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { state, t, markThreadRead } = useApp();
  const showBack = navigation.canGoBack();

  const handleWhatsApp = () => {
    Linking.openURL(brandConfig.supportWhatsAppUrl).catch(() => {});
  };

  return (
    <View style={styles.root}>
      <SafeAreaView edges={['top']} style={styles.header}>
        <View style={styles.headerRow}>
          {showBack ? (
            <Pressable
              onPress={() => navigation.goBack()}
              style={styles.backBtn}
              hitSlop={8}
            >
              <Ionicons name="arrow-back" size={20} color={theme.colors.ink} />
            </Pressable>
          ) : null}
          <View style={styles.headerLeft}>
            <Text style={styles.screenTitle}>{t.messages.title}</Text>
            <Text style={styles.subtitle}>{t.messages.supportSubtitle}</Text>
          </View>
        </View>

        <Pressable onPress={handleWhatsApp} style={styles.waBanner}>
          <Ionicons name="logo-whatsapp" size={17} color={theme.colors.success} />
          <Text style={styles.waText}>{t.messages.whatsappQuick}</Text>
          <Ionicons name="open-outline" size={14} color={theme.colors.success} />
        </Pressable>
      </SafeAreaView>

      <FlatList
        data={state.threads}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const lastMsg = item.messages[item.messages.length - 1];
          return (
            <Pressable
              onPress={() => {
                markThreadRead(item.id);
                navigation.navigate('ChatDetail', { threadId: item.id });
              }}
              style={({ pressed }) => [
                styles.threadCard,
                item.isSupport && styles.supportCard,
                pressed && styles.threadPressed,
              ]}
            >
              <CompanyLogo
                name={item.title}
                initials={item.initials}
                color={item.accentColor}
                size={46}
                borderRadius={14}
                borderWidth={1}
                borderColor={theme.colors.border}
              />
              <View style={styles.threadBody}>
                <View style={styles.threadTop}>
                  <Text style={styles.threadTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  {lastMsg && (
                    <Text style={styles.timeText}>
                      {formatTimestampTime(lastMsg.timestamp, state.language)}
                    </Text>
                  )}
                </View>
                <Text style={styles.threadSub} numberOfLines={1}>
                  {item.subtitle[state.language]}
                </Text>
                {lastMsg && (
                  <Text style={styles.lastMsg} numberOfLines={1}>
                    {lastMsg.localizedText ? lastMsg.localizedText[state.language] : lastMsg.text}
                  </Text>
                )}
              </View>
              {item.unreadCount > 0 && (
                <View style={styles.unreadBadge}>
                  <Text style={styles.unreadText}>{item.unreadCount}</Text>
                </View>
              )}
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            icon="chatbubbles-outline"
            title={t.messages.noMessages}
            body={t.messages.onlineNow}
          />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  header: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.lg,
    paddingTop: 10,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerLeft: {
    flex: 1,
  },
  screenTitle: {
    fontSize: 24,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
    letterSpacing: -0.6,
  },
  subtitle: {
    fontSize: 12,
    color: theme.colors.inkSecondary,
    marginTop: 2,
  },
  waBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: theme.colors.successBg,
    borderWidth: 1,
    borderColor: theme.colors.successBorder,
    borderRadius: 14,
    paddingVertical: 10,
  },
  waText: {
    fontSize: 13,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.success,
  },
  listContent: {
    padding: theme.spacing.lg,
    gap: 12,
  },
  threadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 15,
    ...theme.shadow.card,
  },
  supportCard: {
    borderColor: theme.colors.primaryBorder,
    backgroundColor: theme.colors.surface,
  },
  threadPressed: {
    opacity: 0.92,
  },
  threadBody: {
    flex: 1,
  },
  threadTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  threadTitle: {
    flex: 1,
    fontSize: 15,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    color: theme.colors.ink,
  },
  timeText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.inkMuted,
  },
  threadSub: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_700Bold',
    color: theme.colors.primary,
    marginTop: 2,
  },
  lastMsg: {
    fontSize: 13,
    color: theme.colors.inkSecondary,
    marginTop: 3,
  },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadText: {
    color: theme.colors.white,
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
  },
});
