# @nodebug/logger

A simple Winston-based logger helper for Node.js applications.

## Features

- Creates structured JSON logs for `error` and `combined` files
- Adds console output automatically when not in production
- Creates the `logs/` directory if it does not exist
- Exposes a configurable logger factory
- Supports Node.js `>=26`
- Zero dependencies beyond Winston
- Easy to use and configure

## Installation

```bash
pnpm add @nodebug/logger
```

## Usage

### Default Logger

```js
import { log } from '@nodebug/logger'

// Use the default logger
log.info('Application started')
log.error('Something went wrong')
log.warn('Warning message')
log.debug('Debug message')
```

### Custom Logger

```js
import { createLogger } from '@nodebug/logger'

// Create a custom logger
const customLogger = createLogger({
  level: 'info',
  logDir: './logs',
  console: true,
})

customLogger.error('Something went wrong')
```

### Custom Logger with Different Configuration

```js
import { createLogger } from '@nodebug/logger'

// Create a logger with custom file names
const customLogger = createLogger({
  level: 'debug',
  logDir: './my-logs',
  console: false,
  errorFilename: 'errors.log',
  combinedFilename: 'combined.log',
})

customLogger.info('Custom logger configured')
```

## API

### `log`

The default logger instance. It writes to `logs/error.log` (errors only) and
`logs/combined.log` (all levels) as JSON, and adds colorized console output
unless `NODE_ENV=production`.

### `createLogger(options)`

Returns a Winston logger instance. The `logs/` directory is created
automatically if it does not exist.

Options:

- `level` — logger level (`debug`, `info`, `warn`, `error`) - default: `'debug'`
- `logDir` — directory for log files - default: `'logs'` (relative to the current working directory)
- `console` — boolean to enable console logging - default: `true` when not in production
- `errorFilename` — file name for error logs - default: `'error.log'`
- `combinedFilename` — file name for combined logs - default: `'combined.log'`

### Log file format

Both log files contain one JSON object per line:

```json
{ "level": "info", "message": "Application started", "timestamp": "2026-12-20" }
```

The `error.log` file only receives entries at the `error` level; `combined.log`
receives every entry that passes the configured `level`.

### Notes

- Winston flushes file writes asynchronously. In short-lived scripts, call
  `await logger.end()` (or `logger.end(true)`) before exiting to make sure
  buffered entries are written.
- The `level` option applies to the whole logger: entries below the level are
  dropped everywhere, including the log files.

## Development

Install dependencies:

```bash
pnpm install
```

To lint the code:

```bash
pnpm run lint
```

To format the code:

```bash
pnpm run format
```

Run tests:

```bash
pnpm test
```

The tests are run with [Vitest](https://vitest.dev/).

## License

This project is licensed under the Mozilla Public License 2.0.
