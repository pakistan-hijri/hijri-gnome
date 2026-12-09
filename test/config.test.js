import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
    normalizeCity,
    normalizeConvention,
    normalizePanelBox,
    normalizePanelContent,
    normalizeProfile,
    normalizeTimeFormat,
} from '../src/config/schema.js';

test('unknown stored values normalize to documented defaults', () => {
    assert.equal(normalizeCity('atlantis'), 'karachi');
    assert.equal(normalizeProfile('salafi'), 'sunni_hanafi');
    assert.equal(normalizeConvention('noon'), 'after-maghrib');
    assert.equal(normalizeTimeFormat('clock'), '12h');
    assert.equal(normalizePanelBox('bottom'), 'right');
    assert.equal(normalizePanelContent('nothing'), 'current-next');
});

test('known values pass through', () => {
    assert.equal(normalizeCity('lahore'), 'lahore');
    assert.equal(normalizeProfile('shia_jafari'), 'shia_jafari');
    assert.equal(normalizeConvention('midnight'), 'midnight');
    assert.equal(normalizePanelBox('center'), 'center');
    assert.equal(normalizePanelContent('both'), 'both');
    assert.equal(normalizePanelContent('next'), 'next');
    assert.equal(normalizePanelContent('current'), 'current');
});
