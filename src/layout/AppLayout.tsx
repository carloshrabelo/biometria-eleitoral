import { Outlet } from 'react-router'
import { Header } from './Header'

/** Every page: the header (with the navigation) on top and the page below it, which fills the rest of the screen. */
export function AppLayout() {
  return (
    <div data-component="AppLayout" className="flex h-dvh flex-col overflow-hidden">
      <Header />
      <Outlet />
    </div>
  )
}
