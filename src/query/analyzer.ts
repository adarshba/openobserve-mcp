import { AGGREGATE_FN_RE, ERROR_LEVEL_RE, GROUP_BY_RE } from "$constants";

export function analyzeSql(sql: string): {
  isAggregate: boolean;
  filtersErrors: boolean;
} {
  return {
    isAggregate: GROUP_BY_RE.test(sql) || AGGREGATE_FN_RE.test(sql),
    filtersErrors: ERROR_LEVEL_RE.test(sql),
  };
}
