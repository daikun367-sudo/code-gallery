import { Eye, EyeOff } from 'lucide-react'
import { useState, type ComponentProps } from 'react'

export function PasswordInput(props: ComponentProps<'input'>) {
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye
  return (
    <div className="relative">
      <input {...props} type={visible ? 'text' : 'password'} className="field pr-12" />
      <button
        type="button"
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-sub hover:text-ink"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? 'パスワードをかくす' : 'パスワードを表示'}
      >
        <Icon size={20} />
      </button>
    </div>
  )
}
