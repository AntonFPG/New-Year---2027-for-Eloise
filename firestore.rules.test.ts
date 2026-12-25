import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rulesText = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8')) as {
  entities: Record<string, unknown>;
  firestore: Record<string, unknown>;
};

test('firestore.rules includes default-deny safety net and rules_version 2', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2';/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
});

test('firestore.rules enforces email_verified, strict IDs, server timestamps, and no blanket list reads', () => {
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /function isValidId\(id\)/);
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);
  assert.doesNotMatch(rulesText, /allow list:\s*if isSignedIn\(\);/);
  assert.doesNotMatch(rulesText, /allow read:\s*if isSignedIn\(\);/);
});

test('firestore.rules covers all 7 collections declared in firebase-blueprint.json with validation blueprints', () => {
  const collectionNames = Object.keys(blueprint.firestore);
  assert.equal(collectionNames.length, 7);
  for (const helper of [
    'isValidSpace',
    'isValidMemory',
    'isValidPhoto',
    'isValidResolution',
    'isValidReason',
    'isValidVoiceMemo',
    'isValidMapPin',
  ]) {
    assert.ok(rulesText.includes(`function ${helper}(`), `Missing helper ${helper}`);
  }
  assert.ok(rulesText.includes('parentSpaceExists(ownerId)'), 'Missing Master Gate parent check');
  assert.ok(rulesText.includes('isSafeImageUrl(data.imageUrl)'), 'Missing image URL scheme guard');
  assert.ok(rulesText.includes('isSafeAudioUrl(data.audioUrl)'), 'Missing audio URL scheme guard');
  assert.ok(rulesText.includes('isSafeSongMediaUrl(data.songAudioUrl)'), 'Missing song media URL guard');
  assert.ok(rulesText.includes('isValidTiktokId(data.songTiktokId)'), 'Missing TikTok ID validator');
});
