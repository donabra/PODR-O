import { useEffect, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useAuth } from "@/src/contexts/AuthContext";
import { api } from "@/src/api/client";
import { theme } from "@/src/theme";

const GENDERS = [
  { key: "feminino", label: "Feminino" },
  { key: "masculino", label: "Masculino" },
];
const LOOKING = [
  { key: "feminino", label: "Mulheres" },
  { key: "masculino", label: "Homens" },
  { key: "todos", label: "Todos" },
];
const FAITH_LEVELS = ["Em busca", "Praticante", "Devoto"];

export default function Onboarding() {
  const { user, updateUser } = useAuth();
  const router = useRouter();
  const [name, setName] = useState(user?.name || "");
  const [age, setAge] = useState<string>(user?.age ? String(user.age) : "");
  const [gender, setGender] = useState(user?.gender || "feminino");
  const [lookingFor, setLookingFor] = useState(user?.looking_for || "masculino");
  const [denomination, setDenomination] = useState(user?.denomination || "Católica");
  const [faithLevel, setFaithLevel] = useState(user?.faith_level || "Praticante");
  const [bio, setBio] = useState(user?.bio || "");
  const [verse, setVerse] = useState(user?.favorite_verse || "");
  const [verseRef, setVerseRef] = useState(user?.favorite_verse_ref || "");
  const [city, setCity] = useState(user?.city || "");
  const [country, setCountry] = useState(user?.country || "Brasil");
  const [denominations, setDenominations] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api.denominations().then(setDenominations).catch(() => setDenominations(["Católica", "Evangélica"]));
  }, []);

  const save = async () => {
    setErr(null);
    const ageNum = parseInt(age, 10);
    if (!name.trim() || !ageNum || ageNum < 18 || ageNum > 99) {
      setErr("Por favor preencha nome e idade (18+)."); return;
    }
    setSaving(true);
    try {
      await updateUser({
        name: name.trim(), age: ageNum, gender, looking_for: lookingFor,
        denomination, faith_level: faithLevel, bio: bio.trim(),
        favorite_verse: verse.trim(), favorite_verse_ref: verseRef.trim(),
        city: city.trim(), country: country.trim(), onboarded: true,
      });
      router.replace("/(tabs)/discover");
    } catch (e: any) {
      setErr(e?.message || "Erro ao salvar");
    } finally { setSaving(false); }
  };

  return (
    <SafeAreaView style={styles.container} testID="onboarding-screen">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Crie seu perfil</Text>
          <Text style={styles.subtitle}>Conte um pouco sobre você e sua fé.</Text>

          <Field label="Nome">
            <TextInput testID="onb-name" value={name} onChangeText={setName} placeholder="Seu nome" placeholderTextColor={theme.color.muted} style={styles.input} />
          </Field>
          <Field label="Idade">
            <TextInput testID="onb-age" value={age} onChangeText={setAge} placeholder="Ex: 28" placeholderTextColor={theme.color.muted} keyboardType="number-pad" style={styles.input} />
          </Field>

          <Field label="Eu sou">
            <ChipRow options={GENDERS} value={gender} onChange={setGender} testIDPrefix="onb-gender" />
          </Field>
          <Field label="Procuro">
            <ChipRow options={LOOKING} value={lookingFor} onChange={setLookingFor} testIDPrefix="onb-looking" />
          </Field>

          <Field label="Denominação">
            <ChipRow options={(denominations.length ? denominations : ["Católica", "Evangélica"]).map(d => ({ key: d, label: d }))} value={denomination} onChange={setDenomination} testIDPrefix="onb-denom" />
          </Field>
          <Field label="Nível de fé">
            <ChipRow options={FAITH_LEVELS.map(f => ({ key: f, label: f }))} value={faithLevel} onChange={setFaithLevel} testIDPrefix="onb-faith" />
          </Field>

          <Field label="Sobre você">
            <TextInput testID="onb-bio" value={bio} onChangeText={setBio} placeholder="Conte sobre você..." placeholderTextColor={theme.color.muted} multiline numberOfLines={4} style={[styles.input, { minHeight: 96, textAlignVertical: "top" }]} />
          </Field>
          <Field label="Versículo favorito">
            <TextInput testID="onb-verse" value={verse} onChangeText={setVerse} placeholder="Ex: O Senhor é o meu pastor..." placeholderTextColor={theme.color.muted} multiline style={[styles.input, { minHeight: 64, textAlignVertical: "top" }]} />
            <TextInput testID="onb-verse-ref" value={verseRef} onChangeText={setVerseRef} placeholder="Ex: Salmos 23:1" placeholderTextColor={theme.color.muted} style={[styles.input, { marginTop: 8 }]} />
          </Field>

          <Field label="Cidade">
            <TextInput testID="onb-city" value={city} onChangeText={setCity} placeholder="Sua cidade" placeholderTextColor={theme.color.muted} style={styles.input} />
          </Field>
          <Field label="País">
            <TextInput testID="onb-country" value={country} onChangeText={setCountry} placeholder="Seu país" placeholderTextColor={theme.color.muted} style={styles.input} />
          </Field>

          {err && <Text style={styles.err} testID="onb-error">{err}</Text>}

          <Pressable testID="onb-submit" style={styles.cta} onPress={save} disabled={saving}>
            {saving ? <ActivityIndicator color="#fff" /> : (
              <>
                <Feather name="check" size={18} color="#fff" />
                <Text style={styles.ctaText}>Salvar e começar</Text>
              </>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

function ChipRow({ options, value, onChange, testIDPrefix }: { options: { key: string; label: string }[]; value: string; onChange: (v: string) => void; testIDPrefix: string }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 4 }}>
      {options.map(o => {
        const active = value === o.key;
        return (
          <Pressable
            key={o.key}
            testID={`${testIDPrefix}-${o.key}`}
            onPress={() => onChange(o.key)}
            style={[styles.chip, { flexShrink: 0, backgroundColor: active ? theme.color.brandPrimary : theme.color.surfaceTertiary, borderColor: active ? theme.color.brandPrimary : theme.color.border }]}
          >
            <Text style={{ color: active ? "#fff" : theme.color.onSurface, fontWeight: "600", fontSize: 14 }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.color.surface },
  scroll: { padding: 24, paddingBottom: 48 },
  title: { fontSize: 28, fontFamily: theme.font.serif, color: theme.color.onSurface, marginTop: 8 },
  subtitle: { color: theme.color.onSurfaceTertiary, marginTop: 6, marginBottom: 24 },
  label: { color: theme.color.onSurfaceTertiary, marginBottom: 8, fontSize: 13, fontWeight: "600" },
  input: { backgroundColor: theme.color.surfaceSecondary, borderWidth: 1, borderColor: theme.color.border, borderRadius: theme.radius.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: theme.color.onSurface },
  chip: { paddingHorizontal: 16, height: 36, borderRadius: theme.radius.pill, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  cta: { flexDirection: "row", gap: 10, backgroundColor: theme.color.brandPrimary, borderRadius: theme.radius.pill, paddingVertical: 16, alignItems: "center", justifyContent: "center", marginTop: 16, minHeight: 52 },
  ctaText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  err: { color: theme.color.error, marginBottom: 8 },
});
