import type { ConfigIssue } from '@zero1/core';
import { useLocale } from '@zero1/i18n';
import { Button } from '@zero1/ui';
import { useEditor } from './context.ts';
import { slotOf, unnamed } from './draft.ts';
import { S } from './strings.ts';

/** The button that takes the teacher to where a problem can be solved. Nothing when the message alone has to do. */
export function Solution({ issue, onStart, size, primary }: { issue: ConfigIssue; onStart?(): void; size?: 'sm' | 'md'; primary?: boolean }) {
  const editor = useEditor();
  const { engine, config, library, complete, pick, setPictures } = editor;
  const { t } = useLocale();
  const button = (label: string, onClick: () => void) => (
    <Button
      size={size}
      variant={primary ? 'primary' : 'secondary'}
      onClick={() => {
        onStart?.();
        onClick();
      }}
    >
      {label}
    </Button>
  );
  const gaps = unnamed(editor, library);
  if (gaps.some(({ resourceId }) => resourceId === issue.resourceId)) {
    return button(t(S.addNames), () => complete(gaps.map(({ resourceId, langs }) => ({ resourceId, fields: langs.map((lang) => ({ kind: 'name', lang })) }))));
  }
  const slot = issue.slotId ? slotOf(engine, issue.slotId) : undefined;
  if (!slot || issue.resourceId) return null;
  return button(t(S.addPictures), () => {
    void pick({ title: slot.label, kinds: slot.kinds, max: slot.max, selected: slot.get(config) }).then((chosen) => chosen && setPictures(slot, chosen));
  });
}
