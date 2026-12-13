import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import HistoryView from '../views/HistoryView.vue'
import HelpView from '../views/HelpView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView
    },
    {
      path: '/historial',
      name: 'history',
      component: HistoryView
    },
    {
      path: '/ayuda',
      name: 'help',
      component: HelpView
    }
  ]
})

export default router
