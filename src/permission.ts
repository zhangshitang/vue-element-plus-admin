import router from './router'
import { useAppStoreWithOut } from '@/store/modules/app'
import type { RouteRecordRaw } from 'vue-router'
import { useTitle } from '@/hooks/web/useTitle'
import { useNProgress } from '@/hooks/web/useNProgress'
import { usePermissionStoreWithOut } from '@/store/modules/permission'
import { usePageLoading } from '@/hooks/web/usePageLoading'
import { useUserStoreWithOut } from '@/store/modules/user'
import keycloak from './utils/keycloak'
import { UserType } from './api/login/types'
import { getAdminRoleApi } from './api/login'

const { start, done } = useNProgress()

const { loadStart, loadDone } = usePageLoading()

router.beforeEach(async (to, from, next) => {
  start()
  loadStart()
  const permissionStore = usePermissionStoreWithOut()
  const appStore = useAppStoreWithOut()
  const userStore = useUserStoreWithOut()
  if (to.path.includes('/successLogin')) {
    if (keycloak.authenticated) {
      const userInfo = await keycloak.loadUserInfo()
      // 是否记住我
      userStore.setLoginInfo(undefined)
      userStore.setRememberMe(false)
      const user: UserType = {
        username: userInfo.name,
        password: userInfo.preferred_username,
        role: userInfo.preferred_username,
        roleId: userInfo.preferred_username,
        permissions: userInfo.preferred_username // 可以是字符串或字符串数组
      }
      userStore.setUserInfo(user)
      permissionStore.setIsAddRouters(false)
    }
  }
  if (permissionStore.getIsAddRouters) {
    if (userStore.getRoleRouters?.length && userStore.getRoleRouters?.length > 0) {
      next()
      return
    } else {
      next({ path: '/404' })
      return
    }
  } else {
    const params = {
      roleName: userStore.userInfo?.role || ''
    }
    const res = await getAdminRoleApi(params)
    if (res) {
      const routers = res.data || []
      userStore.setRoleRouters(routers)
      // 开发者可根据实际情况进行修改
      const roleRouters = userStore.getRoleRouters || []

      debugger
      // 是否使用动态路由
      if (appStore.getDynamicRouter) {
        appStore.serverDynamicRouter
          ? await permissionStore.generateRoutes('server', roleRouters as AppCustomRouteRecordRaw[])
          : await permissionStore.generateRoutes('frontEnd', roleRouters as string[])
      } else {
        await permissionStore.generateRoutes('static')
      }

      permissionStore.getAddRouters.forEach((route) => {
        router.addRoute(route as unknown as RouteRecordRaw) // 动态添加可访问路由表
      })
      const redirectPath = from.query.redirect || permissionStore.getAddRouters[0].path || to.path
      const redirect = decodeURIComponent(redirectPath as string)
      permissionStore.getRouters.forEach((route) => {
        if (route.path === '/') {
          route.redirect = redirect
        }
      })
      const nextData = to.path === redirect ? { ...to, replace: true } : { path: redirect }
      permissionStore.setIsAddRouters(true)
      next(nextData)
    }
  }
})

router.afterEach((to) => {
  useTitle(to?.meta?.title as string)
  done() // 结束Progress
  loadDone()
})
