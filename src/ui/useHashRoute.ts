import { useEffect, useState } from 'react';

export type Route = { name: 'home' } | { name: 'play'; id: string } | { name: 'score' };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (parts[0] === 'play' && parts[1]) return { name: 'play', id: decodeURIComponent(parts[1]) };
  if (parts[0] === 'score') return { name: 'score' };
  return { name: 'home' };
}

export function routeHref(route: Route): string {
  if (route.name === 'play') return `#/play/${encodeURIComponent(route.id)}`;
  if (route.name === 'score') return '#/score';
  return '#/';
}

/** Hash routing works on any static host, including GitHub Pages sub-paths. */
export function useHashRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => {
      setRoute(parseHash(window.location.hash));
      window.scrollTo?.(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return [route, (r) => (window.location.hash = routeHref(r))];
}
