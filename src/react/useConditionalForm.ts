import { useMemo } from 'react';
import { addControls } from '../core/display/addControls';
import type { EditableQuestion, UpdateDraft } from '../core/display/controlTypes';
import { type DisplayFormOptions, displayForm } from '../core/display/displayForm';
import type { DisplayedForm, FormDraft } from '../core/display/types';

export type UseConditionalFormOptions = Omit<DisplayFormOptions, 'draft'> & {
  /** The draft, held by the caller. */
  value: FormDraft;
  update: UpdateDraft;
};

/** `displayForm` over a draft the caller holds, with controls on each question. `form`,
 *  `checkOptions` and `update` should be stable between renders. */
export const useConditionalForm = ({
  form,
  value,
  update,
  checkOptions,
}: UseConditionalFormOptions): DisplayedForm<EditableQuestion> =>
  useMemo(() => {
    const displayed = displayForm({ form, draft: value, checkOptions });
    const questions = displayed.questions.map((question) =>
      addControls({ question, draft: value, update }),
    );
    return { ...displayed, questions };
  }, [form, value, update, checkOptions]);
