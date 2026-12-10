import { describe, it, expect, beforeEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { usePasswordChange } from '@/composables/usePasswordChange'
import { useAppStore } from '@/stores/app'

const changePassword = vi.fn()

beforeEach(() => {
  setActivePinia(createPinia())
  changePassword.mockReset()
  ;(window as unknown as { api: unknown }).api = { changePassword }
})

function fill(form: ReturnType<typeof usePasswordChange>, current: string, next: string, confirm = next) {
  form.currentPwd = current
  form.newPwd = next
  form.confirmPwd = confirm
}

describe('usePasswordChange', () => {
  it('exige les quatre critères, la confirmation et un mot de passe différent', () => {
    const form = usePasswordChange()
    fill(form, 'Temp-1234', 'court')
    expect(form.canSubmit).toBe(false)
    expect(form.strengthInfo?.label).toBe('Très faible')

    fill(form, 'Temp-1234', 'Nouveau-2026', 'Nouveau-2027')
    expect(form.mismatch).toBe(true)
    expect(form.canSubmit).toBe(false)

    fill(form, 'Nouveau-2026', 'Nouveau-2026')
    expect(form.sameAsOld).toBe(true)
    expect(form.canSubmit).toBe(false)

    fill(form, 'Temp-1234', 'Nouveau-2026')
    expect(form.strengthInfo?.label).toBe('Fort')
    expect(form.canSubmit).toBe(true)
  })

  it('enregistre, puis lève l\'obligation de changer le mot de passe', async () => {
    const store = useAppStore()
    store.currentUser = { id: 7, name: 'Yanis Dernier', avatar_initials: 'YD', photo_data: null, type: 'student', promo_id: 1, promo_name: 'CPI A2', must_change_password: 1 }
    changePassword.mockResolvedValue({ ok: true, data: { changed: true } })

    const form = usePasswordChange()
    fill(form, 'Temp-1234', 'Nouveau-2026')
    expect(await form.save()).toBe(true)
    expect(changePassword).toHaveBeenCalledWith(7, false, 'Temp-1234', 'Nouveau-2026')
    expect(store.currentUser?.must_change_password).toBe(0)
  })

  it('un enseignant passe son id en positif avec isTeacher', async () => {
    const store = useAppStore()
    store.currentUser = { id: -3, name: 'Prof', avatar_initials: 'P', photo_data: null, type: 'teacher', promo_id: null, promo_name: null, must_change_password: 1 }
    changePassword.mockResolvedValue({ ok: true, data: { changed: true } })
    const form = usePasswordChange()
    fill(form, 'Temp-1234', 'Nouveau-2026')
    await form.save()
    expect(changePassword).toHaveBeenCalledWith(3, true, 'Temp-1234', 'Nouveau-2026')
  })

  it('en cas de refus du serveur, garde l\'obligation et renvoie false', async () => {
    const store = useAppStore()
    store.currentUser = { id: 7, name: 'Yanis Dernier', avatar_initials: 'YD', photo_data: null, type: 'student', promo_id: 1, promo_name: 'CPI A2', must_change_password: 1 }
    changePassword.mockResolvedValue({ ok: false, error: 'Mot de passe actuel incorrect.' })
    const form = usePasswordChange()
    fill(form, 'Faux-1234', 'Nouveau-2026')
    expect(await form.save()).toBe(false)
    expect(store.currentUser?.must_change_password).toBe(1)
    expect(form.saving).toBe(false)
  })

  it('reset vide les champs', () => {
    const form = usePasswordChange()
    fill(form, 'Temp-1234', 'Nouveau-2026')
    form.showNew = true
    form.reset()
    expect([form.currentPwd, form.newPwd, form.confirmPwd]).toEqual(['', '', ''])
    expect(form.showNew).toBe(false)
  })
})
