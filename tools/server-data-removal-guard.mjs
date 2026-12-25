/**
 * Refusal check of server-data-removal-harness.mjs: it may only touch its own throwaway database.
 * `datadir` is what the running server reports; leave it undefined before the server is up.
 */
import { resolve, sep, basename } from 'node:path';

export const THROWAWAY = Object.freeze({
  host: '127.0.0.1',
  port: 3307,
  dbs: Object.freeze(['lumi_hsrv', 'lumi_hsrv_fresh']),
  tmpPrefix: 'lumi-srvdata-db-',
});

export function assertThrowawayTarget({ host, port, db, tmpRoot, datadir }) {
  const no = (why) => { throw new Error('refused: ' + why); };
  if (host !== THROWAWAY.host) no('host ' + host);
  if (port !== THROWAWAY.port) no('port ' + port);
  if (!THROWAWAY.dbs.includes(db)) no('database ' + db);
  if (datadir === undefined) return;
  if (!basename(tmpRoot).startsWith(THROWAWAY.tmpPrefix)) no('temp folder ' + tmpRoot);
  const norm = (p) => resolve(p).toLowerCase();
  if (!datadir || !norm(datadir).startsWith(norm(tmpRoot) + sep)) no('data folder ' + datadir);
}
