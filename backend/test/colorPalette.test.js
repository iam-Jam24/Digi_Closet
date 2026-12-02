const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');
require('./helpers');

const ai = require('../src/services/aiService');
const { AIError } = require('../src/services/geminiService');
const { analyzeColorPalette, normalizePalette } = require('../src/services/stylistService');

const realGenerateJSON = ai.generateJSON;
afterEach(() => { ai.generateJSON = realGenerateJSON; });

const swatch = (name, hex = '#556B2F') => ({ name, hex, note: `${name} note` });
const face = { buffer: Buffer.from('face'), mimeType: 'image/jpeg' };
const wrist = { buffer: Buffer.from('wrist'), mimeType: 'image/png' };

// A complete, valid model answer; tests override single fields.
const modelAnswer = (overrides = {}) => ({
  isSuitable: true,
  photoQuality: 'good',
  confidence: 'high',
  skinTone: 'medium',
  undertone: 'warm',
  undertoneNote: 'Gold reads warmly against the skin.',
  veinsClearlyVisible: true,
  veinColor: 'green',
  veinNote: 'Green veins visible.',
  season: 'Autumn',
  contrast: 'medium',
  summary: 'Warm, earthy colours suit you.',
  recommendedColors: [swatch('Olive'), swatch('Rust', '#B7410E'), swatch('Camel', '#C19A6B')],
  neutralColors: [swatch('Cream', '#FFFDD0')],
  experimentColors: [swatch('Teal', '#008080')],
  avoidColors: [swatch('Icy pink', '#F4C2C2')],
  recommendedMetals: [swatch('Gold', '#D4AF37')],
  lessFlatteringMetals: [swatch('Platinum', '#E5E4E2')],
  combinations: [{ name: 'Olive + cream', hexes: ['#556B2F', '#FFFDD0'], usage: 'Olive chinos, cream tee', pieces: { tops: 'Cream tee', shoes: 'Tan loafers' } }],
  guide: [{ category: 'formal', colors: [swatch('Navy', '#1F2A44')], tip: 'Navy suits.' }, { category: 'everyday', colors: [swatch('Olive')], tip: 'Olive daily.' }],
  ...overrides,
});

function stubAnalysis(...answers) {
  const calls = [];
  ai.generateJSON = async (args) => {
    calls.push(args);
    assert.ok(answers.length, 'Unexpected additional AI request');
    return answers.shift();
  };
  return calls;
}

test('without a wrist photo, vein colour is "not-provided" even if the model claims one', async () => {
  const calls = stubAnalysis(modelAnswer({ veinColor: 'green' }));
  const palette = await analyzeColorPalette({ face });
  assert.equal(palette.veinColor, 'not-provided');
  assert.equal(palette.veinNote, '');
  assert.equal(calls[0].images.length, 1);
  assert.match(calls[0].prompt, /No wrist photo was provided/);
});

test('with a wrist photo, a valid vein colour is kept and anything else becomes inconclusive', async () => {
  let calls = stubAnalysis(modelAnswer({ veinColor: 'blue-green' }));
  assert.equal((await analyzeColorPalette({ face, wrist })).veinColor, 'blue-green');
  assert.equal(calls[0].images.length, 2);

  calls = stubAnalysis(modelAnswer({ veinColor: 'purple-ish' }));
  assert.equal((await analyzeColorPalette({ face, wrist })).veinColor, 'inconclusive');
});

test('a vein colour is ignored unless the model confirms the veins are clearly visible', async () => {
  stubAnalysis(modelAnswer({ veinsClearlyVisible: false, veinColor: 'blue-green' }));
  assert.equal((await analyzeColorPalette({ face, wrist })).veinColor, 'inconclusive');
  stubAnalysis(modelAnswer({ veinsClearlyVisible: undefined, veinColor: 'green' }));
  assert.equal((await analyzeColorPalette({ face, wrist })).veinColor, 'inconclusive');
});

test('a poor-quality photo always gives low confidence', async () => {
  stubAnalysis(modelAnswer({ photoQuality: 'poor', confidence: 'high' }));
  assert.equal((await analyzeColorPalette({ face })).confidence, 'low');
});

test('the analysis returns skin tone, undertone, palette, metals, combinations and guide', async () => {
  const calls = stubAnalysis(modelAnswer());
  const palette = await analyzeColorPalette({ face, wrist });
  assert.equal(palette.skinTone, 'medium');
  assert.equal(palette.undertone, 'warm');
  assert.equal(palette.recommendedColors.length, 3);
  assert.equal(palette.avoidColors[0].name, 'Icy pink');
  assert.deepEqual(palette.recommendedMetals.map((m) => m.name), ['Gold']);
  assert.equal(palette.combinations[0].pieces.tops, 'Cream tee');
  assert.equal(palette.combinations[0].pieces.trousers, '');
  // Guide follows the fixed category order, not the model's.
  assert.deepEqual(palette.guide.map((g) => g.category), ['everyday', 'formal']);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].schema.required, ['isSuitable', 'skinTone', 'recommendedColors']);
});

test('an unsuitable photo is a 422 with the model\'s reason', async () => {
  const calls = stubAnalysis({ isSuitable: false, unsuitableReason: 'No face visible.' });
  await assert.rejects(analyzeColorPalette({ face }), (err) => err instanceof AIError && err.statusCode === 422 && /No face/.test(err.message));
  assert.equal(calls.length, 1);
});

test('an incomplete answer gets one retry with the same reference photos', async () => {
  const complete = modelAnswer();
  const { recommendedColors, neutralColors, experimentColors, avoidColors, ...analysis } = complete;
  const calls = stubAnalysis(
    { isSuitable: true },
    {
      ...analysis,
      skinTone: ' Light Medium ',
      recommended: recommendedColors.map(({ name, hex }) => swatch(name, ` ${hex.toLowerCase()} `)),
      neutrals: neutralColors,
      experiment: experimentColors,
      avoid: avoidColors,
    },
  );
  const palette = await analyzeColorPalette({ face, wrist });
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1].images, calls[0].images);
  assert.match(calls[1].prompt, /first response was incomplete/);
  assert.equal(palette.skinTone, 'light-medium');
  assert.deepEqual(palette.recommendedColors, recommendedColors);
  assert.deepEqual(palette.neutralColors, neutralColors);
  assert.deepEqual(palette.experimentColors, experimentColors);
  assert.deepEqual(palette.avoidColors, avoidColors);
});

test('two incomplete answers produce a 502 instead of a guessed palette', async () => {
  const calls = stubAnalysis(
    modelAnswer({ skinTone: 'beige' }),
    modelAnswer({ recommendedColors: [swatch('Olive')] }),
  );
  await assert.rejects(analyzeColorPalette({ face }), (err) => err.statusCode === 502 && /incomplete analysis/.test(err.message));
  assert.equal(calls.length, 2);
});

test('the user\'s saved palette is not sent when re-analysing', async () => {
  const calls = stubAnalysis(modelAnswer());
  const user = {
    stylePreferences: { preferredStyles: ['Minimal'] },
    colorPalette: { recommendedColors: [{ name: 'Old Teal', hex: '#008080' }] },
  };
  await analyzeColorPalette({ face, user });
  assert.match(calls[0].prompt, /Preferred styles: Minimal/);
  assert.doesNotMatch(calls[0].prompt, /Old Teal/);
});

test('normalizePalette drops invalid colours and unknown values instead of guessing', () => {
  const palette = normalizePalette({
    skinTone: 'golden',
    undertone: 'olive',
    veinColor: 'red',
    confidence: 'certain',
    recommendedColors: [swatch('Good', '#abcdef'), swatch('Bad', 'blue'), { name: '', hex: '#000000' }],
    combinations: [{ name: 'One colour', hexes: ['#000000'] }],
    guide: [{ category: 'party', colors: [swatch('Red', '#FF0000')] }, { category: 'festive', colors: [] }],
  });
  assert.equal(palette.skinTone, null);
  assert.equal(palette.undertone, 'olive');
  assert.equal(palette.veinColor, 'not-provided');
  assert.equal(palette.confidence, null);
  assert.deepEqual(palette.recommendedColors, [{ name: 'Good', hex: '#ABCDEF', note: 'Good note' }]);
  assert.deepEqual(palette.combinations, []);
  assert.deepEqual(palette.guide, []);
});
