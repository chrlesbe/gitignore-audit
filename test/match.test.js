import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findMatches } from '../src/match.js';

const ruleFor = (path) => findMatches([path])[0]?.rule;

const hits = [
  ['.env', '.env'],
  ['server.pem', '*.pem'],
  ['tls/server.key', '*.key'],
  ['home/.ssh/id_rsa', 'id_rsa'],
  ['config/credentials.json', 'credentials.json'],
  ['ios/dist.p12', '*.p12'],
  ['service-account.json', 'service-account*.json'],
  ['gcp/service-account-prod.json', 'service-account*.json'],
  ['packages/api/.env', '.env'],
  ['CERTS/SERVER.PEM', '*.pem'],
];
for (const [path, rule] of hits) {
  test(`${path} matches ${rule}`, () => assert.equal(ruleFor(path), rule));
}

const misses = [
  'xenv',
  '.env.example',
  '.env/readme.md',
  'id_rsa.pub',
  'my-credentials.json',
  'credentials.json.md',
  'src/keyboard.js',
  'server.pem.txt',
  'service-account/index.json',
  'service-account.yaml',
];
for (const path of misses) {
  test(`${path} is left alone`, () => assert.equal(ruleFor(path), undefined));
}

test('keeps input order and reports each path once', () => {
  const found = findMatches(['b.key', 'ok.js', 'a.pem']);
  assert.deepEqual(found.map((match) => match.path), ['b.key', 'a.pem']);
});
