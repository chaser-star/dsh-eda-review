#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
/**
 * List the bundled skills and their sizes.
 *
 * Usage:
 *   node scripts/list-skills.mjs          # table
 *   node scripts/list-skills.mjs --json   # machine-readable
 */

import { fileURLToPath } from 'node:url'
import { loadSkillsFrom } from '../index.js'

const args = process.argv.slice(2)
if (args.includes('--help') || args.includes('-h')) {
  console.log('Usage: node scripts/list-skills.mjs [--json]')
  process.exit(0)
}

const root = fileURLToPath(new URL('../skills/', import.meta.url))
const skills = await loadSkillsFrom(root)

if (args.includes('--json')) {
  const rows = skills.map((skill) => ({
    name: skill.name,
    chars: skill.content.length,
    bytes: Buffer.byteLength(skill.content, 'utf8'),
    modelInvocable: skill.invocation.modelInvocable,
    userInvocable: skill.invocation.userInvocable,
    path: skill.path,
  }))
  console.log(JSON.stringify(rows, null, 2))
} else {
  const width = Math.max(4, ...skills.map((skill) => skill.name.length))
  console.log(`${'name'.padEnd(width)}  chars  bytes`)
  for (const skill of skills) {
    const chars = String(skill.content.length).padStart(5)
    const bytes = String(Buffer.byteLength(skill.content, 'utf8')).padStart(5)
    console.log(`${skill.name.padEnd(width)}  ${chars}  ${bytes}`)
  }
  console.log(`\n${skills.length} skill(s)`)
}
