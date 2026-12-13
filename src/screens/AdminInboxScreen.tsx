import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { AppBackground, ScreenHeader } from '../components/home/ScreenChrome';
import {
  isOwnerEmail,
  loadAgentQueue,
  storeReply,
  subscribeSupport,
  type SupportConversation,
} from '../support/supportApi';
import { useApp } from '../state/AppContext';

export const AdminInboxScreen: React.FC = () => {
  const navigation = useNavigation();
  const { state } = useApp();
  const owner = isOwnerEmail(state.sessionEmail || state.profile.email);
  const [queue, setQueue] = useState<SupportConversation[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  const refresh = useCallback(() => {
    loadAgentQueue().then(setQueue).catch(() => {});
  }, []);

  useEffect(() => {
    refresh();
    return subscribeSupport(refresh);
  }, [refresh]);

  if (!owner) {
    return (
      <View style={styles.root}>
        <AppBackground />
        <ScreenHeader title="Admin inbox" onBack={() => navigation.goBack()} />
        <Text style={styles.denied}>This inbox is only for the owner account.</Text>
      </View>
    );
  }

  const active = queue.find((item) => item.id === openId) || null;

  return (
    <View style={styles.root}>
      <AppBackground />
      <ScreenHeader title="Admin inbox" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.list}>
        <Text style={styles.lead}>Live agent queue, first come first served.</Text>
        {queue.length === 0 ? <Text style={styles.empty}>The queue is empty.</Text> : null}
        {queue.map((item, index) => (
          <Pressable key={item.id} onPress={() => setOpenId(item.id)} style={styles.card}>
            <Text style={styles.pos}>#{index + 1}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.userName || item.userEmail || 'Worker'}</Text>
              <Text style={styles.preview} numberOfLines={2}>
                {item.messages[item.messages.length - 1]?.body || 'Waiting'}
              </Text>
            </View>
          </Pressable>
        ))}
        {active ? (
          <View style={styles.replyBox}>
            {active.messages.map((message) => (
              <Text key={message.id} style={styles.line}>
                {message.sender === 'user' ? 'Worker' : 'You'}: {message.body}
              </Text>
            ))}
            <TextInput value={draft} onChangeText={setDraft} placeholder="Reply" placeholderTextColor="#8A8799" style={styles.input} />
            <Pressable
              onPress={async () => {
                const text = draft.trim();
                if (!text) return;
                setDraft('');
                await storeReply(active, 'agent', text);
                refresh();
              }}
              style={styles.send}
            >
              <Text style={styles.sendText}>Send reply</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  denied: { margin: 20, fontFamily: 'Poppins_500Medium', color: '#3A3748' },
  list: { padding: 20, gap: 10 },
  lead: { fontFamily: 'Poppins_500Medium', color: '#8A8799' },
  empty: { fontFamily: 'Poppins_500Medium', color: '#8A8799' },
  card: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: '#fff', borderRadius: 16, padding: 12, borderWidth: 1, borderColor: '#EFEBF8' },
  pos: { fontFamily: 'Poppins_700Bold', color: '#7C3AED', fontSize: 16 },
  name: { fontFamily: 'Poppins_700Bold', color: '#15131F' },
  preview: { fontFamily: 'Poppins_400Regular', color: '#3A3748', marginTop: 2 },
  replyBox: { backgroundColor: '#fff', borderRadius: 16, padding: 12, gap: 8 },
  line: { fontFamily: 'Poppins_400Regular', color: '#15131F' },
  input: { backgroundColor: '#F7F5FB', borderRadius: 12, paddingHorizontal: 12, minHeight: 44, fontFamily: 'Poppins_500Medium' },
  send: { backgroundColor: '#7C3AED', borderRadius: 12, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  sendText: { color: '#fff', fontFamily: 'Poppins_700Bold' },
});
