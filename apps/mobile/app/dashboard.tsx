import { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import type { UserRole } from "@stubbx/shared";
import { createClient } from "../lib/supabase";

type Tab = "overview" | "straw" | "machines" | "listings" | "activity";
type Profile = { id: string; full_name: string | null; phone: string | null; role: UserRole; district: string | null; state: string | null };
type Straw = { id: string; farmer_id: string; title: string; crop_type: string; quantity_tonnes: number; price_per_tonne: number; district: string; state: string; status: string; created_at: string; description: string | null };
type Machine = { id: string; owner_id: string; name: string; machine_type: string; district: string; state: string; hourly_rate: number | null; daily_rate: number | null; available: boolean; status: string; description: string | null };
type Order = { id: string; listing_id: string; buyer_id: string; quantity_tonnes: number; agreed_price_per_tonne: number; status: string; created_at: string };
type Booking = { id: string; machine_listing_id: string; renter_id: string; starts_at: string; ends_at: string; quoted_total: number | null; status: string };

const labels: Record<UserRole, string> = { farmer: "Farmer", machine_owner: "Machine owner", biogas_buyer: "Biogas plant" };
const cash = (value: number | null) => value == null ? "Price on request" : "₹" + Number(value).toLocaleString("en-IN");

export default function Dashboard() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [straw, setStraw] = useState<Straw[]>([]);
  const [machines, setMachines] = useState<Machine[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [tab, setTab] = useState<Tab>("overview");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [strawForm, setStrawForm] = useState({ title: "", crop: "Wheat", quantity: "10", price: "2500", district: "", state: "Haryana" });
  const [machineForm, setMachineForm] = useState({ name: "", type: "Tractor", hourly: "", daily: "", district: "", state: "Haryana" });

  const load = useCallback(async () => {
    try {
      const supabase = createClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) { router.replace("/"); return; }
      const { data: p, error: profileError } = await supabase.from("profiles").select("*").eq("id", auth.user.id).single();
      if (profileError) throw profileError;
      const [s, m, o, b] = await Promise.all([
        supabase.from("straw_listings").select("*").order("created_at", { ascending: false }).limit(100),
        supabase.from("machine_listings").select("*").order("created_at", { ascending: false }).limit(100),
        supabase.from("straw_orders").select("*").order("created_at", { ascending: false }).limit(100),
        supabase.from("machine_bookings").select("*").order("created_at", { ascending: false }).limit(100),
      ]);
      const error = [s.error, m.error, o.error, b.error].find(Boolean);
      if (error) throw error;
      setProfile(p as Profile);
      setStraw((s.data || []) as Straw[]);
      setMachines((m.data || []) as Machine[]);
      setOrders((o.data || []) as Order[]);
      setBookings((b.data || []) as Booking[]);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load your workspace.");
    }
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  const ownStraw = useMemo(() => straw.filter((x) => x.farmer_id === profile?.id), [straw, profile]);
  const ownMachines = useMemo(() => machines.filter((x) => x.owner_id === profile?.id), [machines, profile]);
  const marketStraw = straw.filter((x) => x.status === "active" && x.farmer_id !== profile?.id);
  const marketMachines = machines.filter((x) => x.status === "active" && x.available && x.owner_id !== profile?.id);
  const shownStraw = (tab === "listings" ? ownStraw : marketStraw).filter((x) => [x.title, x.crop_type, x.district].join(" ").toLowerCase().includes(search.toLowerCase()));
  const shownMachines = (tab === "listings" ? ownMachines : marketMachines).filter((x) => [x.name, x.machine_type, x.district].join(" ").toLowerCase().includes(search.toLowerCase()));

  async function signOut() { await createClient().auth.signOut(); router.replace("/"); }

  async function createStraw() {
    if (!profile || !strawForm.title.trim() || Number(strawForm.quantity) <= 0 || Number(strawForm.price) < 0 || !strawForm.district.trim()) {
      setMessage("Add a title, valid quantity and price, and your district."); return;
    }
    setBusy(true);
    const { error } = await createClient().from("straw_listings").insert({
      farmer_id: profile.id, title: strawForm.title.trim(), crop_type: strawForm.crop,
      quantity_tonnes: Number(strawForm.quantity), price_per_tonne: Number(strawForm.price),
      district: strawForm.district.trim(), state: strawForm.state.trim(), status: "active",
    });
    setBusy(false);
    if (error) setMessage(error.message);
    else { setMessage("Straw listing published."); setStrawForm({ title: "", crop: "Wheat", quantity: "10", price: "2500", district: profile.district || "", state: profile.state || "Haryana" }); await load(); }
  }

  async function createMachine() {
    if (!profile || !machineForm.name.trim() || !machineForm.district.trim()) { setMessage("Add a machine name and district."); return; }
    setBusy(true);
    const { error } = await createClient().from("machine_listings").insert({
      owner_id: profile.id, name: machineForm.name.trim(), machine_type: machineForm.type,
      hourly_rate: machineForm.hourly ? Number(machineForm.hourly) : null,
      daily_rate: machineForm.daily ? Number(machineForm.daily) : null,
      district: machineForm.district.trim(), state: machineForm.state.trim(), available: true, status: "active",
    });
    setBusy(false);
    if (error) setMessage(error.message);
    else { setMessage("Machine listing published."); await load(); }
  }

  function requestStraw(item: Straw) {
    if (!profile) return;
    Alert.alert("Request straw", item.title + "\n" + Math.min(1, Number(item.quantity_tonnes)) + " tonne · " + cash(item.price_per_tonne) + " per tonne", [
      { text: "Cancel", style: "cancel" },
      { text: "Send request", onPress: async () => {
        const { error } = await createClient().from("straw_orders").insert({ listing_id: item.id, buyer_id: profile.id, quantity_tonnes: Math.min(1, Number(item.quantity_tonnes)), agreed_price_per_tonne: item.price_per_tonne, status: "requested" });
        if (error) setMessage(error.message); else { setMessage("Purchase request sent."); setTab("activity"); await load(); }
      } },
    ]);
  }

  function requestMachine(item: Machine) {
    if (!profile) return;
    const start = new Date();
    const end = new Date(start.getTime() + 86400000);
    const quote = item.daily_rate == null ? null : Number(item.daily_rate);
    Alert.alert("Request machine", item.name + "\nOne-day request · " + (quote == null ? "Price on request" : cash(quote)), [
      { text: "Cancel", style: "cancel" },
      { text: "Send request", onPress: async () => {
        const { error } = await createClient().from("machine_bookings").insert({ machine_listing_id: item.id, renter_id: profile.id, starts_at: start.toISOString(), ends_at: end.toISOString(), quoted_total: quote, status: "requested" });
        if (error) setMessage(error.message); else { setMessage("Booking request sent."); setTab("activity"); await load(); }
      } },
    ]);
  }

  async function updateOrder(item: Order, status: string) {
    const { error } = await createClient().from("straw_orders").update({ status }).eq("id", item.id);
    if (error) setMessage(error.message); else { setMessage("Order updated."); await load(); }
  }
  async function updateBooking(item: Booking, status: string) {
    const { error } = await createClient().from("machine_bookings").update({ status }).eq("id", item.id);
    if (error) setMessage(error.message); else { setMessage("Booking updated."); await load(); }
  }
  async function toggleStraw(item: Straw) {
    const { error } = await createClient().from("straw_listings").update({ status: item.status === "active" ? "inactive" : "active" }).eq("id", item.id);
    if (error) setMessage(error.message); else await load();
  }
  async function toggleMachine(item: Machine) {
    const status = item.status === "active" ? "inactive" : "active";
    const { error } = await createClient().from("machine_listings").update({ status, available: status === "active" }).eq("id", item.id);
    if (error) setMessage(error.message); else await load();
  }

  if (!profile) return <SafeAreaView style={s.page}><Text style={s.loading}>{message || "Loading your StubbX workspace…"}</Text><Pressable onPress={() => router.replace("/")}><Text style={s.link}>Back to sign in</Text></Pressable></SafeAreaView>;

  const tabs: { key: Tab; label: string }[] = profile.role === "farmer"
    ? [
        { key: "overview", label: "Farm home" },
        { key: "straw", label: "Browse straw" },
        { key: "machines", label: "Find machines" },
        { key: "listings", label: "My straw" },
        { key: "activity", label: "Buyer orders" },
      ]
    : profile.role === "machine_owner"
      ? [
          { key: "overview", label: "Owner home" },
          { key: "machines", label: "Find machines" },
          { key: "listings", label: "My machines" },
          { key: "activity", label: "Rental bookings" },
        ]
      : [
          { key: "overview", label: "Buyer home" },
          { key: "straw", label: "Buy straw" },
          { key: "machines", label: "Find machines" },
          { key: "activity", label: "My requests" },
        ];

  return (
    <SafeAreaView style={s.page}>
      <View style={s.header}>
        <Text style={s.brand}>Stubb<Text style={s.green}>X</Text></Text>
        <Pressable accessibilityRole="button" onPress={signOut} style={s.signOutButton}><Text style={s.signOut}>↪ Sign out</Text></Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.nav} contentContainerStyle={s.navContent}>
        {tabs.map((item) => <Pressable key={item.key} onPress={() => { setTab(item.key); setSearch(""); }} style={[s.navTab, tab === item.key && s.navActive]}><Text style={[s.navText, tab === item.key && s.navActiveText]}>{item.label}</Text></Pressable>)}
      </ScrollView>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {message ? <Pressable onPress={() => setMessage("")} style={s.message}><Text style={s.messageText}>{message}  ×</Text></Pressable> : null}
        {tab === "overview" ? <>
          <Text style={s.kicker}>YOUR FARM NETWORK</Text>
          <Text style={s.title}>Good to have you here{profile.full_name ? ", " + profile.full_name.split(" ")[0] : ""}.</Text>
          <Text style={s.body}>{profile.role === "farmer" ? "Put your crop residue to work and manage your farm listings." : profile.role === "machine_owner" ? "List equipment and manage your incoming rental requests." : "Find straw suppliers and farm machinery for your operations."}</Text>
          <View style={s.stats}>
            <View style={s.stat}><Text style={s.statLabel}>{profile.role === "farmer" ? "My straw listings" : profile.role === "machine_owner" ? "My machines" : "Straw available"}</Text><Text style={s.statValue}>{profile.role === "farmer" ? ownStraw.length : profile.role === "machine_owner" ? ownMachines.length : marketStraw.length}</Text></View>
            <View style={s.stat}><Text style={s.statLabel}>Machines to rent</Text><Text style={s.statValue}>{marketMachines.length}</Text></View>
            <View style={s.stat}><Text style={s.statLabel}>Pending requests</Text><Text style={s.statValue}>{orders.filter(x => x.status === "requested").length + bookings.filter(x => x.status === "requested").length}</Text></View>
            <View style={s.stat}><Text style={s.statLabel}>My activity</Text><Text style={s.statValue}>{orders.filter(x => x.buyer_id === profile.id).length + bookings.filter(x => x.renter_id === profile.id).length}</Text></View>
          </View>
          <Text style={s.sectionTitle}>Quick actions</Text>
          {profile.role === "farmer" ? <Pressable style={s.quick} onPress={() => setTab("listings")}><Text style={s.quickIcon}>＋</Text><View style={s.quickCopy}><Text style={s.quickTitle}>List your straw</Text><Text style={s.quickHint}>Offer crop residue to nearby buyers.</Text></View></Pressable> : null}
          {profile.role === "machine_owner" ? <Pressable style={s.quick} onPress={() => setTab("listings")}><Text style={s.quickIcon}>＋</Text><View style={s.quickCopy}><Text style={s.quickTitle}>List a machine</Text><Text style={s.quickHint}>Make your equipment available for rent.</Text></View></Pressable> : null}
          {profile.role === "biogas_buyer" ? <Pressable style={s.quick} onPress={() => setTab("straw")}><Text style={s.quickIcon}>⌕</Text><View style={s.quickCopy}><Text style={s.quickTitle}>Find straw</Text><Text style={s.quickHint}>Browse crop-residue listings.</Text></View></Pressable> : null}
          <Pressable style={s.quick} onPress={() => setTab("machines")}><Text style={s.quickIcon}>🚜</Text><View style={s.quickCopy}><Text style={s.quickTitle}>Find farm machinery</Text><Text style={s.quickHint}>Explore equipment available nearby.</Text></View></Pressable>
          <Pressable style={s.quick} onPress={() => setTab("activity")}><Text style={s.quickIcon}>⇄</Text><View style={s.quickCopy}><Text style={s.quickTitle}>Track orders and bookings</Text><Text style={s.quickHint}>Review requests and their status.</Text></View></Pressable>
        </> : null}

        {tab === "straw" || (tab === "listings" && profile.role === "farmer") ? <>
          <Text style={s.kicker}>{tab === "listings" ? "YOUR INVENTORY" : "CROP RESIDUE MARKETPLACE"}</Text>
          <Text style={s.title}>{tab === "listings" ? "My straw listings" : "Find straw near you."}</Text>
          {tab === "listings" && profile.role === "farmer" ? <View style={s.form}>
            <Text style={s.sectionTitle}>Create a straw listing</Text>
            <TextInput style={s.field} placeholder="Listing title" value={strawForm.title} onChangeText={v => setStrawForm({...strawForm,title:v})}/>
            <TextInput style={s.field} placeholder="Crop type (Wheat, Paddy…)" value={strawForm.crop} onChangeText={v => setStrawForm({...strawForm,crop:v})}/>
            <TextInput style={s.field} placeholder="Quantity in tonnes" keyboardType="decimal-pad" value={strawForm.quantity} onChangeText={v => setStrawForm({...strawForm,quantity:v})}/>
            <TextInput style={s.field} placeholder="Price per tonne (₹)" keyboardType="decimal-pad" value={strawForm.price} onChangeText={v => setStrawForm({...strawForm,price:v})}/>
            <TextInput style={s.field} placeholder="District" value={strawForm.district} onChangeText={v => setStrawForm({...strawForm,district:v})}/>
            <TextInput style={s.field} placeholder="State" value={strawForm.state} onChangeText={v => setStrawForm({...strawForm,state:v})}/>
            <Pressable disabled={busy} style={s.primary} onPress={createStraw}><Text style={s.primaryText}>{busy ? "Publishing…" : "Publish straw listing"}</Text></Pressable>
          </View> : null}
          {tab === "straw" ? <TextInput style={s.field} placeholder="Search crop or district" value={search} onChangeText={setSearch}/> : null}
          {shownStraw.map(item => <View style={s.card} key={item.id}><View style={s.cardTop}><Text style={s.tag}>🌾 {item.crop_type}</Text><Text style={s.status}>{item.status}</Text></View><Text style={s.cardTitle}>{item.title}</Text><Text style={s.subtle}>⌖ {item.district}, {item.state}</Text><View style={s.metrics}><View><Text style={s.metricLabel}>Quantity</Text><Text style={s.metricValue}>{item.quantity_tonnes} tonnes</Text></View><View><Text style={s.metricLabel}>Per tonne</Text><Text style={s.metricValue}>{cash(item.price_per_tonne)}</Text></View></View>{tab === "listings" ? <Pressable style={s.lightButton} onPress={() => toggleStraw(item)}><Text style={s.lightText}>{item.status === "active" ? "Pause listing" : "Activate listing"}</Text></Pressable> : <Pressable style={s.primary} onPress={() => requestStraw(item)}><Text style={s.primaryText}>Request 1 tonne</Text></Pressable>}</View>)}
          {!shownStraw.length ? <Text style={s.empty}>No straw listings found yet.</Text> : null}
        </> : null}

        {tab === "machines" || (tab === "listings" && profile.role === "machine_owner") ? <>
          <Text style={s.kicker}>{tab === "listings" ? "YOUR EQUIPMENT" : "FARM MACHINERY MARKETPLACE"}</Text>
          <Text style={s.title}>{tab === "listings" ? "My machines" : "Find a machine."}</Text>
          {tab === "listings" && profile.role === "machine_owner" ? <View style={s.form}>
            <Text style={s.sectionTitle}>List your machine</Text>
            <TextInput style={s.field} placeholder="Machine name" value={machineForm.name} onChangeText={v => setMachineForm({...machineForm,name:v})}/>
            <TextInput style={s.field} placeholder="Machine type" value={machineForm.type} onChangeText={v => setMachineForm({...machineForm,type:v})}/>
            <TextInput style={s.field} placeholder="Hourly rate (₹)" keyboardType="decimal-pad" value={machineForm.hourly} onChangeText={v => setMachineForm({...machineForm,hourly:v})}/>
            <TextInput style={s.field} placeholder="Daily rate (₹)" keyboardType="decimal-pad" value={machineForm.daily} onChangeText={v => setMachineForm({...machineForm,daily:v})}/>
            <TextInput style={s.field} placeholder="District" value={machineForm.district} onChangeText={v => setMachineForm({...machineForm,district:v})}/>
            <TextInput style={s.field} placeholder="State" value={machineForm.state} onChangeText={v => setMachineForm({...machineForm,state:v})}/>
            <Pressable disabled={busy} style={s.primary} onPress={createMachine}><Text style={s.primaryText}>{busy ? "Publishing…" : "Publish machine"}</Text></Pressable>
          </View> : null}
          {tab === "machines" ? <TextInput style={s.field} placeholder="Search machine or district" value={search} onChangeText={setSearch}/> : null}
          {shownMachines.map(item => <View style={s.card} key={item.id}><View style={s.cardTop}><Text style={s.tag}>🚜 {item.machine_type}</Text><Text style={s.status}>{item.available ? "Available" : "Unavailable"}</Text></View><Text style={s.cardTitle}>{item.name}</Text><Text style={s.subtle}>⌖ {item.district}, {item.state}</Text><View style={s.metrics}><View><Text style={s.metricLabel}>Hourly</Text><Text style={s.metricValue}>{cash(item.hourly_rate)}</Text></View><View><Text style={s.metricLabel}>Daily</Text><Text style={s.metricValue}>{cash(item.daily_rate)}</Text></View></View>{tab === "listings" ? <Pressable style={s.lightButton} onPress={() => toggleMachine(item)}><Text style={s.lightText}>{item.status === "active" ? "Pause listing" : "Activate listing"}</Text></Pressable> : <Pressable style={s.primary} onPress={() => requestMachine(item)}><Text style={s.primaryText}>Request one-day booking</Text></Pressable>}</View>)}
          {!shownMachines.length ? <Text style={s.empty}>No machines found yet.</Text> : null}
        </> : null}

        {tab === "activity" ? <>
          <Text style={s.kicker}>YOUR ACTIVITY</Text><Text style={s.title}>Orders & bookings.</Text><Text style={s.body}>Review purchase requests and equipment rentals.</Text>
          <Text style={s.sectionTitle}>Straw orders</Text>
          {orders.map(item => { const listing = straw.find(x => x.id === item.listing_id); const owner = profile.role === "farmer"; return <View style={s.card} key={item.id}><Text style={s.cardTitle}>{listing?.title || "Straw order"}</Text><Text style={s.subtle}>{item.quantity_tonnes} tonnes · {cash(item.agreed_price_per_tonne)} / tonne</Text><Text style={s.status}>{item.status.replaceAll("_"," ")}</Text>{owner && item.status === "requested" ? <View style={s.actionRow}><Pressable onPress={() => updateOrder(item,"accepted")} style={s.primary}><Text style={s.primaryText}>Accept</Text></Pressable><Pressable onPress={() => updateOrder(item,"rejected")} style={s.lightButton}><Text style={s.lightText}>Decline</Text></Pressable></View> : null}{owner && item.status === "accepted" ? <Pressable style={s.primary} onPress={() => updateOrder(item,"ready_for_pickup")}><Text style={s.primaryText}>Mark ready for pickup</Text></Pressable> : null}{owner && item.status === "ready_for_pickup" ? <Pressable style={s.primary} onPress={() => updateOrder(item,"completed")}><Text style={s.primaryText}>Mark completed</Text></Pressable> : null}</View>; })}
          {!orders.length ? <Text style={s.empty}>No straw orders yet.</Text> : null}
          <Text style={s.sectionTitle}>Machine bookings</Text>
          {bookings.map(item => { const machine = machines.find(x => x.id === item.machine_listing_id); const owner = profile.role === "machine_owner"; return <View style={s.card} key={item.id}><Text style={s.cardTitle}>{machine?.name || "Machine booking"}</Text><Text style={s.subtle}>{new Date(item.starts_at).toLocaleDateString("en-IN")} – {new Date(item.ends_at).toLocaleDateString("en-IN")}</Text><Text style={s.status}>{item.status.replaceAll("_"," ")}</Text>{owner && item.status === "requested" ? <View style={s.actionRow}><Pressable onPress={() => updateBooking(item,"accepted")} style={s.primary}><Text style={s.primaryText}>Accept</Text></Pressable><Pressable onPress={() => updateBooking(item,"rejected")} style={s.lightButton}><Text style={s.lightText}>Decline</Text></Pressable></View> : null}{owner && item.status === "accepted" ? <Pressable style={s.primary} onPress={() => updateBooking(item,"in_progress")}><Text style={s.primaryText}>Start rental</Text></Pressable> : null}{owner && item.status === "in_progress" ? <Pressable style={s.primary} onPress={() => updateBooking(item,"completed")}><Text style={s.primaryText}>Mark completed</Text></Pressable> : null}</View>; })}
          {!bookings.length ? <Text style={s.empty}>No machine bookings yet.</Text> : null}
        </> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#f7f9f5" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, paddingVertical: 13, backgroundColor: "#fff" },
  brand: { color: "#17271f", fontSize: 22, fontWeight: "800" },
  green: { color: "#6b9666" },
  signOutButton: { borderWidth: 1, borderColor: "#dfe8dc", backgroundColor: "#f7faf5", borderRadius: 9, paddingVertical: 9, paddingHorizontal: 11 },
  signOut: { color: "#286344", fontSize: 11, fontWeight: "800" },
  nav: { flexGrow: 0, backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: "#e7ece5" },
  navContent: { paddingHorizontal: 12, paddingBottom: 10, gap: 6 },
  navTab: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 9 },
  navActive: { backgroundColor: "#edf4e9" },
  navText: { color: "#718071", fontSize: 10, fontWeight: "700" },
  navActiveText: { color: "#286344" },
  content: { width: "100%", maxWidth: 620, alignSelf: "center", padding: 18, paddingBottom: 45 },
  loading: { color: "#738078", fontSize: 12, textAlign: "center", marginTop: 90 },
  kicker: { color: "#286344", fontSize: 9, fontWeight: "800", letterSpacing: 1.3, marginTop: 15 },
  title: { color: "#17271f", fontSize: 29, lineHeight: 35, fontWeight: "800", marginTop: 10 },
  body: { color: "#738078", fontSize: 11, lineHeight: 18, marginTop: 7 },
  stats: { flexDirection: "row", flexWrap: "wrap", gap: 9, marginTop: 19 },
  stat: { width: "48%", flexGrow: 1, padding: 13, borderRadius: 12, borderWidth: 1, borderColor: "#e7ece5", backgroundColor: "#fff" },
  statLabel: { color: "#778378", fontSize: 9 },
  statValue: { color: "#17271f", fontSize: 25, fontWeight: "800", marginTop: 7 },
  sectionTitle: { color: "#17271f", fontSize: 15, fontWeight: "800", marginTop: 22, marginBottom: 10 },
  quick: { flexDirection: "row", alignItems: "center", gap: 12, padding: 13, backgroundColor: "#fff", borderWidth: 1, borderColor: "#e7ece5", borderRadius: 12, marginBottom: 9 },
  quickIcon: { width: 34, height: 34, overflow: "hidden", textAlign: "center", textAlignVertical: "center", backgroundColor: "#eff5ec", borderRadius: 9, color: "#286344", fontSize: 18 },
  quickCopy: { flex: 1, gap: 3 },
  quickTitle: { color: "#17271f", fontSize: 11, fontWeight: "800" },
  quickHint: { color: "#738078", fontSize: 9 },
  form: { marginTop: 16, padding: 14, borderWidth: 1, borderColor: "#e7ece5", borderRadius: 13, backgroundColor: "#fff" },
  field: { borderWidth: 1, borderColor: "#e1e8df", borderRadius: 9, backgroundColor: "#fff", paddingHorizontal: 12, paddingVertical: 11, color: "#17271f", fontSize: 11, marginTop: 8 },
  primary: { backgroundColor: "#286344", borderRadius: 9, alignItems: "center", justifyContent: "center", paddingVertical: 12, paddingHorizontal: 13, marginTop: 10 },
  primaryText: { color: "#fff", fontSize: 10, fontWeight: "800" },
  card: { marginTop: 12, padding: 15, borderRadius: 13, borderWidth: 1, borderColor: "#e7ece5", backgroundColor: "#fff" },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  tag: { color: "#526c52", fontSize: 10, fontWeight: "800" },
  status: { color: "#6b865d", backgroundColor: "#eff5eb", overflow: "hidden", borderRadius: 20, paddingHorizontal: 8, paddingVertical: 4, fontSize: 9, textTransform: "capitalize", marginTop: 8, alignSelf: "flex-start" },
  cardTitle: { color: "#17271f", fontSize: 14, fontWeight: "800", marginTop: 10 },
  subtle: { color: "#788479", fontSize: 10, marginTop: 5 },
  metrics: { flexDirection: "row", gap: 30, marginTop: 14, paddingTop: 11, borderTopWidth: 1, borderTopColor: "#eef1ec" },
  metricLabel: { color: "#879287", fontSize: 9 },
  metricValue: { color: "#17271f", fontSize: 11, fontWeight: "800", marginTop: 4 },
  lightButton: { alignSelf: "flex-start", paddingVertical: 10, paddingHorizontal: 13, borderWidth: 1, borderColor: "#dfe7dc", borderRadius: 8, marginTop: 11 },
  lightText: { color: "#48644d", fontSize: 10, fontWeight: "800" },
  empty: { color: "#879287", fontSize: 11, textAlign: "center", padding: 25 },
  actionRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  message: { backgroundColor: "#f0f5ed", borderRadius: 9, padding: 10, marginBottom: 10 },
  messageText: { color: "#315c3e", fontSize: 10, lineHeight: 16 },
  link: { color: "#286344", textAlign: "center", marginTop: 15, fontSize: 11, fontWeight: "800" },
});
