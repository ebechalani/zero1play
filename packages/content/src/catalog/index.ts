import { zCatalog, type Catalog } from '@zero1/core';
import { CORE_RESOURCES, PACK_RESOURCES } from '../resources/index.ts';
import attributes from './attributes.ts';
import categories from './categories.ts';
import collections from './collections.ts';
import curriculum from './curriculum.ts';
import rewards from './rewards.ts';
import skills from './skills.ts';
import { tagsOf } from './tags.ts';
import templates from './templates.ts';
import themes from './themes.ts';
import worlds from './worlds.ts';

/** Everything that gives the library its structure. */
const tags = tagsOf(
  [...CORE_RESOURCES, ...Object.values(PACK_RESOURCES).flat()],
  [...categories.flatMap((category) => [category, ...(category.subcategories ?? [])]), ...attributes.flatMap((attribute) => [attribute, ...attribute.values])],
);
export const CATALOG: Catalog = zCatalog.parse({ worlds, categories, attributes, tags, skills, themes, templates, curriculum, rewards, collections });
