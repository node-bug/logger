import { mkdirSync } from 'fs'
import { join } from 'path'
import { createLogger, format, transports } from 'winston'

const { colorize, combine, timestamp, printf } = format

// Winston npm levels ordered from most to least severe.
const LEVELS = ['error', 'warn', 'info', 'http', 'verbose', 'debug', 'silly']

// Define your custom format with printf.
const consoleFormat = printf(
  (info) => `${info.timestamp} ${info.level}: ${info.message}`,
)

function buildLogger({
  level = 'debug',
  logDir = join(process.cwd(), 'logs'),
  console: enableConsole = process.env.NODE_ENV !== 'production',
  errorFilename = 'error.log',
  combinedFilename = 'combined.log',
} = {}) {
  mkdirSync(logDir, { recursive: true })

  // Winston raises the effective logger level to the lowest transport level,
  // so a transport more verbose than the requested level would silently
  // override it. Clamp transport levels to the requested level.
  const requested = LEVELS.indexOf(level)
  const clamp = (transportLevel) => {
    const t = LEVELS.indexOf(transportLevel)
    return t > requested ? level : transportLevel
  }

  const logger = createLogger({
    level,
    format: combine(format.splat(), format.simple()),
    transports: [
      //
      // - Write all logs with level `error` and below to `error.log`.
      // - Write all logs with level `debug` and below to `combined.log`.
      //
      new transports.File({
        filename: join(logDir, errorFilename),
        level: clamp('error'),
        format: combine(timestamp({ format: 'YYYY-MM-DD' }), format.json()),
      }),
      new transports.File({
        filename: join(logDir, combinedFilename),
        level: clamp('debug'),
        format: combine(timestamp({ format: 'YYYY-MM-DD' }), format.json()),
      }),
    ],
  })

  if (enableConsole) {
    logger.add(
      new transports.Console({
        format: combine(timestamp(), colorize(), consoleFormat),
      }),
    )
  }

  return logger
}

const log = buildLogger()

export { buildLogger as createLogger, log }
