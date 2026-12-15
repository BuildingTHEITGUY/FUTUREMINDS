import { describe, expect, it } from 'vitest';
import {
  AVATAR_KEY,
  BOTTOMS,
  COVERS,
  GLASSES,
  HAIR,
  MOBILITY,
  SKINS,
  TOPS,
  avatarSvg,
  defaultAvatar,
  describeAvatar,
  loadAvatar,
  normalizeAvatar,
  saveAvatar,
} from '../../js/avatar.js';
import { memoryStorage } from '../../js/bag.js';

describe('avatar options', () => {
  it('offers inclusive choices from the start', () => {
    expect(SKINS.map((item) => item.id)).toEqual(['sand', 'amber', 'honey', 'bronze', 'oak', 'deep']);
    expect(HAIR.map((item) => item.id)).toContain('coils');
    expect(COVERS.map((item) => item.id)).toEqual(expect.arrayContaining(['hijab', 'scarf', 'cap', 'kufi']));
    expect(GLASSES.map((item) => item.id)).toEqual(expect.arrayContaining(['round', 'square']));
    expect(MOBILITY.map((item) => item.id)).toEqual(expect.arrayContaining(['wheelchair', 'cane', 'crutches', 'walker']));
    expect(TOPS.length).toBeGreaterThan(2);
    expect(BOTTOMS.map((item) => item.id)).toEqual(expect.arrayContaining(['trousers', 'skirt', 'shorts']));
  });

  it('draws a wheelchair, a hijab, and glasses from the saved look', () => {
    const look = normalizeAvatar({
      ...defaultAvatar(),
      skin: 'deep',
      cover: 'hijab',
      glasses: 'round',
      mobility: 'wheelchair',
    });
    const svg = avatarSvg(look, 'preview-title');
    expect(svg).toContain('data-aid="wheelchair"');
    expect(svg).toContain('data-cover="hijab"');
    expect(svg).toContain('data-glasses="round"');
    expect(svg).toContain('#3b2213');
    expect(svg).not.toContain('<script');
    expect(describeAvatar(look)).toContain('Deep brown');
    expect(describeAvatar(look)).toContain('hijab');
    expect(describeAvatar(look)).toContain('wheelchair');
  });

  it('will not wear a pin, cape, or backpack that has not grown', () => {
    const unlocked = new Set(['pin-star']);
    const look = normalizeAvatar({
      pin: 'pin-ribbon',
      cape: true,
      backpack: true,
      skin: 'nope',
      mobility: 'hoverboard',
    }, unlocked);
    expect(look.pin).toBe('none');
    expect(look.cape).toBe(false);
    expect(look.backpack).toBe(false);
    expect(look.skin).toBe('amber');
    expect(look.mobility).toBe('none');
    const worn = normalizeAvatar({ pin: 'pin-star', cape: true }, unlocked);
    expect(worn.pin).toBe('pin-star');
    expect(worn.cape).toBe(false);
    expect(avatarSvg(worn)).toContain('data-pin="star"');
  });
});

describe('avatar storage', () => {
  it('saves under futureminds.avatar.v1 and restores a broken save to the default', () => {
    const storage = memoryStorage();
    const saved = saveAvatar(storage, { ...defaultAvatar(), mobility: 'cane', cover: 'kufi', hair: 'braids' });
    expect(saved.mobility).toBe('cane');
    expect(JSON.parse(storage.getItem(AVATAR_KEY)).version).toBe(1);
    expect(loadAvatar(storage).cover).toBe('kufi');
    storage.setItem(AVATAR_KEY, 'not-json');
    expect(loadAvatar(storage)).toEqual(defaultAvatar());
  });
});
