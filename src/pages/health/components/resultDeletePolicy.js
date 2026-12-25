// Who may delete an exam result (or a results folder) - UX mirror of the
// backend (saude/views/resultadoexamemedico.py, which enforces it: 403
// not_result_author / 409 result_already_validated): the user's own ones;
// another user's need delete_any_resultadoexamemedico. Never a validated one.
import { rawValue } from 'quasar_resaas'

export function canDeleteResult (result, User) {
  if (!result?.id || result.validado || !User.can('delete_resultadoexamemedico')) return false
  const author = rawValue(result.created_by)
  return (!!author && String(author) === String(User.data?.id)) || User.can('delete_any_resultadoexamemedico')
}
