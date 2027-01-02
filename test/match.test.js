import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findMatches } from '../src/match.js';

const ruleFor = (path) => findMatches([path])[0]?.rule;

const hits = [
  ['.env', '.env'],
  ['.env.local', '.env.local'],
  ['.env.production.local', '.env.*.local'],
  ['apps/web/.env.development.local', '.env.*.local'],
  ['config/.ENV.TEST.LOCAL', '.env.*.local'],
  ['packages/api/.env.development', '.env.development'],
  ['config/.ENV.PRODUCTION', '.env.production'],
  ['.env.staging', '.env.staging'],
  ['server.pem', '*.pem'],
  ['tls/server.key', '*.key'],
  ['home/.ssh/id_rsa', 'id_rsa'],
  ['home/id_ed25519', 'id_ed25519'],
  ['home/id_ecdsa', 'id_ecdsa'],
  ['home/id_dsa', 'id_dsa'],
  ['config/credentials.json', 'credentials.json'],
  ['ios/dist.p12', '*.p12'],
  ['service-account.json', 'service-account*.json'],
  ['gcp/service-account-prod.json', 'service-account*.json'],
  ['home/.netrc', '.netrc'],
  ['home/.pgpass', '.pgpass'],
  ['home/.pypirc', '.pypirc'],
  ['packages/api/.env', '.env'],
  ['CERTS/SERVER.PEM', '*.pem'],
];
for (const [path, rule] of hits) {
  test(`${path} matches ${rule}`, () => assert.equal(ruleFor(path), rule));
}

const misses = [
  'xenv',
  '.env.example',
  '.env.test',
  'apps/web/.env.production.local.example',
  '.env.production.local/readme.md',
  'packages/api/.env.sample',
  '.ENV.TEMPLATE',
  'notes.env.local',
  '.env.local.example',
  '.env.production/readme.md',
  '.env/readme.md',
  'id_rsa.pub',
  'id_ed25519.pub',
  'id_ecdsa.pub',
  'id_dsa.pub',
  'my-credentials.json',
  'credentials.json.md',
  'src/keyboard.js',
  'server.pem.txt',
  'service-account/index.json',
  'service-account.yaml',
  '.npmrc',
  '.netrc.example',
  '.pgpass.sample',
  '.pypirc.template',
];
for (const path of misses) {
  test(`${path} is left alone`, () => assert.equal(ruleFor(path), undefined));
}

test('keeps input order and reports each path once', () => {
  const found = findMatches(['b.key', 'ok.js', 'a.pem']);
  assert.deepEqual(found.map((match) => match.path), ['b.key', 'a.pem']);
});
