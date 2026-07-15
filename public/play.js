const frame = document.getElementById("player-frame");
const title = document.getElementById("player-title");
const subject = document.getElementById("player-subject");
const stage = document.querySelector(".player-stage");
const fullscreenButton = document.getElementById("fullscreen-button");
const playerBar = document.querySelector(".player-bar");

function syncPlayerHeight() {
  const barHeight = Math.ceil(playerBar.getBoundingClientRect().height);
  document.documentElement.style.setProperty("--player-bar-height", `${barHeight}px`);
}

function gameIdentifier() {
  const parts = window.location.pathname.split("/").filter(Boolean);
  return decodeURIComponent(parts[1] || "");
}

async function loadGame() {
  const identifier = gameIdentifier();
  if (!identifier) {
    title.textContent = "Game not found";
    subject.textContent = "Missing URL";
    return;
  }

  try {
    const response = await fetch(`/api/game/${encodeURIComponent(identifier)}`);
    const game = await response.json();
    if (!response.ok) throw new Error(game.error || "Game not found");
    document.title = `${game.name} / EduGames Player`;
    title.textContent = game.name;
    subject.textContent = `${game.categoryName || game.subject} / ${game.topic || "Game"}`;
    frame.src = game.demo;
  } catch (error) {
    title.textContent = "Game not found";
    subject.textContent = error.message;
  }
}

frame.addEventListener("load", () => {
  stage.classList.add("loaded");
});

fullscreenButton.addEventListener("click", async () => {
  const target = document.querySelector(".player-shell");
  if (!document.fullscreenElement) {
    await target.requestFullscreen?.();
    fullscreenButton.textContent = "Exit full screen";
  } else {
    await document.exitFullscreen?.();
    fullscreenButton.textContent = "Full screen";
  }
});

document.addEventListener("fullscreenchange", () => {
  fullscreenButton.textContent = document.fullscreenElement ? "Exit full screen" : "Full screen";
  syncPlayerHeight();
});

window.addEventListener("resize", syncPlayerHeight, { passive: true });
window.addEventListener("orientationchange", () => setTimeout(syncPlayerHeight, 120), { passive: true });

syncPlayerHeight();
loadGame();
