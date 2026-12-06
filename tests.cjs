const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
let saved = null;
let blocked = false;
const context = vm.createContext({
  React: { createElement: () => null, useState: () => {}, useEffect: () => {} },
  ReactDOM: { createRoot: () => ({ render() {} }) },
  document: { getElementById: () => ({}) },
  localStorage: {
    getItem() { if (blocked) throw Error('Blocked'); return saved; },
    setItem(key, value) { if (blocked) throw Error('Blocked'); saved = value; }
  }
});
vm.runInContext(fs.readFileSync(__dirname + '/app.js', 'utf8'), context);
const run = code => vm.runInContext(code, context);
assert.equal(run('loadTasks().length'), 3);
saved = '[]';
assert.equal(run('loadTasks().length'), 0);
saved = '{invalid';
assert.equal(run('loadTasks().length'), 3);
saved = JSON.stringify([null, {id:'a', title:'Test', description:'', column:'todo'},
  {id:'a', title:'Duplicate', description:'', column:'done'}, {id:'b', title:''}]);
assert.equal(run('loadTasks().length'), 1);
assert.equal(run('saveTasks([])'), true);
assert.equal(saved, '[]');
blocked = true;
assert.equal(run('saveTasks([])'), false);
assert.equal(run('loadTasks().length'), 3);
console.log('Persistence checks passed.');
