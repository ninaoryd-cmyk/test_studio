import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseRdap, parseWhois, summarizeCaptures, titleSimilarity, isParked, classifyHistory } from '../src/domain.js';

test('RDAP: дата регистрации, окончания и регистратор', () => {
  const r = parseRdap({
    events: [
      { eventAction: 'registration', eventDate: '2015-04-01T00:00:00Z' },
      { eventAction: 'expiration', eventDate: '2027-04-01T00:00:00Z' },
      { eventAction: 'last changed', eventDate: '2026-01-10T00:00:00Z' },
    ],
    entities: [{ roles: ['registrar'], vcardArray: ['vcard', [['version', {}, 'text', '4.0'], ['fn', {}, 'text', 'Example Registrar LLC']]] }],
    status: ['client transfer prohibited'],
  });
  assert.equal(r.created, '2015-04-01T00:00:00.000Z');
  assert.equal(r.expires, '2027-04-01T00:00:00.000Z');
  assert.equal(r.registrar, 'Example Registrar LLC');
});

test('WHOIS: форматы .ru и .com', () => {
  const ru = parseWhois('domain: EXAMPLE.RU\nstate: REGISTERED, DELEGATED\nregistrar: RU-CENTER-RU\ncreated: 2010-05-20T10:00:00Z\npaid-till: 2027-05-20T10:00:00Z\n');
  assert.equal(ru.created, '2010-05-20T10:00:00.000Z');
  assert.equal(ru.expires, '2027-05-20T10:00:00.000Z');
  assert.equal(ru.registrar, 'RU-CENTER-RU');
  const com = parseWhois('   Domain Name: EXAMPLE.COM\n   Registrar: Some Registrar, Inc.\n   Creation Date: 2015-04-01T00:00:00Z\n   Registry Expiry Date: 2027-04-01T00:00:00Z\n');
  assert.equal(com.created, '2015-04-01T00:00:00.000Z');
  assert.equal(com.registrar, 'Some Registrar, Inc.');
  assert.equal(parseWhois('No match for "NOPE.COM".').created, null);
});

const rows = (list) => list.map(([m, digest]) => ({ timestamp: m.replace('-', '') + '15120000', digest }));

test('веб-архив: первая и последняя копия, версии, самый длинный разрыв', () => {
  const s = summarizeCaptures(rows([['2015-03', 'A'], ['2015-04', 'A'], ['2015-06', 'B'], ['2018-06', 'C'], ['2018-07', 'C']]));
  assert.equal(s.first, '2015-03-15T12:00:00.000Z');
  assert.equal(s.last, '2018-07-15T12:00:00.000Z');
  assert.equal(s.months, 5);
  assert.deepEqual(s.years, [{ year: 2015, months: 3, versions: 2 }, { year: 2018, months: 2, versions: 1 }]);
  assert.deepEqual(s.longestGap, { from: '2015-06', to: '2018-06', months: 35 });
  assert.equal(summarizeCaptures([]).first, null);
});

test('сходство заголовков: общая тема даёт сходство, разные темы — ноль', () => {
  assert.ok(titleSimilarity('Кофе Тест — блог о кофе и кофемолках', 'Кофе Тест: обзоры кофемолок') >= 0.3);
  assert.equal(titleSimilarity('Coffee grinders blog', 'Онлайн казино: бонусы и слоты'), 0);
  assert.equal(titleSimilarity('', 'anything'), 0);
});

test('парковка распознаётся по тексту заглушки', () => {
  assert.equal(isParked('example.com is for sale | Buy this domain'), true);
  assert.equal(isParked('Домен продаётся'), true);
  assert.equal(isParked('Срок регистрации домена истёк'), true);
  assert.equal(isParked('Продаём кофемолки с доставкой'), false);
});

const now = '2026-03-20T00:00:00.000Z';
const sample = (date, title, parked = false) => ({ date: date + 'T00:00:00.000Z', title, description: '', parked });

test('вердикт: дроп, если архив старше текущей регистрации', () => {
  const v = classifyHistory({
    whois: { created: '2024-06-01T00:00:00.000Z' },
    captures: summarizeCaptures(rows([['2012-01', 'A'], ['2016-05', 'B'], ['2024-08', 'C'], ['2025-12', 'D']])),
    samples: [sample('2012-01-15', 'Автозапчасти оптом в Самаре'), sample('2025-12-15', 'Займы онлайн на карту без отказа')],
    now,
  });
  assert.equal(v.verdict, 'drop');
  assert.equal(v.confidence, 'high');
  assert.equal(v.topicShift.changed, true);
  assert.ok(v.evidence.length >= 2);
});

test('вердикт: новорег, если домену меньше года и истории нет', () => {
  const v = classifyHistory({ whois: { created: '2025-11-01T00:00:00.000Z' }, captures: summarizeCaptures(rows([['2025-12', 'A'], ['2026-02', 'B']])), samples: [], now });
  assert.equal(v.verdict, 'newreg');
  assert.equal(v.ageYears, 0.4);
});

test('вердикт: старый домен без признаков дропа', () => {
  const months = [];
  for (let y = 2016; y <= 2025; y++) months.push([`${y}-03`, 'A' + y], [`${y}-09`, 'B' + y]);
  const v = classifyHistory({
    whois: { created: '2015-12-01T00:00:00.000Z' },
    captures: summarizeCaptures(rows(months)),
    samples: [sample('2016-03-15', 'Кофе Тест — блог о кофе'), sample('2025-09-15', 'Кофе Тест — блог и магазин кофемолок')],
    now,
  });
  assert.equal(v.verdict, 'aged');
  assert.equal(v.topicShift.changed, false);
  assert.equal(v.ageYears, 10.3);
});

test('вердикт: вероятный дроп по разрыву в архиве и смене темы, даже без WHOIS', () => {
  const v = classifyHistory({
    whois: null,
    captures: summarizeCaptures(rows([['2014-01', 'A'], ['2015-01', 'B'], ['2023-01', 'C'], ['2025-01', 'D']])),
    samples: [sample('2014-01-15', 'Свадебный фотограф в Казани'), sample('2025-01-15', 'Ставки на спорт: прогнозы и бонусы')],
    now,
  });
  assert.equal(v.verdict, 'probable-drop');
  assert.equal(v.confidence, 'medium');
});

test('вердикт: парковка в истории, затем сайт — вероятный дроп', () => {
  const v = classifyHistory({
    whois: { created: '2010-01-01T00:00:00.000Z' },
    captures: summarizeCaptures(rows([['2011-01', 'A'], ['2019-01', 'B'], ['2019-10', 'C'], ['2025-01', 'D']])),
    samples: [sample('2011-01-15', 'Строительная компания'), sample('2019-01-15', 'This domain is for sale', true), sample('2025-01-15', 'Строительная компания: дома под ключ')],
    now,
  });
  assert.equal(v.verdict, 'probable-drop');
});

test('вердикт: нет ни WHOIS, ни архива — неизвестно', () => {
  assert.equal(classifyHistory({ whois: null, captures: null, samples: [], now }).verdict, 'unknown');
});

test('вердикт: без веб-архива старый домен получает низкую уверенность и оговорку', () => {
  const v = classifyHistory({ whois: { created: '2009-09-29T00:00:00.000Z' }, captures: null, samples: [], now });
  assert.equal(v.verdict, 'aged');
  assert.equal(v.confidence, 'low');
  assert.ok(v.evidence.some((e) => /веб-архив недоступен/i.test(e)));
  assert.ok(!v.evidence.some((e) => /не видно/.test(e)), 'не утверждаем то, чего не проверяли');
});
