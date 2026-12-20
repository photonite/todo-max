export function isUncertainMutationStatus(status: number) {
  return !Number.isInteger(status) || status === 0 || status >= 500;
}
