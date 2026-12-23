import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { decodeBody, fetchText } from '../src/http.js';

// «Привет, мир» в windows-1251
const cp1251 = Buffer.from([0xcf, 0xf0, 0xe8, 0xe2, 0xe5, 0xf2, 0x2c, 0x20, 0xec, 0xe8, 0xf0]);

test('кодировка берётся из заголовка Content-Type', () => {
  assert.equal(decodeBody(cp1251, 'text/html; charset=windows-1251'), 'Привет, мир');
});

test('кодировка берётся из meta, если заголовок молчит', () => {
  const page = Buffer.concat([Buffer.from('<html><head><meta http-equiv="Content-Type" content="text/html; charset=windows-1251"><title>'), cp1251, Buffer.from('</title></head></html>')]);
  assert.match(decodeBody(page, 'text/html'), /<title>Привет, мир<\/title>/);
  const short = Buffer.concat([Buffer.from('<meta charset="cp1251"><p>'), cp1251]);
  assert.match(decodeBody(short, ''), /Привет, мир$/);
});

test('кодировка из XML-объявления (старые RSS и карты сайта)', () => {
  const xml = Buffer.concat([Buffer.from('<?xml version="1.0" encoding="windows-1251"?><rss><title>'), cp1251, Buffer.from('</title></rss>')]);
  assert.match(decodeBody(xml, 'application/xml'), /Привет, мир/);
});

test('по умолчанию UTF-8; неизвестная кодировка не роняет разбор', () => {
  assert.equal(decodeBody(Buffer.from('Привет'), 'text/html'), 'Привет');
  assert.equal(decodeBody(Buffer.from('ok'), 'text/html; charset=no-such-charset'), 'ok');
});

test('fetchText: блокировка роботов объясняется в ошибке', async () => {
  const server = http.createServer((req, res) => res.writeHead(403).end('denied'));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const res = await fetchText(`http://127.0.0.1:${server.address().port}/`);
  await new Promise((r) => server.close(r));
  assert.equal(res.ok, false);
  assert.match(res.error, /HTTP 403.*блокирует автоматические запросы/);
});
