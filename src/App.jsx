import { useState, useEffect, useRef } from "react";

const C = {
  bg:"#0B1A1B", surface:"#112526", card:"#162D2E", card2:"#1C3536",
  border:"rgba(240,228,200,0.07)", border2:"rgba(240,228,200,0.14)",
  text:"#F0E4C8", muted:"#7D8E84", faint:"#243435",
  primary:"#E07858", primaryDim:"rgba(224,120,88,0.12)", primaryBorder:"rgba(224,120,88,0.3)",
  highlight:"#F0C478", green:"#68B89A", greenDim:"rgba(104,184,154,0.12)", greenBorder:"rgba(104,184,154,0.3)",
  serif:"Georgia,'Iowan Old Style',serif",
  sans:"-apple-system,BlinkMacSystemFont,'Roboto',system-ui,sans-serif",
};

function fmtT(s) {
  if (!s || isNaN(s)) return "0:00";
  const h = Math.floor(s/3600), m = Math.floor((s%3600)/60), sc = Math.floor(s%60);
  return h > 0 ? (h+":"+String(m).padStart(2,"0")+":"+String(sc).padStart(2,"0")) : (m+":"+String(sc).padStart(2,"0"));
}
function fmtH(s) {
  const h = Math.floor(s/3600), m = Math.floor((s%3600)/60);
  return h > 0 ? (h+"h "+m+"m") : (m+"m");
}
function lsGet(k, fb) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch(e) { return fb; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e) {} }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2); }
function todayKey() { return new Date().toISOString().slice(0,10); }
function getTonightLabel() {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return { label:"Morning Brew", tag:"Start your day right" };
  if (h >= 12 && h < 17) return { label:"Afternoon Read", tag:"A short escape" };
  if (h >= 17 && h < 22) return { label:"Tonight's Pick", tag:"Curated for your evening" };
  return { label:"Late Night Listen", tag:"Soft, slow, and sleepy" };
}

const SAMPLE_BOOKS = [
  { id:"atomic",   title:"Atomic Habits",           author:"James Clear",       duration:19080, genre:"Self Help",    dp:0.67, preset:true },
  { id:"psych",    title:"The Psychology of Money", author:"Morgan Housel",     duration:23400, genre:"Finance",     dp:0.32, preset:true },
  { id:"deep",     title:"Deep Work",               author:"Cal Newport",       duration:28800, genre:"Productivity", dp:1.0,  preset:true },
  { id:"sapiens",  title:"Sapiens",                 author:"Yuval Noah Harari", duration:57600, genre:"History",     dp:0.0,  preset:true },
  { id:"midnight", title:"The Midnight Library",    author:"Matt Haig",         duration:31200, genre:"Fiction",     dp:0.45, preset:true },
  { id:"dune",     title:"Dune",                    author:"Frank Herbert",     duration:75600, genre:"Sci-Fi",      dp:0.18, preset:true },
];

const LEVELS = [
  { name:"Novice Reader", max:100 }, { name:"Page Turner", max:250 },
  { name:"Chapter Chaser", max:500 }, { name:"Book Wanderer", max:900 },
  { name:"Story Seeker", max:1400 }, { name:"Tome Scholar", max:2100 },
  { name:"Master Listener", max:3000 }, { name:"Legendary Listener", max:99999 },
];

const ACHIEVEMENTS = [
  { id:"night_owl",    name:"Night Owl",    desc:"Listen after 10 PM", icon:"🦉", xp:50  },
  { id:"week_warrior", name:"Week Warrior", desc:"7-day streak",        icon:"⚔️", xp:100 },
  { id:"annotator",    name:"Annotator",    desc:"Save 5 bookmarks",    icon:"📎", xp:40  },
  { id:"finisher",     name:"The Finisher", desc:"Complete a book",     icon:"🏆", xp:150 },
  { id:"early_bird",   name:"Early Bird",   desc:"Listen before 7 AM", icon:"🐦", xp:50  },
  { id:"speed_demon",  name:"Speed Demon",  desc:"Listen at 2x",       icon:"⚡", xp:30  },
];

const AMBIENT = [
  { id:"rain", label:"Rain", icon:"🌧" }, { id:"fire", label:"Fireplace", icon:"🔥" },
  { id:"cafe", label:"Café", icon:"☕" }, { id:"forest", label:"Forest", icon:"🌲" },
  { id:"ocean", label:"Ocean", icon:"🌊" }, { id:"thunder", label:"Thunder", icon:"⛈" },
];

const GENRES = ["All","Self Help","Finance","Productivity","History","Fiction","Sci-Fi","Mystery","Biography","Science","Other"];
const DAY_LABELS = ["S","M","T","W","T","F","S"];

function getLvl(xp) {
  for (let i = 0; i < LEVELS.length; i++) {
    const prev = i === 0 ? 0 : LEVELS[i-1].max;
    if (xp < LEVELS[i].max) return { idx:i, name:LEVELS[i].name, pct:(xp-prev)/(LEVELS[i].max-prev), next:LEVELS[i].max };
  }
  return { idx:7, name:"Legendary Listener", pct:1, next:99999 };
}

const IC = {
  home:["M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z","M9 21V12h6v9"],
  library:"M4 19.5A2.5 2.5 0 016.5 17H20 M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z",
  bookmark:"M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z",
  trophy:["M8 21h8","M12 17v4","M6 3h12l-1 9a5 5 0 01-10 0L6 3z","M4 7h2M18 7h2"],
  settings:["M12 15a3 3 0 100-6 3 3 0 000 6z","M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"],
  play:"M5 3l14 9-14 9V3z", pause:["M6 4h4v16H6z","M14 4h4v16h-4z"],
  skipF:["M5 4l10 8-10 8V4z","M19 4v16"], skipB:["M19 20L9 12l10-8v16z","M5 4v16"],
  chevL:"M15 18l-6-6 6-6", chevR:"M9 18l6-6-6-6",
  moon:"M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z",
  zap:"M13 2L3 14h9l-1 8 10-12h-9l1-8z",
  list:["M8 6h13","M8 12h13","M8 18h13","M3 6h.01","M3 12h.01","M3 18h.01"],
  music:["M9 18V5l12-2v13","M6 21a3 3 0 100-6 3 3 0 000 6z","M18 19a3 3 0 100-6 3 3 0 000 6z"],
  sparkles:["M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z","M19 13l.75 2.25L22 16l-2.25.75L19 19l-.75-2.25L16 16l2.25-.75L19 13z"],
  flame:"M12 22c4 0 7-3 7-7 0-4-3-7-4-9-1 2-1 4-3 5 0-3-2-5-2-8C6 6 3 9.5 3 13c0 5 3.5 9 9 9z",
  search:["M11 19a8 8 0 100-16 8 8 0 000 16z","M21 21l-4.35-4.35"],
  x:"M18 6L6 18M6 6l12 12", plus:"M12 5v14 M5 12h14",
  upload:"M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4 M17 8l-5-5-5 5 M12 3v12",
  folder:["M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z"],
  folderPlus:["M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z","M12 11v6","M9 14h6"],
  image:["M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2z","M8.5 10a1.5 1.5 0 100-3 1.5 1.5 0 000 3z","M21 15l-5-5L5 21"],
  volume:["M11 5L6 9H2v6h4l5 4V5z","M19.07 4.93a10 10 0 010 14.14","M15.54 8.46a5 5 0 010 7.07"],
  trash:["M3 6h18","M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"],
  edit:["M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7","M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"],
  check:"M20 6L9 17l-5-5",
};

function Ico({ d, s=20, c=C.text, w=1.8, f="none" }) {
  const paths = Array.isArray(d) ? d : [d];
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill={f} stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" style={{display:"block",flexShrink:0}}>
      {paths.map((p, i) => <path key={i} d={p} />)}
    </svg>
  );
}

function CoverArt({ id, size=56, radius=10, glowing=false, coverUrl=null, title="" }) {
  const s = size;
  const glow = glowing ? ("0 0 20px "+C.highlight+",0 0 40px "+C.primary+"50") : "0 4px 16px rgba(0,0,0,0.4)";
  const wrap = { width:s, height:s, borderRadius:radius, overflow:"hidden", flexShrink:0, boxShadow:glow, transition:"box-shadow 0.4s", display:"block" };
  if (coverUrl) {
    return <div style={wrap}><img src={coverUrl} style={{width:"100%",height:"100%",objectFit:"cover"}} alt="" /></div>;
  }
  if (id && id.startsWith("imp_")) {
    const colors = [["#8B2FC9","#4A0080"],["#E07858","#8B2000"],["#2E86AB","#0A3D52"],["#68B89A","#1A4A35"],["#F0C478","#8B6000"],["#A78BFA","#4C1D95"]];
    const ci = (id.charCodeAt(4) || 0) % 6;
    return (
      <div style={{...wrap, background:"linear-gradient(145deg,"+colors[ci][0]+","+colors[ci][1]+")", display:"flex", alignItems:"center", justifyContent:"center", fontSize:s*0.38, fontFamily:C.serif, fontWeight:700, color:"rgba(255,255,255,0.9)"}}>
        {title ? title[0].toUpperCase() : "?"}
      </div>
    );
  }
  if (id && id.startsWith("fold_")) {
    return (
      <div style={{...wrap, background:"linear-gradient(145deg,#2A4A5A,#0A2030)", display:"flex", alignItems:"center", justifyContent:"center"}}>
        <Ico d={IC.folder} s={s*0.45} c={C.highlight} w={1.5} />
      </div>
    );
  }
  const svgs = {
    psych: (
      <svg width={s} height={s} viewBox="0 0 200 200">
        <rect width="200" height="200" fill="#0F1A2A"/>
        <g transform="translate(100 100)" fill="none" stroke="#3B6EA8" strokeWidth="1">
          <circle r="18" opacity="0.7"/><circle r="34" opacity="0.6"/><circle r="52" opacity="0.5"/><circle r="70" opacity="0.4"/>
          <ellipse rx="80" ry="22" opacity="0.5"/><ellipse rx="80" ry="22" transform="rotate(60)" opacity="0.4"/>
          <circle r="7" fill="#9CC2EE" stroke="none"/>
        </g>
        <text x="12" y="188" fontFamily="Georgia,serif" fontSize="9" fill="#9CC2EE" letterSpacing="1">PSYCHOLOGY OF MONEY</text>
      </svg>
    ),
    deep: (
      <svg width={s} height={s} viewBox="0 0 200 200">
        <rect width="200" height="200" fill="#1F1838"/>
        {[20,42,64,86,108,130,152,174].map((x,i) => <line key={i} x1={x} y1="20" x2={x} y2="180" stroke="#7B5FB8" strokeWidth="2" opacity="0.5"/>)}
        <rect x="78" y="78" width="44" height="44" fill="#C9B6F5" opacity="0.95"/>
        <text x="12" y="188" fontFamily="Georgia,serif" fontSize="10" fill="#C9B6F5" letterSpacing="1.5">DEEP WORK</text>
      </svg>
    ),
    sapiens: (
      <svg width={s} height={s} viewBox="0 0 200 200">
        <rect width="200" height="200" fill="#0E2A1F"/>
        <circle cx="100" cy="105" r="60" fill="#1E5740"/>
        <path d="M 60 95 Q 80 75 100 85 T 140 100 Q 130 115 110 117 T 70 120 Z" fill="#3F8A5F"/>
        <circle cx="100" cy="105" r="60" fill="none" stroke="#A8D5BA" strokeWidth="0.8" opacity="0.5"/>
        <text x="12" y="188" fontFamily="Georgia,serif" fontSize="10" fill="#A8D5BA" letterSpacing="1.5">SAPIENS</text>
      </svg>
    ),
    midnight: (
      <svg width={s} height={s} viewBox="0 0 200 200">
        <rect width="200" height="200" fill="#0A1228"/>
        {[[30,40],[55,25],[80,60],[120,35],[150,70],[40,95],[110,90],[100,155],[60,145],[170,45]].map(([x,y],i) => (
          <circle key={i} cx={x} cy={y} r={i%3===0?1.8:1.1} fill="#D8E4FA" opacity="0.85"/>
        ))}
        <g stroke="#5A7AB5" strokeWidth="0.5" opacity="0.5">
          <line x1="30" y1="40" x2="55" y2="25"/>
          <line x1="55" y1="25" x2="120" y2="35"/>
          <line x1="80" y1="60" x2="110" y2="90"/>
        </g>
        <text x="12" y="188" fontFamily="Georgia,serif" fontSize="8.5" fill="#D8E4FA" letterSpacing="1">THE MIDNIGHT LIBRARY</text>
      </svg>
    ),
    dune: (
      <svg width={s} height={s} viewBox="0 0 200 200">
        <defs>
          <linearGradient id="dg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E8B872"/>
            <stop offset="60%" stopColor="#C8853F"/>
            <stop offset="100%" stopColor="#7E4A1E"/>
          </linearGradient>
        </defs>
        <rect width="200" height="200" fill="url(#dg)"/>
        <circle cx="148" cy="58" r="14" fill="#FBE4B8"/>
        <path d="M 0 130 Q 50 100 100 120 T 200 110 L 200 200 L 0 200 Z" fill="#9C5E26" opacity="0.85"/>
        <path d="M 0 150 Q 60 130 120 145 T 200 140 L 200 200 L 0 200 Z" fill="#6E3F18" opacity="0.9"/>
        <path d="M 0 175 Q 70 160 140 170 T 200 168 L 200 200 L 0 200 Z" fill="#43250E"/>
        <text x="12" y="192" fontFamily="Georgia,serif" fontSize="11" fill="#FBE4B8" letterSpacing="2">DUNE</text>
      </svg>
    ),
  };
  const art = svgs[id] || (
    <svg width={s} height={s} viewBox="0 0 200 200">
      <defs>
        <linearGradient id="ag" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A0481E"/>
          <stop offset="100%" stopColor="#5A2410"/>
        </linearGradient>
      </defs>
      <rect width="200" height="200" fill="url(#ag)"/>
      {[-40,-16,8,32,56,80].map((x,i) => <line key={i} x1={x} y1="0" x2={x+80} y2="200" stroke="#F2C68A" strokeWidth="1" opacity="0.2"/>)}
      <circle cx="100" cy="100" r="7" fill="#F2C68A"/>
      <circle cx="100" cy="100" r="24" fill="none" stroke="#F2C68A" strokeWidth="1.5" opacity="0.4"/>
      <circle cx="100" cy="100" r="40" fill="none" stroke="#F2C68A" strokeWidth="1.5" opacity="0.2"/>
      <text x="12" y="188" fontFamily="Georgia,serif" fontSize="10" fill="#F2C68A" letterSpacing="1.5">ATOMIC HABITS</text>
    </svg>
  );
  return <div style={wrap}>{art}</div>;
}

function Ring({ p=0, size=56, sw=3, color=C.primary }) {
  const r = (size-sw*2)/2, circ = 2*Math.PI*r, pct = Math.min(1, Math.max(0, p));
  return (
    <svg width={size} height={size} style={{transform:"rotate(-90deg)",display:"block"}}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={C.faint} strokeWidth={sw}/>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={sw}
        strokeDasharray={circ} strokeDashoffset={circ*(1-pct)} strokeLinecap="round"
        style={{transition:"stroke-dashoffset 0.8s ease"}}/>
    </svg>
  );
}

function Waveform({ playing }) {
  const bars = [0.4,0.8,1,0.55,0.9,0.45,0.75,0.5,0.85,0.6,0.95,0.4];
  return (
    <div style={{display:"flex",alignItems:"center",gap:2,height:22}}>
      {bars.map((h,i) => (
        <div key={i} style={{width:3,borderRadius:2,background:playing?C.primary:C.faint,height:(h*100)+"%",transition:"background 0.4s",animation:playing?("sswave "+(0.5+i*0.09)+"s ease-in-out "+(i*0.07)+"s infinite alternate"):"none"}}/>
      ))}
    </div>
  );
}

function Toast({ msg, show }) {
  return (
    <div style={{position:"fixed",top:20,left:"50%",transform:"translateX(-50%) translateY("+(show?0:-90)+"px)",background:C.primary,color:"#fff",borderRadius:14,padding:"11px 22px",fontSize:13,fontWeight:600,zIndex:9998,transition:"transform 0.35s ease",display:"flex",alignItems:"center",gap:8,boxShadow:"0 8px 32px rgba(0,0,0,0.5)",fontFamily:C.sans,pointerEvents:"none",whiteSpace:"nowrap"}}>
      {msg}
    </div>
  );
}

function Confetti({ active }) {
  if (!active) return null;
  const colors = [C.primary,C.highlight,C.green,"#A78BFA","#60A5FA"];
  const pieces = [];
  for (let i = 0; i < 32; i++) {
    pieces.push({ x:Math.random()*100, delay:Math.random()*0.4, dur:1.2+Math.random()*0.8, color:colors[i%colors.length], size:5+Math.random()*7 });
  }
  return (
    <div style={{position:"fixed",inset:0,pointerEvents:"none",zIndex:9999,overflow:"hidden"}}>
      {pieces.map((p,i) => (
        <div key={i} style={{position:"absolute",top:"-10px",left:(p.x+"%"),width:p.size,height:p.size,background:p.color,borderRadius:"2px",animation:"ssfall "+p.dur+"s ease-in "+p.delay+"s forwards"}}/>
      ))}
    </div>
  );
}

function BottomNav({ tab, setTab }) {
  const items = [
    {id:"home",label:"Home",icon:IC.home},
    {id:"library",label:"Library",icon:IC.library},
    {id:"bookmarks",label:"Saved",icon:IC.bookmark},
    {id:"achieve",label:"Rewards",icon:IC.trophy},
    {id:"settings",label:"Settings",icon:IC.settings},
  ];
  return (
    <div style={{position:"fixed",bottom:0,left:0,right:0,maxWidth:430,margin:"0 auto",zIndex:100,background:C.surface,borderTop:"1px solid "+C.border2,display:"flex"}}>
      {items.map(item => {
        const active = tab === item.id;
        return (
          <button key={item.id} onClick={() => setTab(item.id)} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4,padding:"10px 0 8px",background:"none",border:"none",cursor:"pointer"}}>
            <Ico d={item.icon} s={22} c={active?C.primary:C.faint} w={active?2:1.6}/>
            <span style={{fontSize:9.5,fontWeight:active?700:400,color:active?C.primary:C.faint,fontFamily:C.sans}}>{item.label}</span>
            {active && <div style={{width:4,height:4,borderRadius:2,background:C.primary,marginTop:-2}}/>}
          </button>
        );
      })}
    </div>
  );
}

// ── Book/Folder Form ───────────────────────────────────────────────────────
function BookForm({ initial, audioFiles, onSave, onClose, modalTitle, collections, showFileStep, folders }) {
  initial = initial || {};
  audioFiles = audioFiles || [];
  modalTitle = modalTitle || "Add Audiobook";
  showFileStep = showFileStep !== false;

  const [step, setStep] = useState(showFileStep ? 1 : 2);
  const [files, setFiles] = useState(audioFiles);
  const [bookTitle, setBookTitle] = useState(initial.title || "");
  const [author, setAuthor] = useState(initial.author || "");
  const [genre, setGenre] = useState(initial.genre || "Other");
  const [series, setSeries] = useState(initial.series || "");
  const [seriesNum, setSeriesNum] = useState(initial.seriesNum || "");
  const [folder, setFolder] = useState(initial.folderId || "");
  const [coverUrl, setCoverUrl] = useState(initial.coverUrl || null);

  const inp = {width:"100%",background:C.card,border:"1px solid "+C.border2,borderRadius:12,padding:"12px 14px",color:C.text,fontSize:16,fontFamily:C.sans,outline:"none",caretColor:C.primary,boxSizing:"border-box"};
  const lbl = {fontSize:11,fontWeight:700,letterSpacing:1.4,color:C.muted,textTransform:"uppercase",fontFamily:C.sans,display:"block",marginBottom:6};

  function handleAudioFiles(e) {
    const fs = Array.from(e.target.files || []);
    if (!fs.length) return;
    fs.sort((a,b) => a.name.localeCompare(b.name, undefined, {numeric:true}));
    setFiles(fs);
    if (!bookTitle) {
      setBookTitle(fs[0].name.replace(/\.[^.]+$/,"").replace(/[-_\d]+$/,"").trim() || "My Audiobook");
    }
    setStep(2);
  }

  function handleCover(e) {
    const f = e.target.files[0];
    if (f) setCoverUrl(URL.createObjectURL(f));
  }

  function handleSave() {
    if (!bookTitle.trim()) return;
    const chapters = files.map((f,i) => ({ index:i, name:"Chapter "+(i+1), fileName:f.name, url:URL.createObjectURL(f) }));
    const saved = Object.assign({}, initial, {
      id: initial.id || ("imp_"+uid()),
      title: bookTitle.trim(),
      author: author.trim() || "Unknown Author",
      genre: genre,
      series: series.trim(),
      seriesNum: seriesNum.trim(),
      folderId: folder || "",
      coverUrl: coverUrl,
      chapters: chapters,
      totalChapters: chapters.length,
      addedAt: initial.addedAt || Date.now(),
      preset: false,
      type: "book",
    });
    onSave(saved);
  }

  return (
    <div style={{position:"fixed",inset:0,zIndex:3000,background:C.bg,display:"flex",flexDirection:"column",maxWidth:430,margin:"0 auto",left:0,right:0}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"16px 18px",borderBottom:"1px solid "+C.border,flexShrink:0}}>
        <button onClick={onClose} style={{background:"none",border:"none",cursor:"pointer",padding:4}}><Ico d={IC.x} s={22} c={C.muted}/></button>
        <h2 style={{margin:0,fontFamily:C.serif,fontSize:18,color:C.text}}>{modalTitle}</h2>
        {step === 2
          ? <button onClick={handleSave} style={{background:C.primary,border:"none",borderRadius:10,padding:"8px 14px",cursor:"pointer",color:"#fff",fontSize:13,fontWeight:700,fontFamily:C.sans}}>Save</button>
          : <div style={{width:52}}/>
        }
      </div>

      <div style={{flex:1,overflowY:"auto",WebkitOverflowScrolling:"touch",padding:"20px 18px"}}>
        {step === 1 && (
          <div>
            <p style={{margin:"0 0 20px",fontSize:13,color:C.muted,fontFamily:C.sans}}>Choose how to import your audiobook:</p>
            <label style={{display:"block",width:"100%",background:C.card,border:"1px solid "+C.border2,borderRadius:16,padding:"20px",cursor:"pointer",marginBottom:12,boxSizing:"border-box",position:"relative"}}>
              <input type="file" accept="audio/*" onChange={handleAudioFiles} style={{position:"absolute",inset:0,opacity:0,width:"100%",height:"100%",cursor:"pointer"}}/>
              <div style={{display:"flex",alignItems:"center",gap:14,pointerEvents:"none"}}>
                <div style={{width:48,height:48,borderRadius:12,background:C.primaryDim,border:"1px solid "+C.primaryBorder,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                  <Ico d={IC.upload} s={22} c={C.primary} w={2}/>
                </div>
                <div>
                  <div style={{fontSize:15,fontWeight:600,color:C.text,fontFamily:C.sans,marginBottom:3}}>Single File</div>
                  <div style={{fontSize:12,color:C.muted,fontFamily:C.sans}}>MP3, M4A, M4B, OGG, AAC, FLAC</div>
                </div>
              </div>
            </label>
            <label style={{display:"block",width:"100%",background:C.card,border:"1px solid "+C.border2,borderRadius:16,padding:"20px",cursor:"pointer",marginBottom:12,boxSizing:"border-box",position:"relative"}}>
              <input type="file" accept="audio/*" multiple onChange={handleAudioFiles} style={{position:"absolute",inset:0,opacity:0,width:"100%",height:"100%",cursor:"pointer"}}/>
              <div style={{display:"flex",alignItems:"center",gap:14,pointerEvents:"none"}}>
                <div style={{width:48,height:48,borderRadius:12,background:C.greenDim,border:"1px solid "+C.greenBorder,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                  <Ico d={IC.folder} s={22} c={C.green} w={2}/>
                </div>
                <div>
                  <div style={{fontSize:15,fontWeight:600,color:C.text,fontFamily:C.sans,marginBottom:3}}>Multiple Files / Chapters</div>
                  <div style={{fontSize:12,color:C.muted,fontFamily:C.sans}}>Select multiple — each becomes a chapter</div>
                </div>
              </div>
            </label>
          </div>
        )}

        {step === 2 && (
          <div>
            {files.length > 0 && (
              <div style={{background:C.card,border:"1px solid "+C.greenBorder,borderRadius:12,padding:"12px 14px",marginBottom:18,display:"flex",alignItems:"center",gap:10}}>
                <Ico d={IC.check} s={18} c={C.green} w={2.5}/>
                <div>
                  <div style={{fontSize:13,fontWeight:600,color:C.green,fontFamily:C.sans}}>{files.length} file{files.length>1?"s":""} loaded</div>
                  <div style={{fontSize:11,color:C.muted,fontFamily:C.sans}}>{files.length>1?(files.length+" chapters detected"):files[0].name.substring(0,36)}</div>
                </div>
              </div>
            )}

            <div style={{marginBottom:18}}>
              <span style={lbl}>Cover Image (optional)</span>
              <label style={{display:"flex",gap:12,alignItems:"center",cursor:"pointer",position:"relative"}}>
                <input type="file" accept="image/*" onChange={handleCover} style={{position:"absolute",inset:0,opacity:0,width:"100%",height:"100%",cursor:"pointer"}}/>
                {coverUrl
                  ? <div style={{width:68,height:68,borderRadius:12,overflow:"hidden",flexShrink:0,pointerEvents:"none"}}><img src={coverUrl} style={{width:"100%",height:"100%",objectFit:"cover"}} alt=""/></div>
                  : <div style={{width:68,height:68,borderRadius:12,background:C.faint,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,pointerEvents:"none"}}><Ico d={IC.image} s={26} c={C.muted}/></div>
                }
                <div style={{flex:1,padding:"12px 14px",borderRadius:12,border:"1px dashed "+C.border2,color:C.muted,fontSize:13,fontFamily:C.sans,textAlign:"center",pointerEvents:"none"}}>
                  {coverUrl ? "Change cover image" : "Tap to pick cover image"}
                </div>
              </label>
            </div>

            <div style={{marginBottom:14}}>
              <span style={lbl}>Book Title *</span>
              <input value={bookTitle} onChange={e => setBookTitle(e.target.value)} placeholder="Enter book title" style={inp}/>
            </div>
            <div style={{marginBottom:14}}>
              <span style={lbl}>Author</span>
              <input value={author} onChange={e => setAuthor(e.target.value)} placeholder="Author name" style={inp}/>
            </div>
            <div style={{marginBottom:14}}>
              <span style={lbl}>Genre</span>
              <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                {GENRES.filter(g => g !== "All").map(g => (
                  <button key={g} onClick={() => setGenre(g)} style={{padding:"6px 12px",borderRadius:16,border:"1px solid "+(genre===g?C.primary:C.border2),background:genre===g?C.primaryDim:"transparent",color:genre===g?C.primary:C.muted,fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:C.sans}}>{g}</button>
                ))}
              </div>
            </div>
            <div style={{marginBottom:14}}>
              <span style={lbl}>Series (optional)</span>
              <div style={{display:"flex",gap:8}}>
                <input value={series} onChange={e => setSeries(e.target.value)} placeholder="Series name" style={{...inp,flex:1}}/>
                <input value={seriesNum} onChange={e => setSeriesNum(e.target.value)} placeholder="#" style={{...inp,width:60,flex:"none"}}/>
              </div>
            </div>

            {folders && folders.length > 0 && (
              <div style={{marginBottom:14}}>
                <span style={lbl}>Add to Folder (optional)</span>
                <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                  <button onClick={() => setFolder("")} style={{padding:"6px 12px",borderRadius:16,border:"1px solid "+(folder===""?C.highlight:C.border2),background:folder===""?"rgba(240,196,120,0.12)":"transparent",color:folder===""?C.highlight:C.muted,fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:C.sans}}>None</button>
                  {folders.map(f => (
                    <button key={f.id} onClick={() => setFolder(f.id)} style={{padding:"6px 12px",borderRadius:16,border:"1px solid "+(folder===f.id?C.highlight:C.border2),background:folder===f.id?"rgba(240,196,120,0.12)":"transparent",color:folder===f.id?C.highlight:C.muted,fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:C.sans}}>📁 {f.name}</button>
                  ))}
                </div>
              </div>
            )}

            {files.length > 1 && (
              <div style={{marginBottom:20}}>
                <span style={lbl}>Chapters ({files.length})</span>
                <div style={{background:C.card,border:"1px solid "+C.border,borderRadius:12,overflow:"hidden",maxHeight:160,overflowY:"auto"}}>
                  {files.map((f,i) => (
                    <div key={i} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",borderBottom:i<files.length-1?"1px solid "+C.border:"none"}}>
                      <span style={{fontSize:11,color:C.primary,fontWeight:700,fontFamily:C.sans,minWidth:24}}>#{i+1}</span>
                      <span style={{fontSize:12,color:C.text,fontFamily:C.sans,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{f.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button onClick={handleSave} disabled={!bookTitle.trim()} style={{width:"100%",padding:"16px",borderRadius:14,background:bookTitle.trim()?C.primary:"rgba(224,120,88,0.3)",border:"none",cursor:bookTitle.trim()?"pointer":"not-allowed",color:"#fff",fontSize:16,fontWeight:700,fontFamily:C.sans,marginBottom:20}}>
              {showFileStep ? "Add to Library" : "Save Changes"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Create Folder Modal ────────────────────────────────────────────────────
function CreateFolderModal({ onClose, onSave, parentId, parentName }) {
  const [name, setName] = useState("");
  const inp = {width:"100%",background:C.card,border:"1px solid "+C.border2,borderRadius:12,padding:"12px 14px",color:C.text,fontSize:16,fontFamily:C.sans,outline:"none",caretColor:C.primary,boxSizing:"border-box"};
  return (
    <div style={{position:"fixed",inset:0,zIndex:3000,background:"rgba(11,26,27,0.95)",display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
      <div style={{width:"100%",maxWidth:430,background:C.card,borderRadius:"20px 20px 0 0",padding:"24px 20px 36px"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
          <h3 style={{margin:0,fontFamily:C.serif,fontSize:18,color:C.text}}>New Folder</h3>
          <button onClick={onClose} style={{background:"none",border:"none",cursor:"pointer",padding:4}}><Ico d={IC.x} s={20} c={C.muted}/></button>
        </div>
        {parentName && <p style={{margin:"0 0 16px",fontSize:12,color:C.muted,fontFamily:C.sans}}>Inside: 📁 {parentName}</p>}
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Folder name" autoFocus style={inp}/>
        <button onClick={() => { if (name.trim()) { onSave({ id:"fold_"+uid(), name:name.trim(), parentId:parentId||null, type:"folder", createdAt:Date.now() }); } }} disabled={!name.trim()} style={{width:"100%",padding:"14px",borderRadius:12,background:name.trim()?C.primary:"rgba(224,120,88,0.3)",border:"none",cursor:name.trim()?"pointer":"not-allowed",color:"#fff",fontSize:15,fontWeight:700,fontFamily:C.sans,marginTop:14}}>
          Create Folder
        </button>
      </div>
    </div>
  );
}

// ── Home Screen ────────────────────────────────────────────────────────────
function HomeScreen({ xp, todayMin, streakDays, playing, bookProgress, tapCounts, openBook, onCoverTap, allBooks, onAdd }) {
  const DAILY_GOAL = 30;
  const lvl = getLvl(xp);
  const tonight = getTonightLabel();
  const last7 = streakDays.slice(-7);
  const inProgress = allBooks.filter(b => {
    if (b.type === "folder") return false;
    const p = bookProgress[b.id] !== undefined ? bookProgress[b.id] : (b.dp || 0);
    return p > 0 && p < 1;
  });
  const seed = new Date().getDate();
  const cands = allBooks.filter(b => {
    if (b.type === "folder") return false;
    return (bookProgress[b.id] !== undefined ? bookProgress[b.id] : (b.dp || 0)) < 0.95;
  });
  const tonightBook = cands[seed % cands.length] || null;

  return (
    <div style={{padding:"20px 18px 110px"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:22}}>
        <div>
          <p style={{margin:"0 0 4px",fontSize:11,fontWeight:600,letterSpacing:1.8,color:C.muted,textTransform:"uppercase",fontFamily:C.sans}}>{tonight.label}</p>
          <h1 style={{margin:0,fontFamily:C.serif,fontSize:28,fontWeight:700,color:C.text,letterSpacing:-0.5}}>Your Shelf</h1>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <button onClick={onAdd} style={{width:36,height:36,borderRadius:18,background:C.primary,border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 4px 14px "+C.primary+"40"}}>
            <Ico d={IC.plus} s={18} c="#fff" w={2.5}/>
          </button>
          <div style={{background:C.card,borderRadius:12,padding:"8px 12px",border:"1px solid "+C.border,textAlign:"center"}}>
            <div style={{fontSize:10,color:C.primary,fontWeight:700,letterSpacing:1,fontFamily:C.sans}}>LVL {lvl.idx+1}</div>
            <div style={{fontSize:9,color:C.muted,fontFamily:C.sans}}>{lvl.name.split(" ")[0]}</div>
          </div>
        </div>
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:20}}>
        <div style={{background:C.card,border:"1px solid "+C.border,borderRadius:16,padding:"14px",display:"flex",gap:12,alignItems:"center"}}>
          <div style={{position:"relative",flexShrink:0}}>
            <Ring p={todayMin/DAILY_GOAL} size={60} sw={4} color={todayMin>=DAILY_GOAL?C.green:C.primary}/>
            <div style={{position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}>
              <span style={{fontFamily:C.serif,fontSize:15,fontWeight:700,color:C.text,lineHeight:1}}>{Math.floor(todayMin)}</span>
              <span style={{fontSize:7,color:C.muted,letterSpacing:0.8,textTransform:"uppercase",fontFamily:C.sans}}>min</span>
            </div>
          </div>
          <div>
            <p style={{margin:"0 0 3px",fontSize:9,fontWeight:700,letterSpacing:1.4,color:C.muted,textTransform:"uppercase",fontFamily:C.sans}}>Daily Goal</p>
            <p style={{margin:0,fontFamily:C.serif,fontSize:13,color:C.text}}>{todayMin>=DAILY_GOAL?"Crushed it!":(DAILY_GOAL-Math.floor(todayMin))+"m to go"}</p>
            <p style={{margin:"3px 0 0",fontSize:10,color:C.muted,fontFamily:C.sans}}>{playing?"Counting…":"Tap play"}</p>
          </div>
        </div>

        <div style={{background:C.card,border:"1px solid "+C.border,borderRadius:16,padding:"14px",position:"relative",overflow:"hidden"}}>
          <div style={{position:"absolute",top:-15,right:-15,width:60,height:60,borderRadius:"50%",background:C.primary+"18",filter:"blur(16px)",pointerEvents:"none"}}/>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
            <div>
              <p style={{margin:"0 0 2px",fontSize:9,fontWeight:700,letterSpacing:1.4,color:C.muted,textTransform:"uppercase",fontFamily:C.sans}}>Streak</p>
              <div style={{display:"flex",alignItems:"baseline",gap:4}}>
                <span style={{fontFamily:C.serif,fontSize:24,fontWeight:700,color:C.text}}>{last7.filter(Boolean).length}</span>
                <span style={{fontSize:11,color:C.muted,fontFamily:C.sans}}>days</span>
              </div>
            </div>
            <div style={{animation:"ssflicker 1.5s ease-in-out infinite alternate"}}>
              <Ico d={IC.flame} s={22} c={C.primary} f={C.primary} w={1}/>
            </div>
          </div>
          <div style={{display:"flex",alignItems:"flex-end",gap:3}}>
            {last7.map((mins, i) => {
              const lit = mins >= 5, isToday = i === last7.length-1, intensity = Math.min(1, mins/30);
              return (
                <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
                  <div style={{width:"100%",borderRadius:2,background:lit?C.primary:"rgba(255,255,255,0.07)",height:lit?(8+intensity*20)+"px":"8px",opacity:lit?0.5+intensity*0.5:0.35}}/>
                  <span style={{fontSize:8,color:isToday?C.primary:C.faint,fontWeight:isToday?700:400,fontFamily:C.sans}}>{DAY_LABELS[i]}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {tonightBook && (
        <div onClick={() => openBook(tonightBook)} style={{background:C.card,border:"1px solid "+C.border,borderRadius:18,padding:"16px",marginBottom:22,cursor:"pointer",position:"relative",overflow:"hidden"}}>
          <div style={{display:"flex",gap:14,alignItems:"center"}}>
            <div onClick={e => { e.stopPropagation(); onCoverTap(tonightBook.id); }}>
              <CoverArt id={tonightBook.id} size={76} radius={12} glowing={(tapCounts[tonightBook.id]||0)>=5} coverUrl={tonightBook.coverUrl} title={tonightBook.title}/>
            </div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{display:"flex",alignItems:"center",gap:5,marginBottom:5}}>
                <Ico d={IC.sparkles} s={11} c={C.highlight} w={1.5}/>
                <span style={{fontSize:9,fontWeight:700,letterSpacing:1.5,color:C.highlight,textTransform:"uppercase",fontFamily:C.sans}}>{tonight.label}</span>
              </div>
              <div style={{fontFamily:C.serif,fontSize:17,color:C.text,marginBottom:2,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{tonightBook.title}</div>
              <div style={{fontSize:12,color:C.muted,fontFamily:C.sans}}>{tonightBook.author}</div>
            </div>
            <div style={{width:38,height:38,borderRadius:19,background:C.primary,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
              <Ico d={IC.play} s={14} c="#fff" w={2.5}/>
            </div>
          </div>
        </div>
      )}

      {inProgress.length > 0 && (
        <div style={{marginBottom:20}}>
          <p style={{margin:"0 0 12px",fontSize:10,fontWeight:700,letterSpacing:1.5,color:C.muted,textTransform:"uppercase",fontFamily:C.sans}}>Continue Listening</p>
          {inProgress.map((b, i) => {
            const prog = bookProgress[b.id] !== undefined ? bookProgress[b.id] : (b.dp || 0);
            return (
              <div key={b.id} onClick={() => openBook(b)} style={{display:"flex",alignItems:"center",gap:14,padding:"13px 0",borderTop:"1px solid "+C.border,borderBottom:i===inProgress.length-1?"1px solid "+C.border:"none",cursor:"pointer"}}>
                <div style={{position:"relative",flexShrink:0}}>
                  <Ring p={prog} size={52} sw={2.5}/>
                  <div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center"}}>
                    <CoverArt id={b.id} size={36} radius={6} coverUrl={b.coverUrl} title={b.title}/>
                  </div>
                </div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:15,fontWeight:600,color:C.text,fontFamily:C.serif,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{b.title}</div>
                  <div style={{fontSize:11,color:C.muted,fontFamily:C.sans,marginTop:2}}>{b.author}</div>
                </div>
                <div style={{display:"flex",alignItems:"center",gap:10}}>
                  <span style={{fontSize:12,color:C.primary,fontWeight:600,fontFamily:C.sans}}>{Math.round(prog*100)}%</span>
                  <div style={{width:32,height:32,borderRadius:16,background:C.primary,display:"flex",alignItems:"center",justifyContent:"center"}}>
                    <Ico d={IC.play} s={12} c="#fff" w={2.5}/>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div style={{background:C.card,border:"1px solid "+C.border,borderRadius:14,padding:"14px 16px"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
          <span style={{fontSize:12,fontWeight:600,color:C.text,fontFamily:C.sans}}>{lvl.name}</span>
          <span style={{fontSize:11,color:C.muted,fontFamily:C.sans}}>{Math.floor(xp)} XP</span>
        </div>
        <div style={{height:4,background:C.faint,borderRadius:4,overflow:"hidden"}}>
          <div style={{height:"100%",width:(lvl.pct*100)+"%",background:"linear-gradient(90deg,"+C.primary+","+C.highlight+")",borderRadius:4,transition:"width 1s ease"}}/>
        </div>
        {lvl.idx < 7 && (
          <div style={{fontSize:10,color:C.muted,marginTop:6,fontFamily:C.sans,textAlign:"right"}}>
            {Math.floor(lvl.next-xp)} XP to {LEVELS[lvl.idx+1] ? LEVELS[lvl.idx+1].name : ""}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Library Screen ─────────────────────────────────────────────────────────
function LibraryScreen({ bookProgress, tapCounts, openBook, onCoverTap, allItems, onAddBook, onAddFolder, onDelete, onEdit, currentFolderId, onFolderOpen, onFolderBack, folderPath }) {
  const [filterG, setFilterG] = useState("All");
  const [search, setSearch] = useState("");

  const visibleItems = allItems.filter(item => {
    if (item.type === "folder") {
      return (item.parentId || null) === (currentFolderId || null);
    }
    const inFolder = (item.folderId || "") === (currentFolderId || "");
    const gm = filterG === "All" || item.genre === filterG;
    const sm = !search || item.title.toLowerCase().indexOf(search.toLowerCase()) >= 0 || (item.author||"").toLowerCase().indexOf(search.toLowerCase()) >= 0;
    return inFolder && gm && sm;
  });

  const folders = visibleItems.filter(i => i.type === "folder");
  const books = visibleItems.filter(i => i.type !== "folder");
  const currentFolder = folderPath.length > 0 ? folderPath[folderPath.length-1] : null;

  return (
    <div style={{padding:"20px 18px 110px"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          {currentFolder && (
            <button onClick={onFolderBack} style={{background:"none",border:"none",cursor:"pointer",padding:4}}>
              <Ico d={IC.chevL} s={22} c={C.text} w={2}/>
            </button>
          )}
          <h1 style={{fontFamily:C.serif,fontSize:24,fontWeight:700,color:C.text,margin:0,letterSpacing:-0.5}}>
            {currentFolder ? ("📁 "+currentFolder.name) : "Library"}
          </h1>
        </div>
        <div style={{display:"flex",gap:8}}>
          <button onClick={onAddFolder} style={{width:36,height:36,borderRadius:18,background:C.card,border:"1px solid "+C.border2,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>
            <Ico d={IC.folderPlus} s={18} c={C.muted} w={2}/>
          </button>
          <button onClick={onAddBook} style={{width:36,height:36,borderRadius:18,background:C.primary,border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 4px 14px "+C.primary+"40"}}>
            <Ico d={IC.plus} s={18} c="#fff" w={2.5}/>
          </button>
        </div>
      </div>

      {folderPath.length > 0 && (
        <div style={{display:"flex",alignItems:"center",gap:4,marginBottom:14,flexWrap:"wrap"}}>
          <span style={{fontSize:11,color:C.muted,fontFamily:C.sans,cursor:"pointer"}} onClick={() => onFolderBack(-1)}>Library</span>
          {folderPath.map((f, i) => (
            <span key={f.id} style={{display:"flex",alignItems:"center",gap:4}}>
              <Ico d={IC.chevR} s={12} c={C.faint} w={1.5}/>
              <span style={{fontSize:11,color:i===folderPath.length-1?C.text:C.muted,fontFamily:C.sans,cursor:"pointer"}} onClick={() => i < folderPath.length-1 && onFolderOpen(f)}>{f.name}</span>
            </span>
          ))}
        </div>
      )}

      <div style={{display:"flex",alignItems:"center",gap:10,background:C.card,border:"1px solid "+C.border,borderRadius:14,padding:"11px 14px",marginBottom:14}}>
        <Ico d={IC.search} s={16} c={C.muted} w={1.5}/>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search books and authors…" style={{flex:1,background:"none",border:"none",outline:"none",color:C.text,fontSize:14,fontFamily:C.sans}}/>
        {search && <button onClick={() => setSearch("")} style={{background:"none",border:"none",cursor:"pointer",padding:0}}><Ico d={IC.x} s={14} c={C.muted}/></button>}
      </div>

      <div style={{display:"flex",gap:7,overflowX:"auto",scrollbarWidth:"none",marginBottom:18,paddingBottom:2}}>
        {GENRES.map(g => (
          <button key={g} onClick={() => setFilterG(g)} style={{flexShrink:0,padding:"7px 16px",borderRadius:20,border:"1px solid "+(filterG===g?C.primary:C.border2),background:filterG===g?C.primaryDim:"transparent",color:filterG===g?C.primary:C.muted,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:C.sans}}>{g}</button>
        ))}
      </div>

      {folders.length > 0 && (
        <div style={{marginBottom:16}}>
          <p style={{margin:"0 0 10px",fontSize:10,fontWeight:700,letterSpacing:1.5,color:C.muted,textTransform:"uppercase",fontFamily:C.sans}}>Folders</p>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            {folders.map(f => (
              <div key={f.id} onClick={() => onFolderOpen(f)} style={{background:C.card,border:"1px solid "+C.border2,borderRadius:14,padding:"14px",cursor:"pointer",display:"flex",alignItems:"center",gap:10,position:"relative"}}>
                <div style={{width:40,height:40,borderRadius:10,background:"rgba(240,196,120,0.12)",border:"1px solid rgba(240,196,120,0.25)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
                  <Ico d={IC.folder} s={20} c={C.highlight} w={1.8}/>
                </div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:13,fontWeight:600,color:C.text,fontFamily:C.sans,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{f.name}</div>
                  <div style={{fontSize:10,color:C.muted,fontFamily:C.sans,marginTop:2}}>
                    {allItems.filter(i => i.folderId === f.id || i.parentId === f.id).length} items
                  </div>
                </div>
                <button onClick={e => { e.stopPropagation(); onDelete(f.id, false); }} style={{background:"none",border:"none",cursor:"pointer",padding:4,position:"absolute",top:8,right:8}}>
                  <Ico d={IC.trash} s={14} c={C.faint} w={1.5}/>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        {folders.length > 0 && books.length > 0 && (
          <p style={{margin:"0 0 10px",fontSize:10,fontWeight:700,letterSpacing:1.5,color:C.muted,textTransform:"uppercase",fontFamily:C.sans}}>Books</p>
        )}
        {books.map(b => {
          const prog = bookProgress[b.id] !== undefined ? bookProgress[b.id] : (b.dp || 0);
          const pct = Math.round(prog * 100);
          return (
            <div key={b.id} style={{display:"flex",gap:12,padding:"16px 0",borderBottom:"1px solid "+C.border,alignItems:"flex-start"}}>
              <div onClick={() => openBook(b)} style={{display:"flex",gap:12,flex:1,minWidth:0,cursor:"pointer",alignItems:"center"}}>
                <div onClick={e => { e.stopPropagation(); onCoverTap(b.id); }}>
                  <CoverArt id={b.id} size={68} radius={12} glowing={(tapCounts[b.id]||0)>=5} coverUrl={b.coverUrl} title={b.title}/>
                </div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:2}}>
                    <div style={{fontSize:15,fontWeight:600,color:C.text,fontFamily:C.serif,flex:1,marginRight:8}}>{b.title}</div>
                    {prog === 1 && <span style={{fontSize:9,fontWeight:700,color:C.green,background:C.greenDim,border:"1px solid "+C.greenBorder,borderRadius:5,padding:"2px 6px",flexShrink:0,fontFamily:C.sans}}>DONE</span>}
                  </div>
                  <div style={{fontSize:12,color:C.muted,marginBottom:4,fontFamily:C.sans}}>{b.author}</div>
                  {b.series && <div style={{fontSize:10,color:C.highlight,fontFamily:C.sans,marginBottom:3}}>📚 {b.series}{b.seriesNum?" #"+b.seriesNum:""}</div>}
                  {b.chapters && b.chapters.length > 1 && <div style={{fontSize:10,color:C.muted,fontFamily:C.sans,marginBottom:4}}>{b.chapters.length} chapters</div>}
                  {prog === 0 && <span style={{fontSize:11,color:C.faint,fontFamily:C.sans}}>Not started yet</span>}
                  {prog === 1 && <span style={{fontSize:11,color:C.green,fontFamily:C.sans}}>✓ Completed</span>}
                  {prog > 0 && prog < 1 && (
                    <div>
                      <div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}>
                        <span style={{fontSize:10,color:C.muted,fontFamily:C.sans}}>{pct}% complete</span>
                      </div>
                      <div style={{height:2,background:C.faint,borderRadius:2,overflow:"hidden"}}>
                        <div style={{height:"100%",width:pct+"%",background:C.primary,borderRadius:2}}/>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:8,flexShrink:0,paddingTop:4}}>
                {!b.preset && <button onClick={() => onEdit(b)} style={{background:"none",border:"none",cursor:"pointer",padding:4}}><Ico d={IC.edit} s={16} c={C.muted} w={1.5}/></button>}
                <button onClick={() => onDelete(b.id, b.preset)} style={{background:"none",border:"none",cursor:"pointer",padding:4}}><Ico d={IC.trash} s={16} c={C.muted} w={1.5}/></button>
              </div>
            </div>
          );
        })}
        {folders.length === 0 && books.length === 0 && (
          <div style={{textAlign:"center",padding:"48px 0",color:C.muted,fontFamily:C.sans}}>
            <div style={{fontSize:36,marginBottom:12}}>📚</div>
            <p style={{fontSize:14,margin:0}}>This folder is empty</p>
            <p style={{fontSize:12,marginTop:4,color:C.faint}}>Tap + to add a book or 📁 to add a folder</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Player Screen ──────────────────────────────────────────────────────────
function PlayerScreen({ book, playing, pos, speed, bookmarked, volume, audioDuration, currentChapterIdx, tapCounts, togglePlay, setPos, setSpeed, setVolume, onBookmark, goBack, onCoverTap, onSleepSet, onChapterSelect }) {
  const [speedOpen, setSpeedOpen] = useState(false);
  const [sleepOpen, setSleepOpen] = useState(false);
  const [chapOpen, setChapOpen] = useState(false);
  const [ambOpen, setAmbOpen] = useState(false);
  const [amb, setAmb] = useState(null);
  const [sleep, setSleep] = useState(null);

  const chapters = book.preset ? [] : (book.chapters || []);
  const displayDuration = (audioDuration && !isNaN(audioDuration)) ? audioDuration : (book.duration || 0);
  const elapsed = Math.floor(displayDuration * pos);
  const remaining = displayDuration - elapsed;
  const bars = [0.4,0.8,1,0.55,0.9,0.45,0.75,0.5,0.85,0.6,0.95,0.4];

  function closeAll() { setSpeedOpen(false); setSleepOpen(false); setChapOpen(false); setAmbOpen(false); }

  return (
    <div style={{minHeight:"100vh",background:C.bg,display:"flex",flexDirection:"column",paddingBottom:30,position:"relative"}}>
      <div style={{position:"absolute",top:0,left:0,right:0,height:280,background:"radial-gradient(ellipse at 50% 0%,"+C.primary+"0A 0%,transparent 70%)",pointerEvents:"none"}}/>

      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"16px 18px 0",position:"relative",zIndex:2}}>
        <button onClick={goBack} style={{width:38,height:38,borderRadius:12,background:C.card,border:"1px solid "+C.border2,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>
          <Ico d={IC.chevL} s={20} c={C.text} w={2}/>
        </button>
        <p style={{margin:0,fontSize:10,fontWeight:700,letterSpacing:1.8,color:C.muted,textTransform:"uppercase",fontFamily:C.sans}}>Now Playing</p>
        <button onClick={onBookmark} style={{width:38,height:38,borderRadius:12,background:bookmarked?C.primaryDim:C.card,border:"1px solid "+(bookmarked?C.primaryBorder:C.border2),cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>
          <Ico d={IC.bookmark} s={18} c={bookmarked?C.primary:C.muted} w={bookmarked?2.2:1.6}/>
        </button>
      </div>

      <div style={{padding:"18px 36px 0",display:"flex",justifyContent:"center",position:"relative",zIndex:2}}>
        <div onClick={() => onCoverTap(book.id)} style={{cursor:"pointer",transform:playing?"scale(1.02)":"scale(1)",transition:"transform 0.5s ease",width:"100%",maxWidth:240}}>
          <CoverArt id={book.id} size={240} radius={20} glowing={(tapCounts[book.id]||0)>=5} coverUrl={book.coverUrl} title={book.title}/>
          {(tapCounts[book.id]||0) > 0 && (tapCounts[book.id]||0) < 5 && (
            <div style={{textAlign:"center",marginTop:6,fontSize:10,color:C.highlight,fontFamily:C.sans}}>{5-(tapCounts[book.id]||0)} more taps for easter egg…</div>
          )}
        </div>
      </div>

      <div style={{padding:"14px 22px 0",display:"flex",justifyContent:"space-between",alignItems:"center",position:"relative",zIndex:2}}>
        <div style={{flex:1,minWidth:0,marginRight:12}}>
          <h2 style={{fontFamily:C.serif,fontSize:20,fontWeight:700,color:C.text,margin:"0 0 3px",letterSpacing:-0.4,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{book.title}</h2>
          <p style={{margin:"0 0 2px",fontSize:13,color:C.muted,fontFamily:C.sans}}>{book.author}</p>
          {chapters.length > 1 && (
            <p style={{margin:0,fontSize:11,color:C.primary,fontFamily:C.sans,fontWeight:600}}>Chapter {currentChapterIdx+1} of {chapters.length}</p>
          )}
          {book.series && (
            <p style={{margin:"2px 0 0",fontSize:11,color:C.highlight,fontFamily:C.sans}}>📚 {book.series}{book.seriesNum?" #"+book.seriesNum:""}</p>
          )}
        </div>
        <div style={{display:"flex",alignItems:"center",gap:2,height:22,flexShrink:0}}>
          {bars.map((h,i) => (
            <div key={i} style={{width:3,borderRadius:2,background:playing?C.primary:C.faint,height:(h*100)+"%",animation:playing?("sswave "+(0.5+i*0.09)+"s ease-in-out "+(i*0.07)+"s infinite alternate"):"none"}}/>
          ))}
        </div>
      </div>

      <div style={{padding:"14px 22px 0",position:"relative",zIndex:2}}>
        <div style={{position:"relative",height:4,background:C.faint,borderRadius:4,cursor:"pointer"}} onClick={e => {
          const r = e.currentTarget.getBoundingClientRect();
          setPos(Math.max(0, Math.min(1, (e.clientX-r.left)/r.width)));
        }}>
          <div style={{height:"100%",width:(pos*100)+"%",background:"linear-gradient(90deg,"+C.primary+","+C.highlight+")",borderRadius:4,pointerEvents:"none"}}/>
          <div style={{position:"absolute",top:"50%",left:(pos*100)+"%",transform:"translate(-50%,-50%)",width:14,height:14,borderRadius:7,background:C.primary,border:"2.5px solid "+C.bg,pointerEvents:"none"}}/>
        </div>
        <div style={{display:"flex",justifyContent:"space-between",marginTop:8}}>
          <span style={{fontSize:11,color:C.muted,fontFamily:C.sans}}>{fmtT(elapsed)}</span>
          <span style={{fontSize:10,color:C.faint,fontFamily:C.sans}}>{displayDuration > 0 ? fmtH(displayDuration) : ""}</span>
          <span style={{fontSize:11,color:C.muted,fontFamily:C.sans}}>-{fmtT(remaining)}</span>
        </div>
      </div>

      <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:20,padding:"18px 22px 0",position:"relative",zIndex:2}}>
        <button onClick={() => { if (chapters.length > 1) onChapterSelect(Math.max(0, currentChapterIdx-1)); }} style={{background:"none",border:"none",cursor:"pointer",opacity:chapters.length>1?1:0.3,padding:8}}>
          <Ico d={IC.skipB} s={24} c={C.text} w={1.8}/>
        </button>
        <button onClick={() => setPos(Math.max(0, pos - (displayDuration>0?30/displayDuration:0.015)))} style={{width:46,height:46,borderRadius:23,background:C.card,border:"1px solid "+C.border2,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>
          <span style={{fontSize:10,color:C.muted,fontFamily:C.sans}}>← 30s</span>
        </button>
        <button onClick={togglePlay} style={{width:68,height:68,borderRadius:34,background:C.primary,border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:playing?"0 0 32px "+C.primary+"50":"0 8px 24px "+C.primary+"30",transition:"box-shadow 0.3s",flexShrink:0}}>
          <Ico d={playing?IC.pause:IC.play} s={26} c="#fff" w={2.5}/>
        </button>
        <button onClick={() => setPos(Math.min(1, pos + (displayDuration>0?30/displayDuration:0.015)))} style={{width:46,height:46,borderRadius:23,background:C.card,border:"1px solid "+C.border2,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>
          <span style={{fontSize:10,color:C.muted,fontFamily:C.sans}}>30s →</span>
        </button>
        <button onClick={() => { if (chapters.length > 1) onChapterSelect(Math.min(chapters.length-1, currentChapterIdx+1)); }} style={{background:"none",border:"none",cursor:"pointer",opacity:chapters.length>1?1:0.3,padding:8}}>
          <Ico d={IC.skipF} s={24} c={C.text} w={1.8}/>
        </button>
      </div>

      <div style={{padding:"12px 28px 0",display:"flex",alignItems:"center",gap:10,position:"relative",zIndex:2}}>
        <Ico d={IC.volume} s={16} c={C.muted} w={1.5}/>
        <input type="range" min="0" max="1" step="0.01" value={volume} onChange={e => setVolume(parseFloat(e.target.value))} style={{flex:1,accentColor:C.primary,cursor:"pointer"}}/>
        <span style={{fontSize:11,color:C.muted,fontFamily:C.sans,minWidth:28}}>{Math.round(volume*100)}%</span>
      </div>

      <div style={{display:"flex",justifyContent:"space-around",padding:"12px 16px 0",position:"relative",zIndex:2,flexWrap:"wrap",gap:8}}>
        <div style={{position:"relative"}}>
          <button onClick={() => { closeAll(); setSpeedOpen(!speedOpen); }} style={{padding:"9px 14px",borderRadius:12,background:speedOpen?C.primaryDim:"transparent",border:"1px solid "+(speedOpen?C.primaryBorder:C.border2),cursor:"pointer",display:"flex",alignItems:"center",gap:6}}>
            <Ico d={IC.zap} s={14} c={C.highlight} w={2}/>
            <span style={{fontSize:13,fontWeight:700,color:C.highlight,fontFamily:C.sans}}>{speed}x</span>
          </button>
          {speedOpen && (
            <div style={{position:"absolute",bottom:"110%",left:0,background:C.surface,border:"1px solid "+C.border2,borderRadius:14,padding:6,zIndex:300,minWidth:90,boxShadow:"0 8px 32px rgba(0,0,0,0.5)"}}>
              {[0.75,1.0,1.25,1.5,1.75,2.0,2.5].map(s => (
                <button key={s} onClick={() => { setSpeed(s); lsSet("ss_speed",s); setSpeedOpen(false); }} style={{display:"block",width:"100%",padding:"9px 14px",textAlign:"center",background:speed===s?C.primaryDim:"none",border:"none",borderRadius:10,cursor:"pointer",color:speed===s?C.primary:C.text,fontSize:14,fontWeight:speed===s?600:400,fontFamily:C.sans}}>{s}x</button>
              ))}
            </div>
          )}
        </div>

        <div style={{position:"relative"}}>
          <button onClick={() => { closeAll(); setSleepOpen(!sleepOpen); }} style={{padding:"9px 14px",borderRadius:12,background:sleep?C.primaryDim:"transparent",border:"1px solid "+(sleep?C.primaryBorder:C.border2),cursor:"pointer",display:"flex",alignItems:"center",gap:6}}>
            <Ico d={IC.moon} s={14} c={sleep?C.primary:C.muted} w={1.8}/>
            <span style={{fontSize:12,color:sleep?C.primary:C.muted,fontFamily:C.sans}}>{sleep||"Sleep"}</span>
          </button>
          {sleepOpen && (
            <div style={{position:"absolute",bottom:"110%",left:"50%",transform:"translateX(-50%)",background:C.surface,border:"1px solid "+C.border2,borderRadius:14,padding:6,zIndex:300,minWidth:150,boxShadow:"0 8px 32px rgba(0,0,0,0.5)"}}>
              {["Off","5 min","15 min","30 min","60 min"].map(s => (
                <button key={s} onClick={() => { const m = s==="Off"?null:parseInt(s); setSleep(s==="Off"?null:s); setSleepOpen(false); onSleepSet(m); }} style={{display:"block",width:"100%",padding:"9px 14px",textAlign:"left",background:"none",border:"none",borderRadius:10,cursor:"pointer",color:C.text,fontSize:13,fontFamily:C.sans}}>{s}</button>
              ))}
            </div>
          )}
        </div>

        <div style={{position:"relative"}}>
          <button onClick={() => { closeAll(); setAmbOpen(!ambOpen); }} style={{padding:"9px 14px",borderRadius:12,background:amb?C.primaryDim:"transparent",border:"1px solid "+(amb?C.primaryBorder:C.border2),cursor:"pointer",display:"flex",alignItems:"center",gap:6}}>
            <Ico d={IC.music} s={14} c={amb?C.primary:C.muted} w={1.8}/>
            <span style={{fontSize:12,color:amb?C.primary:C.muted,fontFamily:C.sans}}>
              {amb ? AMBIENT.filter(a => a.id===amb).map(a => a.label)[0] : "Ambient"}
            </span>
          </button>
          {ambOpen && (
            <div style={{position:"absolute",bottom:"110%",right:0,background:C.surface,border:"1px solid "+C.border2,borderRadius:14,padding:12,zIndex:300,minWidth:210,boxShadow:"0 8px 32px rgba(0,0,0,0.5)"}}>
              <p style={{margin:"0 0 10px",fontSize:10,fontWeight:700,letterSpacing:1.5,color:C.muted,textTransform:"uppercase",fontFamily:C.sans}}>Ambient Sounds</p>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:6}}>
                {AMBIENT.map(a => (
                  <button key={a.id} onClick={() => setAmb(amb===a.id?null:a.id)} style={{padding:"9px 10px",borderRadius:10,border:"1px solid "+(amb===a.id?C.primaryBorder:C.border),background:amb===a.id?C.primaryDim:"transparent",cursor:"pointer",display:"flex",alignItems:"center",gap:6,color:amb===a.id?C.primary:C.muted,fontSize:12,fontFamily:C.sans}}>{a.icon} {a.label}</button>
                ))}
              </div>
            </div>
          )}
        </div>

        {chapters.length > 1 && (
          <div style={{position:"relative"}}>
            <button onClick={() => { closeAll(); setChapOpen(!chapOpen); }} style={{padding:"9px 14px",borderRadius:12,background:chapOpen?C.primaryDim:"transparent",border:"1px solid "+(chapOpen?C.primaryBorder:C.border2),cursor:"pointer",display:"flex",alignItems:"center",gap:6}}>
              <Ico d={IC.list} s={14} c={C.muted} w={1.8}/>
              <span style={{fontSize:12,color:C.muted,fontFamily:C.sans}}>Ch. {currentChapterIdx+1}/{chapters.length}</span>
            </button>
            {chapOpen && (
              <div style={{position:"absolute",bottom:"110%",right:0,background:C.surface,border:"1px solid "+C.border2,borderRadius:14,padding:6,zIndex:300,width:220,maxHeight:260,overflowY:"auto",boxShadow:"0 8px 32px rgba(0,0,0,0.5)"}}>
                {chapters.map((ch, i) => (
                  <div key={i} onClick={() => { onChapterSelect(i); setChapOpen(false); }} style={{display:"flex",alignItems:"center",gap:10,padding:"9px 12px",borderRadius:10,background:i===currentChapterIdx?C.primaryDim:"none",cursor:"pointer"}}>
                    <span style={{fontSize:11,color:i===currentChapterIdx?C.primary:C.muted,fontWeight:700,fontFamily:C.sans,minWidth:20}}>#{i+1}</span>
                    <span style={{fontSize:13,color:i===currentChapterIdx?C.primary:C.text,fontFamily:C.sans,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{ch.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Bookmarks Screen ───────────────────────────────────────────────────────
function BookmarksScreen({ bookmarks, allItems }) {
  return (
    <div style={{padding:"20px 18px 110px"}}>
      <h1 style={{fontFamily:C.serif,fontSize:28,fontWeight:700,color:C.text,margin:"0 0 4px",letterSpacing:-0.5}}>Bookmarks</h1>
      <p style={{margin:"0 0 22px",fontSize:12,color:C.muted,fontFamily:C.sans}}>{bookmarks.length} saved moments</p>
      {bookmarks.length === 0 && (
        <div style={{textAlign:"center",padding:"60px 0",color:C.muted,fontFamily:C.sans}}>
          <div style={{fontSize:40,marginBottom:12}}>🔖</div>
          <p style={{fontSize:14,margin:0}}>No bookmarks yet</p>
          <p style={{fontSize:12,marginTop:4,color:C.faint}}>Tap the bookmark icon while listening</p>
        </div>
      )}
      {bookmarks.map((bm, i) => {
        const book = allItems.filter(b => b.id === bm.bookId)[0] || SAMPLE_BOOKS[0];
        return (
          <div key={i} style={{display:"flex",gap:14,padding:"16px 0",borderTop:"1px solid "+C.border}}>
            <CoverArt id={bm.bookId} size={50} radius={8} coverUrl={book.coverUrl} title={book.title}/>
            <div style={{flex:1,minWidth:0}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
                <div style={{fontFamily:C.serif,fontSize:14,fontWeight:600,color:C.text,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:"65%"}}>{book.title}</div>
                <div style={{fontSize:12,color:C.primary,fontWeight:600,flexShrink:0,fontFamily:C.sans}}>{bm.time}</div>
              </div>
              <div style={{fontSize:11,color:C.muted,fontFamily:C.sans}}>{bm.chapterName || ("Chapter "+bm.chapter)}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Achievements Screen ────────────────────────────────────────────────────
function AchieveScreen({ xp, achievements }) {
  const lvl = getLvl(xp);
  return (
    <div style={{padding:"20px 18px 110px"}}>
      <h1 style={{fontFamily:C.serif,fontSize:28,fontWeight:700,color:C.text,margin:"0 0 4px",letterSpacing:-0.5}}>Achievements</h1>
      <p style={{margin:"0 0 20px",fontSize:12,color:C.muted,fontFamily:C.sans}}>{Math.floor(xp)} XP · Level {lvl.idx+1}</p>
      <div style={{background:C.card,border:"1px solid "+C.border,borderRadius:14,padding:"14px 16px",marginBottom:22}}>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
          <span style={{fontSize:13,fontWeight:600,color:C.text,fontFamily:C.sans}}>{lvl.name}</span>
          <span style={{fontSize:12,color:C.muted,fontFamily:C.sans}}>{Math.floor(lvl.pct*100)}%</span>
        </div>
        <div style={{height:6,background:C.faint,borderRadius:4,overflow:"hidden"}}>
          <div style={{height:"100%",width:(lvl.pct*100)+"%",background:"linear-gradient(90deg,"+C.primary+","+C.highlight+")",borderRadius:4,transition:"width 0.8s ease"}}/>
        </div>
        {lvl.idx < 7 && (
          <div style={{fontSize:10,color:C.muted,marginTop:6,fontFamily:C.sans,textAlign:"right"}}>
            {Math.floor(lvl.next-xp)} XP to {LEVELS[lvl.idx+1] ? LEVELS[lvl.idx+1].name : ""}
          </div>
        )}
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:10}}>
        {ACHIEVEMENTS.map(a => {
          const unlocked = achievements.indexOf(a.id) >= 0;
          return (
            <div key={a.id} style={{background:C.card,border:"1px solid "+(unlocked?C.primaryBorder:C.border),borderRadius:14,padding:"14px 16px",display:"flex",gap:14,alignItems:"center",opacity:unlocked?1:0.45}}>
              <div style={{fontSize:28,flexShrink:0}}>{a.icon}</div>
              <div style={{flex:1}}>
                <div style={{fontSize:14,fontWeight:600,color:unlocked?C.text:C.muted,fontFamily:C.sans,marginBottom:2}}>{a.name}</div>
                <div style={{fontSize:12,color:C.muted,fontFamily:C.sans}}>{a.desc}</div>
              </div>
              <div style={{textAlign:"right",flexShrink:0}}>
                <div style={{fontSize:12,fontWeight:700,color:unlocked?C.highlight:C.faint,fontFamily:C.sans}}>+{a.xp} XP</div>
                {unlocked && <div style={{fontSize:10,color:C.green,marginTop:2,fontFamily:C.sans}}>✓ Earned</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Settings Screen ────────────────────────────────────────────────────────
function SettingsScreen({ xp, speed, todayMin, streakDays, volume, importedCount }) {
  const lvl = getLvl(xp);
  function clearData() {
    Object.keys(localStorage).filter(k => k.startsWith("ss_")).forEach(k => localStorage.removeItem(k));
    window.location.reload();
  }
  const groups = [
    { s:"Playback", rows:[{l:"Speed",v:speed+"x"},{l:"Skip",v:"30 sec"},{l:"Volume",v:Math.round(volume*100)+"%"}] },
    { s:"Library", rows:[{l:"Your Books",v:importedCount+""},{l:"Sample Books",v:SAMPLE_BOOKS.length+""}] },
    { s:"Daily Goal", rows:[{l:"Target",v:"30 min"},{l:"Today",v:Math.floor(todayMin)+" min"},{l:"Streak",v:streakDays.filter(Boolean).length+" days"}] },
    { s:"Progress", rows:[{l:"Total XP",v:Math.floor(xp)+""},{l:"Level",v:(lvl.idx+1)+" — "+lvl.name}] },
    { s:"About", rows:[{l:"ShelfSound",v:"v1.0.0"},{l:"Platform",v:"Web App"}] },
  ];
  return (
    <div style={{padding:"20px 18px 110px"}}>
      <h1 style={{fontFamily:C.serif,fontSize:28,fontWeight:700,color:C.text,margin:"0 0 24px",letterSpacing:-0.5}}>Settings</h1>
      {groups.map(g => (
        <div key={g.s} style={{marginBottom:22}}>
          <p style={{margin:"0 0 8px",fontSize:10,fontWeight:700,letterSpacing:1.5,color:C.muted,textTransform:"uppercase",fontFamily:C.sans}}>{g.s}</p>
          <div style={{background:C.card,border:"1px solid "+C.border,borderRadius:14,overflow:"hidden"}}>
            {g.rows.map((r,i) => (
              <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"14px 16px",borderBottom:i<g.rows.length-1?"1px solid "+C.border:"none"}}>
                <span style={{fontSize:14,color:C.text,fontFamily:C.sans}}>{r.l}</span>
                <span style={{fontSize:13,color:C.primary,fontWeight:600,fontFamily:C.sans}}>{r.v}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
      <div style={{marginBottom:22}}>
        <p style={{margin:"0 0 8px",fontSize:10,fontWeight:700,letterSpacing:1.5,color:C.muted,textTransform:"uppercase",fontFamily:C.sans}}>Data</p>
        <div style={{background:C.card,border:"1px solid "+C.border,borderRadius:14,overflow:"hidden"}}>
          <button onClick={clearData} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"14px 16px",width:"100%",background:"none",border:"none",cursor:"pointer"}}>
            <span style={{fontSize:14,color:C.primary,fontFamily:C.sans}}>Clear All Progress</span>
            <span style={{fontSize:13,color:C.primary,fontFamily:C.sans}}>→</span>
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Root App ───────────────────────────────────────────────────────────────
export default function ShelfSound() {
  const [tab, setTab] = useState("home");
  const [showPlayer, setShowPlayer] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [showCreateFolder, setShowCreateFolder] = useState(false);
  const [editBook, setEditBook] = useState(null);
  const [prevTab, setPrevTab] = useState("home");
  const [currentFolderId, setCurrentFolderId] = useState(null);
  const [folderPath, setFolderPath] = useState([]);

  const [bookProgress, setBookProgress] = useState(() => lsGet("ss_prog", {}));
  const [xp, setXp] = useState(() => lsGet("ss_xp", 680));
  const [todayMin, setTodayMin] = useState(() => lsGet("ss_day_"+todayKey(), 0));
  const [streakDays] = useState(() => lsGet("ss_streak", [0,22,35,18,42,28,31]));
  const [bookmarks, setBookmarks] = useState(() => lsGet("ss_bm", []));
  const [achievements, setAchievements] = useState(() => lsGet("ss_ach", ["night_owl","week_warrior","annotator","finisher"]));
  const [speed, setSpeed] = useState(() => lsGet("ss_speed", 1.0));
  const [importedBooks, setImportedBooks] = useState(() => lsGet("ss_books", []));
  const [folders, setFolders] = useState(() => lsGet("ss_folders", []));
  const [hiddenSamples] = useState(() => lsGet("ss_hidden", []));

  const [currentBook, setCurrentBook] = useState(null);
  const [currentChapterIdx, setCurrentChapterIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState(0);
  const [bookmarked, setBookmarked] = useState(false);
  const [tapCounts, setTapCounts] = useState({});
  const [showConfetti, setShowConfetti] = useState(false);
  const [toast, setToast] = useState({ show:false, msg:"" });
  const [chapOverlay, setChapOverlay] = useState(false);
  const [volume, setVolume] = useState(1.0);
  const [audioDuration, setAudioDuration] = useState(null);

  const audioRef = useRef(null);
  const autoPlayRef = useRef(false);
  const tmr = useRef(null);
  const toastTmr = useRef(null);
  const sleepTmr = useRef(null);
  const prevXp = useRef(xp);
  const prevPos = useRef(pos);

  const visibleSamples = SAMPLE_BOOKS.filter(b => hiddenSamples.indexOf(b.id) < 0);
  const allItems = visibleSamples.concat(importedBooks).concat(folders);
  const allBooks = visibleSamples.concat(importedBooks);

  const currentAudioUrl = (function() {
    if (!currentBook || currentBook.preset) return null;
    const chs = currentBook.chapters;
    if (!chs || chs.length === 0) return null;
    const ch = chs[currentChapterIdx];
    return ch ? ch.url : null;
  })();

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    if (currentAudioUrl) {
      a.src = currentAudioUrl;
      a.load();
      setPos(0);
      setAudioDuration(null);
    } else {
      a.src = "";
      setAudioDuration(null);
    }
  }, [currentAudioUrl, currentChapterIdx]);

  useEffect(() => { const a = audioRef.current; if (a) a.playbackRate = speed; }, [speed]);
  useEffect(() => { const a = audioRef.current; if (a) a.volume = volume; }, [volume]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a || !a.duration || isNaN(a.duration) || !currentAudioUrl) return;
    const target = pos * a.duration;
    if (Math.abs(a.currentTime - target) > 2) a.currentTime = target;
  }, [pos]);

  useEffect(() => {
    if (currentAudioUrl) return;
    if (playing && currentBook) {
      tmr.current = setInterval(() => {
        setPos(p => {
          const np = Math.min(1, p + 0.00045);
          if (np >= 1) setPlaying(false);
          return np;
        });
        setXp(x => { const nx = x + 0.04; lsSet("ss_xp", nx); return nx; });
        setTodayMin(m => { const nm = m + 1/120; lsSet("ss_day_"+todayKey(), nm); return nm; });
      }, 500);
    } else {
      clearInterval(tmr.current);
    }
    return () => clearInterval(tmr.current);
  }, [playing, currentBook, currentAudioUrl]);

  useEffect(() => {
    if (!currentBook) return;
    const updated = Object.assign({}, bookProgress, {[currentBook.id]: pos});
    setBookProgress(updated);
    lsSet("ss_prog", updated);
  }, [pos]);

  useEffect(() => {
    const prev = getLvl(prevXp.current).idx;
    const curr = getLvl(xp).idx;
    if (curr > prev) { fireConfetti(); showToast("🎉 Level up! "+getLvl(xp).name); }
    prevXp.current = xp;
  }, [xp]);

  useEffect(() => {
    if (prevPos.current < 1 && pos >= 1) {
      setChapOverlay(true);
      setTimeout(() => setChapOverlay(false), 2500);
      fireConfetti();
    }
    prevPos.current = pos;
  }, [pos]);

  function showToast(msg) {
    clearTimeout(toastTmr.current);
    setToast({ show:true, msg:msg });
    toastTmr.current = setTimeout(() => setToast({ show:false, msg:"" }), 2800);
  }
  function fireConfetti() { setShowConfetti(true); setTimeout(() => setShowConfetti(false), 2400); }

  function togglePlay() {
    const a = audioRef.current;
    const next = !playing;
    setPlaying(next);
    if (!a) return;
    if (next) {
      const p = a.play();
      if (p && p.catch) p.catch(() => setPlaying(false));
    } else {
      a.pause();
    }
  }

  function openBook(book) {
    setCurrentBook(book);
    setCurrentChapterIdx(0);
    const saved = bookProgress[book.id];
    setPos(saved !== undefined ? saved : (book.dp || 0));
    setPlaying(false);
    setBookmarked(false);
    setPrevTab(tab);
    setShowPlayer(true);
  }

  function goBack() { setShowPlayer(false); setTab(prevTab); }

  function handleBookmark() {
    const next = !bookmarked;
    setBookmarked(next);
    if (next && currentBook) {
      const chs = currentBook.chapters;
      const ch = chs ? chs[currentChapterIdx] : null;
      const bm = {
        bookId: currentBook.id,
        chapter: currentChapterIdx,
        chapterName: ch ? ch.name : ("Chapter "+(currentChapterIdx+1)),
        time: fmtT(Math.floor((audioDuration || currentBook.duration || 0) * pos)),
        savedAt: Date.now()
      };
      const nb = [bm].concat(bookmarks);
      setBookmarks(nb); lsSet("ss_bm", nb);
      showToast("🔖 Bookmark saved!");
      const nx = xp + 10; setXp(nx); lsSet("ss_xp", nx);
    }
  }

  function handleCoverTap(id) {
    const count = (tapCounts[id] || 0) + 1;
    const nt = Object.assign({}, tapCounts, {[id]: count});
    setTapCounts(nt);
    if (count >= 5) {
      fireConfetti(); showToast("🌟 Easter egg unlocked!");
      setTimeout(() => setTapCounts(t => Object.assign({}, t, {[id]: 0})), 3000);
    }
  }

  function handleAudioTimeUpdate() {
    const a = audioRef.current;
    if (!a || !a.duration || isNaN(a.duration)) return;
    setPos(a.currentTime / a.duration);
    setXp(x => { const nx = x + 0.003; lsSet("ss_xp", nx); return nx; });
    setTodayMin(m => { const nm = m + 0.01; lsSet("ss_day_"+todayKey(), nm); return nm; });
  }

  function handleAudioLoaded() {
    const a = audioRef.current;
    if (!a) return;
    setAudioDuration(a.duration);
    a.playbackRate = speed;
    a.volume = volume;
    if (autoPlayRef.current) {
      autoPlayRef.current = false;
      const p = a.play();
      if (p && p.catch) p.catch(() => setPlaying(false));
    }
  }

  function handleAudioEnded() {
    const chs = currentBook ? currentBook.chapters : null;
    if (chs && currentChapterIdx < chs.length - 1) {
      autoPlayRef.current = true;
      setCurrentChapterIdx(currentChapterIdx + 1);
      setPos(0);
      showToast("▶ Chapter "+(currentChapterIdx+2)+" started");
    } else {
      setPlaying(false);
      setPos(1);
    }
  }

  function handleChapterSelect(idx) {
    autoPlayRef.current = playing;
    setCurrentChapterIdx(idx);
    setPos(0);
  }

  function handleSleepSet(mins) {
    clearTimeout(sleepTmr.current);
    if (mins) {
      sleepTmr.current = setTimeout(() => {
        setPlaying(false);
        showToast("😴 Sleep timer — goodnight!");
      }, mins * 60 * 1000);
    }
  }

  function handleAddBook(book) {
    const updated = [book].concat(importedBooks);
    setImportedBooks(updated);
    const saveable = updated.map(b => Object.assign({}, b, {
      chapters: (b.chapters || []).map(c => ({ index:c.index, name:c.name, fileName:c.fileName })),
      coverUrl: null
    }));
    lsSet("ss_books", saveable);
    setShowAdd(false);
    showToast("📚 "+book.title+" added!");
    openBook(book);
  }

  function handleEditBook(updated) {
    const list = importedBooks.map(b => b.id === updated.id ? updated : b);
    setImportedBooks(list);
    const saveable = list.map(b => Object.assign({}, b, {
      chapters: (b.chapters || []).map(c => ({ index:c.index, name:c.name, fileName:c.fileName })),
      coverUrl: null
    }));
    lsSet("ss_books", saveable);
    setEditBook(null);
    showToast("✅ "+updated.title+" updated!");
  }

  function handleDelete(id, isPreset) {
    if (isPreset) {
      const h = hiddenSamples.concat([id]); lsSet("ss_hidden", h);
      showToast("🗑 Sample book hidden");
      window.location.reload();
    } else if (id.startsWith("fold_")) {
      const updated = folders.filter(f => f.id !== id);
      setFolders(updated); lsSet("ss_folders", updated);
      showToast("🗑 Folder removed");
    } else {
      const updated = importedBooks.filter(b => b.id !== id);
      setImportedBooks(updated);
      lsSet("ss_books", updated);
      showToast("🗑 Book removed");
    }
  }

  function handleCreateFolder(folder) {
    const folderWithParent = Object.assign({}, folder, { parentId: currentFolderId || null });
    const updated = folders.concat([folderWithParent]);
    setFolders(updated);
    lsSet("ss_folders", updated);
    setShowCreateFolder(false);
    showToast("📁 "+folder.name+" created!");
  }

  function handleFolderOpen(folder) {
    setCurrentFolderId(folder.id);
    setFolderPath(folderPath.concat([folder]));
  }

  function handleFolderBack(toIdx) {
    if (toIdx === -1) {
      setCurrentFolderId(null);
      setFolderPath([]);
    } else if (toIdx !== undefined) {
      const newPath = folderPath.slice(0, toIdx+1);
      setCurrentFolderId(newPath.length > 0 ? newPath[newPath.length-1].id : null);
      setFolderPath(newPath);
    } else {
      const newPath = folderPath.slice(0, -1);
      setCurrentFolderId(newPath.length > 0 ? newPath[newPath.length-1].id : null);
      setFolderPath(newPath);
    }
  }

  function renderTab() {
    if (tab === "library") {
      return (
        <LibraryScreen
          bookProgress={bookProgress}
          tapCounts={tapCounts}
          openBook={openBook}
          onCoverTap={handleCoverTap}
          allItems={allItems}
          onAddBook={() => setShowAdd(true)}
          onAddFolder={() => setShowCreateFolder(true)}
          onDelete={handleDelete}
          onEdit={b => setEditBook(b)}
          currentFolderId={currentFolderId}
          onFolderOpen={handleFolderOpen}
          onFolderBack={handleFolderBack}
          folderPath={folderPath}
        />
      );
    }
    if (tab === "bookmarks") return <BookmarksScreen bookmarks={bookmarks} allItems={allItems}/>;
    if (tab === "achieve") return <AchieveScreen xp={xp} achievements={achievements}/>;
    if (tab === "settings") return <SettingsScreen xp={xp} speed={speed} todayMin={todayMin} streakDays={streakDays} volume={volume} importedCount={importedBooks.length}/>;
    return (
      <HomeScreen
        xp={xp} todayMin={todayMin} streakDays={streakDays}
        playing={playing} bookProgress={bookProgress} tapCounts={tapCounts}
        openBook={openBook} onCoverTap={handleCoverTap}
        allBooks={allBooks} onAdd={() => setShowAdd(true)}
      />
    );
  }

  return (
    <div style={{width:"100%",minHeight:"100vh",background:C.bg,color:C.text,fontFamily:C.sans,position:"relative"}}>
      <style>{`
        @keyframes sswave{from{height:28%}to{height:100%}}
        @keyframes ssfall{0%{transform:translateY(0) rotate(0deg);opacity:1}100%{transform:translateY(100vh) rotate(720deg);opacity:0}}
        @keyframes ssflicker{0%{opacity:0.8;transform:scale(1)}50%{opacity:1;transform:scale(1.12)}100%{opacity:0.85;transform:scale(0.96)}}
        html,body{margin:0;padding:0;background:#0B1A1B;min-height:100vh;overscroll-behavior:none;}
        *{box-sizing:border-box;-webkit-tap-highlight-color:transparent;}
        ::-webkit-scrollbar{display:none;}
        button{font-family:inherit;}
        button:active{opacity:0.75;}
        input[type=range]{accent-color:#E07858;}
        input::placeholder{color:#3D3830;}
      `}</style>

      <div style={{maxWidth:430,margin:"0 auto",minHeight:"100vh",position:"relative"}}>
        <audio ref={audioRef} onTimeUpdate={handleAudioTimeUpdate} onLoadedMetadata={handleAudioLoaded} onEnded={handleAudioEnded} style={{display:"none"}} preload="auto"/>

        <Confetti active={showConfetti}/>
        <Toast msg={toast.msg} show={toast.show}/>

        {showAdd && (
          <BookForm
            onClose={() => setShowAdd(false)}
            onSave={handleAddBook}
            modalTitle="Add Audiobook"
            collections={[]}
            folders={folders}
            showFileStep={true}
          />
        )}

        {editBook && (
          <BookForm
            initial={editBook}
            onClose={() => setEditBook(null)}
            onSave={handleEditBook}
            modalTitle="Edit Book"
            collections={[]}
            folders={folders}
            showFileStep={false}
          />
        )}

        {showCreateFolder && (
          <CreateFolderModal
            onClose={() => setShowCreateFolder(false)}
            onSave={handleCreateFolder}
            parentId={currentFolderId}
            parentName={folderPath.length > 0 ? folderPath[folderPath.length-1].name : null}
          />
        )}

        {chapOverlay && (
          <div onClick={() => setChapOverlay(false)} style={{position:"fixed",inset:0,zIndex:5000,display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(11,26,27,0.9)"}}>
            <div style={{background:C.card,border:"1px solid "+C.border2,borderRadius:24,padding:"36px 40px",textAlign:"center",boxShadow:"0 24px 60px rgba(0,0,0,0.7)"}}>
              <div style={{fontSize:52,marginBottom:14}}>✅</div>
              <div style={{fontFamily:C.serif,fontSize:22,color:C.text,marginBottom:6}}>Chapter Complete!</div>
              <div style={{fontSize:13,color:C.muted,fontFamily:C.sans}}>Auto-advancing to next chapter…</div>
            </div>
          </div>
        )}

        {showPlayer && (
          <div style={{position:"fixed",inset:0,zIndex:200,background:C.bg,overflowY:"auto",maxWidth:430,margin:"0 auto",left:0,right:0}}>
            <PlayerScreen
              book={currentBook || SAMPLE_BOOKS[0]}
              playing={playing} pos={pos} speed={speed}
              bookmarked={bookmarked} volume={volume}
              audioDuration={audioDuration}
              currentChapterIdx={currentChapterIdx}
              tapCounts={tapCounts}
              togglePlay={togglePlay}
              setPos={setPos} setSpeed={setSpeed} setVolume={setVolume}
              onBookmark={handleBookmark}
              goBack={goBack}
              onCoverTap={handleCoverTap}
              onSleepSet={handleSleepSet}
              onChapterSelect={handleChapterSelect}
            />
          </div>
        )}

        {!showPlayer && !showAdd && !editBook && !showCreateFolder && (
          <div>
            <div style={{minHeight:"100vh",overflowY:"auto",paddingBottom:70}}>{renderTab()}</div>
            {currentBook && (
              <div style={{position:"fixed",bottom:64,left:0,right:0,maxWidth:430,margin:"0 auto",padding:"0 10px",zIndex:99}}>
                <div onClick={() => setShowPlayer(true)} style={{background:C.card2,borderRadius:18,border:"1px solid "+C.border2,padding:"10px 14px",display:"flex",alignItems:"center",gap:12,cursor:"pointer",boxShadow:"0 8px 32px rgba(0,0,0,0.6)"}}>
                  <CoverArt id={currentBook.id} size={40} radius={8} coverUrl={currentBook.coverUrl} title={currentBook.title}/>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:13,fontWeight:600,color:C.text,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",fontFamily:C.serif}}>{currentBook.title}</div>
                    <div style={{fontSize:11,color:C.muted,marginTop:1,fontFamily:C.sans}}>
                      {(function() {
                        const chs = currentBook.chapters;
                        return chs && chs.length > 1 ? "Ch. "+(currentChapterIdx+1)+"/"+chs.length : currentBook.author;
                      })()}
                    </div>
                    <div style={{height:2,background:C.faint,borderRadius:2,marginTop:5,overflow:"hidden"}}>
                      <div style={{height:"100%",width:(pos*100)+"%",background:C.primary,transition:"width 0.5s"}}/>
                    </div>
                  </div>
                  <div style={{display:"flex",gap:8,alignItems:"center"}}>
                    <button onClick={e => { e.stopPropagation(); togglePlay(); }} style={{width:34,height:34,borderRadius:17,background:C.primary,border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center"}}>
                      <Ico d={playing?IC.pause:IC.play} s={14} c="#fff" w={2.5}/>
                    </button>
                    <button onClick={e => {
                      e.stopPropagation();
                      const chs = currentBook.chapters;
                      if (chs && chs.length > 1) {
                        handleChapterSelect(Math.min(chs.length-1, currentChapterIdx+1));
                      } else {
                        setPos(Math.min(1, pos+0.015));
                      }
                    }} style={{background:"none",border:"none",cursor:"pointer",padding:4}}>
                      <Ico d={IC.skipF} s={18} c={C.muted} w={1.8}/>
                    </button>
                  </div>
                </div>
              </div>
            )}
            <BottomNav tab={tab} setTab={setTab}/>
          </div>
        )}
      </div>
    </div>
  );
}