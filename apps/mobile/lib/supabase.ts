import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {createClient as createSupabaseClient} from "@supabase/supabase-js";
import type {Database} from "@stubbx/shared";

export function createClient(){
 const url=process.env.EXPO_PUBLIC_SUPABASE_URL;
 const key=process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key)throw new Error("Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY to apps/mobile/.env.");
 return createSupabaseClient<Database>(url,key,{
  auth:{
   storage:AsyncStorage,
   autoRefreshToken:true,
   persistSession:true,
   detectSessionInUrl:false
  }
 });
}
