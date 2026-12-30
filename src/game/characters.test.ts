import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CHARACTERS,
  DEFAULT_CHARACTER_ID,
  equipCharacter,
  getCharacterById,
  normalizeOwnedCharacters,
  purchaseCharacter,
} from './characters';

test('catalog includes at least 20 distinct playable characters with a free starter', () => {
  assert.ok(CHARACTERS.length >= 20, `expected >= 20 characters, got ${CHARACTERS.length}`);
  const ids = new Set(CHARACTERS.map((c) => c.id));
  const names = new Set(CHARACTERS.map((c) => c.name));
  assert.equal(ids.size, CHARACTERS.length, 'character IDs must be unique');
  assert.equal(names.size, CHARACTERS.length, 'character names must be unique');
  const starter = getCharacterById(DEFAULT_CHARACTER_ID);
  assert.equal(starter.cost, 0);
  for (const c of CHARACTERS) {
    if (c.id !== DEFAULT_CHARACTER_ID) {
      assert.ok(c.cost > 0, `${c.id} should cost coins`);
    }
  }
});

test('purchasing a character deducts coins, unlocks it, and equips it automatically', () => {
  for (let i = 1; i < CHARACTERS.length; i++) {
    assert.ok(
      CHARACTERS[i].cost > CHARACTERS[i - 1].cost,
      `${CHARACTERS[i].id} (${CHARACTERS[i].cost}) must cost more than ${CHARACTERS[i - 1].id} (${CHARACTERS[i - 1].cost})`
    );
  }
  const amber = getCharacterById('amber_dash');
  assert.equal(amber.cost, 90);
  const res = purchaseCharacter(
    { totalCoins: 150, ownedIds: [DEFAULT_CHARACTER_ID], selectedId: DEFAULT_CHARACTER_ID },
    'amber_dash'
  );
  assert.equal(res.ok, true);
  assert.equal(res.totalCoins, 60);
  assert.ok(res.ownedIds.includes('amber_dash'));
  assert.equal(res.selectedId, 'amber_dash');
});

test('purchasing fails cleanly without enough coins, when already owned, or for unknown ids', () => {
  const poor = purchaseCharacter(
    { totalCoins: 10, ownedIds: [DEFAULT_CHARACTER_ID], selectedId: DEFAULT_CHARACTER_ID },
    'golden_monarch'
  );
  assert.equal(poor.ok, false);
  assert.equal(poor.reason, 'insufficient_coins');
  assert.equal(poor.totalCoins, 10);
  assert.deepEqual(poor.ownedIds, [DEFAULT_CHARACTER_ID]);

  const dup = purchaseCharacter(
    { totalCoins: 500, ownedIds: [DEFAULT_CHARACTER_ID, 'meadow_sprout'], selectedId: DEFAULT_CHARACTER_ID },
    'meadow_sprout'
  );
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'already_owned');
  assert.equal(dup.totalCoins, 500);

  const missing = purchaseCharacter(
    { totalCoins: 500, ownedIds: [DEFAULT_CHARACTER_ID], selectedId: DEFAULT_CHARACTER_ID },
    'does_not_exist'
  );
  assert.equal(missing.ok, false);
  assert.equal(missing.reason, 'not_found');
});

test('normalizeOwnedCharacters always preserves starter and drops invalid ids; equip checks ownership', () => {
  assert.deepEqual(normalizeOwnedCharacters(['bogus', 'meadow_sprout', 'meadow_sprout', 42]), [
    DEFAULT_CHARACTER_ID,
    'meadow_sprout',
  ]);
  assert.equal(equipCharacter([DEFAULT_CHARACTER_ID], 'meadow_sprout'), null);
  assert.equal(equipCharacter([DEFAULT_CHARACTER_ID, 'meadow_sprout'], 'meadow_sprout'), 'meadow_sprout');
});
