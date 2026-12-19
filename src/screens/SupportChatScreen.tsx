import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useKeyboardInset } from '../utils/useKeyboardInset';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppBackground, BackButton, ScreenHeader } from '../components/home/ScreenChrome';
import type { RootStackParamList } from '../navigation/types';
import {
  askAssistant,
  createConversation,
  loadAgentQueue,
  loadMyConversations,
  queuePosition,
  sendUserMessage,
  storeReply,
  subscribeSupport,
  type SupportConversation,
  type SupportKind,
  type SupportLang,
} from '../support/supportApi';
import { useApp } from '../state/AppContext';

export const SupportChatScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<RootStackParamList, 'SupportChat'>>();
  const { state } = useApp();
  const email = state.sessionEmail || state.profile.email;
  const [conversation, setConversation] = useState<SupportConversation | null>(null);
  const [draft, setDraft] = useState('');
  const [position, setPosition] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirmAgent, setConfirmAgent] = useState(false);
  const [composing, setComposing] = useState(false);
  const language: SupportLang = state.language === 'nl' ? 'nl' : 'en';
  const keyboard = useKeyboardInset();

  const refresh = async (id: string) => {
    const list = await loadMyConversations(email);
    const found = list.find((item) => item.id === id) || null;
    setConversation(found);
    if (found?.kind === 'agent') {
      const queue = await loadAgentQueue();
      setPosition(queuePosition(queue, found.id));
    }
  };

  useEffect(() => {
    if (route.params.conversationId === 'new' || route.params.conversationId === 'shot') return;
    refresh(route.params.conversationId).catch(() => {});
    return subscribeSupport(() => {
      refresh(route.params.conversationId).catch(() => {});
    });
  }, [route.params.conversationId, email]);

  const begin = async (kind: SupportKind) => {
    setBusy(true);
    try {
      const created = await createConversation({
        email,
        name: state.profile.fullName || 'Worker',
        kind,
        language,
      });
      navigation.replace('SupportChat', { conversationId: created.id, language });
    } finally {
      setBusy(false);
    }
  };

  const send = async () => {
    const text = draft.trim();
    if (!text || !conversation || busy) return;
    setDraft('');
    setBusy(true);
    try {
      await sendUserMessage(conversation, text);
      if (conversation.kind === 'ai') {
        const reply = await askAssistant(text, conversation.language);
        await storeReply(conversation, 'ai', reply);
      }
      await refresh(conversation.id);
    } finally {
      setBusy(false);
    }
  };

  if (route.params.conversationId === 'shot') {
    return (
      <View style={styles.root}>
        <AppBackground />
        <ScreenHeader title={language === 'nl' ? 'AI-assistent' : 'AI Assistant'} onBack={() => navigation.goBack()} />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.thread}>
          <View style={[styles.bubble, styles.theirs]}>
            <Text style={styles.bubbleText}>{language === 'nl' ? 'Waar kan ik je mee helpen?' : 'How can I help with your shift?'}</Text>
          </View>
        </ScrollView>
        <View style={[styles.composer, { marginBottom: keyboard }]}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={language === 'nl' ? 'Schrijf een bericht' : 'Write a message'}
            placeholderTextColor="#8A8799"
            style={styles.input}
            keyboardType="default"
            inputMode="text"
          />
          <Pressable onPress={() => setDraft('')} style={styles.send}>
            <Text style={styles.sendText}>{language === 'nl' ? 'Stuur' : 'Send'}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (route.params.conversationId === 'new') {
    return (
      <View style={styles.root}>
        <AppBackground />
        <ScreenHeader title="New conversation" onBack={() => navigation.goBack()} />
        <View style={styles.pick}>
          <Text style={styles.lead}>
            {language === 'nl' ? 'Kies wie je wilt spreken.' : 'Choose who you want to talk to.'}
          </Text>
          <Pressable disabled={busy} onPress={() => begin('ai')} style={({ pressed }) => [styles.choice, pressed && styles.pressed]}>
            <Text style={styles.choiceTitle}>AI Assistant</Text>
            <Text style={styles.choiceBody}>
              Knows how shifts, pay, the 90% wage advance, contracts, BSN, cancellations and the employer of record work. English by default, Dutch when you write Dutch.
            </Text>
          </Pressable>
          <Pressable disabled={busy} onPress={() => setConfirmAgent(true)} style={({ pressed }) => [styles.choice, pressed && styles.pressed]}>
            <Text style={styles.choiceTitle}>Live Agent</Text>
            <Text style={styles.choiceBody}>A real person, first come first served. You always see your place in the queue.</Text>
          </Pressable>
          {confirmAgent ? (
            <View style={styles.confirm}>
              <Text style={styles.choiceTitle}>{language === 'nl' ? 'Wil je met een medewerker praten?' : 'Do you want to talk to an agent?'}</Text>
              <Pressable onPress={() => { setConfirmAgent(false); void begin('agent'); }} style={({ pressed }) => [styles.send, pressed && styles.pressed]}>
                <Text style={styles.sendText}>{language === 'nl' ? 'Ja' : 'Yes'}</Text>
              </Pressable>
              <Pressable onPress={() => setConfirmAgent(false)} style={({ pressed }) => [styles.choice, pressed && styles.pressed]}>
                <Text style={styles.choiceTitle}>{language === 'nl' ? 'Nee' : 'No'}</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </View>
    );
  }

  if (!conversation) {
    return (
      <View style={styles.root}>
        <AppBackground />
        <ScreenHeader title="Conversation" onBack={() => navigation.goBack()} />
        <Text style={styles.lead}>Loading the conversation.</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <AppBackground />
      <ScreenHeader
        title={conversation.kind === 'ai' ? 'AI Assistant' : 'Live Agent'}
        onBack={() => navigation.goBack()}
      />
      {conversation.kind === 'agent' && composing ? (
        <Text style={styles.quiet}>
          {language === 'nl' ? `Wachtplaats ${position}. We antwoorden zodra iemand vrij is.` : `Queue place ${position}. We reply when someone is free.`}
        </Text>
      ) : null}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.thread} keyboardShouldPersistTaps="handled">
        {conversation.messages.map((message) => (
          <View key={message.id} style={[styles.bubble, message.sender === 'user' ? styles.mine : styles.theirs]}>
            <Text style={[styles.bubbleText, message.sender === 'user' && styles.mineText]}>{message.body}</Text>
          </View>
        ))}
      </ScrollView>
      {conversation.kind === 'agent' && !composing ? (
        <View style={styles.offline}>
          <Text style={styles.quiet}>{language === 'nl' ? 'Er is nu niemand online.' : 'No one is online right now.'}</Text>
          <Pressable onPress={() => navigation.goBack()} style={({ pressed }) => [styles.choice, pressed && styles.pressed]}>
            <Text style={styles.choiceTitle}>{language === 'nl' ? 'Kom later terug' : 'Come back later'}</Text>
          </Pressable>
          <Pressable
            onPress={() => setComposing(true)}
            style={({ pressed }) => [styles.send, pressed && styles.pressed]}
          >
            <Text style={styles.sendText}>{language === 'nl' ? 'Stuur een bericht' : 'Send a message'}</Text>
          </Pressable>
        </View>
      ) : (
      <View style={[styles.composer, { marginBottom: keyboard }]}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder={language === 'nl' ? 'Schrijf een bericht' : 'Write a message'}
          placeholderTextColor="#8A8799"
          style={styles.input}
          keyboardType="default"
          inputMode="text"
          autoCapitalize="sentences"
          autoCorrect
          autoFocus={conversation.kind === 'agent'}
        />
        <Pressable onPress={send} style={({ pressed }) => [styles.send, pressed && styles.pressed]}>
          <Text style={styles.sendText}>{language === 'nl' ? 'Stuur' : 'Send'}</Text>
        </Pressable>
      </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  pick: { padding: 20, gap: 12 },
  lead: { fontFamily: 'Poppins_500Medium', fontSize: 14, color: '#3A3748' },
  choice: { backgroundColor: '#fff', borderRadius: 18, padding: 16, borderWidth: 1, borderColor: '#EFEBF8', gap: 6 },
  choiceTitle: { fontFamily: 'Poppins_700Bold', fontSize: 16, color: '#15131F' },
  choiceBody: { fontFamily: 'Poppins_400Regular', fontSize: 13, lineHeight: 19, color: '#3A3748' },
  quiet: { fontFamily: 'Poppins_400Regular', fontSize: 12, color: '#8A8799', textAlign: 'center', marginHorizontal: 20, marginBottom: 8 },
  offline: { paddingHorizontal: 20, paddingBottom: 24, gap: 8 },
  confirm: { paddingHorizontal: 20, gap: 8 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.98 }] },
  thread: { padding: 20, gap: 8 },
  bubble: { maxWidth: '86%', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10 },
  mine: { alignSelf: 'flex-end', backgroundColor: '#7C3AED' },
  theirs: { alignSelf: 'flex-start', backgroundColor: '#fff', borderWidth: 1, borderColor: '#EFEBF8' },
  bubbleText: { fontFamily: 'Poppins_500Medium', fontSize: 14, color: '#15131F' },
  mineText: { color: '#fff' },
  composer: { flexDirection: 'row', gap: 8, padding: 16, paddingBottom: 28 },
  input: { flex: 1, backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: '#E4DCF5', paddingHorizontal: 12, minHeight: 46, fontFamily: 'Poppins_500Medium' },
  send: { backgroundColor: '#7C3AED', borderRadius: 14, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  sendText: { color: '#fff', fontFamily: 'Poppins_700Bold' },
});
