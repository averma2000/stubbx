"use client";

import { useState } from "react";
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
  const [notice, setNotice] = useState("");

  function continueToPhone() {
    if (!selectedRole) {
      setNotice("Choose how you want to use StubbX to continue.");
      return;
    }
    setNotice("");
  }

  function prepareOtp() {
    const normalizedPhone = phone.replace(/[\s-]/g, "");
    if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
      setNotice("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    setNotice(
      "Your details are ready. Phone OTP delivery will be enabled after the Supabase project and SMS provider are configured.",
    );
  }

  return (
    <main className="shell">
      <nav className="nav">
        <div className="brand">
          <span className="brandmark">S</span> stubb<span>X</span>
        </div>
        <span className="navtag">AGRI MARKETPLACE</span>
      </nav>

      <section className="hero">
        <div className="eyebrow">A BETTER WAY TO PUT EVERY HARVEST TO WORK</div>
        <h1>
          Turn farm residue
          <br />
          <em>into opportunity.</em>
        </h1>
        <p className="intro">
          Connect with buyers, discover farm machinery, and make more of every
          harvest — all in one place.
        </p>

        <div className="rolehead">
          <div>
            <h2>Get started with StubbX</h2>
            <p>Choose how you want to use the platform.</p>
          </div>
          <span className="step">01 / 02</span>
        </div>

        <div className="roles">
          {roles.map((item) => (
            <button
              className={`role ${selectedRole === item.role ? "role-selected" : ""}`}
              key={item.role}
              type="button"
              onClick={() => {
                setSelectedRole(item.role);
                setNotice("");
              }}
              aria-pressed={selectedRole === item.role}
            >
              <span className="roleicon">{item.icon}</span>
              <span className="roletxt">
                <strong>{item.title}</strong>
                <small>{item.detail}</small>
              </span>
              <span className="arrow">↗</span>
            </button>
          ))}
        </div>

        <div className="phone-panel">
          <label htmlFor="phone">Mobile number</label>
          <div className="phone-row">
            <span className="country-code">+91</span>
            <input
              id="phone"
              inputMode="numeric"
              autoComplete="tel-national"
              maxLength={10}
              placeholder="Enter 10-digit mobile number"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value.replace(/\D/g, "").slice(0, 10));
                setNotice("");
              }}
            />
            <button
              className="continue"
              type="button"
              onClick={prepareOtp}
              disabled={!selectedRole}
            >
              Continue
            </button>
          </div>
          <p className="secure">
            <span>✳</span> Secure phone verification · Your data stays protected
          </p>
          {notice ? <p className="notice" role="status">{notice}</p> : null}
        </div>
      </section>

      <footer>
        <span>© 2026 StubbX</span>
        <span>Built for the people who grow our future.</span>
      </footer>
    </main>
  );
}
