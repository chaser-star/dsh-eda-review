// SPDX-License-Identifier: Apache-2.0
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  validateSimJob,
  validateSimResult,
  detectSimKind,
  validateSimDocument,
} from '../lib/sim-contract.mjs'

function validJob(overrides = {}) {
  return {
    schemaVersion: 1,
    jobId: 'job-001',
    skill: 'smps-review',
    analysis: 'loop',
    netlist: { format: 'spice', entry: 'sim/buck.cir' },
    limits: { maxTimeMs: 60000, maxPoints: 10000 },
    probes: ['v(out)'],
    ...overrides,
  }
}

function validResult(overrides = {}) {
  return {
    schemaVersion: 1,
    jobId: 'job-001',
    status: 'ok',
    metrics: { phaseMarginDeg: 52, crossoverHz: 60000 },
    waveforms: [{ name: 'v(out)', unit: 'V', points: [[0, 0], [1e-6, 5]] }],
    ...overrides,
  }
}

test('sim-contract: valid job and result pass', () => {
  assert.equal(validateSimJob(validJob()).ok, true)
  assert.equal(validateSimResult(validResult()).ok, true)
})

test('sim-contract: unknown top-level fields are rejected', () => {
  const result = validateSimJob(validJob({ runNow: true }))
  assert.equal(result.ok, false)
  assert.match(result.errors[0].path, /runNow/)
})

test('sim-contract: absolute and traversal paths are rejected', () => {
  for (const entry of ['C:\\netlists\\a.cir', '\\\\server\\share\\a.cir', '/tmp/a.cir', '../escape.cir']) {
    const result = validateSimJob(validJob({ netlist: { format: 'spice', entry } }))
    assert.equal(result.ok, false, `expected rejection for ${entry}`)
  }
})

test('sim-contract: unknown skill or analysis is rejected', () => {
  assert.equal(validateSimJob(validJob({ skill: 'unknown-skill' })).ok, false)
  assert.equal(validateSimJob(validJob({ analysis: 'fft' })).ok, false)
})

test('sim-contract: limits outside bounds are rejected', () => {
  assert.equal(validateSimJob(validJob({ limits: { maxTimeMs: 900000 } })).ok, false)
  assert.equal(validateSimJob(validJob({ limits: { maxPoints: 1 } })).ok, false)
})

test('sim-contract: too many probes are rejected', () => {
  const probes = Array.from({ length: 65 }, (_, index) => `net-${index}`)
  assert.equal(validateSimJob(validJob({ probes })).ok, false)
})

test('sim-contract: failed result must carry a warning', () => {
  const result = validateSimResult(validResult({ status: 'failed' }))
  assert.equal(result.ok, false)
  assert.match(result.errors.at(-1).message, /warning/)
})

test('sim-contract: waveform points must be number pairs', () => {
  const result = validateSimResult(
    validResult({ waveforms: [{ name: 'i(l)', points: [[0, 'x']] }] }),
  )
  assert.equal(result.ok, false)
})

test('sim-contract: absolute artifact paths are rejected', () => {
  const result = validateSimResult(validResult({ artifacts: ['D:\\out\\plot.png'] }))
  assert.equal(result.ok, false)
})

test('sim-contract: non-object inputs are rejected', () => {
  for (const value of [null, [], 'job', 42]) {
    assert.equal(validateSimJob(value).ok, false)
    assert.equal(validateSimResult(value).ok, false)
  }
})

test('sim-contract: schemaVersion must be 1', () => {
  assert.equal(validateSimJob(validJob({ schemaVersion: 2 })).ok, false)
  assert.equal(validateSimResult(validResult({ schemaVersion: 2 })).ok, false)
})

test('sim-contract: netlist format, entry and includes are validated', () => {
  assert.equal(validateSimJob(validJob({ netlist: { entry: 'a.cir' } })).ok, false)
  assert.equal(validateSimJob(validJob({ netlist: { format: 'ltspice', entry: 'a.cir' } })).ok, false)
  assert.equal(
    validateSimJob(validJob({ netlist: { format: 'spice', entry: 'a.cir', includes: 'b.lib' } })).ok,
    false,
  )
  assert.equal(
    validateSimJob(validJob({ netlist: { format: 'spice', entry: 'a.cir', includes: ['../x.lib'] } })).ok,
    false,
  )
})

test('sim-contract: tools and parameters are validated', () => {
  assert.equal(validateSimJob(validJob({ tools: { name: 'ltspice', extra: true } })).ok, false)
  assert.equal(validateSimJob(validJob({ tools: { name: 'x'.repeat(65) } })).ok, false)
  assert.equal(validateSimJob(validJob({ parameters: 'nope' })).ok, false)
})

test('sim-contract: probes and expectedOutputs are validated', () => {
  assert.equal(validateSimJob(validJob({ probes: 'v(out)' })).ok, false)
  assert.equal(validateSimJob(validJob({ probes: [42] })).ok, false)
  assert.equal(validateSimJob(validJob({ expectedOutputs: 'pm' })).ok, false)
  assert.equal(
    validateSimJob(validJob({ expectedOutputs: Array.from({ length: 17 }, (_, i) => `m${i}`) })).ok,
    false,
  )
})

test('sim-contract: limits must be an object', () => {
  assert.equal(validateSimJob(validJob({ limits: 'fast' })).ok, false)
})

test('sim-contract: result fields are validated', () => {
  assert.equal(validateSimResult(validResult({ jobId: 'x'.repeat(65) })).ok, false)
  assert.equal(validateSimResult(validResult({ status: 'done' })).ok, false)
  assert.equal(validateSimResult(validResult({ extra: 1 })).ok, false)
  assert.equal(validateSimResult(validResult({ metrics: { bad: {} } })).ok, false)
  assert.equal(validateSimResult(validResult({ metrics: 'x' })).ok, false)
  assert.equal(validateSimResult(validResult({ warnings: 'oops' })).ok, false)
  assert.equal(validateSimResult(validResult({ artifacts: 'plot.png' })).ok, false)
})

test('sim-contract: waveform shape is validated', () => {
  assert.equal(validateSimResult(validResult({ waveforms: 'x' })).ok, false)
  assert.equal(validateSimResult(validResult({ waveforms: [null] })).ok, false)
  assert.equal(validateSimResult(validResult({ waveforms: [{ name: 42 }] })).ok, false)
  assert.equal(validateSimResult(validResult({ waveforms: [{ name: 'v', unit: 'x'.repeat(33) }] })).ok, false)
  assert.equal(validateSimResult(validResult({ waveforms: [{ name: 'v', points: 'x' }] })).ok, false)
  assert.equal(validateSimResult(validResult({ waveforms: [{ name: 'v', path: 'C:\\x.csv' }] })).ok, false)
})

test('sim-contract: failed result with a warning passes', () => {
  const result = validateSimResult(validResult({ status: 'timeout', warnings: ['timeout after 60s'] }))
  assert.equal(result.ok, true)
})

test('sim-contract: bundled example payloads validate', () => {
  const job = JSON.parse(readFileSync(new URL('../sim/example-job.json', import.meta.url), 'utf8'))
  const result = JSON.parse(readFileSync(new URL('../sim/example-result.json', import.meta.url), 'utf8'))
  const jobCheck = validateSimJob(job)
  const resultCheck = validateSimResult(result)
  assert.equal(jobCheck.ok, true, JSON.stringify(jobCheck.errors))
  assert.equal(resultCheck.ok, true, JSON.stringify(resultCheck.errors))
})

test('sim-contract: detectSimKind identifies job and result documents', () => {
  assert.equal(detectSimKind(validJob()), 'job')
  assert.equal(detectSimKind(validResult()), 'result')
  assert.equal(detectSimKind({}), undefined)
  assert.equal(detectSimKind(null), undefined)
})

test('sim-contract: validateSimDocument dispatches by kind', () => {
  assert.equal(validateSimDocument(validJob()).ok, true)
  assert.equal(validateSimDocument(validResult()).ok, true)
  const bad = validateSimDocument({ hello: 'world' })
  assert.equal(bad.ok, false)
  assert.equal(bad.kind, undefined)
})

test('sim-contract: validateSimDocument flags invalid job content', () => {
  const check = validateSimDocument({ ...validJob(), jobId: 'bad id with spaces' })
  assert.equal(check.ok, false)
  assert.equal(check.kind, 'job')
})
