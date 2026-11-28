import { Game } from './game.js';

function boot() {
  const canvas = document.getElementById('game');
  try {
    const game = new Game(canvas);
    window.__bastion = game; // für Tests und Fehlersuche
  } catch (err) {
    console.error(err);
    document.body.insertAdjacentHTML('beforeend',
      '<div class="overlay"><div class="card"><h2>WebGL nicht verfügbar</h2><p>Dein Browser oder Gerät unterstützt kein WebGL. Bitte versuche einen aktuellen Browser.</p></div></div>');
  }
}
boot();
