// Verbindung zur Wartelisten-Datenbank (Supabase).
// Beide Werte sind öffentlich und dürfen im Browser stehen: Der Schlüssel
// hat keinen Zugriff auf die Tabellen. Einträge nimmt nur die Funktion
// "waitlist" an (Quelltext: ../datenbank/funktion-waitlist/index.ts).
// Bleiben die Werte leer, speichert der Prototyp Einträge nur im Browser.
window.RC_CONFIG = {
  supabaseUrl: 'https://xeoczrhiokitrdglspeo.supabase.co',
  supabaseKey: 'sb_publishable__4yAw42dvQkGrmf5-Th39Q_IjDQeLin'
};
