// The gate: the landing page until this browser has open access, then the product.
import { LandingPage } from "./access/LandingPage";
import { useAccess } from "./access/useAccess";
import { Workspace } from "./Workspace";

export default function App() {
  const access = useAccess();

  if (access.state === null)
    return (
      <div className="flex h-full items-center justify-center text-sm text-slate-500">
        {access.unreachable ? "The service is not reachable. Retrying…" : "Loading…"}
      </div>
    );
  if (access.state.status === "approved")
    return <Workspace visitor={access.state} onActivity={access.refresh} onSignOut={access.signOut} />;
  return <LandingPage state={access.state} onState={access.setState} onStartAgain={access.signOut} />;
}
