import { COLORS, FACES, face } from './faces.js';
import { connect, practice } from './line.js';
import { createStage } from './stage.js';

const $ = s => document.querySelector(s);
const stage = createStage($('#stage'));
const list = $('#messages'), form = $('#compose'), input = $('#text'), join = $('#join'), nameBox = $('#name');
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window */ } } };

let line, me = null, myId = 0, people = new Map(), passed = 0, isPractice = false;

/* Day or night in the room, from the visitor's clock */
function light() { const h = new Date().getHours(); document.documentElement.dataset.light = h >= 6 && h < 18 ? 'day' : 'night'; }
light(); setInterval(light, 60_000);

/* ---- Your face ---- */
const mine = { color: Number(store.get('chat_color')) || 0, shape: Number(store.get('chat_shape')) || 0 };
if (store.get('chat_color') === null) { mine.color = Math.floor(Math.random() * FACES.colors); mine.shape = Math.floor(Math.random() * FACES.shapes); }
const drawMine = () => { $('#mine').replaceChildren(face(mine)); document.querySelectorAll('#colors button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === mine.color))); };
COLORS.forEach((c, i) => { const b = document.createElement('button'); b.type = 'button'; b.style.background = c; b.setAttribute('aria-label', `Colour ${i + 1}`); b.onclick = () => { mine.color = i; drawMine(); }; $('#colors').append(b); });
$('#shape').onclick = () => { mine.shape = (mine.shape + 1) % FACES.shapes; drawMine(); };
nameBox.value = store.get('chat_name') ?? '';
drawMine();

/* ---- Showing messages. Text always goes in as text, so nobody can slip code into the page. ---- */
function row(message) {
  const li = document.createElement('li');
  li.className = message.from.id === myId ? 'mine' : '';
  const body = document.createElement('div'), who = document.createElement('b'), text = document.createElement('p'), time = document.createElement('time');
  who.textContent = message.from.id === myId ? 'You' : message.from.name;
  text.textContent = message.text;
  const at = new Date(message.at);
  time.dateTime = at.toISOString();
  time.textContent = at.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  who.append(time);
  body.append(who, text);
  li.append(face(message.from), body);
  return li;
}
function note(text) { const li = document.createElement('li'); li.className = 'note-line'; li.textContent = text; add(li); }
function add(li) {
  const near = list.scrollHeight - list.scrollTop - list.clientHeight < 120;
  list.append(li);
  while (list.children.length > 200) list.firstChild.remove();
  if (near || li.classList.contains('mine')) list.scrollTop = list.scrollHeight;
}
const count = () => { $('#people').textContent = people.size; };

const on = {
  welcome(m) {
    myId = m.you;
    people = new Map(m.people.map(p => [p.id, p]));
    stage.reset(m.people, myId);
    list.replaceChildren(...m.history.map(row));
    list.scrollTop = list.scrollHeight;
    document.body.classList.add('joined');
    count();
    if (matchMedia('(min-width: 60rem)').matches) input.focus(); else scrollTo(0, 0);
  },
  joined({ person }) { if (person.id !== myId) { people.set(person.id, person); note(`${person.name} joined`); } stage.add(person); count(); },
  left({ id, name }) { people.delete(id); stage.remove(id); note(`${name} left`); count(); },
  message(m) { add(row(m)); passed += people.size; $('#passed').textContent = passed.toLocaleString(); stage.message(m); },
  typing({ id, on: yes }) { stage.typing(id, yes); },
  pong({ t }) { const ms = Math.max(0, performance.now() - t); $('#delay').textContent = ms < 10 ? ms.toFixed(1) : Math.round(ms); },
  problem({ text }) { const p = me ? $('#problem') : $('#join-problem'); p.textContent = text; setTimeout(() => { p.textContent = ''; }, 3500); }
};
const receive = m => { if (Object.hasOwn(on, m.type)) on[m.type](m); };

function state(now) {
  document.body.dataset.line = now;
  $('#state').textContent = isPractice ? 'Practice room' : now === 'open' ? 'Line open' : 'Reconnecting';
  if (now === 'none') { isPractice = true; document.body.classList.add('practice'); line = practice({ onMessage: receive, onState: state }); return; }
  if (now === 'open') { if (me) line.send({ type: 'join', ...me }); ping(); }
}
const ping = () => { if (me) line.send({ type: 'ping', t: performance.now() }); };
setInterval(ping, 4000);

join.onsubmit = e => {
  e.preventDefault();
  const name = nameBox.value.trim();
  if (!name) { $('#join-problem').textContent = 'Please type a name first.'; return nameBox.focus(); }
  me = { name, ...mine };
  store.set('chat_name', name); store.set('chat_color', mine.color); store.set('chat_shape', mine.shape);
  if (!line.send({ type: 'join', ...me })) $('#join-problem').textContent = 'Still connecting. You will join as soon as the line opens.';
  setTimeout(ping, 300);
};
let typing = 0;
const stopTyping = () => { if (typing) { clearTimeout(typing); typing = 0; line.send({ type: 'typing', on: false }); } };
input.oninput = () => { if (!typing) line.send({ type: 'typing', on: true }); clearTimeout(typing); typing = setTimeout(stopTyping, 1800); };
form.onsubmit = e => {
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  stopTyping();
  if (line.send({ type: 'say', text })) input.value = ''; else $('#problem').textContent = 'The line is down. Your message is still here, try again in a moment.';
  input.focus();
};
document.querySelectorAll('[data-say]').forEach(b => { b.onclick = () => { input.value = b.dataset.say; form.requestSubmit(); }; });

/* A preview of the room before you join: a few people chatting, so the picture is alive at first sight. */
const guests = [{ id: 1, name: 'Meera', color: 1, shape: 2 }, { id: 2, name: 'Tomás', color: 0, shape: 4 }, { id: 3, name: 'Ada', color: 2, shape: 5 }, { id: 4, name: 'Kofi', color: 3, shape: 1 }, { id: 5, name: 'Lin', color: 5, shape: 0 }];
const chat = ['Hello everyone!', 'Hi! 👋', 'That was fast', 'Everyone got it at once', 'Pick a name and join us'];
stage.reset(guests, 0);
let turn = 0;
const show = () => { if (!me || !document.body.classList.contains('joined')) { stage.message({ from: guests[turn % 5], text: chat[turn % 5] }); turn++; setTimeout(show, 2100); } };
setTimeout(show, 500);

line = connect({ onMessage: receive, onState: state });
