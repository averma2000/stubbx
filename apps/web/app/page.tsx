"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { UserRole } from "@stubbx/shared";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup";
type Step = "phone" | "otp";

const roles: { icon: string; title: string; detail: string; role: UserRole }[] = [
  { icon: "🌾", title: "Farmer", detail: "Sell straw and find farm machines", role: "farmer" },
  { icon: "🚜", title: "Machine owner", detail: "List equipment for rent", role: "machine_owner" },
  { icon: "🏭", title: "Biogas plant", detail: "Source straw from nearby farms", role: "biogas_buyer" },
];

const toE164 = (value: string) => "+91" + value.replace(/\D/g, "").slice(0, 10);

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signup");
  const [step, setStep] = useState<Step>("phone");
  const [role, setRole] = useState<UserRole | null>(null);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function sendOtp() {
    if (mode === "signup" && !role) {
      setMessage("Choose Farmer, Machine owner or Biogas plant to create your account.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setMessage("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    setBusy(true);
    setMessage("");
    try {
      const { error } = await createClient().auth.signInWithOtp({
        phone: toE164(phone),
        options: {
          shouldCreateUser: mode === "signup",
          data: mode === "signup" ? { requested_role: role } : undefined,
        },
      });
      if (error) throw error;
      setStep("otp");
      setMessage("Enter the 6-digit code for " + toE164(phone) + ".");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not send the code. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp() {
    if (!/^\d{6}$/.test(otp)) {
      setMessage("Enter the 6-digit verification code.");
      return;
    }

    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const number = toE164(phone);
      const { data, error } = await supabase.auth.verifyOtp({
        phone: number,
        token: otp,
        type: "sms",
      });
      if (error) throw error;
      if (!data.user) throw new Error("Supabase did not return a signed-in user.");

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, role")
        .eq("id", data.user.id)
        .maybeSingle();
      if (profileError) throw profileError;

      if (!profile) {
        if (mode === "login") {
          await supabase.auth.signOut();
          throw new Error("No StubbX account was found for this number. Choose Create account first.");
        }
        if (!role) throw new Error("Choose an account type and try again.");
        const { error: insertError } = await supabase.from("profiles").insert({
          id: data.user.id,
          phone: number,
          role,
        });
        if (insertError) throw insertError;
      } else if (mode === "signup" && role && profile.role !== role) {
        const registeredAs = roles.find((item) => item.role === profile.role)?.title || profile.role;
        const requestedAs = roles.find((item) => item.role === role)?.title || role;
        await supabase.auth.signOut();
        throw new Error(`This number already has a ${registeredAs} account. Log in to that account, or use a different test number to create a ${requestedAs} account.`);
      }

      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not verify the code.");
    } finally {
      setBusy(false);
    }
  }

  function changeMode(nextMode: Mode) {
    setMode(nextMode);
    setStep("phone");
    setOtp("");
    setMessage("");
  }

  return (
    <main className="auth-page">
      <header className="auth-topbar">
        <a className="auth-logo" href="/" aria-label="StubbX home">
          <span className="logo-symbol">S</span>
          <span>Stubb<span className="logo-x">X</span></span>
        </a>
        <span className="topbar-note">FARM MACHINES & STRAW PICKUP</span>
      </header>

      <section className="auth-layout">
        <div className="auth-copy">
          <span className="eyebrow"><span className="eyebrow-dot" /> THE FARM MARKETPLACE</span>
          <h1>Rent a machine.<br /><em>Sell your straw.</em></h1>
          <p className="auth-lede">Sell the straw left in your field. The buyer picks it up. Find the right machine when you need it. StubbX brings your local farm network together.</p>
          <div className="trust-row">
            <span>🌱 Built around farmers</span>
            <span>↗ Local connections</span>
          </div>
        </div>

        <section className="auth-card" aria-label="Sign in to StubbX">
          <div className="auth-card-head">
            <div>
              <span className="card-kicker">WELCOME TO STUBBX</span>
              <h2>{step === "phone" ? "Let’s get you started." : "Check your phone."}</h2>
              <p>{step === "phone" ? (mode === "signup" ? "Choose your role and enter your mobile number." : "Enter the mobile number linked to your StubbX account.") : "Enter the one-time code to continue."}</p>
            </div>
            <span className="auth-leaf">✳</span>
          </div>

          {step === "phone" ? (
            <>
              <div className="auth-tabs" role="tablist" aria-label="Account action">
                <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "active" : ""} onClick={() => changeMode("login")}>Log in</button>
                <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "active" : ""} onClick={() => changeMode("signup")}>Create account</button>
              </div>

              {mode === "signup" ? (
                <>
                  <div className="field-label-row"><label>I am a…</label><span>SELECT ONE</span></div>
                  <div className="role-options">
                    {roles.map((item) => (
                      <button
                        key={item.role}
                        type="button"
                        className={"role-option " + (role === item.role ? "selected" : "")}
                        aria-pressed={role === item.role}
                        onClick={() => { setRole(item.role); setMessage(""); }}
                      >
                        <span className="role-option-icon">{item.icon}</span>
                        <span className="role-option-copy"><strong>{item.title}</strong><small>{item.detail}</small></span>
                        <span className="role-option-check">{role === item.role ? "✓" : "＋"}</span>
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <div className="existing-role-note">
                  Your account type is already saved with your mobile number. We’ll open the correct StubbX workspace after verification.
                </div>
              )}

              <label className="input-label" htmlFor="phone">Mobile number</label>
              <div className="phone-input-wrap">
                <span className="phone-prefix">🇮🇳 <b>+91</b></span>
                <input
                  id="phone"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  placeholder="98765 43210"
                  value={phone}
                  onChange={(event) => { setPhone(event.target.value.replace(/\D/g, "").slice(0, 10)); setMessage(""); }}
                />
              </div>
              <button className="primary-action" type="button" onClick={sendOtp} disabled={(mode === "signup" && !role) || phone.length !== 10 || busy}>
                {busy ? "Sending code…" : mode === "login" ? "Send login OTP" : "Create account with OTP"}
                <span>→</span>
              </button>
              <p className="auth-footnote"><span>✳</span> Your number is used to secure your StubbX account.</p>
            </>
          ) : (
            <div className="otp-step">
              <div className="otp-number">+91 {phone}</div>
              <label className="input-label" htmlFor="otp">6-digit verification code</label>
              <input
                id="otp"
                className="otp-code-input"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="••••••"
                value={otp}
                onChange={(event) => { setOtp(event.target.value.replace(/\D/g, "").slice(0, 6)); setMessage(""); }}
              />
              <button className="primary-action" type="button" onClick={verifyOtp} disabled={otp.length !== 6 || busy}>
                {busy ? "Verifying…" : "Verify and continue"} <span>→</span>
              </button>
              <div className="otp-actions">
                <button type="button" onClick={() => { setStep("phone"); setOtp(""); setMessage(""); }}>Change number</button>
                <button type="button" disabled={busy} onClick={sendOtp}>Resend code</button>
              </div>
            </div>
          )}

          {message ? <p className="auth-message" role="status">{message}</p> : null}
          <div className="auth-card-bottom"><span>STUBBX</span><span>Simple. Local. Connected.</span></div>
        </section>
      </section>

      <footer className="auth-footer">
        <span>© 2026 StubbX</span>
        <span>Helping every harvest find its value.</span>
      </footer>
    </main>
  );
}
