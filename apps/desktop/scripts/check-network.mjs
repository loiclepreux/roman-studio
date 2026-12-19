/**
 * Vérification réseau au niveau du système (L03.05 ; REQ-FUN-001.04,
 * 004.03, 006.01) : lance l'application empaquetée, la fait utiliser
 * (écran du socle, analyse d'un fichier fictif), puis relève toutes les
 * 250 ms, pendant la durée demandée, les connexions réseau des processus de
 * l'application (netstat -ano sous Windows, tables de /proc sous Linux).
 *
 * Un témoin vérifie d'abord que l'outil détecte bien une vraie connexion
 * sur cette machine : un résultat « aucune connexion » ne vient donc pas
 * d'un outil aveugle.
 *
 * Limites : un relevé toutes les 250 ms peut manquer une connexion plus
 * brève ; les résolutions DNS passent par le service DNS de Windows et ne
 * sont pas attribuées à l'application ; le worker isolé, lancé à la
 * demande, n'est pas suivi (son code n'importe aucun module réseau).
 */
import { execFileSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createServer, connect } from 'node:net';
import { networkInterfaces, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { _electron } from 'playwright-core';

// Durée en secondes : premier argument qui n'est pas une option (--executable=…).
const DURATION_SECONDS = Number(
  process.argv.slice(2).find((argument) => !argument.startsWith('--')) ?? 60,
);

if (!Number.isFinite(DURATION_SECONDS) || DURATION_SECONDS <= 0) {
  console.error('Durée invalide : un nombre de secondes est attendu.');
  process.exit(1);
}
const RELEASE = join(dirname(dirname(fileURLToPath(import.meta.url))), 'release');
const EXECUTABLES = { win32: 'Roman Studio.exe', linux: 'roman-studio' };

/** Connexions du système : { protocol, remote, pid }. */
export function parseNetstat(output) {
  const connections = [];

  for (const line of output.split(/\r?\n/u)) {
    const fields = line.trim().split(/\s+/u);
    const protocol = fields[0]?.toUpperCase();

    if ((protocol === 'TCP' || protocol === 'UDP') && fields.length >= 4) {
      connections.push({ protocol, remote: fields[2], pid: Number(fields.at(-1)) });
    }
  }

  return connections;
}

/** Adresse d'une table /proc/net (hexadécimal, ordre de l'hôte). */
function procAddress(hex) {
  const [ip, port] = hex.split(':');
  const bytes = Buffer.from(ip, 'hex');
  const words = [];

  for (let index = 0; index < bytes.length; index += 4) {
    words.push(...bytes.subarray(index, index + 4).reverse());
  }

  const host =
    bytes.length === 4
      ? words.join('.')
      : `[${Buffer.from(words)
          .toString('hex')
          .match(/.{4}/gu)
          .map((group) => group.replace(/^0+(?=.)/u, ''))
          .join(':')
          .replace(/(^|:)0(:0)+(:|$)/u, '::')}]`;
  return `${host}:${Number.parseInt(port, 16)}`;
}

/** Connexions des processus donnés, d'après /proc (Linux). */
function procConnections(pids) {
  const remotes = new Map();

  for (const table of ['tcp', 'tcp6', 'udp', 'udp6']) {
    if (!existsSync(`/proc/net/${table}`)) {
      continue;
    }

    const lines = readFileSync(`/proc/net/${table}`, 'utf8').trim().split('\n').slice(1);

    for (const line of lines) {
      const fields = line.trim().split(/\s+/u);
      remotes.set(fields[9], {
        protocol: table.slice(0, 3).toUpperCase(),
        remote: procAddress(fields[2]),
      });
    }
  }

  const connections = [];

  for (const pid of pids) {
    let descriptors;

    try {
      descriptors = readdirSync(`/proc/${pid}/fd`);
    } catch {
      continue;
    }

    for (const descriptor of descriptors) {
      try {
        const inode = /^socket:\[(\d+)\]$/u.exec(
          readlinkSync(`/proc/${pid}/fd/${descriptor}`),
        )?.[1];
        const connection = inode === undefined ? undefined : remotes.get(inode);

        if (connection !== undefined) {
          connections.push({ ...connection, pid });
        }
      } catch {
        // Descripteur fermé entre-temps.
      }
    }
  }

  return connections;
}

/** Vrai si l'adresse distante sort de la machine. */
export function isExternal(remote) {
  const host = remote.replace(/:(\d+|\*)$/u, '').replace(/^\[|\]$/gu, '');
  return !(
    host === '*' ||
    host === '0.0.0.0' ||
    host === '::' ||
    host === '::1' ||
    host.startsWith('127.') ||
    host.startsWith('::ffff:127.') ||
    host.endsWith('%lo')
  );
}

function externalOf(pids) {
  const connections =
    process.platform === 'win32'
      ? parseNetstat(execFileSync('netstat', ['-ano'], { encoding: 'utf8', windowsHide: true }))
      : procConnections(pids);
  return connections.filter((entry) => pids.has(entry.pid) && isExternal(entry.remote));
}

/** Témoin : une vraie connexion vers l'adresse réseau de la machine. */
async function control() {
  const address = Object.values(networkInterfaces())
    .flat()
    .find((entry) => entry?.family === 'IPv4' && !entry.internal)?.address;

  if (address === undefined) {
    return { ok: false, reason: 'aucune interface réseau' };
  }

  const server = createServer((socket) => socket.on('error', () => undefined));
  await new Promise((resolve) => server.listen(0, address, resolve));
  const socket = connect(server.address().port, address);
  await new Promise((resolve, reject) => socket.once('connect', resolve).once('error', reject));

  let seen = false;
  for (let attempt = 0; attempt < 8 && !seen; attempt += 1) {
    seen = externalOf(new Set([process.pid])).length > 0;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  socket.destroy();
  server.close();
  return {
    ok: seen,
    reason: seen ? `connexion vers ${address} détectée` : 'connexion non détectée',
  };
}

async function main() {
  const unpacked = existsSync(RELEASE)
    ? readdirSync(RELEASE).find((name) => name.endsWith('-unpacked'))
    : undefined;
  // --executable=<chemin> : application installée (essai de l'installateur, L09.04).
  const given = process.argv.find((argument) => argument.startsWith('--executable='));
  const executable =
    given !== undefined
      ? given.slice('--executable='.length)
      : unpacked === undefined
        ? undefined
        : join(RELEASE, unpacked, EXECUTABLES[process.platform] ?? '');

  if (executable === undefined || !existsSync(executable)) {
    console.error("Application empaquetée introuvable : lancer d'abord « pnpm run pack:dir ».");
    process.exit(1);
  }

  const witness = await control();
  console.log(`${witness.ok ? 'OK    ' : 'ÉCHEC '} témoin : ${witness.reason}`);

  const userData = mkdtempSync(join(tmpdir(), 'rs-poc-l03-network-'));
  const file = join(userData, 'chapitre-fictif.txt');
  writeFileSync(file, 'Il était une fois un roman fictif.');
  const rootOnLinux = process.platform === 'linux' && process.getuid?.() === 0;

  const app = await _electron.launch({
    executablePath: executable,
    args: [
      ...(rootOnLinux ? ['--no-sandbox'] : []),
      `--user-data-dir=${userData}`,
      `--rs-workspace=${join(userData, 'Documents', 'Roman Studio')}`,
    ],
  });

  const found = new Map();
  const pids = new Set();
  let samples = 0;

  try {
    const page = await app.firstWindow();
    const deadline = Date.now() + DURATION_SECONDS * 1000;
    let used = false;

    while (Date.now() < deadline) {
      for (const metric of await app.evaluate(({ app: electronApp }) =>
        electronApp.getAppMetrics(),
      )) {
        pids.add(metric.pid);
      }

      for (const entry of externalOf(pids)) {
        found.set(`${entry.protocol} ${entry.remote}`, entry.pid);
      }

      samples += 1;

      if (!used) {
        used = true;
        await page.waitForSelector('[data-testid=offline]');
        await app.evaluate(({ dialog }, chosen) => {
          dialog.showOpenDialog = () => Promise.resolve({ canceled: false, filePaths: [chosen] });
        }, file);
        // Analyse de démonstration : section Diagnostic des Réglages (L05.03).
        await page.click('nav button:has-text("Réglages")');
        await page.click('text=Analyser un fichier texte…');
        await page.waitForSelector('[data-testid=inspection]:has-text("mots")');
        console.log(`       utilisation : ${await page.textContent('[data-testid=inspection]')}`);
      }

      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  } finally {
    await app.close();
    rmSync(userData, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }

  console.log(`       ${samples} relevés en ${DURATION_SECONDS} s, ${pids.size} processus suivis`);

  for (const [connection, pid] of found) {
    console.log(`ÉCHEC  connexion externe : ${connection} (processus ${pid})`);
  }

  if (found.size === 0) {
    console.log('OK     aucune connexion externe');
  }

  // Sans relevé, rien n'a été observé : jamais conforme (L09.04).
  const observed = samples > 0 && pids.size > 0;

  if (!observed) {
    console.log('ÉCHEC  aucun relevé : l’application n’a pas été observée');
  }

  const conform = witness.ok && observed && found.size === 0;
  console.log(conform ? 'CONFORME' : 'NON CONFORME');
  process.exit(conform ? 0 : 1);
}

await main();
