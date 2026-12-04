import { createClient } from '@supabase/supabase-js'

const URL = import.meta.env.VITE_SUPABASE_URL || 'https://jiyrnzoeynjceuvyfjwg.supabase.co'
const KEY = import.meta.env.VITE_SUPABASE_KEY || 'sb_publishable_1wqkU8mf6fpjXOVqEtj_-g_7KgQ0wE3'

// Das Familien-Passwort wird bei jeder Anfrage als Header mitgeschickt.
// Die Datenbank (Row Level Security) prüft es – ohne Passwort kommt niemand an die Daten.
export const makeClient = (code) =>
  createClient(URL, KEY, {
    global: { headers: { 'x-family-code': code } },
    auth: { persistSession: false, autoRefreshToken: false }
  })
