"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { UserRole } from "@stubbx/shared";
import { createClient } from "@/lib/supabase/client";

type PageKey = "overview" | "straw" | "machines" | "listings" | "requests" | "profile";
type Profile = { id: string; full_name: string | null; phone: string | null; role: UserRole; district: string | null; state: string | null };
type StrawListing = { id: string; farmer_id: string; title: string; crop_type: string; quantity_tonnes: number; price_per_tonne: number; description: string | null; district: string; state: string; pickup_address: string | null; status: string; created_at: string };
type MachineListing = { id: string; owner_id: string; name: string; machine_type: string; description: string | null; hourly_rate: number | null; daily_rate: number | null; district: string; state: string; available: boolean; status: string; created_at: string };
type StrawOrder = { id: string; listing_id: string; buyer_id: string; quantity_tonnes: number; agreed_price_per_tonne: number; status: string; created_at: string };
type MachineBooking = { id: string; machine_listing_id: string; renter_id: string; starts_at: string; ends_at: string; quoted_total: number | null; status: string; created_at: string };
type Notice = { id: string; title: string; body: string; read_at: string | null; created_at: string };

const roleNames: Record<UserRole, string> = { farmer: "Farmer", machine_owner: "Machine owner", biogas_buyer: "Biogas plant" };
const pageNames: Record<PageKey, string> = { overview: "Overview", straw: "Straw marketplace", machines: "Machine rentals", listings: "My listings", requests: "Orders & bookings", profile: "My profile" };
const money = (value: number | null | undefined) => value == null ? "Price on request" : "₹" + Number(value).toLocaleString("en-IN");
const dateLabel = (value: string) => new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default function Dashboard() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [straw, setStraw] = useState<StrawListing[]>([]);
  const [machines, setMachines] = useState<MachineListing[]>([]);
  const [orders, setOrders] = useState<StrawOrder[]>([]);
  const [bookings, setBookings] = useState<MachineBooking[]>([]);
  const [notifications, setNotifications] = useState<Notice[]>([]);
  const [page, setPage] = useState<PageKey>("overview");
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [orderTarget, setOrderTarget] = useState<StrawListing | null>(null);
  const [bookingTarget, setBookingTarget] = useState<MachineListing | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const { data: auth, error: authError } = await supabase.auth.getUser();
      if (authError || !auth.user) {
        router.replace("/");
        return;
      }
      const { data: p, error: profileError } = await supabase.from("profiles").select("*").eq("id", auth.user.id).single();
      if (profileError) throw profileError;

      const [strawResult, machineResult, orderResult, bookingResult, noticeResult] = await Promise.all([
        supabase.from("straw_listings").select("*").order("created_at", { ascending: false }).limit(100),
        supabase.from("machine_listings").select("*").order("created_at", { ascending: false }).limit(100),
        supabase.from("straw_orders").select("*").order("created_at", { ascending: false }).limit(100),
        supabase.from("machine_bookings").select("*").order("created_at", { ascending: false }).limit(100),
        supabase.from("notifications").select("*").order("created_at", { ascending: false }).limit(30),
      ]);
      const firstError = [strawResult.error, machineResult.error, orderResult.error, bookingResult.error, noticeResult.error].find(Boolean);
      if (firstError) throw firstError;

      setProfile(p as Profile);
      setStraw((strawResult.data || []) as StrawListing[]);
      setMachines((machineResult.data || []) as MachineListing[]);
      setOrders((orderResult.data || []) as StrawOrder[]);
      setBookings((bookingResult.data || []) as MachineBooking[]);
      setNotifications((noticeResult.data || []) as Notice[]);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not load your StubbX workspace.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => { void loadData(); }, [loadData]);

  const ownStraw = useMemo(() => straw.filter((item) => item.farmer_id === profile?.id), [straw, profile]);
  const ownMachines = useMemo(() => machines.filter((item) => item.owner_id === profile?.id), [machines, profile]);
  const marketStraw = useMemo(() => straw.filter((item) => item.status === "active" && item.farmer_id !== profile?.id), [straw, profile]);
  const marketMachines = useMemo(() => machines.filter((item) => item.status === "active" && item.available && item.owner_id !== profile?.id), [machines, profile]);
  const pendingOrders = orders.filter((item) => item.status === "requested");
  const pendingBookings = bookings.filter((item) => item.status === "requested");
  const visibleStraw = (page === "listings" ? ownStraw : marketStraw).filter((item) => [item.title, item.crop_type, item.district, item.state].join(" ").toLowerCase().includes(search.toLowerCase()));
  const visibleMachines = (page === "listings" ? ownMachines : marketMachines).filter((item) => [item.name, item.machine_type, item.district, item.state].join(" ").toLowerCase().includes(search.toLowerCase()));

  async function signOut() {
    await createClient().auth.signOut();
    router.replace("/");
    router.refresh();
  }

  async function submitStraw(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const quantity = Number(values.get("quantity"));
    const price = Number(values.get("price"));
    if (quantity <= 0 || price < 0) { setNotice("Enter a valid quantity and price."); return; }
    setBusy(true); setNotice("");
    const { error } = await createClient().from("straw_listings").insert({
      farmer_id: profile.id,
      title: String(values.get("title") || "").trim(),
      crop_type: String(values.get("crop") || "").trim(),
      quantity_tonnes: quantity,
      price_per_tonne: price,
      district: String(values.get("district") || profile.district || "").trim(),
      state: String(values.get("state") || profile.state || "").trim(),
      pickup_address: String(values.get("address") || "").trim() || null,
      description: String(values.get("description") || "").trim() || null,
      status: "active",
    });
    setBusy(false);
    if (error) { setNotice(error.message); return; }
    form.reset(); setNotice("Your straw listing is live."); setPage("listings"); await loadData();
  }

  async function submitMachine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true); setNotice("");
    const hourly = String(values.get("hourly") || "").trim();
    const daily = String(values.get("daily") || "").trim();
    const { error } = await createClient().from("machine_listings").insert({
      owner_id: profile.id,
      name: String(values.get("name") || "").trim(),
      machine_type: String(values.get("type") || "").trim(),
      description: String(values.get("description") || "").trim() || null,
      hourly_rate: hourly ? Number(hourly) : null,
      daily_rate: daily ? Number(daily) : null,
      district: String(values.get("district") || profile.district || "").trim(),
      state: String(values.get("state") || profile.state || "").trim(),
      available: true,
      status: "active",
    });
    setBusy(false);
    if (error) { setNotice(error.message); return; }
    form.reset(); setNotice("Your machine is now listed."); setPage("listings"); await loadData();
  }

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || !orderTarget) return;
    const values = new FormData(event.currentTarget);
    const quantity = Number(values.get("quantity"));
    if (quantity <= 0 || quantity > Number(orderTarget.quantity_tonnes)) { setNotice("Enter a quantity within the available stock."); return; }
    setBusy(true);
    const { error } = await createClient().from("straw_orders").insert({
      listing_id: orderTarget.id,
      buyer_id: profile.id,
      quantity_tonnes: quantity,
      agreed_price_per_tonne: orderTarget.price_per_tonne,
      status: "requested",
    });
    setBusy(false);
    if (error) { setNotice(error.message); return; }
    setOrderTarget(null); setNotice("Purchase request sent to the farmer."); setPage("requests"); await loadData();
  }

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || !bookingTarget) return;
    const values = new FormData(event.currentTarget);
    const starts = String(values.get("starts") || "");
    const ends = String(values.get("ends") || "");
    if (!starts || !ends || new Date(ends) <= new Date(starts)) { setNotice("Choose a valid booking start and end time."); return; }
    const days = Math.max(1, Math.ceil((new Date(ends).getTime() - new Date(starts).getTime()) / 86400000));
    const quote = bookingTarget.daily_rate == null ? null : days * Number(bookingTarget.daily_rate);
    setBusy(true);
    const { error } = await createClient().from("machine_bookings").insert({
      machine_listing_id: bookingTarget.id,
      renter_id: profile.id,
      starts_at: new Date(starts).toISOString(),
      ends_at: new Date(ends).toISOString(),
      quoted_total: quote,
      status: "requested",
    });
    setBusy(false);
    if (error) { setNotice(error.message); return; }
    setBookingTarget(null); setNotice("Booking request sent to the machine owner."); setPage("requests"); await loadData();
  }

  async function changeOrderStatus(id: string, status: string) {
    setBusy(true);
    const { error } = await createClient().from("straw_orders").update({ status }).eq("id", id);
    setBusy(false);
    if (error) setNotice(error.message); else { setNotice("Order updated."); await loadData(); }
  }

  async function changeBookingStatus(id: string, status: string) {
    setBusy(true);
    const { error } = await createClient().from("machine_bookings").update({ status }).eq("id", id);
    setBusy(false);
    if (error) setNotice(error.message); else { setNotice("Booking updated."); await loadData(); }
  }

  async function changeListingStatus(table: "straw_listings" | "machine_listings", id: string, status: string) {
    setBusy(true);
    const { error } = await createClient().from(table).update(table === "straw_listings" ? { status } : { status, available: status === "active" }).eq("id", id);
    setBusy(false);
    if (error) setNotice(error.message); else { setNotice("Listing status updated."); await loadData(); }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    const values = new FormData(event.currentTarget);
    setBusy(true);
    const { error } = await createClient().from("profiles").update({
      full_name: String(values.get("full_name") || "").trim() || null,
      district: String(values.get("district") || "").trim() || null,
      state: String(values.get("state") || "").trim() || null,
    }).eq("id", profile.id);
    setBusy(false);
    if (error) setNotice(error.message); else { setNotice("Profile saved."); await loadData(); }
  }

  async function markNotificationRead(id: string) {
    const { error } = await createClient().from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id);
    if (error) setNotice(error.message); else await loadData();
  }

  if (loading && !profile) {
    return <main className="workspace-loading"><div className="loading-mark">S</div><p>Preparing your StubbX workspace…</p></main>;
  }

  if (!profile) {
    return <main className="workspace-loading"><p>{notice || "Your profile could not be loaded."}</p><button className="button-primary" onClick={() => router.replace("/")}>Back to sign in</button></main>;
  }

  const unread = notifications.filter((item) => !item.read_at).length;
  const navItems: PageKey[] = profile.role === "farmer"
    ? ["overview", "machines", "listings", "requests", "profile"]
    : profile.role === "machine_owner"
      ? ["overview", "listings", "requests", "profile"]
      : ["overview", "straw", "machines", "requests", "profile"];
  const navLabel = (item: PageKey) => {
    const labels: Record<UserRole, Record<PageKey, string>> = {
      farmer: { overview: "Farm overview", straw: "Buy straw", machines: "Find machinery", listings: "My straw", requests: "Buyer orders", profile: "My profile" },
      machine_owner: { overview: "Owner overview", straw: "Buy straw", machines: "Find machinery", listings: "My machines", requests: "Rental bookings", profile: "My profile" },
      biogas_buyer: { overview: "Buyer overview", straw: "Buy straw", machines: "Find machinery", listings: "My listings", requests: "My requests", profile: "My profile" },
    };
    return labels[profile.role][item];
  };

  return (
    <main className="workspace">
      <aside className="workspace-sidebar">
        <a className="workspace-brand" href="/"><span className="logo-symbol">S</span><span>Stubb<span className="logo-x">X</span></span></a>
        <div className="sidebar-caption">YOUR FARM NETWORK</div>
        <div className="sidebar-nav">
          {navItems.map((item) => (
            <button key={item} className={"sidebar-link " + (page === item ? "active" : "")} onClick={() => { setPage(item); setSearch(""); }}>
              <span className="sidebar-icon">{({ overview: "⌂", straw: "▤", machines: "🚜", listings: "▣", requests: "⇄", profile: "◉" } as Record<PageKey, string>)[item]}</span>
              <span>{navLabel(item)}</span>
              {item === "requests" && (pendingOrders.length + pendingBookings.length) > 0 ? <b className="nav-count">{pendingOrders.length + pendingBookings.length}</b> : null}
            </button>
          ))}
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-help"><span>🌱</span><strong>Grow with StubbX</strong><small>Make every harvest count.</small></div>
          <button className="sidebar-signout" onClick={signOut}>↪ Sign out</button>
        </div>
      </aside>

      <section className="workspace-main">
        <header className="workspace-topbar">
          <div><span className="topbar-crumb">STUBBX /</span> {navLabel(page)}</div>
          <div className="topbar-right">
            <button className="notification-button" onClick={() => setPage("requests")} aria-label="Open activity">♧{unread > 0 ? <i>{unread}</i> : null}</button>
            <div className="user-chip"><span className="avatar">{(profile.full_name || roleNames[profile.role]).slice(0, 1).toUpperCase()}</span><span><strong>{profile.full_name || roleNames[profile.role]}</strong><small>{roleNames[profile.role]}</small></span></div>
            <button type="button" className="topbar-signout" onClick={signOut} aria-label="Sign out of StubbX">↪ <span>Sign out</span></button>
          </div>
        </header>

        <div className="workspace-content">
          {notice ? <div className="workspace-notice" role="status"><span>{notice}</span><button onClick={() => setNotice("")}>×</button></div> : null}

          {page === "overview" ? (
            <>
              {profile.role === "farmer" ? (
                <section className="role-dashboard farmer-dashboard">
                  <div className="role-hero">
                    <div className="role-hero-copy">
                      <span className="role-overline">🌾 FARMER WORKSPACE · FIELD OPERATIONS</span>
                      <h1>Make your harvest work harder.</h1>
                      <p>List the straw left after harvest, connect with biogas buyers, and find farm machinery for your next season.</p>
                      <div className="role-hero-actions">
                        <button className="button-primary" onClick={() => setPage("listings")}>＋ List your straw</button>
                        <button className="button-light" onClick={() => setPage("machines")}>Find a machine ↗</button>
                      </div>
                    </div>
                    <div className="role-hero-visual farmer-visual"><span>🌾</span><small>YOUR FIELD<br/>YOUR HARVEST<br/>YOUR MARKET</small></div>
                  </div>
                  <div className="role-summary-grid">
                    <article className="role-summary-card"><span className="summary-icon green">▤</span><small>My straw listings</small><strong>{ownStraw.length}</strong><span>{ownStraw.filter((item) => item.status === "active").length} currently active</span></article>
                    <article className="role-summary-card"><span className="summary-icon gold">↗</span><small>Buyer requests</small><strong>{pendingOrders.length}</strong><span>Waiting for your response</span></article>
                    <article className="role-summary-card"><span className="summary-icon blue">🚜</span><small>Machine bookings</small><strong>{bookings.filter((item) => item.renter_id === profile.id).length}</strong><span>Equipment requests you made</span></article>
                  </div>
                  <div className="role-content-grid">
                    <section className="role-panel">
                      <div className="role-panel-head"><div><span className="card-kicker">INCOMING FROM BUYERS</span><h2>Buyer requests</h2></div><button className="inline-link" onClick={() => setPage("requests")}>Manage orders →</button></div>
                      {orders.length ? orders.slice(0, 4).map((item) => {
                        const listing = straw.find((entry) => entry.id === item.listing_id);
                        return <div className="role-record" key={item.id}><span className="record-icon">🌾</span><div><strong>{listing?.title || "Your straw listing"}</strong><small>{Number(item.quantity_tonnes).toLocaleString("en-IN")} tonnes · {money(item.agreed_price_per_tonne)} / tonne</small></div><span className={"status-pill " + item.status}>{item.status.replaceAll("_", " ")}</span></div>;
                      }) : <div className="role-empty"><span>📭</span><strong>No buyer requests yet</strong><p>When a biogas plant requests your straw, the order will appear here.</p></div>}
                    </section>
                    <section className="role-panel">
                      <div className="role-panel-head"><div><span className="card-kicker">YOUR HARVEST INVENTORY</span><h2>My straw listings</h2></div><button className="inline-link" onClick={() => setPage("listings")}>View all →</button></div>
                      {ownStraw.length ? ownStraw.slice(0, 4).map((item) => <div className="role-record" key={item.id}><span className="record-icon">🌾</span><div><strong>{item.title}</strong><small>{item.district}, {item.state} · {Number(item.quantity_tonnes).toLocaleString("en-IN")} tonnes</small></div><span className={"status-pill " + item.status}>{item.status}</span></div>) : <div className="role-empty"><span>🌱</span><strong>Your first listing starts here</strong><p>Add crop type, available quantity, price and pickup location to reach buyers.</p><button className="button-primary small-button" onClick={() => setPage("listings")}>Create straw listing</button></div>}
                    </section>
                  </div>
                </section>
              ) : null}

              {profile.role === "machine_owner" ? (
                <section className="role-dashboard machine-dashboard">
                  <div className="role-hero">
                    <div className="role-hero-copy">
                      <span className="role-overline">🚜 MACHINE OWNER WORKSPACE · EQUIPMENT OPERATIONS</span>
                      <h1>Keep your machines working.</h1>
                      <p>Show farmers what you have available, set your rental rates, and manage every booking from one place.</p>
                      <div className="role-hero-actions">
                        <button className="button-primary" onClick={() => setPage("listings")}>＋ List a machine</button>
                        <button className="button-light" onClick={() => setPage("requests")}>Review bookings ↗</button>
                      </div>
                    </div>
                    <div className="role-hero-visual machine-visual"><span>🚜</span><small>YOUR EQUIPMENT<br/>YOUR AVAILABILITY<br/>YOUR BOOKINGS</small></div>
                  </div>
                  <div className="role-summary-grid">
                    <article className="role-summary-card"><span className="summary-icon green">🚜</span><small>My machines</small><strong>{ownMachines.length}</strong><span>Equipment in your fleet</span></article>
                    <article className="role-summary-card"><span className="summary-icon gold">✓</span><small>Available now</small><strong>{ownMachines.filter((item) => item.available && item.status === "active").length}</strong><span>Visible to nearby farmers</span></article>
                    <article className="role-summary-card"><span className="summary-icon blue">◷</span><small>Booking requests</small><strong>{pendingBookings.length}</strong><span>Waiting for your response</span></article>
                  </div>
                  <div className="role-content-grid">
                    <section className="role-panel">
                      <div className="role-panel-head"><div><span className="card-kicker">RENTAL ACTIVITY</span><h2>Incoming bookings</h2></div><button className="inline-link" onClick={() => setPage("requests")}>Manage bookings →</button></div>
                      {bookings.length ? bookings.slice(0, 4).map((item) => {
                        const machine = machines.find((entry) => entry.id === item.machine_listing_id);
                        return <div className="role-record" key={item.id}><span className="record-icon">🚜</span><div><strong>{machine?.name || "Your machine"}</strong><small>{dateLabel(item.starts_at)} – {dateLabel(item.ends_at)}</small></div><span className={"status-pill " + item.status}>{item.status.replaceAll("_", " ")}</span></div>;
                      }) : <div className="role-empty"><span>🗓️</span><strong>No bookings yet</strong><p>When farmers or biogas plants request your equipment, you can accept or decline it here.</p></div>}
                    </section>
                    <section className="role-panel">
                      <div className="role-panel-head"><div><span className="card-kicker">YOUR EQUIPMENT</span><h2>Machine listings</h2></div><button className="inline-link" onClick={() => setPage("listings")}>Manage machines →</button></div>
                      {ownMachines.length ? ownMachines.slice(0, 4).map((item) => <div className="role-record" key={item.id}><span className="record-icon">⚙️</span><div><strong>{item.name}</strong><small>{item.machine_type} · {item.district}, {item.state}</small></div><span className={"status-pill " + (item.available && item.status === "active" ? "active" : "inactive")}>{item.available && item.status === "active" ? "Available" : "Paused"}</span></div>) : <div className="role-empty"><span>🚜</span><strong>Add your first machine</strong><p>List your tractor, seeder, baler or other equipment with hourly or daily rates.</p><button className="button-primary small-button" onClick={() => setPage("listings")}>List a machine</button></div>}
                    </section>
                  </div>
                </section>
              ) : null}

              {profile.role === "biogas_buyer" ? (
                <section className="role-dashboard buyer-dashboard">
                  <div className="role-hero">
                    <div className="role-hero-copy">
                      <span className="role-overline">🏭 BIOGAS PLANT WORKSPACE · PROCUREMENT</span>
                      <h1>Source the straw your plant needs.</h1>
                      <p>Discover crop residue from nearby farms, compare available quantities and prices, and keep your procurement requests moving.</p>
                      <div className="role-hero-actions">
                        <button className="button-primary" onClick={() => setPage("straw")}>Browse straw supply ↗</button>
                        <button className="button-light" onClick={() => setPage("requests")}>Track purchases</button>
                      </div>
                    </div>
                    <div className="role-hero-visual buyer-visual"><span>🏭</span><small>LOCAL SUPPLY<br/>CLEAR QUANTITIES<br/>READY FOR PICKUP</small></div>
                  </div>
                  <div className="role-summary-grid">
                    <article className="role-summary-card"><span className="summary-icon green">🌾</span><small>Active straw listings</small><strong>{marketStraw.length}</strong><span>Available to browse</span></article>
                    <article className="role-summary-card"><span className="summary-icon gold">⇄</span><small>My purchase requests</small><strong>{orders.filter((item) => item.buyer_id === profile.id).length}</strong><span>{pendingOrders.length} awaiting response</span></article>
                    <article className="role-summary-card"><span className="summary-icon blue">🚜</span><small>Machines available</small><strong>{marketMachines.length}</strong><span>For farm operations</span></article>
                  </div>
                  <div className="role-content-grid">
                    <section className="role-panel">
                      <div className="role-panel-head"><div><span className="card-kicker">AVAILABLE FROM FARMERS</span><h2>Recently listed straw</h2></div><button className="inline-link" onClick={() => setPage("straw")}>Explore marketplace →</button></div>
                      {marketStraw.length ? marketStraw.slice(0, 4).map((item) => <div className="role-record" key={item.id}><span className="record-icon">🌾</span><div><strong>{item.title}</strong><small>{item.district}, {item.state} · {Number(item.quantity_tonnes).toLocaleString("en-IN")} tonnes</small></div><strong className="record-price">{money(item.price_per_tonne)}/t</strong></div>) : <div className="role-empty"><span>🌾</span><strong>No straw listings available yet</strong><p>New farmer listings will appear here when they are published.</p></div>}
                    </section>
                    <section className="role-panel">
                      <div className="role-panel-head"><div><span className="card-kicker">YOUR PROCUREMENT</span><h2>Purchase requests</h2></div><button className="inline-link" onClick={() => setPage("requests")}>View requests →</button></div>
                      {orders.filter((item) => item.buyer_id === profile.id).length ? orders.filter((item) => item.buyer_id === profile.id).slice(0, 4).map((item) => {
                        const listing = straw.find((entry) => entry.id === item.listing_id);
                        return <div className="role-record" key={item.id}><span className="record-icon">⇄</span><div><strong>{listing?.title || "Straw purchase"}</strong><small>{Number(item.quantity_tonnes).toLocaleString("en-IN")} tonnes · {dateLabel(item.created_at)}</small></div><span className={"status-pill " + item.status}>{item.status.replaceAll("_", " ")}</span></div>;
                      }) : <div className="role-empty"><span>📋</span><strong>No purchase requests yet</strong><p>Send a request from a straw listing to start tracking procurement here.</p><button className="button-primary small-button" onClick={() => setPage("straw")}>Find straw</button></div>}
                    </section>
                  </div>
                </section>
              ) : null}

              <div className="section-heading recent-heading"><div><span className="card-kicker">RECENT UPDATES</span><h2>{profile.role === "farmer" ? "Farm notifications" : profile.role === "machine_owner" ? "Equipment notifications" : "Procurement notifications"}</h2></div><button className="inline-link" onClick={() => setPage("requests")}>View activity →</button></div>
              <div className="notice-list">
                {notifications.length ? notifications.slice(0, 4).map((item) => <div className={"notice-item " + (!item.read_at ? "unread" : "")} key={item.id}><span className="notice-dot" /><div><strong>{item.title}</strong><p>{item.body}</p><small>{dateLabel(item.created_at)}</small></div>{!item.read_at ? <button onClick={() => markNotificationRead(item.id)}>Mark read</button> : null}</div>) : <div className="empty-inline"><span>✳</span><p>No notifications yet. Updates about your {profile.role === "farmer" ? "straw listings and buyer orders" : profile.role === "machine_owner" ? "machine listings and rental bookings" : "purchase requests and suppliers"} will appear here.</p></div>}
              </div>
            </>
          ) : null}

          {page === "straw" || (page === "listings" && profile.role === "farmer") ? (
            <>
              <div className="page-intro"><div><span className="card-kicker">{page === "listings" ? "YOUR INVENTORY" : "CROP RESIDUE MARKETPLACE"}</span><h1>{page === "listings" ? "My straw listings" : "Find straw near you."}</h1><p>{page === "listings" ? "Manage the crop residue you have put up for sale." : "Browse available crop residue and send a purchase request directly to the farmer."}</p></div>{profile.role === "farmer" ? <button className="button-primary" onClick={() => setPage("listings")}>＋ New straw listing</button> : null}</div>
              {page === "listings" && profile.role === "farmer" ? <form className="form-panel" onSubmit={submitStraw}><div className="form-panel-title"><strong>Create a straw listing</strong><small>Buyers can discover active listings.</small></div><div className="form-grid"><label>Listing title<input name="title" required placeholder="e.g. Wheat straw, ready for pickup" /></label><label>Crop type<select name="crop" required defaultValue=""><option value="" disabled>Select crop</option><option>Wheat</option><option>Rice / Paddy</option><option>Mustard</option><option>Other</option></select></label><label>Quantity (tonnes)<input name="quantity" type="number" min="0.1" step="0.1" required placeholder="e.g. 12" /></label><label>Price per tonne (₹)<input name="price" type="number" min="0" step="1" required placeholder="e.g. 2500" /></label><label>District<input name="district" required defaultValue={profile.district || ""} placeholder="District" /></label><label>State<input name="state" required defaultValue={profile.state || "Haryana"} placeholder="State" /></label><label className="wide-field">Pickup address<input name="address" placeholder="Village, landmark or pickup point" /></label><label className="wide-field">Description<textarea name="description" rows={2} placeholder="Moisture, quality, packing or pickup notes…" /></label></div><div className="form-actions"><span>Listing will be visible to signed-in buyers.</span><button className="button-primary" disabled={busy}>{busy ? "Publishing…" : "Publish listing"}</button></div></form> : null}
              {page === "straw" ? <div className="market-toolbar"><label className="search-box">⌕<input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search crop, district or state" /></label><span>{visibleStraw.length} listings</span></div> : null}
              <div className="listing-grid">
                {visibleStraw.map((item) => <article className="listing-card" key={item.id}><div className="listing-card-top"><span className="listing-type">🌾 {item.crop_type}</span><span className={"status-pill " + item.status}>{item.status}</span></div><h3>{item.title}</h3><p className="listing-location">⌖ {item.district}, {item.state}</p><div className="listing-metrics"><div><small>Available quantity</small><strong>{Number(item.quantity_tonnes).toLocaleString("en-IN")} tonnes</strong></div><div><small>Price per tonne</small><strong>{money(item.price_per_tonne)}</strong></div></div>{item.description ? <p className="listing-description">{item.description}</p> : null}<div className="listing-card-footer"><small>Listed {dateLabel(item.created_at)}</small>{page === "listings" ? <button className="button-light" onClick={() => changeListingStatus("straw_listings", item.id, item.status === "active" ? "inactive" : "active")}>{item.status === "active" ? "Pause listing" : "Activate"}</button> : <button className="button-primary small-button" onClick={() => setOrderTarget(item)}>Request to buy</button>}</div></article>)}
                {!visibleStraw.length ? <div className="empty-state"><span>🌾</span><h3>{page === "listings" ? "No straw listings yet" : "No matching straw listings"}</h3><p>{page === "listings" ? "Create your first listing so buyers can find your crop residue." : "Try another district or check back when farmers add new stock."}</p>{page === "listings" && profile.role === "farmer" ? <button className="button-primary" onClick={() => document.querySelector(".form-panel")?.scrollIntoView({ behavior: "smooth" })}>Create your first listing</button> : null}</div> : null}
              </div>
            </>
          ) : null}

          {page === "machines" || (page === "listings" && profile.role === "machine_owner") ? (
            <>
              <div className="page-intro"><div><span className="card-kicker">{page === "listings" ? "YOUR EQUIPMENT" : "FARM MACHINERY MARKETPLACE"}</span><h1>{page === "listings" ? "My machines" : "Find a machine."}</h1><p>{page === "listings" ? "Manage the equipment you have listed for rent." : "Discover available farm equipment and request a booking."}</p></div>{profile.role === "machine_owner" ? <button className="button-primary" onClick={() => setPage("listings")}>＋ List a machine</button> : null}</div>
              {page === "listings" && profile.role === "machine_owner" ? <form className="form-panel" onSubmit={submitMachine}><div className="form-panel-title"><strong>List your machine</strong><small>Set your rates and service location.</small></div><div className="form-grid"><label>Machine name<input name="name" required placeholder="e.g. John Deere 5310" /></label><label>Machine type<select name="type" required defaultValue=""><option value="" disabled>Select equipment</option><option>Tractor</option><option>Happy Seeder</option><option>Super Seeder</option><option>Rotavator</option><option>Baler</option><option>Straw Reaper</option><option>Other</option></select></label><label>Hourly rate (₹)<input name="hourly" type="number" min="0" step="1" placeholder="Optional" /></label><label>Daily rate (₹)<input name="daily" type="number" min="0" step="1" placeholder="Optional" /></label><label>District<input name="district" required defaultValue={profile.district || ""} placeholder="District" /></label><label>State<input name="state" required defaultValue={profile.state || "Haryana"} placeholder="State" /></label><label className="wide-field">Description<textarea name="description" rows={2} placeholder="Machine condition, operator availability and service notes…" /></label></div><div className="form-actions"><span>Machine will be visible while active and available.</span><button className="button-primary" disabled={busy}>{busy ? "Publishing…" : "Publish machine"}</button></div></form> : null}
              {page === "machines" ? <div className="market-toolbar"><label className="search-box">⌕<input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search machine, district or state" /></label><span>{visibleMachines.length} machines</span></div> : null}
              <div className="listing-grid">
                {visibleMachines.map((item) => <article className="listing-card" key={item.id}><div className="listing-card-top"><span className="listing-type">🚜 {item.machine_type}</span><span className={"status-pill " + (item.available ? "active" : "inactive")}>{item.available ? "Available" : "Unavailable"}</span></div><h3>{item.name}</h3><p className="listing-location">⌖ {item.district}, {item.state}</p><div className="listing-metrics"><div><small>Hourly rate</small><strong>{money(item.hourly_rate)}{item.hourly_rate == null ? "" : " / hr"}</strong></div><div><small>Daily rate</small><strong>{money(item.daily_rate)}{item.daily_rate == null ? "" : " / day"}</strong></div></div>{item.description ? <p className="listing-description">{item.description}</p> : null}<div className="listing-card-footer"><small>{page === "listings" ? "Your listing" : "Listed " + dateLabel(item.created_at)}</small>{page === "listings" ? <button className="button-light" onClick={() => changeListingStatus("machine_listings", item.id, item.status === "active" ? "inactive" : "active")}>{item.status === "active" ? "Pause listing" : "Activate"}</button> : <button className="button-primary small-button" disabled={item.owner_id === profile.id} onClick={() => setBookingTarget(item)}>Request booking</button>}</div></article>)}
                {!visibleMachines.length ? <div className="empty-state"><span>🚜</span><h3>{page === "listings" ? "No machines listed yet" : "No machines found"}</h3><p>{page === "listings" ? "Add your first machine to make it available to nearby farmers." : "There are no matching machines yet. Try another search or check back later."}</p>{page === "listings" && profile.role === "machine_owner" ? <button className="button-primary" onClick={() => document.querySelector(".form-panel")?.scrollIntoView({ behavior: "smooth" })}>List your first machine</button> : null}</div> : null}
              </div>
            </>
          ) : null}

          {page === "listings" && profile.role === "biogas_buyer" ? <div className="page-intro"><div><span className="card-kicker">YOUR ACCOUNT</span><h1>Buyer workspace</h1><p>As a biogas plant, you can browse straw and machine listings, then track your purchase and rental requests.</p></div><button className="button-primary" onClick={() => setPage("straw")}>Browse straw →</button></div> : null}

          {page === "requests" ? (
            <>
              <div className="page-intro"><div><span className="card-kicker">YOUR ACTIVITY</span><h1>{profile.role === "farmer" ? "Buyer orders." : profile.role === "machine_owner" ? "Rental bookings." : "Purchase requests."}</h1><p>{profile.role === "farmer" ? "Review orders for your straw, accept a buyer and prepare the load for pickup." : profile.role === "machine_owner" ? "Review rental requests for your equipment and manage active bookings." : "Track straw purchases and machine bookings placed by your plant."}</p></div></div>
              <div className="requests-columns">{profile.role !== "machine_owner" ? <section className="request-panel"><div className="request-panel-head"><h2>Straw orders</h2><span>{orders.length}</span></div>{orders.length ? orders.map((item) => { const listing = straw.find((entry) => entry.id === item.listing_id); const ownerView = profile.role === "farmer"; return <div className="request-item" key={item.id}><div className="request-item-head"><strong>{listing?.title || "Straw listing"}</strong><span className={"status-pill " + item.status}>{item.status.replaceAll("_", " ")}</span></div><p>{Number(item.quantity_tonnes).toLocaleString("en-IN")} tonnes · {money(item.agreed_price_per_tonne)} / tonne</p><small>Requested {dateLabel(item.created_at)}</small>{ownerView && item.status === "requested" ? <div className="request-actions"><button onClick={() => changeOrderStatus(item.id, "accepted")}>Accept order</button><button className="reject" onClick={() => changeOrderStatus(item.id, "rejected")}>Decline</button></div> : null}{ownerView && item.status === "accepted" ? <div className="request-actions"><button onClick={() => changeOrderStatus(item.id, "ready_for_pickup")}>Mark ready for pickup</button><button className="reject" onClick={() => changeOrderStatus(item.id, "cancelled")}>Cancel</button></div> : null}{ownerView && item.status === "ready_for_pickup" ? <div className="request-actions"><button onClick={() => changeOrderStatus(item.id, "completed")}>Mark completed</button></div> : null}</div>; }) : <div className="empty-inline"><span>▤</span><p>No straw orders yet.</p></div>}</section> : null}
                {profile.role !== "farmer" || bookings.some((item) => item.renter_id === profile.id) ? <section className="request-panel"><div className="request-panel-head"><h2>{profile.role === "machine_owner" ? "Incoming machine bookings" : "Machine bookings"}</h2><span>{bookings.length}</span></div>{(profile.role === "machine_owner" ? bookings : bookings.filter((item) => item.renter_id === profile.id)).length ? (profile.role === "machine_owner" ? bookings : bookings.filter((item) => item.renter_id === profile.id)).map((item) => { const machine = machines.find((entry) => entry.id === item.machine_listing_id); const ownerView = profile.role === "machine_owner"; return <div className="request-item" key={item.id}><div className="request-item-head"><strong>{machine?.name || "Machine listing"}</strong><span className={"status-pill " + item.status}>{item.status.replaceAll("_", " ")}</span></div><p>{dateLabel(item.starts_at)} – {dateLabel(item.ends_at)}</p><small>{item.quoted_total == null ? "Quote pending" : "Quoted total: " + money(item.quoted_total)}</small>{ownerView && item.status === "requested" ? <div className="request-actions"><button onClick={() => changeBookingStatus(item.id, "accepted")}>Accept booking</button><button className="reject" onClick={() => changeBookingStatus(item.id, "rejected")}>Decline</button></div> : null}{ownerView && item.status === "accepted" ? <div className="request-actions"><button onClick={() => changeBookingStatus(item.id, "in_progress")}>Start rental</button><button className="reject" onClick={() => changeBookingStatus(item.id, "cancelled")}>Cancel</button></div> : null}{ownerView && item.status === "in_progress" ? <div className="request-actions"><button onClick={() => changeBookingStatus(item.id, "completed")}>Mark completed</button></div> : null}</div>; }) : <div className="empty-inline"><span>🚜</span><p>{profile.role === "machine_owner" ? "No farmers have requested your equipment yet." : "You have not requested any machine bookings yet."}</p></div>}</section> : null}</div>
            </>
          ) : null}

          {page === "profile" ? (
            <>
              <div className="page-intro"><div><span className="card-kicker">YOUR DETAILS</span><h1>My profile.</h1><p>Keep your contact and service location up to date.</p></div></div>
              <form className="form-panel profile-form" onSubmit={saveProfile}><div className="profile-summary"><span className="profile-avatar-large">{(profile.full_name || roleNames[profile.role]).slice(0, 1).toUpperCase()}</span><div><strong>{profile.full_name || "Add your name"}</strong><small>{roleNames[profile.role]} · {profile.phone}</small></div></div><div className="form-grid"><label>Full name<input name="full_name" defaultValue={profile.full_name || ""} placeholder="Your name" /></label><label>Mobile number<input value={profile.phone || ""} disabled /></label><label>District<input name="district" defaultValue={profile.district || ""} placeholder="Your district" /></label><label>State<input name="state" defaultValue={profile.state || "Haryana"} placeholder="Your state" /></label></div><div className="form-actions"><span>Your account type cannot be changed after registration.</span><button className="button-primary" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button></div></form>
              <div className="request-panel notification-panel"><div className="request-panel-head"><h2>Notifications</h2><span>{unread} unread</span></div>{notifications.length ? notifications.map((item) => <div className={"notice-item " + (!item.read_at ? "unread" : "")} key={item.id}><span className="notice-dot" /><div><strong>{item.title}</strong><p>{item.body}</p><small>{dateLabel(item.created_at)}</small></div>{!item.read_at ? <button onClick={() => markNotificationRead(item.id)}>Mark read</button> : null}</div>) : <div className="empty-inline"><p>No notifications yet.</p></div>}</div>
            </>
          ) : null}
        </div>
      </section>

      {orderTarget ? <div className="modal-backdrop"><form className="modal-card" onSubmit={submitOrder}><button className="modal-close" type="button" onClick={() => setOrderTarget(null)}>×</button><span className="card-kicker">PURCHASE REQUEST</span><h2>Request straw</h2><p>{orderTarget.title} · {orderTarget.district}, {orderTarget.state}</p><div className="modal-price">{money(orderTarget.price_per_tonne)} <small>per tonne</small></div><label>Quantity required (tonnes)<input name="quantity" type="number" min="0.1" max={orderTarget.quantity_tonnes} step="0.1" required defaultValue={Math.min(1, Number(orderTarget.quantity_tonnes))} /></label><div className="modal-actions"><button type="button" className="button-light" onClick={() => setOrderTarget(null)}>Cancel</button><button className="button-primary" disabled={busy}>{busy ? "Sending…" : "Send request"}</button></div></form></div> : null}

      {bookingTarget ? <div className="modal-backdrop"><form className="modal-card" onSubmit={submitBooking}><button className="modal-close" type="button" onClick={() => setBookingTarget(null)}>×</button><span className="card-kicker">MACHINE BOOKING</span><h2>Request this machine</h2><p>{bookingTarget.name} · {bookingTarget.district}, {bookingTarget.state}</p><label>Booking starts<input name="starts" type="datetime-local" required /></label><label>Booking ends<input name="ends" type="datetime-local" required /></label><small className="modal-note">The owner will review your requested dates and confirm availability. Final price may be agreed directly.</small><div className="modal-actions"><button type="button" className="button-light" onClick={() => setBookingTarget(null)}>Cancel</button><button className="button-primary" disabled={busy}>{busy ? "Sending…" : "Send booking request"}</button></div></form></div> : null}
    </main>
  );
}
