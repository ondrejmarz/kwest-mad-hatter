import { type FormEvent, useState } from 'react';

import { MAX_REASON_LENGTH } from '../../domain/proposal';
import { useTranslation } from '../../i18n/LocaleProvider';
import { Button } from '../../ui/Button';
import { FormError } from '../../ui/FormError';
import { TextInput } from '../../ui/TextInput';

/**
 * Turning a proposal down (spec 5): the short reason its author will read, and the button that sends
 * it. An organizer uses it for a player's proposal, the app owner for one meant for the library.
 */
export function ReasonForm({
  submitLabel,
  busy,
  error,
  onSubmit,
}: {
  submitLabel: string;
  busy: boolean;
  error: string | null;
  onSubmit: (reason: string) => void;
}) {
  const { t } = useTranslation();
  const [reason, setReason] = useState('');
  const submit = (event: FormEvent): void => {
    event.preventDefault();
    if (!busy) onSubmit(reason);
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <TextInput
        label={t('proposals.reasonLabel')}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        maxLength={MAX_REASON_LENGTH}
        autoFocus
      />
      <FormError message={error} />
      <Button type="submit" variant="danger" disabled={busy || reason.trim() === ''}>
        {submitLabel}
      </Button>
    </form>
  );
}
