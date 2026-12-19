import React, { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { formatTimestampTime } from '../i18n';
import { useApp } from '../state/AppContext';
import { BrandLogo } from '../components/home/BrandLogo';
import type { RootStackParamList } from '../navigation/types';
import { AppBackground, BackButton } from '../components/home/ScreenChrome';
import { useKeyboardInset } from '../utils/useKeyboardInset';
import { theme } from '../theme/tokens';

export const ChatDetailScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'ChatDetail'>>();
  const { state, t, sendChatMessage } = useApp();
  const [draft, setDraft] = useState('');
  const listRef = useRef<FlatList>(null);

  const thread = useMemo(
    () => state.threads.find((th) => th.id === route.params.threadId),
    [state.threads, route.params.threadId]
  );

  if (!thread) {
    return (
      <SafeAreaView style={styles.missing}>
        <Pressable onPress={() => navigation.goBack()}>
          <Text style={styles.backText}>{t.common.back}</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const companyName = /thuisbezorgd/i.test(thread.title)
    ? 'Thuisbezorgd.nl'
    : /postnl/i.test(thread.title)
      ? 'PostNL'
      : /mcdonald/i.test(thread.title)
        ? "McDonald's"
        : /starbucks/i.test(thread.title)
          ? 'Starbucks'
          : thread.title;
  const openCompany = () => navigation.navigate('CompanyPublic', { companyName });
  const keyboard = useKeyboardInset();

  const handleSend = () => {
    if (!draft.trim()) return;
    sendChatMessage(thread.id, draft);
    setDraft('');
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  };

  return (
    <View style={styles.root}>
      <AppBackground />
      <SafeAreaView edges={['top']} style={styles.header}>
        <View style={styles.headerRow}>
          <BackButton onPress={() => navigation.goBack()} />
          <Pressable onPress={openCompany}>
            <BrandLogo name={companyName} size={42} />
          </Pressable>
          <Pressable style={styles.headerInfo} onPress={openCompany}>
            <Text style={styles.title} numberOfLines={1}>
              {companyName}
            </Text>
            <Text style={styles.sub} numberOfLines={1}>
              {t.messages.onlineNow}
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>

      <View style={[styles.flex, { marginBottom: keyboard }]}>
        <FlatList
          ref={listRef}
          data={thread.messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesList}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          renderItem={({ item }) => {
            const isWorker = item.sender === 'worker';
            return (
              <View
                style={[
                  styles.bubbleWrap,
                  isWorker ? styles.bubbleWrapRight : styles.bubbleWrapLeft,
                ]}
              >
                <View
                  style={[
                    styles.bubble,
                    isWorker ? styles.bubbleWorker : styles.bubbleOther,
                  ]}
                >
                  <Text
                    style={[
                      styles.bubbleText,
                      isWorker ? styles.bubbleTextWorker : styles.bubbleTextOther,
                    ]}
                  >
                    {(item.localizedText ? item.localizedText[state.language === 'nl' ? 'nl' : 'en'] : item.text).replace(/\{name\}/g, (state.profile.fullName.trim().split(/\s+/)[0] || ''))}
                  </Text>
                  <Text
                    style={[
                      styles.bubbleTime,
                      isWorker ? styles.bubbleTimeWorker : styles.bubbleTimeOther,
                    ]}
                  >
                    {formatTimestampTime(item.timestamp, state.language)}
                  </Text>
                </View>
              </View>
            );
          }}
        />

        <SafeAreaView edges={['bottom']} style={styles.inputSafe}>
          <View style={styles.inputRow}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={t.messages.typePlaceholder}
              placeholderTextColor={theme.colors.inkMuted}
              style={styles.input}
              returnKeyType="send"
              onSubmitEditing={handleSend}
            />
            <Pressable
              onPress={handleSend}
              disabled={!draft.trim()}
              style={[styles.sendBtn, !draft.trim() && styles.sendBtnDisabled]}
            >
              <Ionicons name="send" size={18} color={theme.colors.white} />
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    color: theme.colors.primary,
    fontSize: 16,
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  header: {
    backgroundColor: 'transparent',
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
  headerInfo: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontFamily: 'Poppins_700Bold',
    color: theme.colors.ink,
  },
  sub: {
    fontSize: 12,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: theme.colors.primary,
  },
  flex: {
    flex: 1,
  },
  messagesList: {
    padding: 16,
    gap: 10,
  },
  bubbleWrap: {
    flexDirection: 'row',
  },
  bubbleWrapRight: {
    justifyContent: 'flex-end',
  },
  bubbleWrapLeft: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: 18,
    paddingHorizontal: 15,
    paddingVertical: 11,
  },
  bubbleWorker: {
    backgroundColor: theme.colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleOther: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderBottomLeftRadius: 4,
  },
  bubbleText: {
    fontSize: 14,
    lineHeight: 20,
  },
  bubbleTextWorker: {
    color: theme.colors.white,
  },
  bubbleTextOther: {
    color: theme.colors.ink,
  },
  bubbleTime: {
    fontSize: 10,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  bubbleTimeWorker: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  bubbleTimeOther: {
    color: theme.colors.inkMuted,
  },
  inputSafe: {
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: theme.colors.formSurface,
    borderWidth: 1,
    borderColor: theme.colors.inputBorder,
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 14,
    color: theme.colors.ink,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.45,
  },
});
