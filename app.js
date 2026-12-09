(() => {
  const content = window.LOVE_CONTENT;
  const $ = (selector) => document.querySelector(selector);
  const today = new Date();
  const letterItems = [
    ...(content.weeklyItems || content.weeklyMessages),
    ...content.reserveMessages.map((text) => ({ type: "message", text }))
  ];
  const storedLetterIndex = localStorage.getItem("last-letter-index");
  let previousLetterIndex = storedLetterIndex === null ? -1 : Number(storedLetterIndex);
  const monthNames = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];

  $("#page-title").innerHTML = `Hey ${escapeHTML(content.herName)} <span class="rose">&lt;3</span>`;
  $("#today-label").textContent = `${today.getDate()} ${monthNames[today.getMonth()].toUpperCase()}`;
  $("#signature").innerHTML = `Liefs, ${content.signatureImage ? `<img class="signature-image" src="${escapeAttribute(content.signatureImage)}" alt="Handgeschreven afsluiting">` : `<span class="signature-name">${escapeHTML(content.yourName)}</span>`} <span class="signature-heart">♡</span>`;
  const reasons = content.reasons.slice(0, 100);
  $("#reasons-count").textContent = `${reasons.length} van de 100 redenen`;
  $("#reasons-progress").style.width = `${reasons.length}%`;
  $("#reasons-list").innerHTML = reasons.map((reason, index) => `<li><span class="reason-number">${String(index + 1).padStart(2, "0")}</span><span>${escapeHTML(reason)}</span><span class="reason-heart">♡</span></li>`).join("");

  const keptLetters = content.personalLetters || [];
  $("#kept-letters").innerHTML = keptLetters.map((letter, index) => {
    const paragraphs = letter.text.split(/\n\s*\n/).map((paragraph) => `<p>${escapeHTML(paragraph)}</p>`).join("");
    const label = index === 0 ? "ONZE EERSTE ONTMOETING" : "ONZE PARTY IN LEUVEN";
    return `<article class="kept-letter"><p class="eyebrow">${label}</p><h2>${escapeHTML(letter.title)}</h2><div class="kept-letter-copy">${paragraphs}</div><p class="kept-signature">Liefs, Iris <span>♡</span></p></article>`;
  }).join("");

  const envelope = $("#envelope-button");
  const letterCard = $("#letter-card");
  envelope.addEventListener("click", () => showLetter(true));

  function showLetter(animate) {
    let itemIndex = Math.floor(Math.random() * letterItems.length);
    if (letterItems.length > 1 && itemIndex === previousLetterIndex) {
      itemIndex = (itemIndex + 1 + Math.floor(Math.random() * (letterItems.length - 1))) % letterItems.length;
    }
    previousLetterIndex = itemIndex;
    localStorage.setItem("last-letter-index", String(itemIndex));
    const item = letterItems[itemIndex];
    const isPoem = item.type === "poem";
    const currentDate = new Date();
    $("#letter-date").textContent = `${currentDate.getDate()} ${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    $("#letter-kind").textContent = isPoem ? "EEN GEDICHT VOOR JOU" : "EEN BRIEFJE VAN MIJ";
    $("#letter-title").textContent = item.title || "";
    $("#letter-title").hidden = !item.title;
    $("#letter-message").textContent = item.text;
    $("#letter-message").classList.toggle("poem-text", isPoem);
    const source = $("#letter-source");
    source.textContent = item.author ? `— ${item.author}` : "";
    source.hidden = !item.author;

    envelope.classList.add("opened");
    envelope.setAttribute("aria-label", "Open nog een willekeurig briefje");
    $("#envelope-hint").textContent = "EEN BRIEFJE VAN MIJ";
    $("#envelope-caption").textContent = "Tik voor nog een briefje";
    letterCard.hidden = false;
    if (animate) {
      letterCard.classList.remove("letter-arrive");
      requestAnimationFrame(() => letterCard.classList.add("letter-arrive"));
    }
  }

  // Navigatie tussen de vier schermen.
  document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => goTo(button.dataset.view)));
  document.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => goTo(button.dataset.go)));
  function goTo(name) {
    document.querySelectorAll(".view").forEach((view) => view.classList.toggle("active", view.id === `view-${name}`));
    document.querySelectorAll(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.view === name));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const bucketStorageKey = "our-list-together-v1";
  function readBucketState() {
    try {
      const saved = JSON.parse(localStorage.getItem(bucketStorageKey) || "{}");
      return { completed: Array.isArray(saved.completed) ? saved.completed : [], custom: Array.isArray(saved.custom) ? saved.custom : [] };
    } catch { return { completed: [], custom: [] }; }
  }
  let bucketState = readBucketState();
  const bucketList = $("#bucket-list");
  function renderBucketList() {
    const items = [...content.bucketList, ...bucketState.custom];
    const completed = new Set(bucketState.completed);
    const doneCount = items.filter((item) => completed.has(item.id)).length;
    $("#bucket-count").textContent = `${doneCount} van ${items.length} samen gedaan`;
    $("#bucket-progress-fill").style.width = `${items.length ? doneCount / items.length * 100 : 0}%`;
    bucketList.innerHTML = items.map((item) => `<label class="bucket-item${completed.has(item.id) ? " is-done" : ""}"><input type="checkbox" data-bucket-id="${escapeAttribute(item.id)}"${completed.has(item.id) ? " checked" : ""}><span class="bucket-check" aria-hidden="true">♡</span><span class="bucket-item-copy"><strong>${escapeHTML(item.title)}</strong>${item.description ? `<small>${escapeHTML(item.description)}</small>` : ""}</span></label>`).join("");
  }
  function saveBucketState() { localStorage.setItem(bucketStorageKey, JSON.stringify(bucketState)); }
  renderBucketList();
  bucketList.addEventListener("change", (event) => {
    const checkbox = event.target.closest("input[data-bucket-id]");
    if (!checkbox) return;
    const id = checkbox.dataset.bucketId;
    bucketState.completed = checkbox.checked
      ? [...new Set([...bucketState.completed, id])]
      : bucketState.completed.filter((savedId) => savedId !== id);
    saveBucketState();
    renderBucketList();
  });
  $("#bucket-add-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = $("#bucket-new-idea");
    const title = input.value.trim();
    if (!title) return;
    bucketState.custom.push({ id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, title, description: "Een idee van jou voor ons samen." });
    saveBucketState();
    renderBucketList();
    input.value = "";
    showToast("Op jullie lijstje gezet ♡");
  });

  // Couponvenster.
  const dialog = $("#coupon-dialog");
  function openCoupon(coupon) {
    $("#dialog-coupon-title").textContent = coupon.title;
    $("#dialog-coupon-description").textContent = coupon.description;
    dialog.showModal();
  }
  $("#dialog-close").addEventListener("click", () => dialog.close());
  $("#coupon-done").addEventListener("click", () => { dialog.close(); showToast("Deze coupon staat voor je klaar ♡"); });

  // Coupons tekenen.
  $("#coupon-list").innerHTML = content.coupons.map((coupon, index) => `
    <button class="coupon-ticket" type="button" data-coupon-index="${index}">
      <span class="ticket-flower">✿</span><span class="ticket-copy"><strong>${escapeHTML(coupon.title)}</strong><small>${escapeHTML(coupon.description)}</small></span><span class="ticket-arrow">↗</span>
    </button>`).join("");
  document.querySelectorAll("[data-coupon-index]").forEach((button) => button.addEventListener("click", () => openCoupon(content.coupons[Number(button.dataset.couponIndex)])));

  // Een rustige fotogalerij; tik op een foto om die groter te bekijken.
  $("#memory-grid").innerHTML = content.memories.map((memory, index) => `
    <button class="memory-photo-button" type="button" data-memory-index="${index}" aria-label="Bekijk foto ${index + 1}">
      ${memory.image ? `<img src="${escapeAttribute(memory.image)}" alt="Foto van jullie" loading="lazy">` : `<span class="photo-placeholder">foto ${index + 1}</span>`}
    </button>`).join("");
  const photoDialog = $("#photo-dialog");
  document.querySelectorAll("[data-memory-index]").forEach((button) => button.addEventListener("click", () => {
    const memory = content.memories[Number(button.dataset.memoryIndex)];
    if (!memory.image) return;
    $("#large-photo").src = memory.image;
    photoDialog.showModal();
  }));
  $("#photo-close").addEventListener("click", () => photoDialog.close());

  // Een rustige lijst met nummers uit jullie Spotify-playlist.
  const playlistUrl = "https://open.spotify.com/playlist/7ISgxh0PfGkp2tdIv8n8Ps?si=ca550bb322ef406c&pt=16e1cef4cb1f7fbd3377e1b14be230f1";
  const playlistButton = `<a class="playlist-link" href="${playlistUrl}" target="_blank" rel="noopener noreferrer"><span class="playlist-mark">♫</span><span><strong>Open onze playlist in Spotify</strong><small>Alle 42 liedjes, om samen of alleen te luisteren</small></span><span class="playlist-arrow">↗</span></a>`;
  const songsMarkup = content.songs.map((song, index) => {
    const search = `https://open.spotify.com/search/${encodeURIComponent(`${song.title} ${song.artist}`)}`;
    return `<a class="song-row" href="${search}" target="_blank" rel="noopener noreferrer"><span class="song-number">${String(index + 1).padStart(2, "0")}</span><span class="song-details"><strong>${escapeHTML(song.title)}</strong><small>${escapeHTML(song.artist)}</small></span><span class="song-play" aria-label="Zoek dit liedje in Spotify">↗</span></a>`;
  }).join("");
  $("#song-list").innerHTML = `${playlistButton}<div class="song-rows">${songsMarkup}</div>`;


  let toastTimer;
  function showToast(text) {
    const toast = $("#toast");
    toast.textContent = text;
    toast.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("visible"), 2400);
  }
  function escapeHTML(value) { return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char])); }
  function escapeAttribute(value) { return escapeHTML(value); }
  function getISOWeek(date) {
    const utcDate = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    utcDate.setUTCDate(utcDate.getUTCDate() + 4 - (utcDate.getUTCDay() || 7));
    const yearStart = new Date(Date.UTC(utcDate.getUTCFullYear(), 0, 1));
    const week = Math.ceil((((utcDate - yearStart) / 86400000) + 1) / 7);
    return `${utcDate.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
  }

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(() => {}));
  }
})();
