import { Fragment, useEffect, useState, type DragEvent } from 'react';
import { MIME_EXTENSIONS, type Mime } from '@zero1/core';
import { Icon, type IconName } from '@zero1/art';
import { useLocale, type Locale } from '@zero1/i18n';
import { Spinner } from '../actions/Spinner.tsx';
import { formatBytes } from '../lib/format.ts';
import { S } from '../strings.ts';
import { Field, type FieldTexts } from './Field.tsx';

export interface FileDropProps extends FieldTexts {
  /** What is allowed: media types (`image/png`, `image/*`) and endings (`.zero1`). */
  accept: readonly string[];
  /** Largest size of one file. */
  maxBytes?: number;
  multiple?: boolean;
  /** Receives only files that passed the checks. */
  onFiles(files: File[]): void;
  icon?: IconName;
  /** The files are being read or uploaded. */
  busy?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Drop files here, or click to choose them. Says what is wrong with a file that does not fit. */
export function FileDrop(props: FileDropProps) {
  const { accept, maxBytes, multiple = false, onFiles, icon = 'upload', busy = false, disabled = false, error, help, ...texts } = props;
  const locale = useLocale();
  const { t } = locale;
  const [over, setOver] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const off = disabled || busy;

  // A file that lands next to the box would replace the whole app in the browser.
  useEffect(() => {
    const ignore = (event: Event) => event.preventDefault();
    window.addEventListener('dragover', ignore);
    window.addEventListener('drop', ignore);
    return () => {
      window.removeEventListener('dragover', ignore);
      window.removeEventListener('drop', ignore);
    };
  }, []);

  const take = (list: FileList | null) => {
    const files = [...(list ?? [])];
    if (off || files.length === 0) return;
    if (!multiple && files.length > 1) return setProblems([t(S.oneFile)]);
    const found = files.map((file) => fileProblem(file, accept, maxBytes));
    setProblems(files.flatMap((file, i) => (found[i] ? [t(S[found[i]], { name: file.name, size: size(maxBytes, locale) })] : [])));
    const good = files.filter((_, i) => found[i] === null);
    if (good.length > 0) onFiles(good);
  };
  const drag = (event: DragEvent, inside: boolean) => {
    event.preventDefault();
    if (off) return;
    // Moving over a child also sends "leave".
    if (inside || !event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(inside);
  };

  const limits = kinds(accept);
  if (maxBytes) limits.push(t(S.upTo, { size: size(maxBytes, locale) }));
  return (
    <Field error={error || (problems.length > 0 && problems.map((problem) => <span key={problem}>{problem}</span>))} help={help} {...texts}>
      {(control) => (
        <label
          className="z1-drop"
          data-over={over || undefined}
          data-disabled={off || undefined}
          onDragEnter={(event) => drag(event, true)}
          onDragOver={(event) => drag(event, true)}
          onDragLeave={(event) => drag(event, false)}
          onDrop={(event) => {
            drag(event, false);
            setOver(false);
            take(event.dataTransfer.files);
          }}
        >
          <input
            {...control}
            type="file"
            className="sr-only"
            accept={accept.join(',')}
            multiple={multiple}
            disabled={off}
            onChange={(event) => {
              take(event.target.files);
              // The same file can be chosen again after it was corrected.
              event.target.value = '';
            }}
          />
          <span className="z1-drop-icon">{busy ? <Spinner /> : <Icon name={icon} />}</span>
          <span className="z1-drop-text">
            {over ? (
              <strong>{t(S.letGo)}</strong>
            ) : (
              <span>
                <strong>{t(multiple ? S.chooseFiles : S.chooseFile)}</strong> <span className="z1-drop-mouse">{t(multiple ? S.orDropMany : S.orDrop)}</span>
              </span>
            )}
            <small>
              {limits.map((limit, i) => (
                <Fragment key={limit}>
                  {i > 0 && t(S.comma)}
                  <bdi>{limit}</bdi>
                </Fragment>
              ))}
            </small>
          </span>
        </label>
      )}
    </Field>
  );
}

const size = (bytes: number | undefined, { lang, numerals }: Locale) => (bytes ? formatBytes(bytes, lang, numerals) : '');

/** ['PNG', 'SVG', 'ZERO1'] */
function kinds(accept: readonly string[]): string[] {
  const names = accept.map((kind) => (kind.startsWith('.') ? kind.slice(1) : (MIME_EXTENSIONS[kind as Mime] ?? '')).toUpperCase());
  return [...new Set(names.filter(Boolean))];
}

/** The first reason why a file cannot be used, or null. Browsers leave the type empty for endings they do not know. */
export function fileProblem(file: File, accept: readonly string[], maxBytes = Infinity): 'wrongType' | 'tooBig' | 'emptyFile' | null {
  const fits = accept.some((kind) => {
    if (kind.startsWith('.')) return file.name.toLowerCase().endsWith(kind.toLowerCase());
    return kind.endsWith('/*') ? file.type.startsWith(kind.slice(0, -1)) : file.type === kind;
  });
  if (!fits) return 'wrongType';
  if (file.size === 0) return 'emptyFile';
  return file.size > maxBytes ? 'tooBig' : null;
}
