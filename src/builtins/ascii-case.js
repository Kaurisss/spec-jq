// L53-ascii-case (claim group G06-codepoints): ascii_downcase and ascii_upcase (DESIGN.md "Leaves").

import { JqError } from '../core/errors.js';
import { defineBuiltin } from '../core/registry.js';

function asciiCase(input, upper) {
  if (typeof input !== 'string') throw new JqError('explode input must be a string');
  let out = '';
  for (let index = 0; index < input.length; index += 1) {
    const code = input.charCodeAt(index);
    if (upper && code >= 0x61 && code <= 0x7a) out += String.fromCharCode(code - 0x20);
    else if (!upper && code >= 0x41 && code <= 0x5a) out += String.fromCharCode(code + 0x20);
    else out += input[index];
  }
  return out;
}

defineBuiltin({ name: 'ascii_downcase', arity: 0, fn: (input) => asciiCase(input, false) });
defineBuiltin({ name: 'ascii_upcase', arity: 0, fn: (input) => asciiCase(input, true) });
