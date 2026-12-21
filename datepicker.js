const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function toIsoDate(year, monthIndex, day) {
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

export function parseIsoDate(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatShortDate(iso) {
  const dt = parseIsoDate(iso);
  if (!dt) return "";
  return `${DAYS_SHORT[dt.getDay()]}, ${MONTHS_SHORT[dt.getMonth()]} ${dt.getDate()}`;
}

export function shiftIsoDate(iso, deltaDays) {
  const dt = parseIsoDate(iso);
  if (!dt) return "";
  dt.setDate(dt.getDate() + deltaDays);
  return toIsoDate(dt.getFullYear(), dt.getMonth(), dt.getDate());
}

export function tripNights(startIso, endIso) {
  const a = parseIsoDate(startIso);
  const b = parseIsoDate(endIso);
  if (!a || !b || b < a) return 0;
  return Math.round((b - a) / 86400000);
}

export function getMonthGrid(year, monthIndex) {
  const firstDow = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ day: d, iso: toIsoDate(year, monthIndex, d) });
  }
  return {
    title: `${MONTHS[monthIndex]} ${year}`,
    year,
    monthIndex,
    cells,
  };
}

/**
 * Mounts the Google Flights-style dual-month range date picker.
 */
export function initRangeDatePicker({
  dateInput,
  returnInput,
  tripTypeEl,
  depTrigger,
  retTrigger,
  depDisplay,
  retDisplay,
  popover,
  onChange,
}) {
  const now = new Date();
  const todayIso = toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  let viewYear = now.getFullYear();
  let viewMonth = now.getMonth();
  let selecting = "departure"; // "departure" | "return"
  let hoverIso = null;

  const isOneWay = () => tripTypeEl.value === "oneway";

  function syncTriggerLabels() {
    const dep = dateInput.value;
    const ret = returnInput.value;
    depDisplay.textContent = dep ? formatShortDate(dep) : "Departure";
    depDisplay.classList.toggle("placeholder", !dep);
    retDisplay.textContent = ret ? formatShortDate(ret) : "Return";
    retDisplay.classList.toggle("placeholder", !ret);

    const open = popover.classList.contains("open");
    depTrigger.classList.toggle("active-field", open && selecting === "departure");
    retTrigger.classList.toggle("active-field", open && selecting === "return" && !isOneWay());
  }

  function open(mode) {
    selecting = mode === "return" && !isOneWay() ? "return" : "departure";
    const anchor = parseIsoDate(dateInput.value) || now;
    viewYear = anchor.getFullYear();
    viewMonth = anchor.getMonth();
    popover.classList.add("open");
    render();
    syncTriggerLabels();
  }

  function close() {
    popover.classList.remove("open");
    hoverIso = null;
    syncTriggerLabels();
  }

  function handleDayClick(iso) {
    if (iso < todayIso) return;

    if (isOneWay()) {
      dateInput.value = iso;
      returnInput.value = "";
      onChange();
      close();
      return;
    }

    if (selecting === "departure" || !dateInput.value || iso < dateInput.value) {
      dateInput.value = iso;
      if (returnInput.value && returnInput.value < iso) returnInput.value = "";
      selecting = "return";
      hoverIso = null;
      onChange();
      render();
      syncTriggerLabels();
    } else {
      returnInput.value = iso;
      selecting = "departure";
      hoverIso = null;
      onChange();
      render();
      syncTriggerLabels();
    }
  }

  function renderMonth(year, monthIndex) {
    const grid = getMonthGrid(year, monthIndex);
    const start = dateInput.value;
    const previewEnd =
      !isOneWay() && selecting === "return" && start && hoverIso && hoverIso >= start
        ? hoverIso
        : returnInput.value;

    const cellsHtml = grid.cells
      .map((cell) => {
        if (!cell) return `<span class="cal-empty"></span>`;
        const { day, iso } = cell;
        const disabled = iso < todayIso;
        const isStart = iso === start;
        const isEnd = !isOneWay() && previewEnd && iso === previewEnd;
        const isHoverEnd = isEnd && selecting === "return" && hoverIso === iso && iso !== returnInput.value;
        const inRange = !isOneWay() && start && previewEnd && iso > start && iso < previewEnd;

        const classes = ["cal-day"];
        if (disabled) classes.push("disabled");
        if (isStart) classes.push("range-start");
        if (isEnd) classes.push(isHoverEnd ? "range-hover-end" : "range-end");
        if (inRange) classes.push("in-range");
        if (isStart && previewEnd && previewEnd > start) classes.push("has-range-after");
        if (isEnd && start && previewEnd > start) classes.push("has-range-before");

        return `<button type="button" class="${classes.join(" ")}" data-iso="${iso}" ${disabled ? "disabled" : ""}><span>${day}</span></button>`;
      })
      .join("");

    return `
      <div class="cal-month">
        <div class="cal-month-title">${grid.title}</div>
        <div class="cal-weekdays"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>
        <div class="cal-grid">${cellsHtml}</div>
      </div>`;
  }

  function render() {
    const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;
    const nextYear = viewMonth === 11 ? viewYear + 1 : viewYear;
    const dep = dateInput.value;
    const ret = returnInput.value;
    const nights = !isOneWay() && dep && ret ? tripNights(dep, ret) : 0;

    popover.innerHTML = `
      <div class="cal-header">
        <span class="cal-mode-label">${isOneWay() ? "One way" : "Round trip"}</span>
        <button type="button" class="text-btn cal-reset-btn">Reset</button>
        <div class="cal-pills">
          <button type="button" class="cal-pill ${selecting === "departure" ? "active" : ""}" data-select="departure">
            ${dep ? formatShortDate(dep) : "Departure"}
          </button>
          ${
            isOneWay()
              ? ""
              : `<button type="button" class="cal-pill ${selecting === "return" ? "active" : ""}" data-select="return">
                  ${ret ? formatShortDate(ret) : "Return"}
                </button>`
          }
        </div>
      </div>
      <div class="cal-body">
        <button type="button" class="cal-nav cal-prev" aria-label="Previous month">‹</button>
        <div class="cal-months">
          ${renderMonth(viewYear, viewMonth)}
          ${renderMonth(nextYear, nextMonth)}
        </div>
        <button type="button" class="cal-nav cal-next" aria-label="Next month">›</button>
      </div>
      <div class="cal-footer">
        <span class="cal-span-note">${
          nights > 0 ? `${nights} night${nights === 1 ? "" : "s"}` : selecting === "return" && dep ? "Select a return date" : "Select a departure date"
        }</span>
        <button type="button" class="cal-done-btn">Done</button>
      </div>`;

    popover.querySelector(".cal-prev").addEventListener("click", () => {
      if (viewMonth === 0) {
        viewMonth = 11;
        viewYear--;
      } else {
        viewMonth--;
      }
      render();
    });

    popover.querySelector(".cal-next").addEventListener("click", () => {
      if (viewMonth === 11) {
        viewMonth = 0;
        viewYear++;
      } else {
        viewMonth++;
      }
      render();
    });

    popover.querySelector(".cal-reset-btn").addEventListener("click", () => {
      dateInput.value = "";
      returnInput.value = "";
      selecting = "departure";
      hoverIso = null;
      onChange();
      render();
      syncTriggerLabels();
    });

    popover.querySelector(".cal-done-btn").addEventListener("click", close);

    popover.querySelectorAll(".cal-pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        selecting = pill.dataset.select;
        render();
        syncTriggerLabels();
      });
    });

    popover.querySelectorAll(".cal-day:not([disabled])").forEach((btn) => {
      btn.addEventListener("click", () => handleDayClick(btn.dataset.iso));
      btn.addEventListener("mouseenter", () => {
        if (!isOneWay() && selecting === "return" && dateInput.value && hoverIso !== btn.dataset.iso) {
          hoverIso = btn.dataset.iso;
          updateHoverClasses();
        }
      });
    });
  }

  function updateHoverClasses() {
    const start = dateInput.value;
    const previewEnd = hoverIso && hoverIso >= start ? hoverIso : returnInput.value;
    popover.querySelectorAll(".cal-day[data-iso]").forEach((btn) => {
      const iso = btn.dataset.iso;
      const isStart = iso === start;
      const isEnd = Boolean(previewEnd && iso === previewEnd);
      const isHoverEnd = isEnd && hoverIso === iso && iso !== returnInput.value;
      const inRange = Boolean(start && previewEnd && iso > start && iso < previewEnd);

      btn.classList.toggle("range-start", isStart);
      btn.classList.toggle("range-end", isEnd && !isHoverEnd);
      btn.classList.toggle("range-hover-end", isHoverEnd);
      btn.classList.toggle("in-range", inRange);
      btn.classList.toggle("has-range-after", Boolean(isStart && previewEnd && previewEnd > start));
      btn.classList.toggle("has-range-before", Boolean(isEnd && start && previewEnd > start));
    });
  }

  depTrigger.addEventListener("click", () => open("departure"));
  retTrigger.addEventListener("click", () => open("return"));

  document.addEventListener("mousedown", (e) => {
    if (!popover.classList.contains("open")) return;
    if (!popover.contains(e.target) && !depTrigger.contains(e.target) && !retTrigger.contains(e.target)) {
      close();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && popover.classList.contains("open")) close();
  });

  return { sync: syncTriggerLabels, close };
}
