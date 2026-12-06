import { test } from 'node:test';
import assert from 'node:assert/strict';

import { indexOfValue, options, valueAtIndex } from '../src/ui/prefs/choices.js';

test('indexOfValue finds a value and falls back', () => {
    const values = ['a', 'b', 'c'];
    assert.equal(indexOfValue(values, 'b'), 1);
    assert.equal(indexOfValue(values, 'z'), 0);
    assert.equal(indexOfValue(values, 'z', 2), 2);
});

test('valueAtIndex reads by index and falls back', () => {
    const values = ['a', 'b', 'c'];
    assert.equal(valueAtIndex(values, 2), 'c');
    assert.equal(valueAtIndex(values, 9), 'a');
    assert.equal(valueAtIndex(values, 9, 1), 'b');
});

test('options splits ids and labels', () => {
    const { ids, labels } = options([
        { id: 'karachi', label: 'Karachi' },
        { id: 'lahore', label: 'Lahore' },
    ]);
    assert.deepEqual(ids, ['karachi', 'lahore']);
    assert.deepEqual(labels, ['Karachi', 'Lahore']);
});
