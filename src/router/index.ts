import { createRouter, createWebHistory } from 'vue-router'
import DailyView from '../views/DailyView.vue'
import PracticeView from '../views/PracticeView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'daily',
      component: DailyView,
      meta: { title: 'NumberCrunch — Eight puzzles. One shot.' },
    },
    {
      path: '/practice',
      name: 'practice',
      component: PracticeView,
      meta: { title: 'NumberCrunch Practice' },
    },
  ],
})

router.afterEach((to) => {
  if (to.meta.title) document.title = to.meta.title as string
})

export default router
