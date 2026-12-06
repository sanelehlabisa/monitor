import { localDateTimeInputValue } from '../../lib/dateTime';

/** Photo metadata can be missing or stale; the suggested time remains editable. */
export function suggestedPhotoTime(creationDate?: string): string {
  const time = creationDate ? Date.parse(creationDate) : NaN;
  return localDateTimeInputValue(Number.isFinite(time) && time <= Date.now() && time >= Date.UTC(2000, 0, 1)
    ? new Date(time) : new Date());
}
