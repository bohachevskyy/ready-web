import { Mail } from 'lucide-react';
import { useTranslation } from '../i18n/useTranslation';
import { useEmailPreferences } from '../hooks/useEmailPreferences';
import { DuoCard } from './ui/duo-card';

export function EmailPreferencesSection() {
  const { t } = useTranslation();
  const { marketingEmails, isSaving, hasError, setMarketingEmails } = useEmailPreferences();

  return (
    <DuoCard className="anim-slide p-7">
      <div className="flex items-center gap-3.5">
        <div className="w-[52px] h-[52px] rounded-full bg-green-soft text-green grid place-items-center shrink-0">
          <Mail className="h-6 w-6" strokeWidth={2.2} />
        </div>
        <div>
          <h2 className="font-black text-[26px] m-0 leading-tight">{t('emailPreferences.title')}</h2>
          <div className="text-ink-mute text-sm font-semibold mt-0.5">
            {t('emailPreferences.subtitle')}
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-4">
        <div className="flex-1">
          <div id="marketing-emails-label" className="text-[15px] font-black">
            {t('emailPreferences.marketingLabel')}
          </div>
          <div className="text-ink-soft text-[13px] font-semibold mt-0.5">
            {t('emailPreferences.marketingHint')}
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={marketingEmails}
          aria-labelledby="marketing-emails-label"
          disabled={isSaving}
          onClick={() => setMarketingEmails(!marketingEmails)}
          className={`relative w-[52px] h-[30px] shrink-0 rounded-full border-0 cursor-pointer transition-colors disabled:opacity-60 disabled:cursor-wait ${
            marketingEmails ? 'bg-green' : 'bg-line-2'
          }`}
        >
          <span
            className={`absolute top-[3px] left-[3px] w-6 h-6 rounded-full bg-white shadow transition-transform ${
              marketingEmails ? 'translate-x-[22px]' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {hasError && (
        <p className="text-sm font-bold text-heart-deep mt-3">{t('emailPreferences.saveFailed')}</p>
      )}
    </DuoCard>
  );
}
