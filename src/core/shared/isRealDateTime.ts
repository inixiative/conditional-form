import { isRealDate } from './isRealDate';

const ISO_DATE_TIME = /^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

/** An ISO date and time that exists, with its offset: without one it is a different moment in each
 *  time zone. */
export const isRealDateTime = (value: unknown): boolean => {
  if (typeof value !== 'string') return false;
  const day = ISO_DATE_TIME.exec(value)?.[1];
  return isRealDate(day) && !Number.isNaN(Date.parse(value));
};
