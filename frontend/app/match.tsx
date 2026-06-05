import { View, Text, StyleSheet, Pressable, Dimensions } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useAuth } from "@/src/contexts/AuthContext";
import { theme } from "@/src/theme";

const { width: W } = Dimensions.get("window");

export default function MatchModal() {
  const { match_id, name, photo } = useLocalSearchParams<{ match_id: string; name?: string; photo?: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const myPhoto = user?.photos?.[0];

  return (
    <View style={styles.container} testID="match-modal">
      <LinearGradient colors={["rgba(46,42,41,0.85)", "rgba(192,119,101,0.92)"]} style={StyleSheet.absoluteFill} />
      <View style={styles.content}>
        <Text style={styles.title}>É um match abençoado!</Text>
        <Text style={styles.subtitle}>Você e {name} curtiram um ao outro.</Text>

        <View style={styles.avatars}>
          <View style={[styles.avatarWrap, { transform: [{ rotate: "-8deg" }, { translateX: 18 }] }]}>
            {myPhoto ? <Image source={myPhoto} style={styles.avatar} contentFit="cover" /> : <View style={[styles.avatar, { backgroundColor: theme.color.brandTertiary }]} />}
          </View>
          <View style={[styles.avatarWrap, { transform: [{ rotate: "8deg" }, { translateX: -18 }] }]}>
            {photo ? <Image source={photo} style={styles.avatar} contentFit="cover" /> : <View style={[styles.avatar, { backgroundColor: theme.color.brandTertiary }]} />}
          </View>
        </View>

        <Pressable
          testID="match-say-hello"
          style={styles.cta}
          onPress={() => { router.replace({ pathname: "/chat/[matchId]", params: { matchId: String(match_id), name: String(name || ""), photo: String(photo || "") } }); }}
        >
          <Text style={styles.ctaText}>Dizer olá</Text>
        </Pressable>
        <Pressable testID="match-keep-exploring" onPress={() => router.back()} style={{ marginTop: 16 }}>
          <Text style={styles.secondary}>Continuar descobrindo</Text>
        </Pressable>
      </View>
    </View>
  );
}

const A = Math.min(W * 0.36, 160);

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { padding: 32, alignItems: "center" },
  title: { fontSize: 36, fontFamily: theme.font.serif, color: "#fff", fontWeight: "700", textAlign: "center" },
  subtitle: { color: "rgba(255,255,255,0.92)", marginTop: 8, fontSize: 16, textAlign: "center" },
  avatars: { flexDirection: "row", marginVertical: 32 },
  avatarWrap: { borderWidth: 4, borderColor: "#fff", borderRadius: A / 2, shadowColor: "#000", shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 6 } },
  avatar: { width: A, height: A, borderRadius: A / 2, backgroundColor: theme.color.surfaceTertiary },
  cta: { backgroundColor: "#fff", paddingHorizontal: 32, paddingVertical: 16, borderRadius: theme.radius.pill, minWidth: 220, alignItems: "center" },
  ctaText: { color: theme.color.brandPrimary, fontWeight: "800", fontSize: 16 },
  secondary: { color: "rgba(255,255,255,0.92)", fontWeight: "600" },
});
