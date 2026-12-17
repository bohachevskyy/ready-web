import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit'
import { API_BASE_URL } from '../config/api'

interface User {
  id: string
  email: string
  firebase_uid: string
  created_at: string
  updated_at: string
  first_name?: string
  last_name?: string
  name?: string
  language_level?: number
  birth_month?: number
  birth_year?: number
  native_language?: string
  // Set when the user opted out of marketing email (null/absent = subscribed)
  marketing_emails_opted_out_at?: string | null
}

interface AuthState {
  token: string | null
  tokenExpiresAt: string | null
  refreshToken: string | null
  refreshTokenExpiresAt: string | null
  user: User | null
  isLoading: boolean
  error: string | null
  networkError: boolean
  uiLanguage: string | null
}

const initialState: AuthState = {
  token: null,
  tokenExpiresAt: null,
  refreshToken: null,
  refreshTokenExpiresAt: null,
  user: null,
  isLoading: false,
  error: null,
  networkError: false,
  uiLanguage: null,
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  access_token: string
}

export interface FirebaseAuthRequest {
  firebase_token: string
}

export interface FirebaseAuthResponse {
  access_token: string
  access_token_expires_at: string
  refresh_token: string
  refresh_token_expires_at: string
  user: User
}

// Async thunk for traditional login
export const login = createAsyncThunk<LoginResponse, LoginRequest>(
  'auth/login',
  async (credentials) => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    })

    if (!response.ok) {
      throw new Error('Login failed')
    }

    const data = await response.json()
    return data
  }
)

// Async thunk for Firebase authentication
export const loginWithFirebase = createAsyncThunk<FirebaseAuthResponse, FirebaseAuthRequest>(
  'auth/loginWithFirebase',
  async (request) => {
    const response = await fetch(`${API_BASE_URL}/auth/firebase`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        id_token: request.firebase_token,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }),
    })

    if (!response.ok) {
      throw new Error('Firebase authentication failed')
    }

    const data = await response.json()
    return data
  }
)

// Async thunk for refreshing access token
export const refreshAccessToken = createAsyncThunk<FirebaseAuthResponse, string>(
  'auth/refreshToken',
  async (refreshToken, { rejectWithValue }) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          refresh_token: refreshToken,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        }),
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        return rejectWithValue({
          status: response.status,
          message: errorData.message || 'Token refresh failed'
        })
      }

      const data = await response.json()
      return data
    } catch (error) {
      // Network error or other unexpected error
      return rejectWithValue({
        status: 0,
        message: error instanceof Error ? error.message : 'Failed to refresh token'
      })
    }
  }
)

export const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setToken: (state, action: PayloadAction<string>) => {
      state.token = action.payload
    },
    setUser: (state, action: PayloadAction<User | null>) => {
      state.user = action.payload
    },
    updateUserLanguageLevel: (state, action: PayloadAction<number>) => {
      if (state.user) {
        state.user.language_level = action.payload
      }
    },
    setUILanguage: (state, action: PayloadAction<string>) => {
      state.uiLanguage = action.payload
    },
    clearAuth: (state) => {
      state.token = null
      state.tokenExpiresAt = null
      state.refreshToken = null
      state.refreshTokenExpiresAt = null
      state.user = null
      state.networkError = false
    },
  },
  extraReducers: (builder) => {
    builder
      // Traditional login
      .addCase(login.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(login.fulfilled, (state, action) => {
        state.isLoading = false
        state.token = action.payload.access_token
      })
      .addCase(login.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.error.message || 'Login failed'
      })
      // Firebase login
      .addCase(loginWithFirebase.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(loginWithFirebase.fulfilled, (state, action) => {
        state.isLoading = false
        state.token = action.payload.access_token
        state.tokenExpiresAt = action.payload.access_token_expires_at
        state.refreshToken = action.payload.refresh_token
        state.refreshTokenExpiresAt = action.payload.refresh_token_expires_at
        state.user = action.payload.user
      })
      .addCase(loginWithFirebase.rejected, (state, action) => {
        state.isLoading = false
        state.error = action.error.message || 'Firebase authentication failed'
      })
      // Refresh token
      .addCase(refreshAccessToken.pending, (state) => {
        state.isLoading = true
        state.error = null
      })
      .addCase(refreshAccessToken.fulfilled, (state, action) => {
        state.isLoading = false
        state.networkError = false
        state.token = action.payload.access_token
        state.tokenExpiresAt = action.payload.access_token_expires_at
        // Keep existing refresh token if backend doesn't return a new one
        state.refreshToken = action.payload.refresh_token || state.refreshToken
        state.refreshTokenExpiresAt = action.payload.refresh_token_expires_at || state.refreshTokenExpiresAt
        state.user = action.payload.user
      })
      .addCase(refreshAccessToken.rejected, (state, action) => {
        state.isLoading = false
        const errorPayload = action.payload as { status: number; message: string } | undefined

        // Only clear auth if it's an authentication error (401, 403)
        if (errorPayload && (errorPayload.status === 401 || errorPayload.status === 403)) {
          state.token = null
          state.tokenExpiresAt = null
          state.refreshToken = null
          state.refreshTokenExpiresAt = null
          state.user = null
          state.error = 'Session expired. Please login again.'
          state.networkError = false
        } else if (errorPayload && errorPayload.status === 0) {
          // Network error - set networkError flag but keep user logged in
          state.networkError = true
          state.error = errorPayload?.message || 'Network connection failed'
        } else {
          // Other transient failures - keep user logged in but show error
          state.networkError = false
          state.error = errorPayload?.message || 'Failed to refresh token. Retrying...'
          console.log('[AuthSlice] Token refresh failed with transient error, will retry')
        }
      })
  },
})

export const { setToken, setUser, updateUserLanguageLevel, setUILanguage, clearAuth } = authSlice.actions

export default authSlice.reducer
