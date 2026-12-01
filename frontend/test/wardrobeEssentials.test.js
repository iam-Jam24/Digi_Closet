import { deepEqual, equal, ok } from 'node:assert/strict';
import { test } from 'node:test';
import { getWardrobeEssentials } from '../src/utils/wardrobeEssentials.js';

const gap = (insights, name) => insights.groups.flatMap(({ entries }) => entries).find((entry) => entry.name === name);

test('supplies a reason and a Clothes Finder query for every suggested basic', () => {
  const insights = getWardrobeEssentials([]);
  deepEqual(insights.groups.map(({ name }) => name), ['Clothing', 'Footwear', 'Accessories']);
  equal(insights.total, 11);
  equal(insights.missingCount, insights.total);
  for (const { entries } of insights.groups) {
    for (const entry of entries) {
      equal(entry.owned, false);
      ok(entry.suggestion && entry.reason && entry.query);
    }
  }
});

test('uses the main colour and avoids treating track trousers as tailored', () => {
  const insights = getWardrobeEssentials([
    { category: 'T-Shirts', name: 'Tangerine tee', colors: ['tangerine', 'white'] },
    { category: 'Jeans', name: 'Light wash jeans', colors: ['light blue'] },
    { category: 'Trousers', name: 'Off-white track trousers' },
    { category: 'Accessories', name: 'Winter gloves', season: ['Winter'], occasions: ['Office'] },
  ]);
  equal(gap(insights, 'A neutral everyday top').owned, false);
  equal(gap(insights, 'Dark jeans or tailored trousers').owned, false);
  equal(gap(insights, 'Something for formal occasions').owned, false);
  equal(gap(insights, 'A warm layer for cold days').owned, false);
});

test('distinguishes dress and everyday shoes and can recognise a versatile pair', () => {
  const trainers = { category: 'Footwear', name: 'Canvas shoes', type: 'Trainers' };
  const dress = { category: 'Footwear', name: 'Black derby shoes' };
  const loafers = { category: 'Footwear', name: 'Brown loafers' };

  equal(gap(getWardrobeEssentials([trainers]), 'Dressier shoes').owned, false);
  equal(gap(getWardrobeEssentials([dress]), 'Everyday shoes').owned, false);
  const insights = getWardrobeEssentials([loafers]);
  equal(gap(insights, 'Everyday shoes').ownedItem, loafers.name);
  equal(gap(insights, 'Dressier shoes').ownedItem, loafers.name);
});

test('a chain belt bag counts as a bag without covering the other accessories', () => {
  const insights = getWardrobeEssentials([{ category: 'Accessories', name: 'Chain belt bag' }]);
  equal(gap(insights, 'An everyday bag').owned, true);
  equal(gap(insights, 'A versatile belt').owned, false);
  equal(gap(insights, 'A finishing accessory').owned, false);
});

test('finds all basics in a wardrobe with a mix of tagged and older items', () => {
  const insights = getWardrobeEssentials([
    { category: 'T-Shirts', name: 'Off-white cotton tee' },
    { category: 'Shirts', name: 'Navy button-up' },
    { category: 'Jeans', name: 'Dark denim jeans' },
    { category: 'Outerwear', name: 'Wool jacket', season: ['Winter'] },
    { category: 'Outerwear', name: 'Linen blazer' },
    { category: 'Footwear', name: 'Black loafers' },
    { category: 'Accessories', name: 'Tote bag' },
    { category: 'Accessories', name: 'Plain belt' },
    { category: 'Accessories', name: 'Jewelry set' },
  ]);
  equal(insights.missingCount, 0);
  equal(gap(insights, 'A neutral everyday top').ownedItem, 'Off-white cotton tee');
  equal(gap(insights, 'Something for formal occasions').ownedItem, 'Linen blazer');
});
