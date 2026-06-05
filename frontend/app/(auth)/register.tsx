import { useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/src/contexts/AuthContext";
import { theme } from "@/src/theme";

export default function Register() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setErr(null); setLoading(true);
    try {
      await signUp(email.trim(), password, name.trim() || "Usuário");
      router.replace("/onboarding");
    } catch (e: any) {
      setErr(e?.message || "Erro ao cadastrar");
    } finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={styles.container} testID="register-screen">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()} style={styles.back} testID="register-back-button">
            <Feather name="arrow-left" size={22} color={theme.color.onSurface} />
          </Pressable>
          <Text style={styles.title}>Crie sua conta</Text>
          <Text style={styles.subtitle}>Comece sua jornada de fé e amor.</Text>

          <View style={styles.field}>
            <Text style={styles.label}>Nome</Text>
            <TextInput testID="register-name-input" value={name} onChangeText={setName} placeholder="Seu nome" placeholderTextColor={theme.color.muted} style={styles.input} />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput testID="register-email-input" value={email} onChangeText={setEmail} placeholder="seu@email.com" placeholderTextColor={theme.color.muted} autoCapitalize="none" keyboardType="email-address" style={styles.input} />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Senha (mín. 6)</Text>
            <TextInput testID="register-password-input" value={password} onChangeText={setPassword} placeholder="Crie uma senha" placeholderTextColor={theme.color.muted} secureTextEntry style={styles.input} />
          </View>

          {err && <Text style={styles.err} testID="register-error">{err}</Text>}

          <Pressable testID="register-submit-button" style={styles.cta} onPress={submit} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.ctaText}>Criar conta</Text>}
          </Pressable>

          <Pressable testID="register-to-login" onPress={() => router.replace("/(auth)/login")} style={{ marginTop: 16, alignItems: "center" }}>
            <Text style={styles.muted}>Já tem conta? <Text style={{ color: theme.color.brandPrimary, fontWeight: "700" }}>Entrar</Text></Text>
          </Pressable>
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
});
