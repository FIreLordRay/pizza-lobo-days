// Opening hours in minutes after midnight, Chicago time. 25 * 60 = 1am the next day.
// shortcut: no holiday hours, add a list of closed dates before this goes live.
const LOCATIONS = {
  ls: { name: 'Logan Square', tel: '312-265-1745', open: 12 * 60, slices: 23 * 60, close: 24 * 60, paused: { days: [5, 6], from: 17 * 60 } },
  av: { name: 'Andersonville', tel: '312-548-9576', open: 12 * 60, slices: 23 * 60, close: 24 * 60, paused: { days: [5, 6], from: 17 * 60 } },
  wl: { name: 'West Loop', tel: '312-895-3033', open: 11 * 60, slices: 24 * 60, close: 25 * 60, paused: { days: [4, 5, 6], from: 16 * 60 } },
};

const clock = (m) => {
  const h = Math.floor(m / 60) % 24;
  return h === 0 ? 'midnight' : h === 12 ? 'noon' : `${h % 12}${h < 12 ? 'am' : 'pm'}`;
};

function chicagoTime(date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
      .formatToParts(date).map((x) => [x.type, x.value]));
  return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), minutes: p.hour * 60 + +p.minute };
}

function statusFor(loc, date) {
  let { day, minutes } = chicagoTime(date);
  // Just after midnight still belongs to last night's shift.
  if (minutes < loc.close - 24 * 60) { minutes += 24 * 60; day = (day + 6) % 7; }
  if (minutes < loc.open || minutes >= loc.close) {
    return { state: 'closed', text: `Closed. Opens at ${clock(loc.open)}`, onlinePaused: false };
  }
  const slicesOnly = minutes >= loc.slices;
  return {
    state: slicesOnly ? 'slices' : 'open',
    text: `${slicesOnly ? 'Slices only' : 'Open'} until ${clock(loc.close)}`,
    onlinePaused: loc.paused.days.includes(day) && minutes >= loc.paused.from,
  };
}

if (typeof module !== 'undefined') module.exports = { LOCATIONS, statusFor, chicagoTime };
