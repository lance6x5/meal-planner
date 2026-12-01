// App header with the logo and main navigation. On phones the navigation becomes a bottom tab bar
// so every section is reachable with one thumb.
const NAV = [
  ['', 'Plan', 'plan'],
  ['recipes', 'Recipes', 'book'],
  ['list', 'Groceries', 'cart'],
  ['data', 'Data', 'gear']
];

const ICONS = {
  plan: 'M7 2v2H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2V2h-2v2H9V2zM5 9h14v10H5zm2 2v2h2v-2zm4 0v2h2v-2zm4 0v2h2v-2zm-8 4v2h2v-2zm4 0v2h2v-2z',
  book: 'M6 2h11a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3zm0 2a1 1 0 0 0-1 1v11.2A3 3 0 0 1 6 16h11V4zm0 14a1 1 0 0 0 0 2h11v-2zM8 6h7v2H8zm0 4h5v2H8z',
  cart: 'M3 3h2.4l.7 2H21l-2.6 8.2a2 2 0 0 1-1.9 1.4H9a2 2 0 0 1-1.9-1.4L4.6 5H3zm4.6 4 1.6 5.6h7.3L18.3 7zM9 17.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm8 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z',
  gear: 'M10.3 2h3.4l.5 2.6 1.5.7 2.2-1.5 2.4 2.4-1.5 2.2.7 1.5 2.5.5v3.4l-2.6.5-.6 1.5 1.5 2.2-2.4 2.4-2.2-1.5-1.5.6-.5 2.6h-3.4l-.5-2.6-1.5-.6-2.2 1.5-2.4-2.4 1.5-2.2-.6-1.5L2 13.7v-3.4l2.6-.5.6-1.5-1.5-2.2 2.4-2.4 2.2 1.5 1.5-.7zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z'
};

export default function Header({ route }) {
  const current = ['recipe', 'new', 'edit', 'import'].includes(route) ? 'recipes' : route === 'shared' ? 'list' : route;
  return (
    <header className="app-header">
      <a className="brand" href="#/" aria-label="Simmer home">
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="Simmer" width="140" height="36" />
      </a>
      <nav className="main-nav" aria-label="Main">
        <ul>
          {NAV.map(([path, label, icon]) => (
            <li key={label}>
              <a href={`#/${path}`} aria-current={current === path ? 'page' : undefined}>
                <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d={ICONS[icon]} /></svg>
                <span>{label}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
