// Demo harness for the cache grid and trace viewer (T13-T16).
// TODO(T17): replace the fixture picker with Unis's config form + panels (T11/T12).

import { useMemo, useState } from 'react'
import TraceViewer from './components/TraceViewer.jsx'
import { simulate } from './engine/simulate.js'
import { WAYS } from './engine/constants.js'
import { HAND_TRACE, sequentialFixture } from './fixtures/traceFixtures.js'
import './App.css'

const FIXTURES = {
  hand: { label: 'Hand trace (8 blocks, 12 accesses)', make: () => HAND_TRACE },
  seq4: { label: 'Sequential, n = 4 (1 set)', make: () => sequentialFixture(4) },
  seq16: { label: 'Sequential, n = 16 (4 sets)', make: () => sequentialFixture(16) },
  seq512: { label: 'Sequential, n = 512 (128 sets)', make: () => sequentialFixture(512) },
}

function App() {
  const [fixtureId, setFixtureId] = useState('hand')

  // Both policies get the same config and the same sequence.
  const run = useMemo(() => {
    const { config, sequence } = FIXTURES[fixtureId].make()
    return {
      config,
      sequence,
      numSets: config.cacheBlocks / WAYS,
      lru: simulate(config, 'LRU', sequence),
      mru: simulate(config, 'MRU', sequence),
    }
  }, [fixtureId])

  return (
    <main className="app">
      <header className="app__head">
        <h1>4-way BSA cache: LRU vs. MRU</h1>
        <label>
          Fixture{' '}
          <select value={fixtureId} onChange={(e) => setFixtureId(e.target.value)}>
            {Object.entries(FIXTURES).map(([id, f]) => (
              <option key={id} value={id}>{f.label}</option>
            ))}
          </select>
        </label>
        <p className="app__seq">
          Sequence ({run.sequence.length} accesses): {run.sequence.join(', ')}
        </p>
      </header>

      <div className="app__compare">
        {/* key = fixture id, so a new run restarts each viewer */}
        <TraceViewer
          key={`lru-${fixtureId}`}
          title="4-way BSA + LRU"
          steps={run.lru}
          numSets={run.numSets}
          blockSize={run.config.blockSize}
        />
        <TraceViewer
          key={`mru-${fixtureId}`}
          title="4-way BSA + MRU"
          steps={run.mru}
          numSets={run.numSets}
          blockSize={run.config.blockSize}
        />
      </div>
    </main>
  )
}

export default App
