// The teacher's baskets: what they are for, how they look, and what belongs into each of them.
import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@zero1/art';
import { PICTURE_KINDS, type Lang, type LocalizedText } from '@zero1/core';
import { Picture, type ContentEditorProps } from '@zero1/engine-sdk';
import { defineStrings, useLocale } from '@zero1/i18n';
import { Button, Chip, ColorSwatches, IconButton, LocalizedField, Menu, Popover, SWATCHES } from '@zero1/ui';
import { isPicture } from '../kit/pictures.ts';
import { addBasket, change, fill, isSortedBy, picturesIn, putInto, removeBasket, sortBy, takeOut } from './baskets.ts';
import './editor.css';
import { BASKET_COLORS, MAX_BASKETS, sortableBy, type Basket, type SortingConfig } from './logic.ts';
import { SmallBasket } from './SmallBasket.tsx';

const S = defineStrings('sorting.editor', {
  sortBy: { en: 'Sort by', fr: 'Trier par', ar: 'التصنيف حسب' },
  start: {
    en: 'Choose some pictures first. Then one touch can sort them, for example by colour or by habitat.',
    fr: 'Choisissez d’abord quelques images. Un geste suffira ensuite pour les trier, par exemple par couleur ou par milieu de vie.',
    ar: 'اختر بعض الصور أولًا، ثم يمكن تصنيفها بلمسة واحدة، مثلًا حسب اللون أو مكان العيش.',
  },
  byHand: { en: 'These pictures have no fact in common. Sort them by hand.', fr: 'Ces images n’ont aucun point commun connu. Triez-les à la main.', ar: 'لا توجد صفة مشتركة بين هذه الصور. صنّفها بنفسك.' },
  question: { en: 'Question for the children', fr: 'Question aux enfants', ar: 'السؤال الموجه إلى الأطفال' },
  baskets: { en: 'Baskets', fr: 'Paniers', ar: 'السلال' },
  basket: { en: 'Basket {n}', fr: 'Panier {n}', ar: 'السلة {n}' },
  name: { en: 'Name of basket {n}', fr: 'Nom du panier {n}', ar: 'اسم السلة {n}' },
  look: { en: 'Picture and colour: {name}', fr: 'Image et couleur : {name}', ar: 'الصورة واللون: {name}' },
  onBasket: { en: 'Picture on the basket', fr: 'Image sur le panier', ar: 'الصورة على السلة' },
  choose: { en: 'Choose a picture', fr: 'Choisir une image', ar: 'اختيار صورة' },
  plain: { en: 'No picture', fr: 'Sans image', ar: 'بلا صورة' },
  color: { en: 'Colour', fr: 'Couleur', ar: 'اللون' },
  ownColor: { en: 'Colour until now', fr: 'Couleur actuelle', ar: 'اللون الحالي' },
  add: { en: 'Choose pictures: {name}', fr: 'Choisir des images : {name}', ar: 'اختيار الصور: {name}' },
  into: { en: 'Pictures for this basket', fr: 'Images pour ce panier', ar: 'صور هذه السلة' },
  put: { en: 'Put into', fr: 'Mettre dans', ar: 'النقل إلى' },
  options: { en: 'Where does it belong: {name}', fr: 'Où placer : {name}', ar: 'مكان الصورة: {name}' },
  out: { en: 'Take out of the game', fr: 'Retirer du jeu', ar: 'إزالة من اللعبة' },
  more: { en: 'Add a basket', fr: 'Ajouter un panier', ar: 'إضافة سلة' },
  less: { en: 'Remove basket: {name}', fr: 'Retirer le panier : {name}', ar: 'إزالة السلة: {name}' },
  left: { en: 'Left out', fr: 'Mises de côté', ar: 'صور خارج السلال' },
  leftText: { en: 'These pictures are in no basket. Touch one to put it into the game.', fr: 'Ces images ne sont dans aucun panier. Touchez-en une pour l’ajouter au jeu.', ar: 'هذه الصور ليست في أي سلة. المس صورة لإضافتها إلى اللعبة.' },
  lost: { en: 'Missing picture', fr: 'Image introuvable', ar: 'صورة مفقودة' },
  missing: { en: 'A picture is missing. Touch it to take it out.', fr: 'Une image est introuvable. Touchez-la pour la retirer.', ar: 'هناك صورة مفقودة. المسها لإزالتها.' },
  empty: { en: 'Still empty. It needs at least one picture.', fr: 'Encore vide. Il lui faut au moins une image.', ar: 'ما زالت فارغة، وتحتاج إلى صورة واحدة على الأقل.' },
  unclear: { en: 'Without a name or a picture nobody knows what it is for.', fr: 'Sans nom ni image, on ne sait pas à quoi il sert.', ar: 'بلا اسم أو صورة لا يعرف أحد ما الغرض منها.' },
  tooFew: { en: 'The game needs at least two baskets.', fr: 'Il faut au moins deux paniers pour jouer.', ar: 'تحتاج اللعبة إلى سلتين على الأقل.' },
  /* Only heard. */
  moved: { en: '{picture}: now in {basket}', fr: '{picture} : maintenant dans {basket}', ar: '{picture}: الآن في {basket}' },
  gone: { en: '{name}: removed', fr: '{name} : c’est retiré', ar: '{name}: تمت الإزالة' },
});
/** Shown in empty fields, in the language that is being written. */
const EXAMPLE: LocalizedText = { en: 'Where do they live?', fr: 'Où vivent-ils ?', ar: 'أَيْنَ تَعِيش؟' };
const NAME: LocalizedText = { en: 'Name', fr: 'Nom', ar: 'الاسم' };

/** More facts than these are no help any more. The best ones come first. */
const FACTS = 6;

export function Editor({ config, onChange, library, contentLang, pick }: ContentEditorProps<SortingConfig>) {
  const { t, n } = useLocale();
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  /** Pictures that fell out of the game, because nothing is known about them or because their basket has gone. They can come back. */
  const [left, setLeft] = useState<readonly string[]>([]);
  /** Said by screen readers, because it happens somewhere else. */
  const [status, setStatus] = useState('');
  /** Language of all the names. It follows the activity until somebody looks at another one. */
  const [chosen, setChosen] = useState({ contentLang, lang: contentLang });
  const lang = chosen.contentLang === contentLang ? chosen.lang : contentLang;
  const showLang = (lang: Lang) => setChosen({ contentLang, lang });
  /** What gets the focus when the page has changed. The first one that exists. */
  const next = useRef<string[]>([]);
  useLayoutEffect(() => {
    const found = next.current.map((selector) => box.current!.querySelector<HTMLElement>(selector)).find((element) => element !== null);
    next.current = [];
    found?.focus();
  });

  /** The picture that somebody drags with the mouse, and the basket below it. For fingers and keys there is a menu. */
  const [dragged, setDragged] = useState<{ id: string; over: string | null } | null>(null);

  const { baskets, items } = config;
  const resource = (id: string) => library.resource(id);
  const nameOf = (id: string) => t(resource(id)?.name) || t(S.lost);
  const nameOfBasket = ({ label }: Basket, i: number) => t(label) || t(S.basket, { n: n(i + 1) });
  const inGame = new Set(items.map(({ resourceId }) => resourceId));
  const leftOut = left.filter((id) => !inGame.has(id) && resource(id));
  const pictures = [...inGame, ...leftOut].flatMap((id) => resource(id) ?? []).filter(isPicture);
  const facts = sortableBy(pictures, library.catalog).slice(0, FACTS);

  /** Whatever is in the game now and would not be in `changed` is left out, but not lost. */
  const apply = (changed: SortingConfig) => {
    const stays = new Set(changed.items.map(({ resourceId }) => resourceId));
    setLeft([...leftOut, ...inGame].filter((id) => !stays.has(id)));
    onChange(changed);
  };
  const put = (id: string, basket: Basket) => {
    next.current = [`[data-picture="${CSS.escape(id)}"]`];
    setStatus(t(S.moved, { picture: nameOf(id), basket: nameOfBasket(basket, baskets.indexOf(basket)) }));
    onChange(putInto(config, basket.id, [id]));
  };
  const remove = (id: string, basket: Basket) => {
    const mine = picturesIn(config, basket.id);
    const at = mine.indexOf(id);
    next.current = [...[mine[at + 1], mine[at - 1]].flatMap((id) => (id ? `[data-picture="${CSS.escape(id)}"]` : [])), `[data-add="${CSS.escape(basket.id)}"]`];
    setStatus(t(S.gone, { name: nameOf(id) }));
    onChange(takeOut(config, id));
  };
  const choosePictures = async (basket: Basket) => {
    const chosen = await pick({ title: S.into, kinds: PICTURE_KINDS, min: 1, max: 60, selected: picturesIn(config, basket.id).filter(resource) });
    if (chosen) onChange(fill(config, basket.id, chosen));
  };
  const chooseIcon = async ({ id, iconId }: Basket) => {
    const [chosen] = (await pick({ title: S.onBasket, kinds: PICTURE_KINDS, min: 1, max: 1, selected: iconId && resource(iconId) ? [iconId] : [] })) ?? [];
    if (chosen) onChange(change(config, id, { iconId: chosen }));
  };

  const thumbnail = (id: string, home?: Basket) => (
    <li
      key={id}
      draggable
      data-dragged={dragged?.id === id || undefined}
      onDragStart={({ dataTransfer }) => {
        // Of a type that no text field takes.
        dataTransfer.setData('application/x-zero1-picture', id);
        dataTransfer.effectAllowed = 'move';
        setDragged({ id, over: null });
      }}
      onDragEnd={() => setDragged(null)}
    >
      <Menu
        label={t(S.options, { name: nameOf(id) })}
        trigger={
          <button type="button" className="sort-editor-picture" data-picture={id} title={nameOf(id)} aria-label={nameOf(id)}>
            <Picture resource={resource(id)} still alt="" />
          </button>
        }
        entries={[
          { heading: nameOf(id) },
          ...baskets.flatMap((basket, i) => (basket === home ? [] : { label: `${t(S.put)} ${nameOfBasket(basket, i)}`, icon: 'next' as const, onSelect: () => put(id, basket) })),
          home && 'line',
          home && { label: t(S.out), icon: 'trash', danger: true, onSelect: () => remove(id, home) },
        ]}
      />
    </li>
  );

  return (
    <div ref={box} className="sort-editor">
      <section aria-labelledby={`${id}-by`}>
        <h3 id={`${id}-by`}>
          <Icon name="magic" />
          {t(S.sortBy)}
        </h3>
        {facts.length > 0 ? (
          <div className="sort-editor-facts">
            {facts.map(({ attribute }) => (
              <Chip key={attribute.id} label={t(attribute.name)} selected={isSortedBy(config, attribute, resource)} onSelect={() => apply(sortBy(config, attribute, pictures))} />
            ))}
          </div>
        ) : (
          <p>{t(pictures.length < 2 ? S.start : S.byHand)}</p>
        )}
      </section>

      <LocalizedField label={t(S.question)} value={config.question} onChange={(question) => onChange({ ...config, question }, 'question')} lang={lang} onLang={showLang} placeholder={EXAMPLE} maxLength={80} />

      <section aria-labelledby={`${id}-baskets`}>
        <h3 id={`${id}-baskets`}>
          {t(S.baskets)}
          <small>{n(baskets.length)}</small>
        </h3>
        <ol>
          {baskets.map((basket, i) => {
            const mine = picturesIn(config, basket.id);
            const name = nameOfBasket(basket, i);
            const icon = basket.iconId === null ? undefined : resource(basket.iconId);
            // One thing after the other.
            const problem = mine.length === 0 ? S.empty : !mine.every(resource) ? S.missing : !icon && !t(basket.label) ? S.unclear : null;
            return (
              <li
                key={basket.id}
                className="sort-editor-basket"
                data-over={(dragged?.over === basket.id && !mine.includes(dragged.id)) || undefined}
                onDragOver={(event) => {
                  if (!dragged) return;
                  event.preventDefault();
                  if (dragged.over !== basket.id) setDragged({ ...dragged, over: basket.id });
                }}
                onDragLeave={({ currentTarget, relatedTarget }) => {
                  if (dragged && !currentTarget.contains(relatedTarget as Node | null)) setDragged({ ...dragged, over: null });
                }}
                onDrop={(event) => {
                  if (!dragged) return;
                  event.preventDefault();
                  setDragged(null);
                  if (!mine.includes(dragged.id)) put(dragged.id, basket);
                }}
              >
                <Popover
                  label={t(S.look, { name })}
                  align="start"
                  trigger={
                    <button type="button" className="sort-editor-look" aria-label={t(S.look, { name })}>
                      <SmallBasket color={basket.color} index={i} icon={icon} />
                      <Icon name="edit" />
                    </button>
                  }
                >
                  {(close) => (
                    <div className="sort-editor-options">
                      <div>
                        <Button size="sm" icon="image" onClick={() => (close(), void chooseIcon(basket))}>
                          {t(S.choose)}
                        </Button>
                        {basket.iconId !== null && (
                          <Button size="sm" variant="quiet" onClick={() => (close(), onChange(change(config, basket.id, { iconId: null })))}>
                            {t(S.plain)}
                          </Button>
                        )}
                      </div>
                      <ColorSwatches label={t(S.color)} value={basket.color} swatches={swatchesWith(basket.color)} onChange={(color) => onChange(change(config, basket.id, { color }))} />
                    </div>
                  )}
                </Popover>
                <LocalizedField label={t(S.name, { n: n(i + 1) })} hideLabel placeholder={NAME} value={basket.label} onChange={(label) => onChange(change(config, basket.id, { label }), `label:${basket.id}`)} lang={lang} onLang={showLang} maxLength={40} />
                <IconButton
                  icon="trash"
                  size="sm"
                  label={t(S.less, { name })}
                  disabled={baskets.length <= 2}
                  onClick={() => {
                    next.current = ['[data-more]'];
                    setStatus(t(S.gone, { name }));
                    apply(removeBasket(config, basket.id));
                  }}
                />
                <ul>
                  {mine.map((id) => thumbnail(id, basket))}
                  <li>
                    <button type="button" className="sort-editor-picture" data-add={basket.id} aria-label={t(S.add, { name })} title={t(S.into)} onClick={() => void choosePictures(basket)}>
                      <Icon name="plus" />
                    </button>
                  </li>
                </ul>
                {problem && <Note>{t(problem)}</Note>}
              </li>
            );
          })}
        </ol>
        {baskets.length < 2 && <Note>{t(S.tooFew)}</Note>}
        {baskets.length < MAX_BASKETS && (
          <Button icon="plus" size="sm" data-more onClick={() => onChange(addBasket(config))}>
            {t(S.more)}
          </Button>
        )}
      </section>

      {leftOut.length > 0 && (
        <section aria-labelledby={`${id}-left`} className="sort-editor-left">
          <h3 id={`${id}-left`}>
            {t(S.left)}
            <small>{n(leftOut.length)}</small>
          </h3>
          <p>{t(S.leftText)}</p>
          <ul>{leftOut.map((id) => thumbnail(id))}</ul>
        </section>
      )}
      <p role="status" className="sr-only">
        {status}
      </p>
    </div>
  );
}

const Note = ({ children }: { children: ReactNode }) => (
  <p className="sort-editor-note">
    <Icon name="warning" />
    {children}
  </p>
);

/** The colours to choose from, and the one that the basket got from a fact. */
function swatchesWith(color: string) {
  const usual = SWATCHES.filter((swatch) => (BASKET_COLORS as readonly string[]).includes(swatch.color));
  const own = SWATCHES.find((swatch) => swatch.color === color) ?? { color, name: S.ownColor };
  return usual.includes(own) ? usual : [...usual, own];
}
