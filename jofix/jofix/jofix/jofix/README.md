# Jofix – Familienessen (Version 1.1)

0. Alte Konten löschen: `delete from public.members;` im SQL Editor.
1. `supabase.sql` im Supabase SQL Editor ausführen.
2. Lokal testen: `npm install && npm run dev`
3. Vercel: Projekt auf GitHub hochladen -> vercel.com -> "Add New Project" -> importieren -> Deploy.
   (Framework "Vite" wird automatisch erkannt. Keine Einstellungen nötig.)

Das Passwort steht in `supabase.sql` (Funktion `family_ok`). Zum Ändern dort ersetzen und das SQL erneut ausführen.
