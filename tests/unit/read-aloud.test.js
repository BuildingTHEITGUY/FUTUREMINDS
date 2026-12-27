import { describe, expect, it } from 'vitest';
import { memoryStorage } from '../../js/bag.js';
import {
  AUDIO_KEY,
  createReadAloud,
  loadAudioPrefs,
  normalizeSpeechText,
  saveAudioPrefs,
  speechAvailable,
} from '../../js/read-aloud.js';

function mockSpeech() {
  const spoken = [];
  let cancelled = 0;
  const synth = {
    spoken,
    get cancelled() {
      return cancelled;
    },
    speak(utterance) {
      spoken.push(utterance);
    },
    cancel() {
      cancelled += 1;
    },
    getVoices() {
      return [];
    },
  };
  class Utterance {
    constructor(text) {
      this.text = text;
    }
  }
  return { synth, Utterance, spoken };
}

describe('speech text', () => {
  it('turns a missing-sign placeholder into the word blank', () => {
    expect(normalizeSpeechText('Make this true: 2 [ ? ] 2 = 4')).toBe('Make this true: 2 blank 2 equals 4');
  });

  it('turns a lone question-mark blank into blank and keeps a real question', () => {
    expect(normalizeSpeechText('2, 4, 6, 8, ?')).toBe('2, 4, 6, 8, blank');
    expect(normalizeSpeechText('How many are left?')).toBe('How many are left?');
  });

  it('reads multiplication signs as times and leaves words that end in x', () => {
    expect(normalizeSpeechText('3 × 4')).toBe('3 times 4');
    expect(normalizeSpeechText('3 x 4')).toBe('3 times 4');
    expect(normalizeSpeechText('3x4')).toBe('3 times 4');
    expect(normalizeSpeechText('Appendix 2')).toBe('Appendix 2');
    expect(normalizeSpeechText('box 3')).toBe('box 3');
    expect(normalizeSpeechText('fox 5')).toBe('fox 5');
  });
});

describe('audio preferences', () => {
  it('defaults to unmuted and stores mute in futureminds.audio.v1', () => {
    const storage = memoryStorage();
    expect(loadAudioPrefs(storage)).toEqual({ version: 1, muted: false });
    saveAudioPrefs(storage, { muted: true });
    expect(JSON.parse(storage.getItem(AUDIO_KEY))).toEqual({ version: 1, muted: true });
    expect(loadAudioPrefs(storage).muted).toBe(true);
  });
});

describe('read-aloud engine', () => {
  it('creates an utterance from cleaned text and speaks it', () => {
    const { synth, Utterance, spoken } = mockSpeech();
    const audio = createReadAloud({ speech: synth, Utterance, storage: memoryStorage() });
    expect(audio.speak('Make this true: 3 [ ? ] 1 = 2')).toBe(true);
    expect(spoken).toHaveLength(1);
    expect(spoken[0].text).toBe('Make this true: 3 blank 1 equals 2');
    expect(spoken[0].lang).toBe('en-GB');
    expect(audio.isSpeaking()).toBe(true);
  });

  it('cancels the current utterance before speaking another, and stop cancels', () => {
    const { synth, Utterance } = mockSpeech();
    const audio = createReadAloud({ speech: synth, Utterance, storage: memoryStorage() });
    audio.speak('First prompt');
    audio.speak('Second prompt');
    expect(synth.cancelled).toBeGreaterThanOrEqual(2);
    expect(synth.spoken.at(-1).text).toBe('Second prompt');
    audio.stop();
    expect(audio.isSpeaking()).toBe(false);
    expect(synth.cancelled).toBeGreaterThanOrEqual(3);
  });

  it('does not speak while muted and remembers mute', () => {
    const storage = memoryStorage();
    const { synth, Utterance, spoken } = mockSpeech();
    const audio = createReadAloud({ speech: synth, Utterance, storage });
    audio.setMuted(true);
    expect(audio.speak('Hi! Ready to explore?')).toBe(false);
    expect(spoken).toHaveLength(0);
    expect(JSON.parse(storage.getItem(AUDIO_KEY)).muted).toBe(true);
    const again = createReadAloud({ speech: synth, Utterance, storage });
    expect(again.isMuted()).toBe(true);
  });

  it('fails silently when speechSynthesis is missing', () => {
    expect(speechAvailable({}, null, null)).toBe(false);
    const audio = createReadAloud({ view: {}, storage: memoryStorage() });
    expect(audio.available()).toBe(false);
    expect(audio.speak('Hi! Ready to explore?')).toBe(false);
    expect(() => audio.stop()).not.toThrow();
  });

  it('fails silently when speak throws', () => {
    const { Utterance } = mockSpeech();
    const speech = {
      speak() {
        throw new Error('no speech');
      },
      cancel() {
        throw new Error('no cancel');
      },
    };
    const audio = createReadAloud({ speech, Utterance, storage: memoryStorage() });
    expect(audio.speak('Hello')).toBe(false);
    expect(() => audio.stop()).not.toThrow();
  });
});
