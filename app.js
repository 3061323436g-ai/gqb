const STORAGE_KEY = "jindu.todos.v1";

const form = document.querySelector("#todoForm");
const todoInput = document.querySelector("#todoInput");
const priorityInput = document.querySelector("#priorityInput");
const dueInput = document.querySelector("#dueInput");
const searchInput = document.querySelector("#searchInput");
const list = document.querySelector("#todoList");
const emptyState = document.querySelector("#emptyState");
const template = document.querySelector("#todoTemplate");
const filterButtons = document.querySelectorAll(".filter-button");
const todayLabel = document.querySelector("#todayLabel");

const totalCount = document.querySelector("#totalCount");
const openCount = document.querySelector("#openCount");
const doneCount = document.querySelector("#doneCount");

const priorityText = {
  high: "高优先级",
  medium: "中优先级",
  low: "低优先级",
};

let todos = loadTodos();
let activeFilter = "all";
let query = "";

todayLabel.innerHTML = new Intl.DateTimeFormat("zh-CN", {
  weekday: "long",
  month: "long",
  day: "numeric",
}).format(new Date());

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = todoInput.value.trim();

  if (!title) return;

  todos.unshift({
    id: crypto.randomUUID(),
    title,
    priority: priorityInput.value,
    dueDate: dueInput.value,
    done: false,
    createdAt: new Date().toISOString(),
  });

  todoInput.value = "";
  dueInput.value = "";
  priorityInput.value = "medium";
  persistAndRender();
});

searchInput.addEventListener("input", (event) => {
  query = event.target.value.trim().toLowerCase();
  render();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeFilter = button.dataset.filter;
    filterButtons.forEach((item) => item.classList.toggle("active", item === button));
    render();
  });
});

list.addEventListener("change", (event) => {
  if (!event.target.matches(".todo-check")) return;

  const item = event.target.closest(".todo-item");
  const todo = todos.find((entry) => entry.id === item.dataset.id);
  if (!todo) return;

  todo.done = event.target.checked;
  persistAndRender();
});

list.addEventListener("click", (event) => {
  if (!event.target.matches(".delete-button")) return;

  const item = event.target.closest(".todo-item");
  todos = todos.filter((todo) => todo.id !== item.dataset.id);
  persistAndRender();
});

render();

function loadTodos() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    return [
      {
        id: crypto.randomUUID(),
        title: "规划今天最重要的三件事",
        priority: "high",
        dueDate: todayAsInputValue(),
        done: false,
        createdAt: new Date().toISOString(),
      },
      {
        id: crypto.randomUUID(),
        title: "清理已完成的小任务",
        priority: "low",
        dueDate: "",
        done: true,
        createdAt: new Date().toISOString(),
      },
    ];
  }

  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistAndRender() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  render();
}

function render() {
  const visibleTodos = todos.filter((todo) => {
    const matchesFilter =
      activeFilter === "all" ||
      (activeFilter === "open" && !todo.done) ||
      (activeFilter === "done" && todo.done);
    const matchesQuery = !query || todo.title.toLowerCase().includes(query);
    return matchesFilter && matchesQuery;
  });

  list.replaceChildren(...visibleTodos.map(createTodoNode));
  emptyState.hidden = visibleTodos.length > 0;

  totalCount.textContent = todos.length;
  openCount.textContent = todos.filter((todo) => !todo.done).length;
  doneCount.textContent = todos.filter((todo) => todo.done).length;
}

function createTodoNode(todo) {
  const node = template.content.firstElementChild.cloneNode(true);
  const checkbox = node.querySelector(".todo-check");
  const title = node.querySelector(".todo-title");
  const priority = node.querySelector(".priority-pill");
  const due = node.querySelector(".due-pill");

  node.dataset.id = todo.id;
  node.classList.toggle("done", todo.done);
  checkbox.checked = todo.done;
  title.textContent = todo.title;

  priority.textContent = priorityText[todo.priority] ?? "中优先级";
  priority.classList.add(`priority-${todo.priority || "medium"}`);

  if (todo.dueDate) {
    due.textContent = formatDueDate(todo.dueDate);
    due.classList.toggle("due-overdue", isOverdue(todo));
  } else {
    due.textContent = "无截止日期";
  }

  return node;
}

function formatDueDate(value) {
  const date = new Date(`${value}T00:00:00`);
  return new Intl.DateTimeFormat("zh-CN", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function isOverdue(todo) {
  if (todo.done || !todo.dueDate) return false;
  return todo.dueDate < todayAsInputValue();
}

function todayAsInputValue() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60 * 1000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}
