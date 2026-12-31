import assert from 'node:assert/strict';
import test from 'node:test';
import {distance, judge, normalize, quantile} from './score.mjs';

test('one formula, different spelling', () => {
  assert.equal(normalize('\\left( x + 3 \\right)^{2} \\leq 4'), normalize('(x+3)^2 ≤ 4'));
  assert.equal(normalize('\\frac{a}{b}'), normalize('(a)/(b)'));
  assert.equal(normalize('\\sqrt{\\frac{1}{2}}'), 'sqrt((1)/(2))');
});

test('a changed sign is an error', () => {
  assert.deepEqual(judge({latex: 'x^2=4'}, 'x^{2} <= 4'), {exact: false, edits: 1});
});

test('silence is right only when there is no formula', () => {
  assert.equal(judge({latex: null}, '').exact, true);
  assert.equal(judge({latex: null}, 'y=x^3').exact, false);
  assert.equal(judge({latex: 'x=1'}, '').exact, false);
});

test('numbers', () => {
  assert.equal(distance('abc', 'abd'), 1);
  assert.equal(quantile([5, 1, 3], 0.5), 3);
});
