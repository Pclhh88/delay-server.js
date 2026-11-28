// HUD, Werkzeugleiste und Bildschirme.
import { KEEP, VOLLEY } from './config.js';
import { TOOLS } from './game.js';

const ICONS = {
  pan: '<path d="M12 2l3 3h-2v6h6V9l3 3-3 3v-2h-6v6h2l-3 3-3-3h2v-6H5v2l-3-3 3-3v2h6V5H9z"/>',
  stone: '<path d="M2 5h9v4H2zM13 5h9v4h-9zM2 11h4v4H2zM8 11h9v4H8zM19 11h3v4h-3zM2 17h9v4H2zM13 17h9v4h-9z"/>',
  wood: '<path d="M3 3h4v18H3zM9 3h4v18H9zM15 3h4v18h-4z" opacity=".9"/><path d="M2 6h19v2H2zM2 16h19v2H2z"/>',
  archer: '<path d="M6 2c6 3 9 7 9 10s-3 7-9 10l-1-1.6C10 17.6 12.6 15 12.6 12S10 6.4 5 3.6z"/><path d="M5.5 3l.6 18" stroke="currentColor" stroke-width="1" fill="none"/><path d="M3 11h15l-2-2 1-1 4 4-4 4-1-1 2-2H3z"/>',
  ballista: '<path d="M2 7c4-3 16-3 20 0l-1 2c-4-2-14-2-18 0z"/><path d="M11 6h2v10h-2z"/><path d="M12 1l2 4h-4zM7 21l4-6h2l4 6h-2l-3-4-3 4z"/>',
  repair: '<path d="M14.5 2a5 5 0 00-4.7 6.6L2.6 15.8a2 2 0 102.8 2.8l7.2-7.2A5 5 0 0019 6l-3 3-2.5-.5L13 6l3-3a5 5 0 00-1.5-1z"/>',
  demolish: '<path d="M3 3l3-1 5 5 6-5 2 2-6 5 6 7-2 2-6-6-6 6-2-2 6-6z"/>',
  volley: '<path d="M5 2h2v12l2-2 1 1-4 4-4-4 1-1 2 2zM11 2h2v12l2-2 1 1-4 4-4-4 1-1 2 2zM17 2h2v12l2-2 1 1-4 4-4-4 1-1 2 2z"/><path d="M2 20h20v2H2z"/>',
};
const svg = (id) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICONS[id]}</svg>`;

export class UI {
  constructor(game) {
    this.g = game;
    const $ = (id) => document.getElementById(id);
    this.el = {
      gold: $('gold-val'), wave: $('wave-label'), phase: $('phase-label'), keepBar: $('keep-bar'), keepHp: $('keep-hp'),
      toast: $('toast'), info: $('info'), night: $('btn-night'), repairAll: $('btn-repair-all'), enemies: $('enemy-count'),
      toolbar: $('toolbar'), start: $('screen-start'), over: $('screen-over'), help: $('screen-help'), pause: $('btn-pause'),
      speed: $('btn-speed'), sound: $('btn-sound'), best: $('best-label'), pausedTag: $('paused-tag'), dayActions: $('day-actions'),
    };
    this.toolButtons = {};
    for (const t of TOOLS) {
      const b = document.createElement('button');
      b.className = 'tool';
      b.dataset.tool = t.id;
      b.title = `${t.name} (${t.key})`;
      b.innerHTML = `${svg(t.id)}<span class="tname">${t.name}</span>${t.cost ? `<span class="tcost">${t.cost}</span>` : '<span class="tcost empty">&nbsp;</span>'}<span class="cd"></span>`;
      b.addEventListener('click', () => { this.g.sfx.unlock(); this.g.sfx.play('click'); this.g.setTool(t.id); });
      this.el.toolbar.appendChild(b);
      this.toolButtons[t.id] = b;
    }
    $('btn-play').addEventListener('click', () => this.g.start());
    $('btn-restart').addEventListener('click', () => this.g.start());
    this.el.night.addEventListener('click', () => this.g.startNight());
    this.el.repairAll.addEventListener('click', () => this.g.repairAll());
    this.el.pause.addEventListener('click', () => this.g.togglePause());
    this.el.speed.addEventListener('click', () => { this.el.speed.textContent = this.g.toggleSpeed() + '×'; });
    this.el.sound.addEventListener('click', () => { this.g.sfx.unlock(); this.el.sound.classList.toggle('off', !this.g.sfx.toggle()); });
    this.el.sound.classList.toggle('off', !this.g.sfx.enabled);
    $('btn-help').addEventListener('click', () => this.showHelp(true));
    $('btn-help-close').addEventListener('click', () => this.showHelp(false));
    $('btn-help-start').addEventListener('click', () => this.showHelp(true));
    this.el.best.textContent = this.g.best ? `Rekord: ${this.g.best} Nächte` : '';
    this._t = 0;
    this._toastTimer = null;
  }

  setActiveTool(id) {
    for (const [k, b] of Object.entries(this.toolButtons)) b.classList.toggle('active', k === id);
  }
  info(text) { this.el.info.textContent = text || ''; }
  toast(text, ms = 2500) {
    const t = this.el.toast;
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => t.classList.remove('show'), ms);
  }
  flashKeep() {
    this.el.keepHp.classList.remove('flash');
    void this.el.keepHp.offsetWidth;
    this.el.keepHp.classList.add('flash');
  }
  setPaused(p) {
    this.el.pause.classList.toggle('on', p);
    this.el.pausedTag.classList.toggle('show', p);
  }
  hideOverlays() {
    this.el.start.classList.add('hidden');
    this.el.over.classList.add('hidden');
    document.body.classList.add('playing');
  }
  showHelp(v) {
    this.el.help.classList.toggle('hidden', !v);
    if (this.g.phase !== 'menu' && this.g.phase !== 'over') { if (v !== this.g.paused) this.g.togglePause(); }
  }
  showGameOver(s) {
    document.getElementById('over-nights').textContent = s.nights;
    document.getElementById('over-kills').textContent = s.kills;
    document.getElementById('over-best').textContent = s.best;
    this.el.over.classList.remove('hidden');
    document.body.classList.remove('playing');
  }

  update(dt) {
    this._t += dt;
    if (this._t < 0.1) return;
    this._t = 0;
    const g = this.g, e = this.el;
    e.gold.textContent = Math.floor(g.gold);
    const night = g.phase === 'night';
    e.wave.textContent = night ? `Nacht ${g.wave}` : `Tag ${g.wave}`;
    e.phase.textContent = night ? 'Belagerung' : g.phase === 'over' ? 'Gefallen' : 'Vorbereitung';
    document.body.classList.toggle('night', night);
    e.keepBar.style.width = `${Math.max(0, g.keepHp / KEEP.hp) * 100}%`;
    e.keepBar.classList.toggle('low', g.keepHp / KEEP.hp < 0.3);
    e.dayActions.classList.toggle('show', g.phase === 'day');
    if (g.phase === 'day') {
      const rc = g.repairAllCost();
      e.repairAll.classList.toggle('show', rc > 0);
      e.repairAll.querySelector('.rc').textContent = rc;
    }
    if (night) {
      const alive = g.enemies.filter((x) => !x.dead).length + g.spawnQueue.length;
      e.enemies.textContent = `Angreifer: ${alive}`;
      e.enemies.classList.add('show');
    } else e.enemies.classList.remove('show');
    for (const t of TOOLS) {
      const b = this.toolButtons[t.id];
      b.classList.toggle('poor', !!t.cost && g.gold < t.cost);
      if (t.id === 'volley') {
        b.classList.toggle('disabled', !night);
        const cd = b.querySelector('.cd');
        const k = night ? g.volleyCd / VOLLEY.cooldown : 0;
        cd.style.height = `${k * 100}%`;
        b.classList.toggle('ready', night && g.volleyCd <= 0);
      }
    }
  }
}
