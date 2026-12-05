import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { makeClient } from './supabase'

const APP_VERSION = '1.3'
const BGS = ['#e0f2fe', '#fde68a', '#fecaca', '#bbf7d0', '#e9d5ff', '#fbcfe8', '#fed7aa', '#cbd5e1']
const EMOJIS = ['🦌', '🐻', '🦊', '🐼', '🐸', '🦁', '🐯', '🐨', '🐙', '🦄', '🎅', '🤶', '⛄', '🐧', '🦉', '🐶']
const STATUS = [
  { key: 'komme', label: 'Komme', icon: '✅', on: 'bg-pine text-white border-pine', off: 'text-pine border-pine' },
  { key: 'vielleicht', label: 'Vielleicht', icon: '🤔', on: 'bg-gold text-night border-gold', off: 'text-amber-600 border-gold' },
  { key: 'nicht', label: 'Komme nicht', icon: '❌', on: 'bg-berry text-white border-berry', off: 'text-berry border-berry' }
]
const COLORS = ['#c8323c', '#f2b84b', '#1f5d45', '#4aa3df', '#e86aa6']
const loc = (d) => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16) }
const fmtDate = (d) => new Date(d).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' })
const fmtTime = (d) => new Date(d).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })

/* ---------- Deko ---------- */
function Garland() {
  const bulbs = [], balls = []
  for (let i = 0; i < 8; i++) {
    ;[[12.5, 16.5], [25, 20], [37.5, 16.5]].forEach(([x, y], j) => bulbs.push([50 * i + x, y, (i * 3 + j) % 5]))
    if (i % 2 === 0) balls.push([50 * i, i / 2])
  }
  return (
    <svg viewBox="0 0 400 64" preserveAspectRatio="xMidYMin slice" className="w-full h-14 block" aria-hidden="true">
      <path d={'M0 6 ' + Array.from({ length: 8 }, (_, i) => `Q${50 * i + 25} 34 ${50 * i + 50} 6`).join(' ')} fill="none" stroke="#1f5d45" strokeWidth="2" />
      {bulbs.map(([x, y, c], i) => (
        <circle key={i} cx={x} cy={y + 3} r="4" fill={COLORS[c]} className="twinkle" style={{ animationDelay: `${(i % 6) * 0.3}s` }} />
      ))}
      {balls.map(([x, k]) => (
        <g key={x} className="swing" style={{ animationDelay: `${k * 0.4}s` }}>
          <line x1={x} y1="6" x2={x} y2="14" stroke="#999" strokeWidth="1" />
          <rect x={x - 2} y="13" width="4" height="3" fill="#f2b84b" />
          <circle cx={x} cy="22" r="7" fill={COLORS[(k * 2) % 5]} />
          <circle cx={x - 2.5} cy="19.5" r="1.8" fill="#fff" opacity=".6" />
        </g>
      ))}
    </svg>
  )
}

function Scene() {
  return (
    <svg viewBox="0 0 260 100" className="w-full max-w-xs mx-auto mt-6" aria-hidden="true">
      <rect x="0" y="92" width="260" height="8" rx="4" fill="#dbeafe" />
      {/* Baum */}
      <rect x="40" y="76" width="10" height="16" fill="#8b5a2b" />
      <polygon points="45,30 20,62 70,62" fill="#2f7d5b" />
      <polygon points="45,46 14,80 76,80" fill="#1f5d45" />
      <polygon points="45,14 48,22 56,22 50,27 52,35 45,30 38,35 40,27 34,22 42,22" fill="#f2b84b" className="twinkle" />
      <circle cx="38" cy="58" r="3" fill="#c8323c" /><circle cx="54" cy="70" r="3" fill="#f2b84b" /><circle cx="36" cy="74" r="3" fill="#4aa3df" />
      {/* Geschenke */}
      <rect x="92" y="72" width="26" height="20" rx="2" fill="#c8323c" /><rect x="102" y="72" width="6" height="20" fill="#f2b84b" /><rect x="92" y="80" width="26" height="5" fill="#f2b84b" opacity=".0" />
      <rect x="120" y="78" width="20" height="14" rx="2" fill="#4aa3df" /><rect x="127" y="78" width="6" height="14" fill="#fff" />
      <rect x="100" y="60" width="16" height="12" rx="2" fill="#2f7d5b" /><rect x="105" y="60" width="6" height="12" fill="#f2b84b" />
      {/* Schneemann */}
      <circle cx="205" cy="76" r="16" fill="#fff" stroke="#bfdbfe" /><circle cx="205" cy="52" r="12" fill="#fff" stroke="#bfdbfe" /><circle cx="205" cy="33" r="9" fill="#fff" stroke="#bfdbfe" />
      <rect x="198" y="16" width="14" height="10" fill="#17264a" /><rect x="195" y="24" width="20" height="3" fill="#17264a" />
      <circle cx="201" cy="31" r="1.3" fill="#17264a" /><circle cx="209" cy="31" r="1.3" fill="#17264a" />
      <polygon points="205,34 216,36 205,38" fill="#f08a24" />
      <rect x="193" y="42" width="24" height="4" rx="2" fill="#c8323c" />
      <circle cx="205" cy="56" r="1.6" fill="#17264a" /><circle cx="205" cy="64" r="1.6" fill="#17264a" />
      <line x1="193" y1="54" x2="180" y2="46" stroke="#8b5a2b" strokeWidth="2" /><line x1="217" y1="54" x2="230" y2="46" stroke="#8b5a2b" strokeWidth="2" />
    </svg>
  )
}

function Avatar({ a, size = 36 }) {
  const img = a && (a.startsWith('data:') || a.startsWith('http'))
  const [emo, bg] = img ? [a, null] : (a || '🙂').split('|')
  return (
    <span className="inline-flex items-center justify-center rounded-full overflow-hidden shrink-0" style={{ width: size, height: size, fontSize: size * 0.6, background: bg || '#e0f2fe' }}>
      {img ? <img src={a} alt="" className="w-full h-full object-cover" /> : emo}
    </span>
  )
}

async function notify(title, body) {
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    const reg = await navigator.serviceWorker?.ready
    if (reg) reg.showNotification(title, { body, icon: '/icon-192.png', badge: '/icon-192.png' })
    else new Notification(title, { body })
  } catch {}
}

function Intro({ done }) {
  useEffect(() => { const t = setTimeout(done, 2800); return () => clearTimeout(t) }, [])
  return (
    <div className="intro fixed z-50 bg-night" style={{ inset: '0 0 -160px 0' }}>
      <div className="absolute inset-x-0 top-0 flex items-center justify-center" style={{ height: 'var(--app-h, calc(100% - 160px))' }}>
        <div className="intro-line" />
        <div className="intro-text">Jofix App</div>
      </div>
    </div>
  )
}

/* ---------- Login & Person wählen ---------- */
function Login({ onLogin }) {
  const [v, setV] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    const { data, error } = await makeClient(v.trim()).rpc('check_code')
    setBusy(false)
    if (error) return setErr('Verbindung fehlgeschlagen. Ist das SQL in Supabase ausgeführt?')
    if (data !== true) return setErr('Falsches Passwort.')
    onLogin(v.trim())
  }
  return (
    <div className="h-full flex flex-col">
      <Garland />
      <form onSubmit={go} className="flex-1 flex flex-col items-center justify-center gap-3 px-8 max-w-sm w-full mx-auto">
        <div className="text-5xl">🎄</div>
        <h1 className="text-3xl font-extrabold">Jofix</h1>
        <p className="text-slate-500 text-center">Bitte gib das Familien-Passwort ein.</p>
        <input className="inp text-center" type="password" placeholder="Passwort" value={v} onChange={(e) => setV(e.target.value)} autoFocus />
        {err && <p className="text-berry text-sm text-center">{err}</p>}
        <button disabled={busy || !v} className="btn w-full rounded-xl bg-pine text-white py-3 font-bold disabled:opacity-50">{busy ? 'Prüfe…' : 'Rein da'}</button>
      </form>
    </div>
  )
}

function Who({ db, members, onPick }) {
  const [target, setTarget] = useState(null), [pw, setPw] = useState('')
  const [name, setName] = useState(''), [np, setNp] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const back = () => { setTarget(null); setPw(''); setErr('') }
  const login = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    const { data, error } = await db.rpc('login_member', { p_id: target.id, p_pass: pw })
    setBusy(false)
    if (error) return setErr('Verbindung fehlgeschlagen.')
    if (!data) return setErr('Falsches Passwort.')
    onPick(target.id, data)
  }
  const create = async (e) => {
    e.preventDefault(); const n = name.trim(); setErr('')
    if (!n) return setErr('Bitte gib einen Namen ein.')
    if (np.length < 4) return setErr('Das Passwort braucht mindestens 4 Zeichen.')
    if (members.some((m) => m.name.toLowerCase() === n.toLowerCase())) return setErr('Dieser Name ist schon vergeben.')
    setBusy(true)
    const { data, error } = await db.rpc('create_member', { p_name: n, p_avatar: EMOJIS[Math.floor(Math.random() * EMOJIS.length)], p_pass: np })
    setBusy(false)
    if (error) return setErr(error.code === '23505' ? 'Dieser Name ist schon vergeben.' : 'Konto konnte nicht erstellt werden.')
    onPick(data.id, data.token)
  }
  return (
    <div className="h-full overflow-y-auto"><Garland />
      <div className="max-w-sm mx-auto px-6 pb-10">
        {target ? (
          <form onSubmit={login} className="grid gap-3 mt-2">
            <div className="flex items-center gap-3"><Avatar a={target.avatar} size={48} /><h1 className="text-2xl font-extrabold">{target.name}</h1></div>
            <input className="inp" type="password" placeholder="Passwort" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus />
            {err && <p className="text-berry text-sm">{err}</p>}
            <button disabled={busy || !pw} className="btn rounded-xl bg-pine text-white py-3 font-bold disabled:opacity-50">Einloggen</button>
            <button type="button" onClick={back} className="btn text-slate-500 text-sm">Zurück</button>
          </form>
        ) : (
          <>
            {members.length > 0 && <h1 className="text-2xl font-extrabold mt-2">Wer bist du?</h1>}
            <div className="mt-4 grid gap-2">
              {members.map((m) => (
                <button key={m.id} onClick={() => { setTarget(m); setErr('') }} className="btn card flex items-center gap-3 text-left"><Avatar a={m.avatar} /><span className="font-semibold">{m.name}</span><span className="ml-auto text-slate-300">🔒</span></button>
              ))}
            </div>
            <form onSubmit={create} className="grid gap-2 mt-6">
              <p className="text-slate-500">Neu dabei? Konto erstellen:</p>
              <input className="inp" placeholder="Dein Name (nur einmal möglich)" value={name} onChange={(e) => setName(e.target.value)} />
              <input className="inp" type="password" placeholder="Eigenes Passwort (mind. 4 Zeichen)" value={np} onChange={(e) => setNp(e.target.value)} />
              {err && <p className="text-berry text-sm">{err}</p>}
              <button disabled={busy} className="btn rounded-xl bg-pine text-white py-3 font-bold disabled:opacity-50">Konto erstellen</button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}

/* ---------- Essen ---------- */
function Home({ db, me, data, reload }) {
  const { events, rsvps, meals, votes, members } = data
  const [sel, setSel] = useState(null), [meal, setMeal] = useState('')
  const sorted = [...events].sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at))
  const def = sorted.find((e) => new Date(e.starts_at) >= Date.now() - 6 * 36e5) || sorted[sorted.length - 1]
  const ev = sorted.find((e) => e.id === sel) || def

  const addEvent = async () => {
    const d = new Date(); d.setDate(d.getDate() + ((7 - d.getDay()) % 7 || 7)); d.setHours(18, 0, 0, 0)
    const { data: n } = await db.from('events').insert({ starts_at: d.toISOString(), note: '' }).select().single()
    if (n) setSel(n.id); reload()
  }
  const upd = async (patch) => { await db.from('events').update(patch).eq('id', ev.id); reload() }
  const del = async () => { if (confirm('Diesen Termin löschen?')) { await db.from('events').delete().eq('id', ev.id); setSel(null); reload() } }

  if (!ev) return (
    <div className="px-4 text-center mt-6">
      <p className="text-slate-500 mb-3">Noch kein Termin geplant.</p>
      <button onClick={addEvent} className="btn rounded-xl bg-pine text-white px-5 py-3 font-bold">Termin anlegen</button>
      <Scene />
    </div>
  )

  const mine = rsvps.find((r) => r.event_id === ev.id && r.member_id === me.id)?.status
  const setRsvp = async (s) => { await db.from('rsvps').upsert({ event_id: ev.id, member_id: me.id, status: s }); reload() }
  const evMeals = meals.filter((m) => m.event_id === ev.id)
    .map((m) => ({ ...m, v: votes.filter((x) => x.meal_id === m.id) })).sort((a, b) => b.v.length - a.v.length)
  const toggle = async (m) => {
    const has = m.v.some((x) => x.member_id === me.id)
    if (has) await db.from('meal_votes').delete().eq('meal_id', m.id).eq('member_id', me.id)
    else await db.from('meal_votes').insert({ meal_id: m.id, member_id: me.id })
    reload()
  }
  const addMeal = async () => { if (!meal.trim()) return; await db.from('meals').insert({ event_id: ev.id, name: meal.trim(), created_by: me.id }); setMeal(''); reload() }
  const who = (k) => members.filter((m) => (rsvps.find((r) => r.event_id === ev.id && r.member_id === m.id)?.status || 'offen') === k)

  return (
    <div className="px-4 pb-6 grid gap-4">
      <div className="card">
        <div className="flex gap-2">
          <select className="inp" value={ev.id} onChange={(e) => setSel(e.target.value)}>
            {sorted.map((e) => <option key={e.id} value={e.id}>{fmtDate(e.starts_at)}</option>)}
          </select>
          <button onClick={addEvent} className="btn rounded-xl bg-pine text-white px-4 font-bold" aria-label="Neuer Termin">+</button>
        </div>
        <p className="mt-3 text-2xl font-extrabold">{fmtDate(ev.starts_at)}</p>
        <p className="text-slate-500">{fmtTime(ev.starts_at)} Uhr{ev.note ? ' · ' + ev.note : ''}</p>
        <details className="mt-2">
          <summary className="cursor-pointer text-sm text-pine font-semibold">Datum &amp; Uhrzeit ändern</summary>
          <div className="mt-2 grid gap-2">
            <input key={ev.id + ev.starts_at} type="datetime-local" className="inp" defaultValue={loc(ev.starts_at)} onChange={(e) => e.target.value && upd({ starts_at: new Date(e.target.value).toISOString() })} />
            <input key={ev.id + ev.note} className="inp" placeholder="Ort / Notiz (z. B. bei Oma)" defaultValue={ev.note || ''} onBlur={(e) => e.target.value !== (ev.note || '') && upd({ note: e.target.value })} />
            <button onClick={del} className="btn text-berry text-sm text-left">Termin löschen</button>
          </div>
        </details>
      </div>

      <div className="card">
        <h2 className="font-bold mb-3">Kommst du?</h2>
        <div className="grid grid-cols-3 gap-2">
          {STATUS.map((s) => (
            <button key={s.key + (mine === s.key)} onClick={() => setRsvp(s.key)}
              className={`btn ${mine === s.key ? 'pop ' + s.on : 'bg-white ' + s.off} border-2 rounded-xl py-3 text-sm font-bold`}>
              <div className="text-xl">{s.icon}</div>{s.label}
            </button>
          ))}
        </div>
        <div className="mt-4 grid gap-2">
          {[...STATUS, { key: 'offen', label: 'Noch offen', icon: '⏳' }].map((s) => (
            <div key={s.key} className="flex items-start gap-2 text-sm">
              <span className="w-28 shrink-0 pt-1">{s.icon} {s.label}</span>
              <div className="flex flex-wrap gap-1">
                {who(s.key).length === 0 ? <span className="text-slate-300 pt-1">–</span> :
                  who(s.key).map((m) => <span key={m.id} className="slidein inline-flex items-center gap-1 bg-sky-50 rounded-full pr-2"><Avatar a={m.avatar} size={24} />{m.name}</span>)}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <h2 className="font-bold mb-3">Was essen wir? 🍽️</h2>
        <div className="grid gap-2">
          {evMeals.length === 0 && <p className="text-slate-400 text-sm">Noch keine Vorschläge – schlag etwas vor!</p>}
          {evMeals.map((m) => {
            const voted = m.v.some((x) => x.member_id === me.id)
            return (
              <div key={m.id} className="slidein rounded-xl border border-sky-100 p-3">
                <div className="flex items-center gap-2">
                  <span className="font-semibold flex-1">{m.name}</span>
                  <button onClick={() => toggle(m)} className={`btn ${voted ? 'pop bg-berry text-white' : 'bg-white text-berry'} border-2 border-berry rounded-full px-3 py-1 text-sm font-bold`}>
                    {voted ? '❤️' : '🤍'} {m.v.length}
                  </button>
                  <button onClick={() => confirm('Vorschlag löschen?') && db.from('meals').delete().eq('id', m.id).then(reload)} className="btn text-slate-300 px-1" aria-label="Löschen">✕</button>
                </div>
                {m.v.length > 0 && <div className="flex flex-wrap gap-1 mt-2">{m.v.map((x) => { const p = members.find((u) => u.id === x.member_id); return p && <Avatar key={x.member_id} a={p.avatar} size={24} /> })}</div>}
                {m.v.length > 0 && <p className="text-xs text-slate-400 mt-1">{m.v.map((x) => members.find((u) => u.id === x.member_id)?.name).filter(Boolean).join(', ')}</p>}
              </div>
            )
          })}
        </div>
        <div className="flex gap-2 mt-3">
          <input className="inp" placeholder="Neuer Vorschlag" value={meal} onChange={(e) => setMeal(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addMeal()} />
          <button onClick={addMeal} className="btn rounded-xl bg-pine text-white px-4 font-bold">+</button>
        </div>
      </div>
      <Scene />
    </div>
  )
}

/* ---------- Chat ---------- */
function Chat({ db, token, me, data, reload }) {
  const [t, setT] = useState('')
  const end = useRef(null)
  const msgs = [...data.messages].reverse()
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs.length])
  const send = async (e) => {
    e.preventDefault(); const text = t.trim(); if (!text) return
    setT(''); await db.from('messages').insert({ member_id: me.id, text }); reload()
  }
  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-y-auto px-4 grid content-start gap-2">
        {msgs.length === 0 && <p className="text-center text-slate-400 mt-10">Schreib die erste Nachricht 👋</p>}
        {msgs.map((m) => {
          const p = data.members.find((u) => u.id === m.member_id), mine = m.member_id === me.id
          return (
            <div key={m.id} className={`slidein flex gap-2 ${mine ? 'flex-row-reverse' : ''}`}>
              <Avatar a={p?.avatar} size={30} />
              <div className={`max-w-[75%] rounded-2xl px-3 py-2 ${mine ? 'bg-pine text-white' : 'bg-white border border-sky-100'}`}>
                {!mine && <div className="text-xs font-bold text-berry">{p?.name || '?'}</div>}
                <div className="break-words whitespace-pre-wrap">{m.text}</div>
                <div className={`text-[10px] text-right ${mine ? 'text-white/70' : 'text-slate-400'}`}>{fmtTime(m.created_at)}</div>
              </div>
              {mine && <button onClick={() => confirm('Nachricht löschen?') && db.rpc('delete_message', { p_msg: m.id, p_token: token }).then(reload)} className="btn self-center text-slate-300 text-sm" aria-label="Löschen">🗑️</button>}
            </div>
          )
        })}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="flex gap-2 p-3">
        <input className="inp" placeholder="Nachricht…" value={t} onChange={(e) => setT(e.target.value)} />
        <button className="btn rounded-xl bg-berry text-white px-4 font-bold">Senden</button>
      </form>
    </div>
  )
}

/* ---------- ... (Profil) ---------- */
function Profile({ db, token, me, reload, onSwitch, onLogout }) {
  const [name, setName] = useState(me.name), [url, setUrl] = useState(''), [ok, setOk] = useState(false)
  const [err, setErr] = useState('')
  const isImg = /^(data:|http)/.test(me.avatar || '')
  const bg = isImg ? '' : (me.avatar || '').split('|')[1]
  const [perm, setPerm] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported')
  const save = async (patch) => { const { error } = await db.rpc('update_member', { p_token: token, p_name: patch.name ?? null, p_avatar: patch.avatar ?? null }); if (error) return setErr(error.code === '23505' ? 'Dieser Name ist schon vergeben.' : 'Speichern fehlgeschlagen.'); setErr(''); setOk(true); setTimeout(() => setOk(false), 1200); reload() }
  const upload = (e) => {
    const f = e.target.files[0]; if (!f) return
    const img = new Image()
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 96
      const s = Math.min(img.width, img.height)
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 96, 96)
      save({ avatar: c.toDataURL('image/jpeg', 0.7) })
    }
    img.src = URL.createObjectURL(f)
  }
  return (
    <div className="px-4 pb-6 grid gap-4">
      <div className="card text-center">
        <div className="flex justify-center"><Avatar a={me.avatar} size={80} /></div>
        <div className="flex gap-2 mt-3">
          <input className="inp" value={name} onChange={(e) => setName(e.target.value)} />
          <button onClick={() => name.trim() && save({ name: name.trim() })} className="btn rounded-xl bg-pine text-white px-4 font-bold">{ok ? '✓' : 'Speichern'}</button>
        </div>
        {err && <p className="text-berry text-sm mt-2">{err}</p>}
      </div>
      <div className="card">
        <h2 className="font-bold mb-2">Profilbild</h2>
        <div className="grid grid-cols-8 gap-1">
          {EMOJIS.map((e) => <button key={e} onClick={() => save({ avatar: e + (bg ? '|' + bg : '') })} className="btn text-2xl rounded-lg hover:bg-sky-50 py-1">{e}</button>)}
        </div>
        {!isImg && (
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <span className="text-sm text-slate-500">Hintergrund</span>
            {BGS.map((c) => <button key={c} onClick={() => save({ avatar: (me.avatar || '🙂').split('|')[0] + '|' + c })} className={`btn w-8 h-8 rounded-full border-2 ${bg === c || (!bg && c === BGS[0]) ? 'border-pine' : 'border-white shadow'}`} style={{ background: c }} aria-label="Farbe" />)}
          </div>
        )}
        <label className="btn mt-3 block text-center rounded-xl border-2 border-pine text-pine py-2 font-bold">
          📷 Foto hochladen<input type="file" accept="image/*" className="hidden" onChange={upload} />
        </label>
        <div className="flex gap-2 mt-3">
          <input className="inp" placeholder="oder Bild-Link (https://…)" value={url} onChange={(e) => setUrl(e.target.value)} />
          <button onClick={() => url.startsWith('http') && save({ avatar: url })} className="btn rounded-xl bg-pine text-white px-4 font-bold">OK</button>
        </div>
      </div>
      <div className="card">
        <h2 className="font-bold mb-2">🔔 Benachrichtigungen</h2>
        {perm === 'granted' ? <p className="text-sm text-pine">An – neue Chat-Nachrichten werden gemeldet.</p>
          : perm === 'denied' ? <p className="text-sm text-berry">Blockiert – bitte in den Einstellungen deines Handys erlauben.</p>
          : perm === 'unsupported' ? <p className="text-sm text-slate-500">iPhone: Tippe auf Teilen → „Zum Home-Bildschirm“ und öffne Jofix von dort. Dann kannst du das hier aktivieren.</p>
          : <button onClick={() => Notification.requestPermission().then(setPerm)} className="btn w-full rounded-xl bg-pine text-white py-2 font-bold">Benachrichtigungen aktivieren</button>}
        <p className="text-xs text-slate-400 mt-2">Du wirst benachrichtigt, solange Jofix geöffnet oder im Hintergrund ist.</p>
      </div>
      <div className="card grid gap-2">
        <button onClick={onSwitch} className="btn text-left font-semibold">🔁 Person wechseln</button>
        <button onClick={onLogout} className="btn text-left font-semibold text-berry">🚪 Abmelden</button>
      </div>
    </div>
  )
}

/* ---------- App ---------- */
export default function App() {
  const [intro, setIntro] = useState(true)
  const [code, setCode] = useState(localStorage.getItem('jofix_code') || '')
  const [meId, setMeId] = useState(localStorage.getItem('jofix_me') || '')
  const [token, setToken] = useState(localStorage.getItem('jofix_token') || '')
  const [tab, setTab] = useState('home')
  const [data, setData] = useState(null)
  const db = useMemo(() => (code ? makeClient(code) : null), [code])

  const logout = () => { localStorage.removeItem('jofix_code'); setCode(''); setData(null) }
  const reload = useCallback(async () => {
    if (!db) return
    const q = (t) => db.from(t).select('*')
    const [members, events, rsvps, meals, votes, messages] = await Promise.all([
      q('members'), q('events'), q('rsvps'), q('meals'), q('meal_votes'),
      db.from('messages').select('*').order('created_at', { ascending: false }).limit(100)
    ])
    setData({ members: members.data || [], events: events.data || [], rsvps: rsvps.data || [], meals: meals.data || [], votes: votes.data || [], messages: messages.data || [] })
  }, [db])

  useEffect(() => { db?.rpc('check_code').then(({ data }) => data === false && logout()) }, [db])
  useEffect(() => {
    reload(); const t = setInterval(() => !document.hidden && reload(), 4000)
    return () => clearInterval(t)
  }, [reload])

  const me = token ? data?.members.find((m) => m.id === meId) : undefined
  const [seen, setSeen] = useState(localStorage.getItem('jofix_seen') || '')
  const notified = useRef(null)
  const newest = data?.messages[0]?.created_at || ''
  const mark = (t) => { localStorage.setItem('jofix_seen', t); setSeen(t) }
  const unread = me ? data.messages.filter((m) => m.member_id !== me.id && (!seen || new Date(m.created_at) > new Date(seen))).length : 0
  useEffect(() => {
    if (!data || !me) return
    if (notified.current === null) { notified.current = newest; if (!seen && newest) mark(newest); return }
    const fresh = data.messages.filter((m) => m.member_id !== me.id && new Date(m.created_at) > new Date(notified.current || 0)).reverse()
    notified.current = newest || notified.current
    if (tab === 'chat' && !document.hidden) { if (newest && newest !== seen) mark(newest) }
    else fresh.slice(-3).forEach((m) => notify(data.members.find((u) => u.id === m.member_id)?.name || 'Jofix', m.text))
  }, [data, me, tab])
  useEffect(() => {
    try { (unread > 0 ? navigator.setAppBadge?.(unread) : navigator.clearAppBadge?.())?.catch?.(() => {}) } catch {}
  }, [unread])
  const pick = (id, tok) => { localStorage.setItem('jofix_me', id); localStorage.setItem('jofix_token', tok); setMeId(id); setToken(tok); reload() }
  const tabs = [['home', '🍽️', 'Essen'], ['chat', '💬', 'Chat'], ['me', '⋯', '...']]

  let body
  if (!code) body = <Login onLogin={(c) => { localStorage.setItem('jofix_code', c); setCode(c) }} />
  else if (!data) body = <div className="h-full flex items-center justify-center text-4xl twinkle">🎄</div>
  else if (!me) body = <Who db={db} members={data.members} onPick={pick} />
  else body = (
    <div className="h-full flex flex-col">
      <Garland />
      <h1 className="px-4 pb-2 text-2xl font-extrabold flex items-center gap-2">Jofix <span className="text-base font-normal text-slate-400">Familienessen</span>
        <span className="ml-auto"><Avatar a={me.avatar} size={30} /></span></h1>
      <main className="flex-1 min-h-0 overflow-y-auto">
        {tab === 'home' && <Home db={db} me={me} data={data} reload={reload} />}
        {tab === 'chat' && <Chat db={db} token={token} me={me} data={data} reload={reload} />}
        {tab === 'me' && <Profile db={db} token={token} me={me} reload={reload} onSwitch={() => { localStorage.removeItem('jofix_me'); localStorage.removeItem('jofix_token'); setMeId(''); setToken('') }} onLogout={logout} />}
      </main>
      <nav className="grid grid-cols-3 bg-white border-t border-sky-100" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {tabs.map(([k, i, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`btn py-2 text-sm font-bold ${tab === k ? 'text-pine' : 'text-slate-400'}`}>
            <div className="text-xl"><span key={k + (tab === k)} className={`relative inline-block ${tab === k ? 'pop' : ''}`}>{i}{k === 'chat' && unread > 0 && <span className="absolute -top-1 -right-3 bg-berry text-white text-[10px] min-w-[16px] h-4 rounded-full px-1 leading-4">{unread}</span>}</span></div>{l}
          </button>
        ))}
        <div className="col-span-3 px-3 pb-1 text-[10px] text-slate-300">Version {APP_VERSION}</div>
      </nav>
    </div>
  )
  return <div className="max-w-md mx-auto h-full relative overflow-hidden" style={{ paddingTop: 'env(safe-area-inset-top)' }}>{intro && <Intro done={() => setIntro(false)} />}{body}</div>
}
