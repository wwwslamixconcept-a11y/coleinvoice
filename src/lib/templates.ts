export const TEMPLATES = [
 {id:'classic',name:'Classic Blue',color:'#204ed8',premium:false},
 {id:'blue',name:'Ocean',color:'#087EAD',premium:false},
 {id:'green',name:'Modern Green',color:'#167D57',premium:false},
 {id:'gold',name:'Signature Gold',color:'#94711B',premium:true},
 {id:'dark',name:'Executive',color:'#243047',premium:true},
 {id:'minimal',name:'Graphite',color:'#4B5563',premium:true},
] as const
export function templateFor(id?:string){return TEMPLATES.find(t=>t.id===id)||TEMPLATES[0]}
