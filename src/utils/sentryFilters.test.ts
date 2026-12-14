import { isIndexedDBTeardownError } from './sentryFilters'

describe('isIndexedDBTeardownError', () => {
  it('matches the WebKit "database deleted" error', () => {
    const error = new Error('UnknownError: Database deleted by request of the user')
    expect(isIndexedDBTeardownError(error)).toBe(true)
  })

  it('matches a DOMException-like object without Error prototype', () => {
    const error = { name: 'InvalidStateError', message: "Failed to execute 'transaction' on 'IDBDatabase': The database connection is closing." }
    expect(isIndexedDBTeardownError(error)).toBe(true)
  })

  it('matches on the event exception value when the original error is missing', () => {
    expect(isIndexedDBTeardownError(undefined, ['Connection to Indexed Database server lost. Refresh the page to try again'])).toBe(true)
  })

  it('ignores unrelated errors', () => {
    expect(isIndexedDBTeardownError(new Error('Cannot read properties of undefined'))).toBe(false)
    expect(isIndexedDBTeardownError(null)).toBe(false)
    expect(isIndexedDBTeardownError('ChunkLoadError: Loading chunk 453 failed.')).toBe(false)
  })
})
