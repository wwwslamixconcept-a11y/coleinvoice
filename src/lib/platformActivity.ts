import { supabase } from './supabase'

export function activityDevice(): 'ios'|'android'|'desktop'|'other' {
 const ua=navigator.userAgent
 if(/iPad|iPhone|iPod/i.test(ua)||(/Macintosh/i.test(ua)&&navigator.maxTouchPoints>1))return 'ios'
 if(/Android/i.test(ua))return 'android'
 if(/Windows|Macintosh|Linux|CrOS/i.test(ua))return 'desktop'
 return 'other'
}
export function recordPlatformActivity(event:'active'|'pdf_export'='active'){
 // Never block the main invoice workflow if analytics is unavailable.
 void supabase.rpc('log_platform_activity',{p_device:activityDevice(),p_event:event}).then(({error})=>{if(error&&import.meta.env.DEV)console.warn('Platform activity unavailable')},()=>{})
}
