import { Logger } from 'winston'

declare const log: Logger
interface LoggerOptions {
  level?: string
  logDir?: string
  console?: boolean
  errorFilename?: string
  combinedFilename?: string
}

declare function createLogger(options?: LoggerOptions): Logger

export { createLogger, log }
