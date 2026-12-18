const SESSION_KEY = "taskflow_session";
const TASKS_KEY = "taskflow_tasks";
const session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
if (!session) window.location.replace("login.html");

const $ = (id) => document.getElementById(id);
const userKey = session ? `${TASKS_KEY}_${session.email}` : TASKS_KEY;
let tasks = [];
let currentView = "all";
let editingId = null;

try { tasks = JSON.parse(localStorage.getItem(userKey)) || []; } catch { tasks = []; }

function saveTasks() { localStorage.setItem(userKey, JSON.stringify(tasks)); }
function safeText(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
}
function formatDate(value) {
  if (!value) return "No due date";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? "No due date" : date.toLocaleDateString(undefined, { day:"numeric", month:"short", year:"numeric" });
}
function updateHeader() {
  const firstName = session.name.trim().split(/\s+/)[0];
  $("welcomeTitle").textContent = `Good ${new Date().getHours() < 12 ? "morning" : new Date().getHours() < 18 ? "afternoon" : "evening"}, ${firstName}.`;
  $("sidebarName").textContent = session.name;
  $("userInitial").textContent = firstName.charAt(0).toUpperCase();
  $("topInitial").textContent = firstName.charAt(0).toUpperCase();
  $("todayLabel").textContent = new Date().toLocaleDateString(undefined, { weekday:"short", day:"numeric", month:"short" });
}
function updateStats() {
  const total = tasks.length;
  const completed = tasks.filter(task => task.completed).length;
  const active = total - completed;
  const rate = total ? Math.round(completed / total * 100) : 0;
  $("totalCount").textContent = total;
  $("activeCount").textContent = active;
  $("completedCount").textContent = completed;
  $("completionRate").textContent = `${rate}%`;
  $("progressBar").style.width = `${rate}%`;
}
function renderTasks() {
  updateStats();
  const query = $("searchInput").value.trim().toLowerCase();
  const priority = $("priorityFilter").value;
  const visible = tasks.filter(task => {
    const matchesView = currentView === "all" || (currentView === "active" && !task.completed) || (currentView === "completed" && task.completed);
    const matchesQuery = `${task.title} ${task.description || ""}`.toLowerCase().includes(query);
    const matchesPriority = priority === "all" || task.priority === priority;
    return matchesView && matchesQuery && matchesPriority;
  }).sort((a,b) => Number(a.completed) - Number(b.completed) || (a.due || "9999").localeCompare(b.due || "9999"));
  $("taskList").innerHTML = visible.map(task => `
    <article class="task-row ${task.completed ? "is-complete" : ""}">
      <button class="task-check ${task.completed ? "checked" : ""}" data-action="toggle" data-id="${task.id}" aria-label="${task.completed ? "Mark as active" : "Mark as complete"}">${task.completed ? "✓" : ""}</button>
      <div class="task-content"><h3>${safeText(task.title)}</h3><p>${safeText(task.description || "No description added")}</p><div class="task-meta"><span class="priority-dot ${task.priority.toLowerCase()}"></span>${safeText(task.priority)} priority <span class="meta-separator">·</span> Due ${safeText(formatDate(task.due))}</div></div>
      <span class="status-pill ${task.completed ? "status-done" : "status-open"}">${task.completed ? "Completed" : "In progress"}</span>
      <div class="task-actions"><button data-action="edit" data-id="${task.id}" aria-label="Edit task">✎</button><button data-action="delete" data-id="${task.id}" aria-label="Delete task">×</button></div>
    </article>`).join("");
  $("emptyState").classList.toggle("visible", visible.length === 0);
  $("taskList").style.display = visible.length ? "grid" : "none";
}
function openModal(task = null) {
  editingId = task ? task.id : null;
  $("modalTitle").textContent = task ? "Edit task" : "Create a task";
  $("taskTitle").value = task?.title || "";
  $("taskDescription").value = task?.description || "";
  $("taskPriority").value = task?.priority || "Medium";
  $("taskDue").value = task?.due || "";
  $("taskMessage").textContent = "";
  $("taskModal").classList.add("open");
  $("taskModal").setAttribute("aria-hidden", "false");
  $("taskTitle").focus();
}
function closeModal() {
  $("taskModal").classList.remove("open");
  $("taskModal").setAttribute("aria-hidden", "true");
  $("taskForm").reset();
  editingId = null;
}
$("openTaskModal").addEventListener("click", () => openModal());
$("emptyAddBtn").addEventListener("click", () => openModal());
$("closeTaskModal").addEventListener("click", closeModal);
$("cancelTask").addEventListener("click", closeModal);
$("taskModal").addEventListener("click", event => { if (event.target === $("taskModal")) closeModal(); });
document.addEventListener("keydown", event => { if (event.key === "Escape") closeModal(); });

$("taskForm").addEventListener("submit", event => {
  event.preventDefault();
  const title = $("taskTitle").value.trim();
  if (!title) { $("taskMessage").textContent = "Please enter a task title."; return; }
  const data = { title, description: $("taskDescription").value.trim(), priority: $("taskPriority").value, due: $("taskDue").value };
  if (editingId) {
    tasks = tasks.map(task => task.id === editingId ? { ...task, ...data } : task);
  } else {
    tasks.unshift({ id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())), ...data, completed:false, createdAt:new Date().toISOString() });
  }
  saveTasks(); closeModal(); renderTasks();
});

$("taskList").addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const task = tasks.find(item => item.id === button.dataset.id);
  if (!task) return;
  const action = button.dataset.action;
  if (action === "toggle") task.completed = !task.completed;
  if (action === "edit") { openModal(task); return; }
  if (action === "delete") {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    tasks = tasks.filter(item => item.id !== task.id);
  }
  saveTasks(); renderTasks();
});

$("searchInput").addEventListener("input", renderTasks);
$("priorityFilter").addEventListener("change", renderTasks);
document.querySelectorAll(".side-link").forEach(link => link.addEventListener("click", () => {
  document.querySelectorAll(".side-link").forEach(item => item.classList.remove("active"));
  link.classList.add("active");
  currentView = link.dataset.view || "all";
  $("taskHeading").textContent = currentView === "active" ? "In progress" : currentView === "completed" ? "Completed tasks" : "Your tasks";
  renderTasks();
  $("sidebar").classList.remove("sidebar-open");
}));
$("logoutBtn").addEventListener("click", () => {
  localStorage.removeItem(SESSION_KEY);
  window.location.href = "login.html";
});
$("menuBtn").addEventListener("click", () => $("sidebar").classList.toggle("sidebar-open"));

updateHeader();
renderTasks();
