/* =========================================================================
   POLDO HD — formato .pld (un livello in un file)
   È un file di testo JSON:
     { "format": "poldo-level", "version": 1, "saved": "...", "level": { ... } }
   dove "level" ha la stessa struttura dei livelli in game.js / livelli_custom.js.
   Usato da editor.js (salva/apri) e da game.js (tasto L o trascinamento: gioca il file).
   ========================================================================= */
(() => {
'use strict';

const FORMAT = 'poldo-level';
const VERSION = 1;

/* Nome di file pulito a partire dal nome del livello. */
function fileName(level) {
  const base = String(level && level.name || 'livello')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9 _-]+/g, ' ').trim().replace(/\s+/g, '_').slice(0, 60);
  return (base || 'livello') + '.pld';
}

function serialize(level) {
  return JSON.stringify({ format: FORMAT, version: VERSION, saved: new Date().toISOString(), level }, null, 1) + '\n';
}

/* Legge il testo di un .pld. Accetta anche un livello "nudo" (JSON del solo livello).
   Restituisce il livello oppure lancia un errore in italiano. */
function parse(text) {
  let data;
  try { data = JSON.parse(String(text).replace(/^﻿/, '')); }
  catch (e) { throw new Error('Il file non è un livello .pld valido (JSON illeggibile).'); }
  let level = data;
  if (data && data.format !== undefined) {
    if (data.format !== FORMAT) throw new Error('Questo file non è un livello di Poldo.');
    if (data.version > VERSION) throw new Error('Il file è stato creato da una versione più recente dell\'editor.');
    level = data.level;
  }
  if (!level || typeof level !== 'object' || !Array.isArray(level.platforms)) {
    throw new Error('Nel file manca la lista delle piattaforme.');
  }
  return level;
}

/* Salva su disco: con Chrome/Edge si sceglie cartella e nome, altrimenti si scarica. */
async function save(level) {
  const text = serialize(level);
  const name = fileName(level);
  if (window.showSaveFilePicker) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: name,
        types: [{ description: 'Livello di Poldo', accept: { 'application/x-poldo-level': ['.pld'] } }]
      });
      const w = await handle.createWritable();
      await w.write(text); await w.close();
      return { ok: true, name: handle.name, picked: true };
    } catch (e) {
      if (e && e.name === 'AbortError') return { ok: false };
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return { ok: true, name, picked: false };
}

/* Fa scegliere uno o più file .pld e restituisce [{ name, level }] (o lancia un errore). */
function pick(multiple = false) {
  return new Promise((resolve, reject) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = '.pld,application/json';
    inp.multiple = multiple;
    inp.style.display = 'none';
    inp.addEventListener('change', async () => {
      const files = [...inp.files];
      inp.remove();
      if (!files.length) { resolve([]); return; }
      try { resolve(await readFiles(files)); } catch (e) { reject(e); }
    });
    document.body.appendChild(inp);
    inp.click();
  });
}

async function readFiles(files) {
  const out = [];
  for (const f of files) {
    try { out.push({ name: f.name, level: parse(await f.text()) }); }
    catch (e) { throw new Error(`${f.name}: ${e.message}`); }
  }
  return out;
}

/* Indirizzo di prova.html che gioca subito il livello. */
function playUrl(level, hardRun = false) {
  const payload = encodeURIComponent(JSON.stringify({ level, hardRun: !!hardRun }));
  return `prova.html?t=${Date.now()}#${payload}`;
}

/* Trascinando un .pld sulla pagina si gioca quel livello (usato dal gioco). */
function enableDropToPlay(canStart) {
  addEventListener('dragover', e => { e.preventDefault(); });
  addEventListener('drop', async e => {
    e.preventDefault();
    const files = [...(e.dataTransfer && e.dataTransfer.files || [])].filter(f => /\.(pld|json)$/i.test(f.name));
    if (!files.length || (canStart && !canStart())) return;
    try { const [first] = await readFiles(files.slice(0, 1)); location.href = playUrl(first.level); }
    catch (err) { alert(err.message); }
  });
}

window.PoldoPLD = { FORMAT, VERSION, fileName, serialize, parse, save, pick, readFiles, playUrl, enableDropToPlay };
})();
