import {useState} from "react";
import {Pressable,StyleSheet,Text,TextInput,View} from "react-native";
import {SafeAreaView} from "react-native-safe-area-context";
import {useRouter} from "expo-router";
import type {UserRole} from "@stubbx/shared";
import {createClient} from "../lib/supabase";
const roles:{icon:string;title:string;detail:string;role:UserRole}[]=[
 {icon:"🌾",title:"I'm a Farmer",detail:"Sell crop residue and find machinery",role:"farmer"},
 {icon:"🚜",title:"I own Machines",detail:"List equipment and manage rentals",role:"machine_owner"},
 {icon:"🏭",title:"I'm a Biogas Buyer",detail:"Source straw from nearby farms",role:"biogas_buyer"}
];
const e164=(v:string)=>`+91${v.replace(/\D/g,"").slice(0,10)}`;
export default function Home(){
 const router=useRouter();const [role,setRole]=useState<UserRole|null>(null);const [phone,setPhone]=useState("");const [otp,setOtp]=useState("");const [step,setStep]=useState<"phone"|"otp">("phone");const [message,setMessage]=useState("");const [busy,setBusy]=useState(false);
 async function sendOtp(){if(!role)return setMessage("Choose an account type to continue.");if(!/^[6-9]\d{9}$/.test(phone))return setMessage("Enter a valid 10-digit Indian mobile number.");setBusy(true);setMessage("");try{
  const {error}=await createClient().auth.signInWithOtp({phone:e164(phone),options:{shouldCreateUser:true,data:{requested_role:role}}});if(error)throw error;setStep("otp");setMessage(`A verification code was sent to ${e164(phone)}.`);
 }catch(e){setMessage(e instanceof Error?e.message:"Could not send the verification code.");}finally{setBusy(false);}}
 async function verifyOtp(){if(!/^\d{6}$/.test(otp))return setMessage("Enter the 6-digit verification code.");setBusy(true);setMessage("");try{
  const supabase=createClient();const number=e164(phone);const {data,error}=await supabase.auth.verifyOtp({phone:number,token:otp,type:"sms"});if(error)throw error;if(!data.user)throw new Error("No user session was returned after verification.");
  const {data:profile,error:readError}=await supabase.from("profiles").select("role").eq("id",data.user.id).maybeSingle();if(readError)throw readError;
  if(!profile){if(!role)throw new Error("Select an account type and try again.");const {error:insertError}=await supabase.from("profiles").insert({id:data.user.id,phone:number,role});if(insertError)throw insertError;}
  router.replace("/dashboard");
 }catch(e){setMessage(e instanceof Error?e.message:"Could not verify the code.");}finally{setBusy(false);}}
 return <SafeAreaView style={s.page}><View style={s.content}>
  <Text style={s.brand}>▣ stubb<Text style={s.accent}>X</Text></Text><Text style={s.kicker}>A BETTER WAY TO PUT EVERY HARVEST TO WORK</Text>
  <Text style={s.title}>Turn farm residue{"\n"}<Text style={s.accent}>into opportunity.</Text></Text>
  <Text style={s.description}>Connect with buyers, discover farm machinery, and make more of every harvest — all in one place.</Text>
  <Text style={s.sectionTitle}>{step==="phone"?"Get started with StubbX":"Verify your number"}</Text>
  <Text style={s.hint}>{step==="phone"?"Choose how you want to use the platform.":`Enter the 6-digit code sent to +91 ${phone}.`}</Text>
  {step==="phone"?<>
   {roles.map(item=>{const selected=role===item.role;return <Pressable key={item.role} accessibilityRole="button" accessibilityState={{selected}} onPress={()=>{setRole(item.role);setMessage("");}} style={[s.role,selected&&s.selected]}>
    <Text style={s.icon}>{item.icon}</Text><View style={s.roleText}><Text style={s.roleTitle}>{item.title}</Text><Text style={s.roleDetail}>{item.detail}</Text></View><Text style={s.arrow}>↗</Text>
   </Pressable>;})}
   <Text style={s.label}>Mobile number</Text><View style={s.phoneRow}><Text style={s.country}>+91</Text><TextInput accessibilityLabel="10-digit mobile number" keyboardType="number-pad" maxLength={10} placeholder="Enter mobile number" value={phone} onChangeText={v=>{setPhone(v.replace(/\D/g,"").slice(0,10));setMessage("");}} style={s.input}/></View>
   <Pressable disabled={!role||busy} onPress={sendOtp} style={[s.button,(!role||busy)&&s.disabled]}><Text style={s.buttonText}>{busy?"Sending…":"Send OTP"}</Text></Pressable>
  </>:<>
   <Text style={s.label}>6-digit verification code</Text><TextInput accessibilityLabel="6-digit verification code" keyboardType="number-pad" maxLength={6} placeholder="••••••" value={otp} onChangeText={v=>{setOtp(v.replace(/\D/g,"").slice(0,6));setMessage("");}} style={s.otp}/>
   <Pressable disabled={busy||otp.length!==6} onPress={verifyOtp} style={[s.button,(busy||otp.length!==6)&&s.disabled]}><Text style={s.buttonText}>{busy?"Verifying…":"Verify and continue"}</Text></Pressable>
   <Pressable onPress={()=>{setStep("phone");setOtp("");setMessage("");}}><Text style={s.change}>Change mobile number</Text></Pressable>
  </>}
  {message?<Text accessibilityRole="alert" style={s.message}>{message}</Text>:null}
  <Text style={s.secure}>Secure phone verification · Your data stays protected</Text>
 </View></SafeAreaView>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#f8faf7"},content:{flex:1,width:"100%",maxWidth:560,alignSelf:"center",padding:22},
 brand:{color:"#17271f",fontSize:28,fontWeight:"800",letterSpacing:-1},accent:{color:"#6b9a62"},
 kicker:{color:"#286344",fontSize:9,fontWeight:"700",letterSpacing:1.3,marginTop:48},title:{color:"#17271f",fontSize:38,lineHeight:43,fontWeight:"800",marginTop:18},
 description:{color:"#69766d",fontSize:14,lineHeight:22,marginTop:14},sectionTitle:{color:"#17271f",fontSize:18,fontWeight:"700",marginTop:34},hint:{color:"#738078",fontSize:12,marginTop:5,marginBottom:14},
 role:{flexDirection:"row",alignItems:"center",gap:12,padding:14,backgroundColor:"#fff",borderWidth:1,borderColor:"#e5eae5",borderRadius:14,marginBottom:10},selected:{borderColor:"#7fa37b",backgroundColor:"#f2f7f0"},
 icon:{fontSize:24,width:42,textAlign:"center"},roleText:{flex:1,gap:4},roleTitle:{color:"#17271f",fontSize:14,fontWeight:"700"},roleDetail:{color:"#738078",fontSize:11},arrow:{color:"#8a9a8d",fontSize:20},
 label:{color:"#17271f",fontSize:12,fontWeight:"700",marginTop:12,marginBottom:7},phoneRow:{flexDirection:"row",alignItems:"center",gap:10,paddingHorizontal:14,backgroundColor:"#fff",borderWidth:1,borderColor:"#e5eae5",borderRadius:12},
 country:{color:"#17271f",fontWeight:"700"},input:{flex:1,minHeight:48,color:"#17271f"},otp:{backgroundColor:"#fff",borderColor:"#e5eae5",borderWidth:1,borderRadius:12,padding:16,textAlign:"center",fontSize:22,letterSpacing:8,color:"#17271f"},
 button:{alignItems:"center",backgroundColor:"#286344",borderRadius:10,padding:15,marginTop:12},disabled:{backgroundColor:"#84968a"},buttonText:{color:"#fff",fontWeight:"700"},change:{color:"#286344",textAlign:"center",fontWeight:"700",marginTop:16},
 message:{color:"#315c3e",backgroundColor:"#f0f5ee",borderRadius:9,padding:12,marginTop:12,fontSize:12,lineHeight:18},secure:{color:"#7b887e",fontSize:10,marginTop:16}
});
