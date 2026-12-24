import { keepThemes } from './themes'
import { falls } from './themes/falls'
import { francisco } from './themes/francisco'
import { lindsay } from './themes/lindsay'
import { longbeach } from './themes/longbeach'
import { rosemary } from './themes/rosemary'
import { segundo } from './themes/segundo'

/**
 * Every course at once, for tools and tests that cannot wait for a download:
 * `import '../packages/view/gp/all'`. The game itself must never import this.
 */
keepThemes({ falls, francisco, lindsay, longbeach, rosemary, segundo })
