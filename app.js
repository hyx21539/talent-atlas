'use strict';
const byId = id => document.getElementById(id);
const create = (tag, text, className = '') => {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
};
const search = byId('search'), city = byId('city'), field = byId('field');
const profile = byId('profile'), list = byId('rows'), savedButton = byId('saved');
let saved = new Set(), savedOnly = false, selected;
try { saved = readBookmarks(window.localStorage, people); } catch { /* storage disabled */ }
for (const select of [field, city]) {
  for (const [label] of totals(people, select.id)) select.add(new Option(label, label));
  select.onchange = render;
}
function avatar(person) {
  return create('span', person.name.split(' ').map(part => part[0]).join(''), 'avatar ' + person.field);
}
function detail(person) {
  profile.replaceChildren();
  if (!person) {
    profile.append(create('h2','No matching profiles'), create('p',savedOnly && !saved.size ?
      'Clear filters and save a profile to build your list.' : 'Try a different skill or clear your filters.'));
    return;
  }
  const head = create('div','','profileHead');
  const intro = create('div','');
  intro.append(create('h2',person.name), create('span',person.role + ' · ' + person.city));
  const button = create('button',saved.has(person.id) ? 'Saved ✓' : '+ Save profile');
  button.setAttribute('aria-pressed',saved.has(person.id));
  button.onclick = () => {
    try { saved = toggleBookmark(window.localStorage,saved,person.id); }
    catch { byId('warning').textContent = 'Unable to update saved profiles. Check browser storage and try again.'; return; }
    render();
    (profile.querySelector('button') || byId('reset')).focus({preventScroll:true});
  };
  head.append(avatar(person),intro,button);
  const skills = create('div','','skills');
  for (const skill of person.skills) skills.append(create('span',skill));
  profile.append(head,create('small','Featured work'),create('h3',person.title),create('p',person.work),skills);
}
function render() {
  byId('warning').textContent = '';
  const rows = filterPeople(people,{query:search.value,city:city.value,field:field.value,savedOnly,saved});
  if (!rows.includes(selected)) selected = rows[0];
  savedButton.textContent = 'Saved (' + saved.size + ')';
  savedButton.setAttribute('aria-pressed',savedOnly);
  byId('count').textContent = rows.length + ' of ' + people.length;
  const previousOffset = list.scrollTop;
  list.replaceChildren();
  for (const person of rows) {
    const button = create('button','');
    const info = create('span','');
    info.append(create('b',person.name),create('span',person.role));
    button.append(avatar(person),info,create('span','›','arrow'));
    button.setAttribute('aria-pressed',person === selected);
    button.onclick = () => {
      selected = person;
      render();
      if (matchMedia('(max-width: 740px)').matches) profile.focus();
      else list.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    };
    list.append(button);
  }
  if (!rows.length) list.append(create('p','No results'));
  list.scrollTop = previousOffset;
  detail(selected);
  const chart = byId('chart');
  chart.replaceChildren();
  for (const [town, count] of totals(rows,'city')) {
    const line = create('div','');
    const bar = create('progress','');
    bar.max = rows.length;
    bar.value = count;
    bar.setAttribute('aria-label',town);
    line.append(create('span',town),bar,create('b',count));
    chart.append(line);
  }
  if (!rows.length) chart.append(create('span','No data for these filters.'));
}
search.oninput = render;
savedButton.onclick = () => { savedOnly = !savedOnly; render(); };
byId('reset').onclick = () => {
  city.value = field.value = search.value = '';
  selected = undefined;
  savedOnly = false;
  render();
  list.scrollTop = 0;
  search.focus();
};
render();
