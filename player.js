"use strict";

const dock = document.querySelector(".player");
const audio = dock.querySelector("audio");
const nowPlaying = dock.querySelector("strong");
const fallback = dock.querySelector("a");
let source = "";
let showName = "";

function syncButtons() {
  for (const button of document.querySelectorAll(".play")) {
    const playing = button.dataset.stream === source && !audio.paused && !audio.error;
    const row = button.closest("article");
    button.classList.toggle("playing", playing);
    button.setAttribute("aria-label", (playing ? "暫停 " : "播放 ") + row.querySelector(".listen").firstChild.textContent.trim());
  }
}

function showFallback() {
  if (!source) return;
  nowPlaying.textContent = "無法播放，請至 Firstory 收聽";
  syncButtons();
}

audio.addEventListener("error", showFallback);
for (const event of ["play", "pause", "ended"]) audio.addEventListener(event, syncButtons);
document.querySelector("#results")?.addEventListener("resultsrendered", syncButtons);
for (const button of document.querySelectorAll(".play[hidden]")) button.hidden = false;

document.addEventListener("click", event => {
  const button = event.target.closest(".play");
  if (!button) return;
  const stream = button.dataset.stream;
  if (source === stream && !audio.paused) {
    audio.pause();
    return;
  }
  if (source !== stream || audio.error) {
    const episode = button.closest("article");
    const link = episode.querySelector(".listen");
    audio.pause();
    source = stream;
    audio.src = stream;
    showName = episode.querySelector(".meta a, .result-info span").textContent;
    dock.querySelector("img").src = episode.querySelector("img").src;
    fallback.href = link.href;
    fallback.textContent = link.firstChild.textContent.trim() + " ↗";
    dock.hidden = false;
    document.body.classList.add("listening");
  }
  nowPlaying.textContent = showName;
  audio.play().catch(error => {
    if (source === stream && error.name !== "AbortError") showFallback();
  });
});

dock.querySelector("button").addEventListener("click", () => {
  const active = Array.from(document.querySelectorAll(".play")).find(button => button.dataset.stream === source);
  source = "";
  audio.pause();
  syncButtons();
  audio.removeAttribute("src");
  audio.load();
  dock.hidden = true;
  document.body.classList.remove("listening");
  (active || document.querySelector("input[type=search]") || document.querySelector("main")).focus({preventScroll: true});
});
