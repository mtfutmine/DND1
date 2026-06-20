const STORAGE_KEY = "simpleTaskBoard";
let tasks = [];
let filterText = "";

const COLUMNS = ["todo", "inprogress", "review", "done"];
const COLUMN_NAMES = {
    todo: "Нужно сделать",
    inprogress: "В работе",
    review: "На проверке",
    done: "Готово"
};

const todoList = document.getElementById("todo-list");
const inprogressList = document.getElementById("inprogress-list");
const reviewList = document.getElementById("review-list");
const doneList = document.getElementById("done-list");
const totalCounterSpan = document.getElementById("totalCounter");
const filterInput = document.getElementById("filterInput");
const resetFilterBtn = document.getElementById("resetFilterBtn");
const addBtn = document.getElementById("addTaskBtn");
const taskTitleInput = document.getElementById("taskTitleInput");
const notificationsDiv = document.getElementById("notifications");

function showMessage(text, isError = false) {
    const msgDiv = document.createElement("div");
    msgDiv.className = "notification-message";
    if (isError) msgDiv.classList.add("error");
    msgDiv.textContent = text;
    notificationsDiv.prepend(msgDiv);
    setTimeout(() => msgDiv.remove(), 2500);
    while (notificationsDiv.children.length > 5) notificationsDiv.removeChild(notificationsDiv.lastChild);
}

function saveToLocal() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function loadFromLocal() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        tasks = JSON.parse(stored);
        if (!Array.isArray(tasks)) tasks = [];
    }
    if (!tasks.length) {
        tasks = [
            { id: 101, title: "Изучить Drag-and-Drop", status: "todo" },
            { id: 102, title: "Создать макет доски", status: "todo" },
            { id: 201, title: "Реализовать добавление", status: "inprogress" },
            { id: 202, title: "Настроить DnD события", status: "inprogress" },
            { id: 301, title: "Протестировать перенос", status: "review" },
            { id: 401, title: "Завершить вёрстку", status: "done" },
        ];
        saveToLocal();
    }
}

function renderBoard() {
    let filtered = tasks;
    if (filterText.trim() !== "") {
        const lower = filterText.toLowerCase();
        filtered = tasks.filter(t => t.title.toLowerCase().includes(lower));
    }

    todoList.innerHTML = "";
    inprogressList.innerHTML = "";
    reviewList.innerHTML = "";
    doneList.innerHTML = "";

    let countTodo = 0, countInprog = 0, countReview = 0, countDone = 0;

    filtered.forEach(task => {
        const card = createTaskCard(task);
        if (task.status === "todo") {
            todoList.appendChild(card);
            countTodo++;
        } else if (task.status === "inprogress") {
            inprogressList.appendChild(card);
            countInprog++;
        } else if (task.status === "review") {
            reviewList.appendChild(card);
            countReview++;
        } else if (task.status === "done") {
            doneList.appendChild(card);
            countDone++;
        }
    });

    document.getElementById("count-todo").innerText = countTodo;
    document.getElementById("count-inprogress").innerText = countInprog;
    document.getElementById("count-review").innerText = countReview;
    document.getElementById("count-done").innerText = countDone;
    totalCounterSpan.innerText = `Задач: ${tasks.length}`;
}

function createTaskCard(task) {
    const card = document.createElement("div");
    card.className = "task-card";
    card.setAttribute("draggable", "true");
    card.setAttribute("data-id", task.id);

    const titleSpan = document.createElement("span");
    titleSpan.className = "task-title";
    titleSpan.innerText = task.title;

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editBtn = document.createElement("button");
    editBtn.innerText = "ред.";
    editBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        editTask(task.id);
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.innerText = "уд.";
    deleteBtn.className = "delete-btn";
    deleteBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        deleteTask(task.id);
    });

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);
    card.appendChild(titleSpan);
    card.appendChild(actions);

    card.addEventListener("dragstart", handleDragStart);
    card.addEventListener("dragend", handleDragEnd);
    return card;
}

function editTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    const newTitle = prompt("Редактировать:", task.title);
    if (newTitle !== null && newTitle.trim() !== "") {
        task.title = newTitle.trim();
        saveToLocal();
        renderBoard();
        showMessage(`Обновлено: "${task.title}"`);
    } else if (newTitle !== null && newTitle.trim() === "") {
        showMessage("Пустое название", true);
    }
}

function deleteTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    if (confirm(`Удалить "${task.title}"?`)) {
        tasks = tasks.filter(t => t.id !== id);
        saveToLocal();
        renderBoard();
        showMessage(`Удалено: "${task.title}"`);
    }
}

function addTask(title) {
    if (!title.trim()) {
        showMessage("Введите текст", true);
        return false;
    }
    const newTask = {
        id: Date.now(),
        title: title.trim(),
        status: "todo"
    };
    tasks.push(newTask);
    saveToLocal();
    renderBoard();
    showMessage(`Добавлено: "${newTask.title}"`);
    return true;
}

let draggedTaskId = null;

function handleDragStart(e) {
    const card = e.target.closest(".task-card");
    if (!card) {
        e.preventDefault();
        return;
    }
    draggedTaskId = parseInt(card.getAttribute("data-id"));
    if (isNaN(draggedTaskId)) return;
    e.dataTransfer.setData("text/plain", draggedTaskId);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setDragImage(card, 20, 15);
    card.classList.add("dragging");
}

function handleDragEnd(e) {
    document.querySelectorAll(".task-card").forEach(c => c.classList.remove("dragging"));
    document.querySelectorAll(".column").forEach(col => col.classList.remove("drag-over"));
    draggedTaskId = null;
}

function setupColumnsDrop() {
    const columns = document.querySelectorAll(".column");
    columns.forEach(col => {
        col.addEventListener("dragover", (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = "move";
        });
        col.addEventListener("dragenter", (e) => {
            e.preventDefault();
            if (draggedTaskId !== null) col.classList.add("drag-over");
        });
        col.addEventListener("dragleave", (e) => {
            if (!col.contains(e.relatedTarget)) col.classList.remove("drag-over");
        });
        col.addEventListener("drop", (e) => {
            e.preventDefault();
            col.classList.remove("drag-over");
            if (draggedTaskId === null) return;

            const targetStatus = col.getAttribute("data-status");
            if (!targetStatus || !COLUMNS.includes(targetStatus)) return;

            const taskIndex = tasks.findIndex(t => t.id === draggedTaskId);
            if (taskIndex === -1) return;
            const task = tasks[taskIndex];
            if (task.status === targetStatus) {
                showMessage(`Задача уже в колонке "${COLUMN_NAMES[targetStatus]}"`);
                draggedTaskId = null;
                return;
            }
            task.status = targetStatus;
            saveToLocal();
            renderBoard();
            showMessage(`"${task.title}" → ${COLUMN_NAMES[targetStatus]}`);
            draggedTaskId = null;
        });
    });
}

function applyFilter() {
    filterText = filterInput.value;
    renderBoard();
    if (filterText) showMessage(`Фильтр: "${filterText}"`);
    else showMessage("Фильтр сброшен");
}

function resetFilter() {
    filterInput.value = "";
    filterText = "";
    renderBoard();
    showMessage("Фильтр очищен");
}

function bindEvents() {
    addBtn.addEventListener("click", () => {
        const title = taskTitleInput.value;
        if (addTask(title)) taskTitleInput.value = "";
    });
    taskTitleInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            const title = taskTitleInput.value;
            if (addTask(title)) taskTitleInput.value = "";
        }
    });
    filterInput.addEventListener("input", applyFilter);
    resetFilterBtn.addEventListener("click", resetFilter);
}

function init() {
    loadFromLocal();
    bindEvents();
    renderBoard();
    setupColumnsDrop();
    document.body.addEventListener("dragend", () => {
        document.querySelectorAll(".task-card").forEach(c => c.classList.remove("dragging"));
        document.querySelectorAll(".column").forEach(col => col.classList.remove("drag-over"));
        draggedTaskId = null;
    });
    showMessage("Доска загружена. Перетаскивай карточки.");
}

init();