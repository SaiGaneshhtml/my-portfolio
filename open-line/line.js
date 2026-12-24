import { createRoom } from './room.js';

/** Opens a line to the server and keeps it open. If the line drops, it tries again, waiting a little longer each time. */
export function connect({ onMessage, onState }) {
  let socket, timer, tries = 0, stopped = false, everOpen = false;
  const address = () => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;

  function open() {
    try { socket = new WebSocket(address()); } catch { stopped = true; return setTimeout(onState, 0, 'none'); }
    socket.onopen = () => { tries = 0; everOpen = true; onState('open'); };
    socket.onmessage = e => { try { onMessage(JSON.parse(e.data)); } catch { /* not for us */ } };
    socket.onclose = () => {
      if (stopped) return;
      if (!everOpen) { stopped = true; return onState('none'); }
      onState('waiting');
      timer = setTimeout(open, Math.min(8000, 500 * 2 ** tries++));
    };
  }
  open();
  return {
    send: data => { if (socket.readyState === WebSocket.OPEN) { socket.send(JSON.stringify(data)); return true; } return false; },
    close: () => { stopped = true; clearTimeout(timer); socket.close(); }
  };
}

const FRIENDS = [{ name: 'Meera', color: 1, shape: 2 }, { name: 'Tomás', color: 0, shape: 4 }, { name: 'Ada', color: 2, shape: 5 }, { name: 'Kofi', color: 3, shape: 1 }];
const TALK = [
  [0, 'Has anyone tried the new biryani place?'], [2, 'Yes! Go before eight, it fills up fast'], [1, 'Saving me a seat?'], [3, 'I can be there by 7:30'], [0, 'Table for four then 🎉'],
  [2, 'Did you see how quick these messages are?'], [3, 'They land before I finish blinking'], [1, 'That is the open line doing its job'], [0, 'Sending photos later!'], [2, 'Bring the board game 🎲']
];
const REPLIES = ['Hey {name}, good to see you!', 'Ha, love that', 'Same here', 'Tell us more, {name}', 'I was just thinking that', 'Count me in 🙌'];

/** The practice room: the real room code running in the page, with four scripted friends. No server needed. */
export function practice({ onMessage, onState }) {
  const room = createRoom();
  const later = (fn, ms) => setTimeout(fn, ms);
  const me = { send: text => later(() => onMessage(JSON.parse(text)), 90) };
  let myName = '';
  room.enter(me);
  const friends = FRIENDS.map(f => { const line = { send() {} }; room.enter(line); room.receive(line, JSON.stringify({ type: 'join', ...f })); return line; });
  const say = (i, text) => {
    room.receive(friends[i], JSON.stringify({ type: 'typing', on: true }));
    later(() => { room.receive(friends[i], JSON.stringify({ type: 'typing', on: false })); room.receive(friends[i], JSON.stringify({ type: 'say', text })); }, 900 + text.length * 14);
  };
  let turn = 0, replies = 0, quietUntil = 0;
  const loop = setInterval(() => { if (Date.now() < quietUntil || document.hidden) return; const [who, text] = TALK[turn++ % TALK.length]; say(who, text); }, 3600);
  later(() => onState('open'), 0);
  return {
    send(data) {
      room.receive(me, JSON.stringify(data));
      if (data.type === 'join') { myName = data.name; later(() => say(0, REPLIES[0].replace('{name}', myName)), 700); quietUntil = Date.now() + 4500; }
      if (data.type === 'say') { replies++; quietUntil = Date.now() + 5000; later(() => say(replies % 4, REPLIES[1 + (replies % (REPLIES.length - 1))].replace('{name}', myName)), 900); }
      return true;
    },
    close: () => clearInterval(loop)
  };
}
