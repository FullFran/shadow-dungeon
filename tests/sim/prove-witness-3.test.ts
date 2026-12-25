import { ECHO_BOSSES } from '../../src/sim/prove';
import { auditCases } from './prove-audit';

/** Shard 3 of the beatability proof (tests/sim/prove-audit.ts): the Sima echoes of the first stage. */
auditCases(ECHO_BOSSES.filter((b) => b.where!.floor === 5).map((b) => b.label!));
