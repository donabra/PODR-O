import { Tabs } from "expo-router";
import { Feather } from "@expo/vector-icons";
import { theme } from "@/src/theme";

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.color.brandPrimary,
        tabBarInactiveTintColor: theme.color.muted,
        tabBarStyle: {
          backgroundColor: theme.color.surfaceSecondary,
          borderTopColor: theme.color.border,
          borderTopWidth: 1,
          height: 64,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="discover"
        options={{
          title: "Descobrir",
          tabBarIcon: ({ color, size }) => <Feather name="heart" color={color} size={size} testID="tab-discover-icon" />,
        }}
      />
      <Tabs.Screen
        name="matches"
        options={{
          title: "Matches",
          tabBarIcon: ({ color, size }) => <Feather name="message-circle" color={color} size={size} testID="tab-matches-icon" />,
        }}
      />
      <Tabs.Screen
        name="verse"
        options={{
          title: "Versículo",
          tabBarIcon: ({ color, size }) => <Feather name="book-open" color={color} size={size} testID="tab-verse-icon" />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Perfil",
          tabBarIcon: ({ color, size }) => <Feather name="user" color={color} size={size} testID="tab-profile-icon" />,
        }}
      />
    </Tabs>
  );
}
