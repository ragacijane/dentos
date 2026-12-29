/**
 * Mali hash ruter da demo radi iz jednog fajla na običnom hostingu.
 * U Next.js: useRouter -> next/navigation, Link -> next/link,
 * a svaka putanja iz App.tsx postaje folder u app/.
 */
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { AnchorHTMLAttributes, ReactNode, Ref } from 'react';

interface Router {
  path: string;
  push: (path: string) => void;
}
const RouterContext = createContext<Router>({ path: '/', push: () => {} });
const read = () => window.location.hash.slice(1) || '/';

export function RouterProvider({ children }: { children: ReactNode }) {
  const [path, setPath] = useState(read);
  useEffect(() => {
    const onChange = () => {
      setPath(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  const value = useMemo(() => ({ path, push: (p: string) => { window.location.hash = p; } }), [path]);
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export const useRouter = () => useContext(RouterContext);

export function Link({ href, ref, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; ref?: Ref<HTMLAnchorElement> }) {
  return <a ref={ref} href={`#${href}`} {...rest} />;
}
