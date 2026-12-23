import { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { UserRole } from "@stubbx/shared";

const roles: {
  icon: string;
  title: string;
  detail: string;
  role: UserRole;
}[] = [
  {
    icon: "🌾",
    title: "I'm a Farmer",
    detail: "Sell crop residue and find machinery",
    role: "farmer",
  },
  {
    icon: "🚜",
    title: "I own Machines",
    detail: "List equipment and manage rentals",
    role: "machine_owner",
  },
  {
    icon: "🏭",
    title: "I'm a Biogas Buyer",
    detail: "Source straw from nearby farms",
    role: "biogas_buyer",
  },
];

export default function Home() {
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");

  function validatePhone() {
    if (!selectedRole) {
      setMessage("Choose an account type to continue.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
      setMessage("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    setMessage(
      "Your details are ready. OTP delivery will be enabled after Supabase and an SMS provider are configured.",
    );
  }

  return (
    <SafeAreaView style={styles.page}>
      <View style={styles.content}>
        <Text style={styles.brand}>
          ▣ stubb<Text style={styles.brandAccent}>X</Text>
        </Text>
        <Text style={styles.kicker}>
          A BETTER WAY TO PUT EVERY HARVEST TO WORK
        </Text>
        <Text style={styles.title}>
          Turn farm residue{"\n"}
          <Text style={styles.titleAccent}>into opportunity.</Text>
        </Text>
        <Text style={styles.description}>
          Connect with buyers, discover farm machinery, and make more of every
          harvest — all in one place.
        </Text>

        <Text style={styles.sectionTitle}>Get started with StubbX</Text>
        <Text style={styles.sectionHint}>Choose how you want to use the platform.</Text>

        {roles.map((item) => {
          const isSelected = selectedRole === item.role;
          return (
            <Pressable
              key={item.role}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              onPress={() => {
                setSelectedRole(item.role);
                setMessage("");
              }}
              style={[styles.role, isSelected && styles.roleSelected]}
            >
              <Text style={styles.roleIcon}>{item.icon}</Text>
              <View style={styles.roleText}>
                <Text style={styles.roleTitle}>{item.title}</Text>
                <Text style={styles.roleDetail}>{item.detail}</Text>
              </View>
              <Text style={styles.arrow}>↗</Text>
            </Pressable>
          );
        })}

        <Text style={styles.label}>Mobile number</Text>
        <View style={styles.phoneRow}>
          <Text style={styles.countryCode}>+91</Text>
          <TextInput
            accessibilityLabel="10-digit mobile number"
            keyboardType="number-pad"
            maxLength={10}
            placeholder="Enter mobile number"
            value={phone}
            onChangeText={(value) => {
              setPhone(value.replace(/\D/g, "").slice(0, 10));
              setMessage("");
            }}
            style={styles.input}
          />
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={validatePhone}
          style={({ pressed }) => [
            styles.continue,
            !selectedRole && styles.continueDisabled,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.continueText}>Continue</Text>
        </Pressable>

        {message ? <Text style={styles.message}>{message}</Text> : null}
        <Text style={styles.secure}>Secure phone verification · Your data stays protected</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#f8faf7" },
  content: { flex: 1, width: "100%", maxWidth: 560, alignSelf: "center", padding: 22 },
  brand: { color: "#17271f", fontSize: 28, fontWeight: "800", letterSpacing: -1 },
  brandAccent: { color: "#6b9a62" },
  kicker: { color: "#286344", fontSize: 9, fontWeight: "700", letterSpacing: 1.3, marginTop: 48 },
  title: { color: "#17271f", fontSize: 38, lineHeight: 43, fontWeight: "800", marginTop: 18 },
  titleAccent: { color: "#6b9666" },
  description: { color: "#69766d", fontSize: 14, lineHeight: 22, marginTop: 14 },
  sectionTitle: { color: "#17271f", fontSize: 18, fontWeight: "700", marginTop: 34 },
  sectionHint: { color: "#738078", fontSize: 12, marginTop: 5, marginBottom: 14 },
  role: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, backgroundColor: "#fff", borderWidth: 1, borderColor: "#e5eae5", borderRadius: 14, marginBottom: 10 },
  roleSelected: { borderColor: "#7fa37b", backgroundColor: "#f2f7f0" },
  roleIcon: { fontSize: 24, width: 42, textAlign: "center" },
  roleText: { flex: 1, gap: 4 },
  roleTitle: { color: "#17271f", fontSize: 14, fontWeight: "700" },
  roleDetail: { color: "#738078", fontSize: 11 },
  arrow: { color: "#8a9a8d", fontSize: 20 },
  label: { color: "#17271f", fontSize: 12, fontWeight: "700", marginTop: 12, marginBottom: 7 },
  phoneRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, backgroundColor: "#fff", borderWidth: 1, borderColor: "#e5eae5", borderRadius: 12 },
  countryCode: { color: "#17271f", fontWeight: "700" },
  input: { flex: 1, minHeight: 48, color: "#17271f" },
  continue: { alignItems: "center", backgroundColor: "#286344", borderRadius: 10, padding: 15, marginTop: 12 },
  continueDisabled: { backgroundColor: "#84968a" },
  pressed: { opacity: 0.85 },
  continueText: { color: "#fff", fontWeight: "700" },
  message: { color: "#315c3e", backgroundColor: "#f0f5ee", borderRadius: 9, padding: 12, marginTop: 12, fontSize: 12, lineHeight: 18 },
  secure: { color: "#7b887e", fontSize: 10, marginTop: 16 },
});
