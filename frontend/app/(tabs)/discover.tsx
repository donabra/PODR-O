import { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator, Dimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import Animated, { useSharedValue, useAnimatedStyle, withSpring, runOnJS, withTiming, interpolate } from "react-native-reanimated";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useRouter } from "expo-router";
import { api } from "@/src/api/client";
import { theme } from "@/src/theme";
import FilterSheet, { Filters, DEFAULT_FILTERS, countActiveFilters } from "@/src/components/FilterSheet";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");
const SWIPE_THRESHOLD = SCREEN_W * 0.28;
const CARD_H = Math.min(SCREEN_H * 0.7, 620);

export default function Discover() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [idx, setIdx] = useState(0);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [showFilters, setShowFilters] = useState(false);

  const tx = useSharedValue(0);
  const ty = useSharedValue(0);

  const load = useCallback(async (f: Filters = filters) => {
    setLoading(true); setError(null);
    try {
      const res = await api.discover({
        min_age: f.min_age,
        max_age: f.max_age,
        denomination: f.denomination ?? undefined,
        gender: f.gender ?? undefined,
      });
      setProfiles(res); setIdx(0);
    } catch (e: any) {
      setError(e?.message || "Erro ao carregar");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { load(); }, []);

  const applyFilters = (f: Filters) => {
    setFilters(f);
    load(f);
  };
  const activeCount = countActiveFilters(filters);

  const resetCard = () => {
    tx.value = 0; ty.value = 0;
  };

  const doSwipe = async (target: any, action: "like" | "pass") => {
    Haptics.impactAsync(action === "like" ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light);
    setIdx((i) => i + 1);
    resetCard();
    try {
      const res = await api.swipe(target.user_id, action);
      if (res.matched && res.match_id && res.target) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.push({ pathname: "/match", params: { match_id: res.match_id, name: res.target.name, photo: res.target.photos?.[0] || "" } });
      }
    } catch (e) {
      console.warn("swipe err", e);
    }
  };

  const current = profiles[idx];
  const next = profiles[idx + 1];

  const animateOut = (dir: number, action: "like" | "pass") => {
    tx.value = withTiming(dir * SCREEN_W * 1.2, { duration: 220 }, (finished) => {
      if (finished) runOnJS(doSwipe)(current, action);
    });
  };

  const pan = Gesture.Pan()
    .onChange((e) => {
      tx.value = e.translationX;
      ty.value = e.translationY * 0.4;
    })
    .onEnd(() => {
      if (tx.value > SWIPE_THRESHOLD) {
        runOnJS(animateOut)(1, "like");
      } else if (tx.value < -SWIPE_THRESHOLD) {
        runOnJS(animateOut)(-1, "pass");
      } else {
        tx.value = withSpring(0);
        ty.value = withSpring(0);
      }
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: tx.value },
      { translateY: ty.value },
      { rotate: `${interpolate(tx.value, [-SCREEN_W, 0, SCREEN_W], [-12, 0, 12])}deg` },
    ],
  }));
  const likeStyle = useAnimatedStyle(() => ({ opacity: interpolate(tx.value, [0, SWIPE_THRESHOLD * 0.4, SWIPE_THRESHOLD], [0, 0.5, 1]) }));
  const nopeStyle = useAnimatedStyle(() => ({ opacity: interpolate(tx.value, [-SWIPE_THRESHOLD, -SWIPE_THRESHOLD * 0.4, 0], [1, 0.5, 0]) }));
  const nextStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(Math.abs(tx.value), [0, SWIPE_THRESHOLD], [0.94, 1]) }],
    opacity: interpolate(Math.abs(tx.value), [0, SWIPE_THRESHOLD], [0.7, 1]),
  }));

  return (
    <SafeAreaView style={styles.container} edges={["top"]} testID="discover-screen">
      <View style={styles.header}>
        <Text style={styles.brand}>Faith & Match</Text>
        <View style={styles.headerActions}>
          <Pressable testID="discover-filter" onPress={() => setShowFilters(true)} hitSlop={12} style={styles.refresh}>
            <Feather name="sliders" size={20} color={theme.color.onSurface} />
            {activeCount > 0 && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{activeCount}</Text>
              </View>
            )}
          </Pressable>
          <Pressable testID="discover-refresh" onPress={() => load()} hitSlop={12} style={styles.refresh}>
            <Feather name="refresh-cw" size={20} color={theme.color.onSurface} />
          </Pressable>
        </View>
      </View>

      <View style={styles.deck}>
        {loading ? (
          <View style={styles.center}><ActivityIndicator color={theme.color.brandPrimary} size="large" /></View>
        ) : error ? (
          <View style={styles.center}>
            <Text style={styles.errText}>{error}</Text>
            <Pressable onPress={load} style={styles.retry}><Text style={{ color: "#fff", fontWeight: "700" }}>Tentar novamente</Text></Pressable>
          </View>
        ) : !current ? (
          <View style={styles.center} testID="discover-empty">
            <Feather name="heart" size={48} color={theme.color.brandSecondary} />
            <Text style={styles.emptyTitle}>Você caminhou bastante!</Text>
            <Text style={styles.emptySub}>
              {activeCount > 0
                ? "Nenhum perfil com esses filtros. Tente ajustá-los para ver mais conexões."
                : "Volte mais tarde para novas conexões de fé."}
            </Text>
            {activeCount > 0 && (
              <Pressable testID="discover-empty-filters" onPress={() => setShowFilters(true)} style={styles.retry}>
                <Text style={{ color: "#fff", fontWeight: "700" }}>Ajustar filtros</Text>
              </Pressable>
            )}
            <Pressable testID="discover-empty-refresh" onPress={() => load()} style={[styles.retry, activeCount > 0 && styles.retrySecondary]}>
              <Text style={{ color: activeCount > 0 ? theme.color.brandPrimary : "#fff", fontWeight: "700" }}>Recarregar</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {next && (
              <Animated.View style={[styles.card, styles.absCard, nextStyle]} pointerEvents="none">
                <ProfileCard p={next} />
              </Animated.View>
            )}
            <GestureDetector gesture={pan}>
              <Animated.View style={[styles.card, styles.absCard, cardStyle]} testID="discover-card">
                <ProfileCard p={current} />
                <Animated.View style={[styles.badge, styles.badgeLike, likeStyle]} pointerEvents="none">
                  <Text style={styles.badgeLikeText}>SIM</Text>
                </Animated.View>
                <Animated.View style={[styles.badge, styles.badgeNope, nopeStyle]} pointerEvents="none">
                  <Text style={styles.badgeNopeText}>NÃO</Text>
                </Animated.View>
              </Animated.View>
            </GestureDetector>
          </>
        )}
      </View>

      {!loading && !error && current && (
        <View style={styles.actions}>
          <Pressable testID="discover-pass-button" style={[styles.action, styles.passBtn]} onPress={() => animateOut(-1, "pass")}>
            <Feather name="x" size={28} color={theme.color.error} />
          </Pressable>
          <Pressable testID="discover-like-button" style={[styles.action, styles.likeBtn]} onPress={() => animateOut(1, "like")}>
            <Feather name="heart" size={28} color="#fff" />
          </Pressable>
        </View>
      )}

      <FilterSheet
        visible={showFilters}
        initial={filters}
        onClose={() => setShowFilters(false)}
        onApply={applyFilters}
      />
    </SafeAreaView>
  );
}

function ProfileCard({ p }: { p: any }) {
  const img = p.photos?.[0];
  return (
    <View style={styles.cardInner}>
      {img ? (
        <Image source={img} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.color.surfaceTertiary, alignItems: "center", justifyContent: "center" }]}>
          <Feather name="user" size={64} color={theme.color.muted} />
        </View>
      )}
      <LinearGradient
        colors={["transparent", "rgba(46,42,41,0.5)", "rgba(46,42,41,0.92)"]}
        locations={[0.45, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.cardContent}>
        <Text style={styles.cardName}>{p.name}{p.age ? `, ${p.age}` : ""}</Text>
        <View style={styles.row}>
          {p.denomination && <Chip text={p.denomination} />}
          {p.faith_level && <Chip text={p.faith_level} />}
        </View>
        {p.city && <Text style={styles.cardLoc}><Feather name="map-pin" size={12} color="#fff" />  {p.city}{p.country ? `, ${p.country}` : ""}</Text>}
        {p.favorite_verse && (
          <View style={styles.verseCard}>
            <Text style={styles.verseText} numberOfLines={3}>&ldquo;{p.favorite_verse}&rdquo;</Text>
            {p.favorite_verse_ref && <Text style={styles.verseRef}>— {p.favorite_verse_ref}</Text>}
          </View>
        )}
      </View>
    </View>
  );
}

function Chip({ text }: { text: string }) {
  return (
    <View style={styles.chipDark}>
      <Text style={styles.chipDarkText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.color.surface },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 20, paddingTop: 4, paddingBottom: 8 },
  brand: { fontSize: 22, fontFamily: theme.font.serif, color: theme.color.brand, fontWeight: "700" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 4 },
  refresh: { padding: 8 },
  filterBadge: { position: "absolute", top: 2, right: 2, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: theme.color.brandPrimary, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  filterBadgeText: { color: "#fff", fontSize: 10, fontWeight: "800" },
  deck: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  card: { width: SCREEN_W - 32, height: CARD_H, borderRadius: theme.radius.lg, overflow: "hidden", backgroundColor: theme.color.surfaceTertiary, shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  absCard: { position: "absolute" },
  cardInner: { flex: 1 },
  cardContent: { position: "absolute", left: 20, right: 20, bottom: 24, gap: 8 },
  cardName: { color: "#fff", fontSize: 28, fontFamily: theme.font.serif, fontWeight: "700" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chipDark: { backgroundColor: "rgba(255,255,255,0.18)", paddingHorizontal: 12, paddingVertical: 6, borderRadius: theme.radius.pill, borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" },
  chipDarkText: { color: "#fff", fontSize: 12, fontWeight: "600" },
  cardLoc: { color: "rgba(255,255,255,0.9)", fontSize: 13 },
  verseCard: { backgroundColor: "rgba(192,119,101,0.85)", borderRadius: theme.radius.md, padding: 12, marginTop: 8 },
  verseText: { color: "#fff", fontFamily: theme.font.serif, fontSize: 14, fontStyle: "italic", lineHeight: 20 },
  verseRef: { color: "rgba(255,255,255,0.85)", fontSize: 11, marginTop: 4, textAlign: "right" },
  badge: { position: "absolute", top: 36, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 6, borderWidth: 3 },
  badgeLike: { right: 24, borderColor: theme.color.success, transform: [{ rotate: "-12deg" }] },
  badgeLikeText: { color: theme.color.success, fontWeight: "800", fontSize: 24 },
  badgeNope: { left: 24, borderColor: theme.color.error, transform: [{ rotate: "12deg" }] },
  badgeNopeText: { color: theme.color.error, fontWeight: "800", fontSize: 24 },
  actions: { flexDirection: "row", justifyContent: "center", gap: 24, paddingVertical: 16, paddingBottom: 8 },
  action: { width: 64, height: 64, borderRadius: 32, alignItems: "center", justifyContent: "center", shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  passBtn: { backgroundColor: "#fff", borderWidth: 1, borderColor: theme.color.border },
  likeBtn: { backgroundColor: theme.color.brandPrimary },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  errText: { color: theme.color.error, marginBottom: 12 },
  retry: { backgroundColor: theme.color.brandPrimary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: theme.radius.pill, marginTop: 8 },
  retrySecondary: { backgroundColor: "transparent", borderWidth: 1, borderColor: theme.color.brandPrimary },
  emptyTitle: { fontSize: 20, fontFamily: theme.font.serif, color: theme.color.onSurface, marginTop: 12 },
  emptySub: { color: theme.color.onSurfaceTertiary, textAlign: "center", paddingHorizontal: 32 },
});
