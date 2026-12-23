import { useState } from 'react';
import { useI18n } from './i18n';
import { shareLink, siteUrl, type ShareOutcome } from './share';

export function ShareButton() {
  const { t } = useI18n();
  const [outcome, setOutcome] = useState<ShareOutcome | null>(null);
  const url = siteUrl();

  const onClick = async () => {
    setOutcome(await shareLink({ title: t.appName, text: t.shareText, url }));
  };

  return (
    <div className="share">
      <button type="button" className="btn btn--primary" onClick={onClick}>
        {t.share}
      </button>
      <div role="status" aria-live="polite">
        {outcome === 'copied' && <p>{t.linkCopied}</p>}
        {outcome === 'manual' && (
          <label className="share__manual">
            {t.copyThisLink}
            <input type="text" readOnly value={url} onFocus={(e) => e.currentTarget.select()} />
          </label>
        )}
      </div>
    </div>
  );
}
