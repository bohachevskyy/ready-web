import { useCallback, useState } from 'react'
import { useAppDispatch, useAppSelector } from '../store/store'
import { updateMarketingEmails } from '../store/userSlice'

/**
 * Email preferences in account settings: whether the user gets marketing
 * email (story emails, news). Account emails are always sent.
 */
export function useEmailPreferences() {
  const dispatch = useAppDispatch()
  const profile = useAppSelector((state) => state.user.profile)
  const [isSaving, setIsSaving] = useState(false)
  const [hasError, setHasError] = useState(false)

  const marketingEmails = !profile?.marketing_emails_opted_out_at

  const setMarketingEmails = useCallback(
    async (enabled: boolean) => {
      setIsSaving(true)
      setHasError(false)
      try {
        await dispatch(updateMarketingEmails({ enabled })).unwrap()
      } catch (err) {
        console.error('Failed to update email preferences', err)
        setHasError(true)
      } finally {
        setIsSaving(false)
      }
    },
    [dispatch],
  )

  return { marketingEmails, isSaving, hasError, setMarketingEmails }
}
