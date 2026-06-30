type Toast = {
  id: number
  type: 'success' | 'error'
  text: string
}

type ToastListProps = {
  toasts: Toast[]
}

export function ToastList({ toasts }: ToastListProps) {
  return (
    <div className="fixed right-4 top-4 z-50 flex flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`rounded-md px-3 py-2 text-sm ${
            toast.type === 'error' ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
          }`}
        >
          {toast.text}
        </div>
      ))}
    </div>
  )
}
