import { describe, expect, it } from 'vitest';
import { decodeMessage, encodeMessage } from '../../src/net/protocol';
import en from '../../src/i18n/en.json';
import es from '../../src/i18n/es.json';
import { RIFT_IDS } from '../../src/data/sima-rifts';

/** The Sima's rift on the wire (odd/tasks/sima-shuffle.md S4). */
describe('rifts on the wire', () => {
  it('floor and start carry every rift; a bad one is dropped, the message kept', () => {
    for (const id of RIFT_IDS) {
      const rift = { id, from: 5 };
      expect(decodeMessage(encodeMessage({ t: 'floor', floor: 6, rift }))).toEqual({ t: 'floor', floor: 6, rift });
      expect(decodeMessage(encodeMessage({ t: 'start', seed: 1, floor: 6, players: [], rift }))).toMatchObject({ floor: 6, rift });
    }
    for (const rift of [{ id: 'nope', from: 5 }, { id: 'salt', from: 6 }, 'salt', null]) {
      expect(decodeMessage(JSON.stringify({ t: 'floor', floor: 6, rift }))).toEqual({ t: 'floor', floor: 6 });
      expect(decodeMessage(JSON.stringify({ t: 'start', seed: 1, floor: 6, players: [], rift }))).not.toHaveProperty('rift');
    }
  });

  it('every rift has its name and text in both languages', () => {
    for (const texts of [es, en] as Record<string, string>[]) for (const id of RIFT_IDS) for (const part of ['name', 'text']) expect(texts[`sima.rift.${id}.${part}`], `${id}.${part}`).toBeTruthy();
  });
});
