// SPDX-License-Identifier: Apache-2.0
/**
 * Reserved simulation interface (schemaVersion 1).
 *
 * Pure validation helpers: no I/O, no network, no side effects. An adapter that
 * later implements the executor can import these to fail closed before it runs
 * any tool. The JSON Schemas under sim/ stay the normative document; this module
 * mirrors them for runtime checks.
 */

export const SIM_JOB_SCHEMA_VERSION = 1
export const SIM_RESULT_SCHEMA_VERSION = 1

const SKILLS = new Set([
  'eda-project-review',
  'hf-rf-review',
  'hs-si-review',
  'hv-surge-review',
  'smps-review',
])
const ANALYSES = new Set(['tran', 'ac', 'dc', 'param', 'sweep', 'loop', 'thermal', 'emc'])
const FORMATS = new Set(['spice', 'plecs', 'simulink', 'native'])
const STATUSES = new Set(['ok', 'failed', 'timeout', 'rejected'])

const JOB_ID = /^[A-Za-z0-9._-]{1,64}$/
const ABSOLUTE_PATH = /^(?:[A-Za-z]:[\\/]|\\\\|\/)/

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function isRelativePath(value) {
  if (typeof value !== 'string' || value.length === 0 || value.length > 512) return false
  if (ABSOLUTE_PATH.test(value)) return false
  return !value.split(/[\\/]+/).includes('..')
}

function push(errors, path, message) {
  errors.push({ path, message })
}

function rejectUnknownKeys(errors, path, value, allowed) {
  if (!isPlainObject(value)) return
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) push(errors, `${path}.${key}`, 'unknown field')
  }
}

function checkString(errors, path, value, min, max) {
  if (typeof value !== 'string') {
    push(errors, path, 'must be a string')
    return
  }
  if (value.length < min) push(errors, path, `must be at least ${min} character(s)`)
  if (value.length > max) push(errors, path, `must be at most ${max} character(s)`)
}

function validateTools(errors, path, tools) {
  if (tools === undefined) return
  if (!isPlainObject(tools)) {
    push(errors, path, 'must be an object')
    return
  }
  rejectUnknownKeys(errors, path, tools, ['name', 'version'])
  if (tools.name !== undefined) checkString(errors, `${path}.name`, tools.name, 1, 64)
  if (tools.version !== undefined) checkString(errors, `${path}.version`, tools.version, 1, 32)
}

function validateNetlist(errors, netlist) {
  if (!isPlainObject(netlist)) {
    push(errors, '$.netlist', 'must be an object')
    return
  }
  rejectUnknownKeys(errors, '$.netlist', netlist, ['format', 'entry', 'includes'])
  if (!FORMATS.has(netlist.format)) {
    push(errors, '$.netlist.format', `must be one of ${[...FORMATS].join(', ')}`)
  }
  if (!isRelativePath(netlist.entry)) {
    push(errors, '$.netlist.entry', 'must be a relative path (no drive letter, UNC or ..)')
  }
  if (netlist.includes !== undefined) {
    if (!Array.isArray(netlist.includes)) {
      push(errors, '$.netlist.includes', 'must be an array')
    } else {
      if (netlist.includes.length > 32) push(errors, '$.netlist.includes', 'must contain at most 32 items')
      netlist.includes.forEach((item, index) => {
        if (!isRelativePath(item)) push(errors, `$.netlist.includes[${index}]`, 'must be a relative path')
      })
    }
  }
}

function validateLimits(errors, limits) {
  if (limits === undefined) return
  if (!isPlainObject(limits)) {
    push(errors, '$.limits', 'must be an object')
    return
  }
  rejectUnknownKeys(errors, '$.limits', limits, ['maxTimeMs', 'maxPoints'])
  if (limits.maxTimeMs !== undefined) {
    if (!Number.isInteger(limits.maxTimeMs) || limits.maxTimeMs < 100 || limits.maxTimeMs > 600000) {
      push(errors, '$.limits.maxTimeMs', 'must be an integer between 100 and 600000')
    }
  }
  if (limits.maxPoints !== undefined) {
    if (!Number.isInteger(limits.maxPoints) || limits.maxPoints < 10 || limits.maxPoints > 1000000) {
      push(errors, '$.limits.maxPoints', 'must be an integer between 10 and 1000000')
    }
  }
}

/**
 * Validate a simulation job request.
 * @param {unknown} job
 * @returns {{ok: boolean, errors: Array<{path: string, message: string}>}}
 */
export function validateSimJob(job) {
  const errors = []
  if (!isPlainObject(job)) {
    push(errors, '$', 'job must be an object')
    return { ok: false, errors }
  }

  rejectUnknownKeys(errors, '$', job, [
    'schemaVersion', 'jobId', 'createdAt', 'skill', 'analysis',
    'netlist', 'tools', 'parameters', 'probes', 'limits', 'expectedOutputs',
  ])

  if (job.schemaVersion !== SIM_JOB_SCHEMA_VERSION) {
    push(errors, '$.schemaVersion', `must equal ${SIM_JOB_SCHEMA_VERSION}`)
  }
  if (typeof job.jobId !== 'string' || !JOB_ID.test(job.jobId)) {
    push(errors, '$.jobId', 'must match [A-Za-z0-9._-]{1,64}')
  }
  if (job.createdAt !== undefined) checkString(errors, '$.createdAt', job.createdAt, 1, 64)
  if (!SKILLS.has(job.skill)) push(errors, '$.skill', `must be one of ${[...SKILLS].join(', ')}`)
  if (!ANALYSES.has(job.analysis)) push(errors, '$.analysis', `must be one of ${[...ANALYSES].join(', ')}`)

  validateNetlist(errors, job.netlist)
  validateTools(errors, '$.tools', job.tools)
  validateLimits(errors, job.limits)

  if (job.parameters !== undefined && !isPlainObject(job.parameters)) {
    push(errors, '$.parameters', 'must be an object')
  }
  if (job.probes !== undefined) {
    if (!Array.isArray(job.probes)) {
      push(errors, '$.probes', 'must be an array')
    } else {
      if (job.probes.length > 64) push(errors, '$.probes', 'must contain at most 64 items')
      job.probes.forEach((probe, index) => {
        checkString(errors, `$.probes[${index}]`, probe, 1, 128)
      })
    }
  }
  if (job.expectedOutputs !== undefined) {
    if (!Array.isArray(job.expectedOutputs)) {
      push(errors, '$.expectedOutputs', 'must be an array')
    } else {
      if (job.expectedOutputs.length > 16) push(errors, '$.expectedOutputs', 'must contain at most 16 items')
      job.expectedOutputs.forEach((name, index) => {
        checkString(errors, `$.expectedOutputs[${index}]`, name, 1, 128)
      })
    }
  }

  return { ok: errors.length === 0, errors }
}

/**
 * Validate a simulation result payload.
 * @param {unknown} result
 * @returns {{ok: boolean, errors: Array<{path: string, message: string}>}}
 */
export function validateSimResult(result) {
  const errors = []
  if (!isPlainObject(result)) {
    push(errors, '$', 'result must be an object')
    return { ok: false, errors }
  }

  rejectUnknownKeys(errors, '$', result, [
    'schemaVersion', 'jobId', 'status', 'tool', 'metrics', 'waveforms', 'warnings', 'artifacts',
  ])

  if (result.schemaVersion !== SIM_RESULT_SCHEMA_VERSION) {
    push(errors, '$.schemaVersion', `must equal ${SIM_RESULT_SCHEMA_VERSION}`)
  }
  checkString(errors, '$.jobId', result.jobId, 1, 64)
  if (!STATUSES.has(result.status)) {
    push(errors, '$.status', `must be one of ${[...STATUSES].join(', ')}`)
  }

  validateTools(errors, '$.tool', result.tool)

  if (result.metrics !== undefined) {
    if (!isPlainObject(result.metrics)) {
      push(errors, '$.metrics', 'must be an object')
    } else {
      for (const [key, value] of Object.entries(result.metrics)) {
        const kind = typeof value
        if (kind !== 'number' && kind !== 'string' && kind !== 'boolean') {
          push(errors, `$.metrics.${key}`, 'must be a number, string or boolean')
        }
      }
    }
  }

  if (result.waveforms !== undefined) {
    if (!Array.isArray(result.waveforms)) {
      push(errors, '$.waveforms', 'must be an array')
    } else {
      if (result.waveforms.length > 32) push(errors, '$.waveforms', 'must contain at most 32 items')
      result.waveforms.forEach((wave, index) => {
        const path = `$.waveforms[${index}]`
        if (!isPlainObject(wave)) {
          push(errors, path, 'must be an object')
          return
        }
        rejectUnknownKeys(errors, path, wave, ['name', 'unit', 'points', 'path'])
        checkString(errors, `${path}.name`, wave.name, 1, 128)
        if (wave.unit !== undefined) checkString(errors, `${path}.unit`, wave.unit, 1, 32)
        if (wave.points !== undefined) {
          if (!Array.isArray(wave.points)) {
            push(errors, `${path}.points`, 'must be an array')
          } else {
            if (wave.points.length > 100000) push(errors, `${path}.points`, 'must contain at most 100000 points')
            wave.points.forEach((point, pointIndex) => {
              const okPoint =
                Array.isArray(point) &&
                point.length === 2 &&
                typeof point[0] === 'number' &&
                typeof point[1] === 'number'
              if (!okPoint) push(errors, `${path}.points[${pointIndex}]`, 'must be a [number, number] pair')
            })
          }
        }
        if (wave.path !== undefined && !isRelativePath(wave.path)) {
          push(errors, `${path}.path`, 'must be a relative path')
        }
      })
    }
  }

  if (result.warnings !== undefined) {
    if (!Array.isArray(result.warnings)) {
      push(errors, '$.warnings', 'must be an array')
    } else {
      if (result.warnings.length > 64) push(errors, '$.warnings', 'must contain at most 64 items')
      result.warnings.forEach((warning, index) => {
        checkString(errors, `$.warnings[${index}]`, warning, 1, 256)
      })
    }
  }

  if (result.artifacts !== undefined) {
    if (!Array.isArray(result.artifacts)) {
      push(errors, '$.artifacts', 'must be an array')
    } else {
      if (result.artifacts.length > 32) push(errors, '$.artifacts', 'must contain at most 32 items')
      result.artifacts.forEach((artifact, index) => {
        if (!isRelativePath(artifact)) push(errors, `$.artifacts[${index}]`, 'must be a relative path')
      })
    }
  }

  if ((result.status === 'failed' || result.status === 'timeout') &&
      (!Array.isArray(result.warnings) || result.warnings.length === 0)) {
    push(errors, '$.warnings', 'failed/timeout results must include at least one warning')
  }

  return { ok: errors.length === 0, errors }
}

/**
 * Guess whether a parsed JSON document is a job or a result.
 * @param {unknown} value
 * @returns {'job' | 'result' | undefined}
 */
export function detectSimKind(value) {
  if (!isPlainObject(value)) return undefined
  if (value.netlist !== undefined) return 'job'
  if (value.status !== undefined) return 'result'
  return undefined
}

/**
 * Validate a job or a result without knowing its kind in advance.
 * @param {unknown} value
 * @returns {{kind: 'job' | 'result' | undefined, ok: boolean, errors: Array<{path: string, message: string}>}}
 */
export function validateSimDocument(value) {
  const kind = detectSimKind(value)
  if (kind === 'job') return { kind, ...validateSimJob(value) }
  if (kind === 'result') return { kind, ...validateSimResult(value) }
  return {
    kind: undefined,
    ok: false,
    errors: [{ path: '$', message: 'cannot detect job or result (missing netlist/status)' }],
  }
}
