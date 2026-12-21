'use strict';

const { mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const dotenv = require('dotenv');
const { CatalogError, check, client } = require('./graphql');
const { run } = require('./sync');

function parseArgs(args) {
  const flags = args.map(value => value.split('=')[0]);
  check(args.length === new Set(flags).size && args.every(value =>
    ['--dry-run', '--apply', '--no-stock', '--stock-drafts'].includes(value) ||
    /^--location=gid:\/\/shopify\/Location\/[1-9]\d*$/.test(value) ||
    /^--confirm=[a-f0-9]{64}$/.test(value)), 'Invalid or repeated catalog arguments');
  const apply = flags.includes('--apply');
  const noStock = flags.includes('--no-stock');
  const stockDrafts = flags.includes('--stock-drafts');
  const locationId = args.find(a => a.startsWith('--location='))?.slice('--location='.length) ?? null;
  const confirm = args.find(a => a.startsWith('--confirm='))?.slice('--confirm='.length);
  check(!(apply && flags.includes('--dry-run')) && apply === Boolean(confirm) && !(noStock && locationId),
    'Conflicting options or missing plan confirmation');
  check(!stockDrafts || (!noStock && locationId), 'Stocking drafts requires one verified location');
  return { apply, noStock, stockDrafts, locationId, confirm };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const env = dotenv.parse(readFileSync(join(__dirname, '../.env')));
  const directory = join(__dirname, '../.pakstyle');
  const file = join(directory, options.apply ? 'mapping.json' : 'plan.json');
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const save = report => {
    const temporary = file + '.' + process.pid + '.tmp';
    writeFileSync(temporary, JSON.stringify(report, null, 2) + '\n', { mode: 0o600 });
    renameSync(temporary, file);
  };
  const lock = join(directory, 'apply.lock');
  if (options.apply) {
    try {
      writeFileSync(lock, String(process.pid), { flag: 'wx', mode: 0o600 });
    } catch {
      throw new CatalogError('Cannot lock the catalog. Check for another or interrupted import.');
    }
  }
  try {
    const { mapping, ...summary } = await run(client(env, options.apply), options, save);
    console.log(options.apply ? 'Apply completed' : 'Dry run only. Zero writes.');
    console.log(JSON.stringify(summary, null, 2));
  } finally {
    if (options.apply) unlinkSync(lock);
  }
}

if (require.main === module) {
  main().catch(error => {
    console.error(error instanceof CatalogError ? error.message : 'Catalog check failed. Check local configuration and Shopify responses.');
    process.exitCode = 1;
  });
}

module.exports = { parseArgs };
