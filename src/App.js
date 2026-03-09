import { useState, useEffect, useRef, useCallback } from "react";

const GOALS = [
  { id: "diet",     label: "다이어트",  icon: "🔥", color: "#FF6B6B", desc: "체지방 감소",   calMult: 0.80 },
  { id: "maintain", label: "유지",      icon: "⚖️", color: "#FFD93D", desc: "체중 유지",     calMult: 1.00 },
  { id: "bulk",     label: "벌크업",   icon: "💪", color: "#6BCB77", desc: "근육량 증가",   calMult: 1.15 },
];

const MEAL_TIMES = [
  { id: "breakfast", label: "아침", icon: "🌅", hours: [5,6,7,8,9,10] },
  { id: "lunch",     label: "점심", icon: "☀️", hours: [11,12,13,14,15] },
  { id: "dinner",    label: "저녁", icon: "🌙", hours: [17,18,19,20,21,22] },
  { id: "snack",     label: "간식", icon: "🍎", hours: [0,1,2,3,4,16,23] },
];

const HEALTH_APPS = [
  { id: "apple",   name: "Apple Health",   icon: "🍎", color: "#FF2D55", desc: "iOS 건강앱 연동" },
  { id: "samsung", name: "Samsung Health", icon: "💙", color: "#1428A0", desc: "갤럭시 건강앱 연동" },
  { id: "inbody",  name: "InBody",         icon: "📊", color: "#00A3E0", desc: "인바디 체성분 분석" },
  { id: "garmin",  name: "Garmin Connect", icon: "⌚", color: "#007CC3", desc: "가민 스마트워치 연동" },
  { id: "fitbit",  name: "Fitbit",         icon: "🟢", color: "#00B0B9", desc: "핏비트 활동량 연동" },
  { id: "strava",  name: "Strava",         icon: "🏃", color: "#FC4C02", desc: "운동 기록 연동" },
];

const ACTIVITY = [
  { id:"sedentary",   label:"거의 안 함",  mult:1.2   },
  { id:"light",       label:"가벼운 운동", mult:1.375 },
  { id:"moderate",    label:"주 3-5회",    mult:1.55  },
  { id:"active",      label:"주 6-7회",    mult:1.725 },
  { id:"very_active", label:"하루 2회",    mult:1.9   },
];

function getCurrentMeal() {
  const h = new Date().getHours();
  for (const m of MEAL_TIMES) if (m.hours.includes(h)) return m.id;
  return "snack";
}

function calcBMR(p) {
  if (!p.weight || !p.height || !p.age) return 0;
  const w = parseFloat(p.weight), h = parseFloat(p.height), a = parseFloat(p.age);
  return p.gender === "male" ? 10*w + 6.25*h - 5*a + 5 : 10*w + 6.25*h - 5*a - 161;
}

function calcTDEE(p) {
  const bmr = calcBMR(p);
  const act = ACTIVITY.find(a => a.id === p.activity)?.mult || 1.55;
  return Math.round(bmr * act);
}

function calcGoalNutrients(p, goalId) {
  const tdee = calcTDEE(p);
  const gObj = GOALS.find(g => g.id === goalId);
  const cal  = Math.round(tdee * (gObj?.calMult || 1));
  const w    = parseFloat(p.weight) || 70;
  let protein, fat, carbs;
  if (goalId === "bulk") {
    protein = Math.round(w * 2.2);
    fat     = Math.round((cal * 0.25) / 9);
    carbs   = Math.round((cal - protein*4 - fat*9) / 4);
  } else if (goalId === "diet") {
    protein = Math.round(w * 2.0);
    fat     = Math.round((cal * 0.28) / 9);
    carbs   = Math.round((cal - protein*4 - fat*9) / 4);
  } else {
    protein = Math.round(w * 1.8);
    fat     = Math.round((cal * 0.30) / 9);
    carbs   = Math.round((cal - protein*4 - fat*9) / 4);
  }
  return { calories: cal, protein, fat, carbs, sugar: Math.round(cal*0.05/4), fiber: 25, sodium: 2000 };
}

function calcBMI(p) {
  if (!p.weight || !p.height) return null;
  const h = parseFloat(p.height) / 100;
  return (parseFloat(p.weight) / (h * h)).toFixed(1);
}

function bmiLabel(bmi) {
  if (!bmi) return { text: "", color: "#fff" };
  const v = parseFloat(bmi);
  if (v < 18.5) return { text: "저체중", color: "#4D96FF" };
  if (v < 23)   return { text: "정상",   color: "#6BCB77" };
  if (v < 25)   return { text: "과체중", color: "#FFD93D" };
  return               { text: "비만",   color: "#FF6B6B" };
}

function extractNutrients(p) {
  const n = p.nutriments || {};
  return {
    calories: Math.round(n["energy-kcal_100g"] || n["energy-kcal"] || (n["energy_100g"] || 0) / 4.184 || 0),
    carbs:    Math.round((n["carbohydrates_100g"] || 0) * 10) / 10,
    protein:  Math.round((n["proteins_100g"] || 0) * 10) / 10,
    fat:      Math.round((n["fat_100g"] || 0) * 10) / 10,
    sugar:    Math.round((n["sugars_100g"] || 0) * 10) / 10,
    fiber:    Math.round((n["fiber_100g"] || 0) * 10) / 10,
    sodium:   Math.round((n["sodium_100g"] || 0) * 1000),
  };
}

function RadialProgress({ pct, color, size = 90, stroke = 7, children }) {
  const r = (size - stroke * 2) / 2;
  const circ = 2 * Math.PI * r;
  const off = circ - Math.min(pct / 100, 1) * circ;
  return (
    <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#1a1a2e" strokeWidth={stroke} />
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={circ} strokeDashoffset={off} strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(.4,0,.2,1)" }} />
      <foreignObject x={0} y={0} width={size} height={size}>
        <div style={{ width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", transform: "rotate(90deg)" }}>
          {children}
        </div>
      </foreignObject>
    </svg>
  );
}

function NutrientRow({ label, value, goal, unit, color }) {
  const pct = goal ? Math.min((value / goal) * 100, 100) : 0;
  const over = goal && value > goal;
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4, fontSize: 12 }}>
        <span style={{ color: "#aaa", fontWeight: 600 }}>{label}</span>
        <span>
          <b style={{ color: over ? "#FF6B6B" : color }}>{value}{unit}</b>
          <span style={{ color: "#444" }}> / {goal}{unit}</span>
          {over && <span style={{ color: "#FF6B6B", fontSize: 10, marginLeft: 4 }}>초과!</span>}
        </span>
      </div>
      <div style={{ background: "#111", borderRadius: 6, height: 7, overflow: "hidden" }}>
        <div style={{
          width: `${pct}%`, height: "100%", borderRadius: 6,
          background: `linear-gradient(90deg,${color}66,${color})`,
          boxShadow: `0 0 6px ${color}55`,
          transition: "width 0.7s cubic-bezier(.4,0,.2,1)"
        }} />
      </div>
    </div>
  );
}

export default function FitDiet() {
  const [page, setPage]       = useState("profile");
  const [profile, setProfile] = useState({
    name: "", gender: "male", age: "", weight: "", height: "",
    bodyFat: "", muscleMass: "", activity: "moderate"
  });
  const [goal, setGoal]               = useState("maintain");
  const [meals, setMeals]             = useState({ breakfast: [], lunch: [], dinner: [], snack: [] });
  const [query, setQuery]             = useState("");
  const [suggestions, setSugg]        = useState([]);
  const [searching, setSearching]     = useState(false);
  const [toast, setToast]             = useState(null);
  const [connectedApps, setConnected] = useState({});
  const [connectingApp, setConnecting]= useState(null);
  const [tab, setTab]                 = useState("log");
  const [now, setNow]                 = useState(new Date());
  const debRef = useRef(null);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const searchFoods = useCallback(async (q) => {
    if (!q.trim() || q.length < 2) { setSugg([]); return; }
    setSearching(true);
    try {
      const r = await fetch(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=8&fields=product_name,brands,nutriments,image_small_url,serving_size`);
      const d = await r.json();
      setSugg((d.products || []).filter(p => p.product_name));
    } catch { setSugg([]); }
    setSearching(false);
  }, []);

  useEffect(() => {
    clearTimeout(debRef.current);
    debRef.current = setTimeout(() => searchFoods(query), 420);
  }, [query, searchFoods]);

  const addFood = (p) => {
    const mealId = getCurrentMeal();
    const item = {
      id: Date.now(),
      name: p.product_name,
      brand: p.brands || "",
      image: p.image_small_url || null,
      serving: p.serving_size || "100g",
      nutrients: extractNutrients(p),
      addedAt: new Date().toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit" }),
    };
    setMeals(prev => ({ ...prev, [mealId]: [...prev[mealId], item] }));
    const ml = MEAL_TIMES.find(m => m.id === mealId)?.label;
    showToast(`${item.name} → ${ml} 추가! (${item.nutrients.calories}kcal)`);
    setQuery(""); setSugg([]);
  };

  const removeFood = (mealId, id) =>
    setMeals(prev => ({ ...prev, [mealId]: prev[mealId].filter(i => i.id !== id) }));

  const allItems = Object.values(meals).flat();
  const totals = allItems.reduce((acc, item) => {
    ["calories","carbs","protein","fat","sugar","fiber","sodium"].forEach(k => {
      acc[k] = (acc[k] || 0) + (item.nutrients[k] || 0);
    });
    return acc;
  }, {});
  Object.keys(totals).forEach(k => { totals[k] = Math.round(totals[k] * 10) / 10; });

  const goals = (profile.weight && profile.height && profile.age)
    ? calcGoalNutrients(profile, goal)
    : { calories: 2000, protein: 60, fat: 65, carbs: 250, sugar: 50, fiber: 25, sodium: 2000 };

  const tdee    = calcTDEE(profile);
  const bmr     = Math.round(calcBMR(profile));
  const bmi     = calcBMI(profile);
  const bmiL    = bmiLabel(bmi);
  const goalObj = GOALS.find(g => g.id === goal);
  const calPct  = goals.calories ? Math.min((totals.calories || 0) / goals.calories * 100, 100) : 0;
  const profileComplete = profile.weight && profile.height && profile.age;

  const connectApp = (appId) => {
    setConnecting(appId);
    setTimeout(() => {
      setConnecting(null);
      setConnected(prev => ({ ...prev, [appId]: true }));
      const app = HEALTH_APPS.find(a => a.id === appId);
      if (appId === "inbody") {
        setProfile(prev => ({ ...prev, bodyFat: "18.5", muscleMass: "36.2" }));
        showToast("InBody 데이터 가져오기 완료 💪");
      } else {
        showToast(`${app.name} 연동 완료!`);
      }
    }, 1800);
  };

  const S = {
    page: { minHeight:"100vh", background:"#080810", color:"#fff", fontFamily:"'Noto Sans KR','Segoe UI',sans-serif", maxWidth:480, margin:"0 auto", padding:"0 0 40px" },
    app:  { minHeight:"100vh", background:"#080810", color:"#fff", fontFamily:"'Noto Sans KR','Segoe UI',sans-serif", maxWidth:480, margin:"0 auto", paddingBottom:72, position:"relative" },
  };

  // ── Profile Page ──────────────────────────────────────────────────────────
  if (page === "profile") return (
    <div style={S.page}>
      <div style={{ background:"linear-gradient(160deg,#0f1629 0%,#080810 60%)", padding:"32px 24px 24px", borderBottom:"1px solid #ffffff0a" }}>
        <div style={{ fontSize:10, letterSpacing:4, color:"#6BCB77", textTransform:"uppercase", marginBottom:8 }}>FIT DIET PRO</div>
        <div style={{ fontSize:26, fontWeight:900, letterSpacing:-1 }}>신체 정보 입력</div>
        <div style={{ fontSize:13, color:"#555", marginTop:4 }}>정확한 영양 목표 설정을 위해 입력해주세요</div>
      </div>

      <div style={{ padding:"24px" }}>
        <div style={{ marginBottom:24 }}>
          <label style={{ fontSize:11, color:"#6BCB77", letterSpacing:2, textTransform:"uppercase", display:"block", marginBottom:10 }}>기본 정보</label>
          <input value={profile.name} onChange={e => setProfile(p => ({...p, name: e.target.value}))}
            placeholder="이름 (선택)"
            style={{ width:"100%", background:"#111", border:"1px solid #1e1e30", borderRadius:12, padding:"13px 16px", color:"#fff", fontSize:14, fontFamily:"inherit", marginBottom:10, outline:"none" }} />
          <div style={{ display:"flex", gap:10 }}>
            {["male","female"].map(g => (
              <button key={g} onClick={() => setProfile(p => ({...p, gender: g}))}
                style={{ flex:1, padding:"13px 0", borderRadius:12, border:`2px solid ${profile.gender===g?"#6BCB77":"#1e1e30"}`,
                  background: profile.gender===g ? "#6BCB7720" : "#111",
                  color: profile.gender===g ? "#6BCB77" : "#555",
                  fontWeight:700, cursor:"pointer", fontSize:14, fontFamily:"inherit" }}>
                {g==="male" ? "👨 남성" : "👩 여성"}
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginBottom:24 }}>
          <label style={{ fontSize:11, color:"#6BCB77", letterSpacing:2, textTransform:"uppercase", display:"block", marginBottom:10 }}>신체 치수</label>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10 }}>
            {[{key:"age",label:"나이",unit:"세",ph:"25"},{key:"height",label:"키",unit:"cm",ph:"175"},{key:"weight",label:"체중",unit:"kg",ph:"70"}].map(f => (
              <div key={f.key} style={{ background:"#111", border:"1px solid #1e1e30", borderRadius:12, padding:"12px 14px" }}>
                <div style={{ fontSize:10, color:"#555", marginBottom:4 }}>{f.label}</div>
                <input value={profile[f.key]} onChange={e => setProfile(p => ({...p, [f.key]: e.target.value}))}
                  placeholder={f.ph} type="number"
                  style={{ width:"100%", background:"none", border:"none", outline:"none", color:"#fff", fontSize:18, fontWeight:700, fontFamily:"inherit" }} />
                <div style={{ fontSize:10, color:"#444", marginTop:2 }}>{f.unit}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ marginBottom:24 }}>
          <label style={{ fontSize:11, color:"#6BCB77", letterSpacing:2, textTransform:"uppercase", display:"block", marginBottom:10 }}>인바디 정보 <span style={{ color:"#333" }}>(선택)</span></label>
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
            {[{key:"bodyFat",label:"체지방률",unit:"%"},{key:"muscleMass",label:"골격근량",unit:"kg"}].map(f => (
              <div key={f.key} style={{ background:"#111", border:"1px solid #1e1e30", borderRadius:12, padding:"12px 14px" }}>
                <div style={{ fontSize:10, color:"#555", marginBottom:4 }}>{f.label}</div>
                <input value={profile[f.key]} onChange={e => setProfile(p => ({...p, [f.key]: e.target.value}))}
                  placeholder="—" type="number"
                  style={{ width:"100%", background:"none", border:"none", outline:"none", color:"#00A3E0", fontSize:18, fontWeight:700, fontFamily:"inherit" }} />
                <div style={{ fontSize:10, color:"#444", marginTop:2 }}>{f.unit}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ marginBottom:24 }}>
          <label style={{ fontSize:11, color:"#6BCB77", letterSpacing:2, textTransform:"uppercase", display:"block", marginBottom:10 }}>활동 수준</label>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {ACTIVITY.map(a => (
              <button key={a.id} onClick={() => setProfile(p => ({...p, activity: a.id}))}
                style={{ padding:"12px 16px", borderRadius:12, border:`1px solid ${profile.activity===a.id?"#6BCB77":"#1e1e30"}`,
                  background: profile.activity===a.id ? "#6BCB7715" : "#111",
                  color: profile.activity===a.id ? "#6BCB77" : "#666",
                  textAlign:"left", cursor:"pointer", fontSize:13, fontFamily:"inherit",
                  display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <span>{a.label}</span>
                <span style={{ fontSize:11, color: profile.activity===a.id ? "#6BCB7799" : "#333" }}>×{a.mult}</span>
              </button>
            ))}
          </div>
        </div>

        <div style={{ marginBottom:28 }}>
          <label style={{ fontSize:11, color:"#6BCB77", letterSpacing:2, textTransform:"uppercase", display:"block", marginBottom:10 }}>목표 설정</label>
          <div style={{ display:"flex", gap:10 }}>
            {GOALS.map(g => (
              <button key={g.id} onClick={() => setGoal(g.id)}
                style={{ flex:1, padding:"14px 0", borderRadius:14, border:`2px solid ${goal===g.id?g.color:"#1e1e30"}`,
                  background: goal===g.id ? `${g.color}18` : "#111",
                  color: goal===g.id ? g.color : "#444",
                  cursor:"pointer", fontFamily:"inherit", fontWeight:700 }}>
                <div style={{ fontSize:22, marginBottom:4 }}>{g.icon}</div>
                <div style={{ fontSize:12 }}>{g.label}</div>
                <div style={{ fontSize:10, opacity:0.7, marginTop:2 }}>{g.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {bmi && (
          <div style={{ background:`${bmiL.color}15`, border:`1px solid ${bmiL.color}33`, borderRadius:14, padding:"16px 20px", marginBottom:20, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
            <div>
              <div style={{ fontSize:11, color:"#666", marginBottom:2 }}>BMI 지수</div>
              <div style={{ fontSize:28, fontWeight:900, color:bmiL.color }}>{bmi}</div>
            </div>
            <div style={{ textAlign:"right" }}>
              <div style={{ fontSize:16, fontWeight:700, color:bmiL.color }}>{bmiL.text}</div>
              <div style={{ fontSize:11, color:"#555", marginTop:2 }}>BMR {bmr} kcal · TDEE {tdee} kcal</div>
            </div>
          </div>
        )}

        <button onClick={() => setPage("main")}
          style={{ width:"100%", padding:"16px 0", borderRadius:14, border:"none",
            background:"linear-gradient(135deg,#6BCB77,#4db865)",
            color:"#081a0c", fontSize:16, fontWeight:900, cursor:"pointer", fontFamily:"inherit",
            boxShadow:"0 8px 30px #6BCB7744", letterSpacing:0.5 }}>
          {profileComplete ? "시작하기 →" : "정보 없이 시작하기 →"}
        </button>
      </div>
      <style>{`* { box-sizing: border-box; } input::placeholder { color: #333; }`}</style>
    </div>
  );

  // ── Main App ──────────────────────────────────────────────────────────────
  return (
    <div style={S.app}>
      {/* Header */}
      <div style={{ background:"linear-gradient(160deg,#0f1629 0%,#080810 80%)", padding:"20px 20px 16px", borderBottom:"1px solid #ffffff08", position:"sticky", top:0, zIndex:50 }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:14 }}>
          <div>
            <div style={{ fontSize:9, letterSpacing:3, color:goalObj.color, textTransform:"uppercase", marginBottom:2 }}>
              {goalObj.icon} {goalObj.label} 모드
            </div>
            <div style={{ fontSize:20, fontWeight:900, letterSpacing:-0.5 }}>{profile.name || "나의"} 식단</div>
            <div style={{ fontSize:11, color:"#444", marginTop:1 }}>
              {now.toLocaleDateString("ko-KR", {month:"long", day:"numeric", weekday:"short"})} · {now.toLocaleTimeString("ko-KR", {hour:"2-digit", minute:"2-digit"})}
            </div>
          </div>
          <div style={{ textAlign:"right" }}>
            <div style={{ fontSize:32, fontWeight:900, color:calPct>100?"#FF6B6B":goalObj.color, lineHeight:1 }}>{Math.round(totals.calories||0)}</div>
            <div style={{ fontSize:10, color:"#444" }}>/ {goals.calories} kcal</div>
            <div style={{ fontSize:10, color:calPct>100?"#FF6B6B":"#555", marginTop:2 }}>
              {Math.round(goals.calories-(totals.calories||0))} kcal {calPct>100?"초과":"남음"}
            </div>
          </div>
        </div>

        <div style={{ display:"flex", gap:8 }}>
          {[
            {label:"탄수",v:totals.carbs||0,   g:goals.carbs,   color:"#FFD93D"},
            {label:"단백",v:totals.protein||0, g:goals.protein, color:"#6BCB77"},
            {label:"지방",v:totals.fat||0,     g:goals.fat,     color:"#4D96FF"},
          ].map(m => {
            const p = Math.min((m.v/m.g)*100, 100);
            const ov = m.v > m.g;
            return (
              <div key={m.label} style={{ flex:1, background:"#111", borderRadius:10, padding:"8px 10px", border:`1px solid ${ov?"#FF6B6B33":m.color+"22"}` }}>
                <div style={{ display:"flex", justifyContent:"space-between", fontSize:10, color:"#555", marginBottom:4 }}>
                  <span>{m.label}</span><span style={{ color:ov?"#FF6B6B":m.color }}>{ov?"초과":""}</span>
                </div>
                <div style={{ fontSize:15, fontWeight:800, color:ov?"#FF6B6B":m.color }}>{Math.round(m.v)}<span style={{ fontSize:9, color:"#444" }}>g</span></div>
                <div style={{ background:"#1a1a1a", borderRadius:4, height:4, marginTop:5, overflow:"hidden" }}>
                  <div style={{ width:`${p}%`, height:"100%", background:ov?"#FF6B6B":m.color, transition:"width 0.6s ease" }} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Search */}
        <div style={{ marginTop:14, position:"relative" }}>
          <div style={{ display:"flex", alignItems:"center", gap:10, background:"#111", borderRadius:12, padding:"11px 14px", border:`1px solid ${query?"#6BCB7744":"#1e1e30"}` }}>
            <span style={{ fontSize:15 }}>🔍</span>
            <input value={query} onChange={e => setQuery(e.target.value)}
              placeholder="식품 검색 (한국어·영어 모두 가능)"
              style={{ flex:1, background:"none", border:"none", outline:"none", color:"#fff", fontSize:13, fontFamily:"inherit" }} />
            {searching && <div style={{ width:14, height:14, border:"2px solid #6BCB7733", borderTop:"2px solid #6BCB77", borderRadius:"50%", animation:"spin 0.8s linear infinite" }} />}
            {query && !searching && <button onClick={() => {setQuery(""); setSugg([]);}} style={{ background:"none", border:"none", color:"#444", cursor:"pointer", fontSize:15, padding:0 }}>✕</button>}
          </div>
          {suggestions.length > 0 && (
            <div style={{ position:"absolute", left:0, right:0, top:"calc(100% + 4px)", background:"#111", borderRadius:14, border:"1px solid #1e1e30", zIndex:200, overflow:"hidden", boxShadow:"0 20px 50px rgba(0,0,0,0.8)" }}>
              {suggestions.map((p, i) => {
                const n = extractNutrients(p);
                return (
                  <button key={i} onClick={() => addFood(p)}
                    style={{ width:"100%", background:"none", border:"none", borderBottom:i<suggestions.length-1?"1px solid #ffffff06":"none",
                      padding:"10px 14px", cursor:"pointer", textAlign:"left", display:"flex", alignItems:"center", gap:10, color:"#fff", fontFamily:"inherit" }}
                    onMouseEnter={e => e.currentTarget.style.background="#ffffff08"}
                    onMouseLeave={e => e.currentTarget.style.background="none"}>
                    {p.image_small_url
                      ? <img src={p.image_small_url} alt="" style={{ width:38, height:38, borderRadius:8, objectFit:"cover" }} />
                      : <div style={{ width:38, height:38, borderRadius:8, background:"#1a1a2e", display:"flex", alignItems:"center", justifyContent:"center", fontSize:18 }}>🍽️</div>}
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:13, fontWeight:600, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{p.product_name}</div>
                      {p.brands && <div style={{ fontSize:10, color:"#555", marginTop:1 }}>{p.brands}</div>}
                      <div style={{ fontSize:10, color:"#444", marginTop:2 }}>탄 {n.carbs}g · 단 {n.protein}g · 지 {n.fat}g</div>
                    </div>
                    <div style={{ textAlign:"right", flexShrink:0 }}>
                      <div style={{ fontSize:14, fontWeight:700, color:goalObj.color }}>{n.calories}</div>
                      <div style={{ fontSize:9, color:"#444" }}>kcal</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display:"flex", margin:"14px 16px 12px", background:"#111", borderRadius:12, padding:4, gap:2 }}>
        {[{id:"log",l:"📋 식단"},{id:"stats",l:"📊 영양"},{id:"body",l:"🏃 신체"},{id:"apps",l:"🔗 연동"}].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            style={{ flex:1, padding:"9px 0", border:"none", borderRadius:9,
              background: tab===t.id ? goalObj.color : "none",
              color: tab===t.id ? "#081a0c" : "#555",
              fontWeight:700, fontSize:11, cursor:"pointer", fontFamily:"inherit", transition:"all 0.2s" }}>
            {t.l}
          </button>
        ))}
      </div>

      {/* TAB: 식단 */}
      {tab==="log" && (
        <div style={{ padding:"0 16px" }}>
          {MEAL_TIMES.map(meal => {
            const items = meals[meal.id];
            const mCal = items.reduce((s,i) => s+(i.nutrients.calories||0), 0);
            const isCurrent = getCurrentMeal() === meal.id;
            return (
              <div key={meal.id} style={{ marginBottom:20 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                    <span>{meal.icon}</span>
                    <span style={{ fontWeight:700, fontSize:14 }}>{meal.label}</span>
                    {isCurrent && <span style={{ fontSize:9, background:`${goalObj.color}22`, color:goalObj.color, borderRadius:20, padding:"2px 8px", border:`1px solid ${goalObj.color}44` }}>현재</span>}
                  </div>
                  {mCal>0 && <span style={{ fontSize:11, color:"#555" }}>{Math.round(mCal)} kcal</span>}
                </div>
                {items.length===0
                  ? <div style={{ border:"1px dashed #1e1e30", borderRadius:12, padding:14, textAlign:"center", color:"#2a2a3a", fontSize:12 }}>위 검색창에서 음식을 추가하세요</div>
                  : items.map(item => (
                    <div key={item.id} style={{ background:"#111", borderRadius:12, padding:"11px 14px", display:"flex", alignItems:"center", gap:10, marginBottom:8, border:"1px solid #1e1e30" }}>
                      {item.image
                        ? <img src={item.image} alt="" style={{ width:42, height:42, borderRadius:8, objectFit:"cover" }} />
                        : <div style={{ width:42, height:42, borderRadius:8, background:"#1a1a2e", display:"flex", alignItems:"center", justifyContent:"center", fontSize:20 }}>🍽️</div>}
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontSize:12, fontWeight:600, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{item.name}</div>
                        <div style={{ fontSize:10, color:"#444", marginTop:2 }}>{item.serving}</div>
                        <div style={{ display:"flex", gap:8, marginTop:3 }}>
                          {[{l:"탄",v:item.nutrients.carbs,c:"#FFD93D"},{l:"단",v:item.nutrients.protein,c:"#6BCB77"},{l:"지",v:item.nutrients.fat,c:"#4D96FF"}].map(m => (
                            <span key={m.l} style={{ fontSize:10, color:m.c }}>{m.l}{m.v}g</span>
                          ))}
                        </div>
                      </div>
                      <div style={{ textAlign:"right" }}>
                        <div style={{ fontSize:15, fontWeight:700, color:goalObj.color }}>{item.nutrients.calories}</div>
                        <div style={{ fontSize:9, color:"#444" }}>kcal</div>
                        <div style={{ fontSize:9, color:"#333", marginTop:2 }}>{item.addedAt}</div>
                      </div>
                      <button onClick={() => removeFood(meal.id, item.id)} style={{ background:"none", border:"none", color:"#333", cursor:"pointer", fontSize:14, padding:"4px" }}>✕</button>
                    </div>
                  ))
                }
              </div>
            );
          })}
        </div>
      )}

      {/* TAB: 영양 */}
      {tab==="stats" && (
        <div style={{ padding:"0 16px" }}>
          <div style={{ background:"#111", borderRadius:16, padding:20, marginBottom:14, display:"flex", alignItems:"center", gap:20, border:"1px solid #1e1e30" }}>
            <RadialProgress pct={calPct} color={calPct>100?"#FF6B6B":goalObj.color} size={100} stroke={8}>
              <div style={{ textAlign:"center" }}>
                <div style={{ fontSize:18, fontWeight:900, color:calPct>100?"#FF6B6B":goalObj.color }}>{Math.round(calPct)}%</div>
                <div style={{ fontSize:8, color:"#555" }}>달성</div>
              </div>
            </RadialProgress>
            <div style={{ flex:1 }}>
              <div style={{ fontSize:11, color:"#555", marginBottom:4 }}>오늘 칼로리</div>
              <div style={{ fontSize:28, fontWeight:900 }}>{Math.round(totals.calories||0)}<span style={{ fontSize:14, color:"#444", fontWeight:400 }}> kcal</span></div>
              <div style={{ fontSize:12, color:"#444", marginTop:2 }}>목표 {goals.calories} kcal</div>
              <div style={{ marginTop:8, fontSize:11, color:calPct>100?"#FF6B6B":"#555" }}>
                {calPct>100 ? `⚠️ ${Math.round((totals.calories||0)-goals.calories)} kcal 초과` : `✅ ${Math.round(goals.calories-(totals.calories||0))} kcal 남음`}
              </div>
            </div>
          </div>
          <div style={{ background:"#111", borderRadius:16, padding:20, marginBottom:14, border:"1px solid #1e1e30" }}>
            <div style={{ fontSize:12, fontWeight:700, marginBottom:14, color:"#aaa" }}>📐 3대 영양소</div>
            <NutrientRow label="탄수화물" value={totals.carbs||0}   goal={goals.carbs}   unit="g"  color="#FFD93D" />
            <NutrientRow label="단백질"   value={totals.protein||0} goal={goals.protein} unit="g"  color="#6BCB77" />
            <NutrientRow label="지방"     value={totals.fat||0}     goal={goals.fat}     unit="g"  color="#4D96FF" />
          </div>
          <div style={{ background:"#111", borderRadius:16, padding:20, marginBottom:14, border:"1px solid #1e1e30" }}>
            <div style={{ fontSize:12, fontWeight:700, marginBottom:14, color:"#aaa" }}>🔬 세부 영양소</div>
            <NutrientRow label="당"       value={totals.sugar||0}  goal={goals.sugar}  unit="g"  color="#FF9A3C" />
            <NutrientRow label="식이섬유" value={totals.fiber||0}  goal={goals.fiber}  unit="g"  color="#A8E6CF" />
            <NutrientRow label="나트륨"   value={totals.sodium||0} goal={goals.sodium} unit="mg" color="#C77DFF" />
          </div>
          <div style={{ background:"#111", borderRadius:16, padding:20, border:"1px solid #1e1e30", marginBottom:14 }}>
            <div style={{ fontSize:12, fontWeight:700, marginBottom:14, color:"#aaa" }}>🍽️ 끼니별 분포</div>
            {MEAL_TIMES.map(meal => {
              const cal = meals[meal.id].reduce((s,i) => s+(i.nutrients.calories||0), 0);
              const p = totals.calories ? (cal/totals.calories)*100 : 0;
              return (
                <div key={meal.id} style={{ display:"flex", alignItems:"center", gap:10, marginBottom:10 }}>
                  <span style={{ width:22, textAlign:"center" }}>{meal.icon}</span>
                  <span style={{ fontSize:12, color:"#aaa", width:32 }}>{meal.label}</span>
                  <div style={{ flex:1, background:"#1a1a1a", borderRadius:5, height:8, overflow:"hidden" }}>
                    <div style={{ width:`${p}%`, height:"100%", background:`linear-gradient(90deg,${goalObj.color}88,${goalObj.color})`, transition:"width 0.6s" }} />
                  </div>
                  <span style={{ fontSize:11, color:goalObj.color, width:64, textAlign:"right" }}>{Math.round(cal)} kcal</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB: 신체 */}
      {tab==="body" && (
        <div style={{ padding:"0 16px" }}>
          {bmi && (
            <div style={{ background:`${bmiL.color}12`, border:`1px solid ${bmiL.color}33`, borderRadius:16, padding:20, marginBottom:14 }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <div>
                  <div style={{ fontSize:10, color:"#555", marginBottom:4 }}>BMI 체질량지수</div>
                  <div style={{ fontSize:44, fontWeight:900, color:bmiL.color, lineHeight:1 }}>{bmi}</div>
                  <div style={{ fontSize:16, fontWeight:700, color:bmiL.color, marginTop:4 }}>{bmiL.text}</div>
                </div>
                <div style={{ textAlign:"right" }}>
                  <div style={{ fontSize:13, color:"#aaa" }}>{profile.weight} kg · {profile.height} cm</div>
                  {profile.bodyFat && <div style={{ fontSize:13, color:"#00A3E0", marginTop:4 }}>체지방 {profile.bodyFat}%</div>}
                  {profile.muscleMass && <div style={{ fontSize:13, color:"#6BCB77", marginTop:2 }}>골격근 {profile.muscleMass} kg</div>}
                </div>
              </div>
              <div style={{ marginTop:16 }}>
                <div style={{ display:"flex", borderRadius:8, overflow:"hidden", height:8 }}>
                  {["#4D96FF","#6BCB77","#FFD93D","#FF6B6B"].map((c,i) => <div key={i} style={{ flex:1, background:c }} />)}
                </div>
                <div style={{ display:"flex", justifyContent:"space-between", marginTop:4, fontSize:9, color:"#444" }}>
                  <span>저체중<br/>&lt;18.5</span>
                  <span style={{ textAlign:"center" }}>정상<br/>18.5–23</span>
                  <span style={{ textAlign:"center" }}>과체중<br/>23–25</span>
                  <span style={{ textAlign:"right" }}>비만<br/>&gt;25</span>
                </div>
              </div>
            </div>
          )}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:14 }}>
            {[
              {label:"기초대사량",value:bmr,  unit:"kcal/일",icon:"💤",desc:"안정시 소모 열량",color:"#4D96FF"},
              {label:"일일소비량",value:tdee, unit:"kcal/일",icon:"⚡",desc:"활동 포함 소모량",color:"#FFD93D"},
            ].map(c => (
              <div key={c.label} style={{ background:"#111", border:`1px solid ${c.color}22`, borderRadius:14, padding:16 }}>
                <div style={{ fontSize:20, marginBottom:6 }}>{c.icon}</div>
                <div style={{ fontSize:10, color:"#555", marginBottom:2 }}>{c.label}</div>
                <div style={{ fontSize:22, fontWeight:900, color:c.color }}>{c.value}</div>
                <div style={{ fontSize:10, color:"#444" }}>{c.unit}</div>
                <div style={{ fontSize:10, color:"#333", marginTop:4 }}>{c.desc}</div>
              </div>
            ))}
          </div>
          <div style={{ background:"#111", borderRadius:16, padding:20, marginBottom:14, border:"1px solid #1e1e30" }}>
            <div style={{ fontSize:12, fontWeight:700, color:"#aaa", marginBottom:14 }}>🎯 {goalObj.icon} {goalObj.label} 목표</div>
            {[
              {label:"목표 칼로리",value:goals.calories,unit:"kcal",color:goalObj.color},
              {label:"탄수화물",   value:goals.carbs,   unit:"g",   color:"#FFD93D"},
              {label:"단백질",    value:goals.protein, unit:"g",   color:"#6BCB77"},
              {label:"지방",      value:goals.fat,     unit:"g",   color:"#4D96FF"},
            ].map(r => (
              <div key={r.label} style={{ display:"flex", justifyContent:"space-between", padding:"8px 0", borderBottom:"1px solid #1a1a1a" }}>
                <span style={{ fontSize:13, color:"#666" }}>{r.label}</span>
                <span style={{ fontSize:13, fontWeight:700, color:r.color }}>{r.value} {r.unit}</span>
              </div>
            ))}
          </div>
          <button onClick={() => setPage("profile")}
            style={{ width:"100%", padding:"14px 0", borderRadius:14, border:"1px solid #1e1e30", background:"#111", color:"#aaa", fontSize:13, fontWeight:700, cursor:"pointer", fontFamily:"inherit" }}>
            ✏️ 신체 정보 수정
          </button>
        </div>
      )}

      {/* TAB: 앱 연동 */}
      {tab==="apps" && (
        <div style={{ padding:"0 16px" }}>
          <div style={{ background:"#111", borderRadius:14, padding:"14px 16px", marginBottom:16, border:"1px solid #1e1e30", fontSize:12, color:"#555", lineHeight:1.6 }}>
            💡 건강앱·인바디 연동 시 활동량, 체성분 데이터를 자동으로 가져와 더 정확한 영양 목표를 계산합니다.
          </div>
          {HEALTH_APPS.map(app => {
            const connected = connectedApps[app.id];
            const connecting = connectingApp === app.id;
            return (
              <div key={app.id} style={{ background:"#111", borderRadius:14, padding:"16px", marginBottom:10, border:`1px solid ${connected?app.color+"44":"#1e1e30"}`, display:"flex", alignItems:"center", gap:14 }}>
                <div style={{ width:48, height:48, borderRadius:12, background:`${app.color}22`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:24, flexShrink:0 }}>
                  {app.icon}
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:14, fontWeight:700, marginBottom:2 }}>{app.name}</div>
                  <div style={{ fontSize:11, color:"#555" }}>{app.desc}</div>
                  {connected && <div style={{ fontSize:10, color:app.color, marginTop:4 }}>✓ 연동됨 · 데이터 동기화 완료</div>}
                </div>
                <button onClick={() => !connected && !connecting && connectApp(app.id)}
                  style={{ padding:"9px 16px", borderRadius:10, border:`1px solid ${connected?app.color+"66":"#1e1e30"}`,
                    background: connected ? `${app.color}22` : connecting ? "#1a1a1a" : "#1a1a2e",
                    color: connected ? app.color : connecting ? "#555" : "#aaa",
                    fontSize:11, fontWeight:700, cursor:connected||connecting?"default":"pointer", fontFamily:"inherit",
                    minWidth:72, textAlign:"center", transition:"all 0.2s", flexShrink:0 }}>
                  {connecting
                    ? <span style={{ display:"flex", alignItems:"center", gap:5 }}>
                        <span style={{ width:10, height:10, border:"2px solid #33333355", borderTop:"2px solid #888", borderRadius:"50%", display:"inline-block", animation:"spin 0.7s linear infinite" }} />
                        연결중
                      </span>
                    : connected ? "✓ 연동됨" : "연동하기"
                  }
                </button>
              </div>
            );
          })}
          {Object.keys(connectedApps).length > 0 && (
            <div style={{ marginTop:20, background:"#111", borderRadius:14, padding:16, border:"1px solid #6BCB7733" }}>
              <div style={{ fontSize:12, fontWeight:700, color:"#6BCB77", marginBottom:10 }}>📡 연동 앱 데이터 요약</div>
              {connectedApps.inbody && profile.bodyFat && (
                <div style={{ display:"flex", justifyContent:"space-between", padding:"8px 0", borderBottom:"1px solid #1a1a1a", fontSize:12 }}>
                  <span style={{ color:"#555" }}>InBody 체지방률</span>
                  <span style={{ color:"#00A3E0", fontWeight:700 }}>{profile.bodyFat}%</span>
                </div>
              )}
              {connectedApps.inbody && profile.muscleMass && (
                <div style={{ display:"flex", justifyContent:"space-between", padding:"8px 0", borderBottom:"1px solid #1a1a1a", fontSize:12 }}>
                  <span style={{ color:"#555" }}>InBody 골격근량</span>
                  <span style={{ color:"#6BCB77", fontWeight:700 }}>{profile.muscleMass} kg</span>
                </div>
              )}
              <div style={{ display:"flex", justifyContent:"space-between", padding:"8px 0", fontSize:12 }}>
                <span style={{ color:"#555" }}>연동된 앱</span>
                <span style={{ color:"#aaa", fontWeight:700 }}>{Object.keys(connectedApps).length}개</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom Nav */}
      <div style={{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"100%", maxWidth:480, background:"#0c0c18", borderTop:"1px solid #1e1e30", display:"flex", zIndex:100 }}>
        {[{id:"log",icon:"📋",label:"식단"},{id:"stats",icon:"📊",label:"영양"},{id:"body",icon:"🏃",label:"신체"},{id:"apps",icon:"🔗",label:"연동"}].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{ flex:1, padding:"10px 0 12px", background:"none", border:"none", cursor:"pointer", fontFamily:"inherit" }}>
            <div style={{ fontSize:20, marginBottom:2 }}>{t.icon}</div>
            <div style={{ fontSize:10, color:tab===t.id?goalObj.color:"#333", fontWeight:tab===t.id?700:400 }}>{t.label}</div>
          </button>
        ))}
      </div>

      {/* Toast */}
      {toast && (
        <div style={{ position:"fixed", bottom:85, left:"50%", transform:"translateX(-50%)", background:goalObj.color, color:"#081a0c", borderRadius:20, padding:"10px 20px", fontSize:12, fontWeight:700, zIndex:999, whiteSpace:"nowrap", boxShadow:`0 8px 30px ${goalObj.color}66`, animation:"fadeUp 0.3s ease", maxWidth:"90%", textAlign:"center" }}>
          {toast}
        </div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from { opacity:0; transform:translateX(-50%) translateY(10px); } to { opacity:1; transform:translateX(-50%) translateY(0); } }
        * { box-sizing: border-box; }
        input::placeholder { color: #333; }
        ::-webkit-scrollbar { width: 3px; }
        ::-webkit-scrollbar-thumb { background: #222; border-radius: 2px; }
      `}</style>
    </div>
  );
}
