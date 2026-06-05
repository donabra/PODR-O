import { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList, Pressable, ActivityIndicator, ScrollView, RefreshControl } from "react-native";
import { Image } from "expo-image";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useFocusEffect } from "expo-router";
import { api } from "@/src/api/client";
import { theme } from "@/src/theme";

export default function Matches() {
  const router = useRouter();
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try { const m = await api.matches(); setMatches(m); }
    catch {}
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const newMatches = matches.filter(m => !m.last_message);
  const conversations = matches.filter(m => m.last_message);

  return (
    <SafeAreaView style={styles.container} edges={["top"]} testID="matches-screen">
      <View style={styles.header}>
        <Text style={styles.title}>Conexões</Text>
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={theme.color.brandPrimary} /></View>
      ) : matches.length === 0 ? (
        <View style={styles.center} testID="matches-empty">
          <Feather name="heart" size={48} color={theme.color.brandSecondary} />
          <Text style={styles.emptyTitle}>Sem conexões ainda</Text>
          <Text style={styles.emptySub}>Continue orando e descobrindo perfis.</Text>
        </View>
      ) : (
        <ScrollView
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={theme.color.brandPrimary} />}
          contentContainerStyle={{ paddingBottom: 24 }}
        >
          {newMatches.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Novos matches</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
                {newMatches.map((m) => (
                  <Pressable key={m.match_id} style={styles.newCard} onPress={() => router.push({ pathname: "/chat/[matchId]", params: { matchId: m.match_id, name: m.user.name, photo: m.user.photos?.[0] || "" } })} testID={`new-match-${m.match_id}`}>
                    <Image source={m.user.photos?.[0]} style={styles.newAvatar} contentFit="cover" />
                    <Text style={styles.newName} numberOfLines={1}>{m.user.name}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {conversations.length > 0 && (
            <View style={[styles.section, { marginTop: 8 }]}>
              <Text style={styles.sectionTitle}>Conversas</Text>
              {conversations.map((m) => (
                <Pressable
                  key={m.match_id}
                  style={styles.row}
                  testID={`chat-row-${m.match_id}`}
                  onPress={() => router.push({ pathname: "/chat/[matchId]", params: { matchId: m.match_id, name: m.user.name, photo: m.user.photos?.[0] || "" } })}
                >
                  <Image source={m.user.photos?.[0]} style={styles.avatar} contentFit="cover" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowName}>{m.user.name}</Text>
                    <Text style={styles.rowMsg} numberOfLines={1}>{m.last_message}</Text>
                  </View>
                  <Feather name="chevron-right" size={20} color={theme.color.muted} />
                </Pressable>
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.color.surface },
  header: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 12 },
  title: { fontSize: 28, fontFamily: theme.font.serif, color: theme.color.onSurface, fontWeight: "700" },
  section: { marginTop: 8 },
  sectionTitle: { paddingHorizontal: 20, marginBottom: 12, color: theme.color.onSurfaceTertiary, fontWeight: "700", fontSize: 13, textTransform: "uppercase", letterSpacing: 0.5 },
  newCard: { alignItems: "center", width: 84 },
  newAvatar: { width: 72, height: 72, borderRadius: 36, borderWidth: 2, borderColor: theme.color.brandPrimary },
  newName: { marginTop: 6, fontSize: 12, color: theme.color.onSurface, textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingVertical: 12, gap: 12, borderBottomWidth: 1, borderBottomColor: theme.color.divider },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: theme.color.surfaceTertiary },
  rowName: { fontSize: 16, fontWeight: "700", color: theme.color.onSurface },
  rowMsg: { fontSize: 13, color: theme.color.onSurfaceTertiary, marginTop: 2 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 20, fontFamily: theme.font.serif, color: theme.color.onSurface, marginTop: 8 },
  emptySub: { color: theme.color.onSurfaceTertiary, textAlign: "center" },
});
