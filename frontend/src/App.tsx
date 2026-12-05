// The front door. The presentation at "#/deck" is open to anyone; everything else goes
// through the access gate.
import { DeckView } from "./deck/DeckView";
import { Gate } from "./Gate";
import { DECK_ROUTE, useHashRoute } from "./route";

export default function App() {
  const route = useHashRoute();
  return route.startsWith(DECK_ROUTE) ? <DeckView /> : <Gate />;
}
