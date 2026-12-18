import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppBackground, BackButton } from '../components/home/ScreenChrome';
import { BrandLogo } from '../components/home/BrandLogo';
import { AiAssistantMark, LiveAgentMark, SupportMark } from '../components/home/SupportMark';
import { LanguageButton } from '../components/LanguageButton';
import { LanguagePickerModal } from '../components/LanguagePickerModal';
import type { RootStackParamList } from '../navigation/types';
import {
  isOwnerEmail,
  loadMyConversations,
  openPinned,
  type SupportConversation,
  type SupportLang,
} from '../support/supportApi';
import { useApp } from '../state/AppContext';

function companyOf(title: string): { company: string; rep: string } {
  if (/thuisbezorgd/i.test(title)) return { company: 'Thuisbezorgd.nl', rep: 'Sanne de Vries' };
  if (/postnl/i.test(title)) return { company: 'PostNL', rep: 'Mark Janssen' };
  if (/mcdonald/i.test(title)) return { company: "McDonald's", rep: 'Lisa Bakker' };
  if (/starbucks/i.test(title)) return { company: 'Starbucks', rep: 'Noah Bakker' };
  return { company: title, rep: 'Company desk' };
}

export const MessagesScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { state, markThreadRead, setLanguage } = useApp();
  const [langOpen, setLangOpen] = useState(false);
  const [conversations, setConversations] = useState<SupportConversation[]>([]);
  const email = state.sessionEmail || state.profile.email;
  const language: SupportLang = state.language === 'nl' ? 'nl' : 'en';
  const owner = isOwnerEmail(email);
  const name = state.profile.fullName || 'Worker';

  const refresh = useCallback(() => {
    loadMyConversations(email).then(setConversations).catch(() => {});
  }, [email]);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  useEffect(() => { refresh(); }, [refresh]);

  const [askAgent, setAskAgent] = useState(false);
  const openKind = async (kind: 'ai' | 'agent') => {
    const conversation = await openPinned({ email, name, kind, language });
    navigation.navigate('SupportChat', { conversationId: conversation.id, language });
  };

  const companies = state.threads.filter((thread) => !thread.isSupport);
  const ai = conversations.find((item) => item.kind === 'ai');
  const agent = conversations.find((item) => item.kind === 'agent');

  return (
    <View style={styles.root}>
      <AppBackground />
      <SafeAreaView edges={['top']} style={styles.header}>
        <View style={styles.headerRow}>
          {navigation.canGoBack() ? <BackButton onPress={() => navigation.goBack()} /> : null}
          <SupportMark size={40} />
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>ES Support</Text>
          </View>
          <LanguageButton language={language === 'nl' ? 'nl' : 'en'} onPress={() => setLangOpen(true)} />
        </View>
        {owner ? (
          <Pressable onPress={() => navigation.navigate('AdminInbox')}>
            <Text style={styles.adminText}>Admin inbox</Text>
          </Pressable>
        ) : null}
      </SafeAreaView>
      <FlatList
        data={companies}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={{ gap: 10 }}>
            <PinnedRow
              mark={<AiAssistantMark />}
              title="AI Assistant"
              preview={ai?.messages[ai.messages.length - 1]?.body || 'Ask how shifts, pay and contracts work'}
              onPress={() => openKind('ai')}
            />
            <PinnedRow
              mark={<LiveAgentMark />}
              title="Live Agent"
              preview={agent?.messages[agent.messages.length - 1]?.body || 'A person, first come first served'}
              onPress={() => setAskAgent(true)}
            />
            {companies.length ? <Text style={styles.section}>Companies</Text> : null}
          </View>
        }
        renderItem={({ item }) => {
          const meta = companyOf(item.title);
          const last = item.messages[item.messages.length - 1];
          return (
            <Pressable
              onPress={() => {
                markThreadRead(item.id);
                navigation.navigate('ChatDetail', { threadId: item.id });
              }}
              style={styles.card}
            >
              <BrandLogo name={meta.company} size={46} />
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>{meta.company}</Text>
                {last ? <Text style={styles.preview}>{(last.localizedText?.[state.language === 'nl' ? 'nl' : 'en'] || last.text).replace(/\{name\}/g, name.split(/\s+/)[0] || '')}</Text> : null}
              </View>
            </Pressable>
          );
        }}
      />
      <View style={styles.bottom}>
        <Pressable onPress={() => navigation.navigate('SupportChat', { conversationId: 'new', language })}>
          <LinearGradient colors={['#7C3AED', '#A78BFA']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.newBtn}>
            <Text style={styles.newBtnText}>New conversation</Text>
          </LinearGradient>
        </Pressable>
      </View>
      <Modal visible={askAgent} transparent animationType="fade" onRequestClose={() => setAskAgent(false)}>
        <Pressable style={styles.langBack} onPress={() => setAskAgent(false)}>
          <View style={styles.langCard}>
            <Text style={styles.cardTitle}>{language === 'nl' ? 'Wil je met een medewerker praten?' : 'Do you want to talk to an agent?'}</Text>
            <Pressable onPress={() => { setAskAgent(false); void openKind('agent'); }} style={({ pressed }) => [styles.langRow, pressed && { opacity: 0.7 }]}>
              <Text style={styles.cardTitle}>{language === 'nl' ? 'Ja' : 'Yes'}</Text>
            </Pressable>
            <Pressable onPress={() => setAskAgent(false)} style={({ pressed }) => [styles.langRow, pressed && { opacity: 0.7 }]}>
              <Text style={styles.cardTitle}>{language === 'nl' ? 'Nee' : 'No'}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
      <LanguagePickerModal
        visible={langOpen}
        activeLanguage={state.language === 'nl' ? 'nl' : 'en'}
        title={language === 'nl' ? 'Taal' : 'Language'}
        onSelect={(code) => setLanguage(code)}
        onClose={() => setLangOpen(false)}
      />
    </View>
  );
};

function PinnedRow({ mark, title, preview, onPress }: { mark: React.ReactNode; title: string; preview: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.card}>
      {mark}
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.preview}>{preview}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 8, gap: 8 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontFamily: 'Poppins_700Bold', fontSize: 18, color: '#15131F' },
  adminText: { color: '#7C3AED', fontFamily: 'Poppins_600SemiBold', fontSize: 13 },
  list: { paddingHorizontal: 20, paddingBottom: 110, gap: 10 },
  section: { marginTop: 8, fontFamily: 'Poppins_700Bold', fontSize: 13, color: '#8A8799' },
  card: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: '#fff', borderRadius: 18, padding: 12, borderWidth: 1, borderColor: '#EFEBF8' },
  cardTitle: { fontFamily: 'Poppins_700Bold', fontSize: 15, color: '#15131F' },
  cardSub: { fontFamily: 'Poppins_500Medium', fontSize: 12, color: '#8A8799' },
  preview: { fontFamily: 'Poppins_400Regular', fontSize: 13, color: '#3A3748', marginTop: 2 },
  bottom: { position: 'absolute', left: 20, right: 20, bottom: 24 },
  newBtn: { minHeight: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', shadowColor: '#7C3AED', shadowOpacity: 0.28, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
  newBtnText: { color: '#fff', fontFamily: 'Poppins_700Bold', fontSize: 16 },
  langBack: { flex: 1, backgroundColor: 'rgba(21,19,31,0.35)', justifyContent: 'center', padding: 28 },
  langCard: { backgroundColor: '#fff', borderRadius: 18, padding: 8 },
  langRow: { flexDirection: 'row', justifyContent: 'space-between', padding: 14 },
});
