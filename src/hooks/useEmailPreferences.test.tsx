import { ReactNode } from 'react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import { renderHook, act } from '@testing-library/react'
import { useEmailPreferences } from './useEmailPreferences'
import userReducer from '../store/userSlice'

jest.mock('../utils/fetchWithAuth', () => ({
  fetchWithAuth: jest.fn(),
}))

import { fetchWithAuth } from '../utils/fetchWithAuth'

const mockFetchWithAuth = fetchWithAuth as jest.MockedFunction<typeof fetchWithAuth>

const baseUser = {
  id: 'user-1',
  email: 'reader@example.com',
  firebase_uid: 'fb-1',
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
}

function setup(optedOutAt: string | null) {
  const store = configureStore({
    reducer: { user: userReducer },
    preloadedState: {
      user: {
        profile: { ...baseUser, marketing_emails_opted_out_at: optedOutAt },
        isLoading: false,
        isUpdating: false,
        error: null,
      },
    },
  })
  const wrapper = ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider>
  return { store, ...renderHook(() => useEmailPreferences(), { wrapper }) }
}

describe('useEmailPreferences', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('is on when the user has not opted out, off when they have', () => {
    expect(setup(null).result.current.marketingEmails).toBe(true)
    expect(setup('2026-12-16T10:00:00Z').result.current.marketingEmails).toBe(false)
  })

  it('turns marketing email off via PATCH /users and stores the updated user', async () => {
    mockFetchWithAuth.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ ...baseUser, marketing_emails_opted_out_at: '2026-12-16T10:00:00Z' }),
    } as Response)
    const { result, store } = setup(null)

    await act(async () => {
      await result.current.setMarketingEmails(false)
    })

    expect(mockFetchWithAuth).toHaveBeenCalledWith(
      expect.stringMatching(/\/users$/),
      expect.objectContaining({ method: 'PATCH', body: JSON.stringify({ marketing_emails: false }) }),
    )
    expect(result.current.marketingEmails).toBe(false)
    expect(store.getState().user.profile?.marketing_emails_opted_out_at).toBe('2026-12-16T10:00:00Z')
    expect(result.current.isSaving).toBe(false)
    expect(result.current.hasError).toBe(false)
  })

  it('turns marketing email back on', async () => {
    mockFetchWithAuth.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ ...baseUser, marketing_emails_opted_out_at: null }),
    } as Response)
    const { result } = setup('2026-12-16T10:00:00Z')

    await act(async () => {
      await result.current.setMarketingEmails(true)
    })

    expect(mockFetchWithAuth).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ body: JSON.stringify({ marketing_emails: true }) }),
    )
    expect(result.current.marketingEmails).toBe(true)
  })

  it('keeps the old value and reports an error when saving fails', async () => {
    mockFetchWithAuth.mockResolvedValueOnce({ ok: false, status: 500 } as Response)
    const { result } = setup(null)

    await act(async () => {
      await result.current.setMarketingEmails(false)
    })

    expect(result.current.marketingEmails).toBe(true)
    expect(result.current.hasError).toBe(true)
    expect(result.current.isSaving).toBe(false)
  })
})
