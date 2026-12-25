import { ECHO_BOSSES } from '../../src/sim/prove';
import { auditCases } from './prove-audit';

/** Shard 5 of the beatability proof (tests/sim/prove-audit.ts): the Sima echoes of the last stage. */
auditCases(ECHO_BOSSES.filter((b) => b.where!.floor === 45).map((b) => b.label!));
