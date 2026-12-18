// Interface HTML par-dessus le canvas : HUD, dialogues, écrans, textes qui sautent.

import { sfx, playSound } from './audio.js';

const $ = (selector) => document.querySelector(selector);

let dialogOpen = false;

export function isBusy() {
  return dialogOpen || !$('#screen').hidden;
}

export function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function makeButton({ label, primary }, onPress) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'btn ' + (primary ? 'btn-primary' : 'btn-ghost');
  button.textContent = label;
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    sfx.select();
    onPress();
  });
  return button;
}

// ---------- Dialogue ----------
// lines : [{ who, text }], choices : [{ label, value, primary }]
// Renvoie la valeur du choix, ou null s'il n'y a pas de choix.

export function dialogue(lines, choices = []) {
  const speak = sfx.talk;
  return new Promise((resolve) => {
    const root = $('#dialog');
    const whoEl = root.querySelector('.dialog-who');
    const textEl = root.querySelector('.dialog-text');
    const nextEl = root.querySelector('.dialog-next');
    const choicesEl = root.querySelector('.dialog-choices');

    let index = 0;
    let typing = false;
    let timer = null;

    const isLastLine = () => index === lines.length - 1;

    function showLine() {
      const line = lines[index];
      // style 'divine' : la boîte descend du haut, dorée (la voix de Jésus)
      root.classList.toggle('divine', line.style === 'divine');
      whoEl.textContent = line.who || '';
      textEl.textContent = '';
      choicesEl.innerHTML = '';
      nextEl.hidden = true;
      typing = true;
      let shown = 0;
      timer = setInterval(() => {
        shown++;
        textEl.textContent = line.text.slice(0, shown);
        if (shown % 3 === 0) speak();
        if (shown >= line.text.length) finishTyping();
      }, 24);
    }

    function finishTyping() {
      clearInterval(timer);
      typing = false;
      textEl.textContent = lines[index].text;
      if (isLastLine() && choices.length) {
        choices.forEach((choice) => choicesEl.append(makeButton(choice, () => close(choice.value))));
      } else {
        nextEl.hidden = false;
      }
    }

    function onTap() {
      if (typing) return finishTyping();
      if (isLastLine()) {
        if (!choices.length) {
          sfx.tap();
          close(null);
        }
        return;
      }
      index++;
      sfx.tap();
      showLine();
    }

    function close(value) {
      clearInterval(timer);
      root.removeEventListener('pointerdown', onTap);
      root.hidden = true;
      root.classList.remove('divine');
      dialogOpen = false;
      resolve(value);
    }

    dialogOpen = true;
    root.hidden = false;
    root.addEventListener('pointerdown', onTap);
    showLine();
  });
}

// ---------- Question avec réponse au clavier ----------

export function askText({ who, text, placeholder = '', maxLength = 24 }) {
  return new Promise((resolve) => {
    const root = $('#dialog');
    root.querySelector('.dialog-who').textContent = who;
    root.querySelector('.dialog-text').textContent = text;
    root.querySelector('.dialog-next').hidden = true;
    const choicesEl = root.querySelector('.dialog-choices');
    choicesEl.innerHTML = '';

    const form = document.createElement('form');
    form.className = 'dialog-form';
    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = placeholder;
    input.autocomplete = 'off';
    input.maxLength = maxLength;
    const button = makeButton({ label: 'Valider', primary: true }, () => form.requestSubmit());
    button.type = 'submit';
    form.append(input, button);
    choicesEl.append(form);

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!input.value.trim()) {
        input.focus();
        return;
      }
      root.hidden = true;
      dialogOpen = false;
      resolve(input.value);
    });

    dialogOpen = true;
    root.hidden = false;
    input.focus();
  });
}

// ---------- Écran plein (titre, résultats, fin) ----------
// body est du HTML déjà échappé par l'appelant.

let closeCurrentScreen = null;

export function showScreen({ title, body = '', buttons = [], className = '' }) {
  return new Promise((resolve) => {
    const root = $('#screen');
    closeCurrentScreen = (value) => {
      root.hidden = true;
      resolve(value);
    };
    root.className = className;
    root.querySelector('.screen-title').textContent = title;
    root.querySelector('.screen-body').innerHTML = body;
    const buttonsEl = root.querySelector('.screen-buttons');
    buttonsEl.innerHTML = '';
    buttons.forEach((button) => {
      buttonsEl.append(makeButton(button, () => closeCurrentScreen(button.value)));
    });
    root.hidden = false;
  });
}

// Ferme l'écran affiché comme si on avait choisi « value ».
export function closeScreen(value) {
  if (closeCurrentScreen) closeCurrentScreen(value);
}

export async function confirmNewGame() {
  const choice = await showScreen({
    title: 'Nouvelle partie ?',
    body: 'Les bodycounts repartent à zéro et la grille se referme.\n<strong>Tes records sont gardés.</strong>',
    buttons: [
      { label: 'Recommencer', value: true, primary: true },
      { label: 'Annuler', value: false },
    ],
  });
  return choice;
}

export function hideScreen() {
  $('#screen').hidden = true;
}

// ---------- Texte qui saute au centre ----------

export function pop(text, kind = '') {
  const item = document.createElement('div');
  item.className = 'pop-item ' + kind;
  item.textContent = text;
  const root = $('#pop');
  root.innerHTML = '';
  root.append(item);
  item.addEventListener('animationend', () => item.remove());
}

// ---------- Pluie de cœurs ----------

const HEART_SVG = '<svg viewBox="0 0 7 6" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" fill="COLOR">'
  + '<rect x="1" y="0" width="2" height="1"/><rect x="4" y="0" width="2" height="1"/>'
  + '<rect x="0" y="1" width="7" height="2"/><rect x="1" y="3" width="5" height="1"/>'
  + '<rect x="2" y="4" width="3" height="1"/><rect x="3" y="5" width="1" height="1"/></svg>';
const HEART_COLORS = ['#ff5a7a', '#e94f64', '#ff8fab', '#ffc2d1'];
let heartTimer = null;

function spawnHeart() {
  const heart = document.createElement('div');
  heart.className = 'heart';
  heart.innerHTML = HEART_SVG.replace('COLOR', HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)]);
  const size = 16 + Math.random() * 26;
  heart.style.width = `${size}px`;
  heart.style.left = `${Math.random() * 100}%`;
  heart.style.animationDuration = `${2.6 + Math.random() * 2.2}s`;
  heart.style.setProperty('--sway', `${(Math.random() - 0.5) * 80}px`);
  heart.style.setProperty('--spin', `${(Math.random() - 0.5) * 40}deg`);
  heart.addEventListener('animationend', () => heart.remove());
  $('#hearts').append(heart);
}

export function startHeartRain() {
  stopHeartRain();
  for (let i = 0; i < 14; i++) setTimeout(spawnHeart, i * 40);
  heartTimer = setInterval(spawnHeart, 110);
}

export function stopHeartRain() {
  clearInterval(heartTimer);
  heartTimer = null;
}

// ---------- Nom du pote (écran d'intro) ----------

export function showVersus(name, place) {
  const root = $('#vs');
  root.querySelector('.vs-name').textContent = name;
  root.querySelector('.vs-place').textContent = place;
  root.hidden = false;
}

export function hideVersus() {
  $('#vs').hidden = true;
}

// ---------- Tampon et bulles ----------

export function showStamp(text) {
  const stamp = $('#stamp');
  stamp.textContent = text;
  stamp.hidden = false;
}

export function hideStamp() {
  $('#stamp').hidden = true;
}

// x, y en coordonnées du jeu (canvas). La bulle disparaît toute seule.
export function showBubble(text, x, y, duration = 2500) {
  const canvas = document.getElementById('game');
  const rect = canvas.getBoundingClientRect();
  const appRect = document.getElementById('app').getBoundingClientRect();
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = text;
  bubble.style.left = `${rect.left - appRect.left + (x / canvas.width) * rect.width}px`;
  bubble.style.top = `${rect.top - appRect.top + (y / canvas.height) * rect.height}px`;
  $('#bubbles').append(bubble);
  setTimeout(() => bubble.remove(), duration);
}

// ---------- Cadeau ----------

export function showPrize(title, subtitle) {
  const root = $('#prize');
  root.querySelector('.prize-title').textContent = title;
  root.querySelector('.prize-subtitle').textContent = subtitle;
  root.hidden = false;
}

export function hidePrize() {
  $('#prize').hidden = true;
}

// ---------- HUD ----------

let backHandler = null;

$('#hud-back').addEventListener('click', () => {
  sfx.tap();
  if (backHandler) backHandler();
});

export function showHud({ title = '', info = '', onBack = null }) {
  $('#hud').hidden = false;
  $('#hud-trophies').hidden = true;
  $('#hud-money').hidden = true;
  $('#hud-title').textContent = title;
  $('#hud-info').textContent = info;
  $('#hud-back').hidden = !onBack;
  $('#hud-music').hidden = !musicHandler;
  backHandler = onBack;
}

// Porte-monnaie de Sam (sur la carte), caché quand il est vide. Petit rebond quand le montant change.
let shownMoney = null;
export function setMoney(amount, label) {
  const root = $('#hud-money');
  root.hidden = amount <= 0;
  root.textContent = `💶 ${label}`;
  if (shownMoney !== null && amount !== shownMoney && amount > 0) {
    root.classList.remove('gain');
    void root.offsetWidth; // relance l'animation
    root.classList.add('gain');
  }
  shownMoney = amount;
}

// Gros gain d'argent : caisse enregistreuse, billets qui pleuvent, « +100 € » qui file
// vers le porte-monnaie, puis le compteur qui monte cran par cran.
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function celebrateMoney(from, to, format) {
  const overlay = document.createElement('div');
  overlay.className = 'money-burst';
  const gain = document.createElement('div');
  gain.className = 'money-gain-text';
  gain.textContent = `+${format(to - from)}`;
  overlay.append(gain);
  // Billets qui tombent du haut, pièces qui jaillissent du centre
  for (let i = 0; i < 16; i++) {
    const bill = document.createElement('span');
    bill.className = 'money-bill';
    bill.textContent = '💶';
    bill.style.left = `${4 + Math.random() * 88}%`;
    bill.style.animationDelay = `${Math.random() * 0.7}s`;
    bill.style.setProperty('--spin', `${(Math.random() - 0.5) * 720}deg`);
    bill.style.setProperty('--drift', `${(Math.random() - 0.5) * 80}px`);
    overlay.append(bill);
  }
  for (let i = 0; i < 12; i++) {
    const coin = document.createElement('span');
    coin.className = 'money-coin';
    coin.textContent = '🪙';
    const angle = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
    const distance = 90 + Math.random() * 70;
    coin.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
    coin.style.setProperty('--dy', `${Math.sin(angle) * distance}px`);
    overlay.append(coin);
  }
  $('#app').append(overlay);
  playSound('cashRegister', sfx.cashRegister);

  // Le « +100 € » s'envole vers le porte-monnaie
  await wait(950);
  const wallet = $('#hud-money');
  wallet.textContent = `💶 ${format(from)}`;
  wallet.hidden = false;
  const walletBox = wallet.getBoundingClientRect();
  const gainBox = gain.getBoundingClientRect();
  gain.style.setProperty('--fly-x', `${walletBox.left + walletBox.width / 2 - (gainBox.left + gainBox.width / 2)}px`);
  gain.style.setProperty('--fly-y', `${walletBox.top + walletBox.height / 2 - (gainBox.top + gainBox.height / 2)}px`);
  gain.classList.add('flying');
  await wait(420);

  // Le compteur monte, de plus en plus lentement, un tic à chaque cran
  wallet.classList.add('counting');
  const steps = 20;
  let shown = from;
  for (let step = 1; step <= steps; step++) {
    const progress = step / steps;
    const eased = 1 - Math.pow(1 - progress, 2);
    const value = Math.round(from + (to - from) * eased);
    if (value !== shown) {
      shown = value;
      wallet.textContent = `💶 ${format(value)}`;
      sfx.coinTick(progress);
    }
    await wait(28 + progress * 70);
  }
  wallet.classList.remove('counting');
  wallet.classList.remove('gain');
  void wallet.offsetWidth;
  wallet.classList.add('gain');
  sfx.select();
  shownMoney = to;

  overlay.classList.add('leaving');
  await wait(500);
  overlay.remove();
}

// Dépense : la caisse encaisse, « -100 € » s'échappe du porte-monnaie et le compteur redescend.
export async function spendMoney(from, to, format) {
  const wallet = $('#hud-money');
  playSound('cashRegister', sfx.cashRegister);
  if (wallet.hidden) return;
  const spent = document.createElement('div');
  spent.className = 'money-spent-text';
  spent.textContent = `-${format(from - to)}`;
  const box = wallet.getBoundingClientRect();
  spent.style.left = `${box.left + box.width / 2}px`;
  spent.style.top = `${box.bottom}px`;
  $('#app').append(spent);
  wallet.classList.add('spending');
  const steps = 14;
  for (let step = 1; step <= steps; step++) {
    const progress = step / steps;
    const value = Math.round(from + (to - from) * progress);
    wallet.textContent = `💶 ${format(value)}`;
    sfx.coinTick(1 - progress);
    await wait(45);
  }
  wallet.classList.remove('spending');
  shownMoney = to;
  await wait(350);
  if (to <= 0) wallet.hidden = true;
  setTimeout(() => spent.remove(), 900);
}

export function setHudInfo(text) {
  $('#hud-info').textContent = text;
}

// Bouton ♪ (sur la carte) : coupe ou remet la musique
let musicHandler = null;
$('#hud-music').addEventListener('click', () => {
  sfx.tap();
  if (musicHandler) musicHandler();
});

// À appeler une fois au démarrage : le bouton apparaît ensuite avec le HUD, partout.
export function setupMusicButton(muted, onToggle) {
  const button = $('#hud-music');
  button.classList.toggle('off', muted);
  musicHandler = () => {
    muted = !muted;
    button.classList.toggle('off', muted);
    onToggle(muted);
  };
}

export function hideHud() {
  $('#hud').hidden = true;
  backHandler = null;
}

// ---------- Gros bouton d'action ----------

let actionHandler = null;

$('#action-btn').addEventListener('pointerdown', (event) => {
  event.preventDefault();
  if (actionHandler) actionHandler();
});

export function showAction(label, onPress) {
  const button = $('#action-btn');
  button.textContent = label;
  button.hidden = false;
  actionHandler = onPress;
}

// Bouton qu'on maintient : onChange(true) à l'appui, onChange(false) au relâchement.
export function showHoldAction(label, onChange) {
  const button = $('#action-btn');
  button.textContent = label;
  button.hidden = false;
  actionHandler = () => onChange(true);
  const release = () => onChange(false);
  button.onpointerup = release;
  button.onpointercancel = release;
  button.onpointerleave = release;
}

export function hideAction() {
  const button = $('#action-btn');
  button.onpointerup = null;
  button.onpointercancel = null;
  button.onpointerleave = null;
  $('#action-btn').hidden = true;
  actionHandler = null;
}

// ---------- Hauts faits ----------

// Sous le compteur : un médaillon doré par haut fait, qu'on touche pour lire sa description.
// items : [{ key, icon, title, onTap }]. Les nouveaux (pas encore affichés) arrivent avec une petite animation.
const shownTrophies = new Set();

// items : les hauts faits obtenus. counter : { text, onTap } pour le compteur « 2/4 ».
export function setTrophies(items, counter = null) {
  const root = $('#hud-trophies');
  root.innerHTML = '';
  if (counter) {
    const count = document.createElement('button');
    count.type = 'button';
    count.className = 'trophy-count';
    count.textContent = counter.text;
    count.addEventListener('click', (event) => {
      event.stopPropagation();
      sfx.tap();
      counter.onTap();
    });
    root.append(count);
  }
  for (const item of items) {
    const badge = document.createElement('button');
    badge.type = 'button';
    badge.className = 'trophy-badge';
    if (shownTrophies.size && !shownTrophies.has(item.key)) badge.classList.add('new');
    badge.textContent = item.icon;
    badge.setAttribute('aria-label', item.title);
    badge.addEventListener('click', (event) => {
      event.stopPropagation();
      sfx.tap();
      item.onTap();
    });
    root.append(badge);
  }
  items.forEach((item) => shownTrophies.add(item.key));
  root.hidden = items.length === 0 && !counter;
}

// Bandeau « Haut fait débloqué » qui monte du bas, puis repart tout seul (ou au toucher).
export function showAchievement({ icon, title, text }) {
  const root = $('#achievement');
  root.querySelector('.achievement-icon').textContent = icon;
  root.querySelector('.achievement-title').textContent = title;
  root.querySelector('.achievement-text').textContent = text;
  root.classList.remove('leaving');
  root.hidden = false;
  playSound('trophy', sfx.win);
  return new Promise((resolve) => {
    let closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      root.classList.add('leaving');
      setTimeout(() => {
        root.hidden = true;
        root.classList.remove('leaving');
        resolve();
      }, 300);
    };
    root.onclick = (event) => {
      event.stopPropagation();
      close();
    };
    setTimeout(close, 5500);
  });
}
