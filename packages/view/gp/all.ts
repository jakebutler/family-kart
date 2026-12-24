import { keepSights } from './looks'
import { ALL_SIGHTS } from './sights/all'
import { keepThemes } from './themes'
import { falls } from './themes/falls'
import { francisco } from './themes/francisco'
import { lab } from './themes/lab'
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
keepThemes({ lab1: plain('lab1'), lab2: lab('lab2') })
keepSights(ALL_SIGHTS)
