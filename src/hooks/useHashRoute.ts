import { useEffect, useState } from "react";
import { parseHash, type Route } from "../lib/route";

function readRoute(): Route {
  if (typeof window === "undefined") return { page: "cv", anchor: null };
  return parseHash(window.location.hash);
}

/** Lee la ruta actual desde `window.location.hash` y se suscribe a `hashchange`. */
export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(readRoute);

  useEffect(() => {
    const handleChange = () => setRoute(readRoute());
    window.addEventListener("hashchange", handleChange);
    return () => window.removeEventListener("hashchange", handleChange);
  }, []);

  return route;
}
