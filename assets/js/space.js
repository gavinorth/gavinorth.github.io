const clock = document.querySelector("#local-time");
const localFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Makassar", hour: "2-digit", minute: "2-digit", second: "2-digit"
});
function tick() {
  clock.textContent = localFormat.format(new Date()) + " WITA";
}
tick();
setInterval(tick, 1000);

const song = document.querySelector("#song");
const player = document.querySelector(".deck audio");
const track = document.querySelector("#track");
document.querySelector("#choose").onclick = () => song.click();
song.onchange = () => {
  const file = song.files[0];
  if (!file) return;
  player.pause();
  if (player.src) URL.revokeObjectURL(player.src);
  player.src = URL.createObjectURL(file);
  track.textContent = file.name;
  player.hidden = false;
  player.play().catch(() => {
    if (player.error) track.textContent = "Try another audio format.";
  });
};
player.onplaying = () => player.parentElement.classList.add("playing");
player.onpause = player.onended = player.onerror = () => player.parentElement.classList.remove("playing");

async function showActivity() {
  const response = await fetch("https://api.github.com/users/Gavinns/events/public?per_page=100", {
    credentials: "omit", referrerPolicy: "no-referrer"
  });
  if (!response.ok) return;
  const events = await response.json();
  const days = Array(14).fill(0);
  const now = Date.now();
  for (const event of events) {
    const age = Math.floor((now - Date.parse(event.created_at)) / 86400000);
    if (age >= 0 && age < days.length) days[13-age]++;
  }
  const peak = Math.max(...days);
  if (!peak) return;
  const chart = document.createElement("div");
  chart.className = "activity";
  chart.setAttribute("aria-hidden", "true");
  days.forEach(count => {
    const bar = document.createElement("i");
    bar.style.height = count / peak * 100 + "%";
    if (!count) bar.style.opacity = ".2";
    chart.append(bar);
  });
  const summary = document.querySelector("#events");
  const active = days.filter(Boolean).length;
  summary.textContent = active + " active " + (active === 1 ? "day" : "days") + " in the last 14 days";
  summary.before(chart);
}
// Keep the profile link when offline or rate limited.
showActivity().catch(() => {});

// Only show the public Spotify track, never other Discord activity.
const spotify = document.querySelector(".spotify");
const spotifyLink = spotify.querySelector("a");
const spotifyState = document.querySelector("#spotify-state");
let presenceTimer;
let request;
async function refreshSpotify() {
  clearTimeout(presenceTimer);
  request?.abort();
  if (document.hidden) return;
  const current = request = new AbortController();
  const timeout = setTimeout(() => current.abort(), 9000);
  let delay = 20000;
  try {
    const result = await fetch("https://api.lanyard.rest/v1/users/1283724410909626400", {
      signal: current.signal, credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store"
    });
    if (!result.ok) throw new Error();
    const { data } = await result.json();
    if (request !== current) return;
    const item = data.listening_to_spotify && data.spotify;
    if (item && /^[a-zA-Z0-9]{22}$/.test(item.track_id)) {
      spotifyLink.href = "https://open.spotify.com/track/" + item.track_id;
      spotifyLink.textContent = item.song + " — " + item.artist + " ↗";
      spotifyLink.hidden = false;
      spotifyState.hidden = true;
      return;
    }
    spotifyState.textContent = "Nothing playing right now";
  } catch {
    if (request !== current) return;
    delay = 60000;
    spotifyState.textContent = "Activity unavailable";
  } finally {
    clearTimeout(timeout);
    if (request === current && !document.hidden) presenceTimer = setTimeout(refreshSpotify, delay);
  }
  spotifyLink.hidden = true;
  spotifyState.hidden = false;
}
document.addEventListener("visibilitychange", refreshSpotify);
refreshSpotify();
