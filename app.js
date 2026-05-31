const STORAGE_KEY = "purpdaily.state.v1";
const WEEKDAY = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

const dom = {
  todayLabel: document.querySelector("#todayLabel"),
  progressRing: document.querySelector("#progressRing"),
  progressPercent: document.querySelector("#progressPercent"),
  progressText: document.querySelector("#progressText"),
  streakText: document.querySelector("#streakText"),
  taskForm: document.querySelector("#taskForm"),
  taskInput: document.querySelector("#taskInput"),
  taskList: document.querySelector("#taskList"),
  taskTemplate: document.querySelector("#taskTemplate"),
  emptyState: document.querySelector("#emptyState"),
  remainingBadge: document.querySelector("#remainingBadge"),
  historyGrid: document.querySelector("#historyGrid"),
  resetTodayButton: document.querySelector("#resetTodayButton"),
  quickActions: document.querySelector(".quick-actions"),
};

let state = loadState();
let currentDateKey = toDateKey(new Date());

function createDefaultState() {
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    tasks: [],
    completions: {},
  };
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return createDefaultState();
    const parsed = JSON.parse(saved);
    return migrateState(parsed);
  } catch (error) {
    console.warn("读取本地数据失败，已使用空白数据。", error);
    return createDefaultState();
  }
}

function migrateState(value) {
  const fallback = createDefaultState();
  if (!value || typeof value !== "object") return fallback;
  const tasks = Array.isArray(value.tasks) ? value.tasks : [];
  return {
    ...fallback,
    ...value,
    tasks: tasks.map((task, index) => ({
      id: task.id || createId(),
      title: String(task.title || "未命名任务").slice(0, 60),
      createdAt: task.createdAt || new Date().toISOString(),
      createdDate: task.createdDate || toDateKey(new Date(task.createdAt || Date.now())),
      order: Number.isFinite(task.order) ? task.order : index,
    })),
    completions: value.completions && typeof value.completions === "object" ? value.completions : {},
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function createId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return `task_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function pad(number) {
  return String(number).padStart(2, "0");
}

function toDateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function addDays(date, amount) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function formatDate(date) {
  return `${date.getMonth() + 1} 月 ${date.getDate()} 日 · ${WEEKDAY[date.getDay()]}`;
}

function normalizeTitle(title) {
  return title.trim().replace(/\s+/g, " ").slice(0, 60);
}

function getTasksForDate(dateKey) {
  return state.tasks
    .filter((task) => task.createdDate <= dateKey)
    .sort((a, b) => a.order - b.order);
}

function getTodayTasks() {
  return getTasksForDate(currentDateKey);
}

function getCompletion(dateKey) {
  if (!state.completions[dateKey]) state.completions[dateKey] = {};
  return state.completions[dateKey];
}

function getProgress(dateKey) {
  const tasks = getTasksForDate(dateKey);
  const completedMap = state.completions[dateKey] || {};
  const completed = tasks.filter((task) => completedMap[task.id]).length;
  const total = tasks.length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { completed, total, percent };
}

function getStreak() {
  let streak = 0;
  const today = new Date();

  for (let offset = 0; offset < 365; offset += 1) {
    const key = toDateKey(addDays(today, -offset));
    const progress = getProgress(key);
    if (progress.total > 0 && progress.completed === progress.total) {
      streak += 1;
    } else {
      break;
    }
  }

  return streak;
}

function addTask(title) {
  const cleanTitle = normalizeTitle(title);
  if (!cleanTitle) return;

  state.tasks.push({
    id: createId(),
    title: cleanTitle,
    createdAt: new Date().toISOString(),
    createdDate: currentDateKey,
    order: Date.now(),
  });

  saveState();
  render();
}

function editTask(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;

  const nextTitle = window.prompt("修改每日任务", task.title);
  if (nextTitle === null) return;

  const cleanTitle = normalizeTitle(nextTitle);
  if (!cleanTitle) return;

  task.title = cleanTitle;
  saveState();
  render();
}

function deleteTask(id) {
  const task = state.tasks.find((item) => item.id === id);
  if (!task) return;

  const confirmed = window.confirm(`删除“${task.title}”？这个任务的历史勾选记录也会一起删除。`);
  if (!confirmed) return;

  state.tasks = state.tasks.filter((item) => item.id !== id);
  Object.values(state.completions).forEach((completion) => {
    delete completion[id];
  });
  saveState();
  render();
}

function toggleTask(id, checked) {
  const completion = getCompletion(currentDateKey);
  completion[id] = checked;
  saveState();
  render();
}

function resetToday() {
  const progress = getProgress(currentDateKey);
  if (progress.completed === 0) return;

  const confirmed = window.confirm("清空今天所有任务的完成状态？");
  if (!confirmed) return;

  state.completions[currentDateKey] = {};
  saveState();
  render();
}

function checkDateRollOver() {
  const nextKey = toDateKey(new Date());
  if (nextKey !== currentDateKey) {
    currentDateKey = nextKey;
    render();
  }
}

function render() {
  const today = new Date();
  currentDateKey = toDateKey(today);
  dom.todayLabel.textContent = formatDate(today);

  renderProgress();
  renderTasks();
  renderHistory();
}

function renderProgress() {
  const { completed, total, percent } = getProgress(currentDateKey);
  const degrees = Math.round((percent / 100) * 360);
  dom.progressRing.style.setProperty("--progress", `${degrees}deg`);
  dom.progressRing.setAttribute("aria-label", `今日完成 ${percent}%`);
  dom.progressPercent.textContent = `${percent}%`;
  dom.progressText.textContent = `${completed} / ${total}`;
  dom.streakText.textContent = `连续达标 ${getStreak()} 天`;

  const remaining = total - completed;
  if (total === 0) {
    dom.remainingBadge.textContent = "还没有任务";
  } else if (remaining === 0) {
    dom.remainingBadge.textContent = "今天完成啦";
  } else {
    dom.remainingBadge.textContent = `还剩 ${remaining} 个`;
  }
}

function renderTasks() {
  const tasks = getTodayTasks();
  const completion = getCompletion(currentDateKey);

  dom.taskList.innerHTML = "";
  dom.emptyState.classList.toggle("visible", tasks.length === 0);

  const fragment = document.createDocumentFragment();

  tasks.forEach((task) => {
    const node = dom.taskTemplate.content.firstElementChild.cloneNode(true);
    const checkbox = node.querySelector("input[type='checkbox']");
    const title = node.querySelector(".task-title");

    node.dataset.id = task.id;
    checkbox.checked = Boolean(completion[task.id]);
    checkbox.setAttribute("aria-label", `${task.title} 完成状态`);
    title.textContent = task.title;
    node.classList.toggle("done", checkbox.checked);

    fragment.appendChild(node);
  });

  dom.taskList.appendChild(fragment);
}

function renderHistory() {
  const today = new Date();
  const days = Array.from({ length: 7 }, (_, index) => addDays(today, index - 6));

  dom.historyGrid.innerHTML = days
    .map((date) => {
      const key = toDateKey(date);
      const { percent, total } = getProgress(key);
      const height = total === 0 ? 6 : Math.max(6, percent);
      const isToday = key === currentDateKey;
      return `
        <div class="history-day${isToday ? " today" : ""}" title="${key} 完成率 ${percent}%">
          <div class="bar-shell" aria-hidden="true">
            <div class="bar-fill" style="height: ${height}%"></div>
          </div>
          <span class="history-label">${isToday ? "今天" : WEEKDAY[date.getDay()].replace("周", "")}</span>
          <span class="history-percent">${percent}%</span>
        </div>
      `;
    })
    .join("");
}

dom.taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  addTask(dom.taskInput.value);
  dom.taskInput.value = "";
  dom.taskInput.focus();
});

dom.taskList.addEventListener("change", (event) => {
  const checkbox = event.target.closest("input[type='checkbox']");
  if (!checkbox) return;

  const card = checkbox.closest(".task-card");
  toggleTask(card.dataset.id, checkbox.checked);
});

dom.taskList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const card = button.closest(".task-card");
  const id = card.dataset.id;

  if (button.dataset.action === "edit") editTask(id);
  if (button.dataset.action === "delete") deleteTask(id);
});

dom.quickActions.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-template]");
  if (!button) return;
  addTask(button.dataset.template);
});

dom.resetTodayButton.addEventListener("click", resetToday);

window.addEventListener("focus", checkDateRollOver);
setInterval(checkDateRollOver, 60 * 1000);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js").catch((error) => {
      console.warn("Service Worker 注册失败。", error);
    });
  });
}

render();
