import { useEffect, useMemo, useState } from "react";
import { BookOpen, Check, ChevronLeft, CircleHelp, Fingerprint, Heart, Home, Languages, MoonStar, Settings, Sun, Sunrise, Bell, RotateCcw } from "lucide-react";
import type { Lang, PrayerName, PrayerStatus, RifqData } from "./types";
import { translations, t } from "./i18n";
import { adhkar, hadiths } from "./content";
import { emptyDay, loadData, saveData, todayKey } from "./storage";
import { requestNotificationPermission, scheduleDailyReminders, schedulePrayerReminders, sendTestNotification } from "./notifications";
import { fetchPrayerTimes, fetchNextSevenDays } from "./prayerTimes";
import type { PrayerTimes } from "./types";

type Tab="today"|"adhkar"|"library"|"tasbih"|"settings";
const prayers:PrayerName[]=["Fajr","Dhuhr","Asr","Maghrib","Isha"];
const phrases=[
 {id:"SubhanAllah",ar:"سُبْحَانَ اللَّهِ",tr:"SubḥānAllāh"},
 {id:"Alhamdulillah",ar:"الْحَمْدُ لِلَّهِ",tr:"Alḥamdu lillāh"},
 {id:"Allahu Akbar",ar:"اللَّهُ أَكْبَرُ",tr:"Allāhu akbar"},
 {id:"Astaghfirullah",ar:"أَسْتَغْفِرُ اللَّهَ",tr:"Astaghfirullāh"},
 {id:"La ilaha illa Allah",ar:"لَا إِلَهَ إِلَّا اللَّهُ",tr:"Lā ilāha illa Allāh"}
];
export default function App(){
 const [data,setData]=useState<RifqData|null>(null);
 const [tab,setTab]=useState<Tab>("today");
 const [period,setPeriod]=useState<"morning"|"evening">("morning");
 const [times,setTimes]=useState<PrayerTimes|null>(null);
 const [timesLoading,setTimesLoading]=useState(false);
 const [notice,setNotice]=useState("");
 const lang=data?.language??"fr";
 const dir=lang==="ar"?"rtl":"ltr";
 useEffect(()=>{loadData().then(setData)},[]);
 useEffect(()=>{if(data) saveData(data)},[data]);
 const today=todayKey();
 const day=data?.prayerDays[today]??emptyDay();
 const total=useMemo(()=>Object.values(data?.prayerDays??{}).reduce<number>((sum,d)=>sum+Object.values(d).filter(x=>x==="done"||x==="late").length,0),[data]);
 const countRecent=(range:number)=>{let count=0;for(let i=0;i<range;i++){const date=new Date();date.setDate(date.getDate()-i);const key=`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;count+=Object.values(data?.prayerDays[key]??{}).filter(x=>x==="done"||x==="late").length;}return count;};
 const last7=countRecent(7), last30=countRecent(30);
 const dhikrCountKey=(id:string)=>`${today}_${id}`;
 if(!data) return <div className="loading">رِفق</div>;
 const tr=(key: keyof typeof translations.fr)=>t(lang,key);
 const update=(patch:Partial<RifqData>)=>setData(d=>d?{...d,...patch}:d);
 const setPrayer=(name:PrayerName,status:PrayerStatus)=>{
  setData(d=>d?{...d,prayerDays:{...d.prayerDays,[today]:{...(d.prayerDays[today]??emptyDay()),[name]:status}}}:d);
 };
 const nav: {id:Tab;label:string;icon:any}[]=[
  {id:"today",label:tr("today"),icon:Home},{id:"adhkar",label:tr("adhkar"),icon:Sunrise},
  {id:"library",label:tr("library"),icon:BookOpen},{id:"tasbih",label:tr("tasbih"),icon:Fingerprint},
  {id:"settings",label:tr("settings"),icon:Settings}
 ];
 const notify=async()=>{try{const ok=await requestNotificationPermission();setNotice(ok?"✓":tr("notificationsInfo"));if(ok) await sendTestNotification(lang)}catch{setNotice(tr("notificationsInfo"))}};
 const loadPrayerTimes=async()=>{
  if(!data.city.trim()){setNotice(lang==="fr"?"Indique d’abord ta ville.":lang==="ar"?"أدخل مدينتك أولاً.":"Enter your city first.");return;}
  setTimesLoading(true);
  try{
   const next=await fetchPrayerTimes(data.city,data.country,data.calculationMethod,data.asrSchool);
   setTimes(next);
   update({prayerTimes:next,prayerTimesDate:today});
   const days=await fetchNextSevenDays(data.city,data.country,data.calculationMethod,data.asrSchool);
   if(data.reminders.beforePrayer||data.reminders.afterPrayer||data.reminders.morning||data.reminders.evening||data.reminders.daytime){
    const granted=await requestNotificationPermission();
    if(granted) await schedulePrayerReminders(lang,days,data.reminders);
   }
   setNotice(lang==="fr"?"Horaires mis à jour.":lang==="ar"?"تم تحديث المواقيت.":"Prayer times updated.");
  }catch{setNotice(lang==="fr"?"Impossible de récupérer les horaires. Vérifie la ville et ta connexion.":lang==="ar"?"تعذر جلب المواقيت. تحقق من المدينة والاتصال.":"Could not load prayer times. Check the city and connection.");}
  finally{setTimesLoading(false);}
 };
 const visibleTimes=times ?? (data.prayerTimesDate===today ? data.prayerTimes : null);
 return <main dir={dir} className="app-shell">
  <header className="topbar"><div className="brand"><div className="brand-mark">ر</div><div><strong>{tr("appName")}</strong><small>{tr("tagline")}</small></div></div>
   <select aria-label={tr("language")} value={lang} onChange={e=>update({language:e.target.value as Lang})}><option value="fr">FR</option><option value="en">EN</option><option value="ar">AR</option></select>
  </header>
  <section className="hero"><div className="hero-orb"><MoonStar size={24}/></div><p className="eyebrow">رِفق · RIFQ</p><h1>{tr("welcome")}</h1><p>{tr("gentle")}</p><div className="hero-foot"><Heart size={15}/>{tr("noReset")}</div></section>
  <div className="content">
  {tab==="today"&&<section>
   <div className="section-head"><div><p className="eyebrow">{tr("todayProgress")}</p><h2>{tr("prayers")}</h2></div><span className="date-pill">{new Date().toLocaleDateString(lang==="ar"?"ar":lang==="en"?"en-GB":"fr-FR",{weekday:"short",day:"numeric",month:"short"})}</span></div>
   <div className="prayer-list">{prayers.map((p,i)=><div className="prayer-row" key={p}><div className="prayer-symbol">{["ف","ظ","ع","م","ع"][i]}</div><div className="prayer-name"><strong>{p}</strong><small>{visibleTimes?.[p] ? `${visibleTimes[p]} · ` : ""}{tr(day[p]==="done"?"done":day[p]==="late"?"late":"pending")}</small></div><div className="prayer-actions"><button className={day[p]==="done"?"status active":"status"} onClick={()=>setPrayer(p,day[p]==="done"?"pending":"done")} aria-label={tr("done")}><Check size={17}/></button><button className={day[p]==="late"?"status late-active":"status"} onClick={()=>setPrayer(p,day[p]==="late"?"pending":"late")} aria-label={tr("late")}>↻</button></div></div>)}</div>
   <div className="stat-card"><div className="stat-number">{total}</div><div><strong>{tr("validated")}</strong><small>{tr("noReset")}</small></div><Heart className="gold-icon"/></div>
   <div className="stat-range"><div><strong>{last7}</strong><span>{lang==="fr"?"7 derniers jours":lang==="ar"?"آخر 7 أيام":"Last 7 days"}</span></div><div><strong>{last30}</strong><span>{lang==="fr"?"30 derniers jours":lang==="ar"?"آخر 30 يوماً":"Last 30 days"}</span></div></div>
   <div className="soft-card"><div className="card-title"><RotateCcw size={18}/><strong>{tr("resume")}</strong><label className="switch"><input type="checkbox" checked={data.easyMode} onChange={e=>update({easyMode:e.target.checked})}/><span/></label></div><p>{tr("resumeText")}</p><div className="target-line"><span>{tr("target")}</span><select value={data.easyTarget} onChange={e=>update({easyTarget:Number(e.target.value)})}>{[1,2,3,4,5].map(n=><option key={n} value={n}>{n}</option>)}</select></div></div>
  </section>}
  {tab==="adhkar"&&<section><div className="section-head"><div><p className="eyebrow">أذكار الصباح والمساء</p><h2>{tr("adhkar")}</h2></div></div><div className="segmented"><button className={period==="morning"?"selected":""} onClick={()=>setPeriod("morning")}><Sunrise size={16}/>{tr("morning")}</button><button className={period==="evening"?"selected":""} onClick={()=>setPeriod("evening")}><MoonStar size={16}/>{tr("evening")}</button></div>
   {adhkar.filter(x=>x.category===period).map(item=><DhikrCard key={item.id} item={item} lang={lang} count={data.dhikrCounts[dhikrCountKey(item.id)]??0} setCount={n=>update({dhikrCounts:{...data.dhikrCounts,[dhikrCountKey(item.id)]:n}})}/>)}
  </section>}
  {tab==="library"&&<section><p className="eyebrow">العلم والذكر</p><h2>{tr("hadiths")}</h2>{hadiths.map((h,i)=><article className="dhikr-card" key={i}><span className="tag">{tr(h.category as any)}</span><p className="arabic">{h.arabic}</p><p>{h[lang]}</p><small>{tr("source")} : <a href={h.sourceUrl} target="_blank" rel="noreferrer">{h.source}</a></small></article>)}<h2 className="subheading">{tr("after")}</h2>{adhkar.filter(x=>["after","before","daily"].includes(x.category)).map(item=><DhikrCard key={item.id} item={item} lang={lang} count={data.dhikrCounts[dhikrCountKey(item.id)]??0} setCount={n=>update({dhikrCounts:{...data.dhikrCounts,[dhikrCountKey(item.id)]:n}})}/>)}</section>}
  {tab==="tasbih"&&<section className="tasbih-page"><p className="eyebrow">سُبْحَانَ اللَّهِ</p><h2>{tr("tasbih")}</h2><label className="field-label">{tr("choosePhrase")}</label><select className="wide-select" value={data.tasbihPhrase} onChange={e=>update({tasbihPhrase:e.target.value,tasbihCount:0})}>{phrases.map(p=><option key={p.id} value={p.id}>{p.id} · {p.ar}</option>)}</select><div className="tasbih-circle"><small>{tr("count")}</small><strong>{data.tasbihCount}</strong><span>{phrases.find(p=>p.id===data.tasbihPhrase)?.ar}</span></div><button className="count-button" onClick={()=>update({tasbihCount:data.tasbihCount+1})} aria-label="Count tasbih"><Fingerprint size={34}/></button><div className="goal-row"><span>{tr("goal")}</span>{[33,100,0].map(n=><button className={data.tasbihGoal===(n||null)?"goal-selected":""} key={n} onClick={()=>update({tasbihGoal:n||null,tasbihCount:0})}>{n||tr("free")}</button>)}</div><button className="text-button" onClick={()=>update({tasbihCount:0})}><RotateCcw size={15}/>{tr("reset")}</button>{data.tasbihGoal&&data.tasbihCount>=data.tasbihGoal&&<p className="success">{tr("completed")} ✨</p>}</section>}
  {tab==="settings"&&<section><p className="eyebrow">RIFQ</p><h2>{tr("settings")}</h2><div className="soft-card"><div className="card-title"><Languages size={18}/><strong>{tr("language")}</strong></div><select className="wide-select" value={lang} onChange={e=>update({language:e.target.value as Lang})}><option value="fr">Français</option><option value="en">English</option><option value="ar">العربية</option></select></div><div className="soft-card"><div className="card-title"><Sun size={18}/><strong>{lang==="fr"?"Horaires de prière":lang==="ar"?"مواقيت الصلاة":"Prayer times"}</strong></div>
   <label className="field-label">{lang==="fr"?"Ville":lang==="ar"?"المدينة":"City"}</label>
   <input className="wide-select" value={data.city} placeholder={lang==="fr"?"Ex. Marseille":lang==="ar"?"مثال: مرسيليا":"e.g. Marseille"} onChange={e=>update({city:e.target.value,prayerTimes:null,prayerTimesDate:""})}/>
   <label className="field-label">{lang==="fr"?"Pays":lang==="ar"?"الدولة":"Country"}</label>
   <input className="wide-select" value={data.country} onChange={e=>update({country:e.target.value,prayerTimes:null,prayerTimesDate:""})}/>
   <label className="field-label">{lang==="fr"?"Méthode de calcul":lang==="ar"?"طريقة الحساب":"Calculation method"}</label>
   <select className="wide-select" value={data.calculationMethod} onChange={e=>update({calculationMethod:Number(e.target.value),prayerTimes:null,prayerTimesDate:""})}><option value={12}>UOIF – France</option><option value={3}>Muslim World League</option><option value={2}>ISNA</option><option value={4}>Umm al-Qura</option><option value={5}>Egyptian General Authority</option></select>
   <label className="field-label">{lang==="fr"?"Calcul de l’Asr":lang==="ar"?"حساب العصر":"Asr calculation"}</label>
   <select className="wide-select" value={data.asrSchool} onChange={e=>update({asrSchool:Number(e.target.value),prayerTimes:null,prayerTimesDate:""})}><option value={0}>Standard</option><option value={1}>Hanafi</option></select>
   <button className="primary-button" onClick={loadPrayerTimes} disabled={timesLoading}>{timesLoading?(lang==="fr"?"Chargement…":"Loading…"):(lang==="fr"?"Calculer les horaires":lang==="ar"?"احسب المواقيت":"Get prayer times")}</button>
   <p className="muted">{lang==="fr"?"Les horaires dépendent de la méthode choisie et peuvent différer de ceux de ta mosquée. Compare-les avec la référence locale.":lang==="ar"?"قد تختلف المواقيت حسب طريقة الحساب عن مواقيت مسجدك المحلي.":"Times depend on the selected method and may differ from your local mosque. Compare with your local authority."}</p>
  </div><div className="soft-card"><div className="card-title"><Bell size={18}/><strong>{tr("reminders")}</strong></div>{([["morning","morningReminder"],["evening","eveningReminder"],["beforePrayer","beforeReminder"],["afterPrayer","afterReminder"],["daytime","daytimeReminder"]] as const).map(([id,label])=><div className="reminder-row" key={id}><span>{tr(label)}</span><label className="switch"><input type="checkbox" checked={data.reminders[id]} onChange={e=>{const reminders={...data.reminders,[id]:e.target.checked};update({reminders});(async()=>{try{const allowed=await requestNotificationPermission();if(!allowed)return;if(data.city.trim()){const days=await fetchNextSevenDays(data.city,data.country,data.calculationMethod,data.asrSchool);await schedulePrayerReminders(lang,days,reminders);}else{await scheduleDailyReminders(lang,reminders.morning,reminders.evening,reminders.daytime);}}catch{setNotice(tr("notificationsInfo"));}})();}}/><span/></label></div>)}<button className="primary-button" onClick={notify}>{tr("permission")}</button><p className="muted">{tr("notificationsInfo")}</p></div><div className="soft-card"><p>{tr("saved")}</p><small>{tr("installNote")}</small></div></section>}
  {notice&&<p className="notice" onClick={()=>setNotice("")}>{notice}</p>}
  </div>
  <nav className="bottom-nav">{nav.map(n=><button key={n.id} className={tab===n.id?"nav-active":""} onClick={()=>setTab(n.id)}><n.icon size={19}/><span>{n.label}</span></button>)}</nav>
 </main>
}
function DhikrCard({item,lang,count,setCount}:{item:typeof adhkar[number];lang:Lang;count:number;setCount:(n:number)=>void}){
 const target=item.repetitions;
 return <article className="dhikr-card"><div className="dhikr-meta"><span className="tag">{target}×</span><span>{count}/{target}</span></div><p className="arabic" dir="rtl">{item.arabic}</p><p className="translit">{item.transliteration}</p><p>{item[lang]}</p><small>Source : <a href={item.sourceUrl} target="_blank" rel="noreferrer">{item.source}</a></small><div className="repeat-controls"><button onClick={()=>setCount(Math.max(0,count-1))}>−</button><button className="repeat-main" onClick={()=>setCount(count>=target?0:count+1)}>{count>=target?"✓":`+1`}</button><button onClick={()=>setCount(0)}>↻</button></div></article>
}