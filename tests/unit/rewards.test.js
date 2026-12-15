import { describe, expect, it } from 'vitest';
import { memoryStorage } from '../../js/bag.js';
import { emptyProgress } from '../../js/mastery.js';
import { emptyMissions } from '../../js/missions.js';
import {
  REWARDS,
  REWARDS_KEY,
  addActivity,
  clearPending,
  deriveEvidence,
  emptyRewards,
  growingLine,
  loadRewards,
  rewardById,
  saveRewards,
  setDecor,
  syncRewards,
} from '../../js/rewards.js';
import { emptyHintStore } from '../../js/scaffold.js';

const DAY = '2026-04-02';

function playerSources() {
  const progress = emptyProgress();
  progress.skills['num-y1-take-away'] = {
    credits: [
      { session: 's1', day: '2026-01-01' },
      { session: 's2', day: '2026-01-02' },
      { session: 's3', day: '2026-01-03' },
    ],
    masteredOn: '2026-01-03',
    intervalDays: 7,
    dueOn: '2026-06-01',
  };
  const hints = emptyHintStore();
  hints.skills['num-y1-take-away'] = {
    hintCount: 4,
    maxLevel: 2,
    exampleOn: '2026-01-02',
    phase: 'independent',
    hidden: 0,
  };
  const missions = emptyMissions();
  missions.badges.curiosity = { on: '2026-01-04', missionId: 'noor-notice' };
  return { progress, hints, missions };
}

describe('reward unlock rules', () => {
  it('uses fixed rules with no random draw', () => {
    const sources = playerSources();
    const first = syncRewards(emptyRewards(), sources, DAY);
    const second = syncRewards(emptyRewards(), sources, DAY);
    expect(Object.keys(first.unlocked).sort()).toEqual(Object.keys(second.unlocked).sort());
    expect(first.unlocked['map-sprouts'].on).toBe(DAY);
    expect(first.unlocked['pin-star']).toBeTruthy();
    expect(first.unlocked['map-birds']).toBeTruthy();
    expect(first.unlocked['map-boat']).toBeTruthy();
    expect(first.unlocked['map-lanterns']).toBeTruthy();
    expect(first.unlocked['pin-lantern']).toBeTruthy();
    expect(first.unlocked['pin-curiosity']).toBeTruthy();
    expect(first.unlocked['banner-curiosity']).toBeTruthy();
    expect(first.unlocked['pin-flower']).toBeUndefined();
    expect(first.unlocked['pin-compass']).toBeUndefined();
    expect(first.unlocked['cape']).toBeUndefined();
    expect(first.unlocked['map-stones']).toBeUndefined();
  });

  it('keeps the wording free of pressure, luck, and selling', () => {
    const blob = REWARDS.map((item) => `${item.name} ${item.earnedLine} ${growingLine(item, { mastered: 0, reviews: 0, examples: 0, keptTrying: 0, badges: [] })}`).join(' ').toLowerCase();
    expect(blob).not.toMatch(/loot|countdown|leaderboard|hurry|limited time|buy|shop|streak|miss out|random/);
    expect(growingLine(rewardById('map-sprouts'), { mastered: 0, reviews: 0, examples: 0, keptTrying: 0, badges: [] })).toBe('Still growing: Sprouts. 0 of 1 skills mastered.');
  });

  it('counts a kept-trying moment, a review, and a repeated example above the backfill', () => {
    let record = syncRewards(emptyRewards(), playerSources(), DAY);
    record = addActivity(record, 'kept-trying');
    record = addActivity(record, 'review');
    record = addActivity(record, 'example');
    record = syncRewards(record, playerSources(), '2026-04-03');
    expect(record.activity.keptTrying).toBe(5);
    expect(record.activity.reviews).toBe(3);
    expect(record.activity.examples).toBe(2);
    expect(record.unlocked['pin-flower'].on).toBe('2026-04-03');
    expect(record.unlocked['pin-compass'].on).toBe('2026-04-03');
    expect(record.pending).toEqual(expect.arrayContaining(['pin-flower', 'pin-compass']));
  });
});

describe('reward backfill', () => {
  it('fills unlocks for an existing player and never takes them away', () => {
    const sources = playerSources();
    expect(deriveEvidence(sources)).toMatchObject({
      mastered: 1,
      reviews: 2,
      examples: 1,
      keptTrying: 4,
      badges: ['curiosity'],
    });
    const stored = emptyRewards();
    stored.activity.reviews = 9;
    const synced = syncRewards(stored, sources, DAY);
    expect(synced.welcomed).toBe(true);
    expect(synced.pending).toEqual([]);
    expect(synced.activity.reviews).toBe(9);
    expect(synced.unlocked['pin-flower']).toBeTruthy();
    expect(synced.decorOn['map-sprouts']).toBe(true);

    const hidden = setDecor(synced, 'map-sprouts', false);
    const later = syncRewards(hidden, { progress: emptyProgress(), hints: emptyHintStore(), missions: emptyMissions() }, '2026-05-01');
    expect(later.unlocked['map-sprouts']).toEqual(synced.unlocked['map-sprouts']);
    expect(later.unlocked['pin-curiosity']).toBeTruthy();
    expect(later.decorOn['map-sprouts']).toBe(false);
    expect(later.activity.reviews).toBe(9);
    expect(later.pending).toEqual([]);
  });

  it('celebrates only unlocks that grow after the first visit', () => {
    const first = syncRewards(emptyRewards(), playerSources(), DAY);
    expect(first.pending).toEqual([]);
    const next = syncRewards(first, playerSources(), '2026-04-03');
    expect(next.pending).toEqual([]);
    const earned = addActivity(next, 'example');
    const again = syncRewards(earned, playerSources(), '2026-04-03');
    expect(again.pending).toContain('pin-compass');
    expect(clearPending(again).pending).toEqual([]);
  });
});

describe('reward storage', () => {
  it('round-trips unlocks and ignores a broken save', () => {
    const storage = memoryStorage();
    const synced = syncRewards(emptyRewards(), playerSources(), DAY);
    saveRewards(storage, synced);
    const loaded = loadRewards(storage);
    expect(loaded.unlocked['map-sprouts'].on).toBe(DAY);
    expect(JSON.parse(storage.getItem(REWARDS_KEY)).version).toBe(1);

    storage.setItem(REWARDS_KEY, '{');
    expect(loadRewards(storage)).toEqual(emptyRewards());
    storage.setItem(REWARDS_KEY, JSON.stringify({ version: 1, unlocked: { 'not-a-reward': { on: DAY } } }));
    expect(loadRewards(storage).unlocked).toEqual({});
  });
});
