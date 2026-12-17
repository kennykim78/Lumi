// Reuse the exact result inputs and copy path. No tarot, storage, or new band prose.
import { judgeCouple, coupleStepTexts } from './screens/v2-couple-steps.js';

export function createMeetCalculator({ person, them, pack, altPack, pairId }) {
  return date => {
    const { relation } = judgeCouple(person, them, date);
    if (!relation.flowStep) return null;
    const flow = coupleStepTexts(pack, relation, null, null, null,
      { alt: altPack, pairId, date }).find(row => row.step === 'flow');
    if (!flow) throw new Error('meetCalendar: missing flow text');
    return { flowStep: relation.flowStep, line: flow.body };
  };
}
