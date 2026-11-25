/**
 * The Reference List's sidebar form.
 *
 * The schema function receives `{ formData }` (what `BlockSettingsForm`
 * passes) and re-runs on every change. No field is conditional, so the
 * renderer's index-keyed fields never shift.
 *
 * The two choice fields carry `widget: 'referencelist_select'` rather than
 * bare `choices`, so they are the same select in every host: before cmsui
 * 1.0.0-alpha.15 only the Blicca editor registered a `choices` widget.
 */
import { getStyleFieldDefinitionsFromRegistry } from '@plone/helpers';

import { translate } from '../i18n';

export const REFERENCELIST_BLOCK_TYPE = 'plone-collective.referencelist';

const BACKGROUND_FIELD_NAME = 'backgroundColor';

const variationChoices = (): Array<[string, string]> => [
  ['default', translate('referencelist.choice.variation_default')],
  ['summary', translate('referencelist.choice.variation_summary')],
  ['grid', translate('referencelist.choice.variation_grid')],
];

const headlineTagChoices = (): Array<[string, string]> => [
  ['h2', translate('referencelist.choice.headline_h2')],
  ['h3', translate('referencelist.choice.headline_h3')],
];

/**
 * Backgrounds are the host's palette: where the host registers no
 * `backgroundColor` style field the control is absent by mechanism.
 */
function backgroundField(data: Record<string, unknown>) {
  const definitions = getStyleFieldDefinitionsFromRegistry(BACKGROUND_FIELD_NAME, {
    data,
    blockType: REFERENCELIST_BLOCK_TYPE,
    fieldName: BACKGROUND_FIELD_NAME,
  }) as Array<{ name?: unknown; label?: unknown }>;
  const choices = definitions
    .filter((definition) => typeof definition?.name === 'string')
    .map((definition) => [definition.name, definition.label || definition.name]);
  if (!choices.length) return null;
  return {
    title: translate('referencelist.field.background'),
    choices,
    ...(choices.some(([name]) => name === 'none') ? { default: 'none' } : {}),
    styleField: true,
  };
}

export function ReferenceListSchema({
  formData = {},
}: { formData?: Record<string, unknown> } = {}) {
  const background = backgroundField(formData);
  return {
    title: 'Reference list',
    fieldsets: [
      {
        id: 'default',
        title: translate('referencelist.fieldset.default'),
        fields: ['headline', 'headlineTag', 'variation', 'linkItems', 'references'],
      },
      {
        id: 'styling',
        title: translate('referencelist.fieldset.styling'),
        fields: ['blockWidth', ...(background ? [BACKGROUND_FIELD_NAME] : [])],
      },
    ],
    properties: {
      headline: { title: translate('referencelist.field.headline') },
      headlineTag: {
        title: translate('referencelist.field.headline_tag'),
        widget: 'referencelist_select',
        choices: headlineTagChoices(),
        default: 'h2',
      },
      variation: {
        title: translate('referencelist.field.variation'),
        widget: 'referencelist_select',
        choices: variationChoices(),
        default: 'default',
      },
      linkItems: {
        title: translate('referencelist.field.link_items'),
        description: translate('referencelist.field.link_items_hint'),
        type: 'boolean',
        // Not a storage guarantee: both renderers read an absent value as on.
        default: true,
      },
      references: {
        title: translate('referencelist.field.references'),
        description: translate('referencelist.field.references_hint'),
        widget: 'referencelist_references',
      },
      blockWidth: {
        title: translate('referencelist.field.block_width'),
        widget: 'width',
        default: 'default',
        styleField: true,
      },
      ...(background ? { [BACKGROUND_FIELD_NAME]: background } : {}),
    },
    required: [],
  };
}

export default ReferenceListSchema;
