// Test file for @nodebug/logger
import { mkdtempSync, readFileSync, rmSync } from 'fs'
import { tmpdir } from 'os'
import { join } from 'path'
import { afterAll, describe, expect, it } from 'vitest'
import { log, createLogger } from '../index.js'

// Each test gets an isolated log directory so file assertions never touch
// the real ./logs directory of the repository.
const tempDirs = []

function makeTempDir() {
  const dir = mkdtempSync(join(tmpdir(), 'logger-test-'))
  tempDirs.push(dir)
  return dir
}

// Winston's file transport flushes asynchronously, so log writes must be
// awaited with a small delay before the files are readable.
async function flush() {
  await new Promise((resolve) => setTimeout(resolve, 200))
}

afterAll(() => {
  for (const dir of tempDirs) {
    rmSync(dir, { recursive: true, force: true })
  }
})

describe('exports', () => {
  it('should export default logger', () => {
    expect(log).toBeDefined()
    expect(typeof log.info).toBe('function')
  })

  it('should export createLogger function', () => {
    expect(createLogger).toBeDefined()
    expect(typeof createLogger).toBe('function')
  })
})

describe('default logger', () => {
  it('should be able to log messages at every level', () => {
    expect(() => {
      log.info('Test message')
      log.error('Error message')
      log.warn('Warning message')
      log.debug('Debug message')
    }).not.toThrow()
  })
})

describe('createLogger', () => {
  it('should return a winston logger instance', () => {
    const customLogger = createLogger({
      logDir: makeTempDir(),
      console: false,
    })

    expect(customLogger).toBeDefined()
    expect(typeof customLogger.info).toBe('function')
  })

  it('should work without options', () => {
    const originalCwd = process.cwd()
    const dir = makeTempDir()
    process.chdir(dir)
    try {
      const customLogger = createLogger()
      expect(customLogger).toBeDefined()
    } finally {
      process.chdir(originalCwd)
    }
  })

  it('should write JSON entries to the combined log file', async () => {
    const logDir = makeTempDir()
    const customLogger = createLogger({ logDir, console: false })

    await customLogger.info('hello from combined')
    await flush()
    const content = readFileSync(join(logDir, 'combined.log'), 'utf8')
    const entry = JSON.parse(content.trim().split('\n').pop())
    expect(entry.message).toBe('hello from combined')
    expect(entry.level).toBe('info')
  })

  it('should write only errors to the error log file', async () => {
    const logDir = makeTempDir()
    const customLogger = createLogger({ logDir, console: false })

    await customLogger.error('boom')
    await customLogger.info('not an error')
    await flush()
    const content = readFileSync(join(logDir, 'error.log'), 'utf8')
    const entry = JSON.parse(content.trim().split('\n').pop())
    expect(entry.message).toBe('boom')
    expect(entry.level).toBe('error')
  })

  it('should honor custom file names', async () => {
    const logDir = makeTempDir()
    const customLogger = createLogger({
      logDir,
      console: false,
      errorFilename: 'errors.log',
      combinedFilename: 'all.log',
    })

    await customLogger.error('custom names')
    await flush()
    expect(readFileSync(join(logDir, 'errors.log'), 'utf8')).toContain(
      'custom names',
    )
    expect(readFileSync(join(logDir, 'all.log'), 'utf8')).toContain(
      'custom names',
    )
  })

  it('should honor the level option', () => {
    const logDir = makeTempDir()
    const customLogger = createLogger({
      logDir,
      console: false,
      level: 'error',
    })

    expect(customLogger.isInfoEnabled()).toBe(false)
    expect(customLogger.isErrorEnabled()).toBe(true)
  })

  it('should create the log directory if it does not exist', async () => {
    const logDir = join(makeTempDir(), 'nested', 'logs')
    const customLogger = createLogger({ logDir, console: false })

    await customLogger.info('nested dir')
    await flush()
    expect(() => readFileSync(join(logDir, 'combined.log'))).not.toThrow()
  })

  it('should add a console transport when console is true', () => {
    const customLogger = createLogger({
      logDir: makeTempDir(),
      console: true,
    })

    expect(customLogger.transports.some((t) => t.name === 'console')).toBe(true)
  })

  it('should not add a console transport when console is false', () => {
    const customLogger = createLogger({
      logDir: makeTempDir(),
      console: false,
    })

    expect(customLogger.transports.some((t) => t.name === 'console')).toBe(
      false,
    )
  })

  it('should default console to off in production', () => {
    const originalEnv = process.env.NODE_ENV
    process.env.NODE_ENV = 'production'
    try {
      const customLogger = createLogger({ logDir: makeTempDir() })

      expect(customLogger.transports.some((t) => t.name === 'console')).toBe(
        false,
      )
    } finally {
      process.env.NODE_ENV = originalEnv
    }
  })
})
