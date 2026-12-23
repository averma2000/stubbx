"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { UserRole } from "@stubbx/shared";
import { createClient } from "@/lib/supabase/client";

const roles: {icon:string; title:string; detail:string; role:UserRole}[] = [
 {icon:"🌾",title:"I'm a Farmer",detail:"Sell crop residue and find machinery",role:"farmer"},
 {icon:"🚜",title:"I own Machines",detail:"List equipment and manage rentals",role:"machine_owner"},
 {icon:"🏭",title:"I'm a Biogas Buyer",detail:"Source straw from nearby farms",role:"biogas_buyer"}
];
const e164 = (v:string) => `+91${v.replace(/\D/g,"").slice(0,10)}`;

export default function Home() {
 const router=useRouter();
 const [role,setRole]=useState<UserRole|null>(null);
 const [phone,setPhone]=useState("");
 const [otp,setOtp]=useState("");
 const [step,setStep]=useState<"phone"|"otp">("phone");
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);

 async function sendOtp() {
  if(!role) return setMessage("Choose how you want to use StubbX to continue.");
  if(!/^[6-9]\d{9}$/.test(phone)) return setMessage("Enter a valid 10-digit Indian mobile number.");
  setBusy(true);setMessage("");
  try {
   const {error}=await createClient().auth.signInWithOtp({phone:e164(phone),options:{shouldCreateUser:true,data:{requested_role:role}}});
   if(error) throw error;
   setStep("otp");setMessage(`A verification code was sent to ${e164(phone)}.`);
  } catch(error) {setMessage(error instanceof Error?error.message:"Could not send the verification code.");}
  finally {setBusy(false);}
 }
 async function verifyOtp() {
  if(!/^\d{6}$/.test(otp)) return setMessage("Enter the 6-digit verification code.");
  setBusy(true);setMessage("");
  try {
   const supabase=createClient();const number=e164(phone);
   const {data,error}=await supabase.auth.verifyOtp({phone:number,token:otp,type:"sms"});
   if(error) throw error;
   if(!data.user) throw new Error("No user session was returned after verification.");
   const {data:profile,error:readError}=await supabase.from("profiles").select("role").eq("id",data.user.id).maybeSingle();
   if(readError) throw readError;
   if(!profile) {
    if(!role) throw new Error("Select an account type and try again.");
    const {error:insertError}=await supabase.from("profiles").insert({id:data.user.id,phone:number,role});
    if(insertError) throw insertError;
   }
   router.replace("/dashboard");router.refresh();
  } catch(error) {setMessage(error instanceof Error?error.message:"Could not verify the code.");}
  finally {setBusy(false);}
 }
 return <main className="shell">
  <nav className="nav"><div className="brand"><span className="brandmark">S</span> stubb<span>X</span></div><span className="navtag">AGRI MARKETPLACE</span></nav>
  <section className="hero">
   <div className="eyebrow">A BETTER WAY TO PUT EVERY HARVEST TO WORK</div>
   <h1>Turn farm residue<br/><em>into opportunity.</em></h1>
   <p className="intro">Connect with buyers, discover farm machinery, and make more of every harvest — all in one place.</p>
   <div className="rolehead"><div><h2>{step==="phone"?"Get started with StubbX":"Verify your number"}</h2><p>{step==="phone"?"Choose how you want to use the platform.":`Enter the 6-digit code sent to +91 ${phone}.`}</p></div><span className="step">{step==="phone"?"01 / 02":"02 / 02"}</span></div>
   {step==="phone"?<>
    <div className="roles">{roles.map(item=><button className={`role ${role===item.role?"role-selected":""}`} key={item.role} type="button" onClick={()=>{setRole(item.role);setMessage("");}} aria-pressed={role===item.role}>
     <span className="roleicon">{item.icon}</span><span className="roletxt"><strong>{item.title}</strong><small>{item.detail}</small></span><span className="arrow">↗</span></button>)}</div>
    <div className="phone-panel"><label htmlFor="phone">Mobile number</label><div className="phone-row"><span className="country-code">+91</span>
     <input id="phone" inputMode="numeric" autoComplete="tel-national" maxLength={10} placeholder="Enter 10-digit mobile number" value={phone} onChange={e=>{setPhone(e.target.value.replace(/\D/g,"").slice(0,10));setMessage("");}}/>
     <button className="continue" type="button" onClick={sendOtp} disabled={!role||busy}>{busy?"Sending…":"Send OTP"}</button></div>
     <p className="secure"><span>✳</span> Secure phone verification · Your data stays protected</p></div>
   </>:<div className="phone-panel otp-panel"><label htmlFor="otp">6-digit verification code</label>
    <input className="otp-input" id="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="••••••" value={otp} onChange={e=>{setOtp(e.target.value.replace(/\D/g,"").slice(0,6));setMessage("");}}/>
    <button className="continue verify-button" type="button" onClick={verifyOtp} disabled={busy||otp.length!==6}>{busy?"Verifying…":"Verify and continue"}</button>
    <button className="text-button" type="button" onClick={()=>{setStep("phone");setOtp("");setMessage("");}}>Change mobile number</button>
   </div>}
   {message?<p className="notice" role="status">{message}</p>:null}
  </section><footer><span>© 2026 StubbX</span><span>Built for the people who grow our future.</span></footer>
 </main>;
}
