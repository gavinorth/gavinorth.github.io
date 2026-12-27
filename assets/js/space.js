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
