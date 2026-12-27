const test = require('node:test');
const assert = require('node:assert/strict');
const {filterPeople, totals, readBookmarks, toggleBookmark} = require('../directory');
const sample = [
  {id:1, name:'Sam May', city:'West', field:'Tools', skills:['GIS','C++'], title:'Hand-drawn maps'},
  {id:2, name:'Rose Hart', city:'East', field:'Science', skills:['Marine biology'], role:'Biologist'},
  {id:3, name:'Mia Sam', city:'East', field:'Tools', skills:['Painting']}
];
const ids = opts => filterPeople(sample,opts).map(p => p.id);

test('search matches word prefixes across fields, including C++', () => {
  assert.deepEqual(ids({query:'  sAM   C++ '}),[1]);
  assert.deepEqual(ids({query:'hand-drawn'}),[1]);
  assert.deepEqual(ids({query:'gis'}),[1]);
  assert.deepEqual(ids({query:'BIO'}),[2]);
});
test('town, field and saved filters intersect', () => {
  const opts = {city:'East',field:'Tools',savedOnly:true};
  assert.deepEqual(ids(opts),[]);
  assert.deepEqual(ids({...opts,saved:new Set([1,3])}),[3]);
});
test('town counts follow the current rows, including zero matches', () => {
  assert.deepEqual(totals(sample,'city'),[['East',2],['West',1]]);
  assert.deepEqual(totals(filterPeople(sample,{query:'GIS'}),'city'),[['West',1]]);
  assert.deepEqual(totals([],'city'),[]);
});
test('add and remove survive a round trip through storage', () => {
  const store = {getItem(){return this.value},setItem(_,v){this.value=v}};
  const saved = toggleBookmark(store,new Set(),1);
  assert.deepEqual(readBookmarks(store,sample),new Set([1]));
  toggleBookmark(store,saved,1);
  assert.equal(readBookmarks(store,sample).size,0);
});
test('ignore stale ids, corrupted data and unavailable storage', () => {
  assert.deepEqual(readBookmarks({getItem:()=>'[3,3,45]'},sample),new Set([3]));
  for (const value of ['{','null','42']) {
    assert.equal(readBookmarks({getItem:()=>value},sample).size,0);
  }
  assert.equal(readBookmarks({getItem(){throw Error('disabled')}},sample).size,0);
});
test('a quota error leaves the previous selection intact', () => {
  const saved = new Set([1]);
  assert.throws(()=>toggleBookmark({setItem(){throw Error('quota')}},saved,2), /quota/);
  assert.deepEqual(saved,new Set([1]));
});
