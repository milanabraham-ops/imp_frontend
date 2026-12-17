import ThemeToggle from './ThemeToggle'
import BetaToggle from './BetaToggle'
import AccountMenu from './AccountMenu'

export default function TopUserBar() {
  return (
    <div className="dash-userbar">
      <BetaToggle />
      <ThemeToggle />
      <AccountMenu />
    </div>
  )
}
