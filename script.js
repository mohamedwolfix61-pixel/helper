// ============================
// DATE & TIME
// ============================

function dateAtime() {
    const clock = document.getElementById("clock");
    const date = document.getElementById("date");

    function update() {
        const now = new Date();

        if (clock) clock.textContent = now.toLocaleTimeString("ar-EG");
        if (date) date.textContent = now.toLocaleDateString("ar-EG");
    }

    update();
    setInterval(update, 1000);
}

dateAtime();


// ============================
// WEEKLY STUDY TEMPLATE
// ============================

const studyTable = [
    ["مشاهدة محاضرة عربي"],
    ["مشاهدة محاضرة إنجليزي", "مشاهدة محاضرة فيزياء"],
    ["مشاهدة محاضرة تاريخ", "حل واجب إنجليزي"],
    ["حل واجب عربي", "حل واجب فيزياء"],
    ["مشاهدة محاضرة إنجليزي", "مشاهدة محاضرة فيزياء"],
    ["حل واجب تاريخ", "حل واجب إنجليزي"],
    ["حل كتاب المصدر تاريخ", "حل واجب فيزياء"]
];

const weekNames = [
    "السبت", "الأحد", "الإثنين", "الثلاثاء",
    "الأربعاء", "الخميس", "الجمعة"
];

const WEEKLY_KEY = "mednex.weeklySchedule.v1";
const DAILY_KEY = "mednex.tasks.v1";
const BACKLOG_KEY = "mednex.backlog.v1";


// ============================
// DATE HELPERS
// ============================

function getDateKey(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");

    return `${y}-${m}-${d}`;
}

function getDayIndex(date) {
    return (date.getDay() + 1) % 7;
}

function getSelectedDate() {
    // اختيار أقرب تاريخ فعلي لليوم المختار (ماضي أو مستقبل).
    const today = new Date();
    const todayIndex = getDayIndex(today);

    let difference = selectedDay - todayIndex;

    if (difference > 3) difference -= 7;
    if (difference < -3) difference += 7;

    const target = new Date(today);
    target.setHours(0, 0, 0, 0);
    target.setDate(target.getDate() + difference);

    return target;
}


// ============================
// LOAD WEEKLY SCHEDULE
// ============================

let weeklySchedule;

try {
    weeklySchedule = JSON.parse(localStorage.getItem(WEEKLY_KEY));
} catch (error) {
    console.error(error);
}

if (!Array.isArray(weeklySchedule) || weeklySchedule.length !== 7) {
    weeklySchedule = studyTable.map(day =>
        day.map(name => ({
            name,
            completed: false
        }))
    );
}

weeklySchedule = weeklySchedule.map(day =>
    (Array.isArray(day) ? day : [])
        .map(task => ({
            name: typeof task === "string" ? task : task.name,
            completed: false
        }))
        .filter(task => task.name)
);

function saveWeeklySchedule() {
    localStorage.setItem(WEEKLY_KEY, JSON.stringify(weeklySchedule));
}


// ============================
// LOAD DAILY TASKS
// ============================

let taskData;

try {
    taskData = JSON.parse(localStorage.getItem(DAILY_KEY));
} catch (error) {
    console.error(error);
}

if (!taskData || !taskData.tasks) {
    taskData = {
        tasks: {},
        lastProcessedDate: getDateKey(new Date())
    };
}

// مهم: الحفاظ على خصائص مهام التراكمات
for (const dateKey in taskData.tasks) {
    taskData.tasks[dateKey] = taskData.tasks[dateKey].map((task, index) => ({
        ...task,
        id: task.id || `${dateKey}_${index}`,
        name: task.name,
        completed: Boolean(task.completed),
        date: dateKey
    }));
}

function saveData() {
    localStorage.setItem(DAILY_KEY, JSON.stringify(taskData));
}


// ============================
// LOAD BACKLOG
// ============================

let backlogData = [];

try {
    const savedBacklog = JSON.parse(localStorage.getItem(BACKLOG_KEY));

    if (Array.isArray(savedBacklog)) {
        backlogData = savedBacklog;
    }
} catch (error) {
    console.error(error);
}

// الحفاظ على بيانات الأجزاء القديمة
backlogData = backlogData.map(lecture => ({
    ...lecture,
    parts: Array.isArray(lecture.parts)
        ? lecture.parts.map(part => ({
            ...part,
            number: Number(part.number),
            completed: Boolean(part.completed)
        }))
        : []
}));

function saveBacklog() {
    localStorage.setItem(BACKLOG_KEY, JSON.stringify(backlogData));
}


// ============================
// SMART TASK PRIORITY
// ============================

function normalizeSubject(value) {
    const text = String(value || "");

    if (text.includes("فيزياء")) return "فيزياء";
    if (text.includes("عربي")) return "عربي";
    if (text.includes("إنجليزي") || text.includes("انجليزي")) return "إنجليزي";
    if (text.includes("تاريخ")) return "تاريخ";

    return "";
}

function getTaskSubject(task) {
    const linkedBacklog = findBacklogPart(task);

    if (linkedBacklog) {
        return normalizeSubject(linkedBacklog.lecture.subject);
    }

    return normalizeSubject(task.name);
}

function isHomeworkTask(task) {
    const name = String(task.name || "");

    return name.includes("واجب") ||
        name.includes("حل كتاب") ||
        name.includes("حل تدريبات") ||
        name.startsWith("حل ");
}

function getUpcomingLectureDistance(task) {
    const subject = getTaskSubject(task);

    if (!subject) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let offset = 0; offset <= 7; offset++) {
        const date = new Date(today);
        date.setDate(today.getDate() + offset);

        const dayTasks = weeklySchedule[getDayIndex(date)] || [];

        const hasLecture = dayTasks.some(item => {
            const name = typeof item === "string" ? item : item.name;

            return name &&
                name.includes("محاضرة") &&
                normalizeSubject(name) === subject;
        });

        if (hasLecture) return offset;
    }

    return null;
}

function getTaskPriority(task) {
    const todayKey = getDateKey(new Date());
    const isOverdue = task.date < todayKey;
    const lectureDistance = getUpcomingLectureDistance(task);
    const homework = isHomeworkTask(task);

    if (
        isOverdue &&
        homework &&
        lectureDistance !== null &&
        lectureDistance <= 3
    ) {
        return { score: 100, label: "عاجلة" };
    }

    if (isOverdue) {
        return { score: 85, label: "متأخرة" };
    }

    if (
        homework &&
        lectureDistance !== null &&
        lectureDistance <= 2
    ) {
        return { score: 75, label: "أولوية عالية" };
    }

    return { score: 50, label: "عادية" };
}

function sortTasksByPriority(tasks) {
    return [...tasks].sort((a, b) => {
        const priorityDifference =
            getTaskPriority(b).score - getTaskPriority(a).score;

        if (priorityDifference !== 0) return priorityDifference;

        return String(a.date || "").localeCompare(String(b.date || ""));
    });
}


// ============================
// CREATE TASKS FOR DATE
// ============================

function createTasksForDate(date) {
    const dateKey = getDateKey(date);
    const dayIndex = getDayIndex(date);
    const templateTasks = weeklySchedule[dayIndex] || [];
    const existing = taskData.tasks[dateKey] || [];

    // مزامنة مهام القالب مع اليوم مع الحفاظ على حالة الإنجاز.
    const regularTasks = templateTasks.map((templateTask, index) => {
        const oldTask = existing.find(
            task => !task.backlogId && task.name === templateTask.name
        );

        return {
            id: oldTask?.id || `${dateKey}_${index}`,
            name: templateTask.name,
            completed: oldTask ? Boolean(oldTask.completed) : false,
            date: dateKey
        };
    });

    // مهام التراكمات لا تُحذف عند مزامنة الجدول.
    const backlogTasks = existing.filter(task => task.backlogId);

    taskData.tasks[dateKey] = [...regularTasks, ...backlogTasks];

    saveData();
}

// تحديث كل نسخ يوم الأسبوع من اليوم فصاعدًا، دون تغيير السجل التاريخي.
function syncScheduleDayInstances(dayIndex) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let offset = 0; offset < 370; offset++) {
        const date = new Date(today);
        date.setDate(today.getDate() + offset);

        if (getDayIndex(date) === dayIndex) {
            createTasksForDate(date);
        }
    }

    saveData();
}

function processDates() {
    const today = new Date();
    const todayKey = getDateKey(today);

    const lastKey = taskData.lastProcessedDate || todayKey;

    const lastDate = new Date(lastKey + "T00:00:00");
    const todayDate = new Date(todayKey + "T00:00:00");

    if (lastKey < todayKey) {
        lastDate.setDate(lastDate.getDate() + 1);

        while (lastDate <= todayDate) {
            createTasksForDate(lastDate);
            lastDate.setDate(lastDate.getDate() + 1);
        }
    }

    if (!taskData.tasks[todayKey]) {
        createTasksForDate(today);
    }

    taskData.lastProcessedDate = todayKey;

    saveData();
}

processDates();


// ============================
// DAILY TASK HELPERS
// ============================

function getTodayTasks() {
    return taskData.tasks[getDateKey(new Date())] || [];
}

function getOverdueTasks() {
    const todayKey = getDateKey(new Date());
    const overdue = [];

    for (const dateKey in taskData.tasks) {
        if (dateKey >= todayKey) continue;

        taskData.tasks[dateKey].forEach(task => {
            if (!task.completed) overdue.push(task);
        });
    }

    return sortTasksByPriority(overdue);
}


// ============================
// HOME TASK ELEMENT
// ============================

function createTaskElement(task, isOverdue) {
    const item = document.createElement("div");
    const priority = getTaskPriority(task);

    item.className = `task-item ${task.completed ? "completed" : ""}`;

    if (isOverdue) item.classList.add("overdue-item");

    const checkbox = document.createElement("input");

    checkbox.type = "checkbox";
    checkbox.checked = task.completed;

    checkbox.addEventListener("change", () => {
        toggleTask(task.id);
    });

    const name = document.createElement("span");

    name.className = "task-name";
    name.textContent = task.name;

    const status = document.createElement("span");

    status.className = "task-status";

    if (task.completed) {
        status.textContent = "مكتملة";
    } else if (priority.score >= 90) {
        status.textContent = "عاجلة";
        status.classList.add("overdue-status");
    } else if (isOverdue) {
        status.textContent = "متأخرة";
        status.classList.add("overdue-status");
    } else if (priority.score >= 70) {
        status.textContent = "أولوية عالية";
        status.classList.add("overdue-status");
    } else {
        status.textContent = "قيد التنفيذ";
    }

    item.append(checkbox, name, status);

    return item;
}


// ============================
// SHOW HOME TASKS
// ============================

function showTasks() {
    const container = document.getElementById("taskList");
    const taskCount = document.getElementById("taskCount");
    const progressBar = document.getElementById("progressBar");

    if (!container || !taskCount || !progressBar) return;

    container.innerHTML = "";

    const overdue = getOverdueTasks();
    const todayTasks = sortTasksByPriority(getTodayTasks());

    if (overdue.length) {
        const title = document.createElement("h3");

        title.className = "task-group-title";
        title.textContent = `المهام المتأخرة (${overdue.length})`;

        container.appendChild(title);

        overdue.forEach(task => {
            container.appendChild(createTaskElement(task, true));
        });
    }

    const title = document.createElement("h3");

    title.className = "task-group-title";
    title.textContent = "مهام اليوم";

    container.appendChild(title);

    let completed = 0;

    todayTasks.forEach(task => {
        if (task.completed) completed++;

        container.appendChild(createTaskElement(task, false));
    });

    taskCount.textContent = `${completed} / ${todayTasks.length}`;

    const percentage = todayTasks.length
        ? completed / todayTasks.length * 100
        : 0;

    progressBar.style.width = percentage + "%";
}


// ============================
// FIND BACKLOG PART
// ============================

function findBacklogPart(task) {
    if (!task.backlogId) return null;

    const lecture = backlogData.find(
        item => item.id === task.backlogId
    );

    if (!lecture) return null;

    const part = lecture.parts.find(
        item => item.number === task.backlogPartNumber
    );

    if (!part) return null;

    return { lecture, part };
}


// ============================
// TOGGLE TASK
// ============================

function toggleTask(taskId) {
    for (const dateKey in taskData.tasks) {

        const task = taskData.tasks[dateKey].find(
            item => item.id === taskId
        );

        if (!task) continue;

        task.completed = !task.completed;

        const linkedPart = findBacklogPart(task);

        if (linkedPart) {
            linkedPart.part.completed = task.completed;
            saveBacklog();
            showBacklog();
        }

        break;
    }

    saveData();

    showTasks();
    showScheduleTasks();
    showReport();
}


// ============================
// NAVIGATION
// ============================

const sections = {
    schedule: document.getElementById("scheduleSection"),
    lectures: document.getElementById("lecturesSection"),
    report: document.getElementById("reportSection"),
    backlog: document.getElementById("backlogSection"),
    pomodoro: document.getElementById("pomodoroSection"),
    settings: document.getElementById("settingsSection")
};

function openSection(name) {
    const home = document.getElementById("homeSection");

    Object.values(sections).forEach(section => {
        if (section) section.classList.add("hidden");
    });

    if (!sections[name] || !home) {
        console.error("Section not found:", name);
        return;
    }

    home.classList.add("hidden");
    sections[name].classList.remove("hidden");

    if (name === "schedule") showScheduleTasks();
    if (name === "report") showReport();
    if (name === "backlog") showBacklog();

    sections[name].scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function goHome() {
    Object.values(sections).forEach(section => {
        if (section) section.classList.add("hidden");
    });

    document.getElementById("homeSection")?.classList.remove("hidden");

    window.scrollTo({ top: 0, behavior: "smooth" });
}

const buttons = {
    scheduleBtn: "schedule",
    lecturesBtn: "lectures",
    reportBtn: "report",
    backlogBtn: "backlog",
    pomodoroBtn: "pomodoro",
    settingsBtn: "settings"
};

Object.entries(buttons).forEach(([id, section]) => {
    document.getElementById(id)?.addEventListener("click", () => {
        openSection(section);
    });
});


// ============================
// WEEKLY SCHEDULE DISPLAY
// ============================

let selectedDay = getDayIndex(new Date());

function getTasksForSelectedDay() {
    const targetDate = getSelectedDate();
    const targetKey = getDateKey(targetDate);
    const todayKey = getDateKey(new Date());

    // لا نعيد بناء يوم ماضٍ محفوظ حتى لا نمسح سجله التاريخي.
    if (targetKey >= todayKey || !taskData.tasks[targetKey]) {
        createTasksForDate(targetDate);
    }

    return taskData.tasks[targetKey] || [];
}
