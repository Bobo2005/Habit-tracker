import { useState, useMemo } from "react";

// ── Constants ─────────────────────────────────────────────────────────────────
const HABIT_COLORS = [
  "#22c55e","#3b82f6","#f59e0b","#ec4899","#8b5cf6",
  "#06b6d4","#f97316","#10b981","#e11d48","#6366f1",
];

const HABIT_ICONS = ["🏃","💧","📚","🧘","💪","🥗","😴","✍️","🎯","🎸","🧠","🌿"];

const DAYS_LABELS  = ["S","M","T","W","T","F","S"];
const MONTH_LABELS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

// ── Helpers ───────────────────────────────────────────────────────────────────
const toKey = (date) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};

const todayKey = () => toKey(new Date());

const getLast365Days = () => {
  const days = [];
  const today = new Date();
  today.setHours(0,0,0,0);
  for (let i = 364; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push(d);
  }
  return days;
};

const getStreak = (completions) => {
  let streak = 0;
  const today = new Date();
  today.setHours(0,0,0,0);
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    if (completions[toKey(d)]) streak++;
    else break;
  }
  return streak;
};

const getLongestStreak = (completions) => {
  let longest = 0, current = 0;
  const days = getLast365Days();
  for (const d of days) {
    if (completions[toKey(d)]) { current++; longest = Math.max(longest, current); }
    else current = 0;
  }
  return longest;
};

const getTotalDone = (completions) => Object.values(completions).filter(Boolean).length;

let hid = 1;
const makeHabit = (name, icon, color) => ({
  id: hid++, name, icon, color,
  completions: {}, // { "YYYY-MM-DD": true }
});

const SAMPLE_HABITS = (() => {
  const habits = [
    makeHabit("Morning Run",    "🏃", HABIT_COLORS[0]),
    makeHabit("Drink Water",    "💧", HABIT_COLORS[1]),
    makeHabit("Read 30 min",    "📚", HABIT_COLORS[2]),
    makeHabit("Meditate",       "🧘", HABIT_COLORS[3]),
    makeHabit("Workout",        "💪", HABIT_COLORS[4]),
  ];
  // Seed some historical completions
  const today = new Date();
  habits.forEach((h, hi) => {
    for (let i = 0; i < 80; i++) {
      if (Math.random() > 0.35 + hi * 0.05) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        h.completions[toKey(d)] = true;
      }
    }
  });
  return habits;
})();

// ── Heatmap ───────────────────────────────────────────────────────────────────
function Heatmap({ habit }) {
  const days  = getLast365Days();
  const weeks = [];
  let week = [];

  // Pad start
  const firstDay = days[0].getDay();
  for (let i = 0; i < firstDay; i++) week.push(null);

  days.forEach((d, i) => {
    week.push(d);
    if (week.length === 7) { weeks.push(week); week = []; }
  });
  if (week.length) {
    while (week.length < 7) week.push(null);
    weeks.push(week);
  }

  // Month labels
  const monthPositions = [];
  weeks.forEach((wk, wi) => {
    const firstReal = wk.find(d => d);
    if (firstReal && firstReal.getDate() <= 7) {
      monthPositions.push({ wi, label: MONTH_LABELS[firstReal.getMonth()] });
    }
  });

  const cellSize = 11;
  const gap = 2;

  return (
    <div style={{ overflowX: "auto" }}>
      <div style={{ position: "relative", paddingTop: 18, display: "inline-block" }}>
        {/* Month labels */}
        <div style={{ display: "flex", position: "absolute", top: 0, left: 0 }}>
          {weeks.map((_, wi) => {
            const mp = monthPositions.find(m => m.wi === wi);
            return (
              <div key={wi} style={{ width: cellSize + gap, fontSize: 9, color: "#4a5568", whiteSpace: "nowrap" }}>
                {mp ? mp.label : ""}
              </div>
            );
          })}
        </div>

        <div style={{ display: "flex", gap }}>
          {/* Day labels */}
          <div style={{ display: "flex", flexDirection: "column", gap, marginRight: 2 }}>
            {DAYS_LABELS.map((d, i) => (
              <div key={d} style={{ width: 10, height: cellSize, fontSize: 8, color: "#4a5568", display: "flex", alignItems: "center", justifyContent: "center" }}>
                {i % 2 === 1 ? d : ""}
              </div>
            ))}
          </div>

          {/* Cells */}
          {weeks.map((wk, wi) => (
            <div key={wi} style={{ display: "flex", flexDirection: "column", gap }}>
              {wk.map((d, di) => {
                if (!d) return <div key={di} style={{ width: cellSize, height: cellSize }} />;
                const key = toKey(d);
                const done = !!habit.completions[key];
                const isToday = key === todayKey();
                return (
                  <div key={di} title={`${d.toDateString()}${done ? " ✓" : ""}`} style={{
                    width: cellSize, height: cellSize, borderRadius: 2,
                    background: done ? habit.color : "#1e2535",
                    opacity: done ? 1 : 0.5,
                    boxShadow: done ? `0 0 4px ${habit.color}60` : "none",
                    outline: isToday ? `1.5px solid ${habit.color}` : "none",
                    outlineOffset: 1,
                    transition: "all 0.2s",
                  }} />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Habit Card ────────────────────────────────────────────────────────────────
function HabitCard({ habit, onToggle, onDelete, onExpand, expanded }) {
  const today = todayKey();
  const done  = !!habit.completions[today];
  const streak  = getStreak(habit.completions);
  const longest = getLongestStreak(habit.completions);
  const total   = getTotalDone(habit.completions);

  return (
    <div style={{
      background: "#111827", borderRadius: 20,
      border: `1px solid ${expanded ? habit.color + "40" : "#1f2937"}`,
      overflow: "hidden", transition: "all 0.3s",
      boxShadow: expanded ? `0 0 30px ${habit.color}15` : "none",
    }}>
      {/* Header */}
      <div style={{ padding: "18px 20px", display: "flex", alignItems: "center", gap: 14 }}>
        {/* Check button */}
        <button onClick={() => onToggle(habit.id)} style={{
          width: 44, height: 44, borderRadius: 14, border: `2px solid ${done ? habit.color : "#2d3748"}`,
          background: done ? habit.color : "transparent",
          display: "flex", alignItems: "center", justifyContent: "center",
          cursor: "pointer", transition: "all 0.2s", flexShrink: 0,
          boxShadow: done ? `0 0 16px ${habit.color}60` : "none",
          fontSize: 20,
        }}>
          {done
            ? <span style={{ color: "#000", fontWeight: 900, fontSize: 18 }}>✓</span>
            : <span style={{ fontSize: 20 }}>{habit.icon}</span>
          }
        </button>

        {/* Info */}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "#f1f5f9", letterSpacing: "-0.3px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {habit.icon} {habit.name}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 4 }}>
            <span style={{ fontSize: 11, color: habit.color, fontWeight: 700 }}>
              🔥 {streak} day streak
            </span>
            <span style={{ fontSize: 11, color: "#4a5568" }}>·</span>
            <span style={{ fontSize: 11, color: "#4a5568" }}>{total} total</span>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: "flex", gap: 16, flexShrink: 0 }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: habit.color, fontFamily: "monospace" }}>{streak}</div>
            <div style={{ fontSize: 9, color: "#4a5568", textTransform: "uppercase", letterSpacing: "1px" }}>Streak</div>
          </div>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#6b7280", fontFamily: "monospace" }}>{longest}</div>
            <div style={{ fontSize: 9, color: "#4a5568", textTransform: "uppercase", letterSpacing: "1px" }}>Best</div>
          </div>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#6b7280", fontFamily: "monospace" }}>{total}</div>
            <div style={{ fontSize: 9, color: "#4a5568", textTransform: "uppercase", letterSpacing: "1px" }}>Done</div>
          </div>
        </div>

        {/* Expand + Delete */}
        <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
          <button onClick={() => onExpand(habit.id)} style={{
            width: 30, height: 30, borderRadius: 9, border: `1px solid #1f2937`,
            background: expanded ? habit.color + "15" : "transparent",
            color: expanded ? habit.color : "#4a5568", fontSize: 13, cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s",
          }}>
            {expanded ? "▲" : "▼"}
          </button>
          <button onClick={() => onDelete(habit.id)} style={{
            width: 30, height: 30, borderRadius: 9, border: "1px solid #1f2937",
            background: "transparent", color: "#4a5568", fontSize: 16, cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s",
          }}
            onMouseEnter={e => { e.currentTarget.style.background = "#ef444415"; e.currentTarget.style.color = "#ef4444"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#4a5568"; }}
          >×</button>
        </div>
      </div>

      {/* Heatmap (expanded) */}
      {expanded && (
        <div style={{ padding: "0 20px 20px", borderTop: `1px solid ${habit.color}20` }}>
          <div style={{ fontSize: 10, color: "#4a5568", textTransform: "uppercase", letterSpacing: "2px", fontWeight: 700, margin: "14px 0 10px" }}>
            Last 365 Days
          </div>
          <Heatmap habit={habit} />
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, justifyContent: "flex-end" }}>
            <span style={{ fontSize: 9, color: "#4a5568" }}>Less</span>
            {[0.15, 0.35, 0.6, 0.8, 1].map((o, i) => (
              <div key={i} style={{ width: 10, height: 10, borderRadius: 2, background: habit.color, opacity: o }} />
            ))}
            <span style={{ fontSize: 9, color: "#4a5568" }}>More</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────────────────────
export default function HabitTracker() {
  const [habits, setHabits]       = useState(() => { try { const s = localStorage.getItem("ht_habits"); return s ? JSON.parse(s) : SAMPLE_HABITS; } catch { return SAMPLE_HABITS; }});
  const [dark, setDark]           = useState(true);
  const [expanded, setExpanded]   = useState(null);
  const [showAdd, setShowAdd]     = useState(false);
  const [newName, setNewName]     = useState("");
  const [newIcon, setNewIcon]     = useState("🎯");
  const [newColor, setNewColor]   = useState(HABIT_COLORS[0]);

  const today = todayKey();
  const todayDone  = habits.filter(h => h.completions[today]).length;
  const todayTotal = habits.length;
  const allDone    = todayDone === todayTotal && todayTotal > 0;

  const saveHabits = (h) => {
    setHabits(h);
    try { localStorage.setItem("ht_habits", JSON.stringify(h)); } catch {}
  };

  const toggleHabit = (id) => {
    saveHabits(habits.map(h => {
      if (h.id !== id) return h;
      const c = { ...h.completions };
      if (c[today]) delete c[today];
      else c[today] = true;
      return { ...h, completions: c };
    }));
  };

  const deleteHabit = (id) => saveHabits(habits.filter(h => h.id !== id));

  const addHabit = () => {
    if (!newName.trim()) return;
    const colorIdx = habits.length % HABIT_COLORS.length;
    saveHabits([...habits, makeHabit(newName.trim(), newIcon, newColor)]);
    setNewName(""); setNewIcon("🎯"); setNewColor(HABIT_COLORS[0]); setShowAdd(false);
  };

  const toggleExpand = (id) => setExpanded(e => e === id ? null : id);

  // Weekly completion rate
  const weeklyRate = useMemo(() => {
    if (!habits.length) return 0;
    let done = 0, possible = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(); d.setDate(d.getDate() - i);
      habits.forEach(h => { possible++; if (h.completions[toKey(d)]) done++; });
    }
    return possible > 0 ? Math.round((done / possible) * 100) : 0;
  }, [habits]);

  const totalStreaks = habits.reduce((s, h) => s + getStreak(h.completions), 0);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@500;700&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { margin: 0; background: #0a0e1a; }
        button, input { font-family: inherit; cursor: pointer; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: #1f2937; border-radius: 2px; }
        input::placeholder { color: #374151; }
        @keyframes checkPop { 0%{transform:scale(1)} 40%{transform:scale(1.2)} 100%{transform:scale(1)} }
        @keyframes slideUp  { from{opacity:0;transform:translateY(12px)} to{opacity:1;transform:translateY(0)} }
        @keyframes popIn    { from{opacity:0;transform:scale(0.95)} to{opacity:1;transform:scale(1)} }
        @keyframes shimmer  { 0%{background-position:200% 0} 100%{background-position:-200% 0} }
        .card-in { animation: slideUp 0.3s ease forwards; }
        .modal-in { animation: popIn 0.2s ease forwards; }
      `}</style>

      <div style={{ minHeight: "100vh", background: "#0a0e1a", fontFamily: "'Outfit', sans-serif", color: "#f1f5f9", padding: "0 0 80px" }}>

        {/* ── Nav ── */}
        <nav style={{ background: "#0a0e1a", borderBottom: "1px solid #111827", padding: "0 32px", height: 58, display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 100 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 30, height: 30, borderRadius: 9, background: "linear-gradient(135deg, #22c55e, #06b6d4)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>⚡</div>
            <span style={{ fontSize: 17, fontWeight: 800, letterSpacing: "-0.5px" }}>StreakOS</span>
            <span style={{ fontSize: 10, color: "#22c55e", background: "#22c55e12", border: "1px solid #22c55e25", padding: "2px 8px", borderRadius: 20, fontWeight: 700, letterSpacing: "1px" }}>DAY 06</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ fontSize: 13, color: "#6b7280" }}>
              {new Date().toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric" })}
            </div>
            {/* Toggle */}
            <button onClick={() => setDark(d => !d)} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", padding: 0 }}>
              <span style={{ fontSize: 14 }}>{dark ? "☀️" : "🌙"}</span>
              <div style={{ width: 38, height: 22, borderRadius: 11, background: dark ? "#22c55e" : "#e0e0e0", position: "relative", transition: "background 0.3s", flexShrink: 0 }}>
                <div style={{ width: 16, height: 16, borderRadius: "50%", background: "#fff", position: "absolute", top: 3, left: dark ? 19 : 3, transition: "left 0.25s cubic-bezier(0.34,1.56,0.64,1)", boxShadow: "0 1px 3px rgba(0,0,0,0.3)" }} />
              </div>
            </button>
            <button onClick={() => setShowAdd(true)} style={{ padding: "8px 18px", borderRadius: 11, border: "none", background: "#22c55e", color: "#000", fontSize: 13, fontWeight: 800, display: "flex", alignItems: "center", gap: 6, transition: "all 0.2s", boxShadow: "0 4px 14px #22c55e40" }}
              onMouseEnter={e => e.currentTarget.style.transform = "translateY(-1px)"}
              onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
            >
              <span style={{ fontSize: 16 }}>+</span> New Habit
            </button>
          </div>
        </nav>

        <div style={{ maxWidth: 860, margin: "0 auto", padding: "40px 24px 0" }}>

          {/* ── Hero Stats ── */}
          <div style={{ marginBottom: 36 }}>
            <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
              <div>
                <div style={{ fontSize: 11, color: "#4a5568", letterSpacing: "3px", textTransform: "uppercase", fontWeight: 700, marginBottom: 8 }}>Today's Progress</div>
                <div style={{ fontSize: 42, fontWeight: 900, letterSpacing: "-2px", color: allDone ? "#22c55e" : "#f1f5f9" }}>
                  {todayDone}<span style={{ color: "#374151", fontSize: 28 }}>/{todayTotal}</span>
                  {allDone && <span style={{ fontSize: 28, marginLeft: 8 }}>🎉</span>}
                </div>
                <div style={{ fontSize: 13, color: "#6b7280", marginTop: 4 }}>
                  {allDone ? "All habits complete! Incredible day." : `${todayTotal - todayDone} habit${todayTotal - todayDone !== 1 ? "s" : ""} remaining today`}
                </div>
              </div>
              <div style={{ display: "flex", gap: 12 }}>
                {[
                  { label: "Weekly Rate", val: `${weeklyRate}%`, color: "#22c55e" },
                  { label: "Total Streaks", val: totalStreaks, color: "#3b82f6" },
                  { label: "Habits", val: habits.length, color: "#f59e0b" },
                ].map(({ label, val, color }) => (
                  <div key={label} style={{ background: "#111827", borderRadius: 16, padding: "16px 20px", border: "1px solid #1f2937", textAlign: "center", minWidth: 90 }}>
                    <div style={{ fontSize: 24, fontWeight: 800, color, fontFamily: "'JetBrains Mono', monospace" }}>{val}</div>
                    <div style={{ fontSize: 10, color: "#4a5568", textTransform: "uppercase", letterSpacing: "1px", marginTop: 4, fontWeight: 600 }}>{label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Progress bar */}
            <div style={{ height: 6, background: "#111827", borderRadius: 3, overflow: "hidden", border: "1px solid #1f2937" }}>
              <div style={{
                height: "100%",
                width: `${todayTotal > 0 ? (todayDone / todayTotal) * 100 : 0}%`,
                background: allDone ? "linear-gradient(90deg, #22c55e, #06b6d4)" : "linear-gradient(90deg, #22c55e80, #22c55e)",
                borderRadius: 3, transition: "width 0.5s ease",
                boxShadow: todayDone > 0 ? "0 0 10px #22c55e60" : "none",
              }} />
            </div>
          </div>

          {/* ── Week view ── */}
          <div style={{ background: "#111827", borderRadius: 20, border: "1px solid #1f2937", padding: "20px 24px", marginBottom: 28 }}>
            <div style={{ fontSize: 11, color: "#4a5568", textTransform: "uppercase", letterSpacing: "2px", fontWeight: 700, marginBottom: 16 }}>This Week</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 8 }}>
              {Array.from({ length: 7 }).map((_, i) => {
                const d = new Date();
                d.setDate(d.getDate() - (6 - i));
                const key = toKey(d);
                const isT = key === today;
                const dayDone  = habits.filter(h => h.completions[key]).length;
                const pct = habits.length > 0 ? dayDone / habits.length : 0;
                return (
                  <div key={i} style={{ textAlign: "center" }}>
                    <div style={{ fontSize: 10, color: isT ? "#22c55e" : "#4a5568", fontWeight: isT ? 800 : 500, marginBottom: 6, textTransform: "uppercase", letterSpacing: "1px" }}>
                      {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getDay()]}
                    </div>
                    <div style={{ position: "relative", height: 52, background: "#0a0e1a", borderRadius: 10, border: `1px solid ${isT ? "#22c55e40" : "#1f2937"}`, overflow: "hidden", display: "flex", alignItems: "flex-end" }}>
                      <div style={{ width: "100%", height: `${pct * 100}%`, background: pct === 1 ? "linear-gradient(180deg, #06b6d4, #22c55e)" : "#22c55e", opacity: pct > 0 ? 0.8 + pct * 0.2 : 0, transition: "height 0.5s ease", borderRadius: "0 0 8px 8px" }} />
                    </div>
                    <div style={{ fontSize: 11, color: isT ? "#22c55e" : "#4a5568", fontWeight: 700, marginTop: 4, fontFamily: "'JetBrains Mono', monospace" }}>
                      {d.getDate()}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Habit Cards ── */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {habits.length === 0 && (
              <div style={{ textAlign: "center", padding: "60px 20px", color: "#374151" }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>⚡</div>
                <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: "#6b7280" }}>No habits yet</div>
                <div style={{ fontSize: 13 }}>Add your first habit to start building streaks</div>
              </div>
            )}
            {habits.map((h, i) => (
              <div key={h.id} className="card-in" style={{ animationDelay: `${i * 0.05}s` }}>
                <HabitCard habit={h} onToggle={toggleHabit} onDelete={deleteHabit} onExpand={toggleExpand} expanded={expanded === h.id} />
              </div>
            ))}
          </div>
        </div>

        {/* ── Add Modal ── */}
        {showAdd && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 500, display: "flex", alignItems: "center", justifyContent: "center", padding: 24, backdropFilter: "blur(6px)" }}
            onClick={e => { if (e.target === e.currentTarget) setShowAdd(false); }}
          >
            <div className="modal-in" style={{ width: "100%", maxWidth: 420, background: "#111827", borderRadius: 24, border: "1px solid #1f2937", padding: 28, boxShadow: "0 24px 80px rgba(0,0,0,0.5)" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
                <div style={{ fontSize: 17, fontWeight: 800 }}>New Habit</div>
                <button onClick={() => setShowAdd(false)} style={{ width: 30, height: 30, borderRadius: 9, border: "1px solid #1f2937", background: "transparent", color: "#6b7280", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>×</button>
              </div>

              {/* Name */}
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 11, color: "#4a5568", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", marginBottom: 8 }}>Habit Name</div>
                <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g. Morning Run"
                  onKeyDown={e => e.key === "Enter" && addHabit()}
                  autoFocus
                  style={{ width: "100%", padding: "11px 14px", borderRadius: 12, border: "1.5px solid #1f2937", background: "#0a0e1a", color: "#f1f5f9", fontSize: 15, fontWeight: 600, outline: "none", transition: "border 0.2s" }}
                  onFocus={e => e.target.style.border = "1.5px solid #22c55e60"}
                  onBlur={e => e.target.style.border = "1.5px solid #1f2937"}
                />
              </div>

              {/* Icon */}
              <div style={{ marginBottom: 20 }}>
                <div style={{ fontSize: 11, color: "#4a5568", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", marginBottom: 8 }}>Icon</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {HABIT_ICONS.map(ic => (
                    <button key={ic} onClick={() => setNewIcon(ic)} style={{ width: 40, height: 40, borderRadius: 10, border: `1.5px solid ${newIcon === ic ? "#22c55e" : "#1f2937"}`, background: newIcon === ic ? "#22c55e15" : "#0a0e1a", fontSize: 20, transition: "all 0.15s" }}>{ic}</button>
                  ))}
                </div>
              </div>

              {/* Color */}
              <div style={{ marginBottom: 24 }}>
                <div style={{ fontSize: 11, color: "#4a5568", fontWeight: 700, letterSpacing: "1px", textTransform: "uppercase", marginBottom: 8 }}>Color</div>
                <div style={{ display: "flex", gap: 8 }}>
                  {HABIT_COLORS.slice(0, 8).map(c => (
                    <button key={c} onClick={() => setNewColor(c)} style={{ width: 28, height: 28, borderRadius: 8, border: `2px solid ${newColor === c ? "#fff" : "transparent"}`, background: c, cursor: "pointer", transition: "all 0.15s", boxShadow: newColor === c ? `0 0 10px ${c}` : "none" }} />
                  ))}
                </div>
              </div>

              <button onClick={addHabit} style={{ width: "100%", padding: "13px", borderRadius: 13, border: "none", background: newName.trim() ? "#22c55e" : "#1f2937", color: newName.trim() ? "#000" : "#374151", fontSize: 14, fontWeight: 800, cursor: newName.trim() ? "pointer" : "not-allowed", transition: "all 0.2s", boxShadow: newName.trim() ? "0 6px 20px #22c55e40" : "none" }}>
                Start Tracking →
              </button>
            </div>
          </div>
        )}

        <div style={{ textAlign: "center", marginTop: 60, fontSize: 10, color: "#1f2937", letterSpacing: "2px", textTransform: "uppercase", fontFamily: "'JetBrains Mono', monospace" }}>
          StreakOS · Day 06 of 30 · #VibeCoding
        </div>
      </div>
    </>
  );
}