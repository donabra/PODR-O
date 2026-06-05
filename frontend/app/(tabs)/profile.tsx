import { View, Text, StyleSheet, ScrollView, Pressable, Alert } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useAuth } from "@/src/contexts/AuthContext";
import { theme } from "@/src/theme";

export default function Profile() {
  const { user, signOut } = useAuth();
  const router = useRouter();

  if (!user) return null;

  const photo = user.photos?.[0];

  const handleSignOut = async () => {
    await signOut();
    router.replace("/(auth)/welcome");
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]} testID="profile-screen">
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        <View style={styles.hero}>
          {photo ? (
            <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.color.brandTertiary, alignItems: "center", justifyContent: "center" }]}>
              <Feather name="user" size={72} color={theme.color.brand} />
            </View>
          )}
          <LinearGradient colors={["transparent", "rgba(46,42,41,0.6)"]} style={StyleSheet.absoluteFill} />
          <View style={styles.heroContent}>
            <Text style={styles.name}>{user.name}{user.age ? `, ${user.age}` : ""}</Text>
            {user.city && <Text style={styles.loc}><Feather name="map-pin" size={12} color="#fff" /> {user.city}{user.country ? `, ${user.country}` : ""}</Text>}
          </View>
        </View>

        <View style={styles.body}>
          <View style={styles.row}>
            {user.denomination && <Pill text={user.denomination} icon="award" />}
            {user.faith_level && <Pill text={user.faith_level} icon="star" />}
            {user.looking_for && <Pill text={`Busca: ${user.looking_for}`} icon="search" />}
          </View>

          {user.bio ? (
            <Section title="Sobre mim">
              <Text style={styles.bodyText}>{user.bio}</Text>
            </Section>
          ) : null}

          {user.favorite_verse ? (
            <Section title="Versículo favorito">
              <View style={styles.verseBox}>
                <Text style={styles.verseText}>&ldquo;{user.favorite_verse}&rdquo;</Text>
                {user.favorite_verse_ref && <Text style={styles.verseRef}>— {user.favorite_verse_ref}</Text>}
              </View>
            </Section>
          ) : null}

          <Pressable testID="profile-edit-button" style={styles.editBtn} onPress={() => router.push("/onboarding")}>
            <Feather name="edit-2" size={16} color={theme.color.onBrandPrimary} />
            <Text style={styles.editBtnText}>Editar perfil</Text>
          </Pressable>

          <Pressable testID="profile-signout-button" style={styles.signoutBtn} onPress={handleSignOut}>
            <Feather name="log-out" size={16} color={theme.color.error} />
            <Text style={styles.signoutText}>Sair</Text>
          </Pressable>

          <Text style={styles.versionTxt}>Faith & Match • v1.0</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 24 }}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Pill({ text, icon }: { text: string; icon: any }) {
  return (
    <View style={styles.pill}>
      <Feather name={icon} size={12} color={theme.color.onBrandTertiary} />
      <Text style={styles.pillText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.color.surface },
  hero: { height: 320, overflow: "hidden" },
  heroContent: { position: "absolute", left: 24, right: 24, bottom: 20 },
  name: { color: "#fff", fontSize: 32, fontFamily: theme.font.serif, fontWeight: "700" },
  loc: { color: "rgba(255,255,255,0.92)", marginTop: 4 },
  body: { padding: 20 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: theme.color.brandTertiary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: theme.radius.pill },
  pillText: { color: theme.color.onBrandTertiary, fontSize: 12, fontWeight: "600" },
  sectionTitle: { color: theme.color.onSurfaceTertiary, fontWeight: "700", fontSize: 12, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 },
  bodyText: { color: theme.color.onSurface, fontSize: 15, lineHeight: 22 },
  verseBox: { backgroundColor: theme.color.surfaceSecondary, borderWidth: 1, borderColor: theme.color.border, padding: 16, borderRadius: theme.radius.md },
  verseText: { fontFamily: theme.font.serif, fontStyle: "italic", color: theme.color.onSurface, fontSize: 15, lineHeight: 22 },
  verseRef: { marginTop: 8, color: theme.color.brand, fontWeight: "700", textAlign: "right" },
  editBtn: { flexDirection: "row", gap: 8, marginTop: 28, backgroundColor: theme.color.brandPrimary, paddingVertical: 14, borderRadius: theme.radius.pill, alignItems: "center", justifyContent: "center" },
  editBtnText: { color: theme.color.onBrandPrimary, fontWeight: "700", fontSize: 15 },
  signoutBtn: { flexDirection: "row", gap: 8, marginTop: 12, paddingVertical: 12, borderRadius: theme.radius.pill, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: theme.color.error },
  signoutText: { color: theme.color.error, fontWeight: "700" },
  versionTxt: { textAlign: "center", marginTop: 24, color: theme.color.muted, fontSize: 12 },
});
