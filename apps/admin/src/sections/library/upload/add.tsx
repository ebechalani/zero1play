// Files come in through a button, or fall from anywhere onto the page.
import { useCallback, useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Icon } from '@zero1/art';
import { useLocale } from '@zero1/i18n';
import { Button, useToast, type ButtonProps } from '@zero1/ui';
import { useWorkspace } from '../../../app/context.tsx';
import { S } from '../strings.ts';
import { followFiles } from '../windowFiles.ts';
import { uploadsOf } from './uploads.ts';

type Dropped = { source: File; folder: string };
const ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml,audio/*,video/mp4,video/webm,.svg,.m4a,.weba,.json';

/** Takes files into the library and shows how they arrive. */
function useAddFiles() {
  const { t, lang } = useLocale();
  const workspace = useWorkspace();
  const navigate = useNavigate();
  const toast = useToast();
  return useCallback(
    (files: readonly Dropped[]) => {
      // Systems leave files like .DS_Store in every folder.
      const wanted = files.filter(({ source }) => !/^(\.|thumbs\.db$|desktop\.ini$)/i.test(source.name));
      if (wanted.length === 0) return void toast.info(t(S.noFiles));
      // File names are hardly ever in Arabic, even when the portal is.
      uploadsOf(workspace).add(wanted, lang === 'ar' ? 'en' : lang);
      void navigate('/library?new');
    },
    [t, lang, workspace, navigate, toast],
  );
}

/**
 * The file dialog of the system. It hangs on the page itself: another part of the portal may
 * appear while somebody is still choosing, and what they choose must not get lost then.
 */
function chooseFiles(accept: string): Promise<File[]> {
  return new Promise((resolve) => {
    const input = Object.assign(document.createElement('input'), { type: 'file', multiple: true, hidden: true, accept });
    const finish = () => {
      input.remove();
      resolve([...(input.files ?? [])]);
    };
    input.addEventListener('change', finish);
    input.addEventListener('cancel', finish);
    document.body.append(input);
    input.click();
  });
}

export function AddFilesButton(look: Pick<ButtonProps, 'variant' | 'size'>) {
  const { t } = useLocale();
  const add = useAddFiles();
  const choose = async () => {
    const files = await chooseFiles(ACCEPT);
    if (files.length > 0) add(files.map((source) => ({ source, folder: '' })));
  };
  return (
    <Button icon="upload" {...look} onClick={() => void choose()}>
      {t(S.addFiles)}
    </Button>
  );
}

/** The whole window catches files. */
export function DropEverywhere({ children }: { children: ReactNode }) {
  const { t } = useLocale();
  const add = useAddFiles();
  const [over, setOver] = useState(false);
  const take = useEffectEvent(async (event: DragEvent) => {
    setOver(false);
    add(await readDrop(event.dataTransfer!));
  });
  useEffect(
    () =>
      followFiles({
        over(event) {
          setOver(true);
          event.dataTransfer!.dropEffect = 'copy';
        },
        leave: () => setOver(false),
        drop: (event) => void take(event),
      }),
    [],
  );
  return (
    <>
      {children}
      {over && (
        <div className="library-drop">
          <div>
            <span>
              <Icon name="download" />
            </span>
            <strong>{t(S.letGo)}</strong>
            <p>{t(S.letGoText)}</p>
          </div>
        </div>
      )}
    </>
  );
}

/** All files of a drop, also those inside folders, with the folder they were in. */
async function readDrop({ items, files }: DataTransfer): Promise<Dropped[]> {
  // The browser forgets the drop at the first pause, so everything is asked for before.
  const entries = [...items].flatMap((item) => item.webkitGetAsEntry?.() ?? []);
  const plain = [...files];
  if (!entries.some((entry) => entry.isDirectory)) return plain.map((source) => ({ source, folder: '' }));
  return (await Promise.all(entries.map((entry) => readEntry(entry, '')))).flat();
}

async function readEntry(entry: FileSystemEntry, folder: string): Promise<Dropped[]> {
  if (entry.isFile) {
    const source = await new Promise<File | null>((resolve) => (entry as FileSystemFileEntry).file(resolve, () => resolve(null)));
    return source ? [{ source, folder }] : [];
  }
  const reader = (entry as FileSystemDirectoryEntry).createReader();
  const inside: FileSystemEntry[] = [];
  // A folder is handed out in portions. An empty one is the end.
  while (true) {
    const some = await new Promise<FileSystemEntry[]>((resolve) => reader.readEntries(resolve, () => resolve([])));
    if (some.length === 0) break;
    inside.push(...some);
  }
  const path = folder ? `${folder}/${entry.name}` : entry.name;
  return (await Promise.all(inside.map((one) => readEntry(one, path)))).flat();
}
