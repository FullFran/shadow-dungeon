import { ECHO_BOSSES, PROOF_CASES } from '../../src/sim/prove';
import { auditCases } from './prove-audit';

/**
 * Shard 6 of the beatability proof (tests/sim/prove-audit.ts): every case no
 * other shard names (the Frozen Ossuary's two, and whatever boss comes next).
 */
const ELSEWHERE = new Set<string>(['aegislash', 'decidueye', 'sableye', 'trevenant', 'lanturn', 'dhelmise', 'salazzle', 'nihilego', ...ECHO_BOSSES.filter((b) => [5, 25, 45].includes(b.where!.floor!)).map((b) => b.label!)]);
auditCases(PROOF_CASES.map((p) => p.case.label ?? p.case.species).filter((label) => !ELSEWHERE.has(label)));
