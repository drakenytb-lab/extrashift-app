import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppBackground, BackButton } from '../components/home/ScreenChrome';
import { BrandLogo } from '../components/home/BrandLogo';
import { SupportMark } from '../components/home/SupportMark';
import type { RootStackParamList } from '../navigation/types';
import {
  isOwnerEmail,
  loadMyConversations,
  type SupportConversation,
  type SupportLang,
} from '../support/supportApi';
import { useApp } from '../state/AppContext';

function companyOf(title: string): { company: string; rep: string } {
  if (/thuisbezorgd/i.test(title)) return { company: 'Thuisbezorgd.nl', rep: 'Sanne de Vries' };
  if (/postnl/i.test(title)) return { company: 'PostNL', rep: 'Mark Janssen' };
  if (/mcdonald/i.test(title)) return { company: "McDonald's", rep: 'Lisa Bakker' };
  return { company: title, rep: 'Company desk' };
}

export const MessagesScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { state, markThreadRead } = useApp();
  const [language, setLanguage] = useState<SupportLang>('en');
  const [conversations, setConversations] = useState<SupportConversation[]>([]);
  const email = state.sessionEmail || state.profile.email;
  const owner = isOwnerEmail(email);

  const refresh = useCallback(() => {
    loadMyConversations(email)
      .then(setConversations)
      .catch(() => {});
  }, [email]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  const companies = state.threads.filter((thread) => !thread.isSupport);

  return (
    <View style={styles.root}>
      <AppBackground />
      <SafeAreaView edges={['top']} style={styles.header}>
        <View style={styles.headerRow}>
          {navigation.canGoBack() ? <BackButton onPress={() => navigation.goBack()} /> : null}
          <SupportMark size={44} />
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Extra Shift Support</Text>
            <Text style={styles.sub}>Shifts, pay, contracts and your queue</Text>
          </View>
        </View>
        <View style={styles.langRow}>
          {(['en', 'nl'] as const).map((code) => (
            <Pressable key={code} onPress={() => setLanguage(code)} style={[styles.lang, language === code && styles.langOn]}>
              <Text style={[styles.langText, language === code && styles.langTextOn]}>{code === 'en' ? 'English' : 'Nederlands'}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable
          onPress={() => navigation.navigate('SupportChat', { conversationId: 'new', language })}
          style={styles.newBtn}
        >
          <Text style={styles.newBtnText}>New conversation</Text>
        </Pressable>
        {owner ? (
          <Pressable onPress={() => navigation.navigate('AdminInbox')} style={styles.adminBtn}>
            <Text style={styles.adminText}>Admin inbox</Text>
          </Pressable>
        ) : null}
      </SafeAreaView>
      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListFooterComponent={
          <View>
            {companies.length ? <Text style={styles.section}>Companies</Text> : null}
            {companies.map((thread) => {
              const meta = companyOf(thread.title);
              const last = thread.messages[thread.messages.length - 1];
              return (
                <Pressable
                  key={thread.id}
                  onPress={() => {
                    markThreadRead(thread.id);
                    navigation.navigate('ChatDetail', { threadId: thread.id });
                  }}
                  style={styles.card}
                >
                  <BrandLogo name={meta.company} size={46} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle} numberOfLines={1}>{meta.rep}</Text>
                    <Text style={styles.cardSub} numberOfLines={1}>{meta.company}</Text>
                    {last ? <Text style={styles.preview} numberOfLines={1}>{last.localizedText?.en || last.text}</Text> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        }
        renderItem={({ item }) => {
          const last = item.messages[item.messages.length - 1];
          return (
            <Pressable onPress={() => navigation.navigate('SupportChat', { conversationId: item.id, language: item.language })} style={styles.card}>
              <SupportMark size={46} />
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{item.kind === 'ai' ? 'AI Assistant' : 'Live Agent'}</Text>
                <Text style={styles.cardSub}>{item.language === 'nl' ? 'Nederlands' : 'English'}</Text>
                {last ? <Text style={styles.preview} numberOfLines={1}>{last.body}</Text> : <Text style={styles.preview}>No messages yet</Text>}
              </View>
            </Pressable>
          );
        }}
        ListEmptyComponent={companies.length ? <View /> : <Text style={styles.empty}>Start a new conversation with the AI assistant or a live agent.</Text>}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 8, gap: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontFamily: 'Poppins_700Bold', fontSize: 20, color: '#15131F' },
  sub: { fontFamily: 'Poppins_500Medium', fontSize: 12, color: '#8A8799' },
  langRow: { flexDirection: 'row', gap: 8 },
  lang: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16, backgroundColor: '#F4F0FE' },
  langOn: { backgroundColor: '#7C3AED' },
  langText: { fontFamily: 'Poppins_600SemiBold', fontSize: 13, color: '#5B21B6' },
  langTextOn: { color: '#fff' },
  newBtn: { backgroundColor: '#7C3AED', borderRadius: 16, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  newBtnText: { color: '#fff', fontFamily: 'Poppins_700Bold', fontSize: 15 },
  adminBtn: { alignSelf: 'flex-start' },
  adminText: { color: '#7C3AED', fontFamily: 'Poppins_600SemiBold', fontSize: 13 },
  list: { paddingHorizontal: 20, paddingBottom: 40, gap: 10 },
  section: { marginTop: 8, fontFamily: 'Poppins_700Bold', fontSize: 13, color: '#8A8799' },
  card: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: '#fff', borderRadius: 18, padding: 12, borderWidth: 1, borderColor: '#EFEBF8' },
  cardTitle: { fontFamily: 'Poppins_700Bold', fontSize: 15, color: '#15131F' },
  cardSub: { fontFamily: 'Poppins_500Medium', fontSize: 12, color: '#8A8799' },
  preview: { fontFamily: 'Poppins_400Regular', fontSize: 13, color: '#3A3748', marginTop: 2 },
  empty: { marginTop: 24, textAlign: 'center', color: '#8A8799', fontFamily: 'Poppins_500Medium' },
});
