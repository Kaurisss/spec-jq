import { JqError } from '../../core/errors.js';
import { operatorOf } from '../../core/registry.js';
import { newObject } from '../../core/value.js';

// The identity emits no instructions in jq. Removing it can expose a constant
// or the chain of commas that is eligible for array folding.
function withoutIdentityPipes(node) {
  if (node.kind !== 'Pipe') return node;
  const left = withoutIdentityPipes(node.left);
  const right = withoutIdentityPipes(node.right);
  if (left.kind === 'Identity') return right;
  return right.kind === 'Identity' ? left : node;
}

function constantArray(body) {
  if (body === null) return [];
  const reversed = [];
  let node = withoutIdentityPipes(body);
  while (node.kind === 'Comma') {
    const value = constantValue(node.right);
    if (value === undefined) return undefined;
    reversed.push(value);
    node = withoutIdentityPipes(node.left);
  }
  const first = constantValue(node);
  if (first === undefined) return undefined;
  reversed.push(first);
  return reversed.reverse();
}

function constantObject(entries) {
  const object = newObject();
  for (const entry of entries) {
    const key = constantValue(entry.key);
    if (typeof key !== 'string') return undefined;
    const value = constantValue(entry.value);
    if (value === undefined) return undefined;
    object[key] = value;
  }
  return object;
}

function constantBinary(node) {
  const left = constantValue(node.left);
  const right = constantValue(node.right);
  if (left === undefined || right === undefined) return undefined;
  try {
    return operatorOf(node.op)(left, right);
  } catch (error) {
    if (error instanceof JqError) return undefined;
    throw error;
  }
}

/** A constant for jq's object-key check, or undefined when the key needs to run. */
export function constantValue(expr) {
  const node = withoutIdentityPipes(expr);
  switch (node.kind) {
    case 'Literal': return node.value;
    case 'Template': return node.parts.every((part) => typeof part === 'string') ? node.parts.join('') : undefined;
    case 'ArrayCons': return constantArray(node.body);
    case 'ObjectCons': return constantObject(node.entries);
    case 'Binary': return constantBinary(node);
    default: return undefined;
  }
}
