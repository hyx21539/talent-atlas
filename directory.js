'use strict';
function filterPeople(people, {query = '', city = '', field = '', savedOnly = false, saved = new Set()} = {}) {
  const terms = query.toLowerCase().split(/[^a-z0-9+]+/).filter(Boolean);
  return people.filter(person => {
    if (city && person.city !== city || field && person.field !== field) return false;
    if (savedOnly && !saved.has(person.id)) return false;
    const text = [person.name, person.role, person.city, person.field, person.title,
      person.work, ...person.skills].join(' ').toLowerCase();
    const words = text.split(/[^a-z0-9+]+/);
    return terms.every(term => words.some(word => word.startsWith(term)));
  });
}
function totals(rows, key) {
  const counts = new Map();
  for (const row of rows) counts.set(row[key], (counts.get(row[key]) || 0) + 1);
  return [...counts].sort((a,b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

const storageKey = 'talent-atlas:bookmarks:v1';
function readBookmarks(storage, people) {
  try {
    const ids = JSON.parse(storage.getItem(storageKey) || '[]');
    if (!Array.isArray(ids)) return new Set();
    return new Set(people.map(p => p.id).filter(id => ids.includes(id)));
  } catch {
    return new Set();
  }
}
function toggleBookmark(storage, saved, id) {
  const next = new Set(saved);
  if (!next.delete(id)) next.add(id);
  // Let the caller report a write failure. Never mutate the displayed selection first.
  storage.setItem(storageKey, JSON.stringify([...next]));
  return next;
}
if (typeof module !== 'undefined') module.exports = {filterPeople, totals, toggleBookmark, readBookmarks};
