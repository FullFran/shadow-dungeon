import { ECHO_BOSSES } from '../../src/sim/prove';
import { auditCases } from './prove-audit';

/** Shard 4 of the beatability proof (tests/sim/prove-audit.ts): the Sima echoes of the second stage. */
auditCases(ECHO_BOSSES.filter((b) => b.where!.floor === 25).map((b) => b.label!));
