import { face, COLORS } from './faces.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The picture of the room: everyone sits in a circle around the server, and each message is seen travelling. */
export function createStage(root) {
  const lines = root.querySelector('.lines'), seats = root.querySelector('.seats'), hub = root.querySelector('.hub');
  const people = new Map();
  let myId = 0;

  /** People sit on an oval. The first seat is front and centre, and it is yours. */
  function place() {
    const list = [...people.values()].sort((a, b) => (b.id === myId) - (a.id === myId) || a.id - b.id);
    root.style.setProperty('--seat', list.length > 9 ? 0.62 : list.length > 6 ? 0.8 : 1);
    list.forEach((p, i) => {
      const angle = Math.PI / 2 + (i / list.length) * Math.PI * 2;
      p.x = 50 + Math.cos(angle) * 37;
      p.y = 48 + Math.sin(angle) * 33;
      p.el.style.left = `${p.x}%`;
      p.el.style.top = `${p.y}%`;
      p.line.setAttribute('x1', p.x); p.line.setAttribute('y1', p.y);
      p.el.classList.toggle('me', p.id === myId);
      p.el.classList.toggle('high', p.y < 34);
    });
  }

  function add(person) {
    if (people.has(person.id)) return;
    const el = document.createElement('div');
    el.className = 'seat';
    const name = document.createElement('span');
    name.className = 'who';
    name.textContent = person.name;
    const bubble = document.createElement('p');
    bubble.className = 'bubble';
    el.append(bubble, face(person), name);
    seats.append(el);
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x2', 50); line.setAttribute('y2', 48);
    lines.append(line);
    people.set(person.id, { ...person, el, line, bubble });
    place();
  }

  function fly(from, to, color, ms) {
    const note = document.createElement('i');
    note.className = 'note';
    note.style.background = color;
    root.append(note);
    const at = p => ({ left: `${p.x}%`, top: `${p.y}%` });
    return note.animate([{ ...at(from), transform: 'translate(-50%,-50%) scale(.5)' }, { transform: 'translate(-50%,-50%) scale(1.15) rotate(-8deg)', offset: 0.5 }, { ...at(to), transform: 'translate(-50%,-50%) scale(.6)' }], { duration: calm ? 260 : ms, easing: 'cubic-bezier(.45,0,.3,1)' }).finished.then(() => note.remove(), () => note.remove());
  }

  return {
    reset(list, id) { people.forEach(p => { p.el.remove(); p.line.remove(); }); people.clear(); myId = id; list.forEach(add); place(); },
    add,
    remove(id) {
      const p = people.get(id);
      if (!p) return;
      people.delete(id);
      p.line.remove();
      p.el.classList.add('gone');
      setTimeout(() => p.el.remove(), 350);
      place();
    },
    typing(id, on) { people.get(id)?.el.classList.toggle('typing', on); },
    async message({ from, text }) {
      const p = people.get(from.id);
      if (!p) return;
      const center = { x: 50, y: 48 }, color = COLORS[from.color];
      p.el.classList.remove('typing');
      p.bubble.textContent = text;
      p.el.classList.remove('talk'); void p.el.offsetWidth; p.el.classList.add('talk');
      clearTimeout(p.hush); p.hush = setTimeout(() => p.el.classList.remove('talk'), 3600);
      await fly(p, center, color, 420);
      hub.classList.remove('busy'); void hub.offsetWidth; hub.classList.add('busy');
      await Promise.all([...people.values()].filter(o => o.id !== from.id).map(async o => { await fly(center, o, color, 480); o.el.classList.remove('got'); void o.el.offsetWidth; o.el.classList.add('got'); }));
    }
  };
}
