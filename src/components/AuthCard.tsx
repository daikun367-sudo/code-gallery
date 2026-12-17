import type { ReactNode } from 'react'
import { Logo } from './Layout'

export function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-6 flex justify-center">
        <Logo />
      </div>
      <div className="panel p-5 sm:p-8">
        <h1 className="mb-5 text-2xl">{title}</h1>
        {children}
      </div>
    </main>
  )
}
