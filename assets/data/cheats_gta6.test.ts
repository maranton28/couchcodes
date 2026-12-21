import catalog from './cheats_gta6.json';

describe('GTA VI cheat catalog integrity', () => {
  it('matches the declared catalog size', () => {
    expect(catalog.cheats).toHaveLength(catalog.totalExpectedCheats);
  });

  it('uses unique IDs', () => {
    const ids = catalog.cheats.map((cheat) => cheat.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('contains only supported categories and statuses', () => {
    expect(catalog.cheats.every((cheat) =>
      ['PLAYER', 'COMBAT', 'VEHICLES', 'ENVIRONMENT', 'FILTERS'].includes(cheat.category)
    )).toBe(true);
    expect(catalog.cheats.every((cheat) =>
      ['CONFIRMED', 'VERIFIED', 'UNCONFIRMED'].includes(cheat.status)
    )).toBe(true);
  });

  it('uses supported D-pad directions and non-empty sequences', () => {
    catalog.cheats.forEach((cheat) => {
      expect(cheat.sequence.length).toBeGreaterThan(0);
      cheat.sequence.forEach((direction) => {
        expect(['UP', 'DOWN', 'LEFT', 'RIGHT']).toContain(direction);
      });
    });
  });

  it('provides summaries for every unlock requirement', () => {
    catalog.cheats.forEach((cheat) => {
      expect(cheat.unlockRequirement.summary.trim().length).toBeGreaterThan(0);
      expect(
        ['STORY_COMPLETE', 'CHALLENGE_COUNT', 'DISCOVER_ITEM', 'ALL_CHALLENGES']
      ).toContain(cheat.unlockRequirement.type);
    });
  });
});
