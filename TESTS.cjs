'use strict';
// Тесты исходной функции computeCyberLoss, извлечённой из того же index.html.
// Запуск: node TESTS.cjs
const fs = require('fs');
const vm = require('vm');
const assert = require('assert/strict');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const script = html.match(/<script id="calculation-core">([\s\S]*?)<\/script>/);
assert.ok(script, 'В HTML должна находиться функция расчёта');
const context = {};
vm.createContext(context);
vm.runInContext(script[1], context);
const calc = context.computeCyberLoss;
assert.equal(typeof calc, 'function', 'Функция расчёта доступна');
const base = {dailyRevenue:120000,margin:30,downtimeHours:48,affectedPercent:100,lostPercent:80,restoreCost:45000,responseCost:20000};
let good = 0;
function test(name, fn) { try { fn(); good++; console.log('PASS', name); } catch (e) { console.error('FAIL',name,e.message); process.exitCode = 1; } }
function total(overrides) { return calc({...base,...overrides}).totalLoss; }
test('01 демо: 122600',()=>assert.equal(total({}),122600));
test('02 12 ч: 79400',()=>assert.equal(total({downtimeHours:12}),79400));
test('03 24 ч: 93800',()=>assert.equal(total({downtimeHours:24}),93800));
test('04 72 ч: 151400',()=>assert.equal(total({downtimeHours:72}),151400));
test('05 нет простоя: только прямые затраты',()=>assert.equal(total({downtimeHours:0}),65000));
test('06 нет затронутых продаж: только прямые затраты',()=>assert.equal(total({affectedPercent:0}),65000));
test('07 все заказы восстановлены: только прямые затраты',()=>assert.equal(total({lostPercent:0}),65000));
test('08 маржинальность 0: только прямые затраты',()=>assert.equal(total({margin:0}),65000));
test('09 50% остановленных продаж',()=>assert.equal(total({affectedPercent:50}),93800));
test('10 100% невосстановленных заказов',()=>assert.equal(total({lostPercent:100}),137000));
test('11 без прямых затрат',()=>assert.equal(total({restoreCost:0,responseCost:0}),57600));
test('12 все семь параметров нулевые',()=>assert.equal(total({dailyRevenue:0,margin:0,downtimeHours:0,affectedPercent:0,lostPercent:0,restoreCost:0,responseCost:0}),0));
test('13 отрицательная выручка отклоняется',()=>assert.throws(()=>total({dailyRevenue:-1}))); 
test('14 маржинальность 101% отклоняется',()=>assert.throws(()=>total({margin:101}))); 
test('15 NaN отклоняется',()=>assert.throws(()=>total({dailyRevenue:Number.NaN}))); 
test('16 простой >720 часов отклоняется',()=>assert.throws(()=>total({downtimeHours:721}))); 
test('17 отсутствующее поле отклоняется',()=>assert.throws(()=>calc({...base,margin:undefined}))); 
test('18 расчет компонентов не удваивает выручку',()=>{let x=calc(base);assert.equal(x.revenueRisk,240000);assert.equal(x.irrecoverableRevenue,192000);assert.equal(x.marginLoss,57600);assert.equal(x.directCost,65000);});
test('19 отсутствие сетевых запросов из JS приложения (статическая проверка)',()=>{ assert.ok(!/\bfetch\s*\(|\bXMLHttpRequest\b|\bWebSocket\b|\bsendBeacon\s*\(/.test(html)); });
test('20 рендер результатов через textContent (статическая проверка)',()=>{ assert.ok(html.includes('num(\'totalLoss\').textContent=')); });
console.log(`\nУспешно: ${good}/20`);
