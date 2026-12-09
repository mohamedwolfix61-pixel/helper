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
    ["مشاهدة محاضرة فيزياء", "مشاهدة محاضرة إنجليزي"],
    ["مشاهدة محاضرة تاريخ", "حل واجب فيزياء"],
    ["حل واجب عربي", "حل واجب إنجليزي"],
    ["مشاهدة محاضرة فيزياء", "مشاهدة محاضرة إنجليزي"],
    ["حل واجب تاريخ", "حل واجب فيزياء"],
    ["حل كتاب المصدر تاريخ", "حل واجب إنجليزي"]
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

// الجدول الافتراضي القديم: يُستخدم فقط للتعرف على النسخة الافتراضية
// وترحيلها للجدول الجديد دون المساس بأي جدول قام المستخدم بتعديله.
const oldDefaultStudyTable = [
    ["مشاهدة محاضرة عربي"],
    ["مشاهدة محاضرة إنجليزي", "مشاهدة محاضرة فيزياء"],
    ["مشاهدة محاضرة تاريخ", "حل واجب إنجليزي"],
    ["حل واجب عربي", "حل واجب فيزياء"],
    ["مشاهدة محاضرة إنجليزي", "مشاهدة محاضرة فيزياء"],
    ["حل واجب تاريخ", "حل واجب إنجليزي"],
    ["حل كتاب المصدر تاريخ", "حل واجب فيزياء"]
];

function scheduleMatchesNames(schedule, names) {
    if (!Array.isArray(schedule) || schedule.length !== 7) return false;

    return schedule.every((day, dayIndex) => {
        if (!Array.isArray(day) || day.length !== names[dayIndex].length) return false;
        return day.every((task, index) => {
            const taskName = typeof task === "string" ? task : task?.name;
            return taskName === names[dayIndex][index];
        });
    });
}

try {
    weeklySchedule = JSON.parse(localStorage.getItem(WEEKLY_KEY));
} catch (error) {
    console.error("تعذر تحميل جدول المذاكرة:", error);
}

if (!Array.isArray(weeklySchedule) || weeklySchedule.length !== 7) {
    weeklySchedule = studyTable.map(day => day.map(name => ({ name })));
} else if (scheduleMatchesNames(weeklySchedule, oldDefaultStudyTable)) {
    // تحديث الجدول الافتراضي القديم فقط؛ الجداول المخصصة تظل كما هي.
    weeklySchedule = studyTable.map(day => day.map(name => ({ name })));
}

let templateIdCounter = 0;
weeklySchedule = weeklySchedule.map((day, dayIndex) =>
    (Array.isArray(day) ? day : [])
        .map(task => {
            const name = typeof task === "string" ? task : task?.name;
            return name ? {
                name,
                templateId: (typeof task === "object" && task?.templateId)
                    ? task.templateId
                    : `template_${dayIndex}_${++templateIdCounter}_${Date.now()}`
            } : null;
        })
        .filter(Boolean)
);

// حفظ المعرفات الثابتة للقالب بعد أول تشغيل.
localStorage.setItem(WEEKLY_KEY, JSON.stringify(weeklySchedule));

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
// CREATE TASKS FOR DATE
// ============================

function createTasksForDate(date) {
    const dateKey = getDateKey(date);
    const dayIndex = getDayIndex(date);
    const templateTasks = weeklySchedule[dayIndex] || [];
    const existing = taskData.tasks[dateKey] || [];
    const usedOldTaskIds = new Set();

    // بناء مهام الجدول من القالب، مع الحفاظ على الإنجاز السابق.
    const regularTasks = templateTasks.map((templateTask, index) => {
        let oldTask = existing.find(task =>
            !task.backlogId &&
            !usedOldTaskIds.has(task.id) &&
            task.templateId === templateTask.templateId
        );

        // توافق مع المهام القديمة التي لم يكن لها templateId.
        if (!oldTask) {
            oldTask = existing.find(task =>
                !task.backlogId &&
                !usedOldTaskIds.has(task.id) &&
                !task.templateId &&
                task.name === templateTask.name
            );
        }

        if (oldTask) usedOldTaskIds.add(oldTask.id);

        return {
            id: oldTask?.id || `${dateKey}_${templateTask.templateId || index}`,
            templateId: templateTask.templateId,
            name: templateTask.name,
            completed: oldTask ? Boolean(oldTask.completed) : false,
            date: dateKey
        };
    });

    // مهام التراكمات تظل محفوظة ولا تتأثر بمزامنة الجدول.
    const backlogTasks = existing.filter(task => task.backlogId);

    taskData.tasks[dateKey] = [...regularTasks, ...backlogTasks];
    saveData();
}

// مزامنة نسخ يوم الأسبوع من اليوم فصاعدًا فقط، مع حفظ السجل التاريخي.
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

// ============================
// SMART TASK PRIORITY
// ============================

function getTaskSubject(taskName = "") {
    const name = String(taskName).toLowerCase();

    if (name.includes("فيزياء") || name.includes("physics")) return "فيزياء";
    if (name.includes("عربي") || name.includes("اللغة العربية") || name.includes("arabic")) return "عربي";
    if (name.includes("إنجليزي") || name.includes("انجليزي") || name.includes("اللغة الإنجليزية") || name.includes("english")) return "إنجليزي";
    if (name.includes("تاريخ") || name.includes("history")) return "تاريخ";

    return null;
}

function isHomeworkTask(taskName = "") {
    const name = String(taskName);
    return name.includes("حل واجب") || name.includes("حل كتاب المصدر") || name.includes("واجب");
}

function isLectureTask(taskName = "") {
    const name = String(taskName);
    return name.includes("محاضرة") || name.includes("مشاهدة");
}

function getTaskPriority(task) {
    const todayKey = getDateKey(new Date());
    const taskDate = task.date || todayKey;
    const overdue = taskDate < todayKey && !task.completed;
    const subject = getTaskSubject(task.name);

    let score = overdue ? 60 : 30;
    let reason = overdue ? "مهمة متأخرة" : "مهمة عادية";

    // الواجب المتأخر يرتفع لأولوية عاجلة إذا كانت محاضرة المادة قريبة.
    if (overdue && isHomeworkTask(task.name) && subject) {
        let nearestLectureDays = Infinity;

        // فحص القالب الأسبوعي مباشرة حتى لو لم تُنشأ مهام الأيام القادمة بعد.
        for (let dayGap = 0; dayGap <= 3; dayGap++) {
            const futureDate = new Date();
            futureDate.setHours(0, 0, 0, 0);
            futureDate.setDate(futureDate.getDate() + dayGap);

            const futureDayTasks = weeklySchedule[getDayIndex(futureDate)] || [];
            const hasUpcomingLecture = futureDayTasks.some(item =>
                isLectureTask(item.name) && getTaskSubject(item.name) === subject
            );

            if (hasUpcomingLecture) {
                nearestLectureDays = dayGap;
                break;
            }
        }

        // فحص المهام الفعلية أيضًا، بما فيها المحاضرات المضافة كتخصيصات.
        for (const [dateKey, tasks] of Object.entries(taskData.tasks)) {
            if (dateKey < todayKey) continue;

            for (const item of tasks) {
                if (item.completed || !isLectureTask(item.name)) continue;
                if (getTaskSubject(item.name) !== subject) continue;

                const dayGap = Math.round(
                    (new Date(`${dateKey}T00:00:00`) - new Date(`${todayKey}T00:00:00`)) / 86400000
                );

                if (dayGap >= 0 && dayGap < nearestLectureDays) {
                    nearestLectureDays = dayGap;
                }
            }
        }

        if (nearestLectureDays <= 3) {
            score = 100;
            reason = "واجب متأخر قبل محاضرة قريبة";
        } else {
            score = 85;
            reason = "واجب متأخر";
        }
    }

    return { score, reason };
}

function sortTasksByPriority(tasks) {
    return [...tasks].sort((a, b) => {
        const priorityDifference = getTaskPriority(b).score - getTaskPriority(a).score;
        if (priorityDifference !== 0) return priorityDifference;
        return String(a.date || "").localeCompare(String(b.date || ""));
    });
}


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
    checkbox.addEventListener("change", () => toggleTask(task.id));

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


// ============================
// DELETE SCHEDULE TASK
// ============================

function deleteScheduleTask(taskId) {
    const targetDate = getSelectedDate();
    const targetKey = getDateKey(targetDate);
    const dayTasks = taskData.tasks[targetKey] || [];
    const task = dayTasks.find(item => item.id === taskId);

    if (!task) return;

    // حذف جزء تراكمات من يومه فقط، مع إتاحة إعادة توزيعه.
    if (task.backlogId) {
        const linkedPart = findBacklogPart(task);

        if (linkedPart) {
            linkedPart.part.assignedDate = null;
            linkedPart.part.taskId = null;
        }

        taskData.tasks[targetKey] = dayTasks.filter(item => item.id !== taskId);
        saveBacklog();
        saveData();
    } else {
        const templateIndex = (weeklySchedule[selectedDay] || []).findIndex(
            item => task.templateId
                ? item.templateId === task.templateId
                : item.name === task.name
        );

        if (templateIndex !== -1) {
            weeklySchedule[selectedDay].splice(templateIndex, 1);
            saveWeeklySchedule();
        }

        // إزالة المهمة من نسخ هذا اليوم وما بعده فقط؛ التاريخ السابق محفوظ.
        syncScheduleDayInstances(selectedDay);
    }

    showBacklog();
    showTasks();
    showScheduleTasks();
    showReport();
}


// ============================
// SHOW SCHEDULE TASKS
// ============================

function showScheduleTasks() {
    const list = document.getElementById("scheduleTaskList");
    const dayName = document.getElementById("selectedDayName");
    const count = document.getElementById("scheduleTaskCount");

    if (!list || !dayName || !count) return;

    dayName.textContent = weekNames[selectedDay];

    const tasks = getTasksForSelectedDay();

    const completed = tasks.filter(task => task.completed).length;
    const total = tasks.length;
    const remaining = total - completed;

    const rate = total
        ? Math.round(completed / total * 100)
        : 0;

    count.textContent = `${completed} / ${total} مكتمل`;

    const totalElement = document.getElementById("totalTasks");
    const completedElement = document.getElementById("completedTasks");
    const remainingElement = document.getElementById("remainingTasks");
    const rateElement = document.getElementById("completionRate");
    const progressBar = document.getElementById("scheduleProgressBar");

    if (totalElement) totalElement.textContent = total;
    if (completedElement) completedElement.textContent = completed;
    if (remainingElement) remainingElement.textContent = remaining;
    if (rateElement) rateElement.textContent = rate + "%";
    if (progressBar) progressBar.style.width = rate + "%";

    list.innerHTML = "";

    if (!total) {
        list.innerHTML = "<p>لا توجد مهام لهذا اليوم.</p>";
        return;
    }

    tasks.forEach(task => {

        const div = document.createElement("div");
        div.className = "schedule-task";

        const label = document.createElement("label");
        label.className = "schedule-task-label";

        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.checked = task.completed;

        // يمكن تسجيل الإنجاز أو إلغاءه لأي تاريخ: ماضٍ أو حاضر أو مستقبل.
        checkbox.addEventListener("change", () => {
            toggleTask(task.id);
        });

        const span = document.createElement("span");
        span.textContent = task.name;

        if (task.completed) {
            span.classList.add("completed-task");
        }

        label.append(checkbox, span);

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.className = "delete-schedule-task";
        deleteButton.innerHTML = '<i class="fa-solid fa-trash"></i>';
        deleteButton.title = "حذف المهمة";

        deleteButton.addEventListener("click", () => {
            if (confirm("هل تريد حذف هذه المهمة من الجدول؟")) {
                deleteScheduleTask(task.id);
            }
        });

        div.append(label, deleteButton);
        list.appendChild(div);
    });
}


// ============================
// SELECT DAY
// ============================

document.querySelectorAll(".day-btn").forEach(button => {

    button.addEventListener("click", () => {

        selectedDay = Number(button.dataset.day);

        document.querySelectorAll(".day-btn").forEach(btn => {
            btn.classList.remove("active");
        });

        button.classList.add("active");

        showScheduleTasks();
    });
});


// ============================
// ADD SCHEDULE TASK
// ============================

function addScheduleTask() {
    const input = document.getElementById("newScheduleTask");
    if (!input) return;

    const name = input.value.trim();

    if (!name) {
        alert("اكتب اسم المهمة أولاً");
        return;
    }

    weeklySchedule[selectedDay].push({
        name,
        templateId: `template_${selectedDay}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    });

    saveWeeklySchedule();
    syncScheduleDayInstances(selectedDay);

    input.value = "";
    showScheduleTasks();
    showTasks();
    showReport();
}

document.getElementById("addScheduleTask")?.addEventListener(
    "click",
    addScheduleTask
);

document.getElementById("newScheduleTask")?.addEventListener(
    "keydown",
    event => {
        if (event.key === "Enter") addScheduleTask();
    }
);


// ============================
// PERFORMANCE REPORT
// ============================

function showReport() {

    const todayKey = getDateKey(new Date());
    const todayTasks = taskData.tasks[todayKey] || [];

    const total = todayTasks.length;

    const completed = todayTasks.filter(
        task => task.completed
    ).length;

    const remaining = total - completed;

    const rate = total
        ? Math.round(completed / total * 100)
        : 0;

    const reportElements = {
        reportTotal: total,
        reportCompleted: completed,
        reportRemaining: remaining,
        reportRate: rate + "%"
    };

    Object.entries(reportElements).forEach(([id, value]) => {
        const element = document.getElementById(id);

        if (element) element.textContent = value;
    });

    const progressBar = document.getElementById("reportProgressBar");

    if (progressBar) {
        progressBar.style.width = rate + "%";
    }

    let message = "ابدأ إنجاز مهامك!";

    if (rate === 100 && total > 0) {
        message = "رائع! لقد أكملت جميع مهام اليوم.";
    } else if (rate >= 75) {
        message = "أداء ممتاز! اقتربت من إنهاء مهامك.";
    } else if (rate >= 40) {
        message = "أنت تتقدم بشكل جيد، استمر.";
    } else if (rate > 0) {
        message = "بداية جيدة، واصل التقدم.";
    }

    const messageElement = document.getElementById("reportMessage");

    if (messageElement) {
        messageElement.textContent = message;
    }

    const weeklyReport = document.getElementById("weeklyReport");

    if (!weeklyReport) return;

    weeklyReport.innerHTML = "";

    for (let i = 6; i >= 0; i--) {

        const date = new Date();
        date.setDate(date.getDate() - i);

        const dateKey = getDateKey(date);
        const tasks = taskData.tasks[dateKey] || [];

        const dayTotal = tasks.length;

        const dayCompleted = tasks.filter(
            task => task.completed
        ).length;

        const dayRate = dayTotal
            ? Math.round(dayCompleted / dayTotal * 100)
            : 0;

        const day = document.createElement("div");
        day.className = "report-day";

        const info = document.createElement("div");
        info.className = "report-day-info";

        const dayName = document.createElement("span");
        dayName.textContent = weekNames[getDayIndex(date)];

        const stats = document.createElement("span");
        stats.textContent = `${dayCompleted}/${dayTotal} (${dayRate}%)`;

        info.append(dayName, stats);

        const bar = document.createElement("div");
        bar.className = "report-day-bar";

        const fill = document.createElement("div");
        fill.style.width = dayRate + "%";

        bar.appendChild(fill);
        day.append(info, bar);

        weeklyReport.appendChild(day);
    }
}


// ============================
// BACKLOG: SYNC PART
// ============================

function syncBacklogPart(part, lecture) {

    if (!part.taskId) return;

    for (const dateKey in taskData.tasks) {

        const task = taskData.tasks[dateKey].find(
            item => item.id === part.taskId
        );

        if (task) {
            task.completed = part.completed;
            break;
        }
    }

    saveData();
}


// ============================
// ADD BACKLOG
// ============================

function addBacklog() {

    const nameInput = document.getElementById("backlogName");
    const subjectInput = document.getElementById("backlogSubject");
    const partsInput = document.getElementById("backlogParts");

    const name = nameInput.value.trim();
    const subject = subjectInput.value;
    const parts = Number(partsInput.value);

    if (
        !name ||
        !subject ||
        !partsInput.value ||
        !Number.isInteger(parts) ||
        parts < 1 ||
        parts > 50
    ) {
        alert("من فضلك أدخل بيانات المحاضرة بشكل صحيح.");
        return;
    }

    const lecture = {
        id: Date.now(),
        name,
        subject,
        parts: Array.from({ length: parts }, (_, index) => ({
            number: index + 1,
            completed: false,
            assignedDate: null,
            taskId: null
        }))
    };

    backlogData.push(lecture);

    saveBacklog();
    showBacklog();

    nameInput.value = "";
    subjectInput.value = "";
    partsInput.value = "";
}


// ============================
// DELETE BACKLOG LECTURE
// ============================

function deleteBacklogLecture(lectureId) {

    const lecture = backlogData.find(
        item => item.id === lectureId
    );

    if (!lecture) return;

    if (!confirm("هل تريد حذف المحاضرة وكل أجزائها من الجدول؟")) {
        return;
    }

    // حذف كل المهام المرتبطة بالمحاضرة
    for (const dateKey in taskData.tasks) {

        taskData.tasks[dateKey] = taskData.tasks[dateKey].filter(
            task => task.backlogId !== lectureId
        );
    }

    // حذف المحاضرة من التراكمات
    backlogData = backlogData.filter(
        item => item.id !== lectureId
    );

    saveBacklog();
    saveData();

    showBacklog();
    showTasks();
    showScheduleTasks();
    showReport();
}


// ============================
// SHOW BACKLOG
// ============================

function showBacklog() {

    const list = document.getElementById("backlogList");

    if (!list) return;

    list.innerHTML = "";

    let totalParts = 0;
    let completedParts = 0;

    if (!backlogData.length) {
        list.innerHTML = "<p>لا توجد محاضرات متراكمة حتى الآن.</p>";
    }

    backlogData.forEach(lecture => {

        const done = lecture.parts.filter(
            part => part.completed
        ).length;

        const count = lecture.parts.length;

        totalParts += count;
        completedParts += done;

        const card = document.createElement("div");
        card.className = "backlog-lecture";

        const title = document.createElement("h4");
        title.textContent = lecture.name;

        const subject = document.createElement("p");
        subject.textContent = lecture.subject;

        const progress = document.createElement("p");
        progress.textContent = `الإنجاز: ${done} من ${count}`;

        const partsContainer = document.createElement("div");
        partsContainer.className = "backlog-parts";

        lecture.parts.forEach(part => {

            const label = document.createElement("label");
            label.className = "backlog-part";

            const checkbox = document.createElement("input");

            checkbox.type = "checkbox";
            checkbox.checked = part.completed;

            checkbox.addEventListener("change", () => {

                part.completed = checkbox.checked;

                // مزامنة المهمة في الجدول
                syncBacklogPart(part, lecture);

                saveBacklog();

                showBacklog();
                showTasks();
                showScheduleTasks();
                showReport();
            });

            const text = document.createElement("span");

            text.textContent = `الجزء ${part.number}`;

            label.append(checkbox, text);

            partsContainer.appendChild(label);
        });

        const deleteButton = document.createElement("button");

        deleteButton.textContent = "حذف المحاضرة";
        deleteButton.className = "deleteBacklogBtn";

        deleteButton.addEventListener("click", () => {
            deleteBacklogLecture(lecture.id);
        });

        card.append(
            title,
            subject,
            progress,
            partsContainer,
            deleteButton
        );

        list.appendChild(card);
    });

    const remaining = totalParts - completedParts;

    const totalElement = document.getElementById("backlogTotal");
    const completedElement = document.getElementById("backlogCompleted");
    const remainingElement = document.getElementById("backlogRemaining");

    if (totalElement) totalElement.textContent = backlogData.length;
    if (completedElement) completedElement.textContent = completedParts;
    if (remainingElement) remainingElement.textContent = remaining;
}


// ============================
// SMART BACKLOG DISTRIBUTION
// ============================

function distributeBacklog() {

    let distributedCount = 0;
    let remainingCount = 0;

    const today = new Date();

    if (!Array.isArray(weeklySchedule)) {
        alert("جدول المذاكرة غير متاح!");
        return;
    }

    backlogData.forEach(lecture => {

        const unassignedParts = lecture.parts.filter(
            part => !part.assignedDate
        );

        let partIndex = 0;

        for (
            let i = 0;
            i < 60 && partIndex < unassignedParts.length;
            i++
        ) {

            const targetDate = new Date(today);
            targetDate.setDate(today.getDate() + i);

            const dayIndex = getDayIndex(targetDate);
            const dateKey = getDateKey(targetDate);

            const dayTasks = weeklySchedule[dayIndex] || [];

            // البحث عن يوم يحتوي على المادة
            const hasSubject = dayTasks.some(task => {

                const taskName = typeof task === "string"
                    ? task
                    : task.name;

                return taskName &&
                    taskName.includes(lecture.subject);
            });

            if (!hasSubject) continue;

            // إنشاء مهام اليوم الأساسية عند الحاجة
            createTasksForDate(targetDate);

            const part = unassignedParts[partIndex];

            const taskId = `backlog_${lecture.id}_${part.number}`;

            // منع تكرار نفس الجزء
            const alreadyExists = taskData.tasks[dateKey].some(
                task => task.id === taskId
            );

            if (alreadyExists) {
                part.assignedDate = dateKey;
                part.taskId = taskId;
                partIndex++;
                continue;
            }

            taskData.tasks[dateKey].push({

                id: taskId,

                name: `${lecture.name} - الجزء ${part.number}`,

                completed: Boolean(part.completed),

                date: dateKey,

                backlogId: lecture.id,

                backlogPartNumber: part.number

            });

            part.assignedDate = dateKey;
            part.taskId = taskId;

            distributedCount++;
            partIndex++;
        }

        remainingCount += unassignedParts.length - partIndex;
    });

    saveBacklog();
    saveData();

    showBacklog();
    showTasks();
    showScheduleTasks();
    showReport();

    if (distributedCount > 0) {

        alert(
            `تم توزيع ${distributedCount} جزء بنجاح!\n` +
            `الأجزاء التي لم يتم توزيعها: ${remainingCount}`
        );

    } else {

        alert(
            "لم يتم توزيع أي أجزاء جديدة.\n" +
            "قد تكون جميع الأجزاء موزعة بالفعل، أو لا توجد أيام مناسبة للمادة."
        );
    }
}


// ============================
// START APP
// ============================

document.querySelector(
    `.day-btn[data-day="${selectedDay}"]`
)?.classList.add("active");

showTasks();
showScheduleTasks();
showBacklog();

setInterval(() => {

    const oldDate = taskData.lastProcessedDate;

    processDates();

    if (oldDate !== taskData.lastProcessedDate) {
        showTasks();
        showScheduleTasks();
        showReport();
    }

}, 30000);


// =========================
// LECTURES SYSTEM
// =========================

const subjectNames = {
    physics: "الفيزياء",
    arabic: "اللغة العربية",
    english: "اللغة الإنجليزية",
    history: "التاريخ"
};

let lecturesData = JSON.parse(
    localStorage.getItem("mednex.lectures.v1")
) || {
    physics: [],
    arabic: [],
    english: [],
    history: []
};

function saveLectures() {
    localStorage.setItem(
        "mednex.lectures.v1",
        JSON.stringify(lecturesData)
    );
}

function openSubject(subject) {
    if (!lecturesData[subject]) return;

    document.querySelector(".subjects-grid").classList.add("hidden");
    document.querySelector(".lecture-stats").classList.add("hidden");

    document.getElementById("subjectLectures").classList.remove("hidden");

    document.getElementById("subjectTitle").textContent =
        subjectNames[subject];

    showLectures(subject);
}

function closeSubject() {
    document.getElementById("subjectLectures").classList.add("hidden");

    document.querySelector(".subjects-grid").classList.remove("hidden");
    document.querySelector(".lecture-stats").classList.remove("hidden");
}


function showLectures(subject) {
    const list = document.getElementById("lecturesList");

    list.innerHTML = "";

    if (lecturesData[subject].length === 0) {
        list.innerHTML = "<p>لا توجد محاضرات مضافة حتى الآن.</p>";
        return;
    }

    lecturesData[subject].forEach((lecture, index) => {
        const item = document.createElement("div");
        item.className = "lecture-item";

        const title = document.createElement("h3");
        title.textContent = lecture.name;

        const teacher = document.createElement("p");
        teacher.textContent = lecture.teacher || "لم يتم تحديد المدرس";

        const status = document.createElement("p");
        status.textContent = lecture.completed
            ? "تمت المشاهدة"
            : "لم تُشاهد بعد";

        const completeBtn = document.createElement("button");
        completeBtn.textContent = lecture.completed
            ? "إلغاء الإكمال"
            : "تمت المشاهدة";

        completeBtn.onclick = function () {
            lecture.completed = !lecture.completed;
            saveLectures();
            updateLectureStats();
            showLectures(subject);
        };

        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "حذف";
        deleteBtn.onclick = function () {
            if (confirm("هل تريد حذف هذه المحاضرة؟")) {
                lecturesData[subject].splice(index, 1);
                saveLectures();
                updateLectureStats();
                showLectures(subject);
            }
        };

        item.append(title, teacher, status, completeBtn, deleteBtn);

        if (lecture.link) {
            const linkBtn = document.createElement("a");
            linkBtn.href = lecture.link;
            linkBtn.target = "_blank";
            linkBtn.rel = "noopener noreferrer";
            linkBtn.textContent = "فتح المحاضرة";
            item.appendChild(linkBtn);
        }

        list.appendChild(item);
    });
}

function updateLectureStats() {
    let total = 0;
    let completed = 0;

    for (const subject in lecturesData) {
        total += lecturesData[subject].length;

        completed += lecturesData[subject].filter(
            lecture => lecture.completed
        ).length;

        const countElement = document.getElementById(
            subject + "Count"
        );

        if (countElement) {
            countElement.textContent =
                lecturesData[subject].length + " محاضرة";
        }
    }

    document.getElementById("totalLectures").textContent = total;
    document.getElementById("completedLectures").textContent = completed;
}

updateLectureStats();


// =========================
// ADD NEW LECTURE
// =========================

let currentSubject = null;

// تحديد المادة المفتوحة
const oldOpenSubject = openSubject;

openSubject = function (subject) {
    currentSubject = subject;
    oldOpenSubject(subject);
};

// إضافة محاضرة
function addLecture() {
    const nameInput = document.getElementById("lectureName");
    const teacherInput = document.getElementById("lectureTeacher");
    const linkInput = document.getElementById("lectureLink");

    const name = nameInput.value.trim();
    const teacher = teacherInput.value.trim();
    const link = linkInput.value.trim();

    if (!name) {
        alert("اكتب اسم المحاضرة أولاً");
        return;
    }

    lecturesData[currentSubject].push({
        id: Date.now(),
        name: name,
        teacher: teacher,
        link: link,
        completed: false
    });

    saveLectures();
    updateLectureStats();
    showLectures(currentSubject);

    nameInput.value = "";
    teacherInput.value = "";
    linkInput.value = "";

    alert("تمت إضافة المحاضرة بنجاح");
}


// =========================
// MEDNEX POMODORO SYSTEM
// =========================

let pomoSettings = JSON.parse(
    localStorage.getItem("mednex.pomodoro.settings")
) || {
    focus: 25,
    short: 5,
    long: 15
};

let pomoMode = "focus";
let pomoRemaining = pomoSettings.focus * 60;
let pomoInterval = null;


// ============================
// DAILY POMODORO SESSIONS
// ============================

function getTodayDate() {
    const now = new Date();

    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function checkNewDay() {
    const today = getTodayDate();

    const savedDate = localStorage.getItem(
        "mednex.pomodoro.date"
    );

    if (savedDate !== today) {
        pomoSessionsCount = 0;

        localStorage.setItem(
            "mednex.pomodoro.sessions",
            "0"
        );

        localStorage.setItem(
            "mednex.pomodoro.date",
            today
        );

        updatePomoDisplay();
    }
}

// استعادة عدد جلسات اليوم
let pomoSessionsCount = Number(
    localStorage.getItem("mednex.pomodoro.sessions")
) || 0;

checkNewDay();

// فحص اليوم باستمرار حتى لو الصفحة مفتوحة
setInterval(checkNewDay, 30000);

// عرض الوقت
function updatePomoDisplay() {
    const minutes = Math.floor(pomoRemaining / 60);
    const seconds = pomoRemaining % 60;

    document.getElementById("pomoTime").textContent =
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");

    document.getElementById("pomoSessions").textContent =
        pomoSessionsCount;
}

// اختيار الوضع
function setPomoMode(mode) {
    clearInterval(pomoInterval);
    pomoInterval = null;

    pomoMode = mode;

    const modes = {
        focus: pomoSettings.focus,
        short: pomoSettings.short,
        long: pomoSettings.long
    };

    pomoRemaining = modes[mode] * 60;

    document.querySelectorAll(".pomo-mode").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.mode === mode
        );
    });

    const statusNames = {
        focus: "وقت التركيز",
        short: "راحة قصيرة",
        long: "راحة طويلة"
    };

    document.getElementById("pomoStatus").textContent =
        statusNames[mode];

    document.getElementById("pomoStart").innerHTML =
        '<i class="fa-solid fa-play"></i> تشغيل';

    updatePomoDisplay();
}

// تشغيل المؤقت
function startPomodoro() {
    if (pomoInterval) return;
    if (pomoRemaining <= 0) return;

    // صوت بدء أو استكمال الجلسة
    playPomoSound("start");

    document.getElementById("pomoStart").innerHTML =
        '<i class="fa-solid fa-play"></i> يعمل الآن';

    pomoInterval = setInterval(() => {
        pomoRemaining--;

        updatePomoDisplay();

        if (pomoRemaining <= 0) {
            clearInterval(pomoInterval);
            pomoInterval = null;

            if (pomoMode === "focus") {
                pomoSessionsCount++;

                localStorage.setItem(
                    "mednex.pomodoro.sessions",
                    pomoSessionsCount
                );
            }

            // صوت الإنجاز
            playPomoSound("complete");

            document.getElementById("pomoStatus").textContent =
                "انتهى الوقت! أحسنت.";

            document.getElementById("pomoStart").innerHTML =
                '<i class="fa-solid fa-play"></i> تشغيل';

            updatePomoDisplay();

            alert("🏆 انتهت الجلسة! أحسنت.");
        }
    }, 1000);
}

// إيقاف مؤقت
function pausePomodoro() {
    clearInterval(pomoInterval);
    pomoInterval = null;

    document.getElementById("pomoStart").innerHTML =
        '<i class="fa-solid fa-play"></i> استكمال';
}

// إعادة ضبط
function resetPomodoro() {
    clearInterval(pomoInterval);
    pomoInterval = null;

    const modes = {
        focus: pomoSettings.focus,
        short: pomoSettings.short,
        long: pomoSettings.long
    };

    pomoRemaining = modes[pomoMode] * 60;

    document.getElementById("pomoStart").innerHTML =
        '<i class="fa-solid fa-play"></i> تشغيل';

    updatePomoDisplay();
}

// حفظ إعدادات الوقت
function savePomoSettings() {
    const focus = Number(
        document.getElementById("focusMinutes").value
    );

    const short = Number(
        document.getElementById("shortMinutes").value
    );

    const long = Number(
        document.getElementById("longMinutes").value
    );

    if (
        !Number.isInteger(focus) || focus < 1 || focus > 180 ||
        !Number.isInteger(short) || short < 1 || short > 60 ||
        !Number.isInteger(long) || long < 1 || long > 90
    ) {
        alert("تأكد من إدخال أوقات صحيحة.");
        return;
    }

    pomoSettings = { focus, short, long };

    localStorage.setItem(
        "mednex.pomodoro.settings",
        JSON.stringify(pomoSettings)
    );

    setPomoMode(pomoMode);

    alert("تم حفظ إعدادات المؤقت.");
}

// تحميل الإعدادات
document.getElementById("focusMinutes").value =
    pomoSettings.focus;

document.getElementById("shortMinutes").value =
    pomoSettings.short;

document.getElementById("longMinutes").value =
    pomoSettings.long;

updatePomoDisplay();


// =========================
// POMODORO SOUND SYSTEM
// =========================

let pomoAudioContext = null;

function playPomoSound(type) {
    // التحقق من إعدادات الصوت العامة
    if (mednexSettings && !mednexSettings.sounds) return;

    const soundEnabled =
        document.getElementById("pomoSoundEnabled");

    const volumeInput =
        document.getElementById("pomoVolume");

    if (soundEnabled && !soundEnabled.checked) return;

    const volume = volumeInput
        ? Number(volumeInput.value) / 100
        : 0.6;
    const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

    if (!AudioContextClass) return;

    if (!pomoAudioContext) {
        pomoAudioContext = new AudioContextClass();
    }

    if (pomoAudioContext.state === "suspended") {
        pomoAudioContext.resume();
    }

    const ctx = pomoAudioContext;

    // صوت واحد بتردد ومدة محددين
    function playNote(frequency, startTime, duration) {
        const oscillator = ctx.createOscillator();
        const gain = ctx.createGain();

        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(
            frequency,
            startTime
        );

        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.exponentialRampToValueAtTime(
            0.18 * volume,
            startTime + 0.03
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            startTime + duration
        );

        oscillator.connect(gain);
        gain.connect(ctx.destination);

        oscillator.start(startTime);
        oscillator.stop(startTime + duration);
    }

    const now = ctx.currentTime;

    if (type === "start") {
        // نغمة صاعدة لبداية الجلسة
        playNote(523.25, now, 0.18);
        playNote(659.25, now + 0.16, 0.22);
    }

    if (type === "complete") {
        // نغمة إنجاز مميزة
        playNote(523.25, now, 0.22);
        playNote(659.25, now + 0.2, 0.22);
        playNote(783.99, now + 0.4, 0.35);
    }
}


// =========================
// POMODORO SOUND CONTROLS
// =========================

const pomoVolume = document.getElementById("pomoVolume");
const volumeValue = document.getElementById("volumeValue");
const pomoSoundEnabled = document.getElementById("pomoSoundEnabled");

if (pomoVolume && volumeValue) {
    pomoVolume.addEventListener("input", function () {
        volumeValue.textContent = this.value + "%";

        localStorage.setItem(
            "mednex.pomodoro.volume",
            this.value
        );
    });
}

if (pomoSoundEnabled) {
    pomoSoundEnabled.addEventListener("change", function () {
        localStorage.setItem(
            "mednex.pomodoro.sound",
            this.checked
        );
    });
}

// استعادة الإعدادات
const savedVolume = localStorage.getItem("mednex.pomodoro.volume");
const savedSound = localStorage.getItem("mednex.pomodoro.sound");

if (pomoVolume && savedVolume !== null) {
    pomoVolume.value = savedVolume;
    volumeValue.textContent = savedVolume + "%";
}

if (pomoSoundEnabled && savedSound !== null) {
    pomoSoundEnabled.checked = savedSound === "true";
}

// تجربة الصوت
function testPomoSound() {
    playPomoSound("complete");
}



// =========================
// MEDNEX SETTINGS SYSTEM
// =========================

// تحميل الإعدادات
let mednexSettings = JSON.parse(
    localStorage.getItem("mednex.settings.v1")
) || {
    userName: "",
    theme: "dark",
    notifications: true,
    sounds: true
};

// حفظ الإعدادات
function saveMednexSettings() {
    localStorage.setItem(
        "mednex.settings.v1",
        JSON.stringify(mednexSettings)
    );
}

// حفظ الاسم
function saveUserSettings() {
    const name = document.getElementById("userName").value.trim();

    if (!name) {
        alert("اكتب اسم المستخدم أولاً");
        return;
    }

    mednexSettings.userName = name;

    saveMednexSettings();

    alert("تم حفظ الاسم بنجاح");
}

// تطبيق المظهر
function applyMednexTheme() {
    document.body.classList.toggle(
        "light-theme",
        mednexSettings.theme === "light"
    );
}

// حفظ المظهر
function saveThemeSettings() {
    mednexSettings.theme =
        document.getElementById("themeSelect").value;

    saveMednexSettings();
    applyMednexTheme();

    alert("تم تطبيق المظهر بنجاح");
}

// حفظ التنبيهات
function saveNotificationSettings() {
    mednexSettings.notifications =
        document.getElementById("notificationsEnabled").checked;

    mednexSettings.sounds =
        document.getElementById("soundsEnabled").checked;

    saveMednexSettings();

    alert("تم حفظ إعدادات التنبيهات");
}

// تحميل الإعدادات عند فتح الموقع
function loadMednexSettings() {
    document.getElementById("userName").value =
        mednexSettings.userName;

    document.getElementById("themeSelect").value =
        mednexSettings.theme;

    document.getElementById("notificationsEnabled").checked =
        mednexSettings.notifications;

    document.getElementById("soundsEnabled").checked =
        mednexSettings.sounds;

    applyMednexTheme();
}

loadMednexSettings();
