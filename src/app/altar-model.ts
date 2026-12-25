import type { BoonCard } from '../core/altar';
import type { HeldBoon } from '../core/boons';
import { BOON_MECHANICS, BOONS, type BoonId } from '../data/boons';
import type { MoveId } from '../data/moves';
import { PLAYER_SLOT_LAYOUT } from '../data/slots';
import { t } from '../i18n';
import type { SimaChoiceOption } from './sima-choice';

/**
 * What the altar of boons says (odd/tasks/altar-boons.md S9), pure: the cards
 * of its window, a boon's description with the numbers of data/boons.ts, and
 * the list of the boons held (Esc menu, end screen).
 */

const percent = (share: number): string => String(Math.round(share * 100));
const seconds = (ms: number): string => String(ms / 1000);

/** The numbers a boon's description names, read from its data so that text and effect never part. */
function numbers(id: BoonId): Record<string, string> {
  const def = BOONS[id];
  if ('mechanic' in def) return def.mechanic === 'counter' ? { n: percent(BOON_MECHANICS.counter.chain.share) } : {};
  const { effect } = def;
  switch (effect.kind) {
    case 'dot':
      return { n: percent(effect.chance) };
    case 'chain':
      return { n: percent(effect.share) };
    case 'mark':
      return { n: percent(effect.share), s: seconds(effect.delayMs) };
    case 'split':
      return { count: String(effect.count), n: percent(effect.share) };
    case 'weaken':
      return { n: percent(1 - effect.factor), s: seconds(effect.durationMs) };
    case 'hits':
      return { count: String(effect.add) };
    default:
      return {};
  }
}

export const boonText = (id: BoonId): string => Object.entries(numbers(id)).reduce((text, [key, value]) => text.replace(`{${key}}`, value), t(`boon.${id}.description`));

/** The altar's cards: one per boon (a slot boon names the move it changes), and the way out. */
export function boonOptions(cards: readonly BoonCard[], loadout: readonly (MoveId | null)[]): SimaChoiceOption[] {
  return [
    ...cards.map((card): SimaChoiceOption => {
      const move = card.slot ? loadout[PLAYER_SLOT_LAYOUT.indexOf(card.slot)] : null;
      return { name: t(`boon.${card.id}`), description: move ? `${t(`move.${move}`)}: ${boonText(card.id)}` : boonText(card.id), look: 'rare' };
    }),
    { name: t('altar.leave'), description: t('altar.leaveText'), look: 'common' },
  ];
}

/** The boons held, in pick order: "Ascuas (Rápida)" and what each does. */
export const heldBoons = (boons: readonly HeldBoon[] | undefined): { id: BoonId; name: string; description: string }[] =>
  (boons ?? []).map((b) => ({ id: b.id, name: b.slot ? `${t(`boon.${b.id}`)} (${t(`slot.${b.slot}`)})` : t(`boon.${b.id}`), description: boonText(b.id) }));
