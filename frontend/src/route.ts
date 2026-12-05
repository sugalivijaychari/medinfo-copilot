// The part of the address after "#", kept current as it changes. The site has two public
// places: the product (behind the access gate) and the presentation at "#/deck".
import { useEffect, useState } from "react";

export const DECK_ROUTE = "#/deck";
export const HOME_ROUTE = "#/";

export function useHashRoute(): string {
  const [route, setRoute] = useState(window.location.hash);
  useEffect(() => {
    const update = () => setRoute(window.location.hash);
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  return route;
}
