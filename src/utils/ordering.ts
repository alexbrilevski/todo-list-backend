/**
 * Returns `ids` with `itemId` moved directly after `afterId`,
 * or to the front when `afterId` is null. Both ids must be in the list.
 */
export const moveAfter = (ids: string[], itemId: string, afterId: string | null): string[] => {
  if (itemId === afterId) return ids;
  const rest = ids.filter(id => id !== itemId);
  const index = afterId === null ? 0 : rest.indexOf(afterId) + 1;
  return [...rest.slice(0, index), itemId, ...rest.slice(index)];
};

/** bulkWrite operations that store each id's position as its `order`. */
export const orderUpdates = (ids: string[]) =>
  ids.map((id, order) => ({ updateOne: { filter: { _id: id }, update: { $set: { order } } } }));
