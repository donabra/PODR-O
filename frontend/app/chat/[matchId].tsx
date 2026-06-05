import { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, TextInput, Pressable, FlatList, KeyboardAvoidingView, Platform, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { api, getToken, wsUrl } from "@/src/api/client";
import { useAuth } from "@/src/contexts/AuthContext";
import { theme } from "@/src/theme";

export default function ChatScreen() {
  const { user } = useAuth();
  const { matchId, name, photo } = useLocalSearchParams<{ matchId: string; name?: string; photo?: string }>();
  const router = useRouter();
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const wsRef = useRef<WebSocket | null>(null);
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const msgs = await api.messages(matchId);
        if (mounted) setMessages(msgs);
      } catch {}
      setLoading(false);
      // Open WS
      const token = await getToken();
      if (!token) return;
      const ws = new WebSocket(wsUrl(matchId, token));
      ws.onmessage = (ev) => {
        try {
          const data = JSON.parse(ev.data);
          setMessages((prev) => prev.some(m => m.message_id === data.message_id) ? prev : [...prev, data]);
        } catch {}
      };
      ws.onerror = (e) => console.warn("ws err", e);
      wsRef.current = ws;
    })();
    return () => { mounted = false; wsRef.current?.close(); };
  }, [matchId]);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
    }
  }, [messages.length]);

  const send = async () => {
    const t = text.trim();
    if (!t) return;
    setText("");
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ text: t }));
    } else {
      try {
        const msg = await api.sendMessage(matchId, t);
        setMessages((p) => [...p, msg]);
      } catch (e) { console.warn(e); }
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]} testID="chat-screen">
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12} testID="chat-back-button">
          <Feather name="arrow-left" size={22} color={theme.color.onSurface} />
        </Pressable>
        <Image source={photo} style={styles.avatar} contentFit="cover" />
        <Text style={styles.name} numberOfLines={1}>{name || "Conversa"}</Text>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }} keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}>
        {loading ? (
          <View style={styles.center}><ActivityIndicator color={theme.color.brandPrimary} /></View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.message_id}
            contentContainerStyle={{ padding: 16, gap: 8 }}
            renderItem={({ item }) => {
              const mine = item.sender_id === user?.user_id;
              return (
                <View testID={`chat-msg-${item.message_id}`} style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                  <Text style={[styles.bubbleText, mine && { color: "#fff" }]}>{item.text}</Text>
                </View>
              );
            }}
            ListEmptyComponent={<Text style={styles.emptyText}>Diga olá com uma palavra de fé! 🙏</Text>}
          />
        )}
        <View style={styles.inputRow}>
          <TextInput
            testID="chat-input"
            value={text}
            onChangeText={setText}
            placeholder="Escreva uma mensagem..."
            placeholderTextColor={theme.color.muted}
            style={styles.input}
            multiline
          />
          <Pressable testID="chat-send-button" style={styles.sendBtn} onPress={send}>
            <Feather name="send" size={18} color="#fff" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.color.surface },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.color.divider, backgroundColor: theme.color.surfaceSecondary },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: theme.color.surfaceTertiary },
  name: { fontSize: 16, fontWeight: "700", color: theme.color.onSurface, flex: 1 },
  bubble: { maxWidth: "78%", paddingVertical: 10, paddingHorizontal: 14, borderRadius: 18 },
  bubbleMine: { backgroundColor: theme.color.brandPrimary, alignSelf: "flex-end", borderBottomRightRadius: 4 },
  bubbleTheirs: { backgroundColor: theme.color.surfaceTertiary, alignSelf: "flex-start", borderBottomLeftRadius: 4 },
  bubbleText: { color: theme.color.onSurface, fontSize: 15, lineHeight: 20 },
  inputRow: { flexDirection: "row", alignItems: "flex-end", gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: theme.color.divider, backgroundColor: theme.color.surfaceSecondary },
  input: { flex: 1, backgroundColor: theme.color.surfaceTertiary, borderRadius: 22, paddingHorizontal: 16, paddingVertical: 10, fontSize: 15, color: theme.color.onSurface, maxHeight: 120, minHeight: 44 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: theme.color.brandPrimary, alignItems: "center", justifyContent: "center" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyText: { textAlign: "center", color: theme.color.muted, marginTop: 40 },
});
