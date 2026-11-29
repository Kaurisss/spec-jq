// L52-explode-implode (claim group G06-codepoints): explode and implode, code points, surrogate pairs and invalid
// input (DESIGN.md "Leaves").

import { dumpTrunc } from '../core/dump.js';
import { JqError } from '../core/errors.js';
import { defineBuiltin } from '../core/registry.js';
import { typeOf } from '../core/value.js';

function explode(input) {
  if (typeof input !== 'string') throw new JqError('explode input must be a string');
  const out = [];
  for (let offset = 0; offset < input.length;) {
    const code = input.codePointAt(offset);
    out.push(code);
    offset += code > 0xffff ? 2 : 1;
  }
  return out;
}

function codepoint(value) {
  if (typeof value !== 'number') {
    throw new JqError(`${typeOf(value)} (${dumpTrunc(value)}) can't be imploded, unicode codepoint needs to be numeric`);
  }
  const code = Math.trunc(value);
  if (code < 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) return 0xfffd;
  return code;
}

function implode(input) {
  if (!Array.isArray(input)) throw new JqError('implode input must be an array');
  let out = '';
  for (const value of input) out += String.fromCodePoint(codepoint(value));
  return out;
}

defineBuiltin({ name: 'explode', arity: 0, fn: explode });
defineBuiltin({ name: 'implode', arity: 0, fn: implode });
