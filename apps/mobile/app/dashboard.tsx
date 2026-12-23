import {useEffect,useState} from "react";
import {Pressable,StyleSheet,Text,View} from "react-native";
import {useRouter} from "expo-router";
import {SafeAreaView} from "react-native-safe-area-context";
import type {UserRole} from "@stubbx/shared";
import {createClient} from "../lib/supabase";
const labels:Record<UserRole,string>={farmer:"Farmer",machine_owner:"Machine owner",biogas_buyer:"Biogas buyer"};
export default function Dashboard(){
 const router=useRouter();const [profile,setProfile]=useState<{phone:string;role:UserRole}|null>(null);const [message,setMessage]=useState("Loading your account…");
 useEffect(()=>{let active=true;async function load(){try{const supabase=createClient();const {data:{user},error:authError}=await supabase.auth.getUser();if(authError||!user){router.replace("/");return;}
  const {data,error}=await supabase.from("profiles").select("phone,role").eq("id",user.id).single();if(error)throw error;if(active){setProfile({phone:data.phone??user.phone??"",role:data.role as UserRole});setMessage("");}
 }catch(e){if(active)setMessage(e instanceof Error?e.message:"Unable to load your account.");}}void load();return()=>{active=false;};},[router]);
 async function signOut(){await createClient().auth.signOut();router.replace("/");}
 return <SafeAreaView style={s.page}><View style={s.header}><Text style={s.brand}>stubb<Text style={s.accent}>X</Text></Text><Pressable onPress={signOut}><Text style={s.signOut}>Sign out</Text></Pressable></View>
 <View style={s.content}><Text style={s.kicker}>YOUR STUBBX WORKSPACE</Text><Text style={s.title}>Welcome to <Text style={s.accent}>StubbX.</Text></Text>
 {message?<Text style={s.message}>{message}</Text>:profile?<View style={s.card}><Text style={s.icon}>🌱</Text><Text style={s.cardTitle}>{labels[profile.role]}</Text><Text style={s.phone}>{profile.phone}</Text><Text style={s.body}>Your account is ready. Marketplace listings, bookings and orders will appear here as those modules are enabled.</Text></View>:null}
 </View></SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:"#f8faf7",padding:22},header:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},brand:{color:"#17271f",fontSize:26,fontWeight:"800"},accent:{color:"#6b9666"},signOut:{color:"#286344",fontWeight:"700"},content:{marginTop:72},kicker:{color:"#286344",fontSize:10,fontWeight:"700",letterSpacing:1.4},title:{color:"#17271f",fontSize:34,fontWeight:"800",marginTop:14},card:{padding:22,backgroundColor:"#fff",borderRadius:16,borderWidth:1,borderColor:"#e5eae5",marginTop:28},icon:{fontSize:34},cardTitle:{color:"#17271f",fontSize:19,fontWeight:"800",marginTop:16},phone:{color:"#738078",marginTop:6},body:{color:"#69766d",lineHeight:21,marginTop:18},message:{color:"#315c3e",marginTop:18,lineHeight:21}});
