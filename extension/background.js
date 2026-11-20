async function searchVideo(videoID, query) {
  const url = new URL("http://127.0.0.1:9091/search");
  url.searchParams.set("video_id", videoID);
  url.searchParams.set("q", query);

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Сервер вернул ${response.status}`);
  }

  return await response.json();
}

async function explainMatch(videoID, query, startMs) {
  const response = await fetch("http://127.0.0.1:9091/explain", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ video_id: videoID, q: query, start_ms: startMs }),
    signal: AbortSignal.timeout(90000),
  });

  if (!response.ok) {
    const details = (await response.text()).trim().slice(0, 300);
    throw new Error(details || `Сервер вернул ${response.status}`);
  }

  const explanation = await response.json();
  if (typeof explanation !== "string" || !explanation.trim()) {
    throw new Error("Модель вернула пустое или некорректное пояснение.");
  }
  return explanation.trim();
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  let request;
  if (message.type === "search") {
    request = searchVideo(message.videoID, message.query)
      .then((matches) => ({ matches }));
  } else if (message.type === "explain") {
    request = explainMatch(message.videoID, message.query, message.startMs)
      .then((explanation) => ({ explanation }));
  } else {
    return;
  }

  request
    .then(sendResponse)
    .catch((error) => sendResponse({
      error: error.name === "TimeoutError"
        ? "Модель не ответила за 90 секунд. Попробуй снова."
        : error.message,
    }));

  return true;
});
