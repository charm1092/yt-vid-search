const panel = document.createElement("div");
const shadow = panel.attachShadow({ mode: "open" });
const styles = document.createElement("style");
styles.textContent = `
  :host {
    all: initial;
    position: fixed;
    right: 16px;
    bottom: 16px;
    z-index: 10000;
    width: min(380px, calc(100vw - 16px));
    color-scheme: dark;
    color: #ededef;
    font: 14px/1.45 Inter, system-ui, sans-serif;
  }
  :host([data-collapsed]) { width: min(255px, calc(100vw - 16px)); }
  .panel {
    background: #202124;
    border: 1px solid #484a50;
    border-radius: 14px;
    box-shadow: 0 12px 36px rgb(0 0 0 / 35%);
    overflow: hidden;
  }
  header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 9px 12px;
    background: #2b2c30;
    cursor: grab;
    touch-action: none;
    user-select: none;
  }
  header:active { cursor: grabbing; }
  .grip { color: #a2a4ad; font-size: 18px; line-height: 1; }
  .title { flex: 1; font-weight: 650; }
  button, input { font: inherit; border-radius: 7px; }
  button { cursor: pointer; }
  button:disabled { opacity: .55; cursor: wait; }
  button:focus-visible, input:focus-visible {
    outline: 2px solid #b9c4d7;
    outline-offset: 2px;
  }
  .toggle, .timecode, .explain-button {
    border: 1px solid #555862;
    background: #33353b;
    color: #eceef3;
    padding: 3px 8px;
    font-size: 12px;
  }
  .toggle:hover, .timecode:hover, .explain-button:hover:not(:disabled) { background: #444751; }
  .explain-button { display: block; margin-top: 7px; }
  .explanation { margin: 8px 0 0; color: #d5d9e2; white-space: pre-wrap; }
  .explanation[hidden] { display: none; }
  .explanation[data-error] { color: #f0b8b8; }
  form { padding: 12px; border-top: 1px solid #3c3e44; }
  form[hidden] { display: none; }
  .search-row { display: flex; gap: 8px; }
  input {
    flex: 1;
    min-width: 0;
    padding: 7px 9px;
    color: inherit;
    background: #17181b;
    border: 1px solid #555862;
  }
  .search-button {
    padding: 7px 12px;
    background: #e1e3e8;
    color: #212226;
    border: 0;
    font-weight: 650;
  }
  .search-button:hover:not(:disabled) { background: #f4f4f6; }
  [role="status"] { margin-top: 8px; color: #bbbfc9; font-size: 12px; }
  [role="status"]:empty { display: none; }
  ul {
    list-style: none;
    padding: 0;
    margin: 0;
    max-height: min(320px, 45vh);
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: start;
    gap: 8px;
    padding: 9px 4px 9px 0;
    overflow-wrap: anywhere;
  }
  li + li { border-top: 1px solid #3c3e44; }
  .timecode { font-variant-numeric: tabular-nums; }
`;

const surface = document.createElement("section");
surface.className = "panel";
surface.setAttribute("aria-label", "Поиск по субтитрам");

const header = document.createElement("header");
header.title = "Перетащить панель";
const grip = document.createElement("span");
grip.className = "grip";
grip.setAttribute("aria-hidden", "true");
grip.textContent = "⠿";
const title = document.createElement("span");
title.className = "title";
title.textContent = "Поиск по видео";

const toggle = document.createElement("button");
toggle.type = "button";
toggle.className = "toggle";
toggle.textContent = "Свернуть";
toggle.setAttribute("aria-expanded", "true");
toggle.setAttribute("aria-controls", "subtitle-search");
header.append(grip, title, toggle);

const form = document.createElement("form");
form.id = "subtitle-search";
const searchRow = document.createElement("div");
searchRow.className = "search-row";

const input = document.createElement("input");
input.type = "search";
input.placeholder = "Поиск по субтитрам";
input.setAttribute("aria-label", "Поиск по субтитрам");
input.required = true;
["keydown", "keyup"].forEach((type) => {
  input.addEventListener(type, (event) => event.stopPropagation());
});

const button = document.createElement("button");
button.type = "submit";
button.textContent = "Найти";
button.className = "search-button";

const status = document.createElement("div");
status.setAttribute("role", "status");

const results = document.createElement("ul");
results.setAttribute("aria-label", "Совпадения в субтитрах");
searchRow.append(input, button);
form.append(searchRow, status, results);
surface.append(header, form);
shadow.append(styles, surface);
document.body.append(panel);

function placePanel(left, top) {
  const { width, height } = panel.getBoundingClientRect();
  const maxLeft = Math.max(0, window.innerWidth - width);
  const maxTop = Math.max(0, window.innerHeight - height);
  panel.style.left = `${Math.max(0, Math.min(left, maxLeft))}px`;
  panel.style.top = `${Math.max(0, Math.min(top, maxTop))}px`;
  panel.style.right = "auto";
  panel.style.bottom = "auto";
}

function fitPanel() {
  if (panel.style.left) {
    const { left, top } = panel.getBoundingClientRect();
    placePanel(left, top);
  }
}

toggle.addEventListener("click", () => {
  form.hidden = !form.hidden;
  panel.toggleAttribute("data-collapsed", form.hidden);
  toggle.textContent = form.hidden ? "Открыть" : "Свернуть";
  toggle.setAttribute("aria-expanded", String(!form.hidden));
  fitPanel();
});

let drag;
header.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || drag || toggle.contains(event.target)) {
    return;
  }

  const { left, top } = panel.getBoundingClientRect();
  drag = {
    pointerID: event.pointerId,
    offsetX: event.clientX - left,
    offsetY: event.clientY - top,
  };
  header.setPointerCapture(event.pointerId);
});

header.addEventListener("pointermove", (event) => {
  if (drag?.pointerID === event.pointerId) {
    placePanel(event.clientX - drag.offsetX, event.clientY - drag.offsetY);
  }
});

header.addEventListener("lostpointercapture", (event) => {
  if (drag?.pointerID === event.pointerId) {
    drag = undefined;
  }
});

window.addEventListener("resize", fitPanel);
new ResizeObserver(fitPanel).observe(surface);

function currentVideoID() {
  const url = new URL(window.location.href);
  return url.pathname === "/watch" ? url.searchParams.get("v") : null;
}

function formatTime(milliseconds) {
  const seconds = Math.floor(milliseconds / 1000);
  const hours = Math.floor(seconds / 3600);
  const minutes = String(Math.floor(seconds / 60) % 60).padStart(2, "0");
  const rest = String(seconds % 60).padStart(2, "0");
  const minutesAndSeconds = `${minutes}:${rest}`;
  return hours > 0 ? `${hours}:${minutesAndSeconds}` : minutesAndSeconds;
}

function showMatches(matches, videoID, query) {
  for (const match of matches) {
    const row = document.createElement("li");

    const timecode = document.createElement("button");
    timecode.type = "button";
    timecode.textContent = formatTime(match.Start);
    timecode.title = "Перемотать к совпадению";
    timecode.className = "timecode";
    timecode.addEventListener("click", () => {
      if (currentVideoID() !== videoID) {
        results.replaceChildren();
        status.textContent = "Видео сменилось. Запусти поиск снова.";
        return;
      }

      const player = document.querySelector("#movie_player video");
      if (!player || player.readyState === 0) {
        status.textContent = "Подожди, пока видео загрузится.";
        return;
      }

      player.currentTime = match.Start / 1000;
    });

    const text = document.createElement("span");
    text.textContent = match.Text;

    const content = document.createElement("div");
    const explainButton = document.createElement("button");
    explainButton.type = "button";
    explainButton.className = "explain-button";
    explainButton.textContent = "Пояснить";
    explainButton.setAttribute("aria-expanded", "false");
    const explanation = document.createElement("p");
    explanation.className = "explanation";
    explanation.setAttribute("role", "status");
    explanation.hidden = true;
    let explanationText = "";

    explainButton.addEventListener("click", () => {
      if (currentVideoID() !== videoID) {
        results.replaceChildren();
        status.textContent = "Видео сменилось. Запусти поиск снова.";
        return;
      }
      if (explainButton.disabled) {
        return;
      }
      if (explanationText) {
        explanation.hidden = !explanation.hidden;
        explainButton.textContent = explanation.hidden ? "Показать пояснение" : "Скрыть пояснение";
        explainButton.setAttribute("aria-expanded", String(!explanation.hidden));
        return;
      }

      explainButton.disabled = true;
      explainButton.textContent = "Готовлю…";
      explainButton.setAttribute("aria-expanded", "true");
      explanation.hidden = false;
      explanation.removeAttribute("data-error");
      explanation.textContent = "Модель готовит пояснение…";
      chrome.runtime.sendMessage(
        { type: "explain", videoID, query, startMs: match.Start },
        (reply) => {
          const error = chrome.runtime.lastError?.message || reply?.error;
          explainButton.disabled = false;
          if (!results.contains(row)) {
            return;
          }
          if (currentVideoID() !== videoID) {
            results.replaceChildren();
            status.textContent = "Видео сменилось. Запусти поиск снова.";
            return;
          }
          if (error || typeof reply?.explanation !== "string" || !reply.explanation.trim()) {
            explanation.textContent = error || "Не удалось получить пояснение. Попробуй снова.";
            explanation.setAttribute("data-error", "");
            explainButton.textContent = "Повторить";
            return;
          }

          explanationText = reply.explanation.trim();
          explanation.textContent = explanationText;
          explainButton.textContent = "Скрыть пояснение";
        }
      );
    });

    content.append(text, explainButton, explanation);
    row.append(timecode, content);
    results.append(row);
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = input.value.trim();
  if (!query || button.disabled) {
    return;
  }

  results.replaceChildren();
  const videoID = currentVideoID();
  if (!videoID) {
    status.textContent = "Сначала открой видео.";
    return;
  }

  button.disabled = true;
  status.textContent = "Ищу…";
  chrome.runtime.sendMessage(
    { type: "search", videoID, query },
    (reply) => {
      button.disabled = false;
      const error = chrome.runtime.lastError?.message || reply?.error;
      if (currentVideoID() !== videoID) {
        status.textContent = "Видео сменилось. Запусти поиск снова.";
        return;
      }
      if (error || !reply) {
        status.textContent = "Ошибка поиска. Подробности в консоли.";
        console.error("Ошибка поиска:", error || "Нет ответа от расширения");
        return;
      }

      const matches = reply.matches ?? [];
      const count = matches.length;
      status.textContent = count ? `Совпадений: ${count}` : "Ничего не найдено.";
      showMatches(matches, videoID, query);
    }
  );
});
