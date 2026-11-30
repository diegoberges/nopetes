import { ElevationProfile } from './components/ElevationProfile'
import { ImportPanel } from './components/ImportPanel'
import { MapView } from './components/MapView'
import { MarkerEditor } from './components/MarkerEditor'
import { Toolbar } from './components/Toolbar'
import { ZoneEditor } from './components/ZoneEditor'
import { TrackProvider } from './state/TrackProvider'

function PlannerLayout() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-4 sm:p-6">
      <Toolbar />
      <MapView />
      <ElevationProfile />
      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <ZoneEditor />
        <MarkerEditor />
      </div>
      <ImportPanel />
    </div>
  )
}

export default function App() {
  return (
    <TrackProvider>
      <PlannerLayout />
    </TrackProvider>
  )
}
