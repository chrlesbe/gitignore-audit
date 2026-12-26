import { patterns } from './patterns.js';

function toRegExp(pattern) {
  const source = pattern
    .split('*')
    .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
    .join('.*');
  return new RegExp(`^${source}$`, 'is');
}

const compiled = patterns.map((rule) => ({ ...rule, regexp: toRegExp(rule.pattern) }));

/** Returns the first rule that matches each path. Paths use "/" as git prints them. */
export function findMatches(paths) {
  const matches = [];
  for (const path of paths) {
    const name = path.slice(path.lastIndexOf('/') + 1);
    const rule = compiled.find(({ regexp }) => regexp.test(name));
    if (rule) matches.push({ path, rule: rule.pattern, reason: rule.reason });
  }
  return matches;
}
