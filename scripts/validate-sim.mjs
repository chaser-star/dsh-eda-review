#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
/**
 * Validate simulation job/result JSON files against the reserved interface.
 *
 * Usage:
 *   node scripts/validate-sim.mjs <file.json> [<file.json> ...]
 *   node scripts/validate-sim.mjs --kind=job <file.json>
 *   node scripts/validate-sim.mjs --kind=result <file.json>
 *   node scripts/validate-sim.mjs --help
 *
 * Exit codes: 0 = all valid, 1 = invalid content or unreadable file, 2 = usage error.
 */

import { readFile } from 'node:fs/promises'
import { validateSimDocument, validateSimJob, validateSimResult } from '../lib/sim-contract.mjs'

const USAGE = [
  'Usage: node scripts/validate-sim.mjs [--kind=job|result] <file.json> [...]',
  '',
  'Validates simulation job/result documents against the reserved contract',
  '(schemaVersion 1). Without --kind, the kind is detected from the document',
  '(job has "netlist", result has "status").',
  '',
  'Exit codes: 0 = valid, 1 = invalid/unreadable, 2 = usage error.',
].join('\n')

const rawArgs = process.argv.slice(2)
let forcedKind
const files = []

for (const arg of rawArgs) {
  if (arg === '--help' || arg === '-h') {
    console.log(USAGE)
    process.exit(0)
  } else if (arg.startsWith('--kind=')) {
    forcedKind = arg.slice('--kind='.length)
  } else if (arg.startsWith('--')) {
    console.error(`unknown option: ${arg}\n\n${USAGE}`)
    process.exit(2)
  } else {
    files.push(arg)
  }
}

if (files.length === 0) {
  console.error(USAGE)
  process.exit(2)
}
if (forcedKind !== undefined && forcedKind !== 'job' && forcedKind !== 'result') {
  console.error(`--kind must be "job" or "result", got: ${forcedKind}`)
  process.exit(2)
}

let failed = 0

for (const file of files) {
  let doc
  try {
    doc = JSON.parse(await readFile(file, 'utf8'))
  } catch (error) {
    console.error(`✗ ${file}: ${error instanceof Error ? error.message : String(error)}`)
    failed += 1
    continue
  }

  let check
  if (forcedKind === 'job') check = { kind: 'job', ...validateSimJob(doc) }
  else if (forcedKind === 'result') check = { kind: 'result', ...validateSimResult(doc) }
  else check = validateSimDocument(doc)

  if (check.ok) {
    console.log(`✓ ${file}: ${check.kind} valid`)
  } else {
    console.error(`✗ ${file}: ${check.kind ?? 'unknown'} invalid`)
    for (const error of check.errors) console.error(`  ${error.path}: ${error.message}`)
    failed += 1
  }
}

process.exit(failed === 0 ? 0 : 1)
