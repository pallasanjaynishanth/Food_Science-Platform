import React, { useState, useCallback } from "react";
import { BrowserRouter, Link, useLocation } from "react-router-dom";
import { ProductDataProvider } from "./context/ProductDataContext.jsx";
import { AppRoutes } from "./router/AppRoutes.jsx";
import { useLegacyNav } from "./router/useLegacyNav.js";
import { Chatbot } from "./components/legacy/PlatformComponents.jsx";

const T = { green: { 700:"#15803d", 800:"#14532d" } };
const LIGHT_VARS = {"--bg":"#f8fafc","--card-bg":"#ffffff","--border":"#e2e8f0","--text-primary":"#0f172a","--text-secondary":"#64748b","--bg-secondary":"#f1f5f9"};
const DARK_VARS  = {"--bg":"#0f172a","--card-bg":"#1e293b","--border":"#334155","--text-primary":"#f1f5f9","--text-secondary":"#94a3b8","--bg-secondary":"#162032"};

const NAV_ITEMS = [
  {key:"home",      path:"/",           label:"Home",      icon:"🏠"},
  {key:"foods",     path:"/foods",       label:"Foods",     icon:"🌾"},
  {key:"catalog",   path:"/catalog",     label:"Farm2Fork", icon:"🚜"},
  {key:"micro",     path:"/microbiology",label:"Micro",     icon:"🦠"},
  {key:"processing",path:"/processing",  label:"Processing",icon:"⚙️"},
  {key:"spoilage",  path:"/spoilage",    label:"Spoilage",  icon:"👁️"},
  {key:"quiz",      path:"/quiz",        label:"Quiz",      icon:"🧠"},
  {key:"flashcards",path:"/flashcards",  label:"Cards",     icon:"🃏"},
  {key:"fssai",     path:"/fssai",       label:"FSSAI",     icon:"🏛️"},
];
const MOBILE_KEYS = ["home","foods","catalog","micro","quiz","fssai"];

function AppShell({dark,setDark}){
  const [chatOpen,setChatOpen]=useState(false);
  const location=useLocation();
  const {navigate}=useLegacyNav();

  const isActive=useCallback((item)=>{
    const p=location.pathname;
    if(item.key==="home")    return p==="/";
    if(item.key==="foods")   return p==="/foods"||p.startsWith("/product/");
    if(item.key==="catalog") return p==="/catalog"||p.startsWith("/catalog-item/");
    if(item.key==="micro")   return p.startsWith("/microbiology");
    return p===item.path;
  },[location.pathname]);

  const cssVars=dark?DARK_VARS:LIGHT_VARS;
  return(
    <div style={{...cssVars,background:"var(--bg)",minHeight:"100vh",color:"var(--text-primary)",fontFamily:"system-ui,-apple-system,sans-serif"}}>
      <nav style={{background:"var(--card-bg)",borderBottom:"1px solid var(--border)",position:"sticky",top:0,zIndex:50}} aria-label="Main navigation">
        <div style={{maxWidth:1200,margin:"0 auto",padding:"0 14px",display:"flex",alignItems:"center",gap:6,height:52}}>
          <Link to="/" aria-label="Food Science Platform home" style={{background:"none",border:"none",cursor:"pointer",display:"flex",alignItems:"center",gap:7,color:"var(--text-primary)",flexShrink:0,textDecoration:"none"}}>
            <span style={{fontSize:20}} aria-hidden="true">🥗</span>
            <span style={{fontWeight:800,fontSize:13,whiteSpace:"nowrap"}}>Food Science Platform</span>
          </Link>
          <div style={{flex:1}}/>
          <div className="desktop-nav" style={{display:"flex",gap:1}} role="menubar">
            {NAV_ITEMS.map(item=>{
              const active=isActive(item);
              return(
                <Link key={item.key} to={item.path} role="menuitem"
                  aria-current={active?"page":undefined} aria-label={item.label}
                  style={{padding:"6px 10px",borderRadius:8,border:"none",background:active?"#16a34a20":"transparent",color:active?"#16a34a":"var(--text-secondary)",cursor:"pointer",fontSize:12,fontWeight:active?700:500,display:"flex",alignItems:"center",gap:4,textDecoration:"none"}}>
                  <span aria-hidden="true">{item.icon}</span><span>{item.label}</span>
                </Link>
              );
            })}
          </div>
          <button onClick={()=>setDark(d=>!d)} aria-label={dark?"Switch to light mode":"Switch to dark mode"}
            style={{padding:"6px 8px",borderRadius:8,border:"1px solid var(--border)",background:"transparent",cursor:"pointer",fontSize:13,color:"var(--text-primary)",marginLeft:6}}>
            {dark?"☀️":"🌙"}
          </button>
        </div>
      </nav>

      <main id="main-content" style={{maxWidth:1200,margin:"0 auto",padding:"20px 14px 80px"}} tabIndex={-1}>
        <AppRoutes/>
      </main>

      <nav className="mobile-nav" aria-label="Mobile navigation"
        style={{position:"fixed",bottom:0,left:0,right:0,background:"var(--card-bg)",borderTop:"1px solid var(--border)",display:"flex",justifyContent:"space-around",padding:"5px 0 8px",zIndex:50}}>
        {MOBILE_KEYS.map(k=>{
          const item=NAV_ITEMS.find(n=>n.key===k);
          const active=isActive(item);
          return(
            <Link key={item.key} to={item.path} aria-label={item.label} aria-current={active?"page":undefined}
              style={{display:"flex",flexDirection:"column",alignItems:"center",gap:2,background:"none",border:"none",cursor:"pointer",padding:"3px 6px",color:active?"#16a34a":"var(--text-secondary)",fontSize:8,fontWeight:active?700:400,textDecoration:"none"}}>
              <span style={{fontSize:17}} aria-hidden="true">{item.icon}</span>{item.label}
            </Link>
          );
        })}
      </nav>

      {chatOpen&&<Chatbot onClose={()=>setChatOpen(false)}/>}
      <button onClick={()=>setChatOpen(o=>!o)}
        aria-label={chatOpen?"Close AI assistant":"Open AI assistant"} aria-expanded={chatOpen}
        style={{position:"fixed",bottom:72,right:16,width:52,height:52,borderRadius:"50%",background:`linear-gradient(135deg,${T.green[700]},${T.green[800]})`,color:"#fff",border:"none",fontSize:22,cursor:"pointer",boxShadow:"0 4px 14px rgba(0,0,0,.3)",zIndex:490,display:"flex",alignItems:"center",justifyContent:"center"}}
        className="chat-fab">
        {chatOpen?"✕":"🤖"}
      </button>

      <style>{`
        *{box-sizing:border-box;margin:0;padding:0;}
        h1,h2,h3,h4{color:var(--text-primary);}
        a{color:inherit;}
        @media(max-width:640px){.desktop-nav{display:none!important;}main{padding-bottom:80px!important;}}
        @media(min-width:641px){.mobile-nav{display:none!important;}.chat-fab{bottom:20px!important;}}
        textarea:focus,input:focus{outline:2px solid #16a34a;outline-offset:1px;}
        button:focus-visible{outline:2px solid #16a34a;outline-offset:2px;}
        a:focus-visible{outline:2px solid #16a34a;outline-offset:2px;border-radius:4px;}
        img{max-width:100%;}
        ::-webkit-scrollbar{width:6px;}
        ::-webkit-scrollbar-track{background:var(--bg);}
        ::-webkit-scrollbar-thumb{background:var(--border);border-radius:3px;}
        .skip-link{position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden;}
        .skip-link:focus{position:fixed;top:8px;left:8px;width:auto;height:auto;padding:8px 16px;background:#16a34a;color:#fff;border-radius:8px;font-size:13px;font-weight:700;z-index:9999;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.3);}
      `}</style>
    </div>
  );
}

function AppLoadingScreen(){
  return(
    <div role="status" aria-label="Loading Food Science Platform"
      style={{minHeight:"100vh",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:12,background:"#f8fafc",fontFamily:"system-ui,-apple-system,sans-serif",color:"#0f172a"}}>
      <span style={{fontSize:32}} aria-hidden="true">🥗</span>
      <span style={{fontWeight:800,fontSize:14}}>Food Science Platform</span>
      <span style={{fontSize:12,color:"#64748b"}}>Loading product database…</span>
    </div>
  );
}

export default function App(){
  const [dark,setDark]=useState(false);
  return(
    <BrowserRouter>
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <ProductDataProvider loadingFallback={<AppLoadingScreen/>}>
        <AppShell dark={dark} setDark={setDark}/>
      </ProductDataProvider>
    </BrowserRouter>
  );
}
