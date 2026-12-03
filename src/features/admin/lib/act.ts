// Server actions return {ok} | {error} for programmatic calls, but React 19's
// form.action prop expects (formData: FormData) => void | Promise<void>.
// This cast is safe — the return value is ignored when used as a form action.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function act(fn: any): (formData: FormData) => Promise<void> {
  return fn as (formData: FormData) => Promise<void>
}
