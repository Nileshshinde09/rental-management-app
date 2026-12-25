function pgCode(err: unknown): string | undefined {
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code ?? e?.cause?.code;
}
export const isUniqueViolation = (err: unknown) => pgCode(err) === '23505';
export const isForeignKeyViolation = (err: unknown) => pgCode(err) === '23503';

export function logDbError(context: string, err: unknown): void {
  const e = err as any;
  const c = e?.cause ?? e;
  console.error(`[DB ERROR] ${context}`, {
    code: c?.code,
    message: c?.message,
    detail: c?.detail,
    constraint: c?.constraint,
    table: c?.table,
    column: c?.column,
    query: e?.query,
    params: e?.params,
  });
}