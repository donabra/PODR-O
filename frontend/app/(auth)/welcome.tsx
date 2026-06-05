import { useState } from "react";
import { View, Text, Pressable, StyleSheet, Platform, ActivityIndicator } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/src/contexts/AuthContext";
import { theme } from "@/src/theme";

const VERSE_BG = "https://images.unsplash.com/photo-1622256013878-8df3b62e61ac?crop=entropy&cs=srgb&fm=jpg&q=85&w=1200";

export default function Welcome() {
  const router = useRouter();
  const { signInWithSession } = useAuth();
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogle = async () => {
    try {
      setGoogleLoading(true);
      const redirectUrl = Platform.OS === "web"
        ? (typeof window !== "undefined" ? window.location.origin + "/" : "")
        : Linking.createURL("auth");
      const authUrl = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
      if (Platform.OS === "web") {
        if (typeof window !== "undefined") window.location.href = authUrl;
        return;
      }
      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUrl);
      if (result.type === "success" && result.url) {
        const url = result.url;
        const hash = url.split("#")[1] || url.split("?")[1] || "";
        const params = new URLSearchParams(hash);
        const sid = params.get("session_id");
        if (sid) {
          await signInWithSession(sid);
          router.replace("/");
        }
      }
    } catch (e) {
      console.warn("Google auth error", e);
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <View style={styles.container} testID="welcome-screen">
      <Image source={VERSE_BG} style={StyleSheet.absoluteFill} contentFit="cover" />
      <LinearGradient
        colors={["rgba(46,42,41,0.2)", "rgba(46,42,41,0.85)"]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.top}>
        <Text style={styles.brand}>Faith & Match</Text>
        <Text style={styles.tagline}>Conexões guiadas pela fé.</Text>
      </View>

      <View style={styles.bottom}>
        <Pressable
          testID="welcome-google-button"
          style={[styles.btn, styles.btnLight]}
          onPress={handleGoogle}
          disabled={googleLoading}
        >
          {googleLoading ? (
            <ActivityIndicator color={theme.color.onSurface} />
          ) : (
            <>
              <Feather name="globe" size={18} color={theme.color.onSurface} />
              <Text style={styles.btnLightText}>Continuar com Google</Text>
            </>
          )}
        </Pressable>

        <Pressable
          testID="welcome-email-button"
          style={[styles.btn, styles.btnBrand]}
          onPress={() => router.push("/(auth)/login")}
        >
          <Feather name="mail" size={18} color={theme.color.onBrandPrimary} />
          <Text style={styles.btnBrandText}>Continuar com Email</Text>
        </Pressable>

        <Pressable testID="welcome-signup-link" onPress={() => router.push("/(auth)/register")} style={styles.signupLink}>
          <Text style={styles.signupText}>Novo aqui? <Text style={{ fontWeight: "700", color: "#fff" }}>Criar conta</Text></Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "space-between", paddingTop: 80, paddingBottom: 48, paddingHorizontal: 24 },
  top: { alignItems: "center", marginTop: 32 },
  brand: { fontSize: 44, fontFamily: theme.font.serif, color: "#fff", letterSpacing: 0.5 },
  tagline: { color: "rgba(255,255,255,0.85)", marginTop: 8, fontSize: 16 },
  bottom: { gap: 12 },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 16, borderRadius: theme.radius.pill, minHeight: 52 },
  btnLight: { backgroundColor: theme.color.surface },
  btnLightText: { color: theme.color.onSurface, fontSize: 16, fontWeight: "600" },
  btnBrand: { backgroundColor: theme.color.brandPrimary },
  btnBrandText: { color: theme.color.onBrandPrimary, fontSize: 16, fontWeight: "600" },
  signupLink: { alignItems: "center", marginTop: 8 },
  signupText: { color: "rgba(255,255,255,0.85)", fontSize: 14 },
});
