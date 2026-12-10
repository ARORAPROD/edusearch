
let topics = [];
let subjects = [];

const $ = (id) => document.getElementById(id);

const scriptUrl = document.currentScript?.src || location.href;

function getDataUrl(file) {
  return new URL(file, scriptUrl).href;
}

function safeText(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function escapeHTML(value) {
  return safeText(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

async function init() {
  const count = $("count");

  try {
    count.textContent = "Загружаем базу знаний...";

    const [topicsResponse, subjectsResponse] = await Promise.all([
      fetch(getDataUrl("topics.json")),
      fetch(getDataUrl("subjects.json"))
    ]);

    if (!topicsResponse.ok) {
      throw new Error("Не удалось загрузить topics.json: " + topicsResponse.status);
    }

    if (!subjectsResponse.ok) {
      throw new Error("Не удалось загрузить subjects.json: " + subjectsResponse.status);
    }

    const topicsData = await topicsResponse.json();
    const subjectsData = await subjectsResponse.json();

    topics = Array.isArray(topicsData) ? topicsData : topicsData.topics;
    subjects = Array.isArray(subjectsData) ? subjectsData : subjectsData.subjects;

    if (!Array.isArray(topics) || !Array.isArray(subjects)) {
      throw new Error("Неверный формат файлов JSON");
    }

    if (topics.length === 0) {
      throw new Error("База тем пуста");
    }

    fillFilters();

    count.textContent =
      `В каталоге ${topics.length} тем по ${subjects.length} предметам`;

    render();

  } catch (error) {
    console.error("EduSearch:", error);

    count.textContent = "Не удалось загрузить базу знаний: " + error.message;

    $("results").innerHTML =
      "<p>Проверь подключение к интернету и попробуй обновить страницу.</p>";
  }
}

function fillFilters() {
  const subjectSelect = $("subject");
  const gradeSelect = $("grade");

  subjectSelect.innerHTML = '<option value="">Все предметы</option>';
  gradeSelect.innerHTML = '<option value="">Все классы</option>';

  subjects.forEach(subject => {
    const option = document.createElement("option");
    option.value = subject.id;
    option.textContent = subject.name;
    subjectSelect.appendChild(option);
  });

  for (let grade = 1; grade <= 11; grade++) {
    const option = document.createElement("option");
    option.value = String(grade);
    option.textContent = grade + " класс";
    gradeSelect.appendChild(option);
  }
}

function subjectName(id) {
  const subject = subjects.find(item => item.id === id);
  return subject ? subject.name : safeText(id);
}

function render() {
  const query = $("q").value.trim().toLocaleLowerCase("ru");
  const grade = $("grade").value;
  const subject = $("subject").value;

  const filtered = topics.filter(topic => {
    const title = safeText(topic.title).toLocaleLowerCase("ru");
    const summary = safeText(topic.summary).toLocaleLowerCase("ru");
    const name = subjectName(topic.subject).toLocaleLowerCase("ru");
    const content = safeText(topic.content).toLocaleLowerCase("ru");

    const matchesQuery =
      !query ||
      title.includes(query) ||
      summary.includes(query) ||
      name.includes(query) ||
      content.includes(query);

    const matchesGrade =
      !grade || String(topic.grade) === grade;

    const matchesSubject =
      !subject || topic.subject === subject;

    return matchesQuery && matchesGrade && matchesSubject;
  });

  const results = $("results");
  results.innerHTML = "";

  $("count").textContent =
    `Найдено тем: ${filtered.length} из ${topics.length}`;

  filtered.slice(0, 180).forEach(topic => {
    const button = document.createElement("button");
    button.className = "topic";
    button.type = "button";

    const meta = document.createElement("span");
    meta.className = "meta";
    meta.textContent =
      `${topic.grade} класс · ${subjectName(topic.subject)}`;

    const title = document.createElement("strong");
    title.textContent = safeText(topic.title);

    const summary = document.createElement("span");
    summary.textContent = safeText(topic.summary);

    button.append(meta, title, summary);

    button.addEventListener("click", () => openLesson(topic));

    results.appendChild(button);
  });

  if (filtered.length === 0) {
    results.innerHTML =
      "<p>Ничего не найдено. Попробуй изменить запрос или фильтры.</p>";
  }

  if (filtered.length > 180) {
    const more = document.createElement("p");
    more.textContent =
      `Показаны первые 180 результатов из ${filtered.length}. Уточни поиск.`;
    results.appendChild(more);
  }
}

function openLesson(topic) {
  const lesson = $("lesson");

  let content = "";

  if (typeof topic.content === "string" && topic.content.trim()) {
    content = `<div class="lesson-content">${escapeHTML(topic.content)}</div>`;
  } else if (topic.content && typeof topic.content === "object") {
    content = `<div class="lesson-content">${escapeHTML(
      JSON.stringify(topic.content, null, 2)
    )}</div>`;
  } else {
    content = `
      <div class="lesson-content">
        <h3>Краткое описание</h3>
        <p>${escapeHTML(topic.summary)}</p>
        <p>Подробное объяснение этой темы ещё добавляется в базу знаний EduSearch.</p>
      </div>
    `;
  }

  lesson.innerHTML = `
    <button class="back-button" id="backButton" type="button">
      ← Назад к каталогу
    </button>
    <div class="meta">
      ${escapeHTML(topic.grade)} класс ·
      ${escapeHTML(subjectName(topic.subject))}
    </div>
    <h2>${escapeHTML(topic.title)}</h2>
    ${content}
  `;

  lesson.classList.remove("hidden");
  lesson.scrollIntoView({ behavior: "smooth", block: "start" });

  $("backButton").addEventListener("click", () => {
    lesson.classList.add("hidden");
    lesson.innerHTML = "";
    $("catalog").scrollIntoView({ behavior: "smooth" });
  });
}

$("searchBtn").addEventListener("click", render);

$("q").addEventListener("keydown", event => {
  if (event.key === "Enter") {
    render();
  }
});

$("grade").addEventListener("change", render);
$("subject").addEventListener("change", render);

init();
