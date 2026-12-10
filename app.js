let topics = [];
let subjects = [];
const $ = id => document.getElementById(id);
const scriptUrl = document.currentScript?.src || location.href;
const dataUrl = file => new URL(file, scriptUrl).href;
const safe = value => value == null ? "" : String(value);

async function init() {
  try {
    $("count").textContent = "Загружаем базу знаний...";
    const [baseResponse, extraResponse, subjectResponse] = await Promise.all([
      fetch(dataUrl("topics.json")),
      fetch(dataUrl("topics-extra.json")).catch(() => null),
      fetch(dataUrl("subjects.json"))
    ]);
    if (!baseResponse.ok) throw new Error("topics.json: HTTP " + baseResponse.status);
    if (!subjectResponse.ok) throw new Error("subjects.json: HTTP " + subjectResponse.status);
    const base = await baseResponse.json();
    const extra = extraResponse && extraResponse.ok ? await extraResponse.json() : [];
    subjects = await subjectResponse.json();
    if (!Array.isArray(base) || !Array.isArray(extra) || !Array.isArray(subjects))
      throw new Error("Неверный формат JSON");
    const merged = new Map();
    [...base, ...extra].forEach(t => merged.set(t.id, t));
    topics = [...merged.values()];
    fillFilters();
    $("count").textContent = `В каталоге ${topics.length} тем по ${subjects.length} предметам`;
    render();
  } catch (e) {
    console.error(e);
    $("count").textContent = "Ошибка загрузки базы: " + e.message;
    $("results").textContent = "Проверь, что JSON-файлы находятся рядом с index.html и app.js.";
  }
}
function fillFilters() {
  $("subject").innerHTML = '<option value="">Все предметы</option>';
  $("grade").innerHTML = '<option value="">Все классы</option>';
  subjects.forEach(s => {
    const o = document.createElement("option");
    o.value = s.id; o.textContent = s.name; $("subject").append(o);
  });
  for (let n=1;n<=11;n++) {
    const o=document.createElement("option"); o.value=String(n);
    o.textContent=n+" класс"; $("grade").append(o);
  }
}
function subjectName(id) { return subjects.find(s=>s.id===id)?.name || safe(id); }
function render() {
  const q=$("q").value.trim().toLocaleLowerCase("ru");
  const g=$("grade").value, s=$("subject").value;
  const filtered=topics.filter(t=>{
    const hay=[t.title,t.summary,t.content,subjectName(t.subject)].map(safe).join(" ").toLocaleLowerCase("ru");
    return (!q || hay.includes(q)) && (!g || String(t.grade)===g) && (!s || t.subject===s);
  });
  $("results").innerHTML="";
  $("count").textContent=`Найдено тем: ${filtered.length} из ${topics.length}`;
  filtered.slice(0,250).forEach(t=>{
    const b=document.createElement("button"); b.className="topic"; b.type="button";
    const meta=document.createElement("span"); meta.className="meta";
    meta.textContent=`${t.grade} класс · ${subjectName(t.subject)}`;
    const title=document.createElement("strong"); title.textContent=safe(t.title);
    const summary=document.createElement("span"); summary.textContent=safe(t.summary);
    b.append(meta,title,summary); b.addEventListener("click",()=>openLesson(t));
    $("results").append(b);
  });
  if (!filtered.length) $("results").textContent="Ничего не найдено. Измени запрос или фильтры.";
}
function openLesson(t) {
  const lesson=$("lesson");
  const content=t.content ? `<div class="lesson-content">${safe(t.content)}</div>` :
    `<div class="lesson-content"><h3>Краткое описание</h3><p>${safe(t.summary)}</p><p>Подробная теория и упражнения для этой темы будут добавлены отдельным материалом.</p></div>`;
  lesson.innerHTML=`<button class="back-button" id="backButton" type="button">← Назад к каталогу</button>
    <div class="meta">${t.grade} класс · ${subjectName(t.subject)}</div><h2>${safe(t.title)}</h2>${content}`;
  lesson.classList.remove("hidden");
  lesson.scrollIntoView({behavior:"smooth",block:"start"});
  $("backButton").addEventListener("click",()=>{lesson.classList.add("hidden");lesson.innerHTML="";$("catalog").scrollIntoView({behavior:"smooth"});});
}
$("searchBtn").addEventListener("click",render);
$("q").addEventListener("keydown",e=>{if(e.key==="Enter")render();});
$("grade").addEventListener("change",render);
$("subject").addEventListener("change",render);
init();
