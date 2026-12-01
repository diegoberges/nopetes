const SHORTCUTS: { keys: string[]; text: string }[] = [
  { keys: ['←', '→'], text: 'Recorrer el perfil (con Mayús, de 1 en 1 km)' },
  { keys: ['Intro'], text: 'Colocar la herramienta activa o abrir la zona o el avituallamiento' },
  { keys: ['Supr'], text: 'Eliminar lo seleccionado' },
  { keys: ['⌘', 'Z'], text: 'Deshacer (Ctrl+Z en Windows)' },
  { keys: ['Esc'], text: 'Cancelar la herramienta o cerrar el panel' },
  { keys: ['?'], text: 'Mostrar u ocultar esta ayuda' },
]

export const SHORTCUTS_POPOVER_ID = 'shortcuts-help'

/** "?" button with the keyboard shortcuts in a light-dismiss popover (also opened with "?"). */
export function ShortcutsHelp() {
  return (
    <>
      <button
        type="button"
        popoverTarget={SHORTCUTS_POPOVER_ID}
        aria-label="Atajos de teclado"
        title="Atajos de teclado (?)"
        className="flex h-6 w-6 items-center pointer-coarse:h-9 pointer-coarse:w-9 justify-center rounded-full border border-gray-300 text-xs font-semibold text-gray-600 hover:border-gray-400 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
      >
        ?
      </button>
      <div
        id={SHORTCUTS_POPOVER_ID}
        popover="auto"
        aria-label="Atajos de teclado"
        className="fixed inset-auto right-4 bottom-4 m-0 w-80 rounded-lg border border-gray-200 bg-white p-4 text-xs text-gray-700 shadow-lg"
      >
        <h2 className="mb-3 text-sm font-semibold text-gray-900">Atajos de teclado</h2>
        <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-2">
          {SHORTCUTS.map((s) => (
            <div key={s.text} className="contents">
              <dt className="flex gap-1">
                {s.keys.map((k) => (
                  <kbd
                    key={k}
                    className="min-w-5 rounded border border-gray-300 bg-gray-50 px-1 py-0.5 text-center font-sans text-[11px] text-gray-800"
                  >
                    {k}
                  </kbd>
                ))}
              </dt>
              <dd>{s.text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-gray-500">Los atajos no actúan mientras escribes en un campo.</p>
      </div>
    </>
  )
}
