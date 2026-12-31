import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { recordPlatformActivity } from '../lib/platformActivity'
export default function PlatformActivityTracker(){
 const {user}=useAuth()
 const {pathname}=useLocation()
 const privateRoute=/^\/(dashboard|documents|clients|settings|analytics|admin)(\/|$)/.test(pathname)
 useEffect(()=>{
   if(!user||!privateRoute)return
   const ping=()=>{if(document.visibilityState==='visible')recordPlatformActivity()}
   ping()
   const timer=window.setInterval(ping,5*60*1000)
   document.addEventListener('visibilitychange',ping)
   return()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',ping)}
 },[user?.id,privateRoute])
 return null
}
