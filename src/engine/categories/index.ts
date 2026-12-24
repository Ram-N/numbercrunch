import type { CategoryId } from '../types'
import { multiple } from './multiple'
import { prime } from './prime'
import { square } from './square'
import type { Category } from './types'

export type { Category } from './types'

export const CATEGORIES: Record<CategoryId, Category> = { prime, multiple, square }
