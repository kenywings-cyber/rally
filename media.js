'use strict';
// Médias d'un post : vidéos YouTube, musique Spotify, images. Rien n'est hébergé chez nous :
// on ne stocke qu'un identifiant validé (11 caractères YouTube, 22 Spotify). Impossible d'injecter un autre site.
const ASPECTS = ['16:9', '9:16', '1:1', '4:5', '4:3', '21:9'];

const YT_URL = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/i;
const SP_URL = /open\.spotify\.com\/(?:intl-[a-z]{2}\/)?(track|album|playlist|episode|show)\/([A-Za-z0-9]{22})(?![A-Za-z0-9])/i;
const ANY_LINK = /https?:\/\/[^\s]+/gi;

const aspectOr = (a, fallback) => (ASPECTS.includes(String(a || '').trim()) ? String(a).trim() : fallback);

// Accepte un lien YouTube / Spotify ou un identifiant YouTube nu. Retourne { type, id, aspect } ou null.
function parseMedia(input, aspectHint) {
  const s = String(input || '').trim().slice(0, 400);
  if (!s) return null;
  let m = YT_URL.exec(s);
  if (m) return { type: 'youtube', id: m[1], aspect: aspectOr(aspectHint, /youtube\.com\/shorts\//i.test(s) ? '9:16' : '16:9') };
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return { type: 'youtube', id: s, aspect: aspectOr(aspectHint, '16:9') };
  m = SP_URL.exec(s);
  if (m) return { type: 'spotify', id: m[1].toLowerCase() + '/' + m[2], aspect: '1:1' };
  return null;
}

// Cherche le premier lien YouTube/Spotify dans un texte et le retire du texte.
function extractFromText(text) {
  const t = String(text || '');
  for (const link of t.match(ANY_LINK) || []) {
    const media = parseMedia(link);
    if (media && /^https?:/i.test(link)) return { media, text: t.replace(link, '').replace(/[ \t]{2,}/g, ' ').trim() };
  }
  return { media: null, text: t };
}

const validImage = (u) => typeof u === 'string' && /^https:\/\/[^\s'"()<>\\]{3,480}$/.test(u);
const kindOf = (m) => (m && m.type === 'youtube' ? 'video' : m && m.type === 'spotify' ? 'music' : null);

module.exports = { ASPECTS, parseMedia, extractFromText, validImage, kindOf };
