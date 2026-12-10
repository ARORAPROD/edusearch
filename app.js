let topics=[],subjects=[];
const $=id=>document.getElementById(id);
async function init(){
 try{
  const [t,s]=await Promise.all([fetch('database/topics.json'),fetch('database/subjects.json')]);
  if(!t.ok||!s.ok)throw Error('Не удалось загрузить JSON');
  topics=await t.json();subjects=await s.json();
  subjects.forEach(s=>{let o=document.createElement('option');o.value=s.id;o.textContent=s.name;$('subject').append(o)});
  for(let n=1;n<=11;n++){let o=document.createElement('option');o.value=n;o.textContent=n+' класс';$('grade').append(o)}
  $('count').textContent=`В каталоге ${topics.length} тем по ${subjects.length} предметам`;
  render();
 }catch(e){$('count').textContent='Ошибка загрузки базы. Проверь, что папка database загружена в репозиторий.'}
}
function render(){
 let q=$('q').value.trim().toLocaleLowerCase('ru'),g=$('grade').value,s=$('subject').value;
 let filtered=topics.filter(t=>(!g||String(t.grade)===g)&&(!s||t.subject===s)&&(!q||t.title.toLocaleLowerCase('ru').includes(q)||t.summary.toLocaleLowerCase('ru').includes(q)||subjectName(t.subject).toLocaleLowerCase('ru').includes(q)));
 $('results').innerHTML='';
 $('count').textContent=`Найдено тем: ${filtered.length} из ${topics.length}`;
 filtered.slice(0,180).forEach(t=>{
  let b=document.createElement('button');b.className='topic';
  let strong=document.createElement('strong');strong.textContent=t.title;
  let meta=document.createElement('span');meta.className='meta';meta.textContent=`${t.grade} класс · ${subjectName(t.subject)}`;
  b.append(meta,strong);b.onclick=()=>openLesson(t);$('results').append(b);
 });
 if(!filtered.length)$('results').innerHTML='<p>Ничего не найдено. Попробуй другое название или сними фильтры.</p>';
}
function subjectName(id){return subjects.find(s=>s.id===id)?.name||id}
function openLesson(t){
 let box=$('lesson');box.classList.remove('hidden');box.innerHTML='';
 let back=document.createElement('button');back.className='back';back.textContent='← Назад к каталогу';back.onclick=()=>box.classList.add('hidden');box.append(back);
 let h=document.createElement('h2');h.textContent=t.title;box.append(h);
 let meta=document.createElement('p');meta.className='meta';meta.textContent=`${t.grade} класс · ${subjectName(t.subject)}`;box.append(meta);
 if(t.content){
  addText(box,'Простое объяснение',t.content.explanation);
  addText(box,'Представь себе',t.content.analogy);
  addText(box,'Главное правило',t.content.rule,'formula');
  addText(box,'Пример',t.content.example);
  addText(box,'На что обратить внимание',t.content.mistake);
  if(t.content.question){
   let quiz=document.createElement('div');quiz.className='quiz';let q=document.createElement('h3');q.textContent='Проверь себя';quiz.append(q);
   let p=document.createElement('p');p.textContent=t.content.question;quiz.append(p);
   t.content.answers.forEach((a,i)=>{let b=document.createElement('button');b.textContent=a;b.onclick=()=>{let f=quiz.querySelector('.feedback');f.textContent=i===t.content.correct?'Верно! Отличная работа.':'Пока неверно. Попробуй ещё раз.';f.style.color=i===t.content.correct?'#16865b':'#c65353'};quiz.append(b)});
   let f=document.createElement('p');f.className='feedback';quiz.append(f);box.append(quiz);
  }
 }else{
  addText(box,'О чём эта тема',t.summary);
  addText(box,'Материал готовится','Это тема из школьного каталога EduSearch. Полное авторское объяснение, формулы, примеры и проверочные задания будут добавляться постепенно. В следующем этапе подключим ИИ-помощника для объяснения тем, у которых пока нет готовой карточки.');
 }
 box.scrollIntoView({behavior:'smooth',block:'start'});
}
function addText(parent,title,text,cls){let h=document.createElement('h3');h.textContent=title;let p=document.createElement(cls==='formula'?'div':'p');p.textContent=text;if(cls)p.className=cls;parent.append(h,p)}
$('searchBtn').onclick=render;$('q').addEventListener('keydown',e=>{if(e.key==='Enter')render()});$('grade').onchange=render;$('subject').onchange=render;init();