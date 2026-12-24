import type { Animal } from './breed'
import { bear } from './bear'
import { cow } from './cow'
import { dog } from './dog'
import { dragon } from './dragon'
import { fox } from './fox'
import { gull } from './gull'
import { jojo } from './jojo'
import { mochi } from './mochi'
import { rabbit } from './rabbit'
import { runner } from './runner'

export type { Animal }

/** In the order of `contracts/drivers.ts`. */
export const ANIMALS: Animal[] = [
  fox,
  rabbit,
  bear,
  dragon,
  dog,
  cow,
  mochi,
  jojo,
  gull,
  runner,
]
