import { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "@/src/api/client";
import { theme } from "@/src/theme";

const BG = "https://images.unsplash.com/photo-1622256013878-8df3b62e61ac?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200";

export default function VerseTab() {
  const [verse, setVerse] = useState<{ date: string; ref: string; text: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.verseDaily().then(setVerse).catch(() => {}).finally(() => setLoading(false));
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={["top"]} testID="verse-screen">
      <View style={styles.hero}>
        <Image source={BG} style={StyleSheet.absoluteFill} contentFit="cover" />
        <LinearGradient colors={["rgba(46,42,41,0.3)", "rgba(46,42,41,0.85)"]} style={StyleSheet.absoluteFill} />
        <View style={styles.heroContent}>
          <Feather name="book-open" size={32} color="#fff" />
          <Text style={styles.heroTitle}>Versículo do Dia</Text>
          <Text style={styles.heroSub}>Uma palavra para guiar seu coração hoje.</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {loading ? (
          <ActivityIndicator color={theme.color.brandPrimary} style={{ marginTop: 40 }} />
        ) : verse ? (
          <View style={styles.verseCard} testID="verse-daily-card">
            <Text style={styles.date}>{new Date(verse.date).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}</Text>
            <Text style={styles.verseText}>&ldquo;{verse.text}&rdquo;</Text>
            <Text style={styles.verseRef}>— {verse.ref}</Text>
          </View>
        ) : null}

        <View style={styles.tipCard}>
          <Feather name="heart" size={20} color={theme.color.brand} />
          <Text style={styles.tipText}>
            Compartilhe sua fé com novas conexões. Adicione seu versículo favorito ao perfil.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.color.surface },
  hero: { height: 220, overflow: "hidden" },
  heroContent: { position: "absolute", left: 24, right: 24, bottom: 24 },
  heroTitle: { color: "#fff", fontSize: 28, fontFamily: theme.font.serif, fontWeight: "700", marginTop: 8 },
  heroSub: { color: "rgba(255,255,255,0.9)", marginTop: 4 },
  scroll: { padding: 20, paddingBottom: 48 },
  verseCard: { backgroundColor: theme.color.surfaceSecondary, borderRadius: theme.radius.lg, padding: 24, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2, borderWidth: 1, borderColor: theme.color.border },
  date: { color: theme.color.onSurfaceTertiary, fontSize: 12, textTransform: "uppercase", letterSpacing: 1, marginBottom: 12 },
  verseText: { fontFamily: theme.font.serif, fontSize: 22, lineHeight: 32, color: theme.color.onSurface, fontStyle: "italic" },
  verseRef: { marginTop: 16, color: theme.color.brand, fontWeight: "700", textAlign: "right" },
  tipCard: { flexDirection: "row", gap: 12, alignItems: "center", marginTop: 20, backgroundColor: theme.color.brandTertiary, padding: 16, borderRadius: theme.radius.md },
  tipText: { flex: 1, color: theme.color.onBrandTertiary, fontSize: 13, lineHeight: 18 },
});
