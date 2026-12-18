/* Código compartilhado entre o painel (index.html) e o player (background.html). */

const KEY = "com.raymanfroni.musica/estado"; // onde o estado fica guardado nos dados da sala
const CHANNEL = "musica-owlbear";            // canal de comunicação entre painel e player (mesmo navegador)
const VOL_KEY = "musica-owlbear-volume";     // volume local de cada pessoa
const MAX_QUEUE = 50;

const DEFAULT_STATE = {
  queue: [],          // [{ videoId, title }]
  index: -1,          // posição da música atual na fila
  status: "stopped",  // "playing" | "paused" | "stopped"
  position: 0,        // segundos no momento do último comando
  updatedAt: 0,       // Date.now() do mestre no último comando
  repeat: false,      // repetir a fila ao terminar
  cmd: 0,             // contador de comandos de reprodução (play, pausa, próxima, etc.)
};

function readState(metadata) {
  const saved = metadata && metadata[KEY];
  return { ...DEFAULT_STATE, ...(saved || {}) };
}

function getVolume() {
  try {
    const v = parseInt(localStorage.getItem(VOL_KEY), 10);
    if (Number.isFinite(v)) return Math.min(100, Math.max(0, v));
  } catch (e) {}
  return 60;
}

function saveVolume(v) {
  try { localStorage.setItem(VOL_KEY, String(v)); } catch (e) {}
}

/* Aceita links do tipo youtu.be/ID, youtube.com/watch?v=ID, /shorts/ID, /embed/ID, /live/ID e music.youtube.com */
function extractVideoId(raw) {
  const text = String(raw).trim();
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : "https://" + text);
  } catch (e) {
    return null;
  }
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  let id = null;
  if (host === "youtu.be") {
    id = url.pathname.split("/")[1];
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") {
      id = url.searchParams.get("v");
    } else {
      const m = url.pathname.match(/^\/(?:shorts|embed|live|v)\/([\w-]{11})/);
      if (m) id = m[1];
    }
  }
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}

function parseLinks(text) {
  return String(text)
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(extractVideoId)
    .filter(Boolean);
}
