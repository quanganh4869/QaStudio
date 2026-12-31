import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useBlocker } from 'react-router-dom'
import { AlertTriangle, CheckCircle2, CircleX, Save, X } from 'lucide-react'
import { apiRequest } from '../lib/api'
import type { Action } from './model'

export function Dialog({
  title,
  close,
  children,
  kind = 'detail',
}: {
  title: string
  close: () => void
  children: ReactNode
  kind?: 'detail' | 'editor' | 'result' | 'wide'
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={'qa-panel qa-dialog ' + kind}
      onCancel={(e) => {
        e.stopPropagation()
        e.preventDefault()
        close()
      }}
    >
      <div className="qa-stack">
        <div className="qa-between qa-window-title">
          <h2>{title}</h2>
          <button type="button" onClick={close} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function Result({
  message,
  failed,
  close,
}: {
  message: string
  failed?: boolean
  close: () => void
}) {
  useEffect(() => {
    if (failed) return
    const t = setTimeout(close, 3200)
    return () => clearTimeout(t)
  }, [failed, close])
  return (
    <Dialog kind="result" title={failed ? 'Không thể lưu' : 'Thành công'} close={close}>
      <div className="qa-feedback" role={failed ? 'alert' : 'status'}>
        {failed ? <CircleX size={46} color="#be3457" /> : <CheckCircle2 size={46} color="#0a997e" />}
        <p>{message}</p>
        <button className="primary" onClick={close}>
          {failed ? 'Quay lại chỉnh sửa' : 'Đã hiểu'}
        </button>
      </div>
    </Dialog>
  )
}

export function Confirm({
  action,
  close,
  done,
}: {
  action: Action
  close: () => void
  done: () => void
}) {
  const [pending, setPending] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState('')
  const [discard, setDiscard] = useState(false)
  const [files, setFiles] = useState<Record<string, string>>({})
  const blocker = useBlocker(dirty || pending)
  const form = useRef<HTMLFormElement>(null)
  const guard = () => {
    if (!pending) {
      if (dirty) setDiscard(true)
      else close()
    }
  }
  const keep = () => {
    setDiscard(false)
    if (blocker.state === 'blocked') blocker.reset()
  }
  useEffect(() => {
    if (!dirty && !pending) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty, pending])
  const submit = async () => {
    if (pending || !form.current) return
    const fields = new FormData(form.current)
    const path = action.path.replace('{game}', encodeURIComponent(String(fields.get('game'))))
    fields.delete('game')
    const body: Record<string, unknown> = { ...action.values }
    for (const [key, value] of fields.entries()) {
      if (typeof value !== 'string') continue
      body[key] = value.trim()
      if (key === 'hours') body[key] = value ? Number(value) : null
      if (key === 'starts' || key === 'ends') body[key] = value ? new Date(value).toISOString() : null
    }
    if (String(body.reason).length < 3) return setError('Vui lòng nhập lý do dài ít nhất 3 ký tự.')
    let payload: BodyInit = JSON.stringify(body)
    if (action.upload) {
      const binary = new FormData()
      binary.append('metadata', JSON.stringify(body))
      binary.append('existing', String(action.upload === 'update'))
      for (const key of ['package', 'cover']) {
        const file = fields.get(key)
        if (file instanceof File && file.name) {
          const limit = key === 'cover' ? 3 : 64
          if (file.size > limit * 1024 * 1024)
            return setError(file.name + ' vượt giới hạn ' + limit + ' MB.')
          binary.append(key, file)
        }
      }
      payload = binary
    }
    setPending(true)
    try {
      await apiRequest('/admin' + path, {
        method: action.post ? 'POST' : 'PATCH',
        body: payload,
        headers: action.upload ? { 'X-QA-Upload': '1' } : undefined,
      })
      if (blocker.state === 'blocked') blocker.reset()
      done()
    } catch (e) {
      setPending(false)
      setError(e instanceof Error ? e.message : 'Kết nối gián đoạn. Hãy thử lại.')
    }
  }
  return (
    <>
      <Dialog kind="editor" title={action.title} close={guard}>
        <form
          ref={form}
          data-editor
          className="qa-stack"
          onChange={() => setDirty(true)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
              e.preventDefault()
              form.current?.requestSubmit()
            }
            if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault()
          }}
          onSubmit={(e) => {
            e.preventDefault()
            void submit()
          }}
        >
          <p className={action.danger ? 'qa-error' : ''}>{action.description}</p>
          <fieldset disabled={pending} className="qa-stack">
            {action.fields?.map((f) => (
              <label key={f.key}>
                {f.label}
                {f.options ? (
                  <select name={f.key} required={!f.optional} defaultValue={f.initial}>
                    {f.options.map(([key, text]) => (
                      <option key={key} value={key}>
                        {text}
                      </option>
                    ))}
                  </select>
                ) : f.type === 'message' ? (
                  <textarea name={f.key} rows={5} maxLength={f.max} defaultValue={f.initial} required />
                ) : f.type === 'file' || f.type === 'cover' ? (
                  <>
                    <input
                      type="file"
                      name={f.key}
                      required={!f.optional}
                      accept={f.type === 'file' ? '.html,.zip' : '.jpg,.jpeg,.png,.webp'}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        setFiles((v) => ({
                          ...v,
                          [f.key]: file
                            ? file.name + ' · ' + (file.size / 1024 / 1024).toFixed(2) + ' MB'
                            : '',
                        }))
                      }}
                    />
                    {files[f.key] && <small>{files[f.key]}</small>}
                  </>
                ) : (
                  <input
                    name={f.key}
                    required={!f.optional}
                    defaultValue={f.initial}
                    maxLength={f.max}
                    type={f.type === 'datetime-local' ? f.type : 'text'}
                    pattern={f.type === 'slug' ? '[a-z0-9]+(-[a-z0-9]+)*' : undefined}
                  />
                )}
              </label>
            ))}
            <label>
              Lý do / ghi chú
              <textarea
                name="reason"
                required
                minLength={3}
                maxLength={500}
                rows={3}
                placeholder="Nội dung sẽ được ghi vào nhật ký quản trị"
              />
            </label>
          </fieldset>
          <div className="qa-save-bar">
            <small>{pending ? 'Đang lưu…' : dirty ? 'Có thay đổi chưa lưu' : 'Ctrl + S để lưu'}</small>
            <button type="button" disabled={pending} onClick={guard}>
              Hủy
            </button>
            <button className={action.danger ? 'danger' : 'primary'} disabled={pending}>
              <Save size={16} />
              {pending ? 'Đang lưu…' : (action.submit ?? 'Lưu thay đổi')}
            </button>
          </div>
        </form>
      </Dialog>
      {error && <Result failed message={error} close={() => setError('')} />}
      {!pending && (discard || blocker.state === 'blocked') && (
        <Dialog kind="result" title="Thay đổi chưa lưu" close={keep}>
          <div className="qa-feedback">
            <AlertTriangle color="#cd8317" size={40} />
            <p>Đóng cửa sổ sẽ bỏ những gì bạn vừa nhập.</p>
          </div>
          <div className="qa-between">
            <button
              onClick={() => {
                if (blocker.state === 'blocked') blocker.proceed()
                close()
              }}
            >
              Bỏ thay đổi
            </button>
            <button className="primary" onClick={keep}>
              Tiếp tục chỉnh sửa
            </button>
          </div>
        </Dialog>
      )}
    </>
  )
}
