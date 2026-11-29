import { JqError } from '../core/errors.js';
import { defineBuiltin } from '../core/registry.js';

function requireStrings(input, affix, name) {
  if (typeof input !== 'string' || typeof affix !== 'string') {
    throw new JqError(`${name}() requires string inputs`);
  }
}

function startsWith(input, affix) {
  requireStrings(input, affix, 'startswith');
  return input.startsWith(affix);
}

function endsWith(input, affix) {
  requireStrings(input, affix, 'endswith');
  return input.endsWith(affix);
}

function trimLeft(input, affix) {
  return startsWith(input, affix) ? input.slice(affix.length) : input;
}

function trimRight(input, affix) {
  return endsWith(input, affix) ? input.slice(0, input.length - affix.length) : input;
}

function trimBoth(input, affix) {
  return trimRight(trimLeft(input, affix), affix);
}

defineBuiltin({ name: 'startswith', arity: 1, fn: startsWith });
defineBuiltin({ name: 'endswith', arity: 1, fn: endsWith });
defineBuiltin({ name: 'ltrimstr', arity: 1, fn: trimLeft });
defineBuiltin({ name: 'rtrimstr', arity: 1, fn: trimRight });
defineBuiltin({ name: 'trimstr', arity: 1, fn: trimBoth });
