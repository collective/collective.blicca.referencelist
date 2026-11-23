/**
 * The `edit` half: the canvas is a live preview; editing happens in the
 * sidebar. What the canvas adds is honesty: an empty block says so, and a
 * reference the server could not resolve is named instead of silently
 * dropped. The notices live outside the block root and are not editable.
 */
import { mergedItems, storedReferences, titleOf, type ReferenceListData } from './data';
import { translate } from '../i18n';
import ReferenceListView from './ReferenceListView';

export type ReferenceListEditProps = {
  data?: ReferenceListData;
};

export function ReferenceListEdit(props: ReferenceListEditProps) {
  const data = props.data ?? {};
  const references = storedReferences(data.references);
  const { missing } = mergedItems(data);
  return (
    <>
      <ReferenceListView data={data} isEditMode />
      {references.length === 0 ? (
        <p className="referencelist-notice" contentEditable={false}>
          {translate('referencelist.note.no_references')}
        </p>
      ) : null}
      {missing.map((reference) => (
        <p key={reference['@id']} className="referencelist-notice" contentEditable={false}>
          {translate('referencelist.note.missing', { title: titleOf(reference) })}
        </p>
      ))}
    </>
  );
}

export default ReferenceListEdit;
