/**
 * One chat room. It checks everything that comes in, then passes it on to everyone.
 * It knows nothing about networks: a "line" is anything with a send() method, which keeps it easy to test.
 */

export const LIMITS = { name: 20, text: 300, people: 50, burst: 5, perMs: 5000, history: 30 };
export const COLORS = 8;
export const SHAPES = 6;

const clean = (value, max) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const index = (value, count) => (Number.isInteger(value) && value >= 0 && value < count ? value : 0);

export function createRoom({ now = Date.now } = {}) {
  /** line -> person. A line without a name has connected but not joined yet. */
  const people = new Map();
  let history = [];
  let nextId = 1;

  const tell = (line, message) => line.send(JSON.stringify(message));
  const tellAll = message => { const text = JSON.stringify(message); for (const [line, person] of people) if (person.name) line.send(text); };
  const shown = ({ id, name, color, shape }) => ({ id, name, color, shape });
  const present = () => [...people.values()].filter(p => p.name).map(shown);

  const actions = {
    join(line, person, data) {
      if (person.name) return;
      const name = clean(data.name, LIMITS.name);
      if (!name) return tell(line, { type: 'problem', text: 'Please pick a name.' });
      Object.assign(person, { name, color: index(data.color, COLORS), shape: index(data.shape, SHAPES) });
      tell(line, { type: 'welcome', you: person.id, people: present(), history });
      tellAll({ type: 'joined', person: shown(person) });
    },
    say(line, person, data) {
      const text = clean(data.text, LIMITS.text);
      if (!text) return;
      const since = now() - LIMITS.perMs;
      person.sent = person.sent.filter(t => t > since);
      if (person.sent.length >= LIMITS.burst) return tell(line, { type: 'problem', text: 'That was fast. Wait a few seconds.' });
      person.sent.push(now());
      const message = { type: 'message', id: nextId++, from: shown(person), text, at: now() };
      history = [...history, message].slice(-LIMITS.history);
      tellAll(message);
    },
    typing(line, person, data) {
      tellAll({ type: 'typing', id: person.id, on: data.on === true });
    },
    ping(line, person, data) {
      tell(line, { type: 'pong', t: Number(data.t) || 0 });
    }
  };

  return {
    present,
    /** Returns false when the room is full. */
    enter(line) {
      if (people.size >= LIMITS.people) { tell(line, { type: 'problem', text: 'The room is full. Try again later.' }); return false; }
      people.set(line, { id: nextId++, name: '', color: 0, shape: 0, sent: [] });
      return true;
    },
    receive(line, raw) {
      const person = people.get(line);
      if (!person) return;
      let data;
      try { data = JSON.parse(raw); } catch { return; }
      if (!data || !Object.hasOwn(actions, data.type)) return;
      if (!person.name && data.type !== 'join' && data.type !== 'ping') return;
      actions[data.type](line, person, data);
    },
    leave(line) {
      const person = people.get(line);
      people.delete(line);
      if (person?.name) tellAll({ type: 'left', id: person.id, name: person.name });
    }
  };
}
