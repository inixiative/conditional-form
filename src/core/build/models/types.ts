import type { FieldMapSet } from '@inixiative/json-rules';
import type { FormQuestion } from '../../shared/types';

export type Row = Readonly<Record<string, unknown>>;

/** The rows of each model, by `map:Model`: `{ 'app:Template': [...] }`. Their order is the order
 *  questions and options show in. */
export type ModelRows = Readonly<Record<string, readonly Row[]>>;

/** A relation of the model, or a bridge by its far end (`crm:Account`). Give `key` when several
 *  questions ask for the model it leads to. */
export type RelationTarget = string | { relation: string; key: string };

/** A question whose options are the rows of a model, picked by id. A row's `conditions` say when it is offered. */
export type ModelQuestion = Omit<FormQuestion, 'options' | 'other'> & {
  /** By `map:Model`. */
  model: string;
  /** The field an option is labelled by. Default `name`. */
  optionLabel?: string;
  /** Offers a row only when what it is related to is picked: every relation listed, and any one of
   *  those inside an `any`. */
  dependsOn?: readonly (RelationTarget | { any: readonly RelationTarget[] })[];
};

type AxisKeys = {
  /** The question that asks for a model, where several do: `{ Team: 'homeTeamId' }`. */
  keys?: Readonly<Record<string, string>>;
};

/** One way a junction row points at what its question or option is for. */
export type JunctionAxis =
  /** False polymorphic: a column naming the model, and a foreign key for each. */
  | (AxisKeys & { field: string; fkMap: Readonly<Record<string, readonly string[]>> })
  /** Polymorphic: a column naming the model, and one id. */
  | (AxisKeys & { field: string; id: string })
  /** A plain relation. */
  | (AxisKeys & { relation: string });

/** A model whose rows come into the form by being attached: to the form itself, or to what is
 *  picked in it. Any one attachment is enough. A row with `isAlwaysShown` needs none. Its own
 *  `conditions`, and those of the junction row, apply as well. */
export type AttachedModel = {
  /** By `map:Model`. */
  model: string;
  /** The junction with the form, by `map:Model` (`app:FormQuestion`). Load the rows of one form. */
  formJunction?: string;
  /** The junction with other models. A row of it counts when everything it points at is picked. */
  junction?: { model: string; axes: readonly JunctionAxis[] };
};

export type FormConfig = {
  fieldMapSet: FieldMapSet;
  /** The questions that ask for a row of a model. They come first in the form. */
  models: readonly ModelQuestion[];
  /** A model whose rows are questions: `key`, `type`, `input`, `label`, and any of `description`,
   *  `requiredWhen` and `other`. Those attached to the form come first, in the order of the form's
   *  junction rows, whose `description` and `requiredWhen` replace the question's. */
  questions?: AttachedModel;
  /** A model whose rows are the options of those questions, one question each: `label`, and any of
   *  `value` and `description`. Picking one answers with its id. */
  options?: AttachedModel;
};

/** A row that no answer can bring into the form, and why. */
export type UnreachableRow = { model: string; id: unknown; reason: string };

/** What every step reads. */
export type ModelSource = Pick<FormConfig, 'fieldMapSet' | 'models'> & {
  data: ModelRows;
};
