import assert from 'node:assert/strict';
import test from 'node:test';
import { CHARACTERS, DEFAULT_CHARACTER_ID } from './characters';
import {
  applySkinToCharacter,
  DEFAULT_SKIN_ID,
  getSkinsForCharacter,
  normalizeOwnedSkins,
  normalizeSelectedSkins,
  purchaseCharacterSkin,
  selectCharacterSkin,
  SKINS_PER_CHARACTER,
} from './skins';

test('every character has multiple elegant decorative skins with a free original skin', () => {
  assert.ok(SKINS_PER_CHARACTER >= 5, 'each character should have at least 5 skins');
  for (const char of CHARACTERS) {
    const skins = getSkinsForCharacter(char);
    assert.equal(skins.length, SKINS_PER_CHARACTER);
    assert.equal(skins[0].id, DEFAULT_SKIN_ID);
    assert.equal(skins[0].cost, 0);
    for (let i = 1; i < skins.length; i++) {
      assert.ok(skins[i].cost > skins[i - 1].cost, `${char.id} skin prices must ascend`);
      assert.notEqual(skins[i].pattern, 'none', `${skins[i].id} should carry a decorative pattern`);
    }
  }
});

test('purchasing a skin requires owning the character, deducts coins, and equips it', () => {
  const locked = purchaseCharacterSkin(
    {
      totalCoins: 500,
      ownedCharacterIds: [DEFAULT_CHARACTER_ID],
      ownedSkins: {},
      selectedSkins: {},
    },
    'shadow_ninja',
    'velvet_rose'
  );
  assert.equal(locked.ok, false);
  assert.equal(locked.reason, 'character_not_owned');

  const ok = purchaseCharacterSkin(
    {
      totalCoins: 200,
      ownedCharacterIds: [DEFAULT_CHARACTER_ID],
      ownedSkins: {},
      selectedSkins: {},
    },
    DEFAULT_CHARACTER_ID,
    'velvet_rose'
  );
  assert.equal(ok.ok, true);
  assert.equal(ok.totalCoins, 140);
  assert.ok(ok.ownedSkins[DEFAULT_CHARACTER_ID].includes('velvet_rose'));
  assert.equal(ok.selectedSkins[DEFAULT_CHARACTER_ID], 'velvet_rose');

  const dup = purchaseCharacterSkin(
    {
      totalCoins: 500,
      ownedCharacterIds: [DEFAULT_CHARACTER_ID],
      ownedSkins: ok.ownedSkins,
      selectedSkins: ok.selectedSkins,
    },
    DEFAULT_CHARACTER_ID,
    'velvet_rose'
  );
  assert.equal(dup.ok, false);
  assert.equal(dup.reason, 'already_owned');
});

test('skin purchase rejects insufficient coins and applySkinToCharacter transforms colors and pattern', () => {
  const poor = purchaseCharacterSkin(
    {
      totalCoins: 20,
      ownedCharacterIds: [DEFAULT_CHARACTER_ID],
      ownedSkins: {},
      selectedSkins: {},
    },
    DEFAULT_CHARACTER_ID,
    'obsidian_gold'
  );
  assert.equal(poor.ok, false);
  assert.equal(poor.reason, 'insufficient_coins');
  assert.equal(poor.totalCoins, 20);

  const styled = applySkinToCharacter(CHARACTERS[0], 'obsidian_gold');
  assert.equal(styled.pattern, 'gilded');
  assert.equal(styled.body, '#1e293b');
  assert.equal(styled.trim, '#fbbf24');
});

test('skin normalization and selection drop invalid or unowned skins safely', () => {
  const owned = normalizeOwnedSkins({
    classic_rex: ['velvet_rose', 'bogus', 'velvet_rose'],
    fake_char: ['obsidian_gold'],
  });
  assert.deepEqual(owned.classic_rex, [DEFAULT_SKIN_ID, 'velvet_rose']);
  assert.equal(owned.fake_char, undefined);

  const selected = normalizeSelectedSkins(
    { classic_rex: 'velvet_rose', meadow_sprout: 'obsidian_gold' },
    owned
  );
  assert.equal(selected.classic_rex, 'velvet_rose');
  assert.equal(selected.meadow_sprout, undefined);
  assert.equal(selectCharacterSkin(owned, 'classic_rex', 'obsidian_gold'), null);
  assert.equal(selectCharacterSkin(owned, 'classic_rex', 'velvet_rose'), 'velvet_rose');
  assert.equal(selectCharacterSkin(owned, 'classic_rex', DEFAULT_SKIN_ID), DEFAULT_SKIN_ID);
});
