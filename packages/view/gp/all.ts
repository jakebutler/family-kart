import { keepSights } from './looks'
import { ALL_SIGHTS } from './sights/all'
import { keepThemes } from './themes'
import { falls } from './themes/falls'
import { francisco } from './themes/francisco'
import { lindsay } from './themes/lindsay'
import { longbeach } from './themes/longbeach'
import { plain } from './themes/plain'
import { rosemary } from './themes/rosemary'
import { segundo } from './themes/segundo'

/**
 * Every course at once, for tools and tests that cannot wait for a download:
 * `import '../packages/view/gp/all'`. The game itself must never import this.
 */
keepThemes({ falls, francisco, lindsay, longbeach, rosemary, segundo })
// Where new ways to move are tried out: see courses/labs.ts.
const lab1 = plain('lab1')
lab1.spans = [{ s0: 1542, s1: 1752, body: 'none', open: true, aloft: true }]
keepThemes({ lab1, lab3: plain('lab3') })
keepSights(ALL_SIGHTS)
