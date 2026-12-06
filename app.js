/* Study Planner - ITEC 3020 Assignment 2
   Components: App (owns the task list), TaskForm, TaskColumn, TaskCard. */

const e = React.createElement;
const { useState, useEffect } = React;

const COLUMNS = [
  { id: "todo",       label: "To Do" },
  { id: "inprogress", label: "In Progress" },
  { id: "done",       label: "Done" }
];

const STORAGE_KEY = "itec3020-study-planner-tasks";

// Shown only on a first visit, so the board is not empty to start with.
const STARTER_TASKS = [
  {
    id: "sample-1",
    title: "Read Topic 6 slides",
    description: "Frameworks and CMS, pages 3 to 7.",
    column: "todo"
  },
  {
    id: "sample-2",
    title: "ITEC 3020 Assignment 2",
    description: "Kanban task manager built with React.",
    column: "inprogress"
  },
  {
    id: "sample-3",
    title: "Quiz 3",
    description: "",
    column: "done"
  }
];


/* ---------- helpers ---------- */

// Timestamp keeps ids in creation order; the suffix avoids collisions
// between two tasks added in the same millisecond.
function createTaskId() {
  return "task-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
}

// try/catch because some browsers block storage on file:// pages.
function loadTasks() {
  try {
    const savedText = localStorage.getItem(STORAGE_KEY);

    // A missing key means a first visit; an empty array means the user
    // deleted everything, which must not bring the samples back.
    if (savedText === null) {
      return STARTER_TASKS;
    }

    const savedTasks = JSON.parse(savedText);
    if (!Array.isArray(savedTasks)) return STARTER_TASKS;
    const seenIds = new Set();
    return savedTasks.filter(function (task) {
      const valid = task && typeof task.id === "string" &&
        !seenIds.has(task.id) && typeof task.title === "string" &&
        task.title.trim() !== "" && typeof task.description === "string" &&
        COLUMNS.some(function (column) { return column.id === task.column; });
      if (valid) seenIds.add(task.id);
      return valid;
    });
  } catch (error) {
    return STARTER_TASKS;
  }
}

// Returns false rather than throwing, so a blocked save cannot break the app.
function saveTasks(tasks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch (error) {
    return false;
  }
}


/* ---------- TaskCard ---------- */

function TaskCard(props) {
  const task = props.task;
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(task.title);

  function startEditing() {
    setDraftTitle(task.title);
    setIsEditing(true);
  }

  function saveEdit() {
    const cleanTitle = draftTitle.trim();

    // Keep the old title rather than leaving a card with no heading.
    if (cleanTitle !== "") {
      props.onEditTitle(task.id, cleanTitle);
    }
    setIsEditing(false);
  }

  function handleEditKeyDown(event) {
    if (event.key === "Enter") {
      saveEdit();
    } else if (event.key === "Escape") {
      setIsEditing(false);
    }
  }

  function handleDragStart(event) {
    event.dataTransfer.setData("text/plain", task.id);
    event.dataTransfer.effectAllowed = "move";
  }

  const titleArea = isEditing
    ? e("input", {
        className: "edit-input",
        type: "text",
        value: draftTitle,
        autoFocus: true,
        "aria-label": "Edit task title",
        onChange: function (event) { setDraftTitle(event.target.value); },
        onKeyDown: handleEditKeyDown,
        onBlur: saveEdit
      })
    : e("h3", { className: "task-title" }, task.title);

  const descriptionArea = task.description
    ? e("p", { className: "task-description" }, task.description)
    : null;

  const moveSelect = e(
    "select",
    {
      className: "move-select",
      value: task.column,
      "aria-label": "Move " + task.title + " to another column",
      onChange: function (event) {
        props.onMoveTask(task.id, event.target.value);
      }
    },
    COLUMNS.map(function (column) {
      return e("option", { key: column.id, value: column.id }, column.label);
    })
  );

  return e(
    "article",
    {
      className: "task-card",
      draggable: !isEditing,
      onDragStart: handleDragStart
    },
    titleArea,
    descriptionArea,
    e(
      "div",
      { className: "task-controls" },
      moveSelect,
      e(
        "div",
        { className: "task-buttons" },
        e("button", {
          type: "button",
          className: "button-small",
          onClick: startEditing
        }, "Edit"),
        e("button", {
          type: "button",
          className: "button-small button-danger",
          onClick: function () { props.onDeleteTask(task.id); }
        }, "Delete")
      )
    )
  );
}


/* ---------- TaskColumn ---------- */

function TaskColumn(props) {
  const [isDragOver, setIsDragOver] = useState(false);

  function handleDragOver(event) {
    // Without preventDefault the browser refuses to allow a drop.
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setIsDragOver(true);
  }

  function handleDragLeave() {
    setIsDragOver(false);
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragOver(false);

    const taskId = event.dataTransfer.getData("text/plain");
    if (taskId) {
      props.onMoveTask(taskId, props.column.id);
    }
  }

  const cards = props.tasks.map(function (task) {
    return e(TaskCard, {
      key: task.id,
      task: task,
      onEditTitle: props.onEditTitle,
      onMoveTask: props.onMoveTask,
      onDeleteTask: props.onDeleteTask
    });
  });

  const emptyMessage = e(
    "p",
    { className: "column-empty" },
    "Nothing here yet. Add a task or drag one across."
  );

  return e(
    "section",
    {
      className: "task-column column-" + props.column.id +
                 (isDragOver ? " is-drag-over" : ""),
      onDragOver: handleDragOver,
      onDragLeave: handleDragLeave,
      onDrop: handleDrop
    },
    e(
      "header",
      { className: "column-header" },
      e("h2", { className: "column-title" }, props.column.label),
      e("span", { className: "column-count" }, props.tasks.length)
    ),
    e(
      "div",
      { className: "column-body" },
      props.tasks.length === 0 ? emptyMessage : cards
    )
  );
}


/* ---------- TaskForm ---------- */

function TaskForm(props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  function handleSubmit(event) {
    event.preventDefault();

    const cleanTitle = title.trim();
    if (cleanTitle === "") {
      return;
    }

    props.onAddTask(cleanTitle, description.trim());
    setTitle("");
    setDescription("");
  }

  return e(
    "form",
    { className: "task-form", onSubmit: handleSubmit },
    e(
      "div",
      { className: "form-field form-field-title" },
      e("label", { htmlFor: "task-title-input" }, "Task title"),
      e("input", {
        id: "task-title-input",
        type: "text",
        value: title,
        placeholder: "e.g. Finish ITEC 3020 lab",
        onChange: function (event) { setTitle(event.target.value); }
      })
    ),
    e(
      "div",
      { className: "form-field form-field-description" },
      e("label", { htmlFor: "task-description-input" },
        "Description ", e("span", { className: "optional" }, "(optional)")),
      e("input", {
        id: "task-description-input",
        type: "text",
        value: description,
        placeholder: "Any extra detail",
        onChange: function (event) { setDescription(event.target.value); }
      })
    ),
    e("button", { type: "submit", className: "button-primary" }, "Add task")
  );
}


/* ---------- App ---------- */

function App() {
  const [tasks, setTasks] = useState(loadTasks);
  const [isSaving, setIsSaving] = useState(true);

  // Saves after any change to the task list.
  useEffect(function () {
    setIsSaving(saveTasks(tasks));
  }, [tasks]);

  function handleAddTask(title, description) {
    const newTask = {
      id: createTaskId(),
      title: title,
      description: description,
      column: "todo"
    };

    setTasks(function (currentTasks) {
      return currentTasks.concat(newTask);
    });
  }

  function handleEditTitle(taskId, newTitle) {
    setTasks(function (currentTasks) {
      return currentTasks.map(function (task) {
        return task.id === taskId
          ? Object.assign({}, task, { title: newTitle })
          : task;
      });
    });
  }

  function handleMoveTask(taskId, newColumnId) {
    setTasks(function (currentTasks) {
      return currentTasks.map(function (task) {
        return task.id === taskId
          ? Object.assign({}, task, { column: newColumnId })
          : task;
      });
    });
  }

  function handleDeleteTask(taskId) {
    setTasks(function (currentTasks) {
      return currentTasks.filter(function (task) {
        return task.id !== taskId;
      });
    });
  }

  const columns = COLUMNS.map(function (column) {
    const tasksInColumn = tasks.filter(function (task) {
      return task.column === column.id;
    });

    return e(TaskColumn, {
      key: column.id,
      column: column,
      tasks: tasksInColumn,
      onEditTitle: handleEditTitle,
      onMoveTask: handleMoveTask,
      onDeleteTask: handleDeleteTask
    });
  });

  return e(
    "div",
    { className: "app" },
    e(
      "header",
      { className: "app-header" },
      e(
        "div",
        null,
        e("h1", { className: "app-title" }, "Study Planner"),
        e("p", { className: "app-subtitle" },
          "Track everything you have to do this term, one card at a time.")
      ),
      e(
        "div",
        { className: "total-badge" },
        e("span", { className: "total-number" }, tasks.length),
        e("span", { className: "total-label" },
          tasks.length === 1 ? "task in total" : "tasks in total")
      )
    ),
    e(TaskForm, { onAddTask: handleAddTask }),
    e("p", { className: "save-note" },
      isSaving
        ? "Your board is saved in this browser automatically."
        : "This browser is blocking saving, so the board will reset when you reload."),
    e("main", { className: "board" }, columns)
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(e(App));
