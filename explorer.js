const hub = document.querySelector(".identity-hub");
if (hub && "IntersectionObserver" in window) {
  const hubVisibility = new IntersectionObserver(([entry], observer) => {
    if (entry.intersectionRatio < 0.75) return;
    hub.classList.add("is-tracing");
    observer.disconnect();
  }, { threshold: 0.75 });
  hubVisibility.observe(hub);
} else {
  hub?.classList.add("is-tracing");
}

const demo = document.querySelector(".demo");
const views = [...demo.querySelectorAll("[data-view]")];
const walks = [...demo.querySelectorAll(".walk")];
let view = 0;
let index = 0;
let timer;
const getWalk = () => walks[view];
const articles = () => [...getWalk().querySelectorAll("article")];

function stop() {
  clearInterval(timer);
  timer = undefined;
  demo.classList.remove("playing");
}

function render() {
  const walk = getWalk();
  const steps = articles();
  const step = steps[index];
  const rows = [...walk.querySelectorAll(".exchange")];
  const row = rows[index];
  const actors = [...walk.querySelectorAll(".actor")];
  const ids = actors.map(actor => actor.dataset.actor);
  const color = [row.dataset.from, row.dataset.to].includes("genesis") ? "edge" :
    [row.dataset.from, row.dataset.to].includes("permesi") ? "core" : "client";
  walk.dataset.color = color;
  walks.forEach(item => { item.hidden = item !== walk; });
  views.forEach((button, i) => button.setAttribute("aria-pressed", String(i === view)));
  walk.querySelector("[data-number]").textContent = [index + 1, steps.length].map(n => String(n).padStart(2, "0")).join(" / ");
  walk.querySelector("[data-title]").textContent = step.dataset.heading;
  walk.querySelector("[data-prev]").setAttribute("aria-disabled", String(index === 0));
  walk.querySelector("[data-next]").setAttribute("aria-disabled", String(index === steps.length - 1));
  const play = walk.querySelector("[data-play]");
  play.toggleAttribute("data-playing", Boolean(timer));
  play.querySelector("span").textContent = timer ? "Pause" : index === steps.length - 1 ? "Replay" : "Play";
  rows.forEach((item, i) => {
    item.setAttribute("aria-current", i === index ? "step" : "false");
    const from = ids.indexOf(item.dataset.from);
    const to = ids.indexOf(item.dataset.to);
    const signal = item.querySelector(".signal");
    signal.style.left = (Math.min(from, to) + .5) / ids.length * 100 + "%";
    signal.style.width = Math.abs(from - to) / ids.length * 100 + "%";
    signal.classList.toggle("reverse", from > to);
  });
  for (const actor of actors) {
    const id = actor.dataset.actor;
    actor.dataset.direction = id === row.dataset.from ? "sender" : id === row.dataset.to ? "receiver" : "";
    const replicas = actor.querySelector(".replicas");
    if (replicas) {
      const n = step.dataset.counts.split(" ")[id === "genesis" ? 0 : 1];
      replicas.textContent = n + (n === "1" ? " replica" : " replicas");
    }
  }
  steps.forEach((item, i) => { item.hidden = i !== index; });
}

function select(nextView, nextIndex) {
  stop();
  getWalk().querySelectorAll("details[open]").forEach(item => { item.open = false; });
  view = nextView;
  index = nextIndex;
  render();
}

views.forEach((button, i) => button.addEventListener("click", () => select(i, 0)));
walks.forEach(walk => {
  const rows = [...walk.querySelectorAll(".exchange")];
  rows.forEach((row, i) => row.addEventListener("click", () => select(view, i)));
  walk.querySelectorAll(".actor").forEach(actor => actor.addEventListener("click", () => {
    const id = actor.dataset.actor;
    const matching = rows.map((row, i) => ({ row, i })).filter(({ row }) => row.dataset.from === id || row.dataset.to === id);
    select(view, (matching.find(({ i }) => i > index) ?? matching[0]).i);
  }));
  walk.querySelectorAll("details").forEach(details => details.addEventListener("toggle", () => {
    if (details.open && timer) {
      stop();
      render();
    }
  }));
  walk.querySelector("[data-prev]").addEventListener("click", () => { if (index > 0) select(view, index - 1); });
  walk.querySelector("[data-next]").addEventListener("click", () => { if (index < rows.length - 1) select(view, index + 1); });
  walk.querySelector("[data-play]").addEventListener("click", () => {
    if (timer) {
      stop();
    } else {
      if (index === rows.length - 1) select(view, 0);
      demo.classList.add("playing");
      timer = setInterval(() => {
        index++;
        if (index === rows.length - 1) stop();
        render();
      }, 6500);
    }
    render();
  });
});
demo.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey || !event.target.closest(".controls, .exchange")) return;
  const delta = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!delta) return;
  event.preventDefault();
  select(view, Math.max(0, Math.min(index + delta, articles().length - 1)));
  if (event.target.closest(".exchange")) getWalk().querySelector('[aria-current="step"]').focus();
});
render();

document.querySelectorAll("[data-tabs]").forEach(tabGroup => {
  const tabs = [...tabGroup.querySelectorAll("[role=tab]")];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute("aria-controls")));
  tabGroup.setAttribute("data-tabs-ready", "");

  function activateTab(next, focus = false) {
    tabs.forEach((tab, i) => {
      const selected = i === next;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    panels.forEach((panel, i) => {
      panel.hidden = i !== next;
    });
    if (focus) tabs[next].focus();
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => activateTab(i));
    tab.addEventListener("keydown", event => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        activateTab((i + 1) % tabs.length, true);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        activateTab((i - 1 + tabs.length) % tabs.length, true);
      } else if (event.key === "Home") {
        event.preventDefault();
        activateTab(0, true);
      } else if (event.key === "End") {
        event.preventDefault();
        activateTab(tabs.length - 1, true);
      }
    });
  });
});
