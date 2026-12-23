"use client";
import { useEffect,useState } from "react";
import { useRouter } from "next/navigation";
import type { UserRole } from "@stubbx/shared";
import { createClient } from "@/lib/supabase/client";
const labels:Record<UserRole,string>={farmer:"Farmer",machine_owner:"Machine owner",biogas_buyer:"Biogas buyer"};
export default function Dashboard(){
 const router=useRouter();const [profile,setProfile]=useState<{phone:string;role:UserRole}|null>(null);const [message,setMessage]=useState("Loading your StubbX account…");
 useEffect(()=>{let active=true;async function load(){try{
  const supabase=createClient();const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user){router.replace("/");return;}
  const {data,error}=await supabase.from("profiles").select("phone,role").eq("id",user.id).single();if(error)throw error;
  if(active){setProfile({phone:data.phone??user.phone??"",role:data.role as UserRole});setMessage("");}
 }catch(e){if(active)setMessage(e instanceof Error?e.message:"Unable to load your profile.");}}
 void load();return()=>{active=false;};},[router]);
 async function signOut(){await createClient().auth.signOut();router.replace("/");router.refresh();}
 return <main className="dashboard-shell"><header className="dashboard-nav"><a className="brand" href="/"><span className="brandmark">S</span> stubb<span>X</span></a><button className="text-button" onClick={signOut}>Sign out</button></header>
 <section className="dashboard-content"><div className="eyebrow">YOUR STUBBX WORKSPACE</div><h1>Welcome to <em>StubbX.</em></h1>
 {message?<p className="notice" role="status">{message}</p>:profile?<><p className="intro">You're signed in as <strong>{labels[profile.role]}</strong>.</p>
 <div className="dashboard-card"><span className="dashboard-icon">🌱</span><div><h2>Your account is ready</h2><p>{profile.phone}</p><small>Your marketplace workspace is being set up. Listings, bookings and orders will appear here as those modules are enabled.</small></div></div>
 <div className="dashboard-grid"><div><strong>01</strong><span>Marketplace</span><small>Discover straw and equipment listings</small></div><div><strong>02</strong><span>My activity</span><small>Track your orders and bookings</small></div><div><strong>03</strong><span>Profile</span><small>Complete your farm or business details</small></div></div></>:null}
 </section></main>;
}
