// App header: the Simmer nameplate and main navigation, over a gingham band. On phones the navigation becomes a
// bottom tab bar so every section is reachable with one thumb.
import { Icon, Spot } from './icons.jsx';

const NAV = [
  ['', 'Plan', 'calendar'],
  ['recipes', 'Recipes', 'book'],
  ['list', 'Groceries', 'notepad'],
  ['data', 'Settings', 'sliders']
];

export default function Header({ route }) {
  const current = ['recipe', 'new', 'edit', 'import'].includes(route) ? 'recipes' : route === 'shared' ? 'list' : route;
  return (
    <header className="app-header">
      <div className="header-inner">
        <a className="brand" href="#/" aria-label="Simmer, this week's plan">
          <Spot name="pot" size={34} className="brand-pot" />
          <span className="brand-name" aria-hidden="true">Simmer</span>
        </a>
        <nav className="main-nav" aria-label="Main">
          <ul>
            {NAV.map(([path, label, icon]) => (
              <li key={label}>
                <a href={`#/${path}`} aria-current={current === path ? 'page' : undefined}>
                  <Icon name={icon} size={22} />
                  <span>{label}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="gingham-band" aria-hidden="true" />
    </header>
  );
}
