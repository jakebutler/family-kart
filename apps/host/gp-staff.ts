// Runs in a worker. The engine keeps its state in the module, so the staff
// driver needs a copy of its own while the TV shows the grid.
import * as gp from '../../packages/gp'
import { staffRun } from '../../packages/sim/trial'

const scope = self as unknown as {
  onmessage: (e: MessageEvent) => void
  postMessage: (data: unknown) => void
}
scope.onmessage = ({ data }) =>
  scope.postMessage({
    id: data.id,
    run: staffRun(gp, data.key, data.skill, data.klass),
  })
