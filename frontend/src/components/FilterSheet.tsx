import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, Modal, ScrollView } from "react-native";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { api } from "@/src/api/client";
import { theme } from "@/src/theme";

export type Filters = {
  min_age: number;
  max_age: number;
  denomination: string | null;
  gender: string | null; // "masculino" | "feminino" | null(todos)
};

export const DEFAULT_FILTERS: Filters = {
  min_age: 18,
  max_age: 60,
  denomination: null,
  gender: null,
};

const AGE_MIN = 18;
const AGE_MAX = 70;

const GENDERS = [
  { key: null, label: "Todos" },
  { key: "feminino", label: "Mulheres" },
  { key: "masculino", label: "Homens" },
];

export function countActiveFilters(f: Filters): number {
  let n = 0;
  if (f.denomination) n += 1;
  if (f.gender) n += 1;
  if (f.min_age !== DEFAULT_FILTERS.min_age || f.max_age !== DEFAULT_FILTERS.max_age) n += 1;
  return n;
}

export default function FilterSheet({
  visible,
  initial,
  onClose,
  onApply,
}: {
  visible: boolean;
  initial: Filters;
  onClose: () => void;
  onApply: (f: Filters) => void;
}) {
  const [denoms, setDenoms] = useState<string[]>([]);
  const [draft, setDraft] = useState<Filters>(initial);

  useEffect(() => {
    if (visible) setDraft(initial);
  }, [visible, initial]);

  useEffect(() => {
    api.denominations().then(setDenoms).catch(() => setDenoms([]));
  }, []);

  const tap = () => Haptics.selectionAsync();

  const setMin = (delta: number) => {
    tap();
    setDraft((d) => {
      const v = Math.min(Math.max(d.min_age + delta, AGE_MIN), d.max_age);
      return { ...d, min_age: v };
    });
  };
  const setMax = (delta: number) => {
    tap();
    setDraft((d) => {
      const v = Math.max(Math.min(d.max_age + delta, AGE_MAX), d.min_age);
      return { ...d, max_age: v };
    });
  };

  const apply = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onApply(draft);
    onClose();
  };

  const clearAll = () => {
    tap();
    setDraft(DEFAULT_FILTERS);
  };

  const active = countActiveFilters(draft);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTap} onPress={onClose} testID="filter-backdrop" />
        <SafeAreaView edges={["bottom"]} style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.headerRow}>
            <Text style={styles.title}>Filtros</Text>
            <Pressable onPress={onClose} hitSlop={12} testID="filter-close">
              <Feather name="x" size={24} color={theme.color.onSurface} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 8 }}>
            {/* Gender */}
            <Text style={styles.sectionLabel}>Mostrar</Text>
            <View style={styles.chipRow}>
              {GENDERS.map((g) => {
                const sel = draft.gender === g.key;
                return (
                  <Pressable
                    key={g.label}
                    testID={`filter-gender-${g.label}`}
                    onPress={() => { tap(); setDraft((d) => ({ ...d, gender: g.key })); }}
                    style={[styles.chip, sel && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, sel && styles.chipTextActive]}>{g.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Age range */}
            <Text style={styles.sectionLabel}>Faixa etária</Text>
            <View style={styles.ageBlock}>
              <View style={styles.ageRow}>
                <Text style={styles.ageLabel}>Mínima</Text>
                <View style={styles.stepper}>
                  <Pressable testID="filter-min-minus" onPress={() => setMin(-1)} style={styles.stepBtn}>
                    <Feather name="minus" size={18} color={theme.color.onSurface} />
                  </Pressable>
                  <Text style={styles.ageValue}>{draft.min_age}</Text>
                  <Pressable testID="filter-min-plus" onPress={() => setMin(1)} style={styles.stepBtn}>
                    <Feather name="plus" size={18} color={theme.color.onSurface} />
                  </Pressable>
                </View>
              </View>
              <View style={styles.ageRow}>
                <Text style={styles.ageLabel}>Máxima</Text>
                <View style={styles.stepper}>
                  <Pressable testID="filter-max-minus" onPress={() => setMax(-1)} style={styles.stepBtn}>
                    <Feather name="minus" size={18} color={theme.color.onSurface} />
                  </Pressable>
                  <Text style={styles.ageValue}>{draft.max_age}</Text>
                  <Pressable testID="filter-max-plus" onPress={() => setMax(1)} style={styles.stepBtn}>
                    <Feather name="plus" size={18} color={theme.color.onSurface} />
                  </Pressable>
                </View>
              </View>
            </View>

            {/* Denomination */}
            <Text style={styles.sectionLabel}>Denominação cristã</Text>
            <View style={styles.chipRow}>
              <Pressable
                testID="filter-denom-todas"
                onPress={() => { tap(); setDraft((d) => ({ ...d, denomination: null })); }}
                style={[styles.chip, !draft.denomination && styles.chipActive]}
              >
                <Text style={[styles.chipText, !draft.denomination && styles.chipTextActive]}>Todas</Text>
              </Pressable>
              {denoms.map((dn) => {
                const sel = draft.denomination === dn;
                return (
                  <Pressable
                    key={dn}
                    testID={`filter-denom-${dn}`}
                    onPress={() => { tap(); setDraft((d) => ({ ...d, denomination: sel ? null : dn })); }}
                    style={[styles.chip, sel && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, sel && styles.chipTextActive]}>{dn}</Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <Pressable testID="filter-clear" onPress={clearAll} style={styles.clearBtn}>
              <Text style={styles.clearText}>Limpar</Text>
            </Pressable>
            <Pressable testID="filter-apply" onPress={apply} style={styles.applyBtn}>
              <Text style={styles.applyText}>
                {active > 0 ? `Aplicar (${active})` : "Aplicar"}
              </Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(46,42,41,0.45)" },
  backdropTap: { flex: 1 },
  sheet: {
    backgroundColor: theme.color.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    maxHeight: "82%",
  },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: theme.color.borderStrong, marginBottom: 10 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  title: { fontSize: 22, fontFamily: theme.font.serif, fontWeight: "700", color: theme.color.onSurface },
  sectionLabel: { fontSize: 13, fontWeight: "700", color: theme.color.onSurfaceTertiary, textTransform: "uppercase", letterSpacing: 0.5, marginTop: 18, marginBottom: 10 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: theme.radius.pill, borderWidth: 1, borderColor: theme.color.border, backgroundColor: theme.color.surfaceSecondary },
  chipActive: { backgroundColor: theme.color.brandPrimary, borderColor: theme.color.brandPrimary },
  chipText: { fontSize: 14, color: theme.color.onSurface, fontWeight: "600" },
  chipTextActive: { color: theme.color.onBrandPrimary },
  ageBlock: { gap: 12 },
  ageRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  ageLabel: { fontSize: 15, color: theme.color.onSurface, fontWeight: "600" },
  stepper: { flexDirection: "row", alignItems: "center", gap: 16, backgroundColor: theme.color.surfaceSecondary, borderRadius: theme.radius.pill, borderWidth: 1, borderColor: theme.color.border, paddingHorizontal: 8, paddingVertical: 4 },
  stepBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  ageValue: { fontSize: 17, fontWeight: "700", color: theme.color.onSurface, minWidth: 28, textAlign: "center" },
  footer: { flexDirection: "row", gap: 12, paddingTop: 12, paddingBottom: 4 },
  clearBtn: { flex: 1, paddingVertical: 16, borderRadius: theme.radius.pill, alignItems: "center", borderWidth: 1, borderColor: theme.color.borderStrong },
  clearText: { fontSize: 16, fontWeight: "700", color: theme.color.onSurface },
  applyBtn: { flex: 2, paddingVertical: 16, borderRadius: theme.radius.pill, alignItems: "center", backgroundColor: theme.color.brandPrimary },
  applyText: { fontSize: 16, fontWeight: "700", color: theme.color.onBrandPrimary },
});
