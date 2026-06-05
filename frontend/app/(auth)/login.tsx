import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/src/contexts/AuthContext";
import { theme } from "@/src/theme";

export default function Login() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setErr(null); setLoading(true);
    try {
      await signIn(email.trim(), password);
      router.replace("/");
    } catch (e: any) {
      setErr(e?.message || "Erro ao entrar");
    } finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={styles.container} testID="login-screen">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()} style={styles.back} testID="login-back-button">
            <Feather name="arrow-left" size={22} color={theme.color.onSurface} />
          </Pressable>
          <Text style={styles.title}>Bem-vindo de volta</Text>
          <Text style={styles.subtitle}>Entre na sua conta para continuar.</Text>

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              testID="login-email-input"
              value={email} onChangeText={setEmail}
              placeholder="seu@email.com" placeholderTextColor={theme.color.muted}
              autoCapitalize="none" keyboardType="email-address"
              style={styles.input}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Senha</Text>
            <TextInput
              testID="login-password-input"
              value={password} onChangeText={setPassword}
              placeholder="Sua senha" placeholderTextColor={theme.color.muted}
              secureTextEntry style={styles.input}
            />
          </View>

          {err && <Text style={styles.err} testID="login-error">{err}</Text>}

          <Pressable testID="login-submit-button" style={styles.cta} onPress={submit} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.ctaText}>Entrar</Text>}
          </Pressable>

          <Pressable testID="login-to-register" onPress={() => router.replace("/(auth)/register")} style={{ marginTop: 16, alignItems: "center" }}>
            <Text style={styles.muted}>Não tem conta? <Text style={{ color: theme.color.brandPrimary, fontWeight: "700" }}>Cadastre-se</Text></Text>
          </Pressable>

          <View style={styles.demoBox} testID="demo-credentials">
            <Text style={styles.demoTitle}>Conta demo</Text>
            <Text style={styles.demoText}>Email: demo1@faithmatch.app{"\n"}Senha: Demo@1234</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.color.surface },
  scroll: { padding: 24, paddingTop: 8 },
  back: { width: 40, height: 40, alignItems: "flex-start", justifyContent: "center" },
  title: { fontSize: 28, fontFamily: theme.font.serif, color: theme.color.onSurface, marginTop: 16 },
  subtitle: { color: theme.color.onSurfaceTertiary, marginTop: 6, marginBottom: 24 },
  field: { marginBottom: 16 },
  label: { color: theme.color.onSurfaceTertiary, marginBottom: 6, fontSize: 13 },
  input: { backgroundColor: theme.color.surfaceSecondary, borderWidth: 1, borderColor: theme.color.border, borderRadius: theme.radius.md, paddingHorizontal: 14, paddingVertical: 14, fontSize: 16, color: theme.color.onSurface },
  err: { color: theme.color.error, marginBottom: 8 },
  cta: { backgroundColor: theme.color.brandPrimary, borderRadius: theme.radius.pill, paddingVertical: 16, alignItems: "center", marginTop: 8, minHeight: 52, justifyContent: "center" },
  ctaText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  muted: { color: theme.color.onSurfaceTertiary },
  demoBox: { marginTop: 28, backgroundColor: theme.color.brandTertiary, padding: 16, borderRadius: theme.radius.md },
  demoTitle: { fontWeight: "700", color: theme.color.onBrandTertiary, marginBottom: 4 },
  demoText: { color: theme.color.onBrandTertiary, fontSize: 13 },
});
