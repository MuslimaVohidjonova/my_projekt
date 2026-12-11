(function () {
  const THEME_KEY = "mood_diary_theme";
  const NIGHT_KEY = "mood_diary_night";
  const BOARD_KEY = "mood_diary_board_items";
  const PIN_KEY = "mood_diary_pin_code";
  const ENTRIES_KEY = "mood_diary_entries_v1";
  const PLANS_KEY = "mood_diary_plans_v1";

  let diaryUnlocked = false;

  // 1. Темы оформления
  const themeSelect = document.getElementById("themeSelect");
  const savedTheme = localStorage.getItem(THEME_KEY) || "coquette";
  document.documentElement.setAttribute("data-theme", savedTheme);
  if (themeSelect) {
    themeSelect.value = savedTheme;
    themeSelect.addEventListener("change", function (e) {
      document.documentElement.setAttribute("data-theme", e.target.value);
      localStorage.setItem(THEME_KEY, e.target.value);
    });
  }

  // 2. Ночной черновик
  const nightBtn = document.getElementById("nightDraftBtn");
  function setNightMode(enabled) {
    document.body.classList.toggle("night-mode", enabled);
    localStorage.setItem(NIGHT_KEY, enabled ? "1" : "0");
    if (nightBtn) {
      nightBtn.textContent = enabled ? "🌙 Ночь: вкл" : "🌙 Ночной черновик";
    }
  }
  setNightMode(localStorage.getItem(NIGHT_KEY) === "1");
  if (nightBtn) {
    nightBtn.addEventListener("click", function () {
      setNightMode(!document.body.classList.contains("night-mode"));
    });
  }

  // 3. 10 милых звуков (Web Audio API)
  let audioCtx = null;
  let activeNodes = [];
  let soundTimers = [];

  function stopSound() {
    soundTimers.forEach(function (id) {
      clearInterval(id);
      clearTimeout(id);
    });
    soundTimers = [];
    activeNodes.forEach(function (node) {
      try {
        if (typeof node.stop === "function") node.stop();
        if (typeof node.disconnect === "function") node.disconnect();
      } catch (err) {}
    });
    activeNodes = [];
  }

  async function ensureAudioContext() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioCtx) audioCtx = new AudioContextClass();
    if (audioCtx.state === "suspended") await audioCtx.resume();
    return audioCtx;
  }

  function playNote(ctx, freq, duration, volume, type, delaySec) {
    const startAt = ctx.currentTime + (delaySec || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, startAt);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.linearRampToValueAtTime(volume, startAt + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startAt);
    osc.stop(startAt + duration + 0.04);
    activeNodes.push(osc, gain);
  }

  function createNoise(ctx, seconds) {
    const len = ctx.sampleRate * seconds;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  async function playCuteSound(mode) {
    stopSound();
    if (!mode || mode === "off") return;
    const ctx = await ensureAudioContext();
    if (!ctx) return;

    if (mode === "musicbox") {
      const seq = [523.25, 659.25, 783.99, 1046.5, 987.77, 783.99, 659.25];
      let i = 0;
      const step = () => { playNote(ctx, seq[i++ % seq.length], 0.75, 0.22, "sine", 0); };
      step();
      soundTimers.push(setInterval(step, 460));
    } else if (mode === "bubbles") {
      const step = () => {
        const base = 360 + Math.random() * 380;
        playNote(ctx, base, 0.16, 0.24, "sine", 0);
        playNote(ctx, base * 1.4, 0.16, 0.2, "sine", 0.08);
      };
      step();
      soundTimers.push(setInterval(step, 450));
    } else if (mode === "lullaby") {
      const seq = [392.0, 440.0, 493.88, 587.33, 493.88, 440.0];
      let i = 0;
      const step = () => { playNote(ctx, seq[i++ % seq.length], 1.2, 0.2, "sine", 0); };
      step();
      soundTimers.push(setInterval(step, 780));
    } else if (mode === "dew") {
      const notes = [783.99, 880.0, 1046.5, 1174.66];
      const step = () => { playNote(ctx, notes[Math.floor(Math.random() * notes.length)], 0.5, 0.18, "sine", 0); };
      step();
      soundTimers.push(setInterval(step, 650));
    } else if (mode === "sparkles") {
      const notes = [1046.5, 1318.51, 1567.98, 2093.0];
      const step = () => { playNote(ctx, notes[Math.floor(Math.random() * notes.length)], 0.25, 0.15, "triangle", 0); };
      step();
      soundTimers.push(setInterval(step, 250));
    } else if (mode === "chime") {
      const seq = [659.25, 783.99, 987.77, 1318.51];
      let i = 0;
      const step = () => { playNote(ctx, seq[i++ % seq.length], 0.9, 0.18, "sine", 0); };
      step();
      soundTimers.push(setInterval(step, 600));
    } else if (mode === "harp") {
      const chord = [261.63, 329.63, 392.0, 493.88, 587.33, 659.25];
      const step = () => { chord.forEach((f, idx) => playNote(ctx, f, 0.8, 0.14, "triangle", idx * 0.11)); };
      step();
      soundTimers.push(setInterval(step, 1500));
    } else if (mode === "starlight") {
      const notes = [587.33, 783.99, 880.0, 1174.66, 1567.98];
      const step = () => { playNote(ctx, notes[Math.floor(Math.random() * notes.length)], 0.65, 0.16, "sine", 0); };
      step();
      soundTimers.push(setInterval(step, 420));
    } else if (mode === "rain") {
      const src = ctx.createBufferSource();
      src.buffer = createNoise(ctx, 3);
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1200;
      filter.Q.value = 0.6;
      const gain = ctx.createGain();
      gain.gain.value = 0.25;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      activeNodes.push(src, filter, gain);
    } else if (mode === "ambient") {
      const step = () => {
        playNote(ctx, 220.0, 2.2, 0.14, "sine", 0);
        playNote(ctx, 277.18, 2.2, 0.12, "sine", 0.2);
        playNote(ctx, 329.63, 2.2, 0.12, "sine", 0.4);
      };
      step();
      soundTimers.push(setInterval(step, 2300));
    }
  }

  const soundSelect = document.getElementById("soundSelect");
  if (soundSelect) {
    soundSelect.addEventListener("change", function (e) {
      playCuteSound(e.target.value);
    });
  }

  // 4. Навигация между Доской, ПИН-экраном и Дневником
  const boardView = document.getElementById("boardView");
  const pinGateView = document.getElementById("pinGateView");
  const diaryView = document.getElementById("diaryView");
  const navBoardBtn = document.getElementById("navBoardBtn");
  const navDiaryBtn = document.getElementById("navDiaryBtn");

  const pinGateTitle = document.getElementById("pinGateTitle");
  const pinGateSubtitle = document.getElementById("pinGateSubtitle");
  const pinInput = document.getElementById("pinInput");
  const pinConfirmInput = document.getElementById("pinConfirmInput");
  const pinErrorText = document.getElementById("pinErrorText");
  const pinSubmitBtn = document.getElementById("pinSubmitBtn");

  function showBoardView() {
    diaryUnlocked = false;
    boardView.classList.remove("hidden");
    pinGateView.classList.add("hidden");
    diaryView.classList.add("hidden");
    navBoardBtn.classList.add("active");
    navDiaryBtn.classList.remove("active");
  }

  function showPinGate() {
    boardView.classList.add("hidden");
    diaryView.classList.add("hidden");
    pinGateView.classList.remove("hidden");
    navBoardBtn.classList.remove("active");
    navDiaryBtn.classList.add("active");

    const savedPin = localStorage.getItem(PIN_KEY);
    pinInput.value = "";
    pinConfirmInput.value = "";
    pinErrorText.classList.add("hidden");

    if (!savedPin) {
      pinGateTitle.textContent = "Придумай ПИН-код для дневника";
      pinGateSubtitle.textContent = "Он будет защищать твои записи при каждом входе.";
      pinConfirmInput.classList.remove("hidden");
      pinConfirmInput.required = true;
      pinSubmitBtn.textContent = "Создать ПИН и войти";
    } else {
      pinGateTitle.textContent = "Вход в личный дневник";
      pinGateSubtitle.textContent = "Введи ПИН-код, чтобы открыть свои записи.";
      pinConfirmInput.classList.add("hidden");
      pinConfirmInput.required = false;
      pinSubmitBtn.textContent = "Открыть дневник";
    }
  }

  function openDiarySection() {
    if (!diaryUnlocked) {
      showPinGate();
      return;
    }
    boardView.classList.add("hidden");
    pinGateView.classList.add("hidden");
    diaryView.classList.remove("hidden");
    navBoardBtn.classList.remove("active");
    navDiaryBtn.classList.add("active");
    renderPlans();
    renderEntries();
  }

  navBoardBtn.addEventListener("click", showBoardView);
  navDiaryBtn.addEventListener("click", function () {
    diaryUnlocked = false;
    showPinGate();
  });

  document.getElementById("lockDiaryBtn").addEventListener("click", showBoardView);

  document.getElementById("pinGateForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const savedPin = localStorage.getItem(PIN_KEY);
    const entered = pinInput.value.trim();

    if (!savedPin) {
      const confirmVal = pinConfirmInput.value.trim();
      if (entered.length < 4) {
        pinErrorText.textContent = "ПИН-код должен быть не короче 4 символов.";
        pinErrorText.classList.remove("hidden");
        return;
      }
      if (entered !== confirmVal) {
        pinErrorText.textContent = "ПИН-коды не совпадают.";
        pinErrorText.classList.remove("hidden");
        return;
      }
      localStorage.setItem(PIN_KEY, entered);
      diaryUnlocked = true;
      openDiarySection();
      return;
    }

    if (entered !== savedPin) {
      pinErrorText.textContent = "Неверный ПИН-код. Попробуй ещё раз.";
      pinErrorText.classList.remove("hidden");
      return;
    }

    diaryUnlocked = true;
    openDiarySection();
  });

  // 5. Смена ПИН-кода и блок Планов
  const togglePlanBtn = document.getElementById("togglePlanBtn");
  const planBox = document.getElementById("planBox");
  togglePlanBtn.addEventListener("click", () => planBox.classList.toggle("open"));

  const openChangePinBtn = document.getElementById("openChangePinBtn");
  const changePinBox = document.getElementById("changePinBox");
  openChangePinBtn.addEventListener("click", () => changePinBox.classList.toggle("open"));

  document.getElementById("changePinForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const oldVal = document.getElementById("oldPinInput").value.trim();
    const newVal = document.getElementById("newPinInput").value.trim();
    const msg = document.getElementById("changePinMsg");
    const currentPin = localStorage.getItem(PIN_KEY);

    if (oldVal !== currentPin) {
      msg.textContent = "Текущий ПИН-код введён неверно.";
      msg.style.color = "#e53935";
      msg.classList.remove("hidden");
      return;
    }
    if (newVal.length < 4) {
      msg.textContent = "Новый ПИН-код должен быть не короче 4 символов.";
      msg.style.color = "#e53935";
      msg.classList.remove("hidden");
      return;
    }
    localStorage.setItem(PIN_KEY, newVal);
    document.getElementById("oldPinInput").value = "";
    document.getElementById("newPinInput").value = "";
    msg.textContent = "ПИН-код успешно обновлён!";
    msg.style.color = "#2e7d32";
    msg.classList.remove("hidden");
  });

  function loadPlans() {
    try { return JSON.parse(localStorage.getItem(PLANS_KEY) || "[]"); } catch { return []; }
  }
  function savePlans(list) {
    localStorage.setItem(PLANS_KEY, JSON.stringify(list));
  }

  function renderPlans() {
    const planList = document.getElementById("planList");
    const plans = loadPlans();
    planList.innerHTML = "";
    if (!plans.length) {
      const empty = document.createElement("li");
      empty.className = "subtitle";
      empty.textContent = "Пока планов нет — добавь первый выше.";
      planList.appendChild(empty);
      return;
    }
    plans.forEach(function (plan, index) {
      const li = document.createElement("li");
      li.className = "plan-item";

      const span = document.createElement("span");
      span.className = "plan-text" + (plan.done ? " crossed" : "");
      span.textContent = plan.title;
      span.addEventListener("click", function () {
        plans[index].done = !plans[index].done;
        savePlans(plans);
        renderPlans();
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "secondary-btn tool-btn";
      delBtn.textContent = "×";
      delBtn.addEventListener("click", function () {
        plans.splice(index, 1);
        savePlans(plans);
        renderPlans();
      });

      li.append(span, delBtn);
      planList.appendChild(li);
    });
  }

  document.getElementById("addPlanForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const input = document.getElementById("planInput");
    const title = input.value.trim();
    if (!title) return;
    const plans = loadPlans();
    plans.unshift({ id: Date.now(), title: title, done: false });
    savePlans(plans);
    input.value = "";
    renderPlans();
  });

  // 6. Холст (мышь + тач для телефона/планшета)
  function renderItemsIntoCanvas(targetCanvas, itemList, options) {
    const isEditable = Boolean(options && options.editable);
    const onChange = options && options.onChange;
    targetCanvas.innerHTML = "";

    function applyTransform(el, item) {
      el.style.transform = "rotate(" + (item.rot || 0) + "deg) scale(" + (item.scale || 1) + ")";
    }

    itemList.forEach(function (item) {
      item.rot = item.rot || 0;
      item.scale = item.scale || 1;

      const el = document.createElement("div");
      el.className = "board-item";
      el.style.left = (item.x || 20) + "px";
      el.style.top = (item.y || 20) + "px";
      applyTransform(el, item);

      if (item.type === "image") {
        const img = document.createElement("img");
        img.src = item.content;
        img.alt = "Картинка";
        el.appendChild(img);
      } else {
        const txt = document.createElement("div");
        txt.textContent = item.content || "";
        el.appendChild(txt);
      }

      if (isEditable) {
        const tools = document.createElement("div");
        tools.className = "item-tools";

        const rotBtn = document.createElement("button");
        rotBtn.type = "button";
        rotBtn.className = "tool-btn";
        rotBtn.textContent = "↻";
        rotBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          item.rot = ((item.rot || 0) + 12) % 360;
          applyTransform(el, item);
          if (onChange) onChange();
        });

        const zoomBtn = document.createElement("button");
        zoomBtn.type = "button";
        zoomBtn.className = "tool-btn";
        zoomBtn.textContent = "+";
        zoomBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          item.scale = (item.scale || 1) >= 1.5 ? 1 : Number(((item.scale || 1) + 0.25).toFixed(2));
          applyTransform(el, item);
          if (onChange) onChange();
        });

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "tool-btn";
        delBtn.textContent = "×";
        delBtn.addEventListener("click", function (e) {
          e.stopPropagation();
          const idx = itemList.indexOf(item);
          if (idx !== -1) {
            itemList.splice(idx, 1);
            if (onChange) onChange();
            renderItemsIntoCanvas(targetCanvas, itemList, options);
          }
        });

        tools.append(rotBtn, zoomBtn, delBtn);
        el.appendChild(tools);

        let offsetX = 0, offsetY = 0, dragging = false;

        function startDrag(cx, cy) {
          dragging = true;
          const rect = el.getBoundingClientRect();
          offsetX = cx - rect.left;
          offsetY = cy - rect.top;
        }

        function moveDrag(cx, cy) {
          if (!dragging) return;
          const cRect = targetCanvas.getBoundingClientRect();
          let x = Math.max(0, Math.min(cx - cRect.left - offsetX, targetCanvas.clientWidth - el.offsetWidth));
          let y = Math.max(0, Math.min(cy - cRect.top - offsetY, targetCanvas.clientHeight - el.offsetHeight));
          el.style.left = x + "px";
          el.style.top = y + "px";
          item.x = Math.round(x);
          item.y = Math.round(y);
        }

        function endDrag() {
          if (dragging) {
            dragging = false;
            if (onChange) onChange();
          }
        }

        el.addEventListener("mousedown", (e) => { if (!e.target.closest(".tool-btn")) startDrag(e.clientX, e.clientY); });
        document.addEventListener("mousemove", (e) => moveDrag(e.clientX, e.clientY));
        document.addEventListener("mouseup", endDrag);

        el.addEventListener("touchstart", (e) => {
          if (!e.target.closest(".tool-btn") && e.touches[0]) startDrag(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: true });
        document.addEventListener("touchmove", (e) => {
          if (dragging && e.touches[0]) moveDrag(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: true });
        document.addEventListener("touchend", endDrag);
      }

      targetCanvas.appendChild(el);
    });
  }

  // 7. Записи дневника и модальное окно моментов
  function loadEntries() {
    try { return JSON.parse(localStorage.getItem(ENTRIES_KEY) || "[]"); } catch { return []; }
  }
  function saveEntries(list) {
    localStorage.setItem(ENTRIES_KEY, JSON.stringify(list));
  }

  const momentModal = document.getElementById("momentModal");
  const modalWindow = momentModal.querySelector(".modal-window");
  const modalBoardCanvas = document.getElementById("modalBoardCanvas");
  let activeEntryId = null;
  let activeModalItems = [];
  let initialModalItems = [];
  let initialModalContent = "";
  let isModalEditing = false;

  function refreshModalCanvas() {
    renderItemsIntoCanvas(modalBoardCanvas, activeModalItems, { editable: isModalEditing });
  }

  function closeMomentModal() {
    isModalEditing = false;
    modalWindow.classList.remove("editing");
    momentModal.classList.remove("open");
    momentModal.setAttribute("aria-hidden", "true");
  }

  function openMomentModal(entry) {
    activeEntryId = entry.id;
    initialModalItems = JSON.parse(JSON.stringify(entry.board_items || []));
    activeModalItems = JSON.parse(JSON.stringify(entry.board_items || []));
    initialModalContent = entry.content || "";
    isModalEditing = false;
    modalWindow.classList.remove("editing");

    document.getElementById("modalMomentTitle").textContent = entry.title;
    document.getElementById("modalMomentMeta").textContent = entry.created_at;
    document.getElementById("modalMomentText").textContent = entry.content || "";
    document.getElementById("modalContentTextarea").value = entry.content || "";

    refreshModalCanvas();
    momentModal.classList.add("open");
    momentModal.setAttribute("aria-hidden", "false");
  }

  document.getElementById("modalEditBtn").addEventListener("click", function () {
    isModalEditing = true;
    modalWindow.classList.add("editing");
    refreshModalCanvas();
  });

  document.getElementById("modalCancelEditBtn").addEventListener("click", function () {
    activeModalItems = JSON.parse(JSON.stringify(initialModalItems));
    document.getElementById("modalContentTextarea").value = initialModalContent;
    isModalEditing = false;
    modalWindow.classList.remove("editing");
    refreshModalCanvas();
  });

  function addItemToModal(type, content) {
    if (!isModalEditing) return;
    const clean = (content || "").trim();
    if (!clean) return;
    activeModalItems.push({
      id: Date.now() + Math.random(),
      type: type,
      content: clean,
      x: 24 + ((activeModalItems.length * 30) % 240),
      y: 24 + ((activeModalItems.length * 24) % 180),
      rot: 0,
      scale: 1,
    });
    refreshModalCanvas();
  }

  document.getElementById("modalAddNoteBtn").addEventListener("click", function () {
    const inp = document.getElementById("modalNoteInput");
    addItemToModal("note", inp.value);
    inp.value = "";
  });

  document.getElementById("modalAddImgBtn").addEventListener("click", function () {
    const inp = document.getElementById("modalImgInput");
    addItemToModal("image", inp.value);
    inp.value = "";
  });

  document.getElementById("modalSaveForm").addEventListener("submit", function (e) {
    e.preventDefault();
    const entries = loadEntries();
    const idx = entries.findIndex((item) => item.id === activeEntryId);
    if (idx !== -1) {
      entries[idx].content = document.getElementById("modalContentTextarea").value.trim();
      entries[idx].board_items = activeModalItems;
      saveEntries(entries);
      renderEntries();
      openMomentModal(entries[idx]);
    }
  });

  document.getElementById("modalCloseBtn").addEventListener("click", closeMomentModal);
  momentModal.addEventListener("click", (e) => { if (e.target === momentModal) closeMomentModal(); });

  function renderEntries() {
    const container = document.getElementById("entriesList");
    const entries = loadEntries();
    container.innerHTML = "";

    if (!entries.length) {
      const card = document.createElement("div");
      card.className = "card";
      card.innerHTML = "<p class='subtitle'>В дневнике пока пусто. Напиши первую запись или отправь момент с доски настроения.</p>";
      container.appendChild(card);
      return;
    }

    entries.forEach(function (entry) {
      const card = document.createElement("article");
      card.className = "entry-card";

      const top = document.createElement("div");
      top.className = "entry-top";

      const info = document.createElement("div");
      const titleEl = document.createElement("h3");
      titleEl.textContent = entry.title;
      const metaEl = document.createElement("div");
      meta
