import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

export function LoadFeedback({ pending, error, retry }: { pending: boolean; error: boolean; retry: () => void }) {
  const { t } = useTranslation('common');
  if (pending) return <p role="status" className="text-sm text-muted-foreground">{t('requests.loading')}</p>;
  if (!error) return null;
  return <div className="space-y-2"><p role="alert" className="text-sm text-destructive">{t('requests.loadError')}</p><Button variant="outline" onClick={retry}>{t('requests.retry')}</Button></div>;
}

export function WriteFeedback({ error, pending, retry, operation }: { error: boolean; pending: boolean; retry: () => void; operation: 'update' | 'delete' }) {
  const { t } = useTranslation('common');
  if (!error) return null;
  return <div className="space-y-2"><p role="alert" className="text-sm text-destructive">{t(`requests.${operation}Error`)}</p><Button type="button" variant="outline" disabled={pending} onClick={retry}>{t('requests.retry')}</Button></div>;
}