const SHORTCUTS: { keys: string[]; text: string }[] = [
  { keys: ['←', '→'], text: 'Recorrer el perfil (con Mayús, de 1 en 1 km)' },
  { keys: ['Intro'], text: 'Colocar la herramienta activa o abrir la zona o el avituallamiento' },
  { keys: ['↑', '↓'], text: 'Recorrer las filas de la hoja (Intro abre la fila)' },
  { keys: ['Tab'], text: 'El primero lleva a «Ir al plan»' },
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
        aria-label="Ayuda y atajos de teclado"
        title="Ayuda y atajos de teclado (?)"
        className="flex h-6 w-6 items-center pointer-coarse:h-9 pointer-coarse:w-9 justify-center border border-ink font-mono text-xs font-bold text-ink hover:bg-ink hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink"
      >
        ?
      </button>
      <div
        id={SHORTCUTS_POPOVER_ID}
        popover="auto"
        aria-label="Ayuda y atajos de teclado"
        className="fixed inset-auto right-4 bottom-4 m-0 w-80 max-w-[calc(100vw-2rem)] border border-ink bg-white p-4 text-xs text-gray-700"
      >
        <h2 className="label-caps mb-2 text-sm text-ink">Cómo se calcula</h2>
        <p className="mb-4 leading-relaxed">
          Con <strong className="label-caps text-[11px] text-ink">Ajustar ritmo al desnivel</strong> cada
          tramo conserva su tiempo, pero se reparte según la pendiente: vas más lento subiendo y más rápido
          bajando. Una zona de ritmo es su ritmo medio.
        </p>
        <h2 className="label-caps mb-2 text-sm text-ink">La hoja</h2>
        <p className="mb-4 leading-relaxed">
          Cada fila es un punto: km, hora de paso e hito, con el ritmo y el desnivel del tramo que lleva hasta
          él desde la fila anterior. Las{' '}
          <strong className="label-caps text-[11px] text-ink">fuentes cercanas</strong> salen de
          OpenStreetMap: no forman parte del plan ni cambian sus números hasta que las añades como agua.
        </p>
        <h2 className="label-caps mb-2 text-sm text-ink">Hidratos</h2>
        <p className="mb-4 leading-relaxed">
          Escribe los gramos por hora y cada cuánto quieres tomarlos (30 o 60 min). Las tomas se colocan solas
          según tu reloj: cada una va en la fila de la hoja más cercana si cae a menos de minuto y medio, o en
          una fila propia si no. Salen también en el perfil, al imprimir y en Garmin, y se mueven si cambias
          el ritmo. Con «Sal cada hora» se añade una pastilla de sal cada hora, en la toma que cae entonces.
          En el perfil, cada toma es un sobre de gel arriba (con la pastilla de sal debajo); pasa el ratón
          para ver la hora y el km. En los últimos 10 minutos no se pone ninguna.
        </p>
        <h2 className="label-caps mb-2 text-sm text-ink">El tiempo</h2>
        <p className="mb-4 leading-relaxed">
          Sale de Open-Meteo para la hora a la que pasas por cada punto: previsión si la carrera es en los
          próximos días, la media de años anteriores si es más adelante. Por debajo de 10 km/h el viento se
          marca como <strong className="label-caps text-[11px] text-ink">calma</strong>.
        </p>
        <div className="pointer-coarse:hidden">
          <h2 className="label-caps mb-3 text-sm text-ink">Atajos de teclado</h2>
          <dl className="grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-2">
            {SHORTCUTS.map((s) => (
              <div key={s.text} className="contents">
                <dt className="flex gap-1">
                  {s.keys.map((k) => (
                    <kbd
                      key={k}
                      className="min-w-5 border border-ink bg-white px-1 py-0.5 text-center font-mono text-[11px] font-semibold text-ink"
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
      </div>
    </>
  )
}
