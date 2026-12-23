import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import type { UserRole } from "@stubbx/shared";
import { createClient } from "../lib/supabase";

type Mode = "login" | "signup";
const roles: { icon: string; title: string; detail: string; role: UserRole }[] = [
  { icon: "🌾", title: "Farmer", detail: "Sell straw and find farm machines", role: "farmer" },
  { icon: "🚜", title: "Machine owner", detail: "List equipment for rent", role: "machine_owner" },
  { icon: "🏭", title: "Biogas plant", detail: "Source straw from nearby farms", role: "biogas_buyer" },
];
const e164 = (value: string) => "+91" + value.replace(/\D/g, "").slice(0, 10);

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signup");
  const [role, setRole] = useState<UserRole | null>(null);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  function changeMode(next: Mode) {
    setMode(next);
    setStep("phone");
    setOtp("");
    setMessage("");
  }

  async function sendOtp() {
    if (mode === "signup" && !role) { setMessage("Choose your role to create your account."); return; }
    if (!/^[6-9]\d{9}$/.test(phone)) { setMessage("Enter a valid 10-digit Indian mobile number."); return; }
    setBusy(true);
    setMessage("");
    try {
      const { error } = await createClient().auth.signInWithOtp({
        phone: e164(phone),
        options: { shouldCreateUser: mode === "signup", data: mode === "signup" ? { requested_role: role } : undefined },
      });
      if (error) throw error;
      setStep("otp");
      setMessage("Enter the 6-digit code sent to " + e164(phone) + ".");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not send the code.");
    } finally { setBusy(false); }
  }

  async function verifyOtp() {
    if (!/^\d{6}$/.test(otp)) { setMessage("Enter the 6-digit verification code."); return; }
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const number = e164(phone);
      const { data, error } = await supabase.auth.verifyOtp({ phone: number, token: otp, type: "sms" });
      if (error) throw error;
      if (!data.user) throw new Error("No signed-in user was returned.");
      const { data: profile, error: readError } = await supabase.from("profiles").select("id,role").eq("id", data.user.id).maybeSingle();
      if (readError) throw readError;
      if (!profile) {
        if (mode === "login") {
          await supabase.auth.signOut();
          throw new Error("Account not found. Choose Create account first.");
        }
        if (!role) throw new Error("Choose an account type and try again.");
        const { error: insertError } = await supabase.from("profiles").insert({ id: data.user.id, phone: number, role });
        if (insertError) throw insertError;
      } else if (mode === "signup" && role && profile.role !== role) {
        const registeredAs = roles.find((item) => item.role === profile.role)?.title || profile.role;
        const requestedAs = roles.find((item) => item.role === role)?.title || role;
        await supabase.auth.signOut();
        throw new Error("This number already has a " + registeredAs + " account. Log in to that account, or use a different test number to create a " + requestedAs + " account.");
      }
      router.replace("/dashboard");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not verify the code.");
    } finally { setBusy(false); }
  }

  return (
    <SafeAreaView style={s.page}>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <View style={s.brandRow}><View style={s.brandMark}><Text style={s.brandMarkText}>S</Text></View><Text style={s.brand}>Stubb<Text style={s.green}>X</Text></Text></View>
        <Text style={s.kicker}>FARM MACHINES & STRAW PICKUP</Text>
        <Text style={s.hero}>Rent a machine.{"\n"}<Text style={s.green}>Sell your straw.</Text></Text>
        <Text style={s.description}>Sell the straw left in your field. The buyer picks it up. Find the right machine when you need it.</Text>

        <View style={s.card}>
          <Text style={s.cardKicker}>WELCOME TO STUBBX</Text>
          <Text style={s.cardTitle}>{step === "phone" ? "Let’s get you started." : "Check your phone."}</Text>
          <Text style={s.hint}>{step === "phone" ? "Choose your role and enter your mobile number." : "Enter the one-time code to continue."}</Text>
          {step === "phone" ? <>
            <View style={s.tabs}>
              <Pressable onPress={() => changeMode("login")} style={[s.tab, mode === "login" && s.activeTab]}><Text style={[s.tabText, mode === "login" && s.activeTabText]}>Log in</Text></Pressable>
              <Pressable onPress={() => changeMode("signup")} style={[s.tab, mode === "signup" && s.activeTab]}><Text style={[s.tabText, mode === "signup" && s.activeTabText]}>Create account</Text></Pressable>
            </View>
            {mode === "signup" ? <>
              <Text style={s.label}>I am a…</Text>
              {roles.map((item) => <Pressable key={item.role} onPress={() => { setRole(item.role); setMessage(""); }} style={[s.role, role === item.role && s.roleSelected]}>
                <Text style={s.roleIcon}>{item.icon}</Text>
                <View style={s.roleCopy}><Text style={s.roleTitle}>{item.title}</Text><Text style={s.roleDetail}>{item.detail}</Text></View>
                <Text style={s.roleCheck}>{role === item.role ? "✓" : "＋"}</Text>
              </Pressable>)}
            </> : <Text style={s.existingRoleNote}>Your account type is already saved with your mobile number. We’ll open the correct StubbX workspace after verification.</Text>}
            <Text style={s.label}>Mobile number</Text>
            <View style={s.phoneRow}><Text style={s.prefix}>🇮🇳  +91</Text><TextInput style={s.phoneInput} keyboardType="number-pad" autoComplete="tel-national" maxLength={10} placeholder="98765 43210" value={phone} onChangeText={(value) => { setPhone(value.replace(/\D/g, "").slice(0, 10)); setMessage(""); }} /></View>
            <Pressable disabled={(mode === "signup" && !role) || phone.length !== 10 || busy} onPress={sendOtp} style={[s.primary, ((mode === "signup" && !role) || phone.length !== 10 || busy) && s.disabled]}><Text style={s.primaryText}>{busy ? "Sending code…" : mode === "login" ? "Send login OTP  →" : "Create account with OTP  →"}</Text></Pressable>
          </> : <>
            <View style={s.numberBadge}><Text style={s.numberText}>+91 {phone}</Text></View>
            <Text style={s.label}>6-digit verification code</Text>
            <TextInput style={s.otp} keyboardType="number-pad" autoComplete="one-time-code" maxLength={6} placeholder="••••••" value={otp} onChangeText={(value) => { setOtp(value.replace(/\D/g, "").slice(0, 6)); setMessage(""); }} />
            <Pressable disabled={otp.length !== 6 || busy} onPress={verifyOtp} style={[s.primary, (otp.length !== 6 || busy) && s.disabled]}><Text style={s.primaryText}>{busy ? "Verifying…" : "Verify and continue  →"}</Text></Pressable>
            <View style={s.otpActions}><Pressable onPress={() => { setStep("phone"); setOtp(""); setMessage(""); }}><Text style={s.link}>Change number</Text></Pressable><Pressable disabled={busy} onPress={sendOtp}><Text style={s.link}>Resend code</Text></Pressable></View>
          </>}
          {message ? <Text style={s.message}>{message}</Text> : null}
          <Text style={s.secure}>✳  Your number is used to secure your StubbX account.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#f7f9f5" },
  content: { width: "100%", maxWidth: 560, alignSelf: "center", padding: 20, paddingBottom: 40 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  brandMark: { width: 34, height: 34, borderRadius: 11, backgroundColor: "#286344", alignItems: "center", justifyContent: "center" },
  brandMarkText: { color: "#fff", fontSize: 18, fontWeight: "800" },
  brand: { color: "#17271f", fontSize: 22, fontWeight: "800", letterSpacing: -1 },
  green: { color: "#6b9666" },
  kicker: { color: "#286344", fontSize: 9, fontWeight: "800", letterSpacing: 1.2, marginTop: 38 },
  hero: { color: "#17271f", fontSize: 42, lineHeight: 47, fontWeight: "800", letterSpacing: -2, marginTop: 17 },
  description: { color: "#68766b", fontSize: 13, lineHeight: 21, marginTop: 13, marginBottom: 25 },
  card: { padding: 18, borderWidth: 1, borderColor: "#e7ece5", borderRadius: 19, backgroundColor: "#fff" },
  cardKicker: { color: "#286344", fontSize: 9, fontWeight: "800", letterSpacing: 1.3 },
  cardTitle: { color: "#17271f", fontSize: 22, fontWeight: "800", marginTop: 9 },
  hint: { color: "#738078", fontSize: 11, lineHeight: 17, marginTop: 5 },
  existingRoleNote: { color: "#58705b", backgroundColor: "#f1f6ee", borderWidth: 1, borderColor: "#e3ecdf", borderRadius: 10, padding: 12, fontSize: 10, lineHeight: 16, marginTop: 16 },
  tabs: { flexDirection: "row", padding: 4, borderRadius: 10, backgroundColor: "#f1f5ef", marginTop: 18, marginBottom: 18 },
  tab: { flex: 1, padding: 10, borderRadius: 8, alignItems: "center" },
  activeTab: { backgroundColor: "#fff" },
  tabText: { color: "#738078", fontSize: 11, fontWeight: "700" },
  activeTabText: { color: "#286344" },
  label: { color: "#17271f", fontSize: 11, fontWeight: "800", marginTop: 13, marginBottom: 8 },
  role: { flexDirection: "row", alignItems: "center", gap: 10, padding: 10, borderWidth: 1, borderColor: "#e5eae5", borderRadius: 11, marginBottom: 8 },
  roleSelected: { borderColor: "#91ad8b", backgroundColor: "#f7faf5" },
  roleIcon: { width: 34, height: 34, textAlign: "center", textAlignVertical: "center", overflow: "hidden", borderRadius: 9, backgroundColor: "#eff5ec", fontSize: 19 },
  roleCopy: { flex: 1, gap: 3 },
  roleTitle: { color: "#17271f", fontSize: 12, fontWeight: "800" },
  roleDetail: { color: "#738078", fontSize: 9 },
  roleCheck: { color: "#6c8e62", fontSize: 16, paddingHorizontal: 4 },
  phoneRow: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderColor: "#e1e8df", borderRadius: 10, paddingHorizontal: 12, minHeight: 49 },
  prefix: { color: "#17271f", fontSize: 12, fontWeight: "700" },
  phoneInput: { flex: 1, color: "#17271f", fontSize: 12, paddingVertical: 12, paddingLeft: 10 },
  primary: { backgroundColor: "#286344", minHeight: 48, borderRadius: 10, marginTop: 13, alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.45 },
  primaryText: { color: "#fff", fontSize: 11, fontWeight: "800" },
  numberBadge: { backgroundColor: "#f2f6ef", borderRadius: 9, padding: 12, marginTop: 20 },
  numberText: { color: "#526454", fontSize: 12 },
  otp: { borderWidth: 1, borderColor: "#e1e8df", borderRadius: 10, textAlign: "center", letterSpacing: 9, fontSize: 22, padding: 14, color: "#17271f" },
  otpActions: { flexDirection: "row", justifyContent: "space-between", marginTop: 15 },
  link: { color: "#286344", fontSize: 10, fontWeight: "800" },
  secure: { color: "#879287", fontSize: 9, marginTop: 17 },
  message: { color: "#315c3e", backgroundColor: "#f0f5ed", borderRadius: 8, padding: 10, fontSize: 10, lineHeight: 16, marginTop: 12 },
});
